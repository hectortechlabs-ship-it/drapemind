import { admin, hmacHex, json, safeEqual } from "../_shared/core.ts";

// Webhooks are the only writer of paid state. Both paths verify the signature over the raw body first.
Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const raw = await req.text();
  try {
    if (req.headers.has("x-razorpay-signature")) return await razorpay(req, raw);
    if (req.headers.has("stripe-signature")) return await stripe(req, raw);
    return json({ error: "unsigned" }, 400);
  } catch (e) { console.error(e); return json({ error: "retry" }, 500); }
});

async function razorpay(req: Request, raw: string) {
  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  if (!secret || !safeEqual(await hmacHex(secret, raw), req.headers.get("x-razorpay-signature")!)) return json({ error: "signature" }, 401);
  const e = JSON.parse(raw), s = e.payload?.subscription?.entity, p = e.payload?.payment?.entity;
  const owner = s?.notes?.owner_id;
  if (s && owner) await apply("razorpay", owner, s.id, { razorpay_plan_id: s.plan_id }, s.status, s.current_end);
  if (p) await record("razorpay", req.headers.get("x-razorpay-event-id") ?? `${e.event}:${p.id}`, owner, p.id, e.event, p.amount / 100, p.currency, p.status);
  return json({ ok: true });
}
async function stripe(req: Request, raw: string) {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const header = req.headers.get("stripe-signature")!.split(",").map((x) => x.split("="));
  const t = header.find(([k]) => k === "t")?.[1] ?? "";
  const expected = secret ? await hmacHex(secret, `${t}.${raw}`) : "";
  if (!secret || Math.abs(Date.now() / 1000 - Number(t)) > 300 || !header.some(([k, v]) => k === "v1" && safeEqual(v, expected))) return json({ error: "signature" }, 401);
  const e = JSON.parse(raw), o = e.data.object;
  if (e.type.startsWith("customer.subscription.") && o.metadata?.owner_id) {
    const item = o.items?.data?.[0];
    await apply("stripe", o.metadata.owner_id, o.id, { stripe_price_id: item?.price?.id }, e.type.endsWith("deleted") ? "cancelled" : o.status, o.current_period_end ?? item?.current_period_end, o.cancel_at_period_end);
  } else if (e.type === "invoice.paid" || e.type === "invoice.payment_failed") {
    const owner = o.parent?.subscription_details?.metadata?.owner_id ?? o.subscription_details?.metadata?.owner_id;
    await record("stripe", e.id, owner, o.id, e.type, (e.type === "invoice.paid" ? o.amount_paid : o.amount_due) / 100, String(o.currency).toUpperCase(), e.type === "invoice.paid" ? "captured" : "failed");
  }
  return json({ ok: true });
}
async function apply(provider: string, owner: string, id: string, planMatch: Record<string, string>, status: string, end?: number, cancelling = false) {
  const [column, value] = Object.entries(planMatch)[0];
  const { data: plan } = await admin.from("plans").select("id").eq(column, value).maybeSingle();
  const { data: current } = await admin.from("subscriptions").select().eq("owner_id", owner).maybeSingle();
  if (!plan || !current) { console.error("unmatched subscription event", provider, id); return; }
  const live = ["active", "authenticated", "trialing"].includes(status);
  // A late event about an older subscription must not overwrite the one in force.
  if (current.provider_subscription_id && current.provider_subscription_id !== id && !live) return;
  const { error } = await admin.from("subscriptions").update({
    plan_id: plan.id, provider, provider_subscription_id: id, status, cancel_at_period_end: cancelling || (current.provider_subscription_id === id && current.cancel_at_period_end),
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
  }).eq("owner_id", owner);
  if (error) throw new Error(error.message);
}
async function record(provider: string, event: string, owner: string | undefined, payment: string, kind: string, amount: number, currency: string, status: string) {
  const { error } = await admin.from("payment_transactions").upsert({ provider, provider_event_id: event, owner_id: owner ?? null, provider_payment_id: payment, kind, amount, currency, status },
    { onConflict: "provider,provider_event_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}
