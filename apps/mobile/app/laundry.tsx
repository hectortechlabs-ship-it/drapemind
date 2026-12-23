import { useAction, useApi, useItems, useLocale } from "@drapemind/api-client";
import { STATUS_LABELS, type ItemStatus } from "@drapemind/shared-types";
import { careFor, plural, translator } from "@drapemind/utilities";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Piece, usePiece } from "@/garment";
import { useTheme } from "@/theme";
import { Btn, cx, Empty, fail, H, say, Screen, T } from "@/ui";
const FLOW: [ItemStatus, ItemStatus, string][] = [["needs_washing", "washing", "Start the wash"], ["washing", "drying", "Hang to dry"], ["drying", "ironing", "To the iron"], ["ironing", "available", "Back on the rail"], ["dry_cleaner", "available", "Collected"], ["repair", "available", "Repaired"], ["worn", "needs_washing", "Needs washing"]];
export default function Laundry() {
  const api = useApi(), items = useItems(), t = translator(useLocale()), piece = usePiece(), { c } = useTheme(), [on, setOn] = useState<string[]>([]), move = useAction((v: { ids: string[]; to: ItemStatus }) => api.items.setStatus(v.ids, v.to), [["items"]], { onSuccess: (n, v) => { setOn([]); say(`${plural(n, "piece")}: ${STATUS_LABELS[v.to].toLowerCase()}.`); }, onError: fail });
  const groups = FLOW.map(([s, to, label]) => ({ s, to, label, list: items.filter((g) => g.status === s) })).filter((g) => g.list.length);
  return <Screen title={t("laundry")} note="Tick pieces to move them together, or move a whole group.">{!groups.length ? <Empty title="Everything is clean">Pieces come here by themselves after enough wears.</Empty> : groups.map((g) => { const picked = g.list.filter((x) => on.includes(x.id)).map((x) => x.id), ids = picked.length ? picked : g.list.map((x) => x.id); return <View key={g.s} className="mb-10"><H className="text-2xl">{STATUS_LABELS[g.s]}</H>{g.list.map((x) => { const sel = on.includes(x.id); return <Pressable key={x.id} accessibilityRole="checkbox" accessibilityState={{ checked: sel }} accessibilityLabel={x.name} onPress={() => setOn(sel ? on.filter((i) => i !== x.id) : [...on, x.id])} className="min-h-16 flex-row items-center gap-3 border-b border-line"><View className={cx("size-6 items-center justify-center border", sel ? "border-ink bg-ink" : "border-ink/40")}>{sel && <Check color={c.bg} size={16} />}</View><Piece item={x} {...piece(x)} className="size-12" /><View className="flex-1"><T>{x.name}</T><T numberOfLines={1} className="text-sm text-muted">{x.row.care_instructions ?? careFor(x.material) ?? "Check the label"}</T></View></Pressable>; })}<Btn kind="line" className="mt-3" busy={move.isPending} onPress={() => move.mutate({ ids, to: g.to })}>{`${g.label} (${ids.length})`}</Btn></View>; })}</Screen>;
}
