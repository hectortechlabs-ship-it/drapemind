"use client";
import { motion } from "framer-motion";
import { useState } from "react";
/** Horizontal bars, one hue: magnitude only. Every bar carries its own label and value, so no legend is needed. */
export function Bars({ data, format = String, swatch }: { data: [string, number][]; format?: (n: number) => string; swatch?: (label: string) => string | undefined }) {
  const max = Math.max(1, ...data.map(([, v]) => v));
  return <dl className="grid grid-cols-[minmax(6rem,max-content)_1fr_max-content] items-center gap-x-4 gap-y-2.5">{data.map(([l, v], i) => <div key={l} className="group contents"><dt className="flex items-center gap-2 text-sm">{swatch && <span aria-hidden className="size-3.5 rounded-full border border-ink/15" style={{ background: swatch(l) }} />}{l}</dt><dd className="h-3" aria-hidden><motion.span className="block h-full rounded-r-[3px] bg-ink/75 transition-colors group-hover:bg-gold-ink" initial={{ width: 0 }} whileInView={{ width: `${(v / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.03 }} /></dd><dd className="text-right text-sm tabular-nums">{format(v)}</dd></div>)}</dl>;
}
/** Monthly columns with a value on hover, focus or tap, and a table for screen readers. */
export function Columns({ data, format, label }: { data: [string, number][]; format: (n: number) => string; label: string }) {
  const [at, setAt] = useState<number | null>(null), max = Math.max(1, ...data.map(([, v]) => v)), peak = data.findIndex(([, v]) => v === max), show = at ?? peak;
  return <figure><p className="mb-2 h-6 text-sm">{data[show] && <><span className="font-medium tabular-nums">{format(data[show][1])}</span> <span className="text-muted">in {data[show][0]}{at === null ? ", the highest" : ""}</span></>}</p>
    <div className="flex h-40 items-end gap-1 border-b border-line" onMouseLeave={() => setAt(null)}>{data.map(([m, v], i) => <button key={m} type="button" aria-label={`${m}: ${format(v)}`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)} className="flex h-full flex-1 items-end justify-center"><span className={`block w-full max-w-8 rounded-t-[3px] ${i === show ? "bg-gold-ink" : "bg-ink/70"}`} style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }} /></button>)}</div>
    <div className="mt-1.5 flex justify-between text-xs text-muted"><span>{data[0]?.[0]}</span><span>{data.at(-1)?.[0]}</span></div><figcaption className="sr-only">{label}</figcaption></figure>;
}
