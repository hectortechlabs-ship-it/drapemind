"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { AESTHETICS, CATEGORIES, CATEGORY_KEYS, CURRENCIES, FITS, OCCASION_LABELS, OCCASIONS, PATTERNS, SEASONS, STATUS_LABELS, STATUSES, type Colour } from "@drapemind/shared-types";
import { colourName, PALETTE, typical } from "@drapemind/recommendation-engine";
import { blankItem, itemInput, type ItemInput } from "@drapemind/validation";
import { useApi } from "@drapemind/api-client";
import { Dot } from "./garment";
import { Button, Chips, cn, Field, Input, Select, Textarea } from "./ui";

export function ColourPicker({ value, onChange, max = 4 }: { value: Colour[]; onChange: (c: Colour[]) => void; max?: number }) {
  const set = (i: number, hex: string) => onChange(value.map((c, n) => (n === i ? { hex: hex.toUpperCase(), name: colourName(hex) } : c)));
  return <div><div className="flex flex-wrap gap-3">{value.map((c, i) => <span key={i} className="flex items-center gap-2 border border-line bg-surface pl-2"><input type="color" aria-label={`${i ? "Second" : "Main"} colour, ${c.name}`} value={c.hex.toLowerCase()} onChange={(e) => set(i, e.target.value)} className="size-7 cursor-pointer border-0 bg-transparent p-0" /><span className="text-sm">{c.name}</span>{value.length > 1 ? <button type="button" aria-label={`Remove ${c.name}`} onClick={() => onChange(value.filter((_, n) => n !== i))} className="grid size-9 place-items-center text-muted hover:text-ink"><X className="size-3.5" /></button> : <span className="w-2" />}</span>)}{value.length < max && <Button kind="line" size="sm" onClick={() => onChange([...value, { hex: "#C7A66B", name: "Gold" }])}><Plus />Colour</Button>}</div>
    <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Common colours">{PALETTE.filter((_, i) => i % 2 === 0 || i < 12).map((p) => <button key={p.name} type="button" title={p.name} aria-label={`Main colour ${p.name}`} onClick={() => onChange([p, ...value.slice(1)])}><Dot hex={p.hex} className={cn("size-6", value[0]?.name === p.name && "ring-2 ring-ink ring-offset-2 ring-offset-bg")} /></button>)}</div></div>;
}
const FORMAL = ["Lounge", "Casual", "Smart", "Formal", "Black tie"], WARM = ["Very light", "Light", "Medium", "Warm", "Heavy"];
export const Scale = ({ label, words, value, onChange }: { label: string; words: string[]; value: number; onChange: (n: number) => void }) => <Field label={`${label}: ${words[value - 1]}`}>{(p) => <input {...p} type="range" min={1} max={5} value={value} aria-valuetext={words[value - 1]} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-full accent-[var(--ink)]" />}</Field>;
export function ItemForm({ initial, onSubmit, submit = "Save", busy, extra }: { initial?: Partial<ItemInput>; onSubmit: (v: ItemInput) => void; submit?: string; busy?: boolean; extra?: React.ReactNode }) {
  const api = useApi(), wardrobes = useQuery({ queryKey: ["wardrobes"], queryFn: api.social.wardrobes }).data ?? [];
  const { register, control, handleSubmit, watch, setValue, getValues, formState: { errors: e } } = useForm<ItemInput>({ resolver: zodResolver(itemInput) as never, defaultValues: blankItem(initial) });
  // A new piece without a name fills itself in from its type and colour. Anything typed by hand is left alone.
  const fresh = !initial?.name, cat = watch("category"), main = watch("colours")[0]?.name, filled = useRef<Partial<ItemInput>>({});
  useEffect(() => {
    if (!fresh) return; const next: Partial<ItemInput> = { ...typical(cat), name: `${main ?? ""} ${CATEGORIES[cat].label.toLowerCase()}`.trim() }, blank = blankItem(initial);
    for (const k of ["name", "formality", "warmth", "tags"] as const) if (String(getValues(k)) === String(filled.current[k] ?? blank[k])) { setValue(k, next[k]!); filled.current[k] = next[k] as never; }
  }, [cat, main]); // eslint-disable-line react-hooks/exhaustive-deps
  return <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
    <div className="grid gap-5 sm:grid-cols-2"><Field label="Name" error={e.name?.message}>{(p) => <Input {...p} placeholder="Navy striped shirt" {...register("name")} />}</Field><Field label="Type">{(p) => <Select {...p} {...register("category")} options={CATEGORY_KEYS.map((c) => [c, CATEGORIES[c].label] as const)} />}</Field></div>
    <Field label="Colours, main one first" error={e.colours?.message}>{() => <Controller control={control} name="colours" render={({ field }) => <ColourPicker value={field.value} onChange={field.onChange} />} />}</Field>
    <details className="border-t border-line pt-4"><summary className="min-h-11 cursor-pointer py-2">More details (optional)</summary><div className="mt-4 space-y-6"><p className="text-sm text-muted">We fill these in for you. Change one only if it is wrong.</p>
    <div className="grid gap-5 sm:grid-cols-3"><Field label="Pattern">{(p) => <Select {...p} {...register("pattern")} options={PATTERNS} />}</Field><Field label="Fit">{(p) => <Select {...p} empty="Not set" {...register("fit", { setValueAs: (v) => v || null })} options={FITS} />}</Field><Field label="Material">{(p) => <Input {...p} placeholder="Check the label" {...register("material")} />}</Field></div>
    <div className="grid gap-5 sm:grid-cols-2"><Controller control={control} name="formality" render={({ field }) => <Scale label="Formality" words={FORMAL} value={field.value} onChange={field.onChange} />} /><Controller control={control} name="warmth" render={({ field }) => <Scale label="Warmth" words={WARM} value={field.value} onChange={field.onChange} />} /></div>
    <Field label="Style">{() => <Controller control={control} name="tags" render={({ field }) => <Chips options={AESTHETICS} value={field.value as never} onChange={field.onChange} />} />}</Field>
    <Field label="Good for">{() => <Controller control={control} name="occasions" render={({ field }) => <Chips options={OCCASIONS} labels={OCCASION_LABELS} value={field.value} onChange={field.onChange} />} />}</Field>
    <Field label="Seasons" hint="Leave empty for all year">{() => <Controller control={control} name="seasons" render={({ field }) => <Chips options={SEASONS} value={field.value} onChange={field.onChange} />} />}</Field>
    <div className="grid gap-5 sm:grid-cols-3">
      <Field label="Price paid" error={e.purchase_price?.message}>{(p) => <Input {...p} inputMode="decimal" {...register("purchase_price")} />}</Field><Field label="Currency">{(p) => <Select {...p} {...register("currency")} options={CURRENCIES.map((c) => [c, c] as const)} />}</Field><Field label="Bought on">{(p) => <Input {...p} type="date" {...register("purchase_date")} />}</Field>
      <Field label="Bought from">{(p) => <Input {...p} {...register("purchase_location")} />}</Field><Field label="Brand">{(p) => <Input {...p} {...register("brand")} />}</Field><Field label="Size">{(p) => <Input {...p} {...register("size")} />}</Field>
      <Field label="Condition">{(p) => <Select {...p} {...register("condition")} options={["new", "excellent", "good", "fair", "worn_out"]} />}</Field><Field label="Status">{(p) => <Select {...p} {...register("status")} options={STATUSES.map((s) => [s, STATUS_LABELS[s]] as const)} />}</Field>{wardrobes.length > 1 && <Field label="Kept in">{(p) => <Select {...p} {...register("wardrobe_id")} options={wardrobes.map((w) => [w.id, w.name] as const)} />}</Field>}
      <Field label="Care instructions" className="sm:col-span-3">{(p) => <Textarea {...p} {...register("care_instructions")} />}</Field><Field label="Notes" className="sm:col-span-3">{(p) => <Textarea {...p} {...register("notes")} />}</Field></div></div></details>
    <div className="flex flex-wrap gap-3"><Button type="submit" busy={busy}>{submit}</Button>{extra}</div></form>;
}
