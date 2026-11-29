import type { MetadataRoute } from "next";

const publicPaths = [
  "",
  "/about",
  "/markets",
  "/how-it-works",
  "/pricing",
  "/faq",
  "/contact",
  "/terms",
  "/privacy",
  "/risk-disclosure",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return publicPaths.map((path, index) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : path === "/pricing" || path === "/markets" ? 0.8 : 0.5,
  }));
}
