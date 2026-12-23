import { useQuery } from "@tanstack/react-query";
import { dayWeather, useAction, useApi, useForecast, useItems, useLocale, useMe, useOutfits, useStyling, useWardrobe } from "@drapemind/api-client";
import { generateOutfits } from "@drapemind/recommendation-engine";
import type { Occasion, OutfitRequest } from "@drapemind/shared-types";
import { addDays, localDay, plural, showDay, translator, weatherLabel } from "@drapemind/utilities";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Piece, usePiece } from "@/garment";
import { Look, useRebuild } from "@/look";
import { Btn, Empty, fail, H, Loading, Problem, say, Screen, T } from "@/ui";

export default function Today() {
  const api = useApi(), q = useWardrobe(), items = useItems(), me = useMe().data, ctx = useStyling(), locale = useLocale(), t = translator(locale), today = localDay(), forecast = useForecast().data, saved = useOutfits().data ?? [], piece = usePiece(), rebuild = useRebuild(), [skip, setSkip] = useState(0);
  const plan = useQuery({ queryKey: ["calendar", today, addDays(today, 7)], queryFn: () => api.calendar.range(today, addDays(today, 7)) }).data?.find((x) => x.planned_on === today && x.status !== "skipped"), events = useQuery({ queryKey: ["events"], queryFn: api.calendar.events }).data ?? [];
  const event = events.find((e) => e.starts_on === today), row = saved.find((o) => o.id === plan?.outfit_id), weather = dayWeather(forecast, today), hour = new Date().getHours(), samples = useAction(api.items.loadSamples, [["items"]], { onSuccess: () => say("Sample pieces added."), onError: fail });
  const request: OutfitRequest = { occasion: (row?.occasion ?? event?.occasion ?? "casual") as Occasion, date: today, weather, accessories: true };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const look = useMemo(() => { const mine = row && rebuild(row.outfit_items.map((i) => i.item_id), request); if (mine) return mine; const all = generateOutfits(items, { ...request, count: 5 }, ctx).outfits; return all[skip % Math.max(1, all.length)] ?? null; }, [items, ctx, row?.id, skip, weather?.temperature, request.occasion]);
  if (q.isPending) return <Screen back={false}><Loading /></Screen>; if (q.isError && !items.length) return <Screen back={false}><Problem error={q.error} retry={() => void q.refetch()} /></Screen>;
  const name = me?.profile.display_name?.split(" ")[0], wash = items.filter((g) => g.status === "needs_washing").length, recent = items.filter((g) => g.lastWornOn).sort((a, b) => b.lastWornOn!.localeCompare(a.lastWornOn!)).slice(0, 8);
  return <Screen back={false} title={`${t(hour < 12 ? "goodMorning" : hour < 17 ? "goodAfternoon" : "goodEvening")}${name ? `, ${name}` : ""}`} note={`${showDay(today, locale)}${forecast ? `. ${Math.round(forecast.current.temperature)}°C, ${weatherLabel(forecast.current.code).toLowerCase()}` : ""}`} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
    {!items.length ? <Empty title={t("emptyWardrobe")} action={<><Btn onPress={() => router.push("/add")}>{t("addClothes")}</Btn><Btn kind="line" busy={samples.isPending} onPress={() => samples.mutate(undefined)}>Try it with a sample wardrobe</Btn></>}>{t("emptyWardrobeHint")} Two tops, two bottoms and one pair of shoes are enough to begin.</Empty>
      : look ? <><View className="mb-3 flex-row items-center justify-between"><T className="text-muted">{row ? "Planned for today" : event ? `For ${event.title}` : t("todaysLook")}</T>{!row && <Btn kind="quiet" onPress={() => setSkip(skip + 1)}>{t("another")}</Btn>}</View><Look key={look.key} outfit={look} request={request} savedId={row?.id} /></>
        : <Empty title="Not quite enough to dress you yet" action={<Btn onPress={() => router.push("/add")}>{t("addClothes")}</Btn>}>A look needs a top, a bottom and shoes that are clean and available.</Empty>}
    {items.length > 0 && <View className="mt-10 gap-3"><Btn kind="line" onPress={() => router.push("/looks")}>Dress for something else</Btn><Btn kind="gold" onPress={() => router.push("/add?mode=shop")}>{t("checkPurchase")}</Btn>{wash > 0 && <Pressable accessibilityRole="button" onPress={() => router.push("/laundry")} className="border-l-2 border-gold py-2 pl-4"><T>{plural(wash, "piece")} to wash. <T className="underline">Sort the laundry</T></T></Pressable>}</View>}
    {recent.length > 0 && <View className="mt-10"><H className="mb-4 text-2xl">Recently worn</H><ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 border-t-2 border-gold" contentContainerClassName="gap-4 px-5">{recent.map((g) => <Pressable key={g.id} accessibilityRole="button" onPress={() => router.push(`/item/${g.id}`)} className="w-28"><View className="h-4 w-px self-center bg-gold" /><Piece item={g} {...piece(g)} className="h-32" /><T numberOfLines={1} className="mt-1 text-sm">{g.name}</T></Pressable>)}</ScrollView></View>}</Screen>;
}
