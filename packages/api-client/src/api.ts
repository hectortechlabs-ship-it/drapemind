import type { Db, Insert, Json, Row, Update } from "@drapemind/database";
import type { Category, Currency, Fit, Garment, ItemStatus, Occasion, Outfit, OutfitRequest, Pattern, Season, StylePrefs, Verdict, Weather } from "@drapemind/shared-types";
import { colourName, EMPTY_PREFS, learnTaste, sampleWardrobe, slotOf, styleDna, type EngineContext, type StyleSignal } from "@drapemind/recommendation-engine";
import type { ItemInput } from "@drapemind/validation";
import type { ToolCall, Turn } from "@drapemind/ai";

export class ApiError extends Error { constructor(public code: string, message: string) { super(message); this.name = "ApiError"; } }
const FRIENDLY: Record<string, string> = { ITEM_LIMIT_REACHED: "Your plan's wardrobe is full. Archive or remove a piece, or move to a larger plan.", INVITATION_INVALID: "This invitation has expired or was withdrawn.", OWN_INVITATION: "This is your own invitation. Send the link to someone else." };
const SLOW = "The server did not answer in time. Check your connection, then try again.";
/** A request that never answers would leave a button spinning for good, so every one has a limit. Photos and AI get longer. */
export const timedFetch: typeof fetch = async (input, init) => {
  const c = new AbortController(), url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url, timer = setTimeout(() => c.abort(), /\/(functions|storage)\/v1\//.test(url) ? 100_000 : 20_000), stop = () => c.abort();
  if (init?.signal?.aborted) c.abort(); init?.signal?.addEventListener("abort", stop);
  try { return await fetch(input, { ...init, signal: c.signal }); }
  catch (e) { throw c.signal.aborted && !init?.signal?.aborted ? new Error(SLOW) : e; }
  finally { clearTimeout(timer); init?.signal?.removeEventListener("abort", stop); }
};
export function check<T>(r: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (r.error) throw new ApiError(r.error.code ?? "DB", FRIENDLY[r.error.message] ?? (r.error.message.includes(SLOW) ? SLOW : /fetch|network/i.test(r.error.message) ? "You seem to be offline. Nothing was changed." : r.error.message));
  return r.data as NonNullable<T>;
}
const SELECT = "*, clothing_colours(hex,name,is_primary,position), clothing_images(kind,bucket,path), clothing_tag_relations(clothing_tags(name))";
export type ItemRow = Row<"clothing_items"> & { clothing_colours: Pick<Row<"clothing_colours">, "hex" | "name" | "is_primary" | "position">[]; clothing_images: Pick<Row<"clothing_images">, "kind" | "bucket" | "path">[]; clothing_tag_relations: { clothing_tags: { name: string } | null }[] };
export type Item = Garment & { row: ItemRow };
export const toItem = (row: ItemRow): Item => ({
  id: row.id, name: row.name, category: row.category as Category, colours: [...row.clothing_colours].sort((a, b) => a.position - b.position).map(({ hex, name }) => ({ hex, name })), pattern: row.pattern as Pattern, material: row.material, fit: row.fit as Fit | null, brand: row.brand,
  formality: row.formality, warmth: row.warmth, seasons: row.seasons as Season[], occasions: row.occasions as Occasion[], tags: row.clothing_tag_relations.flatMap((t) => (t.clothing_tags ? [t.clothing_tags.name] : [])), status: row.status, favourite: row.is_favourite,
  wearCount: row.wear_count, lastWornOn: row.last_worn_on, price: row.purchase_price, currency: row.currency as Currency, createdAt: row.created_at, purchaseDate: row.purchase_date, row,
});
export type OutfitRow = Row<"outfits"> & { outfit_items: { item_id: string; slot: string }[] };
export interface Forecast { place: string | null; latitude: number; longitude: number; current: { temperature: number; feelsLike: number; code: number; wind: number }; daily: { date: string; code: number; max: number; min: number; rain: number }[] }
export interface Entitlements { plan: string; name: string; limits: Record<string, number>; features: string[]; items: number; usage: Record<string, number> }
export type Upload = Blob | ArrayBuffer;
export type ImageKind = "original" | "cutout" | "thumbnail";
const BUCKET: Record<ImageKind, string> = { original: "wardrobe-originals", cutout: "wardrobe-cutouts", thumbnail: "wardrobe-thumbnails" };
const j = (x: unknown) => x as NonNullable<Json>;
export const dayWeather = (f: Forecast | null | undefined, date: string): Weather | null => { const d = f?.daily.find((x) => x.date === date); return d ? { temperature: Math.round((d.max * 2 + d.min) / 3), rain: d.rain } : null; };

export function createApi(sb: Db) {
  const uid = async () => { const { data } = await sb.auth.getSession(); if (!data.session) throw new ApiError("UNAUTHENTICATED", "Please sign in again."); return data.session.user.id; };
  async function fn<T>(name: string, body: object): Promise<T> {
    const { data, error } = await sb.functions.invoke(name, { body });
    if (!error) return data as T;
    const res = (error as { context?: Response }).context;
    const detail = res && typeof res.json === "function" ? await res.json().catch(() => null) : null;
    throw new ApiError(detail?.error?.code ?? "UNAVAILABLE", detail?.error?.message ?? "That service cannot be reached right now.");
  }
  const upload = async (bucket: string, file: Upload, type = "image/webp", folder = "") => {
    const path = `${await uid()}/${folder}${crypto.randomUUID()}.${type.split("/")[1].replace("jpeg", "jpg")}`;
    for (let attempt = 0; ; attempt++) {
      const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: type, cacheControl: "31536000" });
      if (!error) return path;
      if (attempt >= 2) throw new ApiError("UPLOAD", "The photo did not upload. Check your connection and try again.");
      await new Promise((r) => setTimeout(r, 600 * 2 ** attempt));
    }
  };
  async function setTags(itemId: string, owner: string, names: string[]) {
    check(await sb.from("clothing_tag_relations").delete().eq("item_id", itemId).select());
    const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
    if (!unique.length) return;
    const tags = check(await sb.from("clothing_tags").upsert(unique.map((name) => ({ owner_id: owner, name })), { onConflict: "owner_id,name" }).select("id"));
    check(await sb.from("clothing_tag_relations").insert(tags.map((t) => ({ item_id: itemId, tag_id: t.id }))).select());
  }
  const setColours = async (itemId: string, colours: ItemInput["colours"]) => {
    check(await sb.from("clothing_colours").delete().eq("item_id", itemId).select());
    check(await sb.from("clothing_colours").insert(colours.map((c, i) => ({ item_id: itemId, hex: c.hex, name: c.name || colourName(c.hex), is_primary: i === 0, position: i }))).select());
  };

  const items = {
    async list(): Promise<Item[]> {
      const me = await uid(), all: ItemRow[] = [];
      for (let from = 0; ; from += 500) {
        const page = check(await sb.from("clothing_items").select(SELECT).eq("owner_id", me).order("created_at", { ascending: false }).order("id").range(from, from + 499)) as unknown as ItemRow[];
        all.push(...page);
        if (page.length < 500) return all.map(toItem);
      }
    },
    /** Shared clothes arrive already stripped of prices, notes and history by the database. */
    async shared(target: { wardrobe: string } | { outfit: string }) { const v = check(await sb.rpc("shared_view", target)) as unknown as { name: string; items: (Pick<Garment, "id" | "name" | "category" | "pattern" | "fit" | "formality" | "warmth" | "seasons" | "occasions" | "status" | "colours" | "tags"> & { thumbnail: string | null })[] }; return { name: v.name, items: v.items.map((g) => ({ ...g, favourite: false, wearCount: 0, lastWornOn: null, price: null, currency: "INR" as Currency })) }; },
    async create(input: ItemInput, photos: { kind: ImageKind; file: Upload; type?: string }[] = [], extra: Partial<Insert<"clothing_items">> = {}, embedding?: number[] | null) {
      const me = await uid(), { colours, tags, ...row } = input;
      const wardrobe_id = row.wardrobe_id ?? check(await sb.from("wardrobes").select("id").eq("owner_id", me).eq("is_default", true).single()).id;
      const { id } = check(await sb.from("clothing_items").insert({ ...row, ...extra, wardrobe_id, owner_id: me }).select("id").single());
      try {
        await setColours(id, colours); await setTags(id, me, tags);
        for (const p of photos) await items.addPhoto(id, p.kind, p.file, p.type);
        if (embedding) check(await sb.from("clothing_embeddings").insert({ item_id: id, embedding: JSON.stringify(embedding), model: "clip-vit-base-patch32" }).select("item_id"));
      } catch (e) { await sb.from("clothing_items").delete().eq("id", id); throw e; }
      return id;
    },
    async addPhoto(id: string, kind: ImageKind, file: Upload, type = "image/webp") {
      const path = await upload(BUCKET[kind], file, type), { data: old } = await sb.from("clothing_images").select("path").eq("item_id", id).eq("kind", kind).maybeSingle();
      check(await sb.from("clothing_images").upsert({ item_id: id, kind, bucket: BUCKET[kind], path }, { onConflict: "item_id,kind" }).select());
      if (old) await sb.storage.from(BUCKET[kind]).remove([old.path]);
    },
    async update(id: string, input: ItemInput) {
      const me = await uid(), { colours, tags, ...row } = input;
      check(await sb.from("clothing_items").update({ ...row, wardrobe_id: row.wardrobe_id ?? undefined, user_verified: true }).eq("id", id).select("id").single());
      await setColours(id, colours); await setTags(id, me, tags);
    },
    patch: async (ids: string[], values: Update<"clothing_items">) => check(await sb.from("clothing_items").update(values).in("id", ids).select("id")).length,
    setStatus: (ids: string[], status: ItemStatus, availableOn: string | null = null) => items.patch(ids, { status, available_on: availableOn }),
    async remove(ids: string[]) {
      const photos = check(await sb.from("clothing_images").select("bucket,path").in("item_id", ids));
      check(await sb.from("clothing_items").delete().in("id", ids).select("id"));
      for (const b of new Set(photos.map((p) => p.bucket))) await sb.storage.from(b).remove(photos.filter((p) => p.bucket === b).map((p) => p.path));
    },
    async embeddings(): Promise<Record<string, number[]>> {
      const rows = check(await sb.from("clothing_embeddings").select("item_id,embedding"));
      return Object.fromEntries(rows.map((r) => [r.item_id, typeof r.embedding === "string" ? JSON.parse(r.embedding) : r.embedding]));
    },
    async similarTo(embedding: number[], min = 0.86) { return check(await sb.rpc("match_items", { query_embedding: JSON.stringify(embedding), min_similarity: min, match_count: 5 })); },
    /** Adds the invented sample pieces to this account, flagged so they can be removed in one step. */
    async loadSamples() {
      const me = await uid(), wardrobe = check(await sb.from("wardrobes").select("id").eq("owner_id", me).eq("is_default", true).single()).id, set = sampleWardrobe();
      const rows = check(await sb.from("clothing_items").insert(set.map((g) => ({ owner_id: me, wardrobe_id: wardrobe, name: g.name, category: g.category, pattern: g.pattern, material: g.material, fit: g.fit, formality: g.formality, warmth: g.warmth, seasons: g.seasons, occasions: g.occasions, purchase_price: g.price, purchase_date: g.purchaseDate, currency: "INR", is_favourite: g.favourite, user_verified: true, is_demo: true }))).select("id,name"));
      const id = (n: string) => rows.find((r) => r.name === n)!.id, names = [...new Set(set.flatMap((g) => g.tags))];
      check(await sb.from("clothing_colours").insert(set.flatMap((g) => g.colours.map((c, i) => ({ item_id: id(g.name), hex: c.hex, name: c.name, is_primary: i === 0, position: i })))).select("id"));
      const tags = check(await sb.from("clothing_tags").upsert(names.map((name) => ({ owner_id: me, name })), { onConflict: "owner_id,name" }).select("id,name"));
      check(await sb.from("clothing_tag_relations").insert(set.flatMap((g) => g.tags.map((t) => ({ item_id: id(g.name), tag_id: tags.find((x) => x.name === t)!.id })))).select("item_id"));
    },
    clearSamples: async () => check(await sb.from("clothing_items").delete().eq("owner_id", await uid()).eq("is_demo", true).select("id")).length,
  };

  const outfits = {
    list: async () => check(await sb.from("outfits").select("*, outfit_items(item_id,slot)").eq("owner_id", await uid()).order("created_at", { ascending: false }).limit(300)) as OutfitRow[],
    async save(o: { name: string; items: Garment[]; occasion?: string | null; source?: string; scores?: unknown; explanation?: string | null; board?: unknown; notes?: string | null }) {
      const me = await uid();
      const { id } = check(await sb.from("outfits").insert({ owner_id: me, name: o.name.slice(0, 80) || "Untitled look", occasion: o.occasion, source: o.source ?? "generated", scores: j(o.scores ?? null), explanation: o.explanation, board: j(o.board ?? null), notes: o.notes }).select("id").single());
      const r = await sb.from("outfit_items").insert(o.items.map((g) => ({ outfit_id: id, item_id: g.id, slot: slotOf(g) }))).select("item_id");
      if (r.error) { await sb.from("outfits").delete().eq("id", id); check(r); }
      return id;
    },
    patch: async (id: string, v: Update<"outfits">) => check(await sb.from("outfits").update(v).eq("id", id).select("id").single()),
    remove: async (id: string) => check(await sb.from("outfits").delete().eq("id", id).select("id")),
    feedback: async (ids: string[], rating: 1 | -1, occasion?: string, outfitId?: string | null) => check(await sb.from("outfit_feedback").insert({ owner_id: await uid(), item_ids: ids, rating, occasion, outfit_id: outfitId }).select("id").single()),
    async record(request: OutfitRequest | object, results: Outfit[]) { await sb.from("outfit_recommendations").insert({ owner_id: await uid(), request: j(request), results: j(results.map((o) => ({ ids: o.items.map((g) => g.id), score: o.score }))) }); },
    wear: async (ids: string[], day: string, outfit?: string | null, event?: string | null) => check(await sb.rpc("log_wear", { item_ids: ids, worn: day, outfit: outfit ?? undefined, event: event ?? undefined })),
  };

  const calendar = {
    range: async (from: string, to: string) => check(await sb.from("outfit_calendar").select("*").gte("planned_on", from).lte("planned_on", to).order("planned_on")),
    schedule: async (outfit_id: string, planned_on: string, event_id?: string | null) => check(await sb.from("outfit_calendar").upsert({ owner_id: await uid(), outfit_id, planned_on, event_id, status: "planned" }, { onConflict: "owner_id,planned_on,outfit_id" }).select("id").single()).id,
    move: async (id: string, planned_on: string) => check(await sb.from("outfit_calendar").update({ planned_on, status: "planned" }).eq("id", id).select("id").single()),
    remove: async (id: string) => check(await sb.from("outfit_calendar").delete().eq("id", id).select("id")),
    events: async () => check(await sb.from("events").select("*").order("starts_on")),
    saveEvent: async (e: Omit<Insert<"events">, "owner_id">) => check(await sb.from("events").upsert({ ...e, owner_id: await uid() }).select("id").single()).id,
    removeEvent: async (id: string) => check(await sb.from("events").delete().eq("id", id).select("id")),
    wears: async (since?: string) => { let q = sb.from("wear_history").select("*").order("worn_on", { ascending: false }).limit(1000); if (since) q = q.gte("worn_on", since); return check(await q); },
  };

  const me = {
    async load() {
      const id = await uid();
      const [profile, prefs, sizes, colour, style, notify] = await Promise.all([
        sb.from("profiles").select("*").eq("id", id).single(), sb.from("user_preferences").select("*").eq("owner_id", id).single(), sb.from("user_measurements").select("*").eq("owner_id", id).maybeSingle(),
        sb.from("colour_profiles").select("*").eq("owner_id", id).maybeSingle(), sb.from("style_profiles").select("*").eq("owner_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(), sb.from("notification_preferences").select("*").eq("owner_id", id).single(),
      ]);
      [sizes, colour, style].forEach((r) => { if (r.error) check(r); });
      return { profile: check(profile), prefs: check(prefs), sizes: sizes.data, colour: colour.data, style: style.data, notify: check(notify) };
    },
    profile: async (v: Update<"profiles">) => check(await sb.from("profiles").update(v).eq("id", await uid()).select("id").single()),
    prefs: async (v: Update<"user_preferences">) => check(await sb.from("user_preferences").update(v).eq("owner_id", await uid()).select("owner_id").single()),
    sizes: async (v: Omit<Insert<"user_measurements">, "owner_id">) => check(await sb.from("user_measurements").upsert({ ...v, owner_id: await uid() }).select("owner_id").single()),
    notify: async (v: Update<"notification_preferences">) => check(await sb.from("notification_preferences").update(v).eq("owner_id", await uid()).select("owner_id").single()),
    colour: async (v: Omit<Insert<"colour_profiles">, "owner_id">) => check(await sb.from("colour_profiles").upsert({ ...v, owner_id: await uid() }).select("owner_id").single()),
    clearColour: async () => check(await sb.from("colour_profiles").delete().eq("owner_id", await uid()).select("owner_id")),
    consent: async (purpose: string, granted: boolean) => check(await sb.from("consent_records").insert({ owner_id: await uid(), purpose, granted }).select("id").single()),
    async consents() { const rows = check(await sb.from("consent_records").select("*").order("created_at", { ascending: false })), out: Record<string, boolean> = {}; rows.forEach((r) => { if (!(r.purpose in out)) out[r.purpose] = r.granted; }); return out; },
    quiz: async (answers: { look_id: string; liked: boolean; favourite?: boolean }[]) => check(await sb.from("style_quiz_responses").upsert(await uid().then((o) => answers.map((a) => ({ favourite: false, ...a, owner_id: o }))), { onConflict: "owner_id,look_id" }).select("id")),
    saveStyle: async (dna: ReturnType<typeof styleDna>, source: "quiz" | "feedback" | "wear" | "manual") => check(await sb.from("style_profiles").insert({ owner_id: await uid(), aesthetics: j(dna.aesthetics), colours: j(dna.colours), source }).select("id").single()),
    styleHistory: async () => check(await sb.from("style_profiles").select("*").order("created_at").limit(200)),
    export: async () => check(await sb.rpc("export_my_data")),
    deleteAccount: async () => { await fn("account", { action: "delete", confirm: "DELETE" }); await sb.auth.signOut({ scope: "local" }); },
  };

  /** Recomputes Style DNA from the quiz, thumbs up or down, and what was really worn. */
  async function refreshStyle(wardrobe: Garment[], looks: { id: string; tags: string[]; pieces: { hex: string }[] }[], source: "quiz" | "feedback" | "wear") {
    const [quiz, fb, wears] = await Promise.all([sb.from("style_quiz_responses").select("look_id,liked,favourite"), sb.from("outfit_feedback").select("item_ids,rating").order("created_at", { ascending: false }).limit(200), sb.from("wear_history").select("item_id").limit(1000)]);
    const by = new Map(wardrobe.map((g) => [g.id, g])), signals: StyleSignal[] = [];
    check(quiz).forEach((q) => { const l = looks.find((x) => x.id === q.look_id); if (l) signals.push({ tags: l.tags, colours: l.pieces.map((p) => p.hex), weight: q.liked ? (q.favourite ? 5 : 3) : -2 }); });
    check(fb).forEach((f) => f.item_ids.forEach((i) => { const g = by.get(i); if (g) signals.push({ tags: g.tags, colours: g.colours.map((c) => c.hex), weight: f.rating * 0.8 }); }));
    check(wears).forEach((w) => { const g = by.get(w.item_id); if (g) signals.push({ tags: g.tags, colours: g.colours.map((c) => c.hex), weight: 0.35 }); });
    const dna = styleDna(signals); await me.saveStyle(dna, source); return dna;
  }

  async function styling(): Promise<EngineContext> {
    const [m, verdicts, feedback, owned] = await Promise.all([me.load(), sb.from("clothing_compatibility").select("item_a,item_b,verdict"), sb.from("outfit_feedback").select("item_ids,rating").order("created_at", { ascending: false }).limit(150),
      sb.from("clothing_items").select("id,wear_count,clothing_colours(hex,position),clothing_tag_relations(clothing_tags(name))").eq("owner_id", await uid()).eq("is_demo", false).neq("status", "archived").order("wear_count", { ascending: false }).limit(500)]);
    // Nobody is asked for their taste. It is read from their own clothes, and anything they did choose comes first.
    const rated = check(feedback).map((f) => ({ itemIds: f.item_ids, rating: f.rating as 1 | -1 }));
    const seen = learnTaste(check(owned).map((g) => ({ id: g.id, wearCount: g.wear_count, colours: [...g.clothing_colours].sort((a, b) => a.position - b.position), tags: g.clothing_tag_relations.flatMap((t) => (t.clothing_tags ? [t.clothing_tags.name] : [])) })), rated);
    const palette = ((m.colour?.palette ?? []) as { hex: string; role?: string }[]).map((c) => c.hex);
    const picked = Object.fromEntries(m.prefs.aesthetics.map((a) => [a, 0.7])), told = (m.style?.aesthetics ?? {}) as Record<string, number>, learned = Object.values(told).some((v) => v > 0) || m.prefs.aesthetics.length ? told : (seen.aesthetics as Record<string, number>);
    const merged = Object.fromEntries([...new Set([...Object.keys(picked), ...Object.keys(learned)])].map((k) => [k, Math.max(picked[k] ?? 0, learned[k] ?? 0)]));
    const prefs: StylePrefs = { ...EMPTY_PREFS, aesthetics: merged, favouriteColours: m.prefs.favourite_colours.length ? m.prefs.favourite_colours : seen.colours, dislikedColours: m.prefs.disliked_colours, avoidMaterials: m.prefs.avoid_materials, preferredFit: m.prefs.preferred_fit, palette, avoidRepeatDays: m.prefs.avoid_repeat_days, monthlyBudget: m.prefs.monthly_budget, weights: m.prefs.scoring_weights as StylePrefs["weights"] };
    return { prefs, verdicts: check(verdicts).map((v): Verdict => ({ a: v.item_a, b: v.item_b, verdict: v.verdict as 1 | -1 })), feedback: rated };
  }

  const shop = {
    list: async () => check(await sb.from("shopping_candidates").select("*").order("created_at", { ascending: false }).limit(100)),
    save: async (c: Omit<Insert<"shopping_candidates">, "owner_id">) => check(await sb.from("shopping_candidates").insert({ ...c, owner_id: await uid() }).select("id").single()).id,
    decide: async (id: string, status: "skipped" | "considering") => check(await sb.from("shopping_candidates").update({ status, decided_at: new Date().toISOString() }).eq("id", id).select("id").single()),
    /** Only a confirmed purchase turns into an owned item. */
    confirm: async (id: string) => check(await sb.rpc("confirm_purchase", { candidate: id })),
    remove: async (id: string, imagePath?: string | null) => { check(await sb.from("shopping_candidates").delete().eq("id", id).select("id")); if (imagePath) await sb.storage.from("shopping-images").remove([imagePath]); },
    saveComparison: async (ids: string[], result: unknown) => check(await sb.from("purchase_comparisons").insert({ owner_id: await uid(), candidate_ids: ids, result: j(result) }).select("id").single()),
    savePlan: async (request: string, budget: number | null, plan: unknown, currency = "INR") => check(await sb.from("shopping_recommendations").insert({ owner_id: await uid(), request, budget, currency, plan: j(plan) }).select("id").single()),
    saveGaps: async (report: unknown) => check(await sb.from("wardrobe_gap_reports").insert({ owner_id: await uid(), report: j(report) }).select("id").single()),
    wishlist: async () => check(await sb.from("wishlists").select("*").order("priority").order("created_at", { ascending: false })),
    wish: async (w: Omit<Insert<"wishlists">, "owner_id">) => check(await sb.from("wishlists").insert({ ...w, owner_id: await uid() }).select("id").single()),
    unwish: async (id: string) => check(await sb.from("wishlists").delete().eq("id", id).select("id")),
  };
  const travel = {
    list: async () => check(await sb.from("travel_plans").select("*, packing_items(*)").order("starts_on", { ascending: false })),
    async save(t: Omit<Insert<"travel_plans">, "owner_id">, packing: { item_id?: string | null; label: string }[]) {
      const { id } = check(await sb.from("travel_plans").insert({ ...t, owner_id: await uid() }).select("id").single());
      if (packing.length) check(await sb.from("packing_items").insert(packing.map((p, i) => ({ ...p, plan_id: id, position: i }))).select("id"));
      return id;
    },
    pack: async (id: string, packed: boolean) => check(await sb.from("packing_items").update({ packed }).eq("id", id).select("id").single()),
    remove: async (id: string) => check(await sb.from("travel_plans").delete().eq("id", id).select("id")),
  };
  const chat = {
    list: async () => check(await sb.from("ai_conversations").select("*").order("updated_at", { ascending: false }).limit(50)),
    messages: async (id: string) => check(await sb.from("ai_messages").select("*").eq("conversation_id", id).order("created_at")),
    start: async (title: string) => check(await sb.from("ai_conversations").insert({ owner_id: await uid(), title: title.slice(0, 80) }).select("id").single()).id,
    async add(conversation_id: string, role: "user" | "assistant", content: string, cards?: unknown) { check(await sb.from("ai_messages").insert({ conversation_id, role, content, cards: j(cards ?? null) }).select("id").single()); await sb.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversation_id); },
    remove: async (id: string) => check(await sb.from("ai_conversations").delete().eq("id", id).select("id")),
  };
  const social = {
    wardrobes: async () => check(await sb.from("wardrobes").select("*").order("created_at")),
    addWardrobe: async (name: string, kind: string) => check(await sb.from("wardrobes").insert({ owner_id: await uid(), name, kind }).select("id").single()).id,
    removeWardrobe: async (id: string) => check(await sb.from("wardrobes").delete().eq("id", id).eq("is_default", false).select("id")),
    invitations: async () => check(await sb.from("sharing_invitations").select("*").order("created_at", { ascending: false })),
    invite: async (t: { wardrobe_id?: string; outfit_id?: string; label?: string }) => check(await sb.from("sharing_invitations").insert({ ...t, owner_id: await uid() }).select("token").single()).token,
    revoke: async (id: string) => check(await sb.from("sharing_invitations").delete().eq("id", id).select("id")),
    accept: async (token: string) => check(await sb.rpc("accept_invitation", { invite_token: token })) as { wardrobe_id: string | null; outfit_id: string | null },
    leave: async (wardrobe_id: string) => check(await sb.from("wardrobe_members").delete().eq("wardrobe_id", wardrobe_id).eq("user_id", await uid()).select("user_id")),
    collections: async () => check(await sb.from("collections").select("*, collection_items(item_id)").order("created_at")),
    addCollection: async (name: string, ids: string[]) => { const { id } = check(await sb.from("collections").insert({ owner_id: await uid(), name }).select("id").single()); if (ids.length) check(await sb.from("collection_items").insert(ids.map((item_id) => ({ collection_id: id, item_id }))).select("item_id")); return id; },
    addToCollection: async (collection_id: string, ids: string[]) => check(await sb.from("collection_items").upsert(ids.map((item_id) => ({ collection_id, item_id }))).select("item_id")),
    removeCollection: async (id: string) => check(await sb.from("collections").delete().eq("id", id).select("id")),
    challenges: async () => ({ all: check(await sb.from("challenges").select("*").order("days")), mine: check(await sb.from("challenge_participants").select("*").order("created_at", { ascending: false })) }),
    join: async (challenge_id: string, started_on: string) => check(await sb.from("challenge_participants").insert({ owner_id: await uid(), challenge_id, started_on }).select("id").single()),
    quit: async (id: string) => check(await sb.from("challenge_participants").update({ status: "abandoned" }).eq("id", id).select("id").single()),
    notifications: async () => check(await sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(100)),
    read: async (ids: string[]) => check(await sb.from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids).select("id")),
    ticket: async (subject: string, message: string) => check(await sb.from("support_tickets").insert({ owner_id: await uid(), subject, message }).select("id").single()),
    tickets: async () => check(await sb.from("support_tickets").select("*").eq("owner_id", await uid()).order("created_at", { ascending: false })),
    device: async (push_token: string, platform: "ios" | "android") => check(await sb.from("user_devices").upsert({ owner_id: await uid(), push_token, platform }, { onConflict: "push_token" }).select("id")),
  };
  const services = {
    weather: (where: { city?: string | null; latitude?: number | null; longitude?: number | null }) => fn<Forecast>("weather", { city: where.city ?? undefined, latitude: where.latitude ?? undefined, longitude: where.longitude ?? undefined }),
    aiStatus: () => fn<{ providers: string[]; cutout: boolean }>("ai", { action: "status" }),
    cutout: (image: { mime: string; data: string }) => fn<{ mime: string; data: string }>("ai", { action: "cutout", images: [image] }),
    vision: <T>(action: string, images: { mime: string; data: string }[]) => fn<T>("ai", { action, images }),
    stylist: (turns: Turn[], context: string, language: string) => fn<{ text: string; toolCalls: ToolCall[] }>("ai", { action: "stylist", turns, context, language }),
    /** Outfits on one saved photo. The photo lives in private storage until its owner deletes it. */
    tryOn: {
      status: () => fn<{ configured: boolean; supported: string[] }>("try-on", { action: "status" }),
      async photo() { const me = await uid(), files = check(await sb.storage.from("profile-images").list(`${me}/on-me`, { limit: 1, sortBy: { column: "created_at", order: "desc" } })); return files[0] ? `${me}/on-me/${files[0].name}` : null; },
      /** A new photo replaces the old one, together with the pictures made from it. */
      async savePhoto(file: Upload) { await fn("try-on", { action: "forget", keep_consent: true }); return await upload("profile-images", file, "image/webp", "on-me/"); },
      /** An outfit that was already made for this photo comes back without being counted again. */
      create: (b: { photo_path: string; groups: string[][]; images: { mime: string; data: string }[]; size: [number, number] }) => fn<Row<"virtual_try_on_jobs">>("try-on", { action: "create", ...b }),
      forget: () => fn<{ ok: true }>("try-on", { action: "forget" }),
    },
    billing: { status: () => fn<{ razorpay: boolean; stripe: boolean }>("billing", { action: "status" }), checkout: (plan: string, provider: "razorpay" | "stripe") => fn<{ provider: string; url?: string; key_id?: string; subscription_id?: string; name?: string }>("billing", { action: "checkout", plan, provider }), cancel: () => fn<{ ok: true }>("billing", { action: "cancel" }) },
    plans: async () => check(await sb.from("plans").select("*").order("sort")),
    subscription: async () => check(await sb.from("subscriptions").select("*").single()),
    entitlements: async () => check(await sb.rpc("my_entitlements")) as unknown as Entitlements,
    /** Counts one round of outfit generation against the plan before the engine runs. */
    async meterOutfits() { const r = check(await sb.rpc("consume_usage", { metric: "outfits" })) as { allowed: boolean; limit: number }; if (!r.allowed) throw new ApiError("LIMIT_REACHED", `You have used today's ${r.limit} rounds of new looks. They reset at midnight UTC.`); },
  };
  const files = {
    upload, remove: async (bucket: string, paths: string[]) => { check(await sb.storage.from(bucket).remove(paths)); },
    async sign(bucket: string, paths: string[]): Promise<Record<string, string>> {
      const out: Record<string, string> = {};
      for (let i = 0; i < paths.length; i += 200) check(await sb.storage.from(bucket).createSignedUrls(paths.slice(i, i + 200), 3600)).forEach((r) => { if (r.path && r.signedUrl) out[r.path] = r.signedUrl; });
      return out;
    },
  };
  const verdict = async (a: string, b: string, v: 1 | -1) => { const [x, y] = [a, b].sort(); check(await sb.from("clothing_compatibility").upsert({ owner_id: await uid(), item_a: x, item_b: y, verdict: v }, { onConflict: "item_a,item_b" }).select("item_a")); };
  const snapshot = async (s: unknown) => { await sb.from("wardrobe_analytics").upsert({ owner_id: await uid(), snapshot: j(s) }, { onConflict: "owner_id,captured_on" }); };
  return { sb, uid, items, outfits, calendar, me, styling, refreshStyle, shop, travel, chat, social, services, files, verdict, snapshot };
}
export type Api = ReturnType<typeof createApi>;
