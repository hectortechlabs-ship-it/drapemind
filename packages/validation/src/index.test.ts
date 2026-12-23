import { describe, expect, it } from "vitest";
import { blankItem, candidateInput, detection, itemInput, tripInput } from ".";
describe("validation", () => {
  it("turns blank form values into nulls", () => { const r = itemInput.parse({ ...blankItem({ name: " Shirt " }), brand: "", purchase_price: "", purchase_date: "" }); expect(r).toMatchObject({ name: "Shirt", brand: null, purchase_price: null, purchase_date: null }); });
  it("refuses script links and negative prices", () => { const base = { ...blankItem({ name: "x" }), price: "10", source_url: "" }; expect(candidateInput.safeParse(base).success).toBe(true); expect(candidateInput.safeParse({ ...base, source_url: "javascript:alert(1)" }).success).toBe(false); expect(candidateInput.safeParse({ ...base, price: -1 }).success).toBe(false); });
  it("keeps good AI detections and drops malformed ones", () => { const r = detection.parse({ items: [{ name: "Tee", category: "tshirt", colours: [{ hex: "#fff", name: "bad" }, { hex: "#111111", name: "Black" }], formality: 99, confidence: "?" }, { category: "spaceship" }] }); expect(r.items).toHaveLength(1); expect(r.items[0]).toMatchObject({ formality: 5, confidence: 0.4, pattern: "solid" }); expect(r.items[0].colours).toHaveLength(1); });
  it("limits trips", () => { const t = { destination: "Goa", starts_on: "2027-01-02", ends_on: "2027-01-01", purpose: "travel", activities: [], laundry_available: false, max_items: null }; expect(tripInput.safeParse(t).success).toBe(false); expect(tripInput.safeParse({ ...t, ends_on: "2027-01-05" }).success).toBe(true); });
});
