import { admin, body, consume, HttpError, must, refund, requireConsent, requireFlag, requireUser, serve } from "../_shared/core.ts";

// FASHN tryon-v1.6. Each supported category maps to the region the model replaces.
const REGION: Record<string, string> = Object.fromEntries([
  ...["tshirt", "shirt", "polo", "top", "blouse", "jacket", "hoodie", "sweater", "blazer", "kurti"].map((c) => [c, "tops"]),
  ...["jeans", "trousers", "cargo", "shorts", "skirt"].map((c) => [c, "bottoms"]),
  ...["dress", "kurta"].map((c) => [c, "one-pieces"]),
]);
const key = Deno.env.get("FASHN_API_KEY");
const fashn = async (path: string, payload?: unknown) => {
  const res = await fetch(`https://api.fashn.ai/v1${path}`, {
    method: payload ? "POST" : "GET", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined, signal: AbortSignal.timeout(30_000),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`FASHN ${res.status}: ${JSON.stringify(d).slice(0, 300)}`);
  return d;
};
const signed = async (bucket: string, path: string) => must(await admin.storage.from(bucket).createSignedUrl(path, 900))!.signedUrl;

serve(async (req) => {
  const user = await requireUser(req);
  const input = await body<{ action: string; person_path?: string; item_id?: string; candidate_id?: string; job_id?: string }>(req);
  if (input.action === "status") return { configured: !!key, supported: Object.keys(REGION) };
  if (!key) throw new HttpError(503, "NOT_CONFIGURED", "Virtual try-on has not been set up yet.");
  if (input.action === "poll") return await poll(user.id, input.job_id ?? "");
  if (input.action !== "create") throw new HttpError(400, "BAD_ACTION", "Unknown action.");

  await requireFlag("try_on");
  await requireConsent(user.id, "virtual_try_on");
  if (!input.person_path?.startsWith(`${user.id}/`)) throw new HttpError(403, "FORBIDDEN", "That photo is not yours.");
  let category = "", garment = "";
  if (input.item_id) {
    const { data } = await admin.from("clothing_items").select("category, clothing_images(kind,bucket,path)").eq("id", input.item_id).eq("owner_id", user.id).maybeSingle();
    const img = data?.clothing_images.find((g) => g.kind === "cutout") ?? data?.clothing_images.find((g) => g.kind === "original");
    if (!img) throw new HttpError(400, "NO_PHOTO", "This piece needs a photo before you can try it on.");
    category = data!.category; garment = await signed(img.bucket, img.path);
  } else if (input.candidate_id) {
    const { data } = await admin.from("shopping_candidates").select("category,image_path").eq("id", input.candidate_id).eq("owner_id", user.id).maybeSingle();
    if (!data?.image_path) throw new HttpError(400, "NO_PHOTO", "This piece needs a photo before you can try it on.");
    category = data.category; garment = await signed("shopping-images", data.image_path);
  }
  if (!REGION[category]) throw new HttpError(422, "UNSUPPORTED", "Try-on does not support this kind of piece yet.");
  await consume(user.id, "tryon_monthly");
  const job = must(await admin.from("virtual_try_on_jobs").insert({ owner_id: user.id, item_id: input.item_id, candidate_id: input.candidate_id, person_path: input.person_path, provider: "fashn", attempts: 1 }).select().single())!;
  try {
    const run = await fashn("/run", { model_name: "tryon-v1.6", inputs: { model_image: await signed("try-on-inputs", input.person_path), garment_image: garment, category: REGION[category], moderation_level: "conservative" } });
    return must(await admin.from("virtual_try_on_jobs").update({ provider_job_id: run.id, status: "processing" }).eq("id", job.id).select().single());
  } catch (e) {
    console.error(e);
    await fail(user.id, job.id, "The try-on service did not accept the request.");
    throw new HttpError(502, "PROVIDER_ERROR", "The try-on service did not accept the request. Your credit was returned.");
  }
});

/** Moves a job to failed once, returning the credit only on that transition. */
async function fail(uid: string, id: string, error: string) {
  const { data } = await admin.from("virtual_try_on_jobs").update({ status: "failed", error }).eq("id", id).in("status", ["queued", "processing"]).select("id");
  if (data?.length) await refund(uid, "tryon_monthly");
}
async function poll(uid: string, id: string) {
  const read = async () => {
    const { data } = await admin.from("virtual_try_on_jobs").select().eq("id", id).eq("owner_id", uid).maybeSingle();
    if (!data) throw new HttpError(404, "NOT_FOUND", "That preview no longer exists.");
    return data;
  };
  const job = await read();
  if (job.status !== "processing") return job;
  const s = await fashn(`/status/${encodeURIComponent(job.provider_job_id)}`);
  if (s.status === "failed") {
    await fail(uid, id, s.error?.name === "PoseError" ? "We could not find a full pose in the photo. Try one with your whole body in view." : "The preview could not be generated.");
  } else if (s.status === "completed") {
    const image = await fetch(s.output[0]);
    const path = `${uid}/${id}.png`;
    must(await admin.storage.from("try-on-results").upload(path, await image.blob(), { contentType: "image/png", upsert: true }));
    await admin.from("virtual_try_on_jobs").update({ status: "completed", result_path: path }).eq("id", id);
    await admin.storage.from("try-on-inputs").remove([job.person_path]);
  } else if (Date.now() - Date.parse(job.created_at) > 600_000) await fail(uid, id, "The preview took too long.");
  return await read();
}
