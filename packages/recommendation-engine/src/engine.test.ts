import { describe, expect, it } from "vitest";
import type { Garment } from "@drapemind/shared-types";
import { analyse, analyseGaps, alternatives, asGarment, ARCHETYPES, capsule, colourName, countOutfits, declutter, DEFAULT_WEIGHTS, EMPTY_PREFS, evaluatePurchase, excludedBecause, generateOutfits, harmony, incrementalValue, isNeutral, pairScore, parseShoppingRequest, planTrip, recreate, sampleWardrobe, scoreOutfit, similarity, slotOf, styleDna, suggestPurchases } from ".";

const today = "2026-12-23", wardrobe = sampleWardrobe(today), ctx = { prefs: { ...EMPTY_PREFS, aesthetics: { "smart casual": 1 } }, today };
const get = (n: string) => wardrobe.find((g) => g.name === n)!;
const make = (x: Partial<Garment>): Garment => ({ ...get("White linen shirt"), id: "x", embedding: null, ...x });

describe("colour", () => {
  it("names colours and spots wardrobe neutrals", () => {
    expect(colourName("#1D2A44")).toBe("Navy"); expect(colourName("#FEFEFE")).toBe("White");
    expect(isNeutral("#1D2A44")).toBe(true); expect(isNeutral("#C4262E")).toBe(false);
  });
  it("prefers navy with white over red with green, symmetrically", () => {
    expect(harmony("#1D2A44", "#FFFFFF")).toBeGreaterThan(harmony("#C4262E", "#2F8A4C"));
    expect(harmony("#C4262E", "#2B62B4")).toBe(harmony("#2B62B4", "#C4262E"));
  });
});
describe("outfit generation", () => {
  it("returns three distinct looks made only of owned pieces", () => {
    const { outfits } = generateOutfits(wardrobe, { occasion: "office", weather: { temperature: 26 } }, ctx);
    expect(outfits).toHaveLength(3);
    expect(new Set(outfits.map((o) => o.key)).size).toBe(3);
    outfits.forEach((o) => { expect(o.items.every((g) => wardrobe.includes(g))).toBe(true); expect(o.items.some((g) => slotOf(g) === "footwear")).toBe(true); expect(o.reasons.length).toBeGreaterThan(0); });
  });
  it("never uses laundry, repairs or archived clothes unless told to", () => {
    const dirty = wardrobe.map((g) => ({ ...g, status: "needs_washing" as const }));
    expect(generateOutfits(dirty, { occasion: "casual" }, ctx).outfits).toHaveLength(0);
    expect(generateOutfits(dirty, { occasion: "casual", ignoreAvailability: true }, ctx).outfits.length).toBeGreaterThan(0);
    expect(excludedBecause({ ...get("Black tee"), status: "archived" }, { occasion: "casual" }, EMPTY_PREFS)).toBe("not available");
  });
  it("honours locked and excluded pieces", () => {
    const polo = get("Rust polo"), jeans = get("Indigo jeans");
    const { outfits } = generateOutfits(wardrobe, { occasion: "casual", include: [polo.id], exclude: [jeans.id] }, ctx);
    expect(outfits.length).toBeGreaterThan(0);
    outfits.forEach((o) => { expect(o.items).toContain(polo); expect(o.items).not.toContain(jeans); });
  });
  it("dresses a wedding in something ethnic or formal, never jeans", () => {
    const { outfits } = generateOutfits(wardrobe, { occasion: "wedding" }, ctx);
    expect(outfits.length).toBeGreaterThan(0);
    expect(outfits.flatMap((o) => o.items).some((g) => ["jeans", "tshirt"].includes(g.category))).toBe(false);
    expect(outfits[0].items.some((g) => g.category === "kurta")).toBe(true);
  });
  it("adds warmth in the cold and drops it in the heat", () => {
    const cold = generateOutfits(wardrobe, { occasion: "casual", weather: { temperature: 10 } }, ctx).outfits[0], hot = generateOutfits(wardrobe, { occasion: "casual", weather: { temperature: 36 } }, ctx).outfits[0];
    expect(cold.items.some((g) => slotOf(g) === "layer")).toBe(true); expect(hot.items.some((g) => slotOf(g) === "layer")).toBe(false);
  });
  it("respects avoided materials and a user's pairing veto", () => {
    expect(excludedBecause(get("Grey crew-neck"), { occasion: "casual" }, { ...EMPTY_PREFS, avoidMaterials: ["merino"] })).toBe("material you avoid");
    expect(pairScore(get("Black tee"), get("Indigo jeans"), -1)).toBe(0);
  });
  it("applies the configured weights", () => {
    expect(Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b)).toBe(100);
    const look = [get("White linen shirt"), get("Stone chinos"), get("Brown loafers")], only = { ...ctx, prefs: { ...ctx.prefs, weights: { colour: 100, occasion: 0, preference: 0, weather: 0, style: 0, fit: 0, rotation: 0, feedback: 0 } } };
    const s = scoreOutfit(look, { occasion: "office" }, only);
    expect(s.score).toBe(s.scores.colour);
  });
  it("learns from feedback and avoids repeats", () => {
    const look = [get("White linen shirt"), get("Stone chinos"), get("Brown loafers")], ids = look.map((g) => g.id), r = { occasion: "office" as const };
    expect(scoreOutfit(look, r, { ...ctx, feedback: [{ itemIds: ids, rating: -1 }] }).score).toBeLessThan(scoreOutfit(look, r, { ...ctx, feedback: [{ itemIds: ids, rating: 1 }] }).score);
    expect(scoreOutfit(look.map((g) => ({ ...g, lastWornOn: today })), r, ctx).scores.rotation).toBeLessThan(20);
  });
  it("offers replacements for one piece in the same slot", () => {
    const look = [get("White linen shirt"), get("Stone chinos"), get("Brown loafers")];
    const alts = alternatives(look, look[1], wardrobe, { occasion: "office" }, ctx);
    expect(alts.length).toBeGreaterThan(0); expect(alts.every((a) => slotOf(a.item) === "bottom" && a.item !== look[1])).toBe(true);
  });
  it("stays fast on a 1,000-piece wardrobe", () => {
    const big = Array.from({ length: 1000 }, (_, i) => ({ ...wardrobe[i % wardrobe.length], id: `b${i}` }));
    const t = performance.now(); generateOutfits(big, { occasion: "office" }, ctx);
    expect(performance.now() - t).toBeLessThan(1500);
  });
  it("supports dresses and sarees", () => {
    const w = [make({ id: "s", name: "Silk saree", category: "saree", colours: [{ hex: "#6B1B26", name: "Maroon" }], formality: 5, tags: ["traditional Indian"], fit: "flowy" }), make({ id: "b", name: "Gold blouse", category: "blouse", colours: [{ hex: "#C7A66B", name: "Gold" }], formality: 5, tags: ["traditional Indian"], fit: "slim" }), get("Tan juttis")];
    expect(generateOutfits(w, { occasion: "wedding" }, ctx).outfits[0].items.map((g) => g.id).sort()).toEqual(["b", "s", get("Tan juttis").id].sort());
  });
});
describe("before you buy", () => {
  it("flags a near-identical garment", () => {
    const r = evaluatePurchase(make({ id: "c", name: "Another black tee", category: "tshirt", colours: [{ hex: "#1A1A1A", name: "Black" }], formality: 1, tags: ["casual"], price: 500 }), wardrobe, ctx);
    expect(r.decision).toBe("already_owned"); expect(r.unlocks).toBe(0); expect(r.duplicateRisk).toBe("high"); expect(r.similar[0].id).toBe(get("Black tee").id);
  });
  it("counts only looks that did not exist before", () => {
    const c = make({ id: "c", category: "trousers", name: "Navy trousers", colours: [{ hex: "#1D2A44", name: "Navy" }], formality: 3 });
    const before = countOutfits(wardrobe).count, after = countOutfits([...wardrobe, c]).count;
    expect(incrementalValue(wardrobe, c)).toBe(after - before); expect(after).toBeGreaterThan(before);
    expect(countOutfits([...wardrobe, c, { ...c, id: "c2" }]).count).toBe(after);
  });
  it("shows looks that contain the candidate, and never a price it was not given", () => {
    const c = make({ id: "c", category: "trousers", name: "Navy trousers", colours: [{ hex: "#1D2A44", name: "Navy" }], price: null });
    const r = evaluatePurchase(c, wardrobe, ctx);
    expect(r.looks.length).toBeGreaterThan(0); r.looks.forEach((l) => expect(l.ids).toContain("c")); expect(r.costPerWear).toBeNull();
    expect(r.score).toBeGreaterThanOrEqual(0); expect(r.score).toBeLessThanOrEqual(100);
  });
  it("reports going over budget", () => {
    const c = make({ id: "c", category: "trousers", name: "Navy trousers", colours: [{ hex: "#1D2A44", name: "Navy" }], price: 9000 });
    expect(evaluatePurchase(c, wardrobe, ctx, 3000).overBudget).toBe(true);
  });
  it("uses embeddings to separate look-alikes", () => {
    const a = make({ id: "a", embedding: [1, 0, 0] }), b = make({ id: "b", embedding: [1, 0, 0] }), c = make({ id: "c", embedding: [0, 1, 0] });
    expect(similarity(a, b)).toBeGreaterThan(similarity(a, c));
  });
});
describe("gaps and planner", () => {
  it("ranks additions by new looks and finds duplicates", () => {
    const small = wardrobe.filter((g) => ["Black tee", "White linen shirt", "Indigo jeans", "Running shoes"].includes(g.name)).concat(make({ id: "dup", category: "tshirt", name: "Black tee 2", colours: [{ hex: "#1C1C1C", name: "Black" }], formality: 1, tags: ["casual"] }));
    const g = analyseGaps(small, ctx);
    expect(g.suggestions[0].unlocks).toBeGreaterThan(0); expect(g.duplicates).toHaveLength(1); expect(g.nothingNeeded).toBe(false); expect(g.missingOccasions).toContain("wedding");
  });
  it("can conclude that nothing is needed", () => {
    const full = [...wardrobe, ...ARCHETYPES.filter((x) => x.category !== "dress").map((x, i) => ({ ...asGarment(x), id: `f${i}` }))];
    expect(analyseGaps(full, ctx).nothingNeeded).toBe(true);
  });
  it("splits a budget without exceeding it", () => {
    const s = suggestPurchases(wardrobe, ctx, { max: 3, budget: 3000 });
    expect(s.length).toBeGreaterThan(0); expect(s.length).toBeLessThanOrEqual(3); expect(s.reduce((n, x) => n + x.targetPrice!, 0)).toBeLessThanOrEqual(3000);
  });
  it("reads plain-language requests", () => {
    expect(parseShoppingRequest("I have ₹3,000. Suggest clothing for college.")).toMatchObject({ budget: 3000, occasion: "college" });
    expect(parseShoppingRequest("I want to improve my wardrobe with only three items.").maxItems).toBe(3);
    expect(parseShoppingRequest("I want to buy a shirt that matches most of my jeans.").categories).toEqual(["shirt"]);
    expect(parseShoppingRequest("I need an outfit for my friend's wedding.").occasion).toBe("wedding");
  });
});
describe("planning", () => {
  it("packs fewer pieces than separate outfits would need", () => {
    const p = planTrip(wardrobe, { start: "2027-01-10", end: "2027-01-14", occasion: "travel", activities: ["beach"], laundry: false }, ctx);
    expect(p.days).toHaveLength(5); expect(p.days.every((d) => d.itemIds.length >= 2)).toBe(true);
    expect(p.itemIds.length).toBeLessThan(p.days.reduce((n, d) => n + d.itemIds.length, 0)); expect(p.combinations).toBeGreaterThanOrEqual(5);
  });
  it("respects a luggage limit", () => expect(planTrip(wardrobe, { start: "2027-01-10", end: "2027-01-12", occasion: "casual", activities: [], laundry: true, maxItems: 6 }, ctx).itemIds.length).toBeLessThanOrEqual(6));
  it("builds a capsule with complete looks", () => { const c = capsule(wardrobe, 9, ctx); expect(c.items).toHaveLength(9); expect(c.combinations).toBeGreaterThan(6); });
  it("scores health and separates unworn pieces from cost per wear", () => {
    const fresh = make({ id: "new", wearCount: 0, price: 1000 }), all = [...wardrobe, fresh], a = analyse(all, [], analyseGaps(all, ctx), today);
    expect(a.unworn).toContain(fresh); expect(a.costPerWear.some((c) => c.item === fresh)).toBe(false); expect(a.costPerWear.find((c) => c.item.name === "White sneakers")!.value).toBeCloseTo(3499 / 38);
    expect(a.health.score).toBeGreaterThan(0); expect(a.health.score).toBeLessThanOrEqual(100);
  });
  it("suggests, never removes, when decluttering", () => { const n = wardrobe.length; expect(declutter(wardrobe, analyseGaps(wardrobe, ctx), { [get("Linen shorts").id]: "worn_out" }, today).find((d) => d.route === "recycle")!.item).toBe(get("Linen shorts")); expect(wardrobe).toHaveLength(n); });
  it("builds style DNA from signals", () => expect(styleDna([{ tags: ["minimalist"], colours: ["#FFFFFF"], weight: 3 }, { tags: ["party"], colours: [], weight: -1 }]).aesthetics).toMatchObject({ minimalist: 1, party: 0 }));
  it("recreates a look and admits what is missing", () => {
    const r = recreate([make({ id: "t1", colours: [{ hex: "#FFFFFF", name: "White" }] }), make({ id: "t2", category: "dress" })], wardrobe, similarity);
    expect(r[0].match?.category).toBe("shirt"); expect(r[1].match).toBeNull();
  });
});
it("a colourful dress with no shoes to go with it can still be packed", () => {
  const dress = ({ ...wardrobe[0], id: "dress", name: "Print dress", category: "dress", colours: [{ hex: "#F2A996", name: "peach" }], pattern: "printed", occasions: ["travel"], seasons: ["summer", "winter"], formality: 2 } as Garment);
  expect(planTrip([dress], { start: today, end: "2026-12-25", occasion: "travel", activities: [], laundry: false }, ctx).itemIds).toEqual(["dress"]);
});
it("greys, navies and creams get their own names", () => {
  expect(["#9A9B9D", "#2C3E5C", "#2A3654", "#E2D6C2", "#18181A"].map(colourName)).toEqual(["Grey", "Navy", "Navy", "Cream", "Black"]);
});
