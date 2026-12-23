import type { Garment } from "@drapemind/shared-types";
import type { Detected, ItemInput } from "@drapemind/validation";

export interface ToolCall { id: string; name: string; args: Record<string, unknown>; signature?: string }
export interface Turn { role: "user" | "assistant" | "tool"; text?: string; images?: { mime: string; data: string }[]; toolCalls?: ToolCall[]; results?: { id: string; name: string; output: unknown }[] }
export interface ToolOutcome { output: unknown; card?: Card }
export type Card =
  | { type: "outfits"; outfits: { ids: string[]; score: number; reasons: string[]; occasion: string }[] } | { type: "items"; ids: string[] }
  | { type: "purchase"; name: string; hex: string; category: string; score: number; decision: string; reason: string; unlocks: number }
  | { type: "suggestions"; nothingNeeded: boolean; items: { name: string; hex: string; category: string; unlocks: number }[] }
  | { type: "packing"; destination: string; ids: string[]; combinations: number } | { type: "saved"; name: string; date?: string };

/** Drives the tool loop. The model proposes; `execute` runs each call here, as the signed-in person. */
export async function runStylist(o: { turns: Turn[]; call: (turns: Turn[]) => Promise<{ text: string; toolCalls: ToolCall[] }>; execute: (c: ToolCall) => Promise<ToolOutcome>; onStep?: (name: string) => void; maxRounds?: number }) {
  const turns = [...o.turns], cards: Card[] = [];
  for (let i = 0; i < (o.maxRounds ?? 5); i++) {
    const r = await o.call(turns);
    if (!r.toolCalls.length) return { text: r.text, cards, turns: [...turns, { role: "assistant" as const, text: r.text }] };
    turns.push({ role: "assistant", text: r.text || undefined, toolCalls: r.toolCalls });
    const results = [];
    for (const c of r.toolCalls) {
      o.onStep?.(c.name);
      let out: ToolOutcome;
      try { out = await o.execute(c); } catch (e) { out = { output: { error: e instanceof Error ? e.message : "failed" } }; }
      if (out.card) cards.push(out.card);
      results.push({ id: c.id, name: c.name, output: out.output });
    }
    turns.push({ role: "tool", results });
  }
  return { text: "That took more steps than I can do at once. Could you ask for one part of it?", cards, turns };
}
/** A detection becomes a draft for the person to review. Material stays a guess in the notes until they confirm it. */
export const draftFrom = (d: Detected): Partial<ItemInput> & { guess: string | null } => ({
  name: d.name, category: d.category, colours: d.colours.slice(0, 4).map(({ hex, name }) => ({ hex, name })), pattern: d.pattern, fit: d.fit, formality: d.formality, warmth: d.warmth,
  seasons: d.seasons, occasions: d.occasions, tags: d.style_tags.slice(0, 5).map((t) => t.toLowerCase()), guess: d.material_guess || null,
});
export const asCandidate = (x: Pick<ItemInput, "name" | "category" | "colours" | "pattern" | "formality" | "warmth"> & Partial<ItemInput> & { price?: number | null }, id = "candidate"): Garment => ({
  id, name: x.name, category: x.category, colours: x.colours, pattern: x.pattern, material: x.material ?? null, fit: x.fit ?? null, formality: x.formality, warmth: x.warmth, seasons: x.seasons ?? [], occasions: x.occasions ?? [], tags: x.tags ?? [],
  status: "available", favourite: false, wearCount: 0, lastWornOn: null, price: x.price ?? null, currency: x.currency ?? "INR",
});
/** Prompts for zero-shot labelling with a CLIP model, used on-device when no vision API is configured. */
export const CLIP_LABELS: Partial<Record<Garment["category"], string>> = {
  tshirt: "a t-shirt", shirt: "a button-up collared shirt", polo: "a polo shirt", top: "a women's top", blouse: "a saree blouse", jeans: "a pair of jeans", trousers: "a pair of formal trousers or chinos", cargo: "cargo pants with side pockets", shorts: "a pair of shorts", skirt: "a skirt", dress: "a dress", jacket: "a jacket", hoodie: "a hoodie", sweater: "a knitted sweater", blazer: "a blazer", suit: "a men's suit",
  kurta: "an Indian men's kurta", kurti: "an Indian women's kurti", saree: "an Indian saree", lehenga: "an Indian lehenga", sherwani: "an Indian sherwani", dupatta: "a dupatta scarf", sportswear: "gym sportswear", footwear: "a pair of shoes", watch: "a wristwatch", belt: "a leather belt", bag: "a handbag or backpack", jewellery: "a piece of jewellery", sunglasses: "sunglasses", hat: "a hat or cap",
};
export const CLIP_PATTERNS = { solid: "plain solid colour fabric", striped: "striped fabric", checked: "checked plaid fabric", floral: "floral print fabric", printed: "abstract printed fabric", graphic: "a graphic print or logo", embroidered: "embroidered fabric", polka: "polka dot fabric" } as const;
