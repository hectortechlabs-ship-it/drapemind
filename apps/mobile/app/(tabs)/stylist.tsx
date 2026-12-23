import { runStylist, type Card, type Turn } from "@drapemind/ai";
import { stylistTools, useAction, useAiStatus, useApi, useForecast, useItems, useLoaded, useLocale } from "@drapemind/api-client";
import { localDay, plural, showDay } from "@drapemind/utilities";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { ImagePlus, SendHorizontal, Trash2 } from "lucide-react-native";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Art, Board, Piece, usePiece } from "@/garment";
import { shrink } from "@/intake";
import { lookName } from "@/look";
import { useTheme } from "@/theme";
import { Btn, Chip, Empty, fail, H, IconBtn, Note, say, Screen, Sheet, T } from "@/ui";

const ASK = ["What should I wear today?", "I have an interview tomorrow", "Dress me for a wedding", "What do I never wear?", "I have ₹3,000. Do I need anything?"];
const DOING: Record<string, string> = { search_wardrobe: "Looking through your wardrobe", get_profile: "Recalling your taste", generate_outfits: "Putting looks together", evaluate_purchase: "Checking it against your clothes", analyse_gaps: "Looking for what is missing", get_weather: "Checking the forecast", create_packing_list: "Packing a bag", save_outfit: "Saving the look", schedule_outfit: "Adding it to your calendar" };
export default function Stylist() {
  const api = useApi(), qc = useQueryClient(), loaded = useLoaded(), locale = useLocale(), forecast = useForecast().data, ai = useAiStatus(), { c } = useTheme(), scroll = useRef<{ scrollToEnd(o?: { animated?: boolean }): void } | null>(null);
  const [id, setId] = useState<string | null>(null), [text, setText] = useState(""), [photo, setPhoto] = useState<{ uri: string; base64: string } | null>(null), [step, setStep] = useState<string | null>(null), [pending, setPending] = useState<string | null>(null), [failed, setFailed] = useState<string | null>(null), [past, setPast] = useState(false);
  const chats = useQuery({ queryKey: ["chats"], queryFn: api.chat.list }).data ?? [], messages = useQuery({ queryKey: ["chat", id], enabled: !!id, queryFn: () => api.chat.messages(id!) }).data ?? [], remove = useAction((x: string) => api.chat.remove(x), [["chats"]], { onSuccess: (_r, x) => { if (x === id) setId(null); }, onError: fail });
  const send = async (q: string) => {
    if (!q.trim() || step) return; const pic = photo; setText(""); setPhoto(null); setFailed(null); setPending(q); setStep("Thinking"); let chat = id;
    try {
      if (!chat) { chat = await api.chat.start(q); setId(chat); }
      const history = (id ? messages : []).slice(-12).map((m): Turn => ({ role: m.role as "user", text: m.content })); if (pic) await api.me.consent("ai_photo_processing", true);
      await api.chat.add(chat, "user", pic ? `${q}\n(with a photo)` : q); await qc.invalidateQueries({ queryKey: ["chat", chat] }); setPending(null);
      const { items, ctx, me } = await loaded();
      const context = `Today is ${localDay()}. ${me.profile.city ? `The person lives in ${me.profile.city}. ` : ""}They own ${items.length} pieces. Currency ${me.profile.currency}.`;
      const r = await runStylist({ turns: [...history, { role: "user", text: q, images: pic ? [{ mime: "image/webp", data: pic.base64 }] : undefined }], call: (x) => api.services.stylist(x, context, locale), execute: stylistTools({ api, wardrobe: items, ctx, today: localDay(), city: me.profile.city, forecast }), onStep: (n) => setStep(DOING[n] ?? "Thinking") });
      await api.chat.add(chat, "assistant", r.text, r.cards.length ? r.cards : null); await Promise.all([["chat", chat], ["chats"], ["outfits"], ["calendar"], ["entitlements"]].map((queryKey) => qc.invalidateQueries({ queryKey })));
    } catch (e) { setFailed(e instanceof Error ? e.message : "That did not work."); setText(q); } finally { setStep(null); setPending(null); }
  };
  const attach = async () => { try { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 }); if (!r.canceled) setPhoto(await shrink(r.assets[0].uri, 1024, 0.8)); } catch (e) { fail(e); } };
  if (ai.data && !ai.data.providers.length) return <Screen back={false} title="Drapa"><Empty title="Drapa is not on duty yet" action={<Btn onPress={() => router.push("/looks")}>Make looks</Btn>}>Conversation needs an AI service, and none is connected yet. Looks, purchase checks, gaps and packing all work without it.</Empty></Screen>;
  return <SafeAreaView className="flex-1 bg-bg" edges={["top"]}><KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}><View className="flex-row items-center justify-between px-5 pt-4"><H className="text-[40px] leading-[44px]">Drapa</H><View className="flex-row gap-4">{chats.length > 0 && <Btn kind="quiet" onPress={() => setPast(true)}>Earlier</Btn>}{id && <Btn kind="quiet" onPress={() => setId(null)}>New</Btn>}</View></View>
    <ScrollView ref={scroll as never} contentContainerClassName="gap-6 px-5 py-6" keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>{!id && !pending && <View><H>I know what is in your wardrobe. Ask me anything about wearing it, or about not buying more.</H><View className="mt-6 flex-row flex-wrap gap-2">{ASK.map((q) => <Chip key={q} onPress={() => void send(q)}>{q}</Chip>)}</View></View>}
      {messages.map((m) => m.role === "user" ? <View key={m.id} className="max-w-[85%] self-end bg-panel px-4 py-3"><T>{m.content}</T></View> : <View key={m.id}><T className="text-lg">{m.content}</T>{((m.cards ?? []) as unknown as Card[]).map((x, i) => <CardView key={i} card={x} />)}</View>)}
      {pending && <View className="max-w-[85%] self-end bg-panel px-4 py-3"><T>{pending}</T></View>}{step && <View accessibilityLiveRegion="polite" className="flex-row items-center gap-3"><View className="size-2 rounded-full bg-gold" /><T className="font-serif text-xl text-muted">{step}</T></View>}{failed && <Note tone="rose">{failed}</Note>}</ScrollView>
    <View className="border-t border-line bg-surface px-2 py-2">{photo && <View className="flex-row items-center gap-3 p-2"><Image source={{ uri: photo.uri }} style={{ width: 48, height: 64 }} accessibilityLabel="Attached photo" /><T className="flex-1 text-sm text-muted">Sent to the AI provider with your message.</T><Btn kind="quiet" onPress={() => setPhoto(null)}>Remove</Btn></View>}<View className="flex-row items-end"><IconBtn label="Attach a photo" onPress={() => void attach()}><ImagePlus color={c.muted} size={22} /></IconBtn><TextInput accessibilityLabel="Message" multiline maxLength={2000} value={text} onChangeText={setText} placeholder="Ask Drapa" placeholderTextColor={c.muted} className="max-h-36 min-h-12 flex-1 py-3 font-sans text-base text-ink" /><IconBtn label="Send" disabled={!text.trim() || !!step} onPress={() => void send(text)}><SendHorizontal color={text.trim() && !step ? c.ink : c.line} size={22} /></IconBtn></View><T className="px-3 pb-1 text-xs text-muted">Drapa is an AI and can be wrong.</T></View></KeyboardAvoidingView>
    <Sheet open={past} onClose={() => setPast(false)} title="Earlier conversations">{chats.map((x) => <View key={x.id} className="flex-row items-center border-b border-line"><Pressable accessibilityRole="button" className="min-h-12 flex-1 justify-center" onPress={() => { setId(x.id); setPast(false); }}><T numberOfLines={1}>{x.title}</T></Pressable><IconBtn label={`Delete ${x.title}`} onPress={() => remove.mutate(x.id)}><Trash2 color={c.muted} size={18} /></IconBtn></View>)}</Sheet></SafeAreaView>;
}
function CardView({ card: k }: { card: Card }) {
  const api = useApi(), items = useItems(), piece = usePiece(), of = (ids: string[]) => ids.flatMap((i) => items.find((g) => g.id === i) ?? []), box = "mt-4 border-t-2 border-gold pt-4";
  const wear = useAction(async (ids: string[]) => { const g = of(ids); await api.outfits.wear(ids, localDay(), await api.outfits.save({ name: lookName(g), items: g, source: "stylist" })); }, [["items"], ["outfits"], ["wears"]], { onSuccess: () => say("Logged as worn today."), onError: fail });
  const row = (children: React.ReactNode) => <ScrollView horizontal showsHorizontalScrollIndicator={false} className={box} contentContainerClassName="gap-4">{children}</ScrollView>;
  if (k.type === "outfits") return row(k.outfits.map((o) => <View key={o.ids.join()} className="w-56"><Board still items={of(o.ids)} /><T className="mt-2 text-sm">{of(o.ids).slice(0, 3).map((g) => g.name).join(", ")}</T><T className="text-sm text-muted">Scores {o.score}</T><Btn className="mt-2" onPress={() => wear.mutate(o.ids)}>Wear today</Btn></View>));
  if (k.type === "items" || k.type === "packing") return <View>{row(of(k.ids).map((g) => <Pressable key={g.id} accessibilityRole="button" onPress={() => router.push(`/item/${g.id}`)} className="w-24"><Piece item={g} {...piece(g)} className="h-28" /><T numberOfLines={2} className="text-sm">{g.name}</T></Pressable>))}{k.type === "packing" && <T className="mt-2 text-muted">{plural(k.ids.length, "piece")} for {k.destination}, {plural(k.combinations, "possible look")}</T>}</View>;
  if (k.type === "purchase") return <View className={`${box} flex-row items-center gap-4`}><View className="h-28 w-24"><Art g={{ category: k.category as "shirt", colours: [{ hex: k.hex, name: "" }], pattern: "solid" }} /></View><View className="flex-1"><T className="font-serif text-2xl">{k.score}: {k.decision}</T><T>{k.reason}</T></View></View>;
  if (k.type === "suggestions") return k.items.length ? row(k.items.map((x) => <View key={x.name} className="w-28"><View className="h-28"><Art g={{ category: x.category as "shirt", colours: [{ hex: x.hex, name: "" }], pattern: "solid", name: x.name }} /></View><T className="text-sm">{x.name}</T><T className="text-sm text-muted">{plural(x.unlocks, "new look")}</T></View>)) : null;
  return <T className={box}>{k.date ? `${k.name} is planned for ${showDay(k.date)}.` : `Saved: ${k.name}.`}</T>;
}
