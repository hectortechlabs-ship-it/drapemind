"use client";
import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { DECISIONS, type PurchaseReport } from "@drapemind/recommendation-engine";
import { OCCASION_LABELS, type Currency, type Garment } from "@drapemind/shared-types";
import { money, plural } from "@drapemind/utilities";
import { Dot, GarmentArt, Piece } from "./garment";
import { Meter, OutfitBoard } from "./outfit";
import { cn } from "./ui";

/** The number counts up to the real score; the needle and the words arrive with it. */
export function ScoreDial({ score, decision }: { score: number; decision: PurchaseReport["decision"] }) {
  const still = useReducedMotion(), [n, setN] = useState(still ? score : 0), tone = DECISIONS[decision].tone;
  useEffect(() => { if (still) return setN(score); const c = animate(0, score, { duration: 1.1, ease: [0.22, 0.9, 0.24, 1], onUpdate: (v) => setN(Math.round(v)) }); return () => c.stop(); }, [score, still]);
  const col = tone === "yes" ? "var(--sage-ink)" : tone === "maybe" ? "var(--gold-ink)" : "var(--rose-ink)";
  return <div className="relative w-full max-w-[19rem]" role="img" aria-label={`Wardrobe score ${score} out of 100. ${DECISIONS[decision].label}.`}><svg viewBox="0 0 200 118" className="w-full">{Array.from({ length: 51 }, (_, i) => { const a = Math.PI * (1 - i / 50), r = i % 5 ? 84 : 78, on = i * 2 <= n; return <line key={i} x1={100 + 92 * Math.cos(a)} y1={108 - 92 * Math.sin(a)} x2={100 + r * Math.cos(a)} y2={108 - r * Math.sin(a)} stroke={on ? col : "var(--line)"} strokeWidth={i % 5 ? 1.4 : 2.4} />; })}</svg><div className="absolute inset-x-0 bottom-0 text-center"><span className="font-serif text-[5.2rem] leading-[.85] tabular-nums">{n}</span></div></div>;
}
export function Report({ g, r, wardrobe, url, photo, children }: { g: Garment; r: PurchaseReport; wardrobe: Garment[]; url?: (g: Garment) => string | undefined; photo?: string | null; children?: React.ReactNode }) {
  const by = useMemo(() => new Map([...wardrobe, g].map((x) => [x.id, x])), [wardrobe, g]), look = (id: string) => by.get(id), u = (x: Garment) => (x.id === g.id ? photo ?? undefined : url?.(x)), [all, setAll] = useState(false);
  const tone = DECISIONS[r.decision].tone;
  return <article aria-live="polite">
    <section className="grid items-center gap-8 md:grid-cols-[auto_1fr] md:gap-14"><div className="flex items-end gap-6"><ScoreDial score={r.score} decision={r.decision} /></div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}><p className="text-muted">{g.name}{g.price ? `, ${money(g.price, g.currency)}` : ""}</p><h2 className={cn("mt-1 text-5xl", tone === "yes" ? "text-sage-ink" : tone === "maybe" ? "text-gold-ink" : "text-rose-ink")}>{DECISIONS[r.decision].label}</h2><p className="mt-3 max-w-prose text-lg">{r.reason}</p>{r.costPerWear && <p className="mt-2 text-muted">About {money(r.costPerWear.value, g.currency as Currency)} per wear, if you wear it {r.costPerWear.wears} times. An estimate based on {r.costPerWear.basis}.</p>}<div className="mt-6 flex flex-wrap gap-3">{children}</div></motion.div></section>
    <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-2">
      <section><h3 className="mb-4 text-2xl">{r.unlocks ? `Opens ${plural(r.unlocks, "new look")}` : "Opens no new looks"}</h3><p className="mb-5 text-muted">Your wardrobe makes {plural(r.before, "look")} today, counting near-identical pieces once.</p>{r.looks.length > 0 && <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">{r.looks.slice(0, 6).map((l) => <li key={l.ids.join()}><OutfitBoardWith ids={l.ids} look={look} url={u} /><span className="mt-1.5 block text-sm">{OCCASION_LABELS[l.occasion]} <span className="text-muted tabular-nums">{l.score}</span></span></li>)}</ul>}</section>
      <section><h3 className="mb-4 text-2xl">How it scored</h3><div className="space-y-4">{r.factors.map((f) => <Meter key={f.key} label={f.label} value={f.value} note={f.note} />)}</div></section>
      {r.similar.length > 0 && <section><h3 className="mb-4 text-2xl">You already own</h3><ul className="flex flex-wrap gap-5">{r.similar.map((s) => { const x = look(s.id); return x && <li key={s.id} className="w-28 text-sm"><Piece item={x} url={u(x)} className="h-32 w-full" /><span className="mt-1.5 block">{x.name}</span><span className="text-muted">{Math.round(s.similarity * 100)}% alike</span></li>; })}</ul></section>}
      {r.alternativeColours.length > 0 && <section><h3 className="mb-4 text-2xl">It would do more in</h3><ul className="flex gap-6">{r.alternativeColours.map((c) => <li key={c.hex} className="w-28 text-sm"><GarmentArt g={{ ...g, colours: [c] }} className="h-32 w-full" /><span className="mt-1.5 flex items-center gap-1.5"><Dot hex={c.hex} />{c.name}</span><span className="text-muted">{plural(c.unlocks, "new look")}</span></li>)}</ul></section>}
      <section className="lg:col-span-2"><h3 className="mb-4 text-2xl">Works with {r.compatible.length >= 24 ? "at least 24" : r.compatible.length} pieces</h3><ul className="scroller flex flex-wrap gap-5">{r.compatible.slice(0, all ? 24 : 8).map((c) => { const x = look(c.id); return x && <li key={c.id} className="w-24 text-sm"><Piece item={x} url={u(x)} className="h-28 w-full" /><span className="mt-1 block truncate">{x.name}</span></li>; })}</ul>{r.compatible.length > 8 && !all && <button className="mt-4 min-h-11 underline underline-offset-4" onClick={() => setAll(true)}>Show the rest</button>}</section></div>
    <p className="mt-10 text-sm text-muted">The score follows fixed rules over your wardrobe. It is styling guidance and not a promise.</p></article>;
}
function OutfitBoardWith({ ids, look, url }: { ids: string[]; look: (id: string) => Garment | undefined; url: (g: Garment) => string | undefined }) { void url; return <OutfitBoard items={ids.flatMap((i) => look(i) ?? [])} animate={false} />; }
