import { createContext, createElement, useContext, useMemo, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { Locale } from "@drapemind/shared-types";
import { EMPTY_PREFS, type EngineContext } from "@drapemind/recommendation-engine";
import type { Api, Item } from "./api";

const ApiContext = createContext<Api | null>(null);
export const ApiProvider = ({ api, children }: { api: Api; children: ReactNode }) => createElement(ApiContext.Provider, { value: api }, children);
export function useApi() { const a = useContext(ApiContext); if (!a) throw new Error("ApiProvider is missing"); return a; }

const MIN = 60_000;
export const useWardrobe = () => { const api = useApi(); return useQuery({ queryKey: ["items"], queryFn: api.items.list, staleTime: 5 * MIN }); };
const EMPTY: Item[] = [];
export const useItems = () => useWardrobe().data ?? EMPTY;
export const useMe = () => { const api = useApi(); return useQuery({ queryKey: ["me"], queryFn: api.me.load, staleTime: 5 * MIN }); };
export const useLocale = () => (useMe().data?.profile.locale ?? "en") as Locale;
export const FALLBACK: EngineContext = { prefs: EMPTY_PREFS };
export const useStyling = () => { const api = useApi(); return useQuery({ queryKey: ["styling"], queryFn: api.styling, staleTime: 5 * MIN }).data ?? FALLBACK; };
/** For code that acts right after a tap: waits for data that is still loading, so an unloaded wardrobe is never taken for an empty one. */
export const useLoaded = () => {
  const api = useApi(), qc = useQueryClient();
  return async () => {
    const [items, ctx, me] = await Promise.all([qc.ensureQueryData({ queryKey: ["items"], queryFn: api.items.list }), qc.ensureQueryData({ queryKey: ["styling"], queryFn: api.styling }), qc.ensureQueryData({ queryKey: ["me"], queryFn: api.me.load })]);
    return { items, ctx, me };
  };
};
export const useOutfits = () => { const api = useApi(); return useQuery({ queryKey: ["outfits"], queryFn: api.outfits.list, staleTime: MIN }); };
export const useEntitlements = () => { const api = useApi(); return useQuery({ queryKey: ["entitlements"], queryFn: api.services.entitlements, staleTime: MIN }); };
export const useAiStatus = () => { const api = useApi(); return useQuery({ queryKey: ["ai-status"], queryFn: api.services.aiStatus, staleTime: 30 * MIN, retry: 1 }); };
export const useForecast = () => { const api = useApi(), p = useMe().data?.profile; return useQuery({ queryKey: ["weather", p?.city, p?.latitude], enabled: !!(p?.city || p?.latitude), staleTime: 30 * MIN, retry: 1, queryFn: () => api.services.weather({ city: p!.city, latitude: p!.latitude, longitude: p!.longitude }) }); };
/** Signed URLs for a private bucket, renewed before they expire. */
export function useSigned(bucket: string, paths: (string | null | undefined)[]) {
  const api = useApi(), list = useMemo(() => [...new Set(paths.filter((p): p is string => !!p))].sort(), [paths]);
  return useQuery({ queryKey: ["signed", bucket, list], enabled: list.length > 0, queryFn: () => api.files.sign(bucket, list), staleTime: 45 * MIN, refetchInterval: 50 * MIN, placeholderData: (prev) => prev }).data ?? {};
}
export const pathOf = (i: Item, kind: "thumbnail" | "cutout" | "original") => i.row?.clothing_images.find((g) => g.kind === kind)?.path;
export const useThumbs = () => { const items = useItems(); const paths = useMemo(() => items.map((i) => pathOf(i, "thumbnail")), [items]); return useSigned("wardrobe-thumbnails", paths); };
/** A mutation that refreshes the named queries when it succeeds. */
export function useAction<A, R>(run: (a: A) => Promise<R>, refresh: QueryKey[] = [], o: { onSuccess?: (r: R, a: A) => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: run, onError: o.onError, onSuccess: async (r, a) => { await Promise.all(refresh.map((queryKey) => qc.invalidateQueries({ queryKey }))); o.onSuccess?.(r, a); } });
}
