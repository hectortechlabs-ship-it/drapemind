import type { ToolCall, ToolOutcome } from "@drapemind/ai";
import { asCandidate } from "@drapemind/ai";
import { OCCASION_LABELS, type Category, type Garment, type Mood, type Occasion, type Pattern } from "@drapemind/shared-types";
import { analyseGaps, colourName, DECISIONS, distance, evaluatePurchase, generateOutfits, PALETTE, planTrip, suggestPurchases, type EngineContext } from "@drapemind/recommendation-engine";
import { dayWeather, type Api, type Forecast } from "./api";

const brief = (g: Garment) => ({ id: g.id, name: g.name, category: g.category, colours: g.colours.map((c) => c.name), status: g.status, wears: g.wearCount, last_worn: g.lastWornOn });
/** The model can answer with an occasion that does not exist, such as "vacation". */
const occasionOr = (x: unknown, other: Occasion): Occasion => (typeof x === "string" && Object.hasOwn(OCCASION_LABELS, x) ? (x as Occasion) : other);
/** Runs Drapa's tool calls against the signed-in person's own data. Unknown ids are refused, not guessed. */
export function stylistTools(o: { api: Api; wardrobe: Garment[]; ctx: EngineContext; today: string; city?: string | null; forecast?: Forecast | null }) {
  const { api, wardrobe, ctx, today } = o;
  const owned = (ids: unknown) => { const list = (Array.isArray(ids) ? ids : []).map((i) => wardrobe.find((g) => g.id === i)); if (!list.length || list.some((g) => !g)) throw new Error("Some of those ids are not in this wardrobe. Use search_wardrobe first."); return list as Garment[]; };
  return async (c: ToolCall): Promise<ToolOutcome> => {
    const a = c.args as Record<string, any>;
    switch (c.name) {
      case "search_wardrobe": {
        const words = String(a.query ?? "").toLowerCase().split(/\s+/).filter(Boolean), swatch = a.colour ? PALETTE.find((p) => p.name.toLowerCase() === String(a.colour).toLowerCase()) : null;
        const hits = wardrobe.filter((g) => g.status !== "archived" && (!a.category || g.category === a.category) && (!a.available_only || g.status === "available")
          && (!a.colour || g.colours.some((x) => x.name.toLowerCase().includes(String(a.colour).toLowerCase()) || (swatch && distance(x.hex, swatch.hex) < 0.12)))
          && words.every((w) => `${g.name} ${g.category} ${g.brand ?? ""} ${g.material ?? ""} ${g.tags.join(" ")} ${g.colours.map((x) => x.name).join(" ")}`.toLowerCase().includes(w.replace(/s$/, ""))));
        return { output: { total: hits.length, items: hits.slice(0, 25).map(brief) }, card: hits.length ? { type: "items", ids: hits.slice(0, 8).map((g) => g.id) } : undefined };
      }
      case "get_profile": { const m = await api.me.load(); return { output: { style: ctx.prefs.aesthetics, favourite_colours: ctx.prefs.favouriteColours.map(colourName), avoid_colours: ctx.prefs.dislikedColours.map(colourName), palette: (ctx.prefs.palette ?? []).map(colourName), undertone: m.colour?.undertone, budget: m.prefs.monthly_budget, currency: m.profile.currency, city: m.profile.city, modesty: m.prefs.modesty, cultural: m.prefs.cultural, sizes: m.sizes ? { top: m.sizes.top_size, bottom: m.sizes.bottom_size, shoe: m.sizes.shoe_size } : null, wardrobe_size: wardrobe.length } }; }
      case "generate_outfits": {
        const weather = typeof a.temperature_c === "number" ? { temperature: a.temperature_c, rain: a.raining ? 80 : 0 } : dayWeather(o.forecast, today);
        const r = generateOutfits(wardrobe, { occasion: occasionOr(a.occasion, "casual"), date: today, weather, mood: a.mood as Mood, include: a.must_include_item_ids?.length ? owned(a.must_include_item_ids).map((g) => g.id) : [], exclude: a.exclude_item_ids ?? [], count: Math.min(5, Math.max(1, a.count ?? 3)) }, ctx);
        return { output: { outfits: r.outfits.map((x) => ({ score: x.score, items: x.items.map(({ id, name }) => ({ id, name })), reasons: x.reasons, warnings: x.warnings })), missing: r.missing }, card: r.outfits.length ? { type: "outfits", outfits: r.outfits.map((x) => ({ ids: x.items.map((g) => g.id), score: x.score, reasons: x.reasons, occasion: occasionOr(a.occasion, "casual") })) } : undefined };
      }
      case "evaluate_purchase": {
        const hex = /^#[0-9a-f]{6}$/i.test(a.colour_hex) ? a.colour_hex : "#808285";
        const r = evaluatePurchase(asCandidate({ name: a.name, category: a.category as Category, colours: [{ hex, name: colourName(hex) }], pattern: (a.pattern as Pattern) ?? "solid", formality: a.formality ?? 2, warmth: 2, price: a.price ?? null }), wardrobe, ctx);
        return { output: { score: r.score, decision: DECISIONS[r.decision].label, reason: r.reason, new_outfits: r.unlocks, matches: r.compatible.length, similar_owned: r.similar.slice(0, 3).map((s) => wardrobe.find((g) => g.id === s.id)?.name), better_colours: r.alternativeColours }, card: { type: "purchase", name: a.name, hex, category: a.category, score: r.score, decision: DECISIONS[r.decision].label, reason: r.reason, unlocks: r.unlocks } };
      }
      case "analyse_gaps": {
        const g = analyseGaps(wardrobe, ctx), s = suggestPurchases(wardrobe, ctx, { max: Math.min(6, a.max_items ?? 3), budget: a.budget ?? null });
        return { output: { nothing_needed: g.nothingNeeded, possible_outfits: g.outfits, missing_occasions: g.missingOccasions, essentials_missing: g.essentials, duplicates: g.duplicates.length, suggestions: s.map((x) => ({ name: x.name, new_outfits: x.unlocks, spend_up_to: x.targetPrice })) }, card: { type: "suggestions", nothingNeeded: g.nothingNeeded, items: s.map((x) => ({ name: x.name, hex: x.colour.hex, category: x.category, unlocks: x.unlocks })) } };
      }
      case "get_weather": { const f = a.city ? await api.services.weather({ city: a.city }) : o.forecast; return { output: f ? { place: f.place, now: f.current, days: f.daily.slice(0, 7) } : { error: "No city is saved. Ask the person where they are." } }; }
      case "create_packing_list": {
        const f = await api.services.weather({ city: a.destination }).catch(() => null), plan = planTrip(wardrobe, { start: a.start_date, end: a.end_date, occasion: occasionOr(a.purpose, "travel"), activities: [], laundry: false, weather: Object.fromEntries((f?.daily ?? []).map((d) => [d.date, dayWeather(f, d.date)!])) }, ctx);
        return { output: { items: plan.itemIds.map((i) => wardrobe.find((g) => g.id === i)!.name), combinations: plan.combinations, days: plan.days.length, missing: plan.missing, forecast_known: !!f, forecast_place: f?.place }, card: { type: "packing", destination: a.destination, ids: plan.itemIds, combinations: plan.combinations } };
      }
      case "save_outfit": { await api.outfits.save({ name: a.name, items: owned(a.item_ids), occasion: occasionOr(a.occasion, "casual"), source: "stylist" }); return { output: { saved: true }, card: { type: "saved", name: a.name } }; }
      case "schedule_outfit": { if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) throw new Error("date must be YYYY-MM-DD"); const id = await api.outfits.save({ name: a.name, items: owned(a.item_ids), source: "stylist" }); await api.calendar.schedule(id, a.date); return { output: { scheduled: a.date }, card: { type: "saved", name: a.name, date: a.date } }; }
      default: throw new Error("Unknown tool");
    }
  };
}
