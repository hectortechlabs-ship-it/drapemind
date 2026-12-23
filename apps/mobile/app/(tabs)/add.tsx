import { asCandidate } from "@drapemind/ai";
import { useAction, useAiStatus, useApi, useItems, useMe, useStyling } from "@drapemind/api-client";
import { evaluatePurchase } from "@drapemind/recommendation-engine";
import type { ItemInput } from "@drapemind/validation";
import { useQuery } from "@tanstack/react-query";
import NetInfo from "@react-native-community/netinfo";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useIsFocused, useLocalSearchParams } from "expo-router";
import { Images, PencilLine, Zap, ZapOff } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ItemForm } from "@/form";
import { bytes, intake, photosOf, type Draft } from "@/intake";
import { queue, send } from "@/outbox";
import { Report } from "@/report";
import { Btn, cx, Empty, fail, IconBtn, Note, say, Screen, T } from "@/ui";

type Mode = "own" | "shop";
export default function Add() {
  const wanted = useLocalSearchParams<{ mode?: string }>().mode, api = useApi(), items = useItems(), ctx = useStyling(), currency = (useMe().data?.profile.currency ?? "INR") as "INR", ai = useAiStatus().data, service = !!ai && (ai.providers.length > 0 || ai.cutout), consents = useQuery({ queryKey: ["consents"], queryFn: api.me.consents }).data ?? {}, allowed = !!consents.ai_photo_processing, cloud = { recognise: !!ai?.providers.length && allowed, cutout: !!ai?.cutout && allowed };
  const consent = useAction((v: boolean) => api.me.consent("ai_photo_processing", v), [["consents"]], { onError: fail });
  const [mode, setMode] = useState<Mode>("own"), [draft, setDraft] = useState<Draft | null>(null), [manual, setManual] = useState(false), [step, setStep] = useState(""), [done, setDone] = useState<{ id: string; input: ItemInput } | null>(null);
  useEffect(() => { if (wanted === "shop" || wanted === "own") setMode(wanted); }, [wanted]);
  const reset = () => { setDraft(null); setManual(false); setDone(null); setStep(""); };
  const use = async (uri: string) => { try { setDraft(await intake(uri, cloud, mode === "own" ? "wardrobe" : "candidate", setStep)); } catch (e) { fail(e); } finally { setStep(""); } };
  const save = useAction(async (v: ItemInput) => { const net = await NetInfo.fetch(); if (net.isConnected === false) { await queue(draft, v); return "queued"; } return send(draft, v); }, [["items"], ["entitlements"]], { onSuccess: (r) => { say(r === "queued" ? "Kept on this phone. It uploads when you are back online." : "It is on your rail."); reset(); }, onError: fail });
  const g = useMemo(() => (done ? asCandidate({ ...done.input, price: done.input.purchase_price }, done.id) : null), [done]), report = useMemo(() => (g ? evaluatePurchase(g, items, ctx) : null), [g, items, ctx]);
  const check = useAction(async (v: ItemInput) => {
    const r = evaluatePurchase(asCandidate({ ...v, price: v.purchase_price }), items, ctx), image_path = draft ? await api.files.upload("shopping-images", bytes(draft.cutout ?? draft.photo)) : null, { name, category, colours, pattern, material, fit, formality, warmth, seasons, occasions, tags, brand } = v;
    return { input: v, id: await api.shop.save({ name, category, brand, price: v.purchase_price, currency: v.currency, image_path, attributes: { colours, pattern, material, fit, formality, warmth, seasons, occasions, tags }, score: r.score, decision: r.decision, report: { unlocks: r.unlocks, reason: r.reason } }) };
  }, [["candidates"]], { onSuccess: setDone, onError: fail });
  const buy = useAction(async (id: string) => { const item = await api.shop.confirm(id); if (draft) for (const p of await photosOf(draft)) await api.items.addPhoto(item, p.kind, p.file); }, [["items"], ["candidates"], ["entitlements"]], { onSuccess: () => { say("It is on your rail now."); reset(); }, onError: fail });
  const skip = useAction((id: string) => api.shop.decide(id, "skipped"), [["candidates"]], { onSuccess: () => { say("Skipped. Your wardrobe thanks you."); reset(); }, onError: fail }), wish = useAction((d: NonNullable<typeof done>) => api.shop.wish({ name: d.input.name, category: d.input.category, colour_hex: d.input.colours[0].hex, target_price: d.input.purchase_price, currency: d.input.currency, candidate_id: d.id, reason: report?.reason }), [["wishlist"]], { onSuccess: () => say("On your wishlist."), onError: fail });
  if (done && g && report) return <Screen back={false} title="Should you buy it?" action={<Btn kind="quiet" onPress={reset}>Done</Btn>}><Report g={g} r={report} photo={draft?.preview}><Btn busy={buy.isPending} onPress={() => buy.mutate(done.id)}>I bought it</Btn><View className="flex-row gap-3"><Btn kind="line" className="flex-1" busy={skip.isPending} onPress={() => skip.mutate(done.id)}>Skip it</Btn><Btn kind="line" className="flex-1" busy={wish.isPending} onPress={() => wish.mutate(done)}>Wishlist</Btn></View></Report></Screen>;
  if (step) return <View className="flex-1 items-center justify-center gap-4 bg-bg"><ActivityIndicator color="#C7A66B" /><T accessibilityLiveRegion="polite" className="font-serif text-2xl">{step}</T></View>;
  if (draft || manual) {
    if (mode === "shop" && items.length < 4) return <Screen back={false} title="Before you buy"><Empty title="Tell us what you own first" action={<Btn onPress={() => { reset(); setMode("own"); }}>Add clothes</Btn>}>The score compares a purchase with your wardrobe, so it needs at least four pieces to mean anything.</Empty></Screen>;
    return <Screen back={false} title={mode === "own" ? "Check the details" : "What is it?"} action={<Btn kind="quiet" onPress={reset}>Start again</Btn>}>{draft && <><View className="mb-5 h-64 bg-panel/50"><Image source={{ uri: draft.preview }} contentFit="contain" style={{ flex: 1 }} accessibilityLabel="Your photo" /></View>{draft.note && <Note tone="rose">{draft.note}</Note>}{draft.confidence !== null && draft.confidence < 0.6 && <Note>We are not sure about this one. Please check each detail.</Note>}{!draft.cutout && <Note>The background was too busy to cut out, so the photo stays as it is. A plain wall or bed sheet works best.</Note>}</>}
      <ItemForm key={draft ? draft.photo.length : "m"} shop={mode === "shop"} initial={{ ...draft?.initial, currency }} guess={draft?.guess} busy={save.isPending || check.isPending} submit={mode === "own" ? "Hang it up" : "Should I buy it?"} onSubmit={(v) => (mode === "own" ? save.mutate(v) : check.mutate(v))} /></Screen>;
  }
  return <Capture mode={mode} setMode={setMode} onPhoto={(u) => void use(u)} onManual={() => setManual(true)} consent={service ? { on: allowed, set: (v) => consent.mutate(v) } : null} />;
}
function Capture({ mode, setMode, onPhoto, onManual, consent: ai }: { consent: { on: boolean; set: (v: boolean) => void } | null; mode: Mode; setMode: (m: Mode) => void; onPhoto: (uri: string) => void; onManual: () => void }) {
  const [perm, ask] = useCameraPermissions(), focused = useIsFocused(), cam = useRef<CameraView>(null), [ready, setReady] = useState(false), [torch, setTorch] = useState(false), [busy, setBusy] = useState(false);
  const shoot = async () => { if (!ready || busy) return; setBusy(true); try { const p = await cam.current!.takePictureAsync({ quality: 0.9 }); if (p) onPhoto(p.uri); } catch (e) { fail(e); } finally { setBusy(false); } };
  const pick = async () => { try { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 }); if (!r.canceled) onPhoto(r.assets[0].uri); } catch (e) { fail(e); } };
  return <View className="flex-1 bg-[#0e0d0c]">{perm?.granted && focused ? <CameraView ref={cam} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} facing="back" enableTorch={torch} onCameraReady={() => setReady(true)} onMountError={() => fail(new Error("The camera could not start. Choose a photo instead."))} /> : null}
    <SafeAreaView className="flex-1 justify-between" edges={["top"]}><View className="mt-2 flex-row self-center bg-black/60">{([["own", "My wardrobe"], ["shop", "Should I buy it?"]] as const).map(([k, l]) => <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: mode === k }} onPress={() => setMode(k)} className={cx("min-h-11 justify-center px-5", mode === k && "bg-[#F8F7F4]")}><T className={mode === k ? "text-[#191919]" : "text-white"}>{l}</T></Pressable>)}</View>
      {perm?.granted ? <View pointerEvents="none" className="mx-10 my-6 flex-1 border border-white/50"><T className="mt-auto bg-black/50 p-3 text-center text-white">{mode === "own" ? "One piece, flat or hanging, on something plain" : "Fill the frame with the piece you are considering"}</T></View> : <View className="mx-8 flex-1 justify-center"><T className="font-serif text-3xl leading-9 text-white">Photograph it, choose a picture, or describe it.</T>{perm && <Btn kind="gold" className="mt-6" onPress={() => void (perm.canAskAgain ? ask() : Linking.openSettings())}>{perm.canAskAgain ? "Use the camera" : "Allow the camera in Settings"}</Btn>}</View>}
      {ai && <Pressable accessibilityRole="switch" accessibilityState={{ checked: ai.on }} accessibilityLabel="Recognise it with AI" onPress={() => ai.set(!ai.on)} className="mb-4 min-h-12 flex-row items-center justify-center gap-3 bg-black/60 px-6"><View className={cx("size-5 border border-white", ai.on && "bg-gold")} /><T className="text-white">Recognise it with AI. Sends a reduced photo to our provider.</T></Pressable>}
      <View className="mb-6 flex-row items-center justify-around px-6"><IconBtn label="Choose a photo" onPress={() => void pick()}><Images color="#fff" size={26} /></IconBtn>{perm?.granted && <Pressable accessibilityRole="button" accessibilityLabel="Take the photo" disabled={!ready || busy} onPress={() => void shoot()} className="size-20 items-center justify-center rounded-full border-4 border-white active:opacity-70"><View className="size-16 rounded-full bg-white" /></Pressable>}{perm?.granted && <IconBtn label={torch ? "Turn the light off" : "Turn the light on"} onPress={() => setTorch(!torch)}>{torch ? <ZapOff color="#fff" size={24} /> : <Zap color="#fff" size={24} />}</IconBtn>}<IconBtn label="Describe it instead" onPress={onManual}><PencilLine color="#fff" size={24} /></IconBtn></View></SafeAreaView></View>;
}
