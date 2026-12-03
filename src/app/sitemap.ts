import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/client";
import { SITE_ORIGIN } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const PUBLIC_SITEMAP_PATHS = [
  "",
  "/about",
  "/markets",
  "/markets/forex",
  "/markets/crypto",
  "/markets/stocks",
  "/how-it-works",
  "/pricing",
  "/faq",
  "/contact",
  "/risk-management",
  "/terms",
  "/privacy",
  "/risk-disclosure",
  "/performance",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticUrls: MetadataRoute.Sitemap = PUBLIC_SITEMAP_PATHS.map((path, index) => ({
    url: `${SITE_ORIGIN}${path || "/"}`,
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : path === "/pricing" || path === "/markets" || path.startsWith("/markets/") ? 0.8 : 0.5,
  }));
  let closedSignals: Array<{ id: string; updatedAt: Date }> = [];
  try {
    closedSignals = await prisma.signal.findMany({
      where: {
        publishedAt: { not: null },
        closedAt: { not: null },
        status: { in: ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED", "CANCELLED"] },
      },
      select: { id: true, updatedAt: true },
      orderBy: { closedAt: "desc" },
      take: 1000,
    });
  } catch (error) {
    console.error("Could not load historical signal sitemap entries:", error instanceof Error ? error.message : "Unknown error");
  }
  return [
    ...staticUrls,
    ...closedSignals.map((signal) => ({
      url: `${SITE_ORIGIN}/signals/${signal.id}`,
      lastModified: signal.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
