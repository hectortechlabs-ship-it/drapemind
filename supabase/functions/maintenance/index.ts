import { admin, HttpError, must, serve } from "../_shared/core.ts";

// Called hourly by pg_cron with a secret that is generated inside the database.
serve(async (req) => {
  const { data: ok } = await admin.rpc("srv_check_maintenance", { candidate: req.headers.get("x-maintenance-secret") ?? "" });
  if (!ok) throw new HttpError(401, "FORBIDDEN", "Not allowed.");

  const expired = must(await admin.rpc("srv_expired_objects")) as { bucket: string; path: string }[];
  for (const bucket of new Set(expired.map((e) => e.bucket))) must(await admin.storage.from(bucket).remove(expired.filter((e) => e.bucket === bucket).map((e) => e.path)));

  const people = must(await admin.rpc("srv_morning_recipients")) as { owner_id: string; tokens: string[]; look: string | null; pieces: string[] }[];
  const day = new Date().toISOString().slice(0, 10), messages: unknown[] = [];
  for (const p of people) {
    const title = p.look ? `Today: ${p.look}` : "Good morning";
    const text = p.look ? p.pieces.join(", ") : "Open DrapeMind to see a look for today's weather.";
    const { data } = await admin.from("notifications").upsert({ owner_id: p.owner_id, kind: "morning", title, body: text, link: "/app", dedupe_key: `morning-${day}` },
      { onConflict: "owner_id,dedupe_key", ignoreDuplicates: true }).select("id");
    if (data?.length) messages.push(...p.tokens.map((to) => ({ to, title, body: text, data: { link: "/app" } })));
  }
  for (let i = 0; i < messages.length; i += 100) {
    const res = await fetch("https://exp.host/--/api/v2/push/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(messages.slice(i, i + 100)) });
    if (!res.ok) console.error("push", res.status, await res.text());
  }
  return { deleted: expired.length, notified: messages.length };
});
