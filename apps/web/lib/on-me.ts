import { pathOf, type Api, type Item } from "@drapemind/api-client";
import { generateOutfits, slotOf, type EngineContext } from "@drapemind/recommendation-engine";
import type { Garment, Occasion, Outfit } from "@drapemind/shared-types";
import { draw, toBase64, toBlob } from "./images";
import { restoreFace, sizeFor } from "./pose";

/** Outfits from the engine for several kinds of day, best first and each one once. Clothes in the wash count too: this is for looking. */
export function everyLook(items: Garment[], ctx: EngineContext): Outfit[] {
  const seen = new Set<string>(), out: Outfit[] = [];
  for (const occasion of ["casual", "office", "party", "festival", "wedding"] as Occasion[]) for (const o of generateOutfits(items, { occasion, count: 20, accessories: false, ignoreAvailability: true, allowRepeats: true }, ctx).outfits) {
    const key = groupsOf(o.items).flat().map((g) => g.id).sort().join("+");
    if (!seen.has(key)) { seen.add(key); out.push({ ...o, key }); }
  }
  return out;
}
/** The model takes three garment pictures at most, so shoes share one with the piece above them. Accessories are left out. */
export function groupsOf<G extends Garment>(items: G[]): G[][] {
  const at = (...slots: string[]) => items.filter((g) => slots.includes(slotOf(g))), groups = [...at("layer").slice(0, 1), ...at("top", "drape", "onepiece", "set").slice(0, 2), ...at("bottom").slice(0, 1)].slice(0, 3).map((g) => [g]), shoes = at("footwear")[0];
  if (shoes) { if (groups.length) groups[groups.length - 1].push(shoes); else groups.push([shoes]); }
  return groups;
}
type Drawable = CanvasImageSource & { width: number; height: number };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const open = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error("A photo did not load. Check your connection and try again."); return createImageBitmap(await r.blob()); };
async function drawing(svg: SVGSVGElement): Promise<Drawable> {
  const copy = svg.cloneNode(true) as SVGSVGElement; copy.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copy.setAttribute("width", "500"); copy.setAttribute("height", "600");
  const img = new Image(500, 600); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`; await img.decode(); return img;
}
/** One picture under 512 pixels a side, on white, with the shoes at the lower right when there are two pieces. */
function sheet(pieces: Drawable[]) {
  const c = canvas(511, 511), x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, 511, 511); x.imageSmoothingQuality = "high";
  const put = (p: Drawable, left: number, top: number, w: number, h: number) => { const k = Math.min(w / p.width, h / p.height); x.drawImage(p, left + (w - p.width * k) / 2, top + (h - p.height * k) / 2, p.width * k, p.height * k); };
  if (pieces.length === 1) put(pieces[0], 8, 8, 495, 495); else { put(pieces[0], 4, 4, 322, 503); put(pieces[1], 334, 300, 173, 205); }
  return c;
}
const send = async (c: HTMLCanvasElement) => toBase64(await toBlob(c, 0.92));

/** Makes, or fetches again, the picture of one outfit on the saved photo, with the person's own face. Returns an image address. */
export async function wear(api: Api, photoPath: string, items: Garment[], art: (g: Garment) => SVGSVGElement | null): Promise<string> {
  const groups = groupsOf(items as Item[]), signed = async (bucket: string, path: string) => (await api.files.sign(bucket, [path]))[path];
  const load = async (g: Item) => { const cut = pathOf(g, "cutout"), whole = pathOf(g, "original"); if (cut || whole) return open(await signed(cut ? "wardrobe-cutouts" : "wardrobe-originals", (cut ?? whole)!)); const svg = art(g); if (!svg) throw new Error("This outfit has no pictures yet."); return drawing(svg); };
  const photo = draw(await open(await signed("profile-images", photoPath)), 1400), sheets = await Promise.all(groups.map(async (g) => sheet(await Promise.all(g.map(load)))));
  const job = await api.services.tryOn.create({ photo_path: photoPath, groups: groups.map((g) => g.map((x) => x.id)), images: await Promise.all([draw(photo, 511), ...sheets].map(send)), size: sizeFor(photo.width, photo.height) });
  const made = draw(await open(await signed("try-on-results", job.result_path!)), 1024);
  // Without the face step the picture is still useful, so a detector that does not load is not an error.
  return URL.createObjectURL(await toBlob(await restoreFace(photo, made).catch(() => made), 0.92));
}
