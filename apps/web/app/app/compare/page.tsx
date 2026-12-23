"use client";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi, useItems, useSigned, useStyling } from "@drapemind/api-client";
import { asCandidate } from "@drapemind/ai";
import { countOutfits, DECISIONS, evaluatePurchase } from "@drapemind/recommendation-engine";
import type { Category } from "@drapemind/shared-types";
import { blankItem } from "@drapemind/validation";
import { money, plural } from "@drapemind/utilities";
import { GarmentArt } from "@/components/garment";
import { Button, ButtonLink, Chip, cn, Empty, PageHead, Skeleton } from "@/components/ui";
import { fail, say, useUi } from "@/lib/store";

export default function Compare() {
  const api = useApi(), items = useItems(), ctx = useStyling(), { compare, toggleCompare, clearCompare } = useUi(), q = useQuery({ queryKey: ["candidates"], queryFn: api.shop.list }), all = q.data ?? [], photos = useSigned("shopping-images", useMemo(() => all.map((p) => p.image_path), [all]));
  const rows = useMemo(() => compare.flatMap((id) => { const p = all.find((x) => x.id === id); if (!p) return []; const g = asCandidate({ ...blankItem(p.attributes as object), name: p.name, category: p.category as Category, price: p.price, currency: p.currency as "INR" }, p.id); return [{ p, g, r: evaluatePurchase(g, items, ctx) }]; }), [compare, all, items, ctx]);
  // Ranked together: what each adds after the ones above it are already bought.
  const ranked = useMemo(() => { const left = [...rows], out: ((typeof rows)[number] & { adds: number })[] = []; let own = items as typeof rows[number]["g"][]; while (left.length) { const before = countOutfits(own, ctx.verdicts).count; const s = left.map((x) => ({ ...x, adds: Math.max(0, countOutfits([...own, x.g], ctx.verdicts).count - before) })).sort((a, b) => b.r.score + b.adds * 0.4 - (a.r.score + a.adds * 0.4))[0]; out.push(s); own = [...own, s.g]; left.splice(left.findIndex((x) => x.p.id === s.p.id), 1); } return out; }, [rows, items, ctx]);
  const save = useAction(() => api.shop.saveComparison(ranked.map((r) => r.p.id), ranked.map((r) => ({ id: r.p.id, score: r.r.score, adds: r.adds }))), [], { onSuccess: () => say("Comparison saved."), onError: fail });
  if (q.isPending) return <Skeleton className="h-96" />;
  const open = all.filter((p) => p.status === "considering"), line = (label: string, f: (x: (typeof ranked)[number]) => React.ReactNode) => <tr className="border-t border-line"><th scope="row" className="sticky left-0 bg-bg py-3 pr-4 text-left font-normal text-muted">{label}</th>{ranked.map((x) => <td key={x.p.id} className="px-4 py-3 align-top">{f(x)}</td>)}</tr>;
  return <><PageHead title="Compare" action={ranked.length > 1 ? <><Button kind="line" busy={save.isPending} onClick={() => save.mutate(undefined)}>Save comparison</Button><Button kind="quiet" onClick={clearCompare}>Clear</Button></> : null}>Up to four pieces side by side, ranked by what they would add to your wardrobe.</PageHead>
    {open.length > 0 && <div className="mb-10 flex flex-wrap gap-2">{open.map((p) => <Chip key={p.id} on={compare.includes(p.id)} onClick={() => toggleCompare(p.id)}>{p.name}</Chip>)}</div>}
    {ranked.length < 2 ? <Empty title="Pick at least two" action={<ButtonLink href="/app/shop">Check a purchase</ButtonLink>}>Check the pieces you are torn between, then choose them here.</Empty>
      : <><p className="mb-8 max-w-2xl font-serif text-3xl leading-tight">{ranked[0].r.score >= 60 ? <>If you buy one, buy the {ranked[0].g.name.toLowerCase()}.{ranked[1].adds < 3 ? " After that, the next one adds almost nothing." : ` Adding the ${ranked[1].g.name.toLowerCase()} would open ${plural(ranked[1].adds, "more look", "more looks")}.`}</> : "None of these earns its place. You can leave them all."}</p>
        <div className="overflow-x-auto"><table className="w-full min-w-[40rem]"><thead><tr><td className="w-36" />{ranked.map((x, i) => <th key={x.p.id} scope="col" className={cn("px-4 pb-4 text-left align-bottom font-normal", i === 0 && "border-t-[3px] border-gold")}>{x.p.image_path && photos[x.p.image_path] ? <img src={photos[x.p.image_path]} alt="" className="h-44 object-contain" /> : <GarmentArt g={x.g} className="h-44" />}<span className="mt-3 block font-serif text-2xl leading-tight">{x.g.name}</span></th>)}</tr></thead><tbody>
          {line("Score", (x) => <span className="font-serif text-4xl tabular-nums">{x.r.score}</span>)}{line("Verdict", (x) => DECISIONS[x.r.decision].label)}{line("New looks alone", (x) => x.r.unlocks)}{line("New looks after the ones to its left", (x) => x.adds)}{line("Works with", (x) => plural(x.r.compatible.length, "piece"))}{line("Repeat risk", (x) => x.r.duplicateRisk === "high" ? "High" : x.r.duplicateRisk === "medium" ? "Some" : "Low")}{line("Price", (x) => x.g.price ? money(x.g.price, x.g.currency) : "Not given")}{line("Per wear, estimated", (x) => x.r.costPerWear ? money(x.r.costPerWear.value, x.g.currency) : "Needs a price")}{line("Colour", (x) => x.g.colours[0].name)}</tbody></table></div></>}</>;
}
