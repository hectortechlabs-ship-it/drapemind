// Turns what a person typed into one place. No imports, so it can be tested without a server.
export interface Place { name: string; latitude: number; longitude: number; country_code?: string; country?: string; admin1?: string; population?: number }

// The place search only knows towns. For regions people name as destinations, use the town they usually mean.
const REGIONS: Record<string, string> = {
  goa: "Panjim", panaji: "Panjim", kashmir: "Srinagar", ladakh: "Leh", kerala: "Kochi", rajasthan: "Jaipur", sikkim: "Gangtok", meghalaya: "Shillong", himachal: "Shimla",
  "himachal pradesh": "Shimla", uttarakhand: "Dehradun", kutch: "Bhuj", gujarat: "Ahmedabad", punjab: "Amritsar", assam: "Guwahati", coorg: "Madikeri",
};
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** "Panaji, India" searches for Panaji and keeps India as a hint. */
export function parsePlace(text: string, home?: string | null) {
  const [first, ...rest] = text.split(",").map(plain).filter(Boolean), hints = rest;
  const indian = hints.length ? hints.some((h) => h === "india" || h === "in") : !home || home.toUpperCase() === "IN";
  return { name: (indian && REGIONS[first]) || first || "", hints };
}
/** An exact name beats a similar one, then a match with the hint, then size, with towns in the person's own country counting for more. */
export function choosePlace(list: Place[], name: string, hints: string[], home?: string | null): Place | null {
  const exact = list.filter((p) => plain(p.name) === plain(name)), pool = exact.length ? exact : list;
  const score = (p: Place) => (hints.some((h) => [p.country, p.country_code, p.admin1].some((x) => x && plain(x) === h)) ? 1e12 : 0)
    + ((p.population ?? 0) + 1) * (home && p.country_code === home.toUpperCase() ? 20 : 1);
  return pool.length ? pool.reduce((a, b) => (score(b) > score(a) ? b : a)) : null;
}
