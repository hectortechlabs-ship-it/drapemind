import { describe, expect, it } from "vitest";
import { addDays, careFor, messages, money, monthGrid, translator } from ".";
describe("utilities", () => {
  it("formats rupees the Indian way", () => expect(money(125000)).toBe("₹1,25,000"));
  it("builds a Monday-first grid that covers the month", () => { const g = monthGrid("2026-02"); expect(g[0]).toBe("2026-01-26"); expect(g).toContain("2026-02-28"); expect(g.length % 7).toBe(0); expect(addDays("2026-02-28", 1)).toBe("2026-03-01"); });
  it("translates and falls back", () => { expect(translator("gu")("wardrobe")).toBe("કબાટ"); expect(Object.keys(messages.hi).sort()).toEqual(Object.keys(messages.en).sort()); expect(Object.keys(messages.gu).sort()).toEqual(Object.keys(messages.en).sort()); });
  it("only gives care guidance it can support", () => { expect(careFor("Merino wool")).toMatch(/flat/); expect(careFor("unobtainium")).toBeNull(); });
});
