"use client";
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApi, type Item } from "@drapemind/api-client";
import { generateOutfits, type GenerateResult } from "@drapemind/recommendation-engine";
import type { OutfitRequest } from "@drapemind/shared-types";
import { localDay, plural } from "@drapemind/utilities";
export interface Step { label: string; detail?: string; done: boolean }
/** Runs one round of generation. Each step is reported when that work has really happened, with its real numbers. */
export function useGenerator() {
  const api = useApi(), qc = useQueryClient(), [steps, setSteps] = useState<Step[]>([]), [busy, setBusy] = useState(false), [result, setResult] = useState<(GenerateResult & { request: OutfitRequest }) | null>(null);
  const run = useCallback(async (request: OutfitRequest) => {
    setBusy(true); setResult(null); setSteps([]);
    const begin = (label: string) => setSteps((s) => [...s, { label, done: false }]), end = async (detail?: string) => { setSteps((s) => s.map((x, i) => (i === s.length - 1 ? { ...x, detail, done: true } : x))); await new Promise((r) => setTimeout(r, 90)); };
    try {
      begin("Reading your wardrobe"); const items = await qc.fetchQuery({ queryKey: ["items"], queryFn: api.items.list, staleTime: 0 }); await end(plural(items.length, "piece"));
      begin("Checking what is available"); const free = items.filter((g: Item) => g.status === "available").length; await end(`${free} ready to wear`);
      begin("Recalling your taste"); const ctx = await qc.fetchQuery({ queryKey: ["styling"], queryFn: api.styling, staleTime: 0 }); await end(Object.keys(ctx.prefs.aesthetics)[0] ? Object.entries(ctx.prefs.aesthetics).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0][0] : "no preferences yet");
      await api.services.meterOutfits(); void qc.invalidateQueries({ queryKey: ["entitlements"] });
      begin("Matching colours and shapes"); const r = generateOutfits(items, { date: localDay(), ...request }, ctx); await end(plural(r.considered, "combination"));
      begin("Choosing looks that differ"); await end(plural(r.outfits.length, "look"));
      const out = { ...r, request }; setResult(out); if (r.outfits.length) void api.outfits.record(request, r.outfits); return out;
    } finally { setBusy(false); }
  }, [api, qc]);
  return { run, steps, busy, result, setResult };
}
