import { useAction, useApi, useLocale } from "@drapemind/api-client";
import type { Category, Currency } from "@drapemind/shared-types";
import { money, translator } from "@drapemind/utilities";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";
import { Art } from "@/garment";
import { Btn, Empty, fail, H, Loading, Problem, Screen, T } from "@/ui";
export default function Wishlist() {
  const api = useApi(), t = translator(useLocale()), q = useQuery({ queryKey: ["wishlist"], queryFn: api.shop.wishlist }), drop = useAction((id: string) => api.shop.unwish(id), [["wishlist"]], { onError: fail });
  return <Screen title={t("wishlist")} note="Things worth waiting for.">{q.isPending ? <Loading /> : q.isError && !q.data ? <Problem error={q.error} retry={() => void q.refetch()} /> : !q.data?.length ? <Empty title="Nothing wanted" action={<Btn onPress={() => router.push("/planner")}>{t("planner")}</Btn>}>A good place to be.</Empty> : q.data.map((w) => <View key={w.id} className="flex-row gap-4 border-b border-line py-4"><View className="h-24 w-20"><Art g={{ category: (w.category ?? "tshirt") as Category, name: w.name, colours: [{ hex: w.colour_hex ?? "#808285", name: "" }], pattern: "solid" }} /></View><View className="flex-1"><H className="text-xl leading-6">{w.name}</H>{w.reason && <T className="text-[15px] text-muted">{w.reason}</T>}{w.target_price !== null && <T className="text-sm">Up to {money(w.target_price, w.currency as Currency)}</T>}<Btn kind="quiet" className="self-start" onPress={() => drop.mutate(w.id)}>Remove</Btn></View></View>)}</Screen>;
}
