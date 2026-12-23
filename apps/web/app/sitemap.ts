import type { MetadataRoute } from "next";
const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/features", "/how-it-works", "/demo", "/pricing", "/about", "/faq", "/contact", "/privacy", "/terms"].map((p) => ({ url: base + p })); }
