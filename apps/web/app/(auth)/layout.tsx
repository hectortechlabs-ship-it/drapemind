import Link from "next/link";
import { QUIZ_LOOKS } from "@drapemind/design-tokens";
import { GarmentArt } from "@/components/garment";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pieces = [QUIZ_LOOKS[5].pieces[0], QUIZ_LOOKS[8].pieces[0], QUIZ_LOOKS[14].pieces[0], QUIZ_LOOKS[11].pieces[0]];
  return <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
    <aside className="fabric relative hidden overflow-hidden bg-panel/70 lg:block" aria-hidden><div className="absolute inset-x-0 top-28 h-[3px] bg-gold" /><div className="absolute inset-x-10 top-[7.1rem] flex justify-between">{pieces.map((p, i) => <GarmentArt key={i} g={{ ...p, colours: [{ hex: p.hex, name: "" }, ...(p.second ? [{ hex: p.second, name: "" }] : [])], pattern: p.pattern ?? "solid" }} className="hang w-[23%]" />)}</div><p className="absolute bottom-14 left-12 max-w-md font-serif text-5xl leading-none">Own less. Style more. Shop smarter.</p></aside>
    <main id="main" className="flex flex-col justify-center px-6 py-12 sm:px-16"><Link href="/" className="mb-12 font-serif text-2xl">DrapeMind</Link><div className="w-full max-w-sm">{children}</div></main></div>;
}
