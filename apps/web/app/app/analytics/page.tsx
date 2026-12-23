"use client";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi, useItems, useLocale, useMe, useStyling, type Item } from "@drapemind/api-client";
import { analyse, analyseGaps, declutter, PALETTE } from "@drapemind/recommendation-engine";
import { CATEGORIES, type Category, type Currency, type Garment } from "@drapemind/shared-types";
import { capital, money, plural, showDay, translator } from "@drapemind/utilities";
import { Bars, Columns } from "@/components/charts";
import { Piece, usePieceUrl } from "@/components/garment";
import { Meter } from "@/components/outfit";
import { Button, ButtonLink, Empty, Notice, PageHead, Skeleton } from "@/components/ui";
import { fail, say } from "@/lib/store";

const ROUTE = { donate: "Give away", resell: "Sell", repair: "Mend", restyle: "Restyle first", recycle: "Recycle" };
export default function Insights() {
  const api = useApi(), items = useItems(), ctx = useStyling(), locale = useLocale(), t = translator(locale), url = usePieceUrl(), cur = (useMe().data?.profile.currency ?? "INR") as Currency, q = useQuery({ queryKey: ["wears"], queryFn: () => api.calendar.wears() });
  const gaps = useMemo(() => (items.length ? analyseGaps(items, ctx) : null), [items, ctx]), mixed = new Set(items.filter((g) => g.price !== null).map((g) => g.currency)).size > 1;
  // Prices in other currencies are left out of the totals rather than converted at a guessed rate.
  const own = useMemo(() => items.map((g) => (g.currency === cur ? g : { ...g, price: null })), [items, cur]);
  const a = useMemo(() => (gaps && q.data ? analyse(own, q.data.map((w) => ({ itemId: w.item_id, date: w.worn_on, outfitId: w.outfit_id })), gaps) : null), [own, q.data, gaps]);
  const out = useMemo(() => (gaps ? declutter(items, gaps, Object.fromEntries(items.map((g) => [g.id, g.row.condition]))) : []), [items, gaps]);
  const archive = useAction((id: string) => api.items.patch([id], { status: "archived" }), [["items"]], { onSuccess: () => say("Archived. Its history is kept."), onError: fail });
  useEffect(() => { if (a && a.total) void api.snapshot({ total: a.total, value: a.value, health: a.health.score, utilisation: a.utilisation, looks: gaps?.outfits }); }, [a?.total, a?.health.score]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!items.length) return <><PageHead title={t("analytics")} /><Empty title={t("emptyWardrobe")} action={<ButtonLink href="/app/wardrobe/add">{t("addClothes")}</ButtonLink>}>{t("emptyWardrobeHint")}</Empty></>;
  if (!a) return <Skeleton className="h-96" />;
  const Row = ({ title, xs, note }: { title: string; xs: Garment[]; note: (g: Garment) => string }) => xs.length > 0 && <section className="mt-14"><h2 className="mb-4 text-3xl">{title}</h2><ul className="scroller flex gap-6 overflow-x-auto">{xs.map((g) => <li key={g.id} className="w-28 shrink-0 text-sm"><Link href={`/app/wardrobe/${g.id}`}><Piece item={g} url={url(g)} className="h-32 w-full" /><span className="mt-1.5 block truncate">{g.name}</span><span className="text-muted">{note(g)}</span></Link></li>)}</ul></section>;
  return <><PageHead title={t("analytics")}>What you own, what you wear, and the distance between the two.</PageHead>
    <section className="grid gap-12 border-y border-line py-10 lg:grid-cols-[auto_1fr]"><div><p className="font-serif text-[8rem] leading-[.8] tabular-nums">{a.health.score}</p><p className="mt-4 text-muted">Wardrobe health, out of 100</p></div><div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">{a.health.parts.map((p) => <Meter key={p.key} label={p.label} value={p.value} note={p.note} />)}</div></section>
    <dl className="grid grid-cols-2 gap-x-8 lg:grid-cols-4">{[[String(a.total), "pieces"], [a.pricedCount ? money(a.value, cur) : "No prices", a.pricedCount ? `paid for ${plural(a.pricedCount, "piece")}` : "add them for cost per wear"], [`${Math.round(a.utilisation * 100)}%`, "worn in the last 90 days"], [String(a.diversity), "different looks worn"]].map(([v, l]) => <div key={l} className="border-b border-line py-6"><dd className="font-serif text-4xl tabular-nums">{v}</dd><dt className="text-muted">{l}</dt></div>)}</dl>{mixed && <div className="mt-4"><Notice>Totals count only prices in {cur}.</Notice></div>}
    <div className="mt-14 grid gap-14 lg:grid-cols-2"><section><h2 className="mb-5 text-3xl">Colours you own</h2><Bars data={a.colours} swatch={(l) => PALETTE.find((p) => p.name === l)?.hex} /></section>{a.byCategory.length > 0 && <section><h2 className="mb-5 text-3xl">Where the money went</h2><Bars data={a.byCategory.slice(0, 8).map(([k, v]) => [CATEGORIES[k as Category].label, v])} format={(n) => money(n, cur)} /></section>}<section><h2 className="mb-5 text-3xl">Pieces per season</h2><Bars data={a.seasons.map(([s, n]) => [capital(s), n])} /></section>{a.months.length > 1 && <section><h2 className="mb-3 text-3xl">Spending by month</h2><Columns label="Spending on clothes by month" format={(n) => money(n, cur)} data={a.months.map(([m, v]) => [showDay(m + "-01", locale, { month: "short", year: "2-digit" }), v])} /></section>}</div>
    <Row title="Your favourites, by the numbers" xs={a.mostWorn} note={(g) => plural(g.wearCount, "wear")} /><Row title="Best value so far" xs={a.costPerWear.slice(0, 8).map((x) => x.item)} note={(g) => `${money(g.price! / g.wearCount, g.currency)} a wear`} /><Row title="Never worn" xs={a.unworn.slice(0, 12)} note={(g) => (g.price ? money(g.price, g.currency) : "Give it a day out")} />
    <section className="mt-16"><h2 className="text-3xl">Worth letting go?</h2><p className="mt-2 max-w-prose text-muted">Suggestions only. Nothing leaves your wardrobe unless you do it.</p>{out.length ? <ul className="mt-5 divide-y divide-line border-y border-line">{out.slice(0, 12).map(({ item, route, why }) => <li key={item.id} className="flex flex-wrap items-center gap-4 py-3"><Piece item={item} url={url(item as Item)} className="size-14" /><div className="min-w-48 flex-1"><p>{item.name}</p><p className="text-sm text-muted">{why}</p></div><span className="font-serif text-xl">{ROUTE[route]}</span>{route === "restyle" ? <ButtonLink size="sm" kind="line" href={`/app/outfits?mode=rescue&item=${item.id}`}>Rescue it</ButtonLink> : <Button size="sm" kind="line" onClick={() => archive.mutate(item.id)}>Archive</Button>}</li>)}</ul> : <p className="mt-4">Nothing. Every piece is earning its place.</p>}</section></>;
}
