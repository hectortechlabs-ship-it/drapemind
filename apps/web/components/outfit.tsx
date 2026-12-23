"use client";
import { motion, useReducedMotion } from "framer-motion";
import type { Garment, Outfit, ScoreKey } from "@drapemind/shared-types";
import { slotOf } from "@drapemind/recommendation-engine";
import { Piece, usePieceUrl } from "./garment";
import { cn } from "./ui";

type Spot = { left: number; top: number; width: number; z: number; from: [number, number] };
/** An editorial flat lay: each slot has its own place, and what is there shifts to balance what is not. */
export function layout(items: Garment[]): Map<string, Spot> {
  const s = (x: string) => items.filter((g) => slotOf(g) === x), m = new Map<string, Spot>(), layer = s("layer")[0], lone = [...s("onepiece"), ...s("set")][0], drape = s("drape")[0];
  const put = (g: Garment | undefined, left: number, top: number, width: number, z: number, from: [number, number]) => g && m.set(g.id, { left, top, width, z, from });
  if (lone) put(lone, layer ? 26 : 18, 3, 56, 3, [0, -60]);
  if (drape) { put(drape, 10, 4, 58, 3, [-50, 0]); put(s("top")[0], 58, 2, 34, 2, [60, -20]); }
  else put(s("top")[0], layer ? 34 : 9, layer ? 6 : 2, 50, 4, [0, -70]);
  put(layer, lone ? -2 : 2, 1, 46, lone ? 2 : 3, [-80, 0]); put(s("bottom")[0], layer ? 44 : 40, 37, 47, 2, [70, 20]);
  put(s("footwear")[0], lone || drape ? 58 : 8, lone || drape ? 68 : 66, 33, 5, [0, 70]);
  const spots: [number, number, number][] = lone || drape ? [[74, 34, 20], [76, 52, 18], [2, 66, 20], [2, 46, 18]] : [[layer ? 82 : 66, 4, 18], [layer ? 84 : 78, 20, 17], [6, 50, 18], [84, 64, 16]];
  s("accessory").forEach((g, i) => { const [l, t, w] = spots[i % 4]; put(g, l, t, w, 6, [40, -30]); });
  return m;
}
export function OutfitBoard({ items, className, animate = true, onPick }: { items: Garment[]; className?: string; animate?: boolean; onPick?: (g: Garment) => void }) {
  const url = usePieceUrl(), still = useReducedMotion() || !animate, spots = layout(items);
  return <div className={cn("fabric relative aspect-[5/6] w-full overflow-hidden bg-panel/60", className)}>
    {items.map((g, i) => { const p = spots.get(g.id); if (!p) return null;
      const inner = <Piece item={g} url={url(g)} className="h-auto w-full drop-shadow-[0_10px_14px_rgba(25,25,25,.16)]" />;
      return <motion.div key={g.id} className="absolute" style={{ left: `${p.left}%`, top: `${p.top}%`, width: `${p.width}%`, zIndex: p.z }} initial={still ? false : { opacity: 0, x: p.from[0], y: p.from[1], rotate: p.from[0] / 12 }} animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }} transition={{ duration: 0.75, delay: 0.09 * i, ease: [0.22, 0.9, 0.24, 1] }}>
        {onPick ? <button type="button" onClick={() => onPick(g)} aria-label={g.name} className="block w-full transition-transform duration-300 hover:-translate-y-1">{inner}</button> : inner}</motion.div>; })}
  </div>;
}
/** The score as a shop swing tag: the one place a number is allowed to be loud. */
export const SwingTag = ({ score, label, className }: { score: number; label?: string; className?: string }) => (
  <div className={cn("hang relative inline-flex flex-col items-center", className)}><svg viewBox="0 0 40 26" className="h-6 w-9 text-gold" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M20 26 C8 14 14 1 24 2 C33 3 30 14 20 26" /></svg>
    <div className="relative -mt-1 bg-surface px-4 pb-3 pt-5 text-center shadow-[0_6px_18px_rgba(25,25,25,.14)] [clip-path:polygon(18%_0,82%_0,100%_16%,100%_100%,0_100%,0_16%)]"><span className="absolute left-1/2 top-1.5 size-2 -translate-x-1/2 rounded-full bg-panel ring-1 ring-gold" /><span className="block font-serif text-4xl tabular-nums leading-none">{score}</span><span className="text-xs text-muted">{label ?? "out of 100"}</span></div></div>
);
const LABELS: Record<ScoreKey, string> = { colour: "Colour harmony", occasion: "Occasion", preference: "Your taste", weather: "Weather", style: "Style", fit: "Silhouette", rotation: "Rotation", feedback: "Past feedback" };
export const Meter = ({ label, value, note }: { label: string; value: number; note?: string }) => <div><div className="flex justify-between gap-4 text-sm"><span>{label}</span><span className="tabular-nums text-muted">{value}</span></div><div className="mt-1 h-[3px] bg-line" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><motion.div className="h-full bg-ink" initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8, ease: [0.22, 0.9, 0.24, 1] }} /></div>{note && <p className="mt-1 text-sm text-muted">{note}</p>}</div>;
export const Breakdown = ({ scores }: { scores: Outfit["scores"] }) => <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{(Object.keys(LABELS) as ScoreKey[]).map((k) => <Meter key={k} label={LABELS[k]} value={scores[k]} />)}<p className="text-sm text-muted sm:col-span-2">Scores are styling heuristics from DrapeMind’s rules and your feedback, not predictions.</p></div>;
