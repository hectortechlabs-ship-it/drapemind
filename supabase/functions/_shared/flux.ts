// The wire format of FLUX.2 [klein] 4B on Cloudflare Workers AI. No imports that run, so it can be tested without a server.
// https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/
export const FLUX = "@cf/black-forest-labs/flux-2-klein-4b";
export interface Worn { category: string; name: string; colours: string[]; pattern: string }

const NOUN: Record<string, string> = { tshirt: "T-shirt", top: "top", cargo: "cargo trousers", footwear: "shoes", ethnic: "ethnic outfit", sportswear: "sports outfit" };
export const describe = (g: Worn) => [...g.colours.slice(0, 2), g.pattern === "solid" ? "" : g.pattern, NOUN[g.category] ?? g.category].filter(Boolean).join(" ").toLowerCase();

/** Each picture after the first shows one or two garments, such as trousers with shoes. Built here from the wardrobe, never from text the browser sends. Image 0 is the person, the rest are garments in the same order. */
export function prompt(groups: Worn[][]) {
  const list = groups.map((g, i) => `${g.map((x) => `the ${describe(x)}`).join(" and ")} shown in image ${i + 1}`).join(" and ");
  return `Dress the person in image 0 in ${list}. Keep the same face, hair, skin tone, body shape, pose and background as image 0. `
    + "Match each garment's colour, pattern, neckline, length and sleeves. Realistic fashion photo with natural folds and light.";
}
export function form(text: string, images: Blob[], [width, height]: [number, number], seed: number) {
  const f = new FormData();
  f.append("prompt", text); f.append("width", String(width)); f.append("height", String(height)); f.append("seed", String(seed));
  images.forEach((b, i) => f.append(`input_image_${i}`, b, `image${i}`));
  return f;
}
/** The service's own safety filter refused the picture. It does this to some harmless photos too, every time. */
export const refused = (detail: string) => /\b3030\b|has been flagged/i.test(detail);
/** The type is read from the bytes, because the service does not name it. */
export function picture(base64: string): { bytes: Uint8Array; mime: string } {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return { bytes, mime: bytes[0] === 0xff ? "image/jpeg" : bytes[0] === 0x52 ? "image/webp" : "image/png" };
}
