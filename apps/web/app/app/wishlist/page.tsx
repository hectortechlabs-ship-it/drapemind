"use client";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi, useItems, useStyling } from "@drapemind/api-client";
import { asCandidate } from "@drapemind/ai";
import { ARCHETYPES, colourName, evaluatePurchase, DECISIONS, RETAILERS } from "@drapemind/recommendation-engine";
import type { Category, Currency } from "@drapemind/shared-types";
import { money, showDay } from "@drapemind/utilities";
import { GarmentArt } from "@/components/garment";
import { ButtonLink, Empty, PageHead, Problem, Skeleton } from "@/components/ui";
import { fail, say } from "@/lib/store";
export default function Wishlist() {
  const api = useApi(), items = useItems(), ctx = useStyling(), q = useQuery({ queryKey: ["wishlist"], queryFn: api.shop.wishlist }), remove = useAction((id: string) => api.shop.unwish(id), [["wishlist"]], { onSuccess: () => say("Removed."), onError: fail });
  const rows = useMemo(() => (q.data ?? []).map((w) => { const hex = w.colour_hex ?? "#808285", c = (w.category ?? "accessory") as Category, a = ARCHETYPES.find((x) => x.category === c), g = asCandidate({ name: w.name, category: c, colours: [{ hex, name: colourName(hex) }], pattern: "solid", formality: a?.formality ?? 2, warmth: a?.warmth ?? 2, tags: a?.tags, price: w.target_price, currency: w.currency as Currency }, w.id); return { w, g, r: items.length >= 4 ? evaluatePurchase(g, items, ctx) : null }; }), [q.data, items, ctx]);
  if (q.isPending) return <Skeleton className="h-80" />; if (q.isError) return <Problem error={q.error} retry={() => q.refetch()} />;
  return <><PageHead title="Wishlist">Wants keep better here than in a basket. Each one is scored again as your wardrobe changes.</PageHead>{!rows.length ? <Empty title="Nothing on your list" action={<ButtonLink kind="line" href="/app/gaps">See wardrobe gaps</ButtonLink>}>That may be the best possible wishlist.</Empty> : <ul className="divide-y divide-line border-y border-line">{rows.map(({ w, g, r }) => <li key={w.id} className="grid grid-cols-[5rem_1fr_auto] items-center gap-5 py-5"><GarmentArt g={g} className="h-24" /><div><h2 className="text-xl">{w.name}</h2><p className="text-muted">{r ? `${DECISIONS[r.decision].label}. ${r.reason}` : w.reason}</p><p className="mt-1 flex flex-wrap gap-x-4 text-sm"><span className="text-muted">Added {showDay(w.created_at)}{w.target_price ? `, spend up to ${money(w.target_price, w.currency as Currency)}` : ""}</span>{RETAILERS.slice(0, 3).map((x) => <a key={x.name} className="underline underline-offset-4" target="_blank" rel="noopener noreferrer" href={x.url(w.name)}>Search {x.name}</a>)}</p></div><div className="text-right">{r && <span className="block font-serif text-3xl tabular-nums">{r.score}</span>}<button className="min-h-11 text-sm text-muted hover:text-ink" onClick={() => remove.mutate(w.id)}>Remove</button></div></li>)}</ul>}</>;
}
