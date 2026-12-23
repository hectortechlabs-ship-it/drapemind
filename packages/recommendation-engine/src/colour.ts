import type { Colour } from "@drapemind/shared-types";

export interface Lch { l: number; c: number; h: number }
const cache = new Map<string, Lch>();
/** sRGB hex → OKLCH: l 0–1, c about 0–0.35, h in degrees. */
export function toLch(hex: string): Lch {
  const hit = cache.get(hex);
  if (hit) return hit;
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const out = { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
  if (cache.size > 5000) cache.clear();
  cache.set(hex, out);
  return out;
}
export const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** Perceptual distance; about 0.02 is barely noticeable, 0.1 is clearly different. */
export function distance(a: string, b: string) {
  const x = toLch(a), y = toLch(b), rad = Math.PI / 180;
  return Math.hypot(x.l - y.l, x.c * Math.cos(x.h * rad) - y.c * Math.cos(y.h * rad), x.c * Math.sin(x.h * rad) - y.c * Math.sin(y.h * rad));
}
/** Greys, plus the wardrobe neutrals: beige, brown, navy and dark denim behave as neutrals when dressing. */
export function isNeutral(hex: string) {
  const { l, c, h } = toLch(hex);
  if (c < 0.035) return true;
  if (h > 40 && h < 105 && c < 0.075) return true;
  return h > 230 && h < 290 && l < 0.42 && c < 0.11;
}
export function harmony(a: string, b: string): number {
  const x = toLch(a), y = toLch(b), gapL = Math.abs(x.l - y.l);
  const na = isNeutral(a), nb = isNeutral(b);
  if (na && nb) return gapL > 0.22 ? 0.95 : gapL > 0.08 ? 0.82 : distance(a, b) < 0.04 ? 0.8 : 0.66;
  if (na || nb) return 0.84 + Math.min(0.1, gapL * 0.25);
  const g = hueGap(x.h, y.h), muted = Math.max(x.c, y.c) < 0.1 ? 0.12 : 0;
  const base = g < 22 ? (gapL > 0.15 ? 0.88 : 0.72) : g < 60 ? 0.76 : g < 105 ? 0.52 : g < 145 ? 0.56 : 0.7;
  return Math.min(0.95, base + muted + Math.min(0.06, gapL * 0.12));
}
const NAMES: [string, string][] = [
  ["Black", "#111111"], ["Charcoal", "#36393F"], ["Grey", "#808285"], ["Silver", "#C0C2C5"], ["White", "#FFFFFF"], ["Ivory", "#F6F1E4"], ["Cream", "#EFE3C8"], ["Beige", "#D9C5A3"], ["Sand", "#CDB38B"], ["Khaki", "#B5A276"],
  ["Camel", "#B98A56"], ["Tan", "#A9784A"], ["Brown", "#6B4428"], ["Chocolate", "#3F2A1D"], ["Rust", "#A6472A"], ["Terracotta", "#C4694A"], ["Orange", "#E8772E"], ["Peach", "#F4BE9A"], ["Mustard", "#C99A2E"], ["Yellow", "#F2CB3B"], ["Gold", "#C7A66B"],
  ["Olive", "#6B6B3A"], ["Moss", "#55663B"], ["Sage", "#A9B5A2"], ["Mint", "#B5DEC5"], ["Green", "#2F8A4C"], ["Emerald", "#0D6B4F"], ["Bottle green", "#17402F"], ["Teal", "#1C6E75"], ["Turquoise", "#3BB3B5"],
  ["Sky blue", "#9CC7E6"], ["Light blue", "#BCD4E8"], ["Blue", "#2B62B4"], ["Cobalt", "#1C3FAA"], ["Denim", "#4B6A8E"], ["Slate", "#5D6B7A"], ["Navy", "#1D2A44"],
  ["Lavender", "#BBAEDB"], ["Purple", "#6D3F91"], ["Plum", "#5B2A4B"], ["Magenta", "#B52A78"], ["Pink", "#EFA6BD"], ["Blush", "#EBCBC5"], ["Dusty rose", "#C98F8C"], ["Coral", "#EE7B66"], ["Red", "#C4262E"], ["Maroon", "#6B1B26"], ["Burgundy", "#571C2B"],
];
export const PALETTE: Colour[] = NAMES.map(([name, hex]) => ({ name, hex }));
export function colourName(hex: string): string {
  // Hue and colourfulness decide a name more than lightness does: a light grey is still grey, not khaki.
  const x = toLch(hex), rad = Math.PI / 180, far = (p: string) => { const y = toLch(p); return Math.hypot(x.l - y.l, 2.5 * (x.c * Math.cos(x.h * rad) - y.c * Math.cos(y.h * rad)), 2.5 * (x.c * Math.sin(x.h * rad) - y.c * Math.sin(y.h * rad))); };
  return PALETTE.reduce((best, p) => (far(p.hex) < far(best.hex) ? p : best)).name;
}
