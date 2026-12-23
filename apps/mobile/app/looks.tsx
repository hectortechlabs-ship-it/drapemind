import { dayWeather, useAction, useApi, useForecast, useItems, useLocale, useStyling } from "@drapemind/api-client";
import { generateOutfits } from "@drapemind/recommendation-engine";
import { MOODS, OCCASIONS, OCCASION_LABELS, type Mood, type Occasion, type OutfitRequest } from "@drapemind/shared-types";
import { localDay, plural, translator } from "@drapemind/utilities";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Pick } from "@/form";
import { Look } from "@/look";
import { Btn, Chip, Chips, Empty, fail, Field, Note, Screen, T, Toggle } from "@/ui";

export default function Looks() {
  const include = useLocalSearchParams<{ include?: string }>().include, api = useApi(), items = useItems(), ctx = useStyling(), forecast = useForecast().data, t = translator(useLocale()), must = items.find((g) => g.id === include);
  const [occasion, setOccasion] = useState<Occasion>("casual"), [mood, setMood] = useState<Mood[]>([]), [extra, setExtra] = useState(true), [shift, setShift] = useState(0), [at, setAt] = useState(0);
  const make = useAction(async (formalityShift: number) => { const request: OutfitRequest = { occasion, mood: mood[0] ?? null, accessories: extra, include: must ? [must.id] : [], date: localDay(), weather: dayWeather(forecast, localDay()), formalityShift, count: 6 }; await api.services.meterOutfits(); const r = generateOutfits(items, request, ctx); if (r.outfits.length) void api.outfits.record(request, r.outfits); return { ...r, request }; }, [["entitlements"]], { onSuccess: () => setAt(0), onError: fail }), r = make.data, o = r?.outfits[Math.min(at, r.outfits.length - 1)];
  const go = (n: number) => { setShift(n); make.mutate(n); };
  return <Screen title={t("outfits")} note={must ? `Built around your ${must.name.toLowerCase()}` : "Tell us where you are going."}><Pick label={t("occasion")} value={occasion} options={OCCASIONS} labels={OCCASION_LABELS} onChange={setOccasion} /><Field label={t("mood")}><Chips one options={MOODS} value={mood} onChange={(m) => setMood(m[0] === mood[0] ? [] : m)} /></Field><Toggle label={t("addAccessories")} value={extra} onChange={setExtra} /><Btn className="mt-3" busy={make.isPending} onPress={() => go(0)}>{r ? t("regenerate") : t("makeLooks")}</Btn>
    {r && <View className="mt-10">{o ? <><T className="mb-3 text-sm text-muted">{plural(r.considered, "combination")} weighed, {plural(r.outfits.length, "look")} kept</T>{r.outfits.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5" contentContainerClassName="gap-2">{r.outfits.map((x, i) => <Chip key={x.key} on={i === at} onPress={() => setAt(i)}>{`Look ${i + 1}, ${x.score}`}</Chip>)}</ScrollView>}<Look key={o.key} outfit={o} request={r.request} /><View className="mt-4 flex-row gap-3"><Btn kind="line" className="flex-1" onPress={() => go(shift + 1)}>{t("moreFormal")}</Btn><Btn kind="line" className="flex-1" onPress={() => go(shift - 1)}>{t("moreCasual")}</Btn></View></> : <Empty title="No full look for this" action={<Btn onPress={() => router.push("/add")}>{t("addClothes")}</Btn>}>{r.missing.length ? `You are missing: ${r.missing.join(", ")}.` : "Nothing available suits this well enough."}</Empty>}</View>}{!items.length && <Note>{t("emptyWardrobeHint")}</Note>}</Screen>;
}
