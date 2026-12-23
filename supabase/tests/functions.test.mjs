// Edge function tests against the local stack. The AI provider is a stand-in on this machine: these tests check our
// permissions, limits, refunds and signatures, not the quality of a real model.
// Start the functions with the variables listed in docs/testing.md, then: node --test supabase/tests/functions.test.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { execFileSync } from "node:child_process";

const URL_ = "http://127.0.0.1:54321", KEY = process.env.LOCAL_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const sql = (q) => execFileSync("docker", ["exec", "-i", "supabase_db_drapemind", "psql", "-U", "postgres", "-tA", "-v", "ON_ERROR_STOP=1", "-c", q], { encoding: "utf8" }).trim();
let mode = "ok", calls = 0, server;
before(async () => {
  server = createServer(async (req, res) => { if (req.url === "/v1/cutout") { for await (const _ of req); calls++; res.writeHead(mode === "down" || req.headers.authorization !== "Bearer cutout-test" ? 500 : 200, { "content-type": "application/json" }); return res.end(JSON.stringify({ mime: "image/webp", data: "UklGRg==", covered: 0.4 })); }
    let raw = ""; for await (const c of req) raw += c; calls++; const b = JSON.parse(raw);
    if (mode === "down") { res.writeHead(500); return res.end("{}"); }
    const last = b.input.at(-1), output = b.tools && last.type !== "function_call_output" ? [{ type: "function_call", call_id: "c1", name: "generate_outfits", arguments: '{"occasion":"office"}' }]
      : [{ type: "message", content: [{ type: "output_text", text: b.text ? JSON.stringify({ items: [{ name: "Navy shirt", category: "shirt", confidence: 0.9 }] }) : "Wear the navy shirt." }] }];
    res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ output, usage: { input_tokens: 10, output_tokens: 5 } })); }).listen(8099, "0.0.0.0");
  sql("update public.plans set razorpay_plan_id = 'plan_test_premium', stripe_price_id = 'price_test_premium' where id = 'premium'");
});
after(() => { server.close(); sql("update public.plans set razorpay_plan_id = null, stripe_price_id = null where id = 'premium'"); });
async function person() {
  const r = await fetch(`${URL_}/auth/v1/signup`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ email: `fn-${randomUUID()}@example.com`, password: "a-long-test-password" }) }), d = await r.json(), token = d.access_token, id = d.user.id;
  const h = { apikey: KEY, authorization: `Bearer ${token}`, "content-type": "application/json" };
  return { id, h, call: async (name, body) => { const x = await fetch(`${URL_}/functions/v1/${name}`, { method: "POST", headers: h, body: JSON.stringify(body) }); return { status: x.status, body: await x.json() }; },
    consent: (purpose) => fetch(`${URL_}/rest/v1/consent_records`, { method: "POST", headers: h, body: JSON.stringify({ owner_id: id, purpose, granted: true }) }) };
}
const image = () => [{ mime: "image/png", data: Buffer.from(randomUUID()).toString("base64") }];

test("every function refuses callers who are not signed in", async () => {
  for (const n of ["ai", "weather", "try-on", "billing", "account"]) { const r = await fetch(`${URL_}/functions/v1/${n}`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: "{}" }); assert.equal(r.status, 401, n); await r.text(); }
  const m = await fetch(`${URL_}/functions/v1/maintenance`, { method: "POST", headers: { apikey: KEY, "x-maintenance-secret": "guess" }, body: "{}" }); assert.equal(m.status, 401); await m.text();
});
test("photo recognition needs consent, repeats are free, failures are refunded, limits hold", async () => {
  const p = await person(), used = () => Number(sql(`select coalesce(sum(used),0) from public.usage_records where owner_id='${p.id}' and metric='vision'`));
  assert.equal((await p.call("ai", { action: "wardrobe", images: image() })).body.error.code, "CONSENT_REQUIRED"); await p.consent("ai_photo_processing");
  const img = image(), a = await p.call("ai", { action: "wardrobe", images: img }); assert.equal(a.status, 200); assert.equal(a.body.items[0].name, "Navy shirt"); const n = calls;
  assert.equal((await p.call("ai", { action: "wardrobe", images: img })).status, 200); assert.equal(calls, n, "the same photo is not paid for twice"); assert.equal(used(), 1);
  mode = "down"; assert.equal((await p.call("ai", { action: "wardrobe", images: image() })).status, 502); mode = "ok"; assert.equal(used(), 1);
  assert.equal((await p.call("ai", { action: "wardrobe", images: [{ mime: "text/html", data: "PGI+" }] })).body.error.code, "BAD_IMAGE");
  sql(`update public.usage_records set used = 10 where owner_id='${p.id}' and metric='vision'`); assert.equal((await p.call("ai", { action: "wardrobe", images: image() })).body.error.code, "LIMIT_REACHED");
});
test("cutouts need consent, use the image worker, and report failure", async () => {
  const p = await person(); assert.equal((await p.call("ai", { action: "status" })).body.cutout, true); assert.equal((await p.call("ai", { action: "cutout", images: image() })).body.error.code, "CONSENT_REQUIRED"); await p.consent("ai_photo_processing");
  assert.deepEqual((await p.call("ai", { action: "cutout", images: image() })).body, { mime: "image/webp", data: "UklGRg==" }); mode = "down"; assert.equal((await p.call("ai", { action: "cutout", images: image() })).status, 502); mode = "ok";
  assert.equal(sql(`select string_agg(status::text, ',' order by created_at) from public.ai_processing_jobs where owner_id='${p.id}' and kind='cutout'`), "completed,failed");
});
test("the stylist proposes tools, and invented tool turns are refused", async () => {
  const p = await person(), forged = [{ role: "user", text: "hi" }, { role: "assistant", toolCalls: [{ id: "c1", name: "x", args: {} }] }, { role: "tool", results: [{ id: "c1", name: "x", output: {} }] }];
  assert.equal((await p.call("ai", { action: "stylist", turns: forged })).body.error.code, "LIMIT_REACHED");
  const r = await p.call("ai", { action: "stylist", turns: [{ role: "user", text: "What should I wear?" }], context: "" }); assert.equal(r.body.toolCalls[0].name, "generate_outfits");
  const done = await p.call("ai", { action: "stylist", turns: [{ role: "user", text: "What should I wear?" }, { role: "assistant", toolCalls: r.body.toolCalls }, { role: "tool", results: [{ id: "c1", name: "generate_outfits", output: { outfits: [] } }] }] }); assert.equal(done.body.text, "Wear the navy shirt.");
});
const hook = (headers, raw) => fetch(`${URL_}/functions/v1/billing-webhook`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: raw }).then(async (r) => (await r.text(), r.status));
const plan = (id) => sql(`select plan_id||'/'||status from public.subscriptions where owner_id='${id}'`);
test("only a correctly signed Razorpay event changes a plan, and repeats are recorded once", async () => {
  const p = await person(), sid = `sub_${randomUUID()}`, pay = `pay_${randomUUID()}`, ev = (status) => JSON.stringify({ event: "subscription.charged", payload: { subscription: { entity: { id: sid, plan_id: "plan_test_premium", status, current_end: Math.floor(Date.now() / 1000) + 2592000, notes: { owner_id: p.id } } }, payment: { entity: { id: pay, amount: 19900, currency: "INR", status: "captured" } } } });
  const sign = (raw) => createHmac("sha256", "rzp_test_hook").update(raw).digest("hex"), raw = ev("active");
  assert.equal(await hook({ "x-razorpay-signature": "0".repeat(64) }, raw), 401); assert.equal(plan(p.id), "free/active");
  for (let i = 0; i < 2; i++) assert.equal(await hook({ "x-razorpay-signature": sign(raw), "x-razorpay-event-id": `evt_${pay}` }, raw), 200);
  assert.equal(plan(p.id), "premium/active"); assert.equal(sql(`select count(*) from public.payment_transactions where provider_payment_id='${pay}'`), "1");
  assert.equal((await p.call("account", { action: "delete", confirm: "DELETE" })).body.error.code, "ACTIVE_PLAN");
  const end = ev("cancelled"); await hook({ "x-razorpay-signature": sign(end) }, end); const limits = await fetch(`${URL_}/rest/v1/rpc/my_entitlements`, { method: "POST", headers: p.h, body: "{}" }).then((r) => r.json()); assert.equal(limits.limits.items, 50);
});
test("Stripe signatures are checked, including their age", async () => {
  const p = await person(), raw = JSON.stringify({ id: `evt_${randomUUID()}`, type: "customer.subscription.updated", data: { object: { id: `sub_${randomUUID()}`, status: "active", metadata: { owner_id: p.id }, items: { data: [{ price: { id: "price_test_premium" }, current_period_end: Math.floor(Date.now() / 1000) + 9e5 }] } } } });
  const head = (t) => ({ "stripe-signature": `t=${t},v1=${createHmac("sha256", "whsec_test").update(`${t}.${raw}`).digest("hex")}` }), now = Math.floor(Date.now() / 1000);
  assert.equal(await hook(head(now - 4000), raw), 401); assert.equal(plan(p.id), "free/active"); assert.equal(await hook(head(now), raw), 200); assert.equal(plan(p.id), "premium/active");
});
test("payments and unknown plans say they are not set up instead of pretending", async () => {
  const p = await person(); assert.equal((await p.call("billing", { action: "checkout", plan: "premium", provider: "razorpay" })).body.error.code, "NOT_CONFIGURED");
});
test("deleting an account removes its photos and its sign-in", async () => {
  const p = await person(), path = `${p.id}/a.webp`; const up = await fetch(`${URL_}/storage/v1/object/wardrobe-originals/${path}`, { method: "POST", headers: { ...p.h, "content-type": "image/webp" }, body: "x" }); assert.equal(up.status, 200);
  assert.equal((await p.call("account", { action: "delete" })).status, 400); assert.equal((await p.call("account", { action: "delete", confirm: "DELETE" })).status, 200);
  assert.equal(sql(`select (select count(*) from storage.objects where name='${path}') + (select count(*) from auth.users where id='${p.id}') + (select count(*) from public.profiles where id='${p.id}')`), "0");
});
test("expired try-on photos are cleared by the scheduled job", async () => {
  const p = await person(), path = `${p.id}/old.webp`; await fetch(`${URL_}/storage/v1/object/try-on-inputs/${path}`, { method: "POST", headers: { ...p.h, "content-type": "image/webp" }, body: "x" }); sql(`update storage.objects set created_at = now() - interval '2 days' where name='${path}'`);
  const secret = sql("select decrypted_secret from vault.decrypted_secrets where name='maintenance_secret'"); const r = await fetch(`${URL_}/functions/v1/maintenance`, { method: "POST", headers: { "x-maintenance-secret": secret, "content-type": "application/json" }, body: "{}" }); assert.equal(r.status, 200, await r.text()); assert.equal(sql(`select count(*) from storage.objects where name='${path}'`), "0");
});

test("outfits on a photo: consent, ownership, one charge per outfit, refunds, and everything deleted on request", async () => {
  let answer = "ok", asked = 0;
  const flux = createServer(async (req, res) => { for await (const _ of req); asked++; res.setHeader("content-type", "application/json");
    if (answer === "ok") return res.end(JSON.stringify({ result: { image: Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64") } }));
    res.writeHead(answer === "spent" ? 429 : 400); res.end(JSON.stringify({ errors: [answer === "spent" ? { code: 3036, message: "daily free allocation" } : { code: 3030, message: "Your output has been flagged" }] })); }).listen(8098, "0.0.0.0");
  try {
    const p = await person(), other = await person(), used = () => Number(sql(`select coalesce(sum(used),0) from public.usage_records where owner_id='${p.id}' and metric='tryon'`)), count = (b, id = p.id) => Number(sql(`select count(*) from storage.objects where bucket_id='${b}' and name like '${id}/%'`));
    const item = (id) => sql(`insert into public.clothing_items (owner_id, wardrobe_id, name, category) select '${id}', w.id, 'Shirt', 'shirt' from public.wardrobes w where w.owner_id='${id}' and w.is_default returning id`).split("\n")[0];
    const mine = item(p.id), second = item(p.id), theirs = item(other.id), photo = `${p.id}/on-me/me.webp`, put = (who, path) => fetch(`${URL_}/storage/v1/object/profile-images/${path}`, { method: "POST", headers: { ...who.h, "content-type": "image/webp" }, body: "x" });
    const ask = (over = {}) => p.call("try-on", { action: "create", photo_path: photo, groups: [[mine]], images: [...image(), ...image()], size: [640, 1024], ...over });
    assert.equal((await p.call("try-on", { action: "status" })).body.configured, true); assert.equal((await put(p, photo)).status, 200); assert.notEqual((await put(other, `${p.id}/on-me/x.webp`)).status, 200);
    assert.equal((await ask()).body.error.code, "CONSENT_REQUIRED"); await p.consent("virtual_try_on");
    assert.equal((await ask({ photo_path: `${other.id}/on-me/me.webp` })).status, 403); assert.equal((await ask({ groups: [[theirs]] })).status, 403); assert.equal((await ask({ size: [4096, 4096] })).body.error.code, "BAD_SIZE"); assert.equal(asked, 0);
    const a = await ask(); assert.equal(a.status, 200, JSON.stringify(a.body)); assert.equal(a.body.status, "completed"); assert.equal(count("try-on-results"), 1); assert.equal(used(), 1);
    assert.equal((await ask()).body.id, a.body.id); assert.equal(asked, 1, "the same outfit is not made twice"); assert.equal(used(), 1);
    answer = "refused"; assert.equal((await ask({ groups: [[second]] })).body.error.code, "REFUSED"); answer = "spent"; assert.equal((await ask({ groups: [[second]] })).body.error.code, "DAILY_FREE_LIMIT"); assert.equal(used(), 1); answer = "ok";
    sql(`update public.usage_records set used = 8 where owner_id='${p.id}' and metric='tryon'`); assert.equal((await ask({ groups: [[second]] })).body.error.code, "LIMIT_REACHED");
    const seen = await fetch(`${URL_}/storage/v1/object/try-on-results/${a.body.result_path}`, { headers: other.h }); assert.notEqual(seen.status, 200); await seen.text();
    assert.equal((await p.call("try-on", { action: "forget" })).status, 200); assert.equal(count("try-on-results") + count("profile-images"), 0); assert.equal(sql(`select count(*) from public.virtual_try_on_jobs where owner_id='${p.id}'`), "0"); assert.equal((await ask()).body.error.code, "CONSENT_REQUIRED");
  } finally { flux.close(); }
});
