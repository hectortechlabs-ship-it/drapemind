import { useEntitlements, useItems, useLocale, useWardrobe } from "@drapemind/api-client";
import { slotOf } from "@drapemind/recommendation-engine";
import { STATUS_LABELS, type Slot } from "@drapemind/shared-types";
import { plural, translator } from "@drapemind/utilities";
import { router } from "expo-router";
import { Heart } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Dot, Piece, usePiece } from "@/garment";
import { waiting } from "@/outbox";
import { useTheme } from "@/theme";
import { Btn, Chip, Empty, H, Loading, Note, Problem, T } from "@/ui";

const FILTERS: [string, string, (s: Slot) => boolean][] = [["all", "All", () => true], ["top", "Tops", (s) => s === "top"], ["bottom", "Bottoms", (s) => s === "bottom"], ["layer", "Layers", (s) => s === "layer"], ["full", "Dresses and sets", (s) => ["onepiece", "set", "drape"].includes(s)], ["footwear", "Shoes", (s) => s === "footwear"], ["accessory", "Accessories", (s) => s === "accessory"]];
export default function Wardrobe() {
  const q = useWardrobe(), items = useItems(), t = translator(useLocale()), { c } = useTheme(), piece = usePiece(), limit = useEntitlements().data?.limits.items, [text, setText] = useState(""), [f, setF] = useState("all"), [ready, setReady] = useState(false), queued = waiting();
  const list = useMemo(() => { const test = FILTERS.find(([k]) => k === f)![2], words = text.toLowerCase().split(/\s+/).filter(Boolean); return items.filter((g) => g.status !== "archived" && test(slotOf(g)) && (!ready || g.status === "available") && words.every((w) => `${g.name} ${g.category} ${g.brand ?? ""} ${g.tags.join(" ")} ${g.colours.map((x) => x.name).join(" ")}`.toLowerCase().includes(w))); }, [items, f, text, ready]);
  return <SafeAreaView className="flex-1 bg-bg" edges={["top"]}><FlatList data={list} keyExtractor={(g) => g.id} numColumns={2} columnWrapperClassName="gap-4 px-5" contentContainerClassName="pb-28" initialNumToRender={8} windowSize={7} removeClippedSubviews keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.gold} />}
    ListHeaderComponent={<View className="px-5 pt-5"><View className="flex-row items-end justify-between"><H className="text-[40px] leading-[44px]">{t("wardrobe")}</H><T className="text-muted">{plural(items.length, "piece")}{limit ? ` of ${limit}` : ""}</T></View>{queued > 0 && <Note>{plural(queued, "piece")} waiting for a connection.</Note>}{q.isError && items.length > 0 && <Note tone="rose">You are looking at the copy on this phone. It will update when you are back online.</Note>}
      <TextInput accessibilityLabel={t("search")} value={text} onChangeText={setText} placeholder={t("search")} placeholderTextColor={c.muted} className="mt-5 min-h-12 border border-ink/25 bg-surface px-3 font-sans text-base text-ink" /><ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 my-4" contentContainerClassName="gap-2 px-5"><Chip on={ready} onPress={() => setReady(!ready)}>{t("available")}</Chip>{FILTERS.map(([k, l]) => <Chip key={k} on={f === k} onPress={() => setF(k)}>{l}</Chip>)}</ScrollView></View>}
    ListEmptyComponent={<View className="px-5">{q.isPending ? <Loading /> : q.isError ? <Problem error={q.error} retry={() => void q.refetch()} /> : items.length ? <Empty title="Nothing matches">Try fewer words or another filter.</Empty> : <Empty title={t("emptyWardrobe")} action={<Btn onPress={() => router.push("/add")}>{t("addClothes")}</Btn>}>{t("emptyWardrobeHint")}</Empty>}</View>}
    renderItem={({ item: g }) => <Pressable accessibilityRole="button" accessibilityLabel={`${g.name}, ${STATUS_LABELS[g.status]}`} onPress={() => router.push(`/item/${g.id}`)} className="mb-6 max-w-[48%] flex-1 active:opacity-70"><View className={`border-t-2 border-gold bg-panel/40 px-4 pb-3 ${g.status === "available" ? "" : "opacity-60"}`}><View className="h-4 w-px self-center bg-gold" /><Piece item={g} {...piece(g)} className="h-40" /></View><View className="mt-2 flex-row items-center gap-2"><Dot hex={g.colours[0]?.hex ?? "#808285"} size={11} /><T numberOfLines={1} className="flex-1 text-[15px]">{g.name}</T>{g.favourite && <Heart size={14} color={c.roseInk} fill={c.roseInk} />}</View><T className="text-sm text-muted">{g.status === "available" ? (g.wearCount ? `Worn ${plural(g.wearCount, "time")}` : t("neverWorn")) : STATUS_LABELS[g.status]}</T></Pressable>} /></SafeAreaView>;
}
