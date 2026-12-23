import { DECISIONS, type PurchaseReport } from "@drapemind/recommendation-engine";
import { OCCASION_LABELS, type Garment } from "@drapemind/shared-types";
import { money, plural } from "@drapemind/utilities";
import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { Art, Board, Dot, Piece, usePiece } from "./garment";
import { useItems } from "@drapemind/api-client";
import { Btn, cx, H, Meter, T } from "./ui";

export function Report({ g, r, photo, children }: { g: Garment; r: PurchaseReport; photo?: string | null; children: ReactNode }) {
  const items = useItems(), piece = usePiece(), d = DECISIONS[r.decision], [more, setMore] = useState(false), of = (ids: string[]) => ids.flatMap((i) => (i === g.id ? g : items.find((x) => x.id === i) ?? []));
  const strip = (title: string, ids: string[]) => ids.length > 0 && <View className="mt-8"><H className="mb-3 text-2xl">{title}</H><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">{of(ids).map((x) => <View key={x.id} className="w-24"><Piece item={x} {...piece(x)} className="h-28" /><T numberOfLines={2} className="mt-1 text-sm">{x.name}</T></View>)}</ScrollView></View>;
  return <View><View className="h-56 bg-panel/50 p-4">{photo ? <Image source={{ uri: photo }} contentFit="contain" style={{ flex: 1 }} accessibilityLabel={g.name} /> : <Art g={g} />}</View>
    <View className="mt-6 flex-row items-end gap-4"><T accessibilityLabel={`Score ${r.score} out of 100`} className="font-serif text-7xl leading-[80px]">{r.score}</T><View className="flex-1 pb-3"><H className={cx("text-2xl leading-7", { yes: "text-sage-ink", maybe: "text-gold-ink", no: "text-rose-ink" }[d.tone])}>{d.label}</H></View></View><T className="text-lg">{r.reason}</T><T className="mt-1 text-muted">{plural(r.unlocks, "new look")} on top of {r.before}{r.costPerWear ? `, about ${money(r.costPerWear.value, g.currency)} a wear` : ""}.</T>
    <View className="mt-6 gap-3">{children}</View>{strip("Close to what you own", r.similar.slice(0, 6).map((s) => s.id))}{strip("Goes with", r.compatible.slice(0, 10).map((s) => s.id))}
    {r.looks.length > 0 && <View className="mt-8"><H className="mb-3 text-2xl">What you could wear</H><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">{r.looks.slice(0, 5).map((l) => <View key={l.ids.join()} className="w-56"><Board still items={of(l.ids)} /><T className="mt-2 text-sm text-muted">{OCCASION_LABELS[l.occasion]}</T></View>)}</ScrollView></View>}
    {r.alternativeColours.length > 0 && <View className="mt-8"><H className="mb-3 text-2xl">A better colour for you</H>{r.alternativeColours.map((c) => <View key={c.hex} className="min-h-11 flex-row items-center gap-3 border-b border-line"><Dot hex={c.hex} size={22} /><T className="flex-1">{c.name}</T><T className="text-muted">{plural(c.unlocks, "new look")}</T></View>)}</View>}
    <Btn kind="quiet" className="mt-6 self-start" onPress={() => setMore(!more)}>{more ? "Hide the scoring" : "How it scored"}</Btn>{more && r.factors.map((f) => <View key={f.key}><Meter label={f.label} value={f.value} /><T className="-mt-2 mb-4 text-sm text-muted">{f.note}</T></View>)}</View>;
}
