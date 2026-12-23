"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi, useForecast, useItems, useLocale, useMe, useOutfits, useStyling, useWardrobe, dayWeather } from "@drapemind/api-client";
import { analyseGaps, generateOutfits, scoreOutfit, explain } from "@drapemind/recommendation-engine";
import type { Occasion, Outfit, OutfitRequest } from "@drapemind/shared-types";
import { addDays, localDay, plural, showDay, translator, weatherLabel } from "@drapemind/utilities";
import { Look } from "@/components/look";
import { Piece, usePieceUrl } from "@/components/garment";
import { Button, ButtonLink, Empty, Problem, Skeleton } from "@/components/ui";
import { fail, say } from "@/lib/store";

export default function Today() {
  const api = useApi(), q = useWardrobe(), items = useItems(), me = useMe().data, ctx = useStyling(), t = translator(useLocale()), locale = useLocale(), today = localDay(), url = usePieceUrl();
  const forecast = useForecast(), outfits = useOutfits().data ?? [], [skip, setSkip] = useState(0);
  const calendar = useQuery({ queryKey: ["calendar", today, addDays(today, 7)], queryFn: () => api.calendar.range(today, addDays(today, 7)) }).data ?? [], events = useQuery({ queryKey: ["events"], queryFn: api.calendar.events }).data ?? [];
  const samples = useAction(api.items.loadSamples, [["items"]], { onSuccess: () => say("Sample pieces added. Remove them any time in Settings."), onError: fail });
  const hour = new Date().getHours(), weather = dayWeather(forecast.data, today), event = events.find((e) => e.starts_on === today);
  const planned = calendar.find((c) => c.planned_on === today && c.status !== "skipped"), row = outfits.find((o) => o.id === planned?.outfit_id);
  const request: OutfitRequest = { occasion: (row?.occasion ?? event?.occasion ?? "casual") as Occasion, date: today, weather, accessories: true };
  const look = useMemo((): Outfit | null => {
    const mine = row ? row.outfit_items.flatMap((i) => items.find((g) => g.id === i.item_id) ?? []) : [];
    if (mine.length) { const s = scoreOutfit(mine, request, ctx); return { key: row!.id, items: mine, ...s, ...explain({ items: mine, scores: s.scores }, request, ctx) }; }
    const all = generateOutfits(items, { ...request, count: 5 }, ctx).outfits; return all[skip % Math.max(1, all.length)] ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ctx, row?.id, skip, weather?.temperature, request.occasion]);
  const gaps = useMemo(() => (items.length >= 5 ? analyseGaps(items, ctx) : null), [items, ctx]);
  if (q.isPending) return <><Skeleton className="h-14 w-72" /><div className="mt-10 grid gap-10 md:grid-cols-2"><Skeleton className="aspect-[5/6]" /><Skeleton className="h-80" /></div></>;
  if (q.isError) return <Problem error={q.error} retry={() => q.refetch()} />;
  const wash = items.filter((g) => g.status === "needs_washing").length, recent = [...items].filter((g) => g.lastWornOn).sort((a, b) => b.lastWornOn!.localeCompare(a.lastWornOn!)).slice(0, 6), soon = events.filter((e) => e.starts_on > today).slice(0, 3), name = me?.profile.display_name?.split(" ")[0];
  return <>
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6"><h1 className="title">{t(hour < 12 ? "goodMorning" : hour < 17 ? "goodAfternoon" : "goodEvening")}{name ? `, ${name}` : ""}</h1>
      <div className="text-right">{forecast.data ? <><p className="font-serif text-2xl">{Math.round(forecast.data.current.temperature)}°C, {weatherLabel(forecast.data.current.code).toLowerCase()}</p><p className="text-muted">{me?.profile.city ?? forecast.data.place}, {showDay(today, locale)}</p></> : <><p className="font-serif text-2xl">{showDay(today, locale, { weekday: "long", day: "numeric", month: "long" })}</p>{me && !me.profile.city ? <Link href="/app/profile" className="text-muted underline underline-offset-4">Add your city for the weather</Link> : forecast.isError ? <p className="text-muted">The forecast is not available right now</p> : null}</>}</div></header>
    {!items.length ? <Empty title={t("emptyWardrobe")} action={<><ButtonLink href="/app/wardrobe/add">{t("addClothes")}</ButtonLink><Button kind="line" busy={samples.isPending} onClick={() => samples.mutate(undefined)}>Try it with a sample wardrobe</Button></>}><p>{t("emptyWardrobeHint")} Two tops, two bottoms and one pair of shoes are enough to begin.</p></Empty>
      : look ? <section aria-label={t("todaysLook")}><div className="mb-5 flex items-center justify-between"><p className="text-muted">{row ? "Planned for today" : event ? `For ${event.title}` : t("todaysLook")}</p>{!row && <Button kind="quiet" onClick={() => setSkip(skip + 1)}>{t("another")}</Button>}</div><Look key={look.key} outfit={look} request={request} savedId={row?.id} /></section>
        : <Empty title="Not quite enough to dress you yet" action={<><ButtonLink href="/app/wardrobe/add">{t("addClothes")}</ButtonLink><ButtonLink kind="line" href="/app/laundry">{t("laundry")}</ButtonLink></>}>A look needs a top, a bottom and shoes that are clean and available{wash ? `. ${plural(wash, "piece")} ${wash === 1 ? "is" : "are"} waiting to be washed` : ""}.</Empty>}
    {!!items.length && <div className="mt-20 grid gap-x-14 gap-y-14 lg:grid-cols-[1.5fr_1fr]">
      <section><h2 className="mb-5 text-3xl">Recently worn</h2>{recent.length ? <ul className="scroller flex gap-5 overflow-x-auto border-t-2 border-gold pt-0">{recent.map((g) => <li key={g.id} className="w-32 shrink-0"><Link href={`/app/wardrobe/${g.id}`} className="hang block"><span className="mx-auto block h-4 w-px bg-gold" /><Piece item={g} url={url(g)} className="h-36 w-full" /><span className="mt-2 block truncate text-sm">{g.name}</span><span className="text-sm text-muted">{showDay(g.lastWornOn!, locale, { day: "numeric", month: "short" })}</span></Link></li>)}</ul> : <p className="text-muted">Tap “{t("wearToday")}” on a look and your history starts here.</p>}
        {gaps && <div className="mt-12 grid gap-px bg-line sm:grid-cols-3">{[[String(gaps.outfits), "looks in your wardrobe", "/app/analytics"], [String(items.filter((g) => !g.wearCount).length), "pieces never worn", "/app/analytics"], [gaps.nothingNeeded ? "0" : String(gaps.suggestions.length), gaps.nothingNeeded ? "things you need to buy" : "ideas worth considering", "/app/gaps"]].map(([n, l, h]) => <Link key={l} href={h} className="bg-bg py-5 pr-5 transition-colors hover:bg-sunken"><span className="block font-serif text-5xl tabular-nums">{n}</span><span className="text-muted">{l}</span></Link>)}</div>}</section>
      <aside className="space-y-10"><section><h2 className="mb-3 text-3xl">Coming up</h2>{soon.length ? <ul className="divide-y divide-line">{soon.map((e) => <li key={e.id} className="flex justify-between gap-4 py-3"><Link href="/app/calendar" className="hover:underline">{e.title}</Link><span className="text-muted">{showDay(e.starts_on, locale)}</span></li>)}</ul> : <p className="text-muted">No events. <Link href="/app/calendar" className="text-ink underline underline-offset-4">Add one</Link> and we will dress you for it.</p>}</section>
        {wash > 0 && <section className="border-l-2 border-gold pl-5"><p>{plural(wash, "piece")} to wash, including {items.find((g) => g.status === "needs_washing")!.name.toLowerCase()}.</p><Link href="/app/laundry" className="underline underline-offset-4">Sort the laundry</Link></section>}
        <section className="bg-ink p-7 text-bg"><h2 className="text-3xl">In a shop?</h2><p className="mt-2 opacity-80">Point your camera at it. We will tell you what it goes with at home.</p><ButtonLink href="/app/shop" kind="gold" className="mt-5">{t("checkPurchase")}</ButtonLink></section></aside></div>}
  </>;
}
