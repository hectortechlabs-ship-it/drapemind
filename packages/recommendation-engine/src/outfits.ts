import { OCCASION_LABELS, type Garment, type Outfit, type OutfitRequest, type ScoreKey, type StylePrefs, type Verdict } from "@drapemind/shared-types";
import { colourName, harmony, toLch } from "./colour";
import { aestheticMatch, clamp, COMPATIBLE, colourFit, formalityFit, isEthnic, isNeutral, isPatterned, main, mean, MOOD_TAGS, near, OCCASION_RULES, pairScore, patternFit, related, silhouette, slotOf, styleFit, weatherFit } from "./rules";

export const DEFAULT_WEIGHTS: Record<ScoreKey, number> = { colour: 20, occasion: 20, preference: 15, weather: 15, style: 10, fit: 10, rotation: 5, feedback: 5 };
export interface Feedback { itemIds: string[]; rating: 1 | -1 }
export interface EngineContext { prefs: StylePrefs; verdicts?: Verdict[]; feedback?: Feedback[]; today?: string }
export const EMPTY_PREFS: StylePrefs = { aesthetics: {}, favouriteColours: [], dislikedColours: [], avoidMaterials: [], avoidRepeatDays: 5 };

export const verdictLookup = (list: Verdict[] = []) => {
  const m = new Map(list.map((v) => [v.a < v.b ? `${v.a}|${v.b}` : `${v.b}|${v.a}`, v.verdict]));
  return (a: Garment, b: Garment) => m.get(a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Hard constraints. Returns why an item is ruled out, or null when it may be used. */
export function excludedBecause(g: Garment, r: OutfitRequest, prefs: StylePrefs): string | null {
  if (r.exclude?.includes(g.id)) return "excluded by you";
  if (r.include?.includes(g.id)) return null;
  if (!r.ignoreAvailability && g.status !== "available") return "not available";
  const rule = OCCASION_RULES[r.occasion];
  if (rule.ban.includes(g.category)) return "not suited to the occasion";
  if (rule.ethnic === -1 && isEthnic(g)) return "not suited to the occasion";
  const shift = r.formalityShift ?? 0, [lo, hi] = r.dressCode ? [r.dressCode, r.dressCode] : [rule.formality[0] + shift, rule.formality[1] + shift];
  const slack = slotOf(g) === "accessory" ? 2 : 1;
  if (g.formality < Math.min(lo, 5) - slack || g.formality > Math.max(hi, 1) + slack) return "wrong formality";
  if (r.occasion === "gym" && slotOf(g) === "footwear" && !g.tags.includes("sporty")) return "not suited to the occasion";
  if (r.weather && slotOf(g) !== "footwear" && slotOf(g) !== "accessory") {
    if (r.weather.temperature >= 28 && g.warmth >= 4) return "too warm";
    if (r.weather.temperature <= 8 && g.warmth <= 1 && slotOf(g) !== "top") return "too light";
  }
  if (g.material && prefs.avoidMaterials.some((m) => m && g.material!.toLowerCase().includes(m.toLowerCase()))) return "material you avoid";
  return null;
}

export function scoreOutfit(items: Garment[], r: OutfitRequest, ctx: EngineContext): { score: number; scores: Record<ScoreKey, number> } {
  const { prefs } = ctx, today = r.date ?? ctx.today ?? new Date().toISOString().slice(0, 10);
  const visible = items.filter((g) => slotOf(g) !== "accessory"), pairs = visible.flatMap((a, i) => visible.slice(i + 1).map((b) => [a, b] as const));
  const avg = (f: (a: Garment, b: Garment) => number) => (pairs.length ? mean(pairs.map(([a, b]) => f(a, b))) : 0.8);
  const hues = new Set(visible.map(main).filter((h) => !isNeutral(h)).map((h) => Math.round(toLch(h).h / 40)));

  const colour = clamp(avg(colourFit) * 0.7 + (pairs.length ? Math.min(...pairs.map(([a, b]) => colourFit(a, b))) : 0.8) * 0.3 - Math.max(0, hues.size - 2) * 0.12) * (avg(patternFit) * 0.4 + 0.6);
  const rule = OCCASION_RULES[r.occasion], shift = r.formalityShift ?? 0;
  const [lo, hi] = r.dressCode ? [r.dressCode, r.dressCode] : [clamp(rule.formality[0] + shift, 1, 5), clamp(rule.formality[1] + shift, 1, 5)];
  const f = mean(visible.map((g) => g.formality));
  const ethnic = visible.some(isEthnic);
  const occasion = clamp((f >= lo && f <= hi ? 0.78 : 0.78 - Math.min(Math.abs(f - lo), Math.abs(f - hi)) * 0.35) + mean(visible.map((g) => (g.occasions.includes(r.occasion) ? 0.18 : 0)))
    + (rule.ethnic === 1 ? (ethnic ? 0.04 : -0.24) : 0));
  const tags = visible.flatMap((g) => g.tags);
  const wanted = [...(r.aesthetic ? [r.aesthetic] : []), ...(r.mood ? MOOD_TAGS[r.mood] : [])];
  const colours = visible.map(main);
  const preference = clamp(aestheticMatch(tags, prefs.aesthetics) * 0.55
    + (wanted.length ? mean(visible.map((g) => Math.max(0.2, ...g.tags.flatMap((t) => wanted.map((w) => related(t, w)))))) : 0.6) * 0.25 + 0.12
    + mean(colours.map((c) => (near(c, prefs.favouriteColours) || near(c, r.colours ?? []) ? 0.2 : 0) + (near(c, prefs.palette ?? []) ? 0.08 : 0) - (near(c, prefs.dislikedColours) ? 0.35 : 0)))
    + mean(visible.map((g) => (g.favourite ? 0.08 : 0))));
  const rotation = r.allowRepeats ? 0.8 : mean(visible.map((g) => {
    if (!g.lastWornOn) return 1;
    const d = daysBetween(g.lastWornOn, today);
    return d < 0 ? 0.8 : clamp(d / Math.max(1, prefs.avoidRepeatDays * (slotOf(g) === "footwear" ? 0.4 : 1)), 0.05);
  }));
  const ids = new Set(items.map((g) => g.id));
  let fb = 0.6;
  for (const x of ctx.feedback ?? []) {
    const overlap = x.itemIds.filter((i) => ids.has(i)).length / Math.max(1, x.itemIds.length);
    if (overlap > 0.5) fb += x.rating * overlap * 0.25;
  }
  const scores: Record<ScoreKey, number> = {
    colour, occasion, preference, weather: weatherFit(items, r.weather), style: clamp(avg(styleFit) * 0.6 + avg(formalityFit) * 0.4),
    fit: clamp(avg(silhouette) + (prefs.preferredFit && visible.some((g) => g.fit === prefs.preferredFit) ? 0.06 : 0)), rotation, feedback: clamp(fb),
  };
  const w = { ...DEFAULT_WEIGHTS, ...(prefs.weights ?? {}) }, total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  const raw = (Object.keys(scores) as ScoreKey[]).reduce((s, k) => s + scores[k] * w[k], 0) / total;
  return { score: Math.round(raw * 100), scores: Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, Math.round(v * 100)])) as Record<ScoreKey, number> };
}

export interface GenerateResult { outfits: Outfit[]; considered: number; usable: number; missing: string[] }
const LIMIT: Record<string, number> = { top: 14, bottom: 10, onepiece: 8, set: 8, drape: 6, layer: 5, footwear: 6, accessory: 10 };

/** Beam search over slots: rank items on their own, combine the best, extend, score in full, then diversify. */
export function generateOutfits(wardrobe: Garment[], r: OutfitRequest, ctx: EngineContext): GenerateResult {
  const verdict = verdictLookup(ctx.verdicts), pair = (a: Garment, b: Garment) => pairScore(a, b, verdict(a, b));
  const required = wardrobe.filter((g) => r.include?.includes(g.id));
  const usable = wardrobe.filter((g) => excludedBecause(g, r, ctx.prefs) === null);
  const solo = new Map(usable.map((g) => [g.id, scoreOutfit([g], r, ctx).score + (required.includes(g) ? 1000 : 0)]));
  const by = (slot: string) => usable.filter((g) => slotOf(g) === slot).sort((a, b) => solo.get(b.id)! - solo.get(a.id)!).slice(0, LIMIT[slot]);
  const footwear = by("footwear"), layers = by("layer"), bottoms = by("bottom"), extras = by("accessory");
  const tops = by("top"), blouses = tops.filter((t) => t.category === "blouse");

  let cores: Garment[][] = [
    ...tops.flatMap((t) => bottoms.map((b) => [t, b])), ...by("onepiece").map((d) => [d]), ...by("set").map((s) => [s]),
    ...by("drape").flatMap((s) => (blouses.length ? blouses.map((b) => [s, b]) : [[s]])),
  ].filter((c) => c.length < 2 || pair(c[0], c[1]) >= 0.6);
  const considered = cores.length;
  const reqSlots = required.map(slotOf);
  cores = cores.filter((c) => required.every((g) => ["layer", "footwear", "accessory"].includes(slotOf(g)) || c.includes(g)));
  const rate = (o: Garment[]) => scoreOutfit(o, r, ctx).score;
  const beam = (list: Garment[][], n: number) => list.map((o) => [rate(o), o] as const).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, o]) => o);
  cores = beam(cores, 60);

  const shoes = reqSlots.includes("footwear") ? required.filter((g) => slotOf(g) === "footwear").slice(0, 1) : footwear;
  let sets = shoes.length ? cores.flatMap((c) => { const ok = shoes.filter((s) => c.every((g) => pair(g, s) >= 0.55)); return ok.length ? ok.map((s) => [...c, s]) : required.some((g) => shoes.includes(g)) ? [] : [c]; }) : cores;
  sets = beam(sets, 60);

  const forced = required.filter((g) => slotOf(g) === "layer"), t = r.weather?.temperature;
  const coverable = (o: Garment[]) => !o.some((g) => ["set", "drape"].includes(slotOf(g)));
  sets = sets.flatMap((o) => {
    if (!coverable(o) && !forced.length) return [o];
    const fits = (forced.length ? forced : t === undefined || t < 27 || r.occasion === "interview" || r.occasion === "business" ? layers : []).filter((l) => o.every((g) => pair(g, l) >= 0.6));
    const withLayer = fits.map((l) => [...o, l]);
    return forced.length ? withLayer : [o, ...withLayer];
  });

  // Accessories are chosen last, one per type, and only when they lift or keep the look.
  const seen = new Set<string>(), outfits: Outfit[] = [];
  for (const base of beam(sets, 80)) {
    let o = base;
    const forcedExtras = required.filter((g) => slotOf(g) === "accessory");
    if (r.accessories !== false || forcedExtras.length) {
      const used = new Set<string>();
      for (const a of [...forcedExtras, ...(r.accessories !== false ? extras : [])]) {
        if (used.has(a.category) || o.includes(a) || used.size >= 3 + forcedExtras.length) continue;
        if (forcedExtras.includes(a) || base.every((g) => pair(g, a) >= 0.62)) { used.add(a.category); o = [...o, a]; }
      }
    }
    const key = o.map((g) => g.id).sort().join("+");
    if (seen.has(key)) continue;
    seen.add(key);
    outfits.push({ key, items: o, ...scoreOutfit(o, r, ctx), reasons: [], tips: [], warnings: [] });
  }
  const chosen = diversify(outfits, r.count ?? 3).map((o) => ({ ...o, ...explain(o, r, ctx) }));
  const has = (s: string) => usable.some((g) => slotOf(g) === s), missing: string[] = [];
  if (!has("footwear")) missing.push("footwear");
  if (!has("onepiece") && !has("set") && !has("drape")) { if (!has("top")) missing.push("tops"); if (!has("bottom")) missing.push("bottoms"); }
  return { outfits: chosen, considered, usable: usable.length, missing };
}

const coreIds = (o: Outfit) => o.items.filter((g) => !["accessory", "layer"].includes(slotOf(g))).map((g) => g.id);
/** Maximal marginal relevance: each pick trades score against overlap with looks already chosen. */
function diversify(pool: Outfit[], n: number): Outfit[] {
  const out: Outfit[] = [], rest = [...pool].sort((a, b) => b.score - a.score);
  while (out.length < n && rest.length) {
    let best = -1, value = -Infinity;
    rest.forEach((o, i) => {
      const mine = coreIds(o), overlap = Math.max(0, ...out.map((p) => { const other = coreIds(p); return mine.filter((x) => other.includes(x)).length / Math.max(mine.length, other.length); }));
      if (overlap >= 1) return;
      const v = o.score - overlap * 32;
      if (v > value) { value = v; best = i; }
    });
    if (best < 0) break;
    out.push(...rest.splice(best, 1));
  }
  return out;
}

const cname = (g: Garment) => (g.colours[0]?.name || colourName(main(g))).toLowerCase();
export function explain(o: Pick<Outfit, "items" | "scores">, r: OutfitRequest, ctx: EngineContext) {
  const seen = o.items.filter((g) => slotOf(g) !== "accessory"), reasons: string[] = [], tips: string[] = [], warnings: string[] = [];
  const bold = seen.filter((g) => !isNeutral(main(g))), calm = seen.filter((g) => isNeutral(main(g)));
  if (bold.length === 1 && calm.length) reasons.push(`The ${cname(bold[0])} ${bold[0].name.toLowerCase().includes("saree") ? "drape" : "piece"} leads and ${[...new Set(calm.map(cname))].slice(0, 2).join(" and ")} keeps it calm.`);
  else if (!bold.length) reasons.push(`An all-neutral palette of ${[...new Set(seen.map(cname))].slice(0, 3).join(", ")} looks deliberate and is easy to wear.`);
  else if (bold.length === 1) reasons.push(`${cap(cname(bold[0]))} carries the whole look on its own.`);
  else reasons.push(`${cap(cname(bold[0]))} and ${cname(bold[1])} ${harmony(main(bold[0]), main(bold[1])) > 0.8 ? "sit close enough to feel considered" : "contrast on purpose"}.`);
  if (o.scores.occasion >= 75) reasons.push(`Pitched right for ${OCCASION_LABELS[r.occasion].toLowerCase()}.`);
  if (r.weather) {
    const t = Math.round(r.weather.temperature);
    if (o.scores.weather >= 70) reasons.push(t >= 27 ? `Light enough for ${t}°C.` : t <= 17 ? `Warm enough for ${t}°C.` : `Comfortable at ${t}°C.`);
    else warnings.push(t >= 24 ? `It may feel warm at ${t}°C.` : `It may feel light at ${t}°C.`);
    if ((r.weather.rain ?? 0) > 50) warnings.push("Rain is likely, so carry cover.");
  }
  const fresh = seen.filter((g) => g.wearCount === 0);
  if (fresh.length) reasons.push(`Gives your ${fresh[0].name} its first wear.`);
  else { const idle = seen.find((g) => g.lastWornOn && daysBetween(g.lastWornOn, r.date ?? ctx.today ?? new Date().toISOString().slice(0, 10)) > 45); if (idle) reasons.push(`Brings back your ${idle.name}, unworn for over a month.`); }
  const top = seen.find((g) => slotOf(g) === "top"), bottom = seen.find((g) => slotOf(g) === "bottom");
  if (top?.fit === "oversized" || top?.fit === "relaxed") tips.push(bottom ? "Half-tuck the front to keep a waistline." : "Add a belt to define the waist.");
  else if (top?.category === "shirt" && r.occasion !== "interview" && r.occasion !== "business") tips.push("Roll the sleeves twice, to just below the elbow.");
  else if (top?.category === "shirt") tips.push("Tuck in fully and match the belt to your shoes.");
  if (seen.some((g) => g.category === "saree")) tips.push("Pin the pleats at the shoulder before you leave.");
  if (seen.filter(isPatterned).length === 1) tips.push("Let the pattern be the only one; keep accessories plain.");
  if (!o.items.some((g) => slotOf(g) === "footwear")) warnings.push("No suitable footwear is available in your wardrobe.");
  if (!r.allowRepeats) { const last = seen.find((g) => g.lastWornOn && slotOf(g) !== "footwear" && daysBetween(g.lastWornOn, r.date ?? ctx.today ?? new Date().toISOString().slice(0, 10)) < ctx.prefs.avoidRepeatDays); if (last) warnings.push(`You wore your ${last.name} recently.`); }
  const ids = seen.map((g) => g.id);
  if (r.recentGroups?.some((g) => ids.filter((i) => g.includes(i)).length >= 2)) warnings.push("This group has seen most of this look before.");
  return { reasons: reasons.slice(0, 4), tips: tips.slice(0, 2), warnings };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Alternatives for one piece of a look, best first. */
export function alternatives(outfit: Garment[], replace: Garment, wardrobe: Garment[], r: OutfitRequest, ctx: EngineContext, n = 4) {
  const rest = outfit.filter((g) => g.id !== replace.id), v = verdictLookup(ctx.verdicts);
  return wardrobe.filter((g) => g.id !== replace.id && !rest.some((x) => x.id === g.id) && slotOf(g) === slotOf(replace) && (slotOf(g) !== "accessory" || g.category === replace.category)
    && excludedBecause(g, r, ctx.prefs) === null && rest.every((x) => pairScore(x, g, v(x, g)) >= 0.5))
    .map((g) => ({ item: g, ...scoreOutfit([...rest, g], r, ctx) })).sort((a, b) => b.score - a.score).slice(0, n);
}
export { COMPATIBLE };
