"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Check, Heart, Lock, LockOpen, RefreshCw, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Garment, Outfit, OutfitRequest } from "@drapemind/shared-types";
import { OCCASION_LABELS } from "@drapemind/shared-types";
import { useAction, useApi, useItems, useLocale, useStyling } from "@drapemind/api-client";
import { alternatives, explain, scoreOutfit } from "@drapemind/recommendation-engine";
import { localDay, translator } from "@drapemind/utilities";
import { fail, say } from "@/lib/store";
import type { Step } from "@/lib/looks";
import { Breakdown, OutfitBoard, SwingTag } from "./outfit";
import { Piece, usePieceUrl } from "./garment";
import { Button, cn, Dialog, Field, Input } from "./ui";

export const Steps = ({ steps }: { steps: Step[] }) => <ol aria-live="polite" className="fabric min-h-64 space-y-3 bg-panel/50 p-8"><AnimatePresence>{steps.map((s) => <motion.li key={s.label} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="flex items-baseline gap-3 font-serif text-2xl"><span className={cn("size-2 shrink-0 rounded-full", s.done ? "bg-sage-ink" : "animate-pulse bg-gold")} />{s.label}{s.detail && <span className="font-sans text-base text-muted">{s.detail}</span>}</motion.li>)}</AnimatePresence></ol>;
export const lookName = (items: Garment[]) => items.filter((g) => !["belt", "watch", "bag"].includes(g.category)).slice(0, 2).map((g) => g.name).join(" with ");

/** One complete look with everything that can be done to it. */
export function Look({ outfit: initial, request, locked = [], onLock, source = "generated", savedId }: { outfit: Outfit; request: OutfitRequest; locked?: string[]; onLock?: (id: string) => void; source?: string; savedId?: string }) {
  const api = useApi(), qc = useQueryClient(), t = translator(useLocale()), wardrobe = useItems(), ctx = useStyling(), url = usePieceUrl();
  const [o, setO] = useState(initial), [id, setId] = useState(savedId), [swap, setSwap] = useState<Garment | null>(null), [plan, setPlan] = useState(false), [day, setDay] = useState(localDay()), [detail, setDetail] = useState(false), [rated, setRated] = useState(0);
  const ids = o.items.map((g) => g.id);
  const ensure = async () => { if (id) return id; const n = await api.outfits.save({ name: lookName(o.items), items: o.items, occasion: request.occasion, source, scores: { total: o.score, ...o.scores }, explanation: o.reasons.join(" ") }); setId(n); void qc.invalidateQueries({ queryKey: ["outfits"] }); return n; };
  const wear = useAction(async () => { const outfit = await ensure(), n = await api.outfits.wear(ids, localDay(), outfit); return { n }; }, [["items"], ["wears"], ["calendar"]], { onSuccess: ({ n }) => say(n ? "Logged as worn today." : "Already logged for today."), onError: fail });
  const save = useAction(ensure, [["outfits"]], { onSuccess: () => say("Saved to your looks."), onError: fail });
  const schedule = useAction(async () => api.calendar.schedule(await ensure(), day), [["calendar"], ["outfits"]], { onSuccess: () => { setPlan(false); say("Added to your calendar."); }, onError: fail });
  const rate = useAction(async (r: 1 | -1) => { await api.outfits.feedback(ids, r, request.occasion, id); setRated(r); }, [["styling"]], { onSuccess: () => say("Noted. Future looks will take it into account."), onError: fail });
  const share = useAction(async () => { const token = await api.social.invite({ outfit_id: await ensure(), label: lookName(o.items) }); const link = `${location.origin}/invite/${token}`; if (navigator.share) await navigator.share({ title: "A look from my wardrobe", url: link }).catch(() => navigator.clipboard.writeText(link)); else await navigator.clipboard.writeText(link); }, [["invitations"]], { onSuccess: () => say("Link ready. It shows only this look."), onError: fail });
  const replace = (g: Garment) => { const items = o.items.map((x) => (x.id === swap!.id ? g : x)), s = scoreOutfit(items, request, ctx); setO({ ...o, key: items.map((x) => x.id).sort().join("+"), items, ...s, ...explain({ items, scores: s.scores }, request, ctx) }); setId(undefined); setSwap(null); };
  const alts = swap ? alternatives(o.items, swap, wardrobe, request, ctx, 8) : [];
  return <article className="grid gap-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-12">
    <div className="relative"><OutfitBoard key={o.key} items={o.items} onPick={setSwap} /><SwingTag score={o.score} className="absolute right-4 top-0 z-10" /></div>
    <div className="flex flex-col"><p className="text-sm text-muted">{OCCASION_LABELS[request.occasion]}</p><h2 className="mt-1 text-[2.1rem]">{lookName(o.items)}</h2>
      <div className="mt-4 space-y-1.5">{o.reasons.map((r) => <p key={r}>{r}</p>)}</div>
      {o.warnings.map((w) => <p key={w} className="mt-2 text-rose-ink">{w}</p>)}{o.tips.length > 0 && <p className="mt-3 border-l-2 border-gold pl-4 text-muted">{o.tips.join(" ")}</p>}
      <ul className="mt-5 divide-y divide-line border-y border-line">{o.items.map((g) => <li key={g.id} className="flex items-center gap-3 py-2"><Piece item={g} url={url(g)} className="size-11" /><Link href={`/app/wardrobe/${g.id}`} className="min-w-0 flex-1 truncate hover:underline">{g.name}</Link>{onLock && <button type="button" aria-pressed={locked.includes(g.id)} aria-label={`${locked.includes(g.id) ? "Stop keeping" : "Keep"} ${g.name} in new looks`} onClick={() => onLock(g.id)} className={cn("grid size-11 place-items-center", locked.includes(g.id) ? "text-ink" : "text-muted hover:text-ink")}>{locked.includes(g.id) ? <Lock className="size-4" /> : <LockOpen className="size-4" />}</button>}<button type="button" className="min-h-11 px-2 text-sm text-muted underline-offset-4 hover:text-ink hover:underline" onClick={() => setSwap(g)}>{t("replace")}</button></li>)}</ul>
      <div className="mt-5 flex flex-wrap gap-2.5"><Button busy={wear.isPending} onClick={() => wear.mutate(undefined)}><Check />{t("wearToday")}</Button><Button kind="line" busy={save.isPending} disabled={!!id} onClick={() => save.mutate(undefined)}><Heart />{id ? t("saved_") : t("save")}</Button><Button kind="line" onClick={() => setPlan(true)}><CalendarPlus />{t("schedule")}</Button><Button kind="line" busy={share.isPending} onClick={() => share.mutate(undefined)}><Share2 />{t("share")}</Button></div>
      <div className="mt-2 flex flex-wrap items-center gap-1"><Button kind="quiet" size="sm" disabled={rated === 1} onClick={() => rate.mutate(1)}><ThumbsUp />{t("like")}</Button><Button kind="quiet" size="sm" disabled={rated === -1} onClick={() => rate.mutate(-1)}><ThumbsDown />{t("dislike")}</Button><Button kind="quiet" size="sm" aria-expanded={detail} onClick={() => setDetail(!detail)}>How it scored</Button></div>
      {detail && <div className="mt-4"><Breakdown scores={o.scores} /></div>}</div>
    <Dialog open={!!swap} onClose={() => setSwap(null)} title={`Replace ${swap?.name ?? ""}`} description="Pieces you own that work with the rest of this look." wide>{alts.length ? <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">{alts.map((a) => <li key={a.item.id}><button type="button" onClick={() => replace(a.item)} className="w-full text-left hover:opacity-80"><span className="fabric block bg-panel/50 p-3"><Piece item={a.item} url={url(a.item)} className="mx-auto h-32" /></span><span className="mt-2 block text-sm">{a.item.name}</span><span className="text-sm text-muted">Look scores {a.score}</span></button></li>)}</ul> : <p className="text-muted">Nothing else you own and have available fits here.</p>}</Dialog>
    <Dialog open={plan} onClose={() => setPlan(false)} title="Schedule this look"><Field label="Day">{(p) => <Input {...p} type="date" min={localDay()} value={day} onChange={(e) => setDay(e.target.value)} />}</Field><Button className="mt-5" busy={schedule.isPending} disabled={!day} onClick={() => schedule.mutate(undefined)}>Add to calendar</Button></Dialog>
  </article>;
}
export function LookTabs({ outfits, request, ...p }: { outfits: Outfit[]; request: OutfitRequest; locked?: string[]; onLock?: (id: string) => void }) {
  const [at, setAt] = useState(0), url = usePieceUrl(), i = Math.min(at, outfits.length - 1);
  return <div>{outfits.length > 1 && <div role="tablist" aria-label="Looks" className="mb-6 flex gap-3 overflow-x-auto pb-1">{outfits.map((o, n) => <button key={o.key} role="tab" aria-selected={n === i} onClick={() => setAt(n)} className={cn("flex min-w-40 items-center gap-2 border-b-2 pb-2 transition-colors", n === i ? "border-ink" : "border-transparent opacity-60 hover:opacity-100")}><span className="flex -space-x-3">{o.items.slice(0, 3).map((g) => <Piece key={g.id} item={g} url={url(g)} className="size-12" />)}</span><span className="font-serif text-xl tabular-nums">{o.score}</span></button>)}</div>}
    <Look key={outfits[i].key} outfit={outfits[i]} request={request} {...p} /></div>;
}
export const RegenerateIcon = RefreshCw;
