import { useAction, useApi, useItems, useLocale, useStyling } from "@drapemind/api-client";
import { alternatives, explain, scoreOutfit } from "@drapemind/recommendation-engine";
import { OCCASION_LABELS, type Garment, type Outfit, type OutfitRequest, type ScoreKey } from "@drapemind/shared-types";
import { localDay, translator } from "@drapemind/utilities";
import { CalendarPlus, Check, Heart, Share2, ThumbsDown, ThumbsUp } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { DateField } from "./form";
import { Board, Piece, Tag, usePiece } from "./garment";
import { SITE } from "./supabase";
import { useTheme } from "./theme";
import { Btn, fail, H, IconBtn, Meter, say, Sheet, T } from "./ui";

export const lookName = (items: Garment[]) => items.filter((g) => !["belt", "watch", "bag"].includes(g.category)).slice(0, 2).map((g) => g.name).join(" with ");
const LABEL: Record<ScoreKey, string> = { colour: "Colour harmony", occasion: "Occasion", preference: "Your taste", weather: "Weather", style: "Style", fit: "Silhouette", rotation: "Rotation", feedback: "Past feedback" };
export function Look({ outfit, request, savedId }: { outfit: Outfit; request: OutfitRequest; savedId?: string }) {
  const api = useApi(), qc = useQueryClient(), t = translator(useLocale()), items = useItems(), ctx = useStyling(), piece = usePiece(), { c } = useTheme();
  const [o, setO] = useState(outfit), [id, setId] = useState(savedId), [swap, setSwap] = useState<Garment | null>(null), [plan, setPlan] = useState(false), [day, setDay] = useState(localDay()), [why, setWhy] = useState(false), [rated, setRated] = useState(0), ids = o.items.map((g) => g.id);
  const ensure = async () => { if (id) return id; const n = await api.outfits.save({ name: lookName(o.items), items: o.items, occasion: request.occasion, scores: { total: o.score, ...o.scores }, explanation: o.reasons.join(" ") }); setId(n); void qc.invalidateQueries({ queryKey: ["outfits"] }); return n; };
  const wear = useAction(async () => api.outfits.wear(ids, localDay(), await ensure()), [["items"], ["wears"], ["calendar"]], { onSuccess: (n) => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); say(n ? "Logged as worn today." : "Already logged for today."); }, onError: fail });
  const save = useAction(ensure, [], { onSuccess: () => say("Saved to your looks."), onError: fail }), schedule = useAction(async () => api.calendar.schedule(await ensure(), day), [["calendar"]], { onSuccess: () => { setPlan(false); say("Added to your calendar."); }, onError: fail });
  const rate = useAction(async (r: 1 | -1) => { await api.outfits.feedback(ids, r, request.occasion, id); setRated(r); }, [["styling"]], { onSuccess: () => say("Noted. Future looks will take it into account."), onError: fail });
  const share = useAction(async () => { const token = await api.social.invite({ outfit_id: await ensure(), label: lookName(o.items) }); await Share.share({ message: `${SITE}/invite/${token}` }); }, [["invitations"]], { onError: fail });
  const replace = (g: Garment) => { const next = o.items.map((x) => (x.id === swap!.id ? g : x)), s = scoreOutfit(next, request, ctx); setO({ ...o, items: next, ...s, ...explain({ items: next, scores: s.scores }, request, ctx) }); setId(undefined); setSwap(null); };
  const alts = swap ? alternatives(o.items, swap, items, request, ctx, 8) : [];
  return <View><View><Board items={o.items} onPick={setSwap} /><Tag score={o.score} /></View><T className="mt-5 text-sm text-muted">{OCCASION_LABELS[request.occasion]}</T><H className="mt-1">{lookName(o.items)}</H>
    <View className="mt-3 gap-1.5">{o.reasons.map((r) => <T key={r}>{r}</T>)}{o.warnings.map((w) => <T key={w} className="text-rose-ink">{w}</T>)}</View>{o.tips.length > 0 && <View className="mt-3 border-l-2 border-gold pl-4"><T className="text-muted">{o.tips.join(" ")}</T></View>}
    <View className="mt-5 gap-3"><Btn busy={wear.isPending} onPress={() => wear.mutate(undefined)} icon={<Check color={c.bg} size={18} />}>{t("wearToday")}</Btn><View className="flex-row gap-3"><Btn kind="line" className="flex-1" busy={save.isPending} disabled={!!id} onPress={() => save.mutate(undefined)} icon={<Heart color={c.ink} size={18} />}>{id ? t("saved_") : t("save")}</Btn><Btn kind="line" className="flex-1" onPress={() => setPlan(true)} icon={<CalendarPlus color={c.ink} size={18} />}>{t("schedule")}</Btn></View></View>
    <View className="mt-2 flex-row items-center"><IconBtn label={t("like")} disabled={rated === 1} onPress={() => rate.mutate(1)}><ThumbsUp color={rated === 1 ? c.sageInk : c.ink} size={20} /></IconBtn><IconBtn label={t("dislike")} disabled={rated === -1} onPress={() => rate.mutate(-1)}><ThumbsDown color={rated === -1 ? c.roseInk : c.ink} size={20} /></IconBtn>{!!SITE && <IconBtn label={t("share")} onPress={() => share.mutate(undefined)}><Share2 color={c.ink} size={20} /></IconBtn>}<Btn kind="quiet" className="ml-auto" onPress={() => setWhy(true)}>How it scored</Btn></View>
    <Sheet open={!!swap} onClose={() => setSwap(null)} title={`Replace ${swap?.name ?? ""}`}>{alts.length ? <View className="flex-row flex-wrap justify-between">{alts.map((a) => <Pressable key={a.item.id} accessibilityRole="button" onPress={() => replace(a.item)} className="mb-5 w-[48%]"><Piece item={a.item} {...piece(a.item)} className="h-40 bg-panel/50 p-3" /><T className="mt-2 text-sm">{a.item.name}</T><T className="text-sm text-muted">Look scores {a.score}</T></Pressable>)}</View> : <T className="text-muted">Nothing else you own and have available fits here.</T>}</Sheet>
    <Sheet open={plan} onClose={() => setPlan(false)} title="Schedule this look"><DateField label="Day" value={day} min={localDay()} onChange={setDay} /><Btn busy={schedule.isPending} onPress={() => schedule.mutate(undefined)}>Add to calendar</Btn></Sheet>
    <Sheet open={why} onClose={() => setWhy(false)} title="How it scored">{(Object.keys(LABEL) as ScoreKey[]).map((k) => <Meter key={k} label={LABEL[k]} value={o.scores[k]} />)}<T className="text-sm text-muted">Styling heuristics from DrapeMind’s rules and your feedback, not predictions.</T></Sheet></View>;
}
/** A saved look's own pieces, scored again with today's rules. */
export function useRebuild() { const items = useItems(), ctx = useStyling(); return (ids: string[], request: OutfitRequest): Outfit | null => { const mine = ids.flatMap((i) => items.find((g) => g.id === i) ?? []); if (!mine.length) return null; const s = scoreOutfit(mine, request, ctx); return { key: ids.join("+"), items: mine, ...s, ...explain({ items: mine, scores: s.scores }, request, ctx) }; }; }
