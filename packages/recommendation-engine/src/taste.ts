import type { Aesthetic, Category } from "@drapemind/shared-types";
import { colourName, isNeutral, PALETTE } from "./colour";
import { styleDna, type StyleSignal } from "./planning";

/** What a piece of this kind usually is, so nobody has to answer questions the type already answers. */
const TYPICAL: Record<Category, [formality: number, warmth: number, tags: Aesthetic[]]> = {
  tshirt: [1, 1, ["casual"]], shirt: [3, 2, ["smart casual"]], polo: [2, 2, ["smart casual"]], top: [2, 1, ["smart casual"]], blouse: [3, 1, ["smart casual"]],
  jeans: [2, 2, ["casual", "smart casual"]], trousers: [3, 2, ["smart casual", "business casual"]], cargo: [1, 2, ["casual", "streetwear"]], shorts: [1, 1, ["casual"]], skirt: [2, 1, ["smart casual"]], dress: [3, 1, ["smart casual", "party"]],
  jacket: [2, 3, ["casual", "smart casual"]], hoodie: [1, 3, ["casual", "streetwear"]], sweater: [2, 3, ["casual"]], blazer: [4, 3, ["formal", "business casual"]], suit: [5, 3, ["formal"]],
  kurta: [3, 1, ["traditional Indian"]], kurti: [2, 1, ["traditional Indian"]], saree: [4, 2, ["traditional Indian"]], lehenga: [5, 2, ["traditional Indian", "party"]], sherwani: [5, 3, ["traditional Indian", "formal"]], dupatta: [3, 1, ["traditional Indian"]], ethnic: [4, 2, ["traditional Indian"]],
  sportswear: [1, 1, ["sporty"]], footwear: [2, 2, ["casual", "smart casual"]], watch: [3, 1, ["smart casual"]], belt: [3, 1, ["smart casual"]], bag: [2, 1, ["casual"]], jewellery: [3, 1, ["party"]], sunglasses: [2, 1, ["casual"]], hat: [1, 2, ["casual"]], accessory: [2, 1, ["casual"]],
};
export const typical = (c: Category) => { const [formality, warmth, tags] = TYPICAL[c]; return { formality, warmth, tags: [...tags] }; };

export interface TastePiece { id: string; tags: string[]; colours: { hex: string }[]; wearCount: number }
const ENOUGH = 5;
/** Taste read from the clothes someone keeps, wears and rates. Owning a piece says a little, wearing it says more. */
export function learnTaste(pieces: TastePiece[], ratings: { itemIds: string[]; rating: 1 | -1 }[]) {
  if (pieces.length < ENOUGH) return { aesthetics: {} as Partial<Record<Aesthetic, number>>, colours: [] as string[] };
  const by = new Map(pieces.map((p) => [p.id, p])), signal = (p: TastePiece, weight: number): StyleSignal => ({ tags: p.tags, colours: p.colours.slice(0, 1).map((c) => c.hex), weight });
  const dna = styleDna([...pieces.map((p) => signal(p, 0.25 + Math.min(p.wearCount, 20) * 0.35)), ...ratings.flatMap((r) => r.itemIds.flatMap((i) => { const p = by.get(i); return p ? [signal(p, r.rating * 0.8)] : []; }))]);
  // Black, white and grey sit in every wardrobe and say nothing about favourites. A colour seen once is chance.
  const seen = (name: string) => pieces.filter((p) => p.colours[0] && colourName(p.colours[0].hex) === name).length;
  const colours = Object.keys(dna.colours).flatMap((n) => { const p = PALETTE.find((x) => x.name === n); return p && !isNeutral(p.hex) && seen(n) > 1 ? [p.hex] : []; }).slice(0, 3);
  return { aesthetics: Object.fromEntries(Object.entries(dna.aesthetics).filter(([, v]) => v > 0)) as Partial<Record<Aesthetic, number>>, colours };
}
