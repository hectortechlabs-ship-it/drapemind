import { CATEGORIES, OCCASIONS, OCCASION_LABELS, SEASONS, type Category, type Colour, type Garment, type Occasion, type Season, type Verdict } from "@drapemind/shared-types";
import { colourName, distance, isNeutral, PALETTE } from "./colour";
import { aestheticMatch, clamp, COMPATIBLE, isEthnic, main, mean, near, OCCASION_RULES, pairScore, slotOf } from "./rules";
import { generateOutfits, verdictLookup, type EngineContext } from "./outfits";

/** 0–1 likeness from attributes, refined by image embeddings when both exist. */
export function similarity(a: Garment, b: Garment): number {
  if (slotOf(a) !== slotOf(b)) return 0;
  const same = a.category === b.category ? 1 : 0.45, colour = clamp(1 - distance(main(a), main(b)) / 0.28);
  const attrs = same * 0.45 + colour * 0.35 + (a.pattern === b.pattern ? 0.12 : 0) + (1 - Math.min(1, Math.abs(a.formality - b.formality) / 2)) * 0.08;
  if (!a.embedding || !b.embedding) return attrs;
  let dot = 0, x = 0, y = 0;
  for (let i = 0; i < a.embedding.length; i++) { dot += a.embedding[i] * b.embedding[i]; x += a.embedding[i] ** 2; y += b.embedding[i] ** 2; }
  return attrs * 0.6 + clamp((dot / Math.sqrt(x * y) - 0.6) / 0.38) * 0.4;
}
export const DUPLICATE = 0.86;

interface Combo { ids: string[] }
/**
 * Counts valid, visually distinct core looks (top + bottom + shoes, one-piece + shoes, and so on).
 * Near-identical garments share a class, so owning three white tees does not triple the count.
 */
export function countOutfits(items: Garment[], verdicts?: Verdict[], collect = 0, mustInclude?: string) {
  const usable = items.filter((g) => g.status !== "archived"), verdict = verdictLookup(verdicts);
  const classes: Garment[] = [];
  // The candidate goes last so that it joins an existing class when it duplicates something owned.
  for (const g of [...usable].sort((a, b) => Number(a.id === mustInclude) - Number(b.id === mustInclude))) if (!classes.some((c) => c.category === g.category && similarity(c, g) >= DUPLICATE)) classes.push(g);
  const by = (s: string) => classes.filter((g) => slotOf(g) === s);
  const memo = new Map<string, boolean>();
  const ok = (a: Garment, b: Garment) => { const k = a.id + b.id; let v = memo.get(k); if (v === undefined) memo.set(k, v = pairScore(a, b, verdict(a, b)) >= COMPATIBLE); return v; };
  const shoes = by("footwear"), blouses = by("top").filter((t) => t.category === "blouse");
  const cores = [...by("top").flatMap((t) => by("bottom").filter((b) => ok(t, b)).map((b) => [t, b])), ...by("onepiece").map((g) => [g]), ...by("set").map((g) => [g]), ...by("drape").flatMap((d) => (blouses.length ? blouses.filter((b) => ok(d, b)).map((b) => [d, b]) : [[d]]))];
  let count = 0; const found: Combo[] = [], per = new Map<string, number>();
  for (const c of cores) {
    const s = shoes.filter((x) => c.every((g) => ok(g, x)));
    const n = shoes.length ? s.length : 1;
    if (!n) continue;
    count += n;
    c.forEach((g) => per.set(g.id, (per.get(g.id) ?? 0) + n));
    s.forEach((x) => per.set(x.id, (per.get(x.id) ?? 0) + 1));
    if (found.length < collect && (!mustInclude || c.some((g) => g.id === mustInclude) || s.some((g) => g.id === mustInclude)))
      found.push({ ids: [...c.map((g) => g.id), ...(s.length ? [(s.find((g) => g.id === mustInclude) ?? s[found.length % s.length]).id] : [])] });
  }
  return { count, combos: found, per, classes: classes.length };
}
export function incrementalValue(wardrobe: Garment[], candidate: Garment, verdicts?: Verdict[], before?: number) {
  return Math.max(0, countOutfits([...wardrobe, candidate], verdicts).count - (before ?? countOutfits(wardrobe, verdicts).count));
}

export type Decision = "highly_recommended" | "good_purchase" | "consider_colour" | "already_owned" | "low_compatibility" | "over_budget" | "consider_skipping";
export const DECISIONS: Record<Decision, { label: string; tone: "yes" | "maybe" | "no" }> = {
  highly_recommended: { label: "Highly recommended", tone: "yes" }, good_purchase: { label: "Good purchase", tone: "yes" }, consider_colour: { label: "Consider another colour", tone: "maybe" },
  already_owned: { label: "Similar item already owned", tone: "no" }, low_compatibility: { label: "Low wardrobe compatibility", tone: "no" }, over_budget: { label: "Outside selected budget", tone: "maybe" }, consider_skipping: { label: "Consider skipping", tone: "no" },
};
export interface PurchaseReport {
  score: number; decision: Decision; reason: string;
  similar: { id: string; similarity: number }[]; duplicateRisk: "low" | "medium" | "high";
  compatible: { id: string; score: number }[]; unlocks: number; before: number;
  looks: { ids: string[]; occasion: Occasion; score: number }[];
  factors: { key: string; label: string; value: number; note: string }[];
  coverage: Occasion[]; seasons: Season[]; costPerWear: { value: number; wears: number; basis: string } | null;
  alternativeColours: (Colour & { unlocks: number })[]; overBudget: boolean;
}
const SHOP_COLOURS = ["White", "Black", "Navy", "Grey", "Beige", "Olive", "Light blue", "Burgundy", "Brown", "Sage", "Cream", "Rust", "Emerald", "Dusty rose"];

export function evaluatePurchase(candidate: Garment, wardrobe: Garment[], ctx: EngineContext, budget?: number | null): PurchaseReport {
  const owned = wardrobe.filter((g) => g.status !== "archived"), v = verdictLookup(ctx.verdicts), { prefs } = ctx;
  const similar = owned.map((g) => ({ id: g.id, similarity: similarity(candidate, g) })).filter((x) => x.similarity >= 0.72).sort((a, b) => b.similarity - a.similarity).slice(0, 6);
  const top = similar[0]?.similarity ?? 0, duplicateRisk = top >= DUPLICATE ? "high" : top >= 0.78 ? "medium" : "low";
  const partners = owned.filter((g) => slotOf(g) !== slotOf(candidate) || slotOf(candidate) === "accessory" && g.category !== candidate.category);
  const compatible = partners.map((g) => ({ id: g.id, score: pairScore(candidate, g, v(candidate, g)) })).filter((x) => x.score >= COMPATIBLE).sort((a, b) => b.score - a.score);
  const before = countOutfits(owned, ctx.verdicts).count, unlocks = slotOf(candidate) === "accessory" || slotOf(candidate) === "layer" ? layerValue(candidate, owned, ctx) : incrementalValue(owned, candidate, ctx.verdicts, before);
  const share = partners.length ? compatible.length / partners.length : 0;
  const colours = [...prefs.favouriteColours, ...(prefs.palette ?? [])];
  const personal = near(main(candidate), prefs.dislikedColours) ? 0.15 : near(main(candidate), colours, 0.14) ? 1 : isNeutral(main(candidate)) ? 0.8 : colours.length ? 0.5 : 0.65;
  const style = aestheticMatch(candidate.tags, prefs.aesthetics);
  const coverage = OCCASIONS.filter((o) => suits(candidate, o));
  const weak = coverage.filter((o) => owned.filter((g) => slotOf(g) === slotOf(candidate) && suits(g, o)).length < 2);
  const seasons = candidate.seasons.length ? candidate.seasons : SEASONS.filter((s) => (s === "winter" ? candidate.warmth >= 2 : s === "summer" ? candidate.warmth <= 2 : true));
  const price = candidate.price, limit = budget ?? prefs.monthlyBudget ?? null, overBudget = !!(price && limit && price > limit);
  const history = owned.filter((g) => slotOf(g) === slotOf(candidate) && g.wearCount > 0 && g.purchaseDate).map((g) => g.wearCount / Math.max(0.25, (Date.now() - Date.parse(g.purchaseDate!)) / 31_557_600_000));
  const yearly = Math.round(clamp(history.length >= 3 ? mean(history) : 6 + share * 24, 2, 80));
  const value = clamp(unlocks / Math.max(8, before * 0.15));
  const factors = [
    { key: "combinations", label: "New combinations", w: 30, value, note: unlocks ? `${unlocks} looks you cannot make today` : "Adds no look you cannot already make" },
    { key: "wardrobe", label: "Works with your clothes", w: 22, value: clamp(share * 1.35), note: `Pairs with ${compatible.length} of ${partners.length} pieces` },
    { key: "uniqueness", label: "Not a repeat", w: 18, value: clamp(1 - Math.max(0, top - 0.6) / 0.35), note: similar.length ? `${similar.length} similar ${similar.length === 1 ? "piece" : "pieces"} at home` : "Nothing like it at home" },
    { key: "colour", label: "Your colours", w: 10, value: personal, note: colourName(main(candidate)) },
    { key: "style", label: "Your style", w: 8, value: style, note: candidate.tags.slice(0, 2).join(", ") || "No style tags yet" },
    { key: "coverage", label: "Fills a gap", w: 7, value: clamp(weak.length / 3), note: weak.length ? weak.slice(0, 2).map((o) => OCCASION_LABELS[o]).join(", ") : "These occasions are covered" },
    { key: "season", label: "Months of use", w: 5, value: seasons.length / SEASONS.length, note: `${seasons.length} of ${SEASONS.length} seasons` },
  ];
  let score = Math.round(factors.reduce((s, f) => s + f.value * f.w, 0));
  if (overBudget) score = Math.round(score * 0.85);
  if (duplicateRisk === "high") score = Math.min(score, 45);
  const alternativeColours = altColours(candidate, owned, ctx, unlocks, before);
  const decision: Decision = duplicateRisk === "high" ? "already_owned" : owned.length >= 4 && share < 0.25 ? "low_compatibility" : overBudget ? "over_budget"
    : score >= 78 ? "highly_recommended" : score >= 60 ? "good_purchase" : alternativeColours[0]?.unlocks > unlocks * 1.3 + 1 ? "consider_colour" : "consider_skipping";
  return {
    score, decision, reason: reasonFor(decision, unlocks, compatible.length, alternativeColours[0]), similar, duplicateRisk, compatible: compatible.slice(0, 24), unlocks, before,
    looks: sampleLooks(candidate, owned, ctx, coverage), factors: factors.map(({ w: _w, ...f }) => ({ ...f, value: Math.round(f.value * 100) })), coverage, seasons,
    costPerWear: price ? { value: price / (yearly * 2), wears: yearly * 2, basis: history.length >= 3 ? "your own wear history, over two years" : "how much of your wardrobe it matches, over two years" } : null,
    alternativeColours, overBudget,
  };
}
const suits = (g: Garment, o: Occasion) => { const r = OCCASION_RULES[o]; return !r.ban.includes(g.category) && !(r.ethnic === -1 && isEthnic(g)) && g.formality >= r.formality[0] && g.formality <= r.formality[1] && (o !== "gym" || g.tags.includes("sporty")); };
export { suits as suitsOccasion };
/** Layers and accessories extend existing looks, so they are valued by how many core looks accept them. */
function layerValue(c: Garment, owned: Garment[], ctx: EngineContext) {
  if (owned.some((g) => similarity(g, c) >= DUPLICATE)) return 0;
  const byId = new Map(owned.map((g) => [g.id, g])), v = verdictLookup(ctx.verdicts);
  return countOutfits(owned, ctx.verdicts, 4000).combos.filter((o) => o.ids.every((i) => { const g = byId.get(i)!; return pairScore(c, g, v(c, g)) >= COMPATIBLE; })).length;
}
function altColours(c: Garment, owned: Garment[], ctx: EngineContext, unlocks: number, before: number) {
  if (slotOf(c) === "accessory") return [];
  return PALETTE.filter((p) => SHOP_COLOURS.includes(p.name) && distance(p.hex, main(c)) > 0.12 && !near(p.hex, ctx.prefs.dislikedColours)).map((p) => {
    const alt = { ...c, id: "alt", embedding: null, colours: [p] };
    return { ...p, unlocks: slotOf(c) === "layer" ? layerValue(alt, owned, ctx) : incrementalValue(owned, alt, ctx.verdicts, before) };
  }).filter((x) => x.unlocks > unlocks).sort((a, b) => b.unlocks - a.unlocks || Number(near(b.hex, ctx.prefs.favouriteColours)) - Number(near(a.hex, ctx.prefs.favouriteColours))).slice(0, 3);
}
function sampleLooks(c: Garment, owned: Garment[], ctx: EngineContext, coverage: Occasion[]) {
  const looks: PurchaseReport["looks"] = [], keys = new Set<string>();
  for (const occasion of coverage.slice(0, 6)) {
    for (const o of generateOutfits([...owned, { ...c, status: "available" }], { occasion, include: [c.id], count: 2, ignoreAvailability: true, allowRepeats: true, accessories: slotOf(c) === "accessory" }, ctx).outfits) {
      if (keys.has(o.key)) continue;
      keys.add(o.key); looks.push({ ids: o.items.map((g) => g.id), occasion, score: o.score });
    }
  }
  return looks.sort((a, b) => b.score - a.score).slice(0, 6);
}
function reasonFor(d: Decision, unlocks: number, matches: number, alt?: Colour & { unlocks: number }) {
  switch (d) {
    case "highly_recommended": return `It opens ${unlocks} new looks and works with ${matches} things you own.`;
    case "good_purchase": return `A useful addition: ${unlocks} new looks from ${matches} matching pieces.`;
    case "consider_colour": return `In ${alt!.name.toLowerCase()} it would open ${alt!.unlocks} new looks instead of ${unlocks}.`;
    case "already_owned": return "You have something very close to this already.";
    case "low_compatibility": return "Very little in your wardrobe goes with it.";
    case "over_budget": return `It would earn its place with ${unlocks} new looks, but it is above your budget.`;
    default: return "It would not change what you can wear by much.";
  }
}

// ───────────── gaps ─────────────
type Archetype = Omit<Garment, "id" | "status" | "favourite" | "wearCount" | "lastWornOn" | "price" | "currency" | "colours"> & { colour: string; fabric: string; share: number };
const a = (name: string, category: Category, colour: string, fabric: string, formality: number, warmth: number, tags: string[], share: number, x: Partial<Archetype> = {}): Archetype =>
  ({ name, category, colour, fabric, formality, warmth, tags, share, pattern: "solid", seasons: [], occasions: [], fit: "regular", ...x });
/** What we consider suggesting. `share` is a relative budget weight, not a price. */
export const ARCHETYPES: Archetype[] = [
  a("White linen shirt", "shirt", "White", "Linen or cotton-linen", 3, 1, ["smart casual", "minimalist"], 3), a("Light blue Oxford shirt", "shirt", "Light blue", "Cotton Oxford", 3, 2, ["smart casual", "business casual"], 3), a("White dress shirt", "shirt", "White", "Cotton poplin", 4, 2, ["formal", "business casual"], 3),
  a("White T-shirt", "tshirt", "White", "Midweight cotton", 1, 1, ["casual", "minimalist"], 1.5), a("Black T-shirt", "tshirt", "Black", "Midweight cotton", 1, 1, ["casual", "minimalist"], 1.5), a("Navy polo", "polo", "Navy", "Cotton piqué", 2, 2, ["smart casual", "old money"], 2),
  a("Cream top", "top", "Cream", "Cotton or viscose", 2, 1, ["smart casual", "minimalist"], 2), a("Beige trousers", "trousers", "Beige", "Cotton twill", 3, 2, ["smart casual", "business casual"], 3), a("Charcoal trousers", "trousers", "Charcoal", "Wool blend", 4, 2, ["formal", "business casual"], 3.5),
  a("Dark jeans", "jeans", "Navy", "Denim", 2, 2, ["casual", "smart casual"], 3.5), a("Olive trousers", "trousers", "Olive", "Cotton twill", 2, 2, ["casual", "smart casual"], 3), a("White sneakers", "footwear", "White", "Leather or canvas", 2, 2, ["casual", "smart casual", "minimalist"], 4),
  a("Brown loafers", "footwear", "Brown", "Leather", 3, 2, ["smart casual", "business casual", "old money"], 5), a("Black formal shoes", "footwear", "Black", "Leather", 4, 2, ["formal", "business casual"], 5), a("Running shoes", "footwear", "Grey", "Mesh", 1, 2, ["sporty"], 5),
  a("Tan juttis", "footwear", "Tan", "Leather", 4, 1, ["ethnic", "traditional Indian", "Indo-Western"], 3), a("Navy blazer", "blazer", "Navy", "Hopsack or wool blend", 4, 3, ["formal", "business casual", "old money"], 8), a("Grey crew-neck sweater", "sweater", "Grey", "Merino or cotton", 2, 3, ["casual", "minimalist"], 4),
  a("Olive overshirt", "jacket", "Olive", "Cotton twill", 2, 3, ["casual", "smart casual"], 5), a("Ivory kurta", "kurta", "Ivory", "Cotton or silk blend", 4, 1, ["traditional Indian", "ethnic"], 3), a("Black dress", "dress", "Black", "Crepe or jersey", 3, 1, ["smart casual", "party"], 4),
  a("Brown belt", "belt", "Brown", "Leather", 3, 1, ["smart casual", "business casual"], 1.5), a("Steel watch", "watch", "Silver", "Stainless steel", 3, 1, ["smart casual", "formal"], 5),
];
export const asGarment = (x: Archetype): Garment => { const { colour, fabric, share: _s, ...g } = x; return { ...g, id: `idea:${x.name}`, material: fabric, colours: [PALETTE.find((p) => p.name === colour)!], status: "available", favourite: false, wearCount: 0, lastWornOn: null, price: null, currency: "INR" }; };

export interface Suggestion { name: string; category: Category; colour: Colour; fabric: string; fit: string; style: string; unlocks: number; matches: string[]; reason: string; targetPrice: number | null; priority: 1 | 2 | 3 }
export interface GapReport {
  outfits: number; suggestions: Suggestion[]; essentials: string[]; duplicates: string[][]; missingColours: string[]; missingOccasions: Occasion[]; missingSeasons: Season[]; missingFootwear: string[]; missingAccessories: string[];
  underused: string[]; orphans: string[]; graph: { nodes: number; edges: number; degree: Record<string, number> }; nothingNeeded: boolean;
}
/** Which wardrobe the person actually dresses from, so a menswear wardrobe is not told to buy a dress. */
function relevant(x: Archetype, owned: Garment[]) {
  const has = (...c: Category[]) => owned.some((g) => c.includes(g.category));
  if (x.category === "dress") return has("dress", "skirt", "lehenga", "saree", "kurti", "blouse");
  if (x.category === "top") return has("dress", "skirt", "blouse", "top", "kurti");
  if (x.name === "Tan juttis") return owned.some(isEthnic);
  if (x.category === "kurta") return !has("kurti", "saree", "lehenga");
  if (x.name === "Running shoes") return has("sportswear", "shorts");
  return true;
}
/** Greedy choice: after each pick the wardrobe is re-evaluated, so two items that unlock the same looks are not both chosen. */
export function suggestPurchases(wardrobe: Garment[], ctx: EngineContext, o: { max?: number; budget?: number | null; categories?: Category[]; occasion?: Occasion | null } = {}): Suggestion[] {
  const { max = 5, budget = null } = o; let pool = wardrobe.filter((g) => g.status !== "archived");
  const picks: { x: Archetype; g: Garment; unlocks: number }[] = [];
  let options = ARCHETYPES.filter((x) => relevant(x, pool) && (!o.categories?.length || o.categories.includes(x.category)) && (!o.occasion || suits(asGarment(x), o.occasion)));
  while (picks.length < max && options.length) {
    const before = countOutfits(pool, ctx.verdicts).count;
    const rated = options.map((x) => { const g = asGarment(x), s = slotOf(g); return { x, g, unlocks: s === "layer" || s === "accessory" ? layerValue(g, pool, ctx) * 0.35 : incrementalValue(pool, g, ctx.verdicts, before) }; })
      .sort((p, q) => q.unlocks * (near(main(q.g), ctx.prefs.dislikedColours) ? 0.3 : 1) - p.unlocks * (near(main(p.g), ctx.prefs.dislikedColours) ? 0.3 : 1));
    const best = rated[0];
    if (!best || best.unlocks < 1) break;
    picks.push({ ...best, unlocks: Math.round(best.unlocks) });
    pool = [...pool, best.g]; options = options.filter((x) => x !== best.x);
  }
  const shares = picks.reduce((s, p) => s + p.x.share, 0), v = verdictLookup(ctx.verdicts);
  return picks.map(({ x, g, unlocks }, i) => {
    const matches = wardrobe.filter((w) => slotOf(w) !== slotOf(g) && w.status !== "archived" && pairScore(g, w, v(g, w)) >= COMPATIBLE).map((w) => w.id);
    return { name: x.name, category: x.category, colour: g.colours[0], fabric: x.fabric, fit: x.fit ?? "regular", style: x.tags[0], unlocks, matches, reason: `Works with ${matches.length} pieces you own and opens ${unlocks} new looks.`,
      targetPrice: budget ? Math.floor((budget * x.share) / shares / 10) * 10 : null, priority: (i === 0 ? 1 : i < 3 ? 2 : 3) as 1 | 2 | 3 };
  });
}
export function analyseGaps(wardrobe: Garment[], ctx: EngineContext, budget?: number | null): GapReport {
  const owned = wardrobe.filter((g) => g.status !== "archived"), v = verdictLookup(ctx.verdicts), { count, per } = countOutfits(owned, ctx.verdicts);
  const degree: Record<string, number> = Object.fromEntries(owned.map((g) => [g.id, 0])); let edges = 0;
  owned.forEach((g, i) => owned.slice(i + 1).forEach((h) => { if (slotOf(g) !== slotOf(h) && pairScore(g, h, v(g, h)) >= COMPATIBLE) { edges++; degree[g.id]++; degree[h.id]++; } }));
  const duplicates: string[][] = [], seen = new Set<string>();
  for (const g of owned) { if (seen.has(g.id)) continue; const group = owned.filter((h) => !seen.has(h.id) && (h === g || (h.category === g.category && similarity(g, h) >= DUPLICATE))); if (group.length > 1) { duplicates.push(group.map((x) => x.id)); group.forEach((x) => seen.add(x.id)); } }
  const suggestions = suggestPurchases(owned, ctx, { budget }), neutrals = ["White", "Black", "Navy", "Beige", "Grey"];
  const canWear = (o: Occasion) => generateOutfits(owned, { occasion: o, count: 1, ignoreAvailability: true, allowRepeats: true, accessories: false }, ctx).outfits.length > 0;
  const missingOccasions = (["casual", "office", "business", "party", "wedding", "festival", "gym"] as Occasion[]).filter((o) => !canWear(o));
  const shoes = owned.filter((g) => slotOf(g) === "footwear");
  const missingFootwear = [["everyday", (g: Garment) => g.formality <= 2], ["smart", (g: Garment) => g.formality >= 3]].filter(([, f]) => !shoes.some(f as (g: Garment) => boolean)).map(([n]) => n as string);
  const essentials = [["a plain top in white or cream", (g: Garment) => slotOf(g) === "top" && g.pattern === "solid" && near(main(g), ["#FFFFFF", "#F6F1E4", "#EFE3C8"], 0.08)], ["neutral trousers or jeans", (g: Garment) => slotOf(g) === "bottom" && isNeutral(main(g))], ["a layer for cooler days", (g: Garment) => slotOf(g) === "layer"], ["everyday shoes", (g: Garment) => slotOf(g) === "footwear"]]
    .filter(([, f]) => !owned.some(f as (g: Garment) => boolean)).map(([n]) => n as string);
  const best = suggestions[0]?.unlocks ?? 0;
  return {
    outfits: count, suggestions, essentials, duplicates, missingOccasions, missingFootwear, missingColours: neutrals.filter((n) => !owned.some((g) => ["top", "bottom"].includes(slotOf(g)) && near(main(g), [PALETTE.find((p) => p.name === n)!.hex], 0.13))),
    missingSeasons: SEASONS.filter((s) => { const ok = owned.filter((g) => ["top", "onepiece", "set", "layer"].includes(slotOf(g)) && (s === "winter" ? g.warmth >= 3 : s === "summer" ? g.warmth <= 2 : true)); return ok.length < 2; }),
    missingAccessories: (["belt", "watch", "bag"] as Category[]).filter((c) => !owned.some((g) => g.category === c)).map((c) => CATEGORIES[c].label),
    underused: owned.filter((g) => g.wearCount <= 1 && g.createdAt && Date.now() - Date.parse(g.createdAt) > 60 * 864e5).map((g) => g.id),
    orphans: owned.filter((g) => ["top", "bottom", "onepiece", "set", "drape", "footwear"].includes(slotOf(g)) && !per.get(g.id) && !duplicates.some((d) => d.includes(g.id))).map((g) => g.id),
    graph: { nodes: owned.length, edges, degree }, nothingNeeded: owned.length >= 12 && essentials.length === 0 && missingOccasions.length <= 2 && best < Math.max(6, count * 0.12),
  };
}

const WORDS: [RegExp, Category[]][] = [[/\b(tee|t-?shirts?)\b/i, ["tshirt"]], [/(?<!t-?)\bshirts?\b/i, ["shirt"]], [/\bjeans\b/i, ["jeans"]], [/\b(trousers?|pants|chinos?)\b/i, ["trousers"]], [/\b(shoes?|sneakers?|footwear|loafers?)\b/i, ["footwear"]], [/\b(jacket|blazer|layer)\b/i, ["jacket", "blazer"]], [/\b(sweater|jumper)\b/i, ["sweater"]], [/\bdress(es)?\b/i, ["dress"]], [/\bkurtas?\b/i, ["kurta"]]];
const EVENTS: [RegExp, Occasion][] = [[/wedding|shaadi|sangeet|reception/i, "wedding"], [/engagement/i, "engagement"], [/navratri|diwali|holi|eid|festiv|garba/i, "festival"], [/college|campus/i, "college"], [/interview/i, "interview"], [/office|work\b/i, "office"], [/party|club/i, "party"], [/gym|workout/i, "gym"], [/beach|goa/i, "beach"], [/date\b/i, "date"], [/travel|trip/i, "travel"]];
const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
/** Reads budget, item count, occasion and wanted category from a plain-language request, with no AI call. */
export function parseShoppingRequest(text: string) {
  const money = text.match(/(?:₹|rs\.?|inr|\$|€|£)\s*([\d,]+(?:\.\d+)?)\s*(k)?|(?:under|below|budget(?: of)?|within|have)\s+([\d,]{3,})\s*(k)?/i);
  const raw = money ? Number((money[1] ?? money[3]).replace(/,/g, "")) * (money[2] || money[4] ? 1000 : 1) : null;
  const n = text.match(/\b(\d|one|two|three|four|five|six)\s+(?:\w+\s+)?(?:items?|pieces?|things?|clothes)\b/i);
  // "a shirt that matches my jeans": only what comes before the comparison is wanted.
  const wanted = text.split(/\b(?:that (?:matches|goes|works)|to (?:match|go with|wear with)|matching|which matches)\b/i)[0];
  return { budget: raw, maxItems: n ? (NUM[n[1].toLowerCase()] ?? Number(n[1])) : null, occasion: EVENTS.find(([r]) => r.test(text))?.[1] ?? null, categories: WORDS.filter(([r]) => r.test(wanted)).flatMap(([, c]) => c) };
}
export const RETAILERS = [
  { name: "Myntra", url: (q: string) => `https://www.myntra.com/${encodeURIComponent(q.toLowerCase().replace(/\s+/g, "-"))}` }, { name: "AJIO", url: (q: string) => `https://www.ajio.com/search/?text=${encodeURIComponent(q)}` },
  { name: "Amazon", url: (q: string) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}` }, { name: "Flipkart", url: (q: string) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}` },
];
