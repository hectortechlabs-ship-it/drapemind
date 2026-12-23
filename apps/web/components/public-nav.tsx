"use client";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useApi } from "@drapemind/api-client";
import { ButtonLink, cn } from "./ui";
const LINKS = [["Features", "/features"], ["How it works", "/how-it-works"], ["Try it", "/demo"], ["Pricing", "/pricing"], ["Questions", "/faq"]] as const;
export function PublicNav() {
  const path = usePathname(), api = useApi(), [open, setOpen] = useState(false), [inside, setInside] = useState(false);
  useEffect(() => { void api.sb.auth.getSession().then(({ data }) => setInside(!!data.session)); }, [api]); useEffect(() => setOpen(false), [path]);
  const cta = inside ? <ButtonLink size="sm" href="/app">My wardrobe</ButtonLink> : <ButtonLink size="sm" href="/signup">Start free</ButtonLink>;
  return <header className="sticky top-0 z-40 bg-bg/95 backdrop-blur-sm"><div className="wrap flex h-16 items-center gap-8"><Link href="/" className="font-serif text-[1.65rem] leading-none">DrapeMind</Link><nav aria-label="Main" className="ml-auto hidden md:block"><ul className="flex gap-7">{LINKS.map(([l, h]) => <li key={h}><Link href={h} aria-current={path === h ? "page" : undefined} className={cn("flex h-16 items-center", path === h ? "text-ink underline decoration-gold decoration-2 underline-offset-8" : "text-muted hover:text-ink")}>{l}</Link></li>)}</ul></nav><div className="ml-auto flex items-center gap-2 md:ml-0">{!inside && <Link href="/login" className="hidden min-h-11 items-center px-3 sm:flex">Sign in</Link>}{cta}<button type="button" className="grid size-11 place-items-center md:hidden" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div></div>
    {open && <nav aria-label="Menu" className="border-t border-line bg-bg md:hidden"><ul className="wrap divide-y divide-line">{[...LINKS, ...(inside ? [] : [["Sign in", "/login"] as const])].map(([l, h]) => <li key={h}><Link href={h} className="flex min-h-14 items-center font-serif text-2xl">{l}</Link></li>)}</ul></nav>}</header>;
}
