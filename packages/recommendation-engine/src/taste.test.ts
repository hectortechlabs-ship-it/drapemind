import { expect, test } from "vitest";
import { CATEGORY_KEYS } from "@drapemind/shared-types";
import { learnTaste, typical, type TastePiece } from "./taste";
const NAVY = "#1D2A44", RED = "#C4262E", GREEN = "#2F8A4C", WHITE = "#FFFFFF";
const piece = (id: string, hex: string, tags: string[], wearCount = 0): TastePiece => ({ id, colours: [{ hex }], tags, wearCount });

test("too few clothes say nothing about taste", () => expect(learnTaste([piece("a", NAVY, ["formal"], 9)], [])).toEqual({ aesthetics: {}, colours: [] }));
test("what is worn counts for more than what only hangs there", () => {
  const t = learnTaste([piece("a", RED, ["party"]), piece("b", RED, ["party"]), piece("c", RED, ["party"]), piece("d", GREEN, ["minimalist"], 8), piece("e", GREEN, ["minimalist"], 6)], []);
  expect(t.aesthetics.minimalist).toBe(1); expect(t.aesthetics.party).toBeLessThan(0.5); expect(t.colours).toHaveLength(2);
  expect(t.colours[0]).not.toBe(t.colours[1]);
});
test("white, and a colour owned once, are not called favourites", () => {
  expect(learnTaste([piece("a", WHITE, []), piece("b", WHITE, []), piece("c", WHITE, []), piece("d", RED, [], 5), piece("e", WHITE, [])], []).colours).toEqual([]);
});
test("a disliked look counts against its style", () => {
  const p = ["a", "b", "c", "d", "e"].map((i, n) => piece(i, WHITE, [n < 2 ? "vintage" : "casual"]));
  expect(learnTaste(p, [{ itemIds: ["a", "b"], rating: -1 }]).aesthetics.vintage).toBeUndefined();
});
test("every kind of clothing has usual values in range", () => { for (const c of CATEGORY_KEYS) { const t = typical(c); expect(t.formality).toBeGreaterThan(0); expect(t.formality).toBeLessThan(6); expect(t.tags.length).toBeGreaterThan(0); } });
