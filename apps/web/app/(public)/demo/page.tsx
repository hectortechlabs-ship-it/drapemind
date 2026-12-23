import type { Metadata } from "next";
import { Playground } from "@/components/demo";
import { Page } from "@/components/prose";
import { ButtonLink } from "@/components/ui";
export const metadata: Metadata = { title: "Try it", description: "Use the real outfit and purchase engine on a sample wardrobe, without an account." };
export default function Demo() { return <Page title="Borrow a wardrobe." lead="This is a demo. The clothes and prices are invented, and the engine is the real one. Nothing you do here is saved."><Playground /><div className="mt-24 border-t-[3px] border-gold pt-10"><p className="mb-5 font-serif text-3xl">Now try it with your own clothes.</p><ButtonLink href="/signup">Start free</ButtonLink></div></Page>; }
