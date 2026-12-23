import { spentForToday } from "../_shared/cloudflare.ts";
import { admin, body, consume, HttpError, must, refund, requireConsent, requireFlag, requireUser, serve, sha256 } from "../_shared/core.ts";
import { FLUX, form, picture, prompt, refused, type Worn } from "../_shared/flux.ts";

// One saved photo, whole outfits. Runs on Cloudflare's free daily allowance, after which calls fail and nothing is charged.
const account = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")?.trim(), token = Deno.env.get("CLOUDFLARE_API_TOKEN")?.trim(), configured = !!(account && token);
const API = Deno.env.get("CLOUDFLARE_BASE_URL") ?? "https://api.cloudflare.com/client/v4"; // only tests change it
const BODY = ["top", "bottom", "onepiece", "set", "drape", "layer", "footwear"], RESULTS = "try-on-results", PHOTOS = "profile-images";
type Image = { mime: string; data: string };
const blob = (i: Image) => new Blob([Uint8Array.from(atob(i.data), (c) => c.charCodeAt(0))], { type: i.mime });

serve(async (req) => {
  const user = await requireUser(req);
  const input = await body<{ action: string; keep_consent?: boolean; photo_path?: string; groups?: string[][]; images?: Image[]; size?: [number, number] }>(req, 4_000_000);
  if (input.action === "status") return { configured, supported: BODY };
  if (input.action === "forget") return await forget(user.id, !input.keep_consent);
  if (input.action !== "create") throw new HttpError(400, "BAD_ACTION", "Unknown action.");
  if (!configured) throw new HttpError(503, "NOT_CONFIGURED", "Outfits on your photo have not been set up yet.");
  await requireFlag("try_on");
  await requireConsent(user.id, "virtual_try_on");

  const { photo_path: photo = "", groups = [], images = [], size = [768, 1024] } = input, ids = Array.isArray(groups) ? groups.flat() : [];
  if (!photo.startsWith(`${user.id}/on-me/`)) throw new HttpError(403, "FORBIDDEN", "That photo is not yours.");
  if (!ids.length || groups.length > 3 || groups.some((g) => !g.length || g.length > 2) || new Set(ids).size !== ids.length || images.length !== groups.length + 1) throw new HttpError(400, "BAD_LOOK", "That outfit cannot be shown.");
  if (size.length !== 2 || size.some((n) => !Number.isInteger(n) || n < 384 || n > 1024 || n % 16)) throw new HttpError(400, "BAD_SIZE", "That photo has an unusual shape.");
  if (images.some((i) => !["image/jpeg", "image/png", "image/webp"].includes(i?.mime) || typeof i.data !== "string")) throw new HttpError(400, "BAD_IMAGE", "That photo could not be read.");
  const rows = must(await admin.from("clothing_items").select("id,name,category,pattern,clothing_colours(name,position)").eq("owner_id", user.id).in("id", ids))!;
  if (rows.length !== ids.length) throw new HttpError(403, "FORBIDDEN", "One of those pieces is not in your wardrobe.");

  const look_key = await sha256([...ids].sort().join("+"));
  const { data: seen } = await admin.from("virtual_try_on_jobs").select().eq("owner_id", user.id).eq("person_path", photo).eq("look_key", look_key).eq("status", "completed").gt("created_at", new Date(Date.now() - 29 * 864e5).toISOString()).limit(1).maybeSingle();
  if (seen) return seen;

  await consume(user.id, "tryon");
  const worn = groups.map((g) => g.map((id): Worn => { const r = rows.find((x) => x.id === id)!; return { ...r, colours: [...r.clothing_colours].sort((a, b) => a.position - b.position).map((c) => c.name) }; }));
  let job: string | undefined;
  try {
    job = must(await admin.from("virtual_try_on_jobs").insert({ owner_id: user.id, item_ids: ids, look_key, person_path: photo, provider: "cloudflare", status: "processing", attempts: 1 }).select("id").single())!.id as string;
    const res = await fetch(`${API}/accounts/${account}/ai/run/${FLUX}`, {
      method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form(prompt(worn), images.map(blob), size, parseInt(look_key.slice(0, 6), 16)), signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 800);
      console.error("flux", res.status, detail);
      if (spentForToday(detail)) throw new HttpError(429, "DAILY_FREE_LIMIT", "Today's free pictures are used up. They come back at midnight UTC.");
      if (res.status === 429) throw new HttpError(429, "PROVIDER_BUSY", "Many people are trying outfits right now. Please try again in a minute.");
      if (refused(detail)) throw new HttpError(422, "REFUSED", "The picture service refused this one. It was not counted. If it keeps happening, use a different photo of you.");
      throw new HttpError(502, "PROVIDER_ERROR", "This picture did not work. It was not counted.");
    }
    const d = await res.json(), { bytes, mime } = picture(d.result?.image ?? d.image), path = `${user.id}/${job}.${mime.split("/")[1]}`;
    must(await admin.storage.from(RESULTS).upload(path, bytes, { contentType: mime, upsert: true }));
    return must(await admin.from("virtual_try_on_jobs").update({ status: "completed", result_path: path }).eq("id", job).select().single());
  } catch (e) {
    await refund(user.id, "tryon");
    if (job) await admin.from("virtual_try_on_jobs").update({ status: "failed", error: e instanceof HttpError ? e.message : "The picture could not be made." }).eq("id", job);
    if (e instanceof HttpError) throw e;
    console.error(e);
    throw new HttpError(502, "PROVIDER_ERROR", "This picture did not work. It was not counted.");
  }
});

/** Deletes the saved photo, every picture made from it and the record of them. Withdraws consent too, unless a new photo is about to replace it. */
async function forget(uid: string, withdraw: boolean) {
  for (const [bucket, prefix] of [[PHOTOS, `${uid}/on-me`], [RESULTS, uid]]) {
    for (;;) {
      const files = must(await admin.storage.from(bucket).list(prefix, { limit: 100 }))!.filter((e) => e.id).map((e) => `${prefix}/${e.name}`);
      if (files.length) must(await admin.storage.from(bucket).remove(files));
      if (files.length < 100) break;
    }
  }
  must(await admin.from("virtual_try_on_jobs").delete().eq("owner_id", uid).select("id"));
  if (withdraw) must(await admin.from("consent_records").insert({ owner_id: uid, purpose: "virtual_try_on", granted: false }).select("id"));
  return { ok: true };
}
