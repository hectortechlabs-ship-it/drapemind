import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "./shell";
export const metadata: Metadata = { title: "DrapeMind staff", robots: { index: false, follow: false } };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en"><body><Shell>{children}</Shell></body></html>; }
