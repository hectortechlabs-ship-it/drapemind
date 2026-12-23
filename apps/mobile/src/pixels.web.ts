import type { Pixels } from "@drapemind/recommendation-engine";
/** The browser build is only used for checks, and a canvas does there what Skia does on a phone. */
const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
export async function readPixels(base64: string): Promise<Pixels | null> {
  const img = new Image(); img.src = `data:image/webp;base64,${base64}`; await img.decode();
  const c = canvas(img.width, img.height), x = c.getContext("2d")!; x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height);
}
export async function encode(p: Pixels): Promise<string | null> {
  const c = canvas(p.width, p.height); c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.width, p.height), 0, 0); return c.toDataURL("image/webp", 0.88).split(",")[1];
}
