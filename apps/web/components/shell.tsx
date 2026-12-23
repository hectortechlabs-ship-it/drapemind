"use client";
import { motion } from "framer-motion";
import { Bell, House, Menu, PersonStanding, Shirt, Sparkles, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi, useLocale } from "@drapemind/api-client";
import { translator, type Key } from "@drapemind/utilities";
import { cn } from "./ui";

type Section = { key: Key; href: string; icon: LucideIcon; links: [Key, string][] };
/** The same five places on every screen size. Everything else is one tap away under More. */
const SECTIONS: Section[] = [
  { key: "home", href: "/app", icon: House, links: [] },
  { key: "wardrobe", href: "/app/wardrobe", icon: Shirt, links: [["wardrobe", "/app/wardrobe"], ["laundry", "/app/laundry"]] },
  { key: "onMe", href: "/app/try-on", icon: PersonStanding, links: [] },
  { key: "outfits", href: "/app/outfits", icon: Sparkles, links: [["makeLooks", "/app/outfits"], ["saved", "/app/saved"], ["calendar", "/app/calendar"]] },
  { key: "more", href: "/app/more", icon: Menu, links: [] },
];
const sectionOf = (path: string) => (path === "/app" ? "home" : path === "/app/notifications" ? undefined : SECTIONS.find((s) => s.href !== "/app" && (path.startsWith(s.href) || s.links.some(([, h]) => path.startsWith(h))))?.key ?? "more");
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), t = translator(useLocale()), locale = useLocale(), api = useApi(), qc = useQueryClient();
  // "On me" waits until a try-on service answers, so the menu never leads to a page that is switched off.
  const tryOn = useQuery({ queryKey: ["tryon-status"], queryFn: api.services.tryOn.status, staleTime: 30 * 60_000, retry: 1 }).data?.configured, sections = SECTIONS.filter((s) => s.key !== "onMe" || tryOn), current = SECTIONS.find((s) => s.key === sectionOf(path));
  const unread = (useQuery({ queryKey: ["notifications"], queryFn: api.social.notifications }).data ?? []).filter((n) => !n.read_at).length;
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  useEffect(() => { const c = api.sb.channel("mine").on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => qc.invalidateQueries({ queryKey: ["notifications"] })).subscribe(); return () => { void api.sb.removeChannel(c); }; }, [api, qc]);
  return <><header className="sticky top-0 z-40 bg-bg/95 backdrop-blur-sm">
    <div className="wrap flex h-16 items-center gap-8"><Link href="/app" className="font-serif text-[1.65rem] leading-none tracking-tight">DrapeMind</Link>
      <nav aria-label="Main" className="hidden flex-1 lg:block"><ul className="flex justify-center gap-7">{sections.map((s) => <li key={s.key} className="relative"><Link href={s.href} aria-current={s === current ? "page" : undefined} className={cn("flex h-16 items-center text-[.96rem] transition-colors", s === current ? "text-ink" : "text-muted hover:text-ink")}>{t(s.key)}</Link>{s === current && <motion.svg layoutId="hook" viewBox="0 0 30 20" className="absolute -bottom-[1.05rem] left-1/2 h-5 w-7 -translate-x-1/2 text-gold" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 9V4M15 9 3 17h24Z" strokeLinejoin="round" /></motion.svg>}</li>)}</ul></nav>
      <div className="ml-auto flex items-center lg:ml-0"><Link href="/app/notifications" aria-label={unread ? `${t("notifications")}, ${unread} unread` : t("notifications")} className="relative grid size-11 place-items-center text-muted hover:text-ink"><Bell className="size-5" />{unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-rose-ink" />}</Link></div></div>
    <div className="h-[2px] bg-gold" />
    {!!current?.links.length && <nav aria-label={t(current.key)} className="border-b border-line"><ul className="wrap scroller flex gap-6 overflow-x-auto pt-1 lg:justify-center">{current.links.map(([k, h]) => <li key={h}><Link href={h} aria-current={h === path ? "page" : undefined} className={cn("flex h-11 items-center whitespace-nowrap text-sm", h === path ? "text-ink underline decoration-gold decoration-2 underline-offset-8" : "text-muted hover:text-ink")}>{t(k)}</Link></li>)}</ul></nav>}
  </header>
    <main id="main" className="wrap pb-32 pt-8 lg:pb-24 lg:pt-12">{children}</main>
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden"><ul className="flex">{sections.map((s) => { const on = s === current, I = s.icon; return <li key={s.key} className="flex-1"><Link href={s.href} aria-current={on ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs", on ? "text-ink" : "text-muted")}><I className="size-5" />{t(s.key)}</Link></li>; })}</ul></nav></>;
}
