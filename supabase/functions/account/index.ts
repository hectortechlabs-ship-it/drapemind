import { admin, body, HttpError, must, requireUser, serve } from "../_shared/core.ts";

const BUCKETS = ["profile-images", "wardrobe-originals", "wardrobe-cutouts", "wardrobe-thumbnails", "colour-analysis", "try-on-inputs", "try-on-results", "outfit-boards", "shopping-images"];

async function empty(bucket: string, prefix: string): Promise<void> {
  for (;;) {
    const entries = must(await admin.storage.from(bucket).list(prefix, { limit: 100 }))!;
    const files = entries.filter((e) => e.id).map((e) => `${prefix}/${e.name}`);
    for (const folder of entries.filter((e) => !e.id)) await empty(bucket, `${prefix}/${folder.name}`);
    if (files.length) must(await admin.storage.from(bucket).remove(files));
    if (entries.length < 100) return;
  }
}

serve(async (req) => {
  const user = await requireUser(req);
  const input = await body<{ action: string; confirm?: string }>(req);
  if (input.action !== "delete" || input.confirm !== "DELETE") throw new HttpError(400, "CONFIRM", "Type DELETE to confirm.");
  const { data: sub } = await admin.from("subscriptions").select("provider_subscription_id,status,cancel_at_period_end").eq("owner_id", user.id).maybeSingle();
  if (sub?.provider_subscription_id && ["active", "authenticated", "trialing"].includes(sub.status) && !sub.cancel_at_period_end)
    throw new HttpError(409, "ACTIVE_PLAN", "Cancel your paid plan first so you are not charged again.");
  for (const b of BUCKETS) await empty(b, user.id);
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) throw new Error(error.message);
  await admin.from("audit_logs").insert({ action: "account.deleted" });
  return { ok: true };
});
