"use client";
import { memo, useId } from "react";
import type { Garment } from "@drapemind/shared-types";
import { artFor, FABRIC, paints } from "@drapemind/design-tokens";
import { pathOf, useThumbs, type Item } from "@drapemind/api-client";
import { cn } from "./ui";

type Drawable = Pick<Garment, "category" | "colours" | "pattern"> & { name?: string; tags?: string[] };
/** The drawn stand-in for a garment, in its real colours and pattern. */
export const GarmentArt = memo(function GarmentArt({ g, className, title }: { g: Drawable; className?: string; title?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, ""), p = paints(g.colours[0]?.hex ?? "#808285", g.colours[1]?.hex), f = FABRIC[g.pattern];
  return <svg viewBox="0 0 200 240" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
    {f && <defs><pattern id={id} width={f.size} height={f.size} patternUnits="userSpaceOnUse"><path d={f.d} {...(f.mode === "fill" ? { fill: p.accent } : { fill: "none", stroke: p.accent, strokeWidth: f.w })} /></pattern></defs>}
    {artFor(g).map((l, i) => { const one = (t?: string) => l.role === "line" ? <path d={l.d} fill="none" stroke={p.line} strokeWidth={l.w ?? 1.3} strokeLinecap="round" transform={t} /> : <g transform={t}><path d={l.d} fill={p[l.role]} fillRule="evenodd" />{f && l.role === "fill" && <path d={l.d} fill={`url(#${id})`} fillRule="evenodd" />}</g>;
      return <g key={i}>{one()}{l.both && one("translate(200 0) scale(-1 1)")}</g>; })}
  </svg>;
});
/** Photo when there is one, drawing when there is not. Photos come from signed URLs that expire. */
export const Piece = memo(function Piece({ item, url, className }: { item: Garment; url?: string; className?: string }) {
  if (url) return <img src={url} alt={item.name} loading="lazy" decoding="async" className={cn("object-contain", className)} draggable={false} />;
  return <GarmentArt g={item} className={className} title={item.name} />;
});
export function usePieceUrl() { const thumbs = useThumbs(); return (g: Garment) => { const p = pathOf(g as Item, "thumbnail"); return p ? thumbs[p] : undefined; }; }
export const Dot = ({ hex, className }: { hex: string; className?: string }) => <span aria-hidden className={cn("inline-block size-3.5 shrink-0 rounded-full border border-ink/15", className)} style={{ background: hex }} />;
export const Hanger = ({ className }: { className?: string }) => <svg viewBox="0 0 120 46" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M60 20 V15 C68 13 69 3 60 3 C55 3 52 6 52 9" /><path d="M60 20 L10 40 C6 42 7 44 11 44 L109 44 C113 44 114 42 110 40 Z" /></svg>;
