import { z } from "zod";
import { CATEGORY_KEYS, CURRENCIES, FITS, OCCASIONS, PATTERNS, SEASONS, STATUSES } from "@drapemind/shared-types";

const text = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const amount = z.preprocess((v) => (v === "" || v === undefined ? null : v), z.coerce.number().min(0).max(1e9).nullable());
const date = z.preprocess((v) => v || null, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable());
export const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #1D2A44");
export const colour = z.object({ hex, name: z.string().max(40) });

export const credentials = z.object({ email: z.email("Enter a valid email address"), password: z.string().min(8, "Use at least 8 characters").max(72) });
export const signUp = credentials.extend({ name: z.string().trim().min(1, "What should we call you?").max(80) });

export const itemInput = z.object({
  name: z.string().trim().min(1, "Give it a name").max(120), category: z.enum(CATEGORY_KEYS), subcategory: text(60), brand: text(60),
  colours: z.array(colour).min(1, "Pick at least one colour").max(5), pattern: z.enum(PATTERNS), material: text(60), fit: z.enum(FITS).nullish().transform((v) => v ?? null), size: text(20),
  seasons: z.array(z.enum(SEASONS)), occasions: z.array(z.enum(OCCASIONS)), formality: z.number().int().min(1).max(5), warmth: z.number().int().min(1).max(5), tags: z.array(z.string().trim().min(1).max(40)).max(12),
  purchase_date: date, purchase_price: amount, currency: z.enum(CURRENCIES), purchase_location: text(80),
  condition: z.enum(["new", "excellent", "good", "fair", "worn_out"]), status: z.enum(STATUSES), care_instructions: text(1000), notes: text(1000), wardrobe_id: z.uuid().nullish(),
});
export type ItemInput = z.output<typeof itemInput>;
export const blankItem = (x: Partial<ItemInput> = {}): ItemInput => ({ name: "", category: "shirt", subcategory: null, brand: null, colours: [{ hex: "#F7F5EF", name: "Ivory" }], pattern: "solid", material: null, fit: "regular", size: null, seasons: [], occasions: [], formality: 2, warmth: 2, tags: [], purchase_date: null, purchase_price: null, currency: "INR", purchase_location: null, condition: "good", status: "available", care_instructions: null, notes: null, ...x });

export const candidateInput = itemInput.pick({ name: true, category: true, colours: true, pattern: true, material: true, fit: true, formality: true, warmth: true, seasons: true, occasions: true, tags: true, brand: true })
  .extend({ price: amount, currency: z.enum(CURRENCIES), source_url: z.preprocess((v) => v || null, z.url({ protocol: /^https?$/ }).nullable()) });
export type CandidateInput = z.output<typeof candidateInput>;

export const eventInput = z.object({ title: z.string().trim().min(1, "Name the event").max(120), starts_on: z.iso.date(), occasion: z.enum(OCCASIONS).nullish(), group_label: text(60), people: z.array(z.string()).default([]), avoid_repeat: z.boolean().default(true), notes: text(500) });
export const tripInput = z.object({ destination: z.string().trim().min(2, "Where to?").max(80), starts_on: z.iso.date(), ends_on: z.iso.date(), purpose: z.enum(OCCASIONS), activities: z.array(z.enum(OCCASIONS)), laundry_available: z.boolean(), max_items: z.number().int().min(3).max(60).nullable() })
  .refine((t) => t.ends_on >= t.starts_on, { path: ["ends_on"], message: "Ends before it starts" }).refine((t) => Date.parse(t.ends_on) - Date.parse(t.starts_on) <= 29 * 864e5, { path: ["ends_on"], message: "Plan up to 30 days at a time" });
export const ticketInput = z.object({ subject: z.string().trim().min(3).max(160), message: z.string().trim().min(5).max(4000) });

// ───────────── AI output: never trusted, always coerced into range ─────────────
const level = z.number().transform((n) => Math.min(5, Math.max(1, Math.round(n)))).catch(2);
const each = <T extends z.ZodType>(s: T) => z.array(z.unknown()).catch([]).transform((xs) => xs.flatMap((x) => { const r = s.safeParse(x); return r.success ? [r.data as z.output<T>] : []; }));
export const detected = z.object({
  name: z.string().min(1).max(120).catch("New piece"), category: z.enum(CATEGORY_KEYS), colours: each(z.object({ hex, name: z.string().max(40), proportion: z.number().min(0).max(1).catch(0) })),
  pattern: z.enum(PATTERNS).catch("solid"), material_guess: z.string().max(60).catch("").transform((m) => (/unknown/i.test(m) ? "" : m)), fit: z.enum(FITS).nullable().catch(null), formality: level, warmth: level,
  seasons: each(z.enum(SEASONS)), occasions: each(z.enum(OCCASIONS)), style_tags: each(z.string().max(40)), confidence: z.number().min(0).max(1).catch(0.4),
  box: z.tuple([z.number(), z.number(), z.number(), z.number()]).nullable().catch(null),
});
export type Detected = z.output<typeof detected>;
export const detection = z.object({ items: each(detected), mood: z.string().optional() });
export const colourReading = z.object({ usable: z.boolean(), undertone: z.enum(["warm", "cool", "neutral", "olive"]), contrast: z.enum(["low", "medium", "high"]), confidence: z.number().min(0).max(1).catch(0.4), lighting_note: z.string().catch(""), seasonal: z.string().catch(""), colours: each(z.object({ hex, name: z.string(), role: z.enum(["best", "neutral", "accent", "alternative"]) })), metals: each(z.string()) });
export const receipt = z.object({ items: each(z.object({ name: z.string(), category: z.enum(CATEGORY_KEYS), price: z.number().nullable().catch(null), brand: z.string().catch("") })), currency: z.enum(CURRENCIES).catch("INR"), date: z.string().catch(""), store: z.string().catch("") });
export const careLabel = z.object({ readable: z.boolean(), instructions: each(z.string()), material: z.string().catch("") });
