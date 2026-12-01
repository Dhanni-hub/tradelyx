import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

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
  "/performance",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const staticUrls: MetadataRoute.Sitemap = publicPaths.map((path, index) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : path === "/pricing" || path === "/markets" ? 0.8 : 0.5,
  }));
  const closedSignals = await prisma.signal.findMany({
    where: { closedAt: { not: null }, status: { not: "DRAFT" } },
    select: { id: true, updatedAt: true },
    orderBy: { closedAt: "desc" },
    take: 1000,
  });
  return [
    ...staticUrls,
    ...closedSignals.map((signal) => ({
      url: `${baseUrl}/signals/${signal.id}`,
      lastModified: signal.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
