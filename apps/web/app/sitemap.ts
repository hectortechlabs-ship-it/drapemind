import type { MetadataRoute } from "next";
import { SITE as base } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/features", "/how-it-works", "/demo", "/pricing", "/about", "/faq", "/contact", "/privacy", "/terms"].map((p) => ({ url: base + p })); }
