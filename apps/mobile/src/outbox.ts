import type { ItemInput } from "@drapemind/validation";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { photosOf, type Draft } from "./intake";
import { api } from "./supabase";

type Waiting = { owner: string; input: ItemInput; photo: string; cutout: string | null; confidence: number | null };
const dir = () => { const d = new Directory(Paths.document, "outbox"); if (!d.exists) d.create({ intermediates: true }); return d; };
const files = () => (Platform.OS === "web" ? [] : dir().list().filter((f): f is File => f instanceof File && f.name.endsWith(".json")));
export const send = async (d: Pick<Draft, "photo" | "cutout" | "confidence"> | null, input: ItemInput) => api.items.create(input, d ? await photosOf(d) : [], { ai_confidence: d?.confidence ?? null, user_verified: true });
/** Keeps a finished piece on the phone until there is a connection again. */
export async function queue(d: Draft | null, input: ItemInput) {
  if (Platform.OS === "web" || !d) throw new Error("You are offline. Try again when you are connected.");
  const f = new File(dir(), `${Date.now()}.json`); f.create(); f.write(JSON.stringify({ owner: await api.uid(), input, photo: d.photo, cutout: d.cutout, confidence: d.confidence } satisfies Waiting));
}
export const waiting = () => files().length;
let running = false;
/** Sends what is waiting for the signed-in person. Whatever fails stays for the next attempt. */
export async function flush(): Promise<number> {
  if (running) return 0; running = true; let sent = 0;
  try { const me = await api.uid(); for (const f of files()) { const w = JSON.parse(await f.text()) as Waiting; if (w.owner !== me) continue; await send(w, w.input); f.delete(); sent++; } } catch { /* still offline, or the plan is full: kept for later */ } finally { running = false; }
  return sent;
}
export const clearOutbox = () => files().forEach((f) => f.delete());
