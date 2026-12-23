"use client";
import { useState } from "react";
import { Page } from "@/components/prose";
import { ButtonLink, Chip } from "@/components/ui";
import { PLAN_COPY, PLANS, priceOf } from "@/lib/plans";
export default function Pricing() {
  const [india, setIndia] = useState(true);
  return <Page title="Less than one shirt a year." lead="The free plan is a complete wardrobe, not a trial."><div className="mb-10 flex gap-2"><Chip on={india} onClick={() => setIndia(true)}>In rupees</Chip><Chip on={!india} onClick={() => setIndia(false)}>In dollars</Chip></div>
    <ul className="border-t-[3px] border-gold">{PLANS.map((p) => <li key={p.id} className="grid gap-6 border-b border-line py-12 md:grid-cols-[1fr_1.6fr_auto] md:gap-14"><div><h2 className="text-4xl">{p.name}</h2><p className="mt-2 font-serif text-6xl tabular-nums">{priceOf(p, india)}</p>{p.price_inr > 0 && <p className="text-muted">a month, cancel any time</p>}</div><ul className="space-y-2 self-center text-lg">{PLAN_COPY[p.id].map((x) => <li key={x}>{x}</li>)}</ul><div className="self-center"><ButtonLink kind={p.id === "free" ? "solid" : "line"} href={p.id === "free" ? "/signup" : "/app/subscription"}>{p.id === "free" ? "Start free" : `Choose ${p.name}`}</ButtonLink></div></li>)}</ul><p className="mt-8 max-w-2xl text-muted">Paid plans can only be bought once a payment provider is connected. Until then the plan page says so and cannot charge you.</p></Page>;
}
