"use client";
import { Camera, ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "./ui";
export function PhotoInput({ onFiles, multiple, hint, scanning, facing = "environment" }: { onFiles: (f: File[]) => void; multiple?: boolean; hint?: string; scanning?: boolean; facing?: "environment" | "user" }) {
  const cam = useRef<HTMLInputElement>(null), lib = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), take = (l: FileList | null) => { const f = [...(l ?? [])].filter((x) => x.type.startsWith("image/")); if (f.length) onFiles(multiple ? f : f.slice(0, 1)); };
  return <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }} className={cn("fabric relative overflow-hidden border border-dashed p-6 transition-colors sm:p-10", over ? "border-ink bg-panel" : "border-ink/30 bg-panel/40")}>
    {scanning && <span aria-hidden className="absolute inset-x-0 z-10 h-0.5 animate-[scan_2.2s_ease-in-out_infinite] bg-gold shadow-[0_0_16px_4px_rgba(199,166,107,.5)]" />}
    <div className="grid gap-3 sm:grid-cols-2"><button type="button" onClick={() => cam.current?.click()} className="flex min-h-28 flex-col items-start justify-end gap-3 bg-ink p-5 text-left text-bg transition-opacity hover:opacity-90"><Camera className="size-7" />Take photo</button><button type="button" onClick={() => lib.current?.click()} className="flex min-h-28 flex-col items-start justify-end gap-3 border border-ink/25 bg-surface p-5 text-left transition-colors hover:border-ink"><ImagePlus className="size-7" />{multiple ? "Choose photos" : "Choose a photo"}</button></div>
    <input ref={cam} type="file" accept="image/*" capture={facing} hidden aria-label="Camera" onChange={(e) => { take(e.target.files); e.target.value = ""; }} /><input ref={lib} data-testid="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} hidden aria-label="Photos" onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
    {hint && <p className="mt-4 text-sm text-muted">{hint}</p>}</div>;
}
/** Wipe between the original and the cutout: drag, or use the arrow keys. */
export function Reveal({ before, after, alt }: { before: string; after: string; alt: string }) {
  const [x, setX] = useState(50);
  return <div className="relative aspect-square overflow-hidden bg-[repeating-conic-gradient(var(--sunken)_0_25%,var(--surface)_0_50%)] bg-[length:20px_20px]"><img src={after} alt={alt} className="absolute inset-0 size-full object-contain p-3" /><div className="absolute inset-0 bg-panel" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><img src={before} alt="" className="size-full object-contain" /></div><span aria-hidden className="absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${x}%` }} /><input type="range" aria-label="Compare the photo with the cutout" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))} className="absolute inset-0 size-full cursor-ew-resize opacity-0" /></div>;
}
