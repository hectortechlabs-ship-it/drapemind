"use client";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAction, useApi, useSigned, useStyling, useWardrobe } from "@drapemind/api-client";
import { lookName } from "@/components/look";
import { GarmentArt, Piece, usePieceUrl } from "@/components/garment";
import { OutfitBoard } from "@/components/outfit";
import { PhotoInput } from "@/components/photo-input";
import { Button, ButtonLink, Empty, Notice, PageHead, Problem, Skeleton } from "@/components/ui";
import { decode, draw, toBlob } from "@/lib/images";
import { everyLook, groupsOf, wear } from "@/lib/on-me";
import { framePerson, loadPose } from "@/lib/pose";
import { fail, say } from "@/lib/store";

const STOP = ["LIMIT_REACHED", "DAILY_FREE_LIMIT"];
export default function OnMe() {
  const api = useApi(), qc = useQueryClient(), wardrobe = useWardrobe(), items = wardrobe.data, ctx = useStyling(), url = usePieceUrl(), art = useRef<HTMLDivElement>(null);
  const status = useQuery({ queryKey: ["tryon-status"], queryFn: api.services.tryOn.status }), saved = useQuery({ queryKey: ["on-me-photo"], queryFn: api.services.tryOn.photo }), consents = useQuery({ queryKey: ["consents"], queryFn: api.me.consents });
  const [agreed, setAgreed] = useState(false), [changing, setChanging] = useState(false), [at, setAt] = useState(0), [settled, setSettled] = useState(0), [touch, setTouch] = useState<number | null>(null);
  const photo = saved.data, ok = !!consents.data?.virtual_try_on, photoUrl = useSigned("profile-images", useMemo(() => [photo], [photo]))[photo ?? ""];
  const looks = useMemo(() => everyLook(items ?? [], ctx), [items, ctx]), look = looks[Math.min(at, looks.length - 1)];
  // A picture is only made for an outfit people stop at, so flicking past ten outfits does not use up the day's pictures.
  useEffect(() => { const t = setTimeout(() => setSettled(at), 700); return () => clearTimeout(t); }, [at]);
  const picture = useQuery({
    queryKey: ["on-me", photo, look?.key], enabled: !!(status.data?.configured && photo && look && ok && !changing && settled === at), staleTime: Infinity, gcTime: 30 * 60_000, retry: false,
    queryFn: () => wear(api, photo!, look!.items, (g) => art.current?.querySelector<SVGSVGElement>(`[data-art="${g.id}"] svg`) ?? null),
  });
  const save = useAction(async (file: File) => { const c = await framePerson(draw(await decode(file), 2400)); if (!ok) await api.me.consent("virtual_try_on", true); return api.services.tryOn.savePhoto(await toBlob(c, 0.9)); }, [["consents"]], { onSuccess: (path) => { qc.removeQueries({ queryKey: ["on-me"] }); qc.setQueryData(["on-me-photo"], path); setChanging(false); setAt(0); }, onError: fail });
  const forget = useAction(api.services.tryOn.forget, [["consents"]], { onSuccess: () => { qc.removeQueries({ queryKey: ["on-me"] }); qc.setQueryData(["on-me-photo"], null); setAgreed(false); say("Your photo and every picture made from it are deleted."); }, onError: fail });
  const keep = useAction(async () => api.outfits.save({ name: lookName(look!.items), items: look!.items, occasion: "casual", source: "generated", scores: { total: look!.score, ...look!.scores }, explanation: look!.reasons.join(" ") }), [["outfits"]], { onSuccess: () => say("Saved to your looks."), onError: fail });
  const samples = useAction(api.items.loadSamples, [["items"]], { onError: fail });

  if (status.isPending || saved.isPending || consents.isPending || wardrobe.isPending) return <Skeleton className="mx-auto h-[70dvh] max-w-md" />;
  const broken = [status, saved, consents, wardrobe].find((q) => q.isError); if (broken) return <Problem error={broken.error} retry={() => broken.refetch()} />;
  if (!status.data!.configured) return <Empty title="Not switched on yet" action={<ButtonLink href="/app/outfits" kind="line">See outfits without a photo</ButtonLink>}>This site has no picture service connected.</Empty>;

  if (!photo || !ok || changing) return <div className="mx-auto max-w-xl"><PageHead title="See your clothes on you">Add one photo. Then flip through your outfits, on you.</PageHead>
    <label className="mb-5 flex cursor-pointer gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--ink)]" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); void loadPose().catch(() => {}); }} /><span>This is a photo of me, I am 18 or older, and DrapeMind may send it to its AI service to dress me.<span className="mt-1 block text-sm text-muted">Only you can see it. It is not used to train AI. You can delete it any time.</span></span></label>
    <div inert={!agreed || save.isPending} className={agreed ? "" : "opacity-45"}><PhotoInput scanning={save.isPending} hint="Stand facing the camera, head to feet in view, only you in the photo." onFiles={([f]) => save.mutate(f)} /></div>
    <p aria-live="polite" className="mt-4 text-muted">{save.isPending ? "Finding you in the photo…" : ""}</p>{changing && <Button kind="quiet" className="px-0" onClick={() => setChanging(false)}>Keep my old photo</Button>}</div>;

  if (!look) return <Empty title="Now add some clothes" action={<><ButtonLink href="/app/wardrobe/add">Add clothes</ButtonLink>{!items?.length && <Button kind="line" busy={samples.isPending} onClick={() => samples.mutate(undefined)}>Try it with sample clothes</Button>}</>}>Your photo is saved. One top and one pair of trousers are enough to start.</Empty>;

  const go = (d: number) => setAt((n) => (n + d + looks.length) % looks.length), code = (picture.error as { code?: string } | null)?.code ?? "", spent = STOP.includes(code), waiting = !picture.data && !picture.isError;
  return <div className="mx-auto max-w-md" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
    <h1 className="sr-only">Your outfits on you</h1>
    <div className="relative select-none overflow-hidden bg-sunken" onTouchStart={(e) => setTouch(e.touches[0].clientX)} onTouchEnd={(e) => { const d = touch === null ? 0 : e.changedTouches[0].clientX - touch; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); setTouch(null); }}>
      {picture.data ? <img src={picture.data} alt={`You wearing ${lookName(look.items)}`} className="max-h-[68dvh] w-full object-contain" draggable={false} /> : photoUrl ? <img src={photoUrl} alt="Your photo" className={`max-h-[68dvh] w-full object-contain ${waiting ? "opacity-60" : ""}`} draggable={false} /> : <Skeleton className="aspect-[3/4]" />}
      {waiting && <p role="status" className="absolute inset-x-0 bottom-0 bg-ink/80 py-2 text-center text-bg">Dressing you…</p>}
      {(["Previous outfit", "Next outfit"] as const).map((label, i) => <button key={label} type="button" aria-label={label} onClick={() => go(i ? 1 : -1)} className={`absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-bg/90 shadow-lg ${i ? "right-3" : "left-3"}`}>{i ? <ChevronRight /> : <ChevronLeft />}</button>)}</div>
    {picture.isError && <div className="mt-4"><Notice tone={spent ? "gold" : "rose"}>{spent ? "Today’s free pictures are used up. More come tomorrow. You can still flip through your outfits below." : picture.error.message}{!spent && <button type="button" className="ml-2 underline underline-offset-4" onClick={() => picture.refetch()}>Try again</button>}</Notice>{spent && <OutfitBoard key={look.key} items={look.items} className="mt-4" />}</div>}
    <div className="mt-4 flex items-start justify-between gap-4"><div><h2 className="text-2xl">{lookName(look.items)}</h2><p className="text-sm text-muted">Outfit {at + 1} of {looks.length}</p></div><Button kind="line" size="sm" busy={keep.isPending} onClick={() => keep.mutate(undefined)}><Heart />Save</Button></div>
    <ul className="mt-3 flex gap-3 overflow-x-auto">{look.items.map((g) => <li key={g.id}><Piece item={g} url={url(g)} className="size-16" /></li>)}</ul>
    <p className="mt-6 text-sm text-muted">An AI picture. It shows the look, not the real size or fit.</p>
    <div className="flex gap-5"><Button kind="quiet" size="sm" className="px-0" onClick={() => { setAgreed(false); setChanging(true); }}>Change photo</Button><Button kind="quiet" size="sm" className="px-0" busy={forget.isPending} onClick={() => forget.mutate(undefined)}>Delete my photo</Button></div>
    <div ref={art} hidden aria-hidden>{groupsOf(look.items).flat().map((g) => <div key={g.id} data-art={g.id}><GarmentArt g={g} /></div>)}</div></div>;
}
