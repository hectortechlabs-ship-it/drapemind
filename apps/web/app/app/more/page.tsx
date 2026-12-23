"use client";
import { ChevronRight, CreditCard, HelpCircle, Luggage, MessageCircle, Settings, ShoppingBag, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@drapemind/api-client";
import { translator, type Key } from "@drapemind/utilities";
import { PageHead } from "@/components/ui";

const MAIN: [Key, string, LucideIcon, string][] = [["stylist", "/app/stylist", MessageCircle, "Chat with an AI stylist who knows your clothes"], ["shop", "/app/shop", ShoppingBag, "Find out if a new piece is worth the money"], ["travel", "/app/travel", Luggage, "Get a packing list for a trip"], ["profile", "/app/profile", UserRound, "Your name, city and sizes"], ["subscription", "/app/subscription", CreditCard, "Your plan and its limits"], ["settings", "/app/settings", Settings, "Language, dark mode, reminders and privacy"], ["help", "/app/help", HelpCircle, "Answers, and a way to write to us"]];
const EXTRA: [string, [Key, string, string][]][] = [
  ["Outfits", [["builder", "/app/fitting-room", "Put an outfit together by hand"], ["inspire", "/app/recreate", "Copy a look from a photo with your own clothes"], ["shared", "/app/shared", "Dress to match a friend"]]],
  ["Shopping", [["gaps", "/app/gaps", "What your wardrobe is missing, if anything"], ["planner", "/app/planner", "Plan what to buy within a budget"], ["compare", "/app/compare", "Choose between pieces you checked"], ["wishlist", "/app/wishlist", "Things you may buy later"], ["challenges", "/app/challenges", "Buy nothing for a while"]]],
  ["About your style", [["colours", "/app/colours", "Colours that suit you, from a selfie"], ["dna", "/app/style-dna", "Your style, and how it changes"], ["analytics", "/app/analytics", "What you wear most and never"]]],
];
export default function More() {
  const t = translator(useLocale());
  return <><PageHead title={t("more")} /><ul className="max-w-3xl divide-y divide-line border-y border-line">{MAIN.map(([k, h, I, note]) => <li key={h}><Link href={h} className="flex min-h-16 items-center gap-4 py-3 hover:bg-sunken"><I aria-hidden className="size-5 shrink-0" /><span className="flex-1"><span className="block">{t(k)}</span><span className="text-sm text-muted">{note}</span></span><ChevronRight aria-hidden className="size-4 text-muted" /></Link></li>)}</ul>
    <details className="mt-10 max-w-3xl"><summary className="min-h-11 cursor-pointer py-2 font-serif text-2xl">Extra tools</summary><p className="text-muted">You do not need these to get dressed.</p>{EXTRA.map(([h, xs]) => <section key={h} className="mt-7"><h2 className="mb-2 text-xl">{h}</h2><ul className="divide-y divide-line border-y border-line">{xs.map(([k, to, note]) => <li key={to}><Link href={to} className="block py-3 hover:bg-sunken">{t(k)}<span className="block text-sm text-muted">{note}</span></Link></li>)}</ul></section>)}</details></>;
}
