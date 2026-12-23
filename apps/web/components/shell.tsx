"use client";
import { motion } from "framer-motion";
import { Bell, CalendarDays, Camera, Home, MessageCircle, Moon, Shirt, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi, useLocale } from "@drapemind/api-client";
import { translator, type Key } from "@drapemind/utilities";
import { useUi } from "@/lib/store";
import { cn } from "./ui";

const SECTIONS: { key: Key; href: string; links: [Key, string][] }[] = [
  { key: "home", href: "/app", links: [] }, { key: "wardrobe", href: "/app/wardrobe", links: [["wardrobe", "/app/wardrobe"], ["addClothes", "/app/wardrobe/add"], ["laundry", "/app/laundry"], ["analytics", "/app/analytics"]] },
  { key: "dress", href: "/app/outfits", links: [["makeLooks", "/app/outfits"], ["builder", "/app/fitting-room"], ["saved", "/app/saved"], ["inspire", "/app/recreate"], ["tryon", "/app/try-on"]] },
  { key: "shop", href: "/app/shop", links: [["checkPurchase", "/app/shop"], ["compare", "/app/compare"], ["gaps", "/app/gaps"], ["planner", "/app/planner"], ["wishlist", "/app/wishlist"]] },
  { key: "plan", href: "/app/calendar", links: [["calendar", "/app/calendar"], ["travel", "/app/travel"], ["challenges", "/app/challenges"], ["shared", "/app/shared"]] },
  { key: "stylist", href: "/app/stylist", links: [] },
  { key: "you", href: "/app/profile", links: [["profile", "/app/profile"], ["colours", "/app/colours"], ["dna", "/app/style-dna"], ["subscription", "/app/subscription"], ["settings", "/app/settings"], ["help", "/app/help"]] },
];
const TABS = [["home", "/app", Home], ["wardrobe", "/app/wardrobe", Shirt], ["addClothes", "/app/wardrobe/add", Camera], ["stylist", "/app/stylist", MessageCircle], ["profile", "/app/profile", UserRound]] as const;
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), t = translator(useLocale()), locale = useLocale(), api = useApi(), qc = useQueryClient(), { theme, setTheme } = useUi();
  const current = SECTIONS.find((s) => s.links.some(([, h]) => h === path)) ?? [...SECTIONS].reverse().find((s) => s.href !== "/app" && path.startsWith(s.href)) ?? (path === "/app" ? SECTIONS[0] : undefined);
  const unread = (useQuery({ queryKey: ["notifications"], queryFn: api.social.notifications }).data ?? []).filter((n) => !n.read_at).length;
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  useEffect(() => { const c = api.sb.channel("mine").on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => qc.invalidateQueries({ queryKey: ["notifications"] })).subscribe(); return () => { void api.sb.removeChannel(c); }; }, [api, qc]);
  return <><header className="sticky top-0 z-40 bg-bg/95 backdrop-blur-sm">
    <div className="wrap flex h-16 items-center gap-8"><Link href="/app" className="font-serif text-[1.65rem] leading-none tracking-tight">DrapeMind</Link>
      <nav aria-label="Main" className="hidden flex-1 lg:block"><ul className="flex justify-center gap-7">{SECTIONS.map((s) => <li key={s.key} className="relative"><Link href={s.href} aria-current={s === current ? "page" : undefined} className={cn("flex h-16 items-center text-[.96rem] transition-colors", s === current ? "text-ink" : "text-muted hover:text-ink")}>{t(s.key)}</Link>{s === current && <motion.svg layoutId="hook" viewBox="0 0 30 20" className="absolute -bottom-[1.05rem] left-1/2 h-5 w-7 -translate-x-1/2 text-gold" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 9V4M15 9 3 17h24Z" strokeLinejoin="round" /></motion.svg>}</li>)}</ul></nav>
      <div className="ml-auto flex items-center lg:ml-0"><Link href="/app/calendar" aria-label={t("calendar")} className="grid size-11 place-items-center text-muted hover:text-ink lg:hidden"><CalendarDays className="size-5" /></Link><button type="button" aria-label={theme === "dark" ? "Use light mode" : "Use dark mode"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="grid size-11 place-items-center text-muted hover:text-ink">{theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}</button>
        <Link href="/app/notifications" aria-label={unread ? `${t("notifications")}, ${unread} unread` : t("notifications")} className="relative grid size-11 place-items-center text-muted hover:text-ink"><Bell className="size-5" />{unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-rose-ink" />}</Link></div></div>
    <div className="h-[2px] bg-gold" />
    {!!current?.links.length && <nav aria-label={t(current.key)} className="border-b border-line"><ul className="wrap scroller flex gap-6 overflow-x-auto pt-1 lg:justify-center">{current.links.map(([k, h]) => <li key={h}><Link href={h} aria-current={h === path ? "page" : undefined} className={cn("flex h-11 items-center whitespace-nowrap text-sm", h === path ? "text-ink underline decoration-gold decoration-2 underline-offset-8" : "text-muted hover:text-ink")}>{t(k)}</Link></li>)}</ul></nav>}
  </header>
    <main id="main" className="wrap pb-32 pt-8 lg:pb-24 lg:pt-12">{children}</main>
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden"><ul className="grid grid-cols-5">{TABS.map(([k, h, I]) => { const on = h === "/app" ? path === h : k === "wardrobe" ? path.startsWith("/app/wardrobe") && path !== "/app/wardrobe/add" : path.startsWith(h); return <li key={h}><Link href={h} aria-current={on ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs", on ? "text-ink" : "text-muted")}>{k === "addClothes" ? <span className="-mt-5 grid size-14 place-items-center rounded-full bg-ink text-bg shadow-lg transition-transform active:scale-90"><I className="size-6" /><span className="sr-only">{t(k)}</span></span> : <><I className="size-5" />{t(k)}</>}</Link></li>; })}</ul></nav></>;
}
