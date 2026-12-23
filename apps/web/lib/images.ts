import { colourName, distance } from "@drapemind/recommendation-engine";
import type { Colour } from "@drapemind/shared-types";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export async function decode(file: Blob): Promise<ImageBitmap> {
  if (!TYPES.includes(file.type)) throw new Error("Use a JPEG, PNG or WebP photo.");
  if (file.size > 25 * 1024 * 1024) throw new Error("That photo is over 25 MB. Choose a smaller one.");
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => { throw new Error("This photo could not be opened. Save it as a JPEG and try again."); });
  if (bmp.width < 120 || bmp.height < 120) throw new Error("That photo is too small to use.");
  return bmp;
}
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
const canvasOf = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** Redrawing onto a canvas both resizes and drops EXIF, including location. box is [ymin,xmin,ymax,xmax] in thousandths. */
export function draw(src: CanvasImageSource & { width: number; height: number }, max: number, box?: [number, number, number, number] | null) {
  const pad = 25, [t, l, b, r] = box ? [Math.max(0, box[0] - pad), Math.max(0, box[1] - pad), Math.min(1000, box[2] + pad), Math.min(1000, box[3] + pad)] : [0, 0, 1000, 1000];
  const sw = Math.max(1, (src.width * (r - l)) / 1000), sh = Math.max(1, (src.height * (b - t)) / 1000), k = Math.min(1, max / Math.max(sw, sh)), c = canvasOf(Math.round(sw * k), Math.round(sh * k));
  c.getContext("2d", { willReadFrequently: true })!.drawImage(src, (src.width * l) / 1000, (src.height * t) / 1000, sw, sh, 0, 0, c.width, c.height);
  return c;
}
export const toBlob = (c: HTMLCanvasElement, q = 0.86) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("This browser could not save the photo."))), "image/webp", q));
export async function toBase64(b: Blob) { const u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return { mime: b.type, data: btoa(s) }; }
export const pixels = (c: HTMLCanvasElement): Pixels => c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);

/**
 * Cuts a garment from a plain background: samples the border, checks that it is even, then floods inwards.
 * Returns null when the background is too busy to trust, so the caller can offer the model or keep the photo.
 */
export function plainCutout({ data, width: w, height: h }: Pixels, tolerance = 34): Uint8Array | null {
  const edge: number[] = [];
  for (let x = 0; x < w; x += 2) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 2) edge.push(y * w, y * w + w - 1);
  const med = [0, 1, 2].map((c) => edge.map((i) => data[i * 4 + c]).sort((a, b) => a - b)[edge.length >> 1]);
  const off = (i: number) => Math.hypot(data[i * 4] - med[0], data[i * 4 + 1] - med[1], data[i * 4 + 2] - med[2]);
  if (edge.filter((i) => off(i) < tolerance).length / edge.length < 0.82) return null;
  const mask = new Uint8Array(w * h).fill(255), stack = edge.filter((i) => off(i) < tolerance);
  stack.forEach((i) => (mask[i] = 0));
  while (stack.length) {
    const i = stack.pop()!, x = i % w;
    for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < w * h && mask[n] && off(n) < tolerance) { mask[n] = 0; stack.push(n); }
  }
  const kept = mask.reduce((s, v) => s + (v ? 1 : 0), 0) / mask.length;
  return kept > 0.04 && kept < 0.96 ? mask : null;
}
/** Applies a 0–255 mask with a soft edge and trims the empty margin. */
export function applyMask(src: HTMLCanvasElement, mask: Uint8Array | Uint8ClampedArray): HTMLCanvasElement {
  const { width: w, height: h } = src, ctx = src.getContext("2d")!, img = ctx.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w && b < h) { s += mask[b * w + a]; n++; } }
    const alpha = Math.min(mask[y * w + x], s / n); img.data[(y * w + x) * 4 + 3] = alpha;
    if (alpha > 40) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  const full = canvasOf(w, h); full.getContext("2d")!.putImageData(img, 0, 0);
  if (x1 <= x0) return full;
  const out = canvasOf(x1 - x0 + 1, y1 - y0 + 1); out.getContext("2d", { willReadFrequently: true })!.drawImage(full, -x0, -y0); return out;
}
/** Dominant colours by greedy clustering of opaque pixels. Without a cutout, the centre of the photo counts most. */
export function dominantColours({ data, width: w, height: h }: Pixels, max = 3): (Colour & { proportion: number })[] {
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 6000))), clusters: { r: number; g: number; b: number; n: number }[] = []; let total = 0, opaque = true;
  for (let i = 3; i < data.length; i += 4 * 97) if (data[i] < 200) { opaque = false; break; }
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    if (opaque && (Math.abs(x / w - 0.5) > 0.3 || Math.abs(y / h - 0.5) > 0.35)) continue;
    const i = (y * w + x) * 4; if (data[i + 3] < 200) continue;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]; total++;
    const c = clusters.find((k) => Math.hypot(k.r / k.n - r, k.g / k.n - g, k.b / k.n - b) < 46);
    if (c) { c.r += r; c.g += g; c.b += b; c.n++; } else clusters.push({ r, g, b, n: 1 });
  }
  const out: (Colour & { proportion: number })[] = [];
  for (const c of clusters.sort((a, b) => b.n - a.n)) {
    const hex = "#" + [c.r, c.g, c.b].map((v) => Math.round(v / c.n).toString(16).padStart(2, "0")).join("").toUpperCase(), proportion = c.n / Math.max(1, total);
    if (proportion < 0.07 || out.length >= max || out.some((o) => distance(o.hex, hex) < 0.09)) continue;
    out.push({ hex, name: colourName(hex), proportion });
  }
  return out;
}
