import type { Database, Db } from "@drapemind/database";
import { createBrowserClient } from "@supabase/ssr";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const configured = !!(url && key);
let client: Db | null = null;
/** The public key only. Every permission is decided in the database from the signed-in person's staff role. */
export const db = (): Db => (client ??= createBrowserClient<Database>(url || "http://localhost", key || "missing") as unknown as Db);
export type Role = "owner" | "support" | "finance" | "operations";
export const SECTIONS = [
  { id: "overview", label: "Overview", roles: ["support", "finance", "operations"] }, { id: "people", label: "People", roles: ["support", "finance"] },
  { id: "support", label: "Support", roles: ["support"] }, { id: "payments", label: "Payments", roles: ["finance"] }, { id: "plans", label: "Plans and limits", roles: ["finance"] },
  { id: "jobs", label: "Failed jobs", roles: ["operations", "support"] }, { id: "switches", label: "Switches", roles: ["operations"] }, { id: "announce", label: "Announce", roles: ["operations"] }, { id: "log", label: "Audit log", roles: ["operations"] },
] as const;
export type Section = (typeof SECTIONS)[number]["id"];
export const allowed = (role: Role) => SECTIONS.filter((s) => role === "owner" || (s.roles as readonly string[]).includes(role));
export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error) throw new Error(/FORBIDDEN/.test(r.error.message) ? "Your staff role does not allow that." : r.error.message);
  return r.data as NonNullable<T>;
}
export const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never");
export const cash = (n: number | null, currency: string | null) => (n == null ? "" : new Intl.NumberFormat(currency?.toUpperCase() === "INR" ? "en-IN" : "en", { style: "currency", currency: currency?.toUpperCase() || "INR" }).format(n));
export const size = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`);
