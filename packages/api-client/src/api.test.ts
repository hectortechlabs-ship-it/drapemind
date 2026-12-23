import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { check, timedFetch, toItem, type ItemRow } from "./api";
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const hang = () => vi.stubGlobal("fetch", (_: string, init: RequestInit) => new Promise((_ok, no) => init.signal!.addEventListener("abort", () => no(new DOMException("aborted", "AbortError")))));

test("a request that never answers ends with a clear message", async () => {
  hang(); const r = timedFetch("https://x.test/rest/v1/items").catch((e: Error) => e.message); await vi.advanceTimersByTimeAsync(20_001); expect(await r).toMatch(/did not answer in time/);
});
test("photos and AI get longer before giving up", async () => {
  hang(); let ended = false; const r = timedFetch("https://x.test/functions/v1/ai").catch(() => { ended = true; }); await vi.advanceTimersByTimeAsync(60_000); expect(ended).toBe(false); await vi.advanceTimersByTimeAsync(41_000); await r; expect(ended).toBe(true);
});
test("cancelling on purpose is not reported as a slow server", async () => {
  hang(); const c = new AbortController(), r = timedFetch("https://x.test/rest/v1/items", { signal: c.signal }).catch((e: Error) => e.name); c.abort(); expect(await r).toBe("AbortError");
});
test("database errors become plain sentences, and a timeout never claims nothing changed", () => {
  const say = (message: string) => { try { check({ data: null, error: { message } }); return ""; } catch (e) { return (e as Error).message; } };
  expect(say("ITEM_LIMIT_REACHED")).toMatch(/wardrobe is full/); expect(say("TypeError: Failed to fetch")).toMatch(/offline/); expect(say("Error: The server did not answer in time. Check your connection, then try again.")).not.toMatch(/Nothing was changed/);
});
test("a database row becomes a garment with its main colour first", () => {
  const g = toItem({ id: "1", name: "Shirt", category: "shirt", clothing_colours: [{ hex: "#fff", name: "White", is_primary: false, position: 1 }, { hex: "#000", name: "Black", is_primary: true, position: 0 }], clothing_images: [], clothing_tag_relations: [{ clothing_tags: { name: "work" } }, { clothing_tags: null }] } as unknown as ItemRow);
  expect(g.colours.map((c) => c.name)).toEqual(["Black", "White"]); expect(g.tags).toEqual(["work"]);
});
