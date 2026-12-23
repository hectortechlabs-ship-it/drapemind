import { CATEGORIES, type Category, type Garment, type Mood, type Aesthetic, type Occasion, type Season, type Slot, type Weather } from "@drapemind/shared-types";
import { distance, harmony, isNeutral } from "./colour";

export const slotOf = (g: Pick<Garment, "category">): Slot => CATEGORIES[g.category].slot;
export const ETHNIC: Category[] = ["kurta", "kurti", "saree", "lehenga", "sherwani", "dupatta", "ethnic"];
export const isEthnic = (g: Pick<Garment, "category" | "tags">) => ETHNIC.includes(g.category) || g.tags.includes("ethnic");
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** formality: comfortable range; ethnic: 1 welcomes, 0 allows, -1 avoids; ban: categories that never suit. */
export const OCCASION_RULES: Record<Occasion, { formality: [number, number]; ethnic: -1 | 0 | 1; ban: Category[] }> = {
  casual: { formality: [1, 3], ethnic: 0, ban: ["suit", "sherwani", "lehenga"] }, college: { formality: [1, 3], ethnic: 0, ban: ["suit", "sherwani", "lehenga", "saree"] },
  office: { formality: [2, 4], ethnic: 0, ban: ["shorts", "sportswear", "lehenga", "sherwani", "hoodie"] }, interview: { formality: [3, 5], ethnic: 0, ban: ["shorts", "sportswear", "hoodie", "cargo", "jeans", "tshirt", "lehenga", "sherwani", "hat"] },
  presentation: { formality: [3, 5], ethnic: 0, ban: ["shorts", "sportswear", "hoodie", "cargo", "lehenga", "sherwani", "hat"] }, business: { formality: [3, 5], ethnic: 0, ban: ["shorts", "sportswear", "hoodie", "cargo", "lehenga", "sherwani", "hat"] },
  date: { formality: [2, 4], ethnic: 0, ban: ["sportswear", "sherwani", "lehenga"] }, party: { formality: [2, 5], ethnic: 0, ban: ["sportswear"] },
  wedding: { formality: [4, 5], ethnic: 1, ban: ["tshirt", "shorts", "hoodie", "cargo", "sportswear", "jeans", "polo", "hat"] }, engagement: { formality: [3, 5], ethnic: 1, ban: ["tshirt", "shorts", "hoodie", "cargo", "sportswear", "hat"] },
  festival: { formality: [2, 5], ethnic: 1, ban: ["shorts", "hoodie", "cargo", "sportswear"] }, traditional: { formality: [2, 5], ethnic: 1, ban: ["shorts", "hoodie", "cargo", "sportswear", "tshirt"] },
  religious: { formality: [2, 4], ethnic: 1, ban: ["shorts", "hoodie", "cargo", "sportswear"] }, family: { formality: [2, 4], ethnic: 0, ban: ["sportswear"] },
  shopping: { formality: [1, 3], ethnic: 0, ban: ["suit", "sherwani", "lehenga", "saree"] }, travel: { formality: [1, 3], ethnic: 0, ban: ["suit", "sherwani", "lehenga", "saree"] },
  beach: { formality: [1, 2], ethnic: -1, ban: ["suit", "blazer", "sherwani", "lehenga", "saree", "sweater", "jacket", "hoodie", "ethnic"] }, gym: { formality: [1, 1], ethnic: -1, ban: ["suit", "blazer", "sherwani", "lehenga", "saree", "jeans", "shirt", "dress", "skirt", "kurta", "kurti", "ethnic", "trousers", "sweater", "jacket", "belt", "jewellery"] },
};
export const MOOD_TAGS: Record<Mood, string[]> = {
  confident: ["formal", "smart casual", "luxury"], relaxed: ["casual", "minimalist", "oversized"], elegant: ["old money", "luxury", "formal"], professional: ["formal", "business casual"],
  bold: ["party", "streetwear"], romantic: ["bohemian", "vintage", "Korean"], comfortable: ["casual", "oversized", "sporty"], creative: ["bohemian", "streetwear", "Indo-Western", "vintage"],
};
const RELATED: string[][] = [["casual", "smart casual", "minimalist", "Korean"], ["formal", "business casual", "old money", "luxury"], ["streetwear", "oversized", "sporty", "casual"], ["traditional Indian", "Indo-Western", "luxury"], ["bohemian", "vintage"], ["party", "luxury", "streetwear"], ["smart casual", "business casual", "old money", "minimalist"]];
export const related = (a: string, b: string) => a === b ? 1 : RELATED.some((g) => g.includes(a) && g.includes(b)) ? 0.6 : 0;

export function seasonFor(date: string): Season {
  const m = Number(date.slice(5, 7));
  return m <= 1 || m === 12 ? "winter" : m <= 3 ? "spring" : m <= 6 ? "summer" : m <= 9 ? "monsoon" : "autumn";
}
/** Suitable garment warmth (1–5) for a temperature in °C. */
export const idealWarmth = (t: number) => clamp(5.2 - t / 7.5, 1, 5);

const PATTERNED = new Set(["striped", "checked", "printed", "floral", "graphic", "polka", "colourblock"]);
export const isPatterned = (g: Garment) => PATTERNED.has(g.pattern);
const main = (g: Garment) => g.colours[0]?.hex ?? "#808285";

/** Structural pairs that do not work whatever the colours are. */
export function clash(a: Garment, b: Garment): boolean {
  const [x, y] = [a.category, b.category], pair = (p: Category[], q: Category[]) => (p.includes(x) && q.includes(y)) || (p.includes(y) && q.includes(x));
  if (pair(["kurta", "kurti"], ["shorts", "cargo", "skirt"])) return true;
  if (pair(["saree", "lehenga", "sherwani", "ethnic"], ["hoodie", "sweater", "jacket", "polo", "tshirt", "hat"])) return true;
  if (pair(["dupatta"], ["tshirt", "shirt", "polo", "hoodie", "blazer", "suit", "shorts", "sportswear"])) return true;
  if (pair(["sportswear"], ["blazer", "jewellery", "belt", "sweater"])) return true;
  if (pair(["blazer"], ["shorts", "hoodie", "cargo"])) return true;
  if (pair(["suit"], ["hoodie", "sweater", "jacket", "blazer", "hat"])) return true;
  const sporty = (g: Garment) => g.tags.includes("sporty") && g.category === "footwear";
  if ((sporty(a) && b.formality >= 4) || (sporty(b) && a.formality >= 4)) return true;
  const sandal = (g: Garment) => g.category === "footwear" && g.tags.includes("ethnic");
  return (sandal(a) && ["sportswear", "shorts", "suit", "cargo"].includes(y)) || (sandal(b) && ["sportswear", "shorts", "suit", "cargo"].includes(x));
}
export function formalityFit(a: Garment, b: Garment) { return clamp(1 - Math.max(0, Math.abs(a.formality - b.formality) - 0.5) * 0.4); }
export function patternFit(a: Garment, b: Garment) {
  if (!isPatterned(a) || !isPatterned(b)) return 1;
  return a.pattern === b.pattern ? 0.35 : 0.5;
}
export function silhouette(a: Garment, b: Garment) {
  const loose = (g: Garment) => g.fit === "oversized" || g.fit === "relaxed" || g.fit === "flowy";
  const close = (g: Garment) => g.fit === "slim" || g.fit === "tailored";
  if (!a.fit || !b.fit) return 0.75;
  if (a.fit === "oversized" && b.fit === "oversized") return 0.6;
  return loose(a) !== loose(b) || (close(a) && close(b)) ? 0.92 : 0.82;
}
export function styleFit(a: Garment, b: Garment) {
  if (!a.tags.length || !b.tags.length) return 0.65;
  return 0.35 + 0.65 * Math.max(...a.tags.flatMap((x) => b.tags.map((y) => related(x, y))));
}
export function colourFit(a: Garment, b: Garment) {
  const second = a.colours[1] && b.colours[1] ? harmony(a.colours[1].hex, b.colours[1].hex) : null;
  const base = harmony(main(a), main(b));
  return second === null ? base : base * 0.8 + second * 0.2;
}
/** 0–1 compatibility of two garments. Verdicts from the user win over the heuristic. */
export function pairScore(a: Garment, b: Garment, verdict?: 1 | -1): number {
  if (verdict === -1) return 0;
  if (verdict === 1) return 0.97;
  if (clash(a, b)) return 0;
  return colourFit(a, b) * 0.45 + formalityFit(a, b) * 0.25 + patternFit(a, b) * 0.15 + styleFit(a, b) * 0.08 + silhouette(a, b) * 0.07;
}
export const COMPATIBLE = 0.72;

export function weatherFit(items: Garment[], w?: Weather | null) {
  if (!w) return 0.75;
  const worn = items.filter((g) => !["footwear", "accessory"].includes(slotOf(g)));
  const layer = worn.find((g) => slotOf(g) === "layer"), core = worn.filter((g) => g !== layer);
  const warmth = mean(core.map((g) => g.warmth)) + (layer ? layer.warmth * 0.45 : 0);
  let s = clamp(1 - Math.max(0, Math.abs(warmth - idealWarmth(w.temperature)) - 0.4) * 0.38);
  if ((w.rain ?? 0) > 50 && items.some((g) => /suede|silk|velvet/i.test(g.material ?? "") || g.category === "saree")) s -= 0.2;
  return clamp(s, 0.05);
}
export function near(hex: string, list: string[], limit = 0.12) { return list.some((c) => /^#[0-9a-f]{6}$/i.test(c) && distance(hex, c) < limit); }
export { clamp, isNeutral, main };
export const aestheticMatch = (tags: string[], prefs: Partial<Record<Aesthetic, number>>) => {
  const entries = Object.entries(prefs).filter(([, v]) => (v ?? 0) > 0);
  if (!entries.length || !tags.length) return 0.6;
  const top = Math.max(...entries.map(([, v]) => v!));
  return clamp(0.3 + 0.7 * Math.max(...entries.map(([k, v]) => (v! / top) * Math.max(...tags.map((t) => related(t, k))))));
};
