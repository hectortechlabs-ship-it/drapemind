import DateTimePicker from "@react-native-community/datetimepicker";
import { PALETTE } from "@drapemind/recommendation-engine";
import { CATEGORIES, CATEGORY_KEYS, OCCASIONS, OCCASION_LABELS, PATTERNS, type Category, type Colour } from "@drapemind/shared-types";
import { careFor, localDay, showDay } from "@drapemind/utilities";
import { blankItem, itemInput, type ItemInput } from "@drapemind/validation";
import { ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { Dot } from "./garment";
import { useTheme } from "./theme";
import { Btn, Chips, cx, Field, Sheet, T } from "./ui";

export function Pick<K extends string>({ label, value, options, labels, onChange }: { label: string; value: K; options: readonly K[]; labels?: Partial<Record<K, string>>; onChange: (v: K) => void }) {
  const [open, setOpen] = useState(false), { c } = useTheme(), name = (k: K) => labels?.[k] ?? k[0]?.toUpperCase() + k.slice(1);
  return <Field label={label}><Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${name(value)}`} onPress={() => setOpen(true)} className="min-h-12 flex-row items-center justify-between border border-ink/25 bg-surface px-3"><T>{name(value)}</T><ChevronDown size={18} color={c.muted} /></Pressable><Sheet open={open} onClose={() => setOpen(false)} title={label}>{options.map((o) => <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: o === value }} onPress={() => { onChange(o); setOpen(false); }} className="min-h-12 justify-center border-b border-line"><T className={o === value ? "font-medium" : ""}>{name(o)}</T></Pressable>)}</Sheet></Field>;
}
const day = (d: string) => new Date(d + "T12:00:00"), iso = (d: Date) => localDay(d);
export function DateField({ label, value, onChange, min }: { label: string; value: string; onChange: (d: string) => void; min?: string }) {
  const [open, setOpen] = useState(false);
  if (Platform.OS === "web") return <Field label={label} value={value} onChangeText={onChange} placeholder="YYYY-MM-DD" />;
  return <Field label={label}><Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${showDay(value)}`} onPress={() => setOpen(true)} className="min-h-12 justify-center border border-ink/25 bg-surface px-3"><T>{showDay(value)}</T></Pressable>{open && <DateTimePicker value={day(value)} mode="date" minimumDate={min ? day(min) : undefined} onChange={(e, d) => { setOpen(Platform.OS === "ios" && e.type !== "dismissed"); if (d && e.type !== "dismissed") onChange(iso(d)); }} />}</Field>;
}
export const Colours = ({ value, onChange, max = 5 }: { value: Colour[]; onChange: (v: Colour[]) => void; max?: number }) => <View><View className="mb-2 flex-row flex-wrap gap-3">{value.map((x) => <Pressable key={x.hex} accessibilityRole="button" accessibilityLabel={`Remove ${x.name}`} onPress={() => value.length > 1 && onChange(value.filter((y) => y.hex !== x.hex))} className="min-h-11 flex-row items-center gap-2 border border-line bg-surface px-3"><Dot hex={x.hex} size={18} /><T className="text-sm">{x.name}</T></Pressable>)}</View><View className="flex-row flex-wrap gap-1">{PALETTE.map((p) => <Pressable key={p.name} accessibilityRole="button" accessibilityLabel={p.name} className="size-10 items-center justify-center" onPress={() => !value.some((x) => x.hex === p.hex) && onChange(max === 1 ? [p] : [...value, p].slice(-max))}><Dot hex={p.hex} size={28} /></Pressable>)}</View></View>;
export function Scale({ label, words, value, onChange }: { label: string; words: string[]; value: number; onChange: (n: number) => void }) {
  return <Field label={`${label}: ${words[value - 1].toLowerCase()}`}><View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 1, max: 5, now: value, text: words[value - 1] }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => onChange(Math.min(5, Math.max(1, value + (e.nativeEvent.actionName === "increment" ? 1 : -1))))} className="flex-row gap-1">{words.map((w, i) => <Pressable key={w} accessibilityLabel={w} onPress={() => onChange(i + 1)} className="h-11 flex-1 justify-center"><View className={cx("h-1.5", i < value ? "bg-ink" : "bg-line")} /></Pressable>)}</View></Field>;
}
export const FORMAL = ["Lounge", "Casual", "Smart", "Formal", "Black tie"], WARM = ["Very light", "Light", "Medium", "Warm", "Heavy"];
export const catLabels = Object.fromEntries(CATEGORY_KEYS.map((k) => [k, CATEGORIES[k].label])) as Record<Category, string>;
/** One form for owned pieces and for things still in the shop. */
export function ItemForm({ initial, submit, busy, onSubmit, shop, guess }: { initial: Partial<ItemInput>; submit: string; busy?: boolean; onSubmit: (v: ItemInput) => void; shop?: boolean; guess?: string | null }) {
  const [v, setV] = useState(() => { const b = blankItem(initial); return { ...b, name: b.name || `${b.colours[0].name} ${catLabels[b.category].toLowerCase()}` }; }), [named, setNamed] = useState(!!initial.name), [more, setMore] = useState(false), [bad, setBad] = useState<Record<string, string>>({}), [price, setPrice] = useState(initial.purchase_price?.toString() ?? "");
  const set = (x: Partial<ItemInput>) => setV((o) => { const n = { ...o, ...x }; return named || "name" in x ? n : { ...n, name: `${n.colours[0].name} ${catLabels[n.category].toLowerCase()}` }; }), care = careFor(v.material);
  const go = () => { const r = itemInput.safeParse({ ...v, purchase_price: price }); if (r.success) return onSubmit(r.data); setBad(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); };
  return <View><Field label="Name" value={v.name} error={bad.name} onChangeText={(name) => { setNamed(true); set({ name }); }} /><Pick label="Type" value={v.category} options={CATEGORY_KEYS} labels={catLabels} onChange={(category) => set({ category })} /><Field label="Colours, main one first"><Colours value={v.colours} onChange={(colours) => set({ colours })} /></Field>
    <Pick label="Pattern" value={v.pattern} options={PATTERNS} onChange={(pattern) => set({ pattern })} /><Scale label="Formality" words={FORMAL} value={v.formality} onChange={(formality) => set({ formality })} />
    <Field label={shop ? `Price in ${v.currency}` : `What it cost, in ${v.currency}`} error={bad.purchase_price} keyboardType="decimal-pad" value={price} onChangeText={setPrice} placeholder="Optional" />
    {more ? <><Scale label="Warmth" words={WARM} value={v.warmth} onChange={(warmth) => set({ warmth })} /><Field label="Material" hint={guess ? `It looks like ${guess.toLowerCase()}, but a photo cannot tell for sure.` : undefined} value={v.material ?? ""} onChangeText={(material) => set({ material })} />{!shop && care && !v.care_instructions && <Btn kind="quiet" className="-mt-3 mb-4 self-start" onPress={() => set({ care_instructions: care })}>Use general care advice for it</Btn>}<Field label="Brand" value={v.brand ?? ""} onChangeText={(brand) => set({ brand })} /><Field label="Good for"><Chips options={OCCASIONS} labels={OCCASION_LABELS} value={v.occasions} onChange={(occasions) => set({ occasions })} /></Field>{!shop && <><Field label="Care" multiline value={v.care_instructions ?? ""} onChangeText={(care_instructions) => set({ care_instructions })} /><Field label="Notes" multiline value={v.notes ?? ""} onChangeText={(notes) => set({ notes })} /></>}</> : <Btn kind="quiet" className="mb-4 self-start" onPress={() => setMore(true)}>More details</Btn>}
    <Btn busy={busy} onPress={go}>{submit}</Btn></View>;
}
