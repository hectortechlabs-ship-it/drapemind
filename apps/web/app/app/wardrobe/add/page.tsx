"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useAiStatus, useApi, useEntitlements, useItems, useMe } from "@drapemind/api-client";
import { colourName } from "@drapemind/recommendation-engine";
import { blankItem, receipt, type ItemInput } from "@drapemind/validation";
import { careFor, money, plural } from "@drapemind/utilities";
import { useQuery } from "@tanstack/react-query";
import { ItemForm } from "@/components/item-form";
import { PhotoInput, Reveal } from "@/components/photo-input";
import { Button, Notice, PageHead, Skeleton, Switch, cn } from "@/components/ui";
import { useIntake, type Draft } from "@/lib/intake";
import { decode, draw, toBase64, toBlob } from "@/lib/images";
import { fail, say, useUi } from "@/lib/store";

type Mode = "photo" | "manual" | "receipt";
export default function Add() {
  const api = useApi(), router = useRouter(), me = useMe().data, items = useItems(), plan = useEntitlements().data, [mode, setMode] = useState<Mode>("photo"), { deviceAi, setDeviceAi } = useUi(), intake = useIntake(), ai = useAiStatus();
  const consents = useQuery({ queryKey: ["consents"], queryFn: api.me.consents }).data ?? {}, allow = useAction((v: boolean) => api.me.consent("ai_photo_processing", v), [["consents"]], { onError: fail });
  const currency = me?.profile.currency as ItemInput["currency"], refresh = [["items"], ["entitlements"]];
  const manual = useAction((v: ItemInput) => api.items.create(v, [], { user_verified: true }), refresh, { onSuccess: (id) => { say("On the rail."); router.push(`/app/wardrobe/${id}`); }, onError: fail });
  const left = plan ? plan.limits.items - items.length : null;
  return <><PageHead title="Add clothes">Lay each piece flat on a plain surface in daylight. Location data is stripped before anything is saved.</PageHead>
    {left !== null && left <= 10 && <div className="mb-6"><Notice>{left > 0 ? `Room for ${plural(left, "more piece", "more pieces")} on the ${plan!.name} plan.` : `Your ${plan!.name} plan holds ${plan!.limits.items} pieces and is full.`} <Link className="underline underline-offset-4" href="/app/subscription">See plans</Link></Notice></div>}
    <div role="tablist" className="mb-6 flex gap-6 border-b border-line">{([["photo", "Photos"], ["manual", "By hand"], ["receipt", "Receipt"]] as const).map(([m, l]) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("-mb-px min-h-11 border-b-2", mode === m ? "border-ink" : "border-transparent text-muted hover:text-ink")}>{l}</button>)}</div>
    {mode === "manual" && <div className="max-w-3xl"><ItemForm initial={{ currency }} submit="Add to wardrobe" busy={manual.isPending} onSubmit={(v) => manual.mutate(v)} /></div>}
    {mode === "receipt" && <Receipt />}
    {mode === "photo" && <><div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]"><PhotoInput multiple scanning={intake.drafts.some((d) => d.busy)} onFiles={(f) => void intake.add(f)} hint="Up to 30 photos at a time. One photo can hold several pieces when photo recognition is on." />
      <div className="divide-y divide-line border-y border-line">{ai.data?.providers.length ? <Switch label="Recognise clothes in my photos" hint="Sends a reduced copy to our AI provider for this one task. It is not used for training." checked={!!consents.ai_photo_processing} onCheckedChange={(v) => allow.mutate(v)} /> : <><p className="py-3 text-sm text-muted">Cloud photo recognition is not set up on this site yet. Colours are still read on your device, and you choose the type.</p><Switch label="Recognise on this device" hint="Downloads a model of about 150 MB once. Suggests the type and spots duplicates, and nothing leaves your device." checked={deviceAi} onCheckedChange={setDeviceAi} /></>}</div></div>
      <div className="mt-12 space-y-16">{intake.drafts.map((d) => <Card key={d.id} d={d} currency={currency} intake={intake} />)}</div></>}
  </>;
}
function Card({ d, intake, currency }: { d: Draft; intake: ReturnType<typeof useIntake>; currency: ItemInput["currency"] }) {
  const items = useItems(), save = useAction((v: ItemInput) => intake.save(d, { ...v, care_instructions: v.care_instructions }), [["items"], ["entitlements"]], { onSuccess: () => { say("On the rail."); intake.drop(d.id); }, onError: fail }), twins = (d.twins ?? []).flatMap((i) => items.find((g) => g.id === i) ?? []);
  return <section className="grid gap-8 border-t border-line pt-8 md:grid-cols-[18rem_1fr]"><div>{d.cutoutUrl && d.photoUrl ? <Reveal before={d.photoUrl} after={d.cutoutUrl} alt="Your garment with the background removed" /> : d.photoUrl ? <img src={d.photoUrl} alt="Your photo" className="w-full" /> : <Skeleton className="aspect-square" />}
      {d.stage && <p aria-live="polite" className="mt-3 text-sm text-muted">{d.stage}</p>}{!d.busy && d.photo && !d.cutout && <div className="mt-3"><p className="text-sm text-muted">The background is too busy for a quick cutout. The photo will be used as it is, or you can run the full model here (about 115 MB, once).</p><Button size="sm" kind="line" className="mt-2" onClick={() => void intake.deepCut(d)}>Remove background</Button></div>}{!d.busy && d.cutout && <Button size="sm" kind="quiet" className="mt-2 px-0" onClick={() => intake.patch(d.id, { cutout: undefined, cutoutUrl: undefined })}>Use the original photo instead</Button>}</div>
    <div>{d.error && <div className="mb-5"><Notice tone="rose">{d.error}</Notice></div>}{!d.busy && (d.confidence ?? 1) < 0.6 && <div className="mb-5"><Notice>We are not sure about this one. Please check the type and colours.</Notice></div>}{d.guess && <p className="mb-5 text-sm text-muted">It looks like {d.guess.toLowerCase()}, but only the label can say. Fill in the material if you know it.{careFor(d.guess) ? "" : ""}</p>}{twins.length > 0 && <div className="mb-5"><Notice tone="rose">This looks very like {twins.map((g) => g.name).join(" and ")}, which you already have.</Notice></div>}
      {d.busy ? <div className="space-y-4"><Skeleton className="h-11" /><Skeleton className="h-24" /><Skeleton className="h-11 w-1/2" /></div> : <ItemForm initial={{ ...d.initial, currency }} submit="Add to wardrobe" busy={save.isPending} onSubmit={(v) => save.mutate(v)} extra={<Button kind="quiet" onClick={() => intake.drop(d.id)}>Discard</Button>} />}</div></section>;
}
function Receipt() {
  const api = useApi(), ai = useAiStatus(), [busy, setBusy] = useState(false), [r, setR] = useState<ReturnType<typeof receipt.parse> | null>(null), [keep, setKeep] = useState<number[]>([]);
  const read = async (f: File) => { setBusy(true); try { await api.me.consent("ai_photo_processing", true); const x = receipt.parse(await api.services.vision("receipt", [await toBase64(await toBlob(draw(await decode(f), 1600), 0.85))])); setR(x); setKeep(x.items.map((_, i) => i)); if (!x.items.length) say("No clothes found on that receipt."); } catch (e) { fail(e); } finally { setBusy(false); } };
  const add = useAction(async () => { for (const i of keep) { const x = r!.items[i], n = x.name.toLowerCase(), guess = ["black", "white", "navy", "blue", "grey", "beige", "green", "red", "brown", "pink"].find((c) => n.includes(c)); const hex = { black: "#111111", white: "#FFFFFF", navy: "#1D2A44", blue: "#2B62B4", grey: "#808285", beige: "#D9C5A3", green: "#2F8A4C", red: "#C4262E", brown: "#6B4428", pink: "#EFA6BD" }[guess ?? "grey"]!; await api.items.create(blankItem({ name: x.name, category: x.category, brand: x.brand || null, purchase_price: x.price, currency: r!.currency, purchase_date: /^\d{4}-\d{2}-\d{2}$/.test(r!.date) ? r!.date : null, purchase_location: r!.store || null, colours: [{ hex, name: colourName(hex) }] })); } }, [["items"], ["entitlements"]], { onSuccess: () => { say("Added. Open each piece to set its colour and photo."); setR(null); }, onError: fail });
  if (!ai.data?.providers.length) return <Notice>Reading receipts needs the AI service, which is not set up on this site yet. You can still add pieces by hand.</Notice>;
  return <div className="max-w-2xl"><PhotoInput scanning={busy} onFiles={([f]) => void read(f)} hint="The receipt is read once by our AI provider and not stored." />{!!r?.items.length && <><ul className="mt-8 divide-y divide-line border-y border-line">{r.items.map((x, i) => <li key={i}><label className="flex min-h-14 items-center gap-4"><input type="checkbox" className="size-5 accent-[var(--ink)]" checked={keep.includes(i)} onChange={() => setKeep(keep.includes(i) ? keep.filter((k) => k !== i) : [...keep, i])} /><span className="flex-1">{x.name}</span>{x.price !== null && <span className="tabular-nums">{money(x.price, r.currency)}</span>}</label></li>)}</ul><Button className="mt-5" busy={add.isPending} disabled={!keep.length} onClick={() => add.mutate(undefined)}>Add {plural(keep.length, "piece")}</Button></>}</div>;
}
