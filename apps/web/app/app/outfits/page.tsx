"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { dayWeather, useForecast, useItems, useLocale } from "@drapemind/api-client";
import { capsule, PALETTE } from "@drapemind/recommendation-engine";
import { useStyling } from "@drapemind/api-client";
import { AESTHETICS, MOODS, OCCASION_LABELS, OCCASIONS, type Aesthetic, type Mood, type Occasion, type OutfitRequest } from "@drapemind/shared-types";
import { localDay, plural, translator } from "@drapemind/utilities";
import { LookTabs, Steps } from "@/components/look";
import { Dot, Piece, usePieceUrl } from "@/components/garment";
import { Button, ButtonLink, Chip, Chips, cn, Empty, Field, Input, PageHead, Select } from "@/components/ui";
import { useGenerator } from "@/lib/looks";
import { fail } from "@/lib/store";

export default function Page() { return <Suspense><Outfits /></Suspense>; }
function Outfits() {
  const t = translator(useLocale()), params = useSearchParams(), items = useItems(), forecast = useForecast(), url = usePieceUrl(), g = useGenerator(), ref = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"looks" | "rescue" | "capsule">(params.get("mode") === "rescue" ? "rescue" : params.get("mode") === "capsule" ? "capsule" : "looks");
  const [occasion, setOccasion] = useState<Occasion>((OCCASIONS as readonly string[]).includes(params.get("occasion") ?? "") ? params.get("occasion") as Occasion : "casual"), [mood, setMood] = useState<Mood[]>([]), [style, setStyle] = useState(""), [day, setDay] = useState(params.get("date") ?? localDay()), [temp, setTemp] = useState(""), [rain, setRain] = useState(false), [colour, setColour] = useState<string | null>(null), [acc, setAcc] = useState(true), [more, setMore] = useState(false);
  const [locked, setLocked] = useState<string[]>(params.get("item") ? [params.get("item")!] : []), [seen, setSeen] = useState<string[][]>([]), [shift, setShift] = useState(0);
  const auto = dayWeather(forecast.data, day);
  const base = (): OutfitRequest => ({ occasion, date: day, mood: mood[0] ?? null, aesthetic: (style || null) as Aesthetic | null, weather: temp !== "" ? { temperature: Number(temp), rain: rain ? 80 : 0 } : auto ? { ...auto, rain: rain ? 80 : auto.rain } : rain ? { temperature: 24, rain: 80 } : null, colours: colour ? [colour] : [], accessories: acc, include: locked, count: 5, formalityShift: shift });
  const go = async (patch: Partial<OutfitRequest> = {}, fresh = false) => { try { const recentGroups = fresh ? [] : [...(g.result?.outfits.map((o) => o.items.map((i) => i.id)) ?? []), ...seen].slice(0, 25); setSeen(recentGroups); ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); await g.run({ ...base(), recentGroups, ...patch }); } catch (e) { fail(e); } };
  const nudge = (n: number) => { const s = Math.max(-2, Math.min(2, shift + n)); setShift(s); void go({ formalityShift: s }); };
  const lock = (id: string) => setLocked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id].slice(-3)));
  if (!items.length) return <><PageHead title={t("makeLooks")} /><Empty title={t("emptyWardrobe")} action={<ButtonLink href="/app/wardrobe/add">{t("addClothes")}</ButtonLink>}>{t("emptyWardrobeHint")}</Empty></>;
  return <><PageHead title={t("makeLooks")}>Every look is built from clothes you own and can wear right now.</PageHead>
    <div role="tablist" className="scroller mb-8 flex gap-6 overflow-x-auto border-b border-line">{([["looks", "For an occasion"], ["rescue", "Rescue one piece"], ["capsule", "Capsule"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("-mb-px min-h-11 whitespace-nowrap border-b-2", tab === k ? "border-ink" : "border-transparent text-muted hover:text-ink")}>{l}</button>)}</div>
    {tab === "capsule" ? <Capsule /> : <div className="grid gap-12 lg:grid-cols-[21rem_1fr]">
      <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); setShift(0); void go({ formalityShift: 0 }, true); }}>
        {tab === "rescue" && <div><p className="mb-3 text-muted">Pick the piece you never know how to wear.</p><ul className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto">{[...items].filter((i) => i.status === "available").sort((a, b) => a.wearCount - b.wearCount).map((i) => <li key={i.id}><button type="button" aria-pressed={locked.includes(i.id)} aria-label={i.name} onClick={() => setLocked([i.id])} className={cn("block w-full border p-1.5", locked.includes(i.id) ? "border-ink bg-panel" : "border-transparent hover:border-line")}><Piece item={i} url={url(i)} className="h-20 w-full" /></button></li>)}</ul></div>}
        <Field label={t("occasion")}>{(p) => <Select {...p} value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion)} options={OCCASIONS.map((o) => [o, OCCASION_LABELS[o]] as const)} />}</Field>
        <div><p className="mb-1.5 text-sm text-muted">{t("mood")}</p><Chips options={MOODS} value={mood} onChange={setMood} single /></div>
        <Button kind="quiet" size="sm" className="px-0" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Fewer options" : "Style, colour, weather and day"}</Button>
        {more && <div className="space-y-5"><Field label="Style">{(p) => <Select {...p} empty="Your usual taste" value={style} onChange={(e) => setStyle(e.target.value)} options={AESTHETICS} />}</Field>
          <div><p className="mb-1.5 text-sm text-muted">Build around a colour{colour ? `: ${PALETTE.find((c) => c.hex === colour)?.name}` : ""}</p><div className="flex flex-wrap gap-2">{PALETTE.slice(0, 24).map((c) => <button key={c.name} type="button" aria-pressed={colour === c.hex} aria-label={c.name} title={c.name} onClick={() => setColour(colour === c.hex ? null : c.hex)}><Dot hex={c.hex} className={cn("size-7", colour === c.hex && "ring-2 ring-ink ring-offset-2 ring-offset-bg")} /></button>)}</div></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Day">{(p) => <Input {...p} type="date" value={day} onChange={(e) => setDay(e.target.value || localDay())} />}</Field><Field label="Temperature, °C">{(p) => <Input {...p} type="number" min={-20} max={50} placeholder={auto ? `${auto.temperature}` : "Any"} value={temp} onChange={(e) => setTemp(e.target.value)} />}</Field></div>
          <div className="flex gap-2"><Chip on={rain} onClick={() => setRain(!rain)}>Raining</Chip><Chip on={acc} onClick={() => setAcc(!acc)}>Accessories</Chip></div></div>}
        {auto && temp === "" && <p className="text-sm text-muted">Forecast for that day: about {auto.temperature}°C{(auto.rain ?? 0) > 50 ? ", likely rain" : ""}.</p>}
        <Button type="submit" className="w-full" busy={g.busy} disabled={tab === "rescue" && !locked.length}>{t("makeLooks")}</Button></form>
      <div ref={ref} className="min-w-0 scroll-mt-40">{g.busy ? <Steps steps={g.steps} /> : g.result ? g.result.outfits.length ? <>
          <div className="mb-6 flex flex-wrap gap-2"><Button size="sm" onClick={() => void go()}>{t("regenerate")}</Button><Button size="sm" kind="line" onClick={() => nudge(1)}>{t("moreFormal")}</Button><Button size="sm" kind="line" onClick={() => nudge(-1)}>{t("moreCasual")}</Button><Button size="sm" kind="line" onClick={() => { const at = PALETTE.findIndex((c) => c.hex === colour), owned = PALETTE.filter((p) => items.some((i) => i.colours[0]?.name === p.name)), n = owned[(owned.findIndex((c) => c.hex === PALETTE[at]?.hex) + 1) % owned.length]; setColour(n.hex); void go({ colours: [n.hex] }); }}>{t("changeColour")}{colour && <Dot hex={colour} />}</Button>{!acc && <Button size="sm" kind="line" onClick={() => { setAcc(true); void go({ accessories: true }); }}>{t("addAccessories")}</Button>}</div>
          {locked.length > 0 && <p className="mb-5 text-sm text-muted">Keeping {locked.map((i) => items.find((x) => x.id === i)?.name).filter(Boolean).join(", ")}. <button className="text-ink underline underline-offset-4" onClick={() => setLocked([])}>Let go</button></p>}
          <LookTabs key={g.result.outfits[0].key} outfits={g.result.outfits} request={g.result.request} locked={locked} onLock={lock} /></>
          : <Empty title="No complete look this time" action={<><ButtonLink href="/app/laundry" kind="line">{t("laundry")}</ButtonLink><ButtonLink href="/app/gaps" kind="line">{t("gaps")}</ButtonLink></>}>{g.result.missing.length ? `Not enough for this occasion: ${g.result.missing.join(", ")}.` : "Nothing available fits those choices together."} We looked at {plural(g.result.usable, "available piece")}. Try another occasion or loosen the options.</Empty>
        : <Empty title="Where are you going?">{tab === "rescue" ? "Pick one piece, and we will build looks around it." : "Choose the occasion and we will do the rest. Add a mood if you are in one."}</Empty>}</div></div>}</>;
}
function Capsule() {
  const items = useItems(), ctx = useStyling(), url = usePieceUrl(), [size, setSize] = useState(10), [occ, setOcc] = useState<Occasion[]>(["casual", "office"]), [out, setOut] = useState<ReturnType<typeof capsule> | null>(null);
  useEffect(() => setOut(null), [size, occ]);
  return <div><p className="max-w-prose text-muted">The fewest pieces that make the most looks. Useful for a season, a hostel room or a small suitcase.</p><div className="mt-6 flex flex-wrap items-end gap-6"><Field label={`${size} pieces`}>{(p) => <input {...p} type="range" min={5} max={25} value={size} onChange={(e) => setSize(Number(e.target.value))} className="h-11 w-56 accent-[var(--ink)]" />}</Field><Button onClick={() => setOut(capsule(items, size, ctx, occ))}>Build my capsule</Button></div>
    <div className="mt-4"><Chips options={["casual", "college", "office", "party", "travel", "wedding", "festival"] as Occasion[]} labels={OCCASION_LABELS} value={occ} onChange={setOcc} /></div>
    {out && (out.items.length ? <section className="mt-12"><h2 className="text-4xl">{plural(out.items.length, "piece")}, {plural(out.combinations, "look")}</h2><div className="mt-4 h-[3px] bg-gold" /><ul className="grid grid-cols-3 gap-5 sm:grid-cols-5 lg:grid-cols-8">{out.items.map((g) => <li key={g.id} className="hang pt-0 text-sm"><span className="mx-auto block h-5 w-px bg-gold" /><Piece item={g} url={url(g)} className="h-32 w-full" /><span className="mt-1.5 block">{g.name}</span></li>)}</ul></section> : <p className="mt-8 text-muted">Nothing available suits those occasions.</p>)}</div>;
}
