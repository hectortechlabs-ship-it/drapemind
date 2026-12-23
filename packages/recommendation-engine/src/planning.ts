import { AESTHETICS, OCCASIONS, SEASONS, type Aesthetic, type Garment, type Occasion, type Season, type Weather } from "@drapemind/shared-types";
import { colourName, isNeutral } from "./colour";
import { clamp, main, mean, slotOf } from "./rules";
import { generateOutfits, type EngineContext } from "./outfits";
import { countOutfits, suitsOccasion, type GapReport } from "./shopping";

// ───────────── packing ─────────────
export interface TripInput { start: string; end: string; occasion: Occasion; activities: Occasion[]; laundry: boolean; maxItems?: number | null; weather?: Record<string, Weather> }
export interface PackingPlan { days: { date: string; occasion: Occasion; itemIds: string[] }[]; itemIds: string[]; combinations: number; essentials: string[]; missing: string[] }
/** Plans day by day, preferring pieces already in the bag until they need a wash, so the bag stays small. */
export function planTrip(wardrobe: Garment[], t: TripInput, ctx: EngineContext): PackingPlan {
  const days: string[] = [];
  for (let d = new Date(t.start + "T00:00:00Z"); d <= new Date(t.end + "T00:00:00Z") && days.length < 30; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  const max = t.maxItems ?? Math.min(18, 5 + Math.ceil(days.length * 1.3)), wears = new Map<string, number>(), bag = new Map<string, Garment>(), out: PackingPlan["days"] = [], missing = new Set<string>();
  const capacity = (g: Garment) => (({ top: 1, onepiece: 1, set: 1, drape: 1, bottom: 3, layer: 8 }) as Record<string, number>)[slotOf(g)] ?? 99;
  days.forEach((date, i) => {
    if (t.laundry && i > 0 && i % 4 === 0) wears.clear();
    const occasion = t.activities.length ? [t.occasion, ...t.activities][i % (t.activities.length + 1)] : t.occasion;
    const fresh = (g: Garment) => (wears.get(g.id) ?? 0) < capacity(g);
    const room = max - bag.size, pool = wardrobe.filter((g) => slotOf(g) !== "accessory" && fresh(g) && (bag.has(g.id) || room > 0));
    // Several attempts, then the look that adds least to the bag for its quality.
    const tries = [...generateOutfits(pool, { occasion, date, weather: t.weather?.[date], count: 8, accessories: false, allowRepeats: true }, ctx).outfits,
      ...generateOutfits(pool.filter((g) => bag.has(g.id) || slotOf(g) === "top" || slotOf(g) === "onepiece"), { occasion, date, weather: t.weather?.[date], count: 6, accessories: false, allowRepeats: true }, ctx).outfits]
      .map((o) => ({ o, add: o.items.filter((g) => !bag.has(g.id)).length })).filter((x) => x.add <= room);
    const best = tries.sort((a, b) => b.o.score - b.add * 9 - (a.o.score - a.add * 9))[0];
    if (!best) { missing.add(`A complete ${occasion} look for ${date}`); out.push({ date, occasion, itemIds: [] }); return; }
    best.o.items.forEach((g) => { bag.set(g.id, g); wears.set(g.id, (wears.get(g.id) ?? 0) + 1); });
    out.push({ date, occasion, itemIds: best.o.items.map((g) => g.id) });
  });
  const spare = wardrobe.find((g) => slotOf(g) === "top" && g.status === "available" && !bag.has(g.id) && bag.size < max && suitsOccasion(g, t.occasion));
  if (spare) bag.set(spare.id, spare);
  const n = days.length, rain = Object.values(t.weather ?? {}).some((w) => (w.rain ?? 0) > 50), hot = Object.values(t.weather ?? {}).some((w) => w.temperature >= 28);
  return { days: out, itemIds: [...bag.keys()], combinations: countOutfits([...bag.values()], ctx.verdicts).count, missing: [...missing],
    essentials: [`Underwear × ${t.laundry ? Math.min(n, 5) + 1 : n + 1}`, `Socks × ${t.laundry ? Math.min(n, 4) + 1 : n}`, "Sleepwear", "Toiletries", "Chargers", "Travel documents", "Medicines", ...(rain ? ["Umbrella or rain jacket"] : []), ...(hot ? ["Sunscreen"] : []), ...(t.occasion === "beach" || t.activities.includes("beach") ? ["Swimwear", "Beach towel"] : [])] };
}

/** Grows a set one garment at a time, always adding whichever piece creates the most distinct looks. */
export function capsule(wardrobe: Garment[], size: number, ctx: EngineContext, occasions: Occasion[] = []) {
  const pool = wardrobe.filter((g) => g.status === "available" && slotOf(g) !== "accessory" && (!occasions.length || occasions.some((o) => suitsOccasion(g, o))));
  const chosen: Garment[] = [], rank: Record<string, number> = { top: 3, bottom: 3, footwear: 2.5, onepiece: 2, set: 1, drape: 1, layer: 1 };
  while (chosen.length < size && chosen.length < pool.length) {
    const now = countOutfits(chosen, ctx.verdicts).count, count = (s: string) => chosen.filter((g) => slotOf(g) === s).length;
    const best = pool.filter((g) => !chosen.includes(g)).map((g) => {
      const lookahead = pool.filter((h) => h !== g && slotOf(h) !== slotOf(g) && !["layer"].includes(slotOf(h)));
      const potential = countOutfits([...chosen, g, ...lookahead.slice(0, 14)], ctx.verdicts).per.get(g.id) ?? 0;
      return { g, v: (countOutfits([...chosen, g], ctx.verdicts).count - now) * 6 + potential * 0.05 + (rank[slotOf(g)] ?? 0) / (1 + count(slotOf(g))) + (slotOf(g) === "layer" && size >= 8 && !count("layer") && chosen.length > 4 ? 40 : 0) };
    }).sort((x, y) => y.v - x.v)[0];
    if (!best) break;
    chosen.push(best.g);
  }
  return { items: chosen, combinations: countOutfits(chosen, ctx.verdicts).count };
}

// ───────────── style DNA ─────────────
export interface StyleSignal { tags: string[]; colours: string[]; weight: number }
/** Weighted tally of explicit likes and real wears, normalised to 0–1. */
export function styleDna(signals: StyleSignal[]) {
  const raw = Object.fromEntries(AESTHETICS.map((x) => [x, 0])) as Record<Aesthetic, number>, colours: Record<string, number> = {};
  for (const s of signals) {
    s.tags.forEach((t) => { if (t in raw) raw[t as Aesthetic] += s.weight / Math.max(1, s.tags.length) ** 0.5; });
    if (s.weight > 0) s.colours.forEach((c) => { const n = colourName(c); colours[n] = (colours[n] ?? 0) + s.weight; });
  }
  const top = Math.max(0.001, ...Object.values(raw)), sum = Object.values(colours).reduce((x, y) => x + y, 0) || 1;
  return { aesthetics: Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Math.round(clamp(v / top) * 100) / 100])) as Record<Aesthetic, number>,
    colours: Object.fromEntries(Object.entries(colours).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => [k, Math.round((v / sum) * 100) / 100])) };
}

// ───────────── analytics ─────────────
export interface Wear { itemId: string; date: string; outfitId?: string | null }
const tally = <T extends string>(xs: T[]) => Object.entries(xs.reduce<Record<string, number>>((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {})).sort((x, y) => y[1] - x[1]);
export function analyse(items: Garment[], wears: Wear[], gaps: GapReport, today = new Date().toISOString().slice(0, 10)) {
  const active = items.filter((g) => g.status !== "archived"), recent = new Set(wears.filter((w) => Date.parse(today) - Date.parse(w.date) <= 90 * 864e5).map((w) => w.itemId));
  const priced = active.filter((g) => g.price !== null), sum = (xs: Garment[]) => xs.reduce((s, g) => s + g.price!, 0);
  const months: Record<string, number> = {}; priced.forEach((g) => { if (g.purchaseDate) { const m = g.purchaseDate.slice(0, 7); months[m] = (months[m] ?? 0) + g.price!; } });
  const byCategory: Record<string, number> = {}; priced.forEach((g) => { byCategory[g.category] = (byCategory[g.category] ?? 0) + g.price!; });
  const worn = active.filter((g) => g.wearCount > 0), utilisation = active.length ? active.filter((g) => recent.has(g.id)).length / active.length : 0;
  const core = active.filter((g) => !["accessory", "layer"].includes(slotOf(g))), redundant = gaps.duplicates.reduce((s, d) => s + d.length - 1, 0);
  const coverage = 1 - gaps.missingOccasions.length / 7;
  const health = [
    { key: "utilisation", label: "Utilisation", w: 25, value: clamp(utilisation / 0.7), note: `${Math.round(utilisation * 100)}% of pieces worn in the last 90 days` },
    { key: "versatility", label: "Versatility", w: 25, value: clamp(gaps.outfits / Math.max(1, core.length * 3)), note: `${gaps.outfits} looks from ${core.length} core pieces` },
    { key: "needs", label: "Personal needs", w: 15, value: clamp(1 - gaps.essentials.length * 0.25), note: gaps.essentials.length ? `Missing ${gaps.essentials[0]}` : "The basics are covered" },
    { key: "coverage", label: "Occasion coverage", w: 15, value: coverage, note: gaps.missingOccasions.length ? `No full look for ${gaps.missingOccasions.join(", ")}` : "Ready for every common occasion" },
    { key: "availability", label: "Availability", w: 10, value: active.length ? active.filter((g) => g.status === "available").length / active.length : 0, note: `${active.filter((g) => g.status !== "available").length} pieces out of rotation` },
    { key: "redundancy", label: "Little repetition", w: 10, value: clamp(1 - (redundant / Math.max(1, active.length)) * 4), note: redundant ? `${redundant} near-duplicates` : "No near-duplicates" },
  ];
  return {
    total: active.length, value: sum(priced), pricedCount: priced.length, mostWorn: [...worn].sort((x, y) => y.wearCount - x.wearCount).slice(0, 6), leastWorn: [...worn].sort((x, y) => x.wearCount - y.wearCount).slice(0, 6), unworn: active.filter((g) => g.wearCount === 0),
    colours: tally(active.map((g) => g.colours[0]?.name ?? colourName(main(g)))).slice(0, 8), byCategory: Object.entries(byCategory).sort((x, y) => y[1] - x[1]), months: Object.entries(months).sort((x, y) => x[0].localeCompare(y[0])).slice(-12),
    costPerWear: priced.filter((g) => g.wearCount > 0).map((g) => ({ item: g, value: g.price! / g.wearCount })).sort((x, y) => x.value - y.value),
    utilisation, diversity: new Set(wears.filter((w) => w.outfitId).map((w) => w.outfitId)).size,
    seasons: SEASONS.map((s) => [s, active.filter((g) => (g.seasons.length ? g.seasons.includes(s) : true)).length] as [Season, number]),
    neutralShare: active.length ? mean(active.map((g) => (isNeutral(main(g)) ? 1 : 0))) : 0,
    health: { score: active.length ? Math.round(health.reduce((s, h) => s + h.value * h.w, 0)) : 0, parts: health.map(({ w: _w, ...h }) => ({ ...h, value: Math.round(h.value * 100) })) },
  };
}
export type Route = "donate" | "resell" | "repair" | "restyle" | "recycle";
/** Suggestions only. Nothing is ever removed without the owner doing it. */
export function declutter(items: Garment[], gaps: GapReport, conditions: Record<string, string>, today = new Date().toISOString().slice(0, 10)) {
  const old = (g: Garment) => !!g.createdAt && Date.parse(today) - Date.parse(g.createdAt) > 180 * 864e5;
  return items.filter((g) => g.status !== "archived" && !g.favourite).flatMap((g): { item: Garment; route: Route; why: string }[] => {
    const c = conditions[g.id];
    if (c === "worn_out") return [{ item: g, route: "recycle", why: "Marked as worn out." }];
    if (c === "fair" && g.wearCount >= 10) return [{ item: g, route: "repair", why: `Worn ${g.wearCount} times and showing it.` }];
    const dup = gaps.duplicates.find((d) => d.includes(g.id));
    if (dup && dup.map((i) => items.find((x) => x.id === i)!).sort((x, y) => y.wearCount - x.wearCount)[0].id !== g.id) return [{ item: g, route: "donate", why: "You own something nearly identical and wear that one more." }];
    if (gaps.orphans.includes(g.id) && old(g)) return [{ item: g, route: g.price && g.price > 2000 ? "resell" : "donate", why: "Nothing else you own goes with it." }];
    if (g.wearCount <= 1 && old(g)) return [{ item: g, route: "restyle", why: "Hardly worn in six months. Try it in a new look first." }];
    return [];
  });
}
export const occasionSpread = (items: Garment[]) => OCCASIONS.map((o) => [o, items.filter((g) => suitsOccasion(g, o)).length] as const);

/** For each piece of an inspiration look, the closest owned match, or nothing when it is too far off. */
export function recreate(target: Garment[], owned: Garment[], similar: (a: Garment, b: Garment) => number) {
  const used = new Set<string>();
  return target.map((t) => {
    const best = owned.filter((g) => !used.has(g.id) && slotOf(g) === slotOf(t) && (slotOf(t) !== "accessory" || g.category === t.category) && g.status !== "archived").map((g) => ({ g, s: similar(t, g) })).sort((x, y) => y.s - x.s)[0];
    if (!best || best.s < 0.45) return { target: t, match: null, similarity: 0 };
    used.add(best.g.id);
    return { target: t, match: best.g, similarity: best.s };
  });
}
