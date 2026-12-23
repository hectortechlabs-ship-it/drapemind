import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "DrapeMind AI: own less, style more, shop smarter", template: "%s · DrapeMind" },
  description: "A private wardrobe that dresses you from the clothes you already own, and tells you honestly whether the next one is worth buying.",
  openGraph: { type: "website", siteName: "DrapeMind AI", title: "Own less. Style more. Shop smarter.", description: "Dress from the clothes you already own." },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F8F7F4" }, { media: "(prefers-color-scheme: dark)", color: "#151413" }], viewportFit: "cover" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-theme="light" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var t=JSON.parse(localStorage.getItem("drapemind-ui")).state.theme;if(t)document.documentElement.dataset.theme=t}catch(e){}` }} /></head>
    <body><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a><Providers>{children}</Providers></body></html>;
}
