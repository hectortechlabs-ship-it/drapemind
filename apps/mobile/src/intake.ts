import { draftFrom } from "@drapemind/ai";
import type { ImageKind } from "@drapemind/api-client";
import { cutPixels, dominantColours, plainCutout } from "@drapemind/recommendation-engine";
import { detection, type ItemInput } from "@drapemind/validation";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { encode, readPixels } from "./pixels";
import { api } from "./supabase";

export const bytes = (b64: string): ArrayBuffer => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
/** Redrawing resizes the photo and drops its metadata, including where it was taken. */
export async function shrink(uri: string, max: number, quality = 0.82) {
  const img = await ImageManipulator.manipulate(uri).renderAsync(), k = max / Math.max(img.width, img.height);
  if (Math.min(img.width, img.height) < 120) throw new Error("That photo is too small to use.");
  const ctx = ImageManipulator.manipulate(uri); if (k < 1) ctx.resize(img.width >= img.height ? { width: max } : { height: max });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.WEBP, compress: quality, base64: true });
  return { uri: out.uri, base64: out.base64! };
}
export interface Draft { photo: string; cutout: string | null; preview: string; initial: Partial<ItemInput>; guess: string | null; confidence: number | null; note: string | null }
/** Photo to draft: tidy, recognise when a service is connected, cut out, read colours. The person always checks it. */
export async function intake(uri: string, cloud: { recognise: boolean; cutout: boolean }, action: "wardrobe" | "candidate", step: (s: string) => void): Promise<Draft> {
  step("Tidying the photo"); const photo = await shrink(uri, 1400);
  let found: ReturnType<typeof detection.parse>["items"][number] | undefined, note: string | null = null;
  if (cloud.recognise) try { step("Recognising it"); const small = await shrink(uri, 1024, 0.8), all = detection.parse(await api.services.vision(action, [{ mime: "image/webp", data: small.base64 }])).items; found = all[0]; if (all.length > 1) note = `We saw ${all.length} pieces and used the clearest one. Photograph the others separately.`; } catch (e) { note = e instanceof Error ? e.message : null; }
  step("Cutting it out"); await new Promise((r) => setTimeout(r, 30));
  const px = await shrink(uri, 640, 0.95).then((s) => readPixels(s.base64)).catch(() => null), mask = px && plainCutout(px), cut = px && mask ? cutPixels(px, mask) : null, own = cut ? await encode(cut) : null;
  // A busy background needs the image worker, when there is one and the person allows it. Otherwise the plain photo is kept.
  const remote = !own && cloud.cutout ? await api.services.cutout({ mime: "image/webp", data: photo.base64 }).catch(() => null) : null, cutout = own ?? remote?.data ?? null;
  step("Reading the colours"); const base = cut ?? (remote ? await readPixels(remote.data).catch(() => px) : px), seen = base ? dominantColours(base).map(({ hex, name }) => ({ hex, name })) : [], colours = seen.length ? seen : [{ hex: "#808285", name: "Grey" }];
  const { guess = null, ...rest } = found ? draftFrom(found) : { guess: null };
  return { photo: photo.base64, cutout, preview: `data:image/webp;base64,${cutout ?? photo.base64}`, initial: { ...rest, colours: (rest as Partial<ItemInput>).colours?.length ? (rest as Partial<ItemInput>).colours : colours }, guess, confidence: found?.confidence ?? null, note };
}
export async function photosOf(d: Pick<Draft, "photo" | "cutout">): Promise<{ kind: ImageKind; file: ArrayBuffer }[]> {
  const thumb = await shrink(`data:image/webp;base64,${d.cutout ?? d.photo}`, 480);
  return [{ kind: "original", file: bytes(d.photo) }, ...(d.cutout ? [{ kind: "cutout" as const, file: bytes(d.cutout) }] : []), { kind: "thumbnail", file: bytes(thumb.base64) }];
}
