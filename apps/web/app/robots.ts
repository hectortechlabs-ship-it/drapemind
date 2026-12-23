import type { MetadataRoute } from "next";
import { SITE as base } from "@/lib/site";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: ["/app", "/onboarding", "/invite", "/auth"] }, sitemap: `${base}/sitemap.xml` }; }
