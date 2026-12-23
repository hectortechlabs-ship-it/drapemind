import { admin, body, HttpError, must, requireFlag, requireUser, serve } from "../_shared/core.ts";

const env = (k: string) => Deno.env.get(k);
const razorpay = async (path: string, payload: unknown) => {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: "POST", body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${env("RAZORPAY_KEY_ID")}:${env("RAZORPAY_KEY_SECRET")}`) },
  });
  const d = await res.json();
  if (!res.ok) throw new Error(`Razorpay ${res.status}: ${JSON.stringify(d.error ?? d).slice(0, 300)}`);
  return d;
};
const stripe = async (path: string, form: Record<string, string>) => {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: "POST", body: new URLSearchParams(form), headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` },
  });
  const d = await res.json();
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${d.error?.message}`);
  return d;
};
const ready = { razorpay: () => !!(env("RAZORPAY_KEY_ID") && env("RAZORPAY_KEY_SECRET") && env("RAZORPAY_WEBHOOK_SECRET")), stripe: () => !!(env("STRIPE_SECRET_KEY") && env("STRIPE_WEBHOOK_SECRET") && env("SITE_URL")) };

serve(async (req) => {
  const user = await requireUser(req);
  const input = await body<{ action: string; plan?: string; provider?: "razorpay" | "stripe" }>(req);
  if (input.action === "status") return { razorpay: ready.razorpay(), stripe: ready.stripe() };
  const sub = must(await admin.from("subscriptions").select().eq("owner_id", user.id).single())!;

  if (input.action === "cancel") {
    if (!sub.provider_subscription_id) throw new HttpError(400, "NO_SUBSCRIPTION", "There is no paid plan to cancel.");
    if (sub.provider === "razorpay") await razorpay(`/subscriptions/${sub.provider_subscription_id}/cancel`, { cancel_at_cycle_end: true });
    else if (sub.provider === "stripe") await stripe(`/subscriptions/${sub.provider_subscription_id}`, { cancel_at_period_end: "true" });
    else throw new HttpError(400, "STORE_MANAGED", "Manage this plan in your phone's app store settings.");
    await admin.from("subscriptions").update({ cancel_at_period_end: true }).eq("owner_id", user.id);
    return { ok: true };
  }
  if (input.action !== "checkout") throw new HttpError(400, "BAD_ACTION", "Unknown action.");
  await requireFlag("payments");
  const provider = input.provider === "stripe" ? "stripe" : "razorpay";
  if (!ready[provider]()) throw new HttpError(503, "NOT_CONFIGURED", "Payments have not been set up yet. You have not been charged.");
  if (sub.provider_subscription_id && sub.status === "active" && !sub.cancel_at_period_end) throw new HttpError(409, "ALREADY_SUBSCRIBED", "Cancel your current plan before starting another.");
  const { data: plan } = await admin.from("plans").select().eq("id", input.plan ?? "").eq("active", true).maybeSingle();
  const price = provider === "stripe" ? plan?.stripe_price_id : plan?.razorpay_plan_id;
  if (!plan || !price) throw new HttpError(503, "NOT_CONFIGURED", "This plan is not available for purchase yet. You have not been charged.");

  if (provider === "razorpay") {
    const s = await razorpay("/subscriptions", { plan_id: price, total_count: 60, customer_notify: true, notes: { owner_id: user.id } });
    return { provider, key_id: env("RAZORPAY_KEY_ID"), subscription_id: s.id, name: plan.name };
  }
  const s = await stripe("/checkout/sessions", {
    mode: "subscription", "line_items[0][price]": price, "line_items[0][quantity]": "1", client_reference_id: user.id,
    "subscription_data[metadata][owner_id]": user.id, ...(user.email ? { customer_email: user.email } : {}),
    success_url: `${env("SITE_URL")}/app/subscription?checkout=done`, cancel_url: `${env("SITE_URL")}/app/subscription`,
  });
  return { provider, url: s.url };
});
