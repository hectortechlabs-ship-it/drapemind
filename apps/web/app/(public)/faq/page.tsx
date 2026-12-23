import type { Metadata } from "next";
import { Faq } from "@/components/faq";
import { Page } from "@/components/prose";
export const metadata: Metadata = { title: "Questions", description: "Photos, privacy, scores and plans." };
export default function Questions() { return <Page title="Fair questions."><div className="max-w-3xl"><Faq /></div></Page>; }
