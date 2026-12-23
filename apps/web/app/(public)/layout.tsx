import Link from "next/link";
import { PublicNav } from "@/components/public-nav";
const COLS: [string, [string, string][]][] = [["Product", [["Features", "/features"], ["How it works", "/how-it-works"], ["Try it", "/demo"], ["Pricing", "/pricing"]]], ["DrapeMind", [["About", "/about"], ["Questions", "/faq"], ["Contact", "/contact"]]], ["Small print", [["Privacy", "/privacy"], ["Terms", "/terms"]]]];
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <><PublicNav /><main id="main">{children}</main><footer className="mt-32 border-t-[3px] border-gold bg-sunken"><div className="wrap grid gap-12 py-16 md:grid-cols-[2fr_1fr_1fr_1fr]"><div><p className="font-serif text-4xl">Own less. Style more.<br />Shop smarter.</p><p className="mt-5 max-w-sm text-muted">The garments on this site are drawings in real colours, not photographs of products.</p></div>{COLS.map(([t, l]) => <nav key={t} aria-label={t}><h2 className="font-sans text-sm text-muted">{t}</h2><ul className="mt-2">{l.map(([x, h]) => <li key={h}><Link className="inline-flex min-h-10 items-center hover:underline" href={h}>{x}</Link></li>)}</ul></nav>)}</div></footer></>;
}
