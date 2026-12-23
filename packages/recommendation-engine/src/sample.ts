import type { Aesthetic, Category, Fit, Garment, Occasion, Pattern, Season } from "@drapemind/shared-types";
import { colourName } from "./colour";

type Row = [name: string, category: Category, hexes: string[], pattern: Pattern, material: string, fit: Fit | null, formality: number, warmth: number, tags: (Aesthetic | "ethnic")[], occasions: Occasion[], seasons: Season[], price: number, wears: number];
const ALL: Season[] = ["summer", "monsoon", "autumn", "winter", "spring"], WARM: Season[] = ["summer", "monsoon", "spring"], COOL: Season[] = ["autumn", "winter"];
/** An invented wardrobe, always labelled as a sample wherever it is shown. */
const ROWS: Row[] = [
  ["White linen shirt", "shirt", ["#F7F5EF"], "solid", "Linen", "relaxed", 3, 1, ["smart casual", "minimalist"], ["casual", "office", "date", "travel"], WARM, 1899, 14],
  ["Sky Oxford shirt", "shirt", ["#A9C4DE"], "solid", "Cotton", "regular", 3, 2, ["smart casual", "business casual"], ["office", "college", "presentation"], ALL, 1499, 11],
  ["Navy striped shirt", "shirt", ["#2A3654", "#F2F0EA"], "striped", "Cotton", "slim", 3, 2, ["business casual", "old money"], ["office", "business"], ALL, 1699, 6],
  ["Black tee", "tshirt", ["#1B1B1C"], "solid", "Cotton", "regular", 1, 1, ["casual", "minimalist", "streetwear"], ["casual", "college", "party"], ALL, 599, 22],
  ["Oat tee", "tshirt", ["#E2D6C2"], "solid", "Cotton", "oversized", 1, 1, ["casual", "oversized", "Korean"], ["casual", "college", "shopping"], WARM, 799, 9],
  ["Rust polo", "polo", ["#A6502F"], "solid", "Cotton piqué", "regular", 2, 2, ["smart casual", "vintage"], ["casual", "family", "date"], ALL, 1299, 5],
  ["Sage camp shirt", "shirt", ["#9DAE95"], "printed", "Viscose", "relaxed", 2, 1, ["casual", "bohemian"], ["travel", "beach", "casual"], WARM, 1199, 2],
  ["Ivory kurta", "kurta", ["#F2E9D6"], "embroidered", "Cotton silk", "regular", 4, 1, ["traditional Indian", "Indo-Western"], ["festival", "family", "religious", "wedding"], ALL, 2499, 4],
  ["Indigo jeans", "jeans", ["#2C3E5C"], "solid", "Denim", "slim", 2, 2, ["casual", "smart casual"], ["casual", "college", "travel", "date"], ALL, 2299, 31],
  ["Stone chinos", "trousers", ["#CDBB9C"], "solid", "Cotton twill", "regular", 3, 2, ["smart casual", "business casual"], ["office", "date", "family"], ALL, 1799, 17],
  ["Charcoal trousers", "trousers", ["#3A3C41"], "solid", "Wool blend", "tailored", 4, 2, ["formal", "business casual"], ["office", "interview", "business", "presentation"], ALL, 2599, 9],
  ["Olive cargos", "cargo", ["#646744"], "solid", "Cotton", "relaxed", 1, 2, ["streetwear", "casual"], ["college", "travel", "casual"], ALL, 1599, 7],
  ["Linen shorts", "shorts", ["#B9A88A"], "solid", "Linen", "regular", 1, 1, ["casual"], ["beach", "travel", "casual"], WARM, 999, 3],
  ["White churidar", "trousers", ["#F4EFE3"], "solid", "Cotton", "slim", 4, 1, ["traditional Indian", "ethnic"], ["festival", "religious", "wedding"], ALL, 799, 4],
  ["Navy blazer", "blazer", ["#1F2B45"], "solid", "Hopsack", "tailored", 4, 3, ["formal", "old money", "business casual"], ["business", "interview", "party", "wedding"], ALL, 5999, 5],
  ["Olive overshirt", "jacket", ["#6A6B45"], "solid", "Cotton twill", "relaxed", 2, 3, ["casual", "smart casual", "streetwear"], ["casual", "travel", "college"], COOL, 2499, 8],
  ["Grey crew-neck", "sweater", ["#9A9B9D"], "textured", "Merino", "regular", 2, 3, ["minimalist", "smart casual"], ["casual", "office", "travel"], COOL, 2199, 6],
  ["Black hoodie", "hoodie", ["#222224"], "solid", "Fleece", "oversized", 1, 4, ["streetwear", "oversized"], ["casual", "college", "travel"], COOL, 1799, 12],
  ["White sneakers", "footwear", ["#F5F4F0"], "solid", "Leather", null, 2, 2, ["casual", "smart casual", "minimalist"], ["casual", "college", "travel", "date"], ALL, 3499, 38],
  ["Brown loafers", "footwear", ["#6A4128"], "solid", "Leather", null, 3, 2, ["smart casual", "old money", "business casual"], ["office", "date", "party"], ALL, 3999, 13],
  ["Black derbies", "footwear", ["#18181A"], "solid", "Leather", null, 4, 2, ["formal", "business casual"], ["business", "interview", "wedding", "office"], ALL, 4499, 7],
  ["Tan juttis", "footwear", ["#B07B4C"], "embroidered", "Leather", null, 4, 1, ["traditional Indian", "ethnic"], ["festival", "wedding", "religious"], ALL, 1499, 4],
  ["Running shoes", "footwear", ["#8A9099", "#D8B6AF"], "colourblock", "Mesh", null, 1, 2, ["sporty"], ["gym", "travel"], ALL, 4999, 26],
  ["Training set", "sportswear", ["#33363C"], "solid", "Polyester", "slim", 1, 1, ["sporty"], ["gym"], ALL, 1899, 24],
  ["Brown belt", "belt", ["#6E452B"], "solid", "Leather", null, 3, 1, ["smart casual", "business casual"], [], ALL, 999, 20],
  ["Steel watch", "watch", ["#B9BDC2"], "solid", "Steel", null, 3, 1, ["smart casual", "formal", "minimalist"], [], ALL, 6999, 40],
  ["Canvas tote", "bag", ["#D8CBB4"], "solid", "Canvas", null, 1, 1, ["casual", "minimalist"], [], ALL, 699, 15],
];
export function sampleWardrobe(today = new Date().toISOString().slice(0, 10)): Garment[] {
  const ago = (d: number) => new Date(Date.parse(today) - d * 864e5).toISOString().slice(0, 10);
  return ROWS.map(([name, category, hexes, pattern, material, fit, formality, warmth, tags, occasions, seasons, price, wearCount], i) => ({
    id: `sample-${String(i + 1).padStart(2, "0")}`, name, category, colours: hexes.map((hex) => ({ hex, name: colourName(hex) })), pattern, material, fit, formality, warmth, tags, occasions, seasons,
    price, currency: "INR" as const, wearCount, lastWornOn: wearCount ? ago(4 + ((i * 7) % 40)) : null, status: name === "Olive cargos" ? "needs_washing" as const : "available" as const,
    favourite: ["White linen shirt", "Navy blazer", "White sneakers"].includes(name), createdAt: `${ago(200 + i * 3)}T00:00:00Z`, purchaseDate: ago(200 + ((i * 23) % 260)),
  }));
}
