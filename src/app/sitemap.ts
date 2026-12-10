import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/seo/site";

export const PUBLIC_SITEMAP_PATHS = [
  "",
  "/about",
  "/markets",
  "/markets/forex",
  "/markets/crypto",
  "/markets/stocks",
  "/trading-signals",
  "/how-it-works",
  "/pricing",
  "/performance",
  "/faq",
  "/contact",
  "/risk-management",
  "/terms",
  "/privacy",
  "/risk-disclosure",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return PUBLIC_SITEMAP_PATHS.map((path, index) => ({
    url: `${SITE_ORIGIN}${path || "/"}`,
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : path === "/pricing" || path === "/markets" || path.startsWith("/markets/") ? 0.8 : 0.5,
  }));
}
