"use client";
import { useCallback, useState } from "react";
import { detection, type Detected, type ItemInput } from "@drapemind/validation";
import { draftFrom } from "@drapemind/ai";
import { useAiStatus, useApi } from "@drapemind/api-client";
import { applyMask, decode, dominantColours, draw, pixels, plainCutout, toBase64, toBlob } from "./images";
import { useUi } from "./store";

export interface Draft { id: string; stage: string; busy: boolean; error?: string; photo?: Blob; cutout?: Blob; photoUrl?: string; cutoutUrl?: string; initial: Partial<ItemInput>; guess?: string | null; confidence?: number | null; embedding?: number[] | null; twins?: string[]; canvas?: HTMLCanvasElement }
let n = 0;
/** Photo → resize and strip metadata → recognise → cut out → colours → draft for the person to check. */
export function useIntake(action: "wardrobe" | "candidate" | "inspiration" = "wardrobe") {
  const api = useApi(), cloud = !!useAiStatus().data?.providers.length, deviceAi = useUi((s) => s.deviceAi), [drafts, setDrafts] = useState<Draft[]>([]);
  const patch = useCallback((id: string, d: Partial<Draft>) => setDrafts((s) => s.map((x) => (x.id === id ? { ...x, ...d } : x))), []);
  const build = useCallback(async (d: Draft, src: HTMLCanvasElement, found: Detected | null) => {
    patch(d.id, { stage: "Cutting it out", canvas: src }); const photo = await toBlob(src), mask = plainCutout(pixels(src)), cut = mask ? applyMask(src, mask) : null, cutout = cut ? await toBlob(cut) : undefined;
    patch(d.id, { stage: "Reading the colours", photo, cutout, photoUrl: URL.createObjectURL(photo), cutoutUrl: cutout && URL.createObjectURL(cutout) });
    const colours = dominantColours(pixels(cut ?? src)).map(({ hex, name }) => ({ hex, name })); let initial: Partial<ItemInput> = { colours: colours.length ? colours : [{ hex: "#808285", name: "Grey" }] }, guess: string | null = null, confidence: number | null = null, embedding: number[] | null = null, twins: string[] = [];
    if (found) { const f = draftFrom(found); guess = f.guess; confidence = found.confidence; const { guess: _g, ...rest } = f; initial = { ...rest, colours: rest.colours?.length ? rest.colours : initial.colours }; }
    if (deviceAi) try {
      patch(d.id, { stage: "Recognising it on this device" }); const { recognise } = await import("./vision"), r = await recognise(cutout ?? photo, (p) => patch(d.id, { stage: p < 100 ? `Downloading the recogniser, ${p}%` : "Recognising it on this device" })); embedding = r.embedding;
      if (!found) { initial = { ...initial, category: r.category, pattern: r.pattern }; confidence = r.confidence; } twins = (await api.items.similarTo(r.embedding, 0.9)).map((x) => x.item_id);
    } catch (e) { console.error(e); if (!found) patch(d.id, { error: "On-device recognition could not run here. Fill in the details yourself." }); }
    patch(d.id, { stage: "", busy: false, initial, guess, confidence, embedding, twins });
  }, [api, deviceAi, patch]);
  const add = useCallback(async (files: File[]) => {
    await Promise.all(files.slice(0, 30).map(async (file, i) => {
      await new Promise((r) => setTimeout(r, i * 60)); const d: Draft = { id: `d${++n}`, stage: "Opening the photo", busy: true, initial: {} }; setDrafts((s) => [...s, d]);
      try {
        const bmp = await decode(file), src = draw(bmp, 1400); let found: Detected[] = [];
        if (cloud) try { patch(d.id, { stage: "Recognising the pieces" }); found = detection.parse(await api.services.vision(action, [await toBase64(await toBlob(draw(src, 1024), 0.8))])).items; } catch (e) { patch(d.id, { error: e instanceof Error ? e.message : undefined }); }
        if (found.length <= 1) return await build(d, found[0]?.box ? draw(bmp, 1400, found[0].box) : src, found[0] ?? null);
        const extra = found.slice(1).map(() => ({ id: `d${++n}`, stage: "Separating the pieces", busy: true, initial: {} })); setDrafts((s) => s.flatMap((x) => (x.id === d.id ? [x, ...extra] : [x])));
        await Promise.all(found.map((f, k) => build(k ? extra[k - 1] : d, f.box ? draw(bmp, 1400, f.box) : src, f)));
      } catch (e) { patch(d.id, { busy: false, stage: "", error: e instanceof Error ? e.message : "This photo could not be read." }); }
    }));
  }, [action, api, build, cloud, patch]);
  /** Runs the segmentation model on this device, for photos with a busy background. */
  const deepCut = useCallback(async (d: Draft) => {
    if (!d.canvas || !d.photo) return; patch(d.id, { busy: true, stage: "Preparing the cutout model" });
    try { const { modelMask } = await import("./vision"), src = draw(d.canvas, 1400), mask = await modelMask(d.photo, src.width, src.height, (p) => patch(d.id, { stage: p < 100 ? `Downloading the cutout model, ${p}%` : "Cutting it out" })), cut = applyMask(src, mask), cutout = await toBlob(cut); patch(d.id, { cutout, cutoutUrl: URL.createObjectURL(cutout), busy: false, stage: "" }); }
    catch (e) { console.error(e); patch(d.id, { busy: false, stage: "", error: "The cutout model could not run on this device. The original photo is kept." }); }
  }, [patch]);
  const drop = useCallback((id: string) => setDrafts((s) => s.filter((x) => { if (x.id === id) { if (x.photoUrl) URL.revokeObjectURL(x.photoUrl); if (x.cutoutUrl) URL.revokeObjectURL(x.cutoutUrl); } return x.id !== id; })), []);
  const save = useCallback(async (d: Draft, v: ItemInput) => { const best = d.cutout ?? d.photo; const thumb = best ? await toBlob(draw(await createImageBitmap(best), 480), 0.82) : null;
    return api.items.create(v, [...(d.photo ? [{ kind: "original" as const, file: d.photo }] : []), ...(d.cutout ? [{ kind: "cutout" as const, file: d.cutout }] : []), ...(thumb ? [{ kind: "thumbnail" as const, file: thumb }] : [])], { ai_confidence: d.confidence ?? null, user_verified: true }, d.embedding); }, [api]);
  return { drafts, add, drop, save, deepCut, patch, cloud };
}
