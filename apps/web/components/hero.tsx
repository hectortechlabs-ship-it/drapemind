"use client";
import { useEffect, useRef } from "react";
import { flatLay, sampleWardrobe } from "@drapemind/recommendation-engine";
import type { Garment } from "@drapemind/shared-types";
import { GarmentArt } from "./garment";
import { SwingTag } from "./outfit";
import { ButtonLink } from "./ui";

/**
 * The opening: wardrobe doors part (CSS only, so it works before any script), then scrolling lifts one real look
 * off the rail and lays it out. The look and its score come from the same engine the app uses.
 */
export function Hero({ look, score }: { look: Garment[]; score: number }) {
  const root = useRef<HTMLDivElement>(null), board = useRef<HTMLDivElement>(null), spots = flatLay(look), rest = sampleWardrobe("2026-01-15").filter((g) => !look.some((l) => l.id === g.id) && !["belt", "watch", "bag"].includes(g.category));
  // The chosen pieces hang between the others, as they would at home.
  const rail: Garment[] = []; rest.slice(0, 7).forEach((g, i) => { rail.push(g); if (look[i]) rail.push(look[i]); });
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; let dead = false, ctx: { revert(): void } | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (dead) return; gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root), tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } });
        const stage = () => root.current!.querySelector<HTMLElement>("[data-stage]")!.getBoundingClientRect(), b = () => board.current!.getBoundingClientRect();
        tl.to(q("[data-first]"), { autoAlpha: 0, y: -40, duration: 0.25 }, 0.02).to(q("[data-rest]"), { x: (i) => (i % 2 ? 1 : -1) * innerWidth, rotate: (i) => (i % 2 ? 14 : -14), duration: 0.6, ease: "power2.in" }, 0.05).to(q("[data-rail]"), { scaleX: 0, duration: 0.5 }, 0.2).to(q("[data-hook]"), { autoAlpha: 0, duration: 0.15 }, 0.12);
        q("[data-pick]").forEach((el) => { const s = spots.get((el as HTMLElement).dataset.pick!)!, art = el.querySelector("svg[viewBox='0 0 200 240']")!;
          const base = () => { const m = gsap.getProperty(el, "x") as number, n = gsap.getProperty(el, "y") as number, k = gsap.getProperty(el, "scale") as number; const r = el.getBoundingClientRect(), a = art.getBoundingClientRect(); return { left: r.left - m, top: r.top - n, ax: (a.left - r.left) / k, ay: (a.top - r.top) / k, w: a.width / k }; };
          const scale = () => (b().width * s.width) / 100 / base().w;
          tl.to(el, { x: () => b().left + (b().width * s.left) / 100 - base().left - base().ax * scale(), y: () => b().top + (b().height * s.top) / 100 - base().top - base().ay * scale(), scale, zIndex: 10 + s.z, duration: 0.6 }, 0.18); });
        tl.fromTo(q("[data-second]"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.62).fromTo(q("[data-tag]"), { autoAlpha: 0, y: -90, rotate: -12 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 0.25, ease: "back.out(1.6)" }, 0.72).to({}, { duration: 0.12 }); void stage;
      }, root);
    });
    return () => { dead = true; ctx?.revert(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={root} className="relative motion-safe:h-[260vh]"><div data-stage className="relative -mt-16 h-dvh min-h-[38rem] overflow-hidden motion-safe:sticky motion-safe:top-0">
    <div data-rail className="absolute inset-x-0 top-24 h-1 bg-gold" />
    <ul aria-label="Clothes on a rail" className="absolute left-1/2 top-24 flex w-max -translate-x-1/2 gap-1 sm:gap-2">{rail.map((g, i) => { const pick = look.some((l) => l.id === g.id); return <li key={g.id} data-pick={pick ? g.id : undefined} data-rest={pick ? undefined : ""} className="relative w-28 origin-top-left sm:w-36 lg:w-[10.5vw] lg:max-w-44"><div className="motion-safe:animate-[settle_1.6s_cubic-bezier(.22,.9,.24,1)_both] [transform-origin:50%_0]" style={{ animationDelay: `${0.5 + i * 0.05}s` }}><svg data-hook viewBox="0 0 120 46" className="mx-auto -mb-3 block w-3/5 text-ink/45" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M60 0V14M60 14 14 38h92L60 14" strokeLinejoin="round" /></svg><GarmentArt g={g} title={g.name} className="w-full drop-shadow-[0_12px_14px_rgba(25,25,25,.14)]" /></div></li>; })}</ul>
    <div data-first className="wrap absolute inset-x-0 bottom-[7vh]"><h1 className="display">Own less.<br />Style more.<br />Shop smarter.</h1><div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4"><p className="max-w-md text-lg">DrapeMind dresses you from the clothes you already have, and tells you honestly when not to buy another.</p><div className="flex gap-3"><ButtonLink href="/signup">Start free</ButtonLink><ButtonLink href="/demo" kind="line" className="bg-bg">Try it now</ButtonLink></div></div></div>
    <div ref={board} aria-hidden className="pointer-events-none absolute left-1/2 top-[11vh] aspect-[5/6] h-[54vh] -translate-x-1/2 motion-reduce:hidden md:left-auto md:right-[7vw] md:top-[14vh] md:h-[72vh] md:translate-x-0" />
    <div data-tag className="invisible absolute right-[8vw] top-[9vh] z-30 motion-reduce:hidden md:right-[6vw]"><SwingTag score={score} /></div>
    <div data-second className="wrap invisible absolute inset-x-0 bottom-[6vh] motion-reduce:hidden md:bottom-auto md:top-1/3"><p className="display !text-[clamp(2.2rem,1.2rem+3.6vw,4.8rem)] md:max-w-[46%]">All of it was already in the wardrobe.</p><p className="mt-5 max-w-sm text-lg text-muted">A dinner look from a sample wardrobe, put together by the same engine you will use.</p></div>
    <div aria-hidden className="pointer-events-none absolute inset-0 z-50 flex motion-reduce:hidden">{[0, 1].map((s) => <span key={s} className={`relative h-full flex-1 bg-panel ${s ? "origin-right animate-[door-r_1.5s_.25s_cubic-bezier(.7,0,.2,1)_forwards]" : "origin-left animate-[door-l_1.5s_.25s_cubic-bezier(.7,0,.2,1)_forwards]"}`}><span className="absolute inset-[5%] border border-ink/12" /><span className={`absolute top-1/2 h-24 w-1.5 -translate-y-1/2 bg-gold ${s ? "left-4" : "right-4"}`} /></span>)}</div>
  </div></div>;
}
