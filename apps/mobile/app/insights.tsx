import { useApi, useItems, useLocale, useMe, useStyling } from "@drapemind/api-client";
import { analyse, analyseGaps } from "@drapemind/recommendation-engine";
import { CATEGORIES, type Category, type Currency, type Garment } from "@drapemind/shared-types";
import { money, plural, translator } from "@drapemind/utilities";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Piece, usePiece } from "@/garment";
import { Empty, H, Meter, Screen, T } from "@/ui";
/** One hue, a label and a value on every bar, so it reads without a legend and without colour. */
const Bars = ({ data, format = String }: { data: [string, number][]; format?: (n: number) => string }) => { const max = Math.max(1, ...data.map(([, v]) => v)); return <View className="gap-3">{data.map(([l, v]) => <View key={l} accessible accessibilityLabel={`${l}: ${format(v)}`}><View className="flex-row justify-between"><T className="text-sm">{l}</T><T className="text-sm text-muted">{format(v)}</T></View><View className="mt-1 h-2.5 rounded-r-[3px] bg-ink/75" style={{ width: `${Math.max(1, (v / max) * 100)}%` }} /></View>)}</View>; };
export default function Insights() {
  const api = useApi(), items = useItems(), ctx = useStyling(), locale = useLocale(), t = translator(locale), cur = (useMe().data?.profile.currency ?? "INR") as Currency, piece = usePiece(), wears = useQuery({ queryKey: ["wears"], queryFn: () => api.calendar.wears() }).data;
  const a = useMemo(() => analyse(items, (wears ?? []).map((w) => ({ itemId: w.item_id, date: w.worn_on, outfitId: w.outfit_id })), analyseGaps(items, ctx)), [items, wears, ctx]);
  const strip = (title: string, list: Garment[], note?: (g: Garment) => string) => list.length > 0 && <View className="mt-10"><H className="mb-3 text-2xl">{title}</H><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">{list.map((g) => <Pressable key={g.id} accessibilityRole="button" onPress={() => router.push(`/item/${g.id}`)} className="w-24"><Piece item={g} {...piece(g)} className="h-28" /><T numberOfLines={2} className="text-sm">{g.name}</T>{note && <T className="text-sm text-muted">{note(g)}</T>}</Pressable>)}</ScrollView></View>;
  if (!items.length) return <Screen title={t("analytics")}><Empty title={t("emptyWardrobe")}>{t("emptyWardrobeHint")}</Empty></Screen>;
  return <Screen title={t("analytics")}><View className="flex-row items-end gap-4"><T accessibilityLabel={`Wardrobe health ${a.health.score} out of 100`} className="font-serif text-7xl leading-[80px]">{a.health.score}</T><T className="flex-1 pb-4 text-muted">Wardrobe health. {plural(a.total, "piece")}, {a.pricedCount ? `${money(a.value, cur, locale)} across the ${a.pricedCount} with a price` : "no prices entered yet"}.</T></View><View className="mt-4">{a.health.parts.map((p) => <View key={p.key}><Meter label={p.label} value={p.value} /><T className="-mt-2 mb-4 text-sm text-muted">{p.note}</T></View>)}</View>
    {strip("Most worn", a.mostWorn, (g) => plural(g.wearCount, "wear"))}{strip("Never worn", a.unworn.slice(0, 10))}{a.costPerWear.length > 0 && strip("Best value", a.costPerWear.slice(0, 8).map((x) => x.item), (g) => `${money(g.price! / g.wearCount, g.currency, locale)} a wear`)}
    <H className="mb-4 mt-10 text-2xl">Your colours</H><Bars data={a.colours} />{a.byCategory.length > 0 && <><H className="mb-4 mt-10 text-2xl">Where the money went</H><Bars data={a.byCategory.slice(0, 8).map(([k, v]) => [CATEGORIES[k as Category].label, v])} format={(n) => money(n, cur, locale)} /></>}</Screen>;
}
