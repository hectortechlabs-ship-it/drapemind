import { generateOutfits, sampleWardrobe, EMPTY_PREFS } from "@drapemind/recommendation-engine";
import Link from "next/link";
import { BuyDemo, DressDemo } from "@/components/demo";
import { Hero } from "@/components/hero";
import { ButtonLink } from "@/components/ui";
import { PLANS, priceOf } from "@/lib/plans";
export default function Landing() {
  const look = generateOutfits(sampleWardrobe("2026-01-15"), { occasion: "date", count: 6, weather: { temperature: 24 }, accessories: false, allowRepeats: true }, { prefs: { ...EMPTY_PREFS, aesthetics: { "smart casual": 1, "old money": 1 } }, today: "2026-01-15" }).outfits.sort((a, b) => b.items.length - a.items.length)[0];
  return <><Hero look={look.items} score={look.score} />
    <section className="wrap pt-28"><div className="mb-14 grid gap-6 md:grid-cols-[1.3fr_1fr] md:items-end"><h2 className="display">Should I buy this?</h2><p className="max-w-md text-lg text-muted">Point your camera at anything in a shop. DrapeMind holds it up against everything you own and gives you a straight answer. Try four things on a sample wardrobe.</p></div><BuyDemo /><p className="mt-8 text-sm text-muted">Sample wardrobe, invented prices, real scoring.</p></section>
    <section className="mt-36 bg-sunken py-28"><div className="wrap"><h2 className="display mb-16 max-w-4xl">Where are you going today?</h2><DressDemo /></div></section>
    <section className="wrap mt-36 grid gap-16 lg:grid-cols-[1fr_1fr]"><h2 className="display">Your photos stay yours.</h2><div className="space-y-5 text-lg"><p>Every picture sits in private storage and opens through a link that expires. Location data is removed on your phone, before anything is sent.</p><p>Selfies for your colours are read once and never stored. Nothing trains a model unless you say so separately, and the switch is off.</p><p>We earn nothing from shops, so “skip it” costs us nothing to say.</p><Link href="/privacy" className="inline-flex min-h-11 items-center underline decoration-gold decoration-2 underline-offset-8">Read the privacy page</Link></div></section>
    <section className="wrap mt-36"><div className="border-t-[3px] border-gold pt-12"><div className="flex flex-wrap items-end justify-between gap-8"><h2 className="display">Start with five pieces.</h2><div className="flex gap-3"><ButtonLink href="/signup">Start free</ButtonLink><ButtonLink href="/pricing" kind="line">See plans</ButtonLink></div></div><p className="mt-8 max-w-xl text-lg text-muted">Free for 50 pieces. {PLANS[1].name} is {priceOf(PLANS[1], true)} a month and {PLANS[2].name} is {priceOf(PLANS[2], true)}, for bigger wardrobes and heavier use.</p></div></section></>;
}
