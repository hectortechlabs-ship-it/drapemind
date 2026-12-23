import { useAction, useApi, useItems, useLocale, useOutfits } from "@drapemind/api-client";
import { OCCASION_LABELS, type Occasion } from "@drapemind/shared-types";
import { translator } from "@drapemind/utilities";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Board } from "@/garment";
import { Look, useRebuild } from "@/look";
import { Btn, Empty, fail, Loading, Problem, say, Screen, T } from "@/ui";
export default function Saved() {
  const q = useOutfits(), items = useItems(), t = translator(useLocale()), api = useApi(), rebuild = useRebuild(), [open, setOpen] = useState<string | null>(null), row = q.data?.find((o) => o.id === open), request = { occasion: (row?.occasion ?? "casual") as Occasion }, look = row && rebuild(row.outfit_items.map((i) => i.item_id), request);
  const remove = useAction((id: string) => api.outfits.remove(id), [["outfits"], ["calendar"]], { onSuccess: () => { setOpen(null); say("Removed. Your clothes stay."); }, onError: fail });
  if (row && look) return <Screen back={false} title={row.name} action={<Btn kind="quiet" onPress={() => setOpen(null)}>All looks</Btn>}><Look key={row.id} outfit={look} request={request} savedId={row.id} /><Btn kind="quiet" className="mt-8 self-start" busy={remove.isPending} onPress={() => remove.mutate(row.id)}>Delete this look</Btn></Screen>;
  return <Screen title={t("saved")}>{q.isPending ? <Loading /> : q.isError && !q.data ? <Problem error={q.error} retry={() => void q.refetch()} /> : !q.data?.length ? <Empty title="Nothing saved yet" action={<Btn onPress={() => router.push("/looks")}>{t("makeLooks")}</Btn>}>Save a look and it waits for you here.</Empty> : <View className="flex-row flex-wrap justify-between">{q.data.map((o) => { const g = o.outfit_items.flatMap((i) => items.find((x) => x.id === i.item_id) ?? []); return g.length > 0 && <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={o.name} onPress={() => setOpen(o.id)} className="mb-6 w-[48%]"><Board still items={g} /><T numberOfLines={2} className="mt-2 text-[15px]">{o.name}</T>{o.occasion && <T className="text-sm text-muted">{OCCASION_LABELS[o.occasion as Occasion]}</T>}</Pressable>; })}</View>}</Screen>;
}
