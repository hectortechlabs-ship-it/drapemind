import { createClient } from "npm:@supabase/supabase-js@2";

const key = (dict: string, legacy: string) => {
  const raw = Deno.env.get(dict);
  if (raw) { try { const k = JSON.parse(raw).default; if (k) return k as string; } catch { /* fall back to the legacy key */ } }
  return Deno.env.get(legacy)!;
};
export const admin = createClient(Deno.env.get("SUPABASE_URL")!, key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

/** Wraps a handler with CORS, method checks and a uniform error body. */
export const serve = (handler: (req: Request) => Promise<unknown>) =>
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return json({ error: { code: "METHOD", message: "Use POST" } }, 405);
    try {
      return json(await handler(req));
    } catch (e) {
      if (e instanceof HttpError) return json({ error: { code: e.code, message: e.message } }, e.status);
      console.error(e);
      return json({ error: { code: "INTERNAL", message: "Something went wrong on our side. Please try again." } }, 500);
    }
  });

/** Verifies the caller's session with Supabase Auth. Functions run with verify_jwt off, so this is the gate. */
export async function requireUser(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "UNAUTHENTICATED", "Please sign in.");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "UNAUTHENTICATED", "Your session has expired. Please sign in again.");
  return data.user;
}
export async function body<T>(req: Request, maxBytes = 200_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "TOO_LARGE", "That upload is too large.");
  try { return JSON.parse(text) as T; } catch { throw new HttpError(400, "BAD_JSON", "Invalid request."); }
}
export function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}
export async function consume(uid: string, metric: string) {
  const u = must(await admin.rpc("srv_consume", { uid, metric })) as { allowed: boolean; used: number; limit: number };
  if (!u.allowed) throw new HttpError(402, "LIMIT_REACHED", u.limit === 0 ? "This is not part of your current plan." : `You have used all ${u.limit} for this period.`);
}
export const refund = (uid: string, metric: string) => admin.rpc("srv_refund", { uid, metric });
export async function requireFlag(name: string) {
  const { data } = await admin.from("feature_flags").select("enabled").eq("key", name).maybeSingle();
  if (data && !data.enabled) throw new HttpError(503, "DISABLED", "This feature is switched off at the moment.");
}
export async function requireConsent(uid: string, purpose: string) {
  const { data } = await admin.from("consent_records").select("granted").eq("owner_id", uid).eq("purpose", purpose)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data?.granted) throw new HttpError(403, "CONSENT_REQUIRED", "Please confirm consent for this photo first.");
}
export async function hmacHex(secret: string, message: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(message)));
}
export const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
