import type { Currency, Locale } from "@drapemind/shared-types";
export * from "./i18n";
const INTL: Record<Locale, string> = { en: "en-IN", hi: "hi-IN", gu: "gu-IN" };
export const money = (n: number, currency: Currency = "INR", locale: Locale = "en") => new Intl.NumberFormat(INTL[locale], { style: "currency", currency, maximumFractionDigits: n < 100 && n % 1 ? 1 : 0 }).format(n);
/** The calendar day where the person is, not in UTC. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (day: string, n: number) => { const d = new Date(day + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const showDay = (day: string, locale: Locale = "en", o: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => new Intl.DateTimeFormat(INTL[locale], { ...o, timeZone: "UTC" }).format(new Date(day.slice(0, 10) + "T00:00:00Z"));
export function monthGrid(month: string) {
  const first = month + "-01", start = addDays(first, -((new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  return cells[35].startsWith(month) ? cells : cells.slice(0, 35);
}
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const WEATHER: [number[], string, string][] = [[[0], "Clear", "sun"], [[1, 2], "Partly cloudy", "cloud-sun"], [[3], "Overcast", "cloud"], [[45, 48], "Fog", "fog"], [[51, 53, 55, 56, 57], "Drizzle", "drizzle"], [[61, 63, 65, 66, 67, 80, 81, 82], "Rain", "rain"], [[71, 73, 75, 77, 85, 86], "Snow", "snow"], [[95, 96, 99], "Thunderstorm", "storm"]];
export const weatherLabel = (code: number) => WEATHER.find(([c]) => c.includes(code))?.[1] ?? "Mixed";
export const CARE: [RegExp, string][] = [[/silk|satin/i, "Hand wash cold or dry clean. Dry flat in shade."], [/wool|merino|cashmere|hopsack/i, "Wash rarely, cold and gentle. Dry flat, never hang wet."], [/linen/i, "Machine wash cool. Iron while slightly damp."], [/denim/i, "Wash inside out, cold, after several wears."], [/leather|suede/i, "Never machine wash. Wipe clean and condition."], [/poly|nylon|mesh/i, "Wash cool, skip fabric softener, low heat only."], [/viscose|rayon|modal/i, "Wash cold and gentle. It weakens when wet, so do not wring."], [/cotton|fleece|twill/i, "Machine wash cool with similar colours. Tumble low."]];
export const careFor = (material?: string | null) => (material ? CARE.find(([r]) => r.test(material))?.[1] ?? null : null);
