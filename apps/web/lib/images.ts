import { cutPixels, dominantColours, plainCutout, type Pixels } from "@drapemind/recommendation-engine";
export { dominantColours, plainCutout };

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export async function decode(file: Blob): Promise<ImageBitmap> {
  if (!TYPES.includes(file.type)) throw new Error("Use a JPEG, PNG or WebP photo.");
  if (file.size > 25 * 1024 * 1024) throw new Error("That photo is over 25 MB. Choose a smaller one.");
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => { throw new Error("This photo could not be opened. Save it as a JPEG and try again."); });
  if (bmp.width < 120 || bmp.height < 120) throw new Error("That photo is too small to use.");
  return bmp;
}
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

export function applyMask(src: HTMLCanvasElement, mask: Uint8Array | Uint8ClampedArray): HTMLCanvasElement {
  const cut = cutPixels(pixels(src), mask), out = canvasOf(cut.width, cut.height);
  out.getContext("2d", { willReadFrequently: true })!.putImageData(new ImageData(cut.data as Uint8ClampedArray<ArrayBuffer>, cut.width, cut.height), 0, 0); return out;
}
