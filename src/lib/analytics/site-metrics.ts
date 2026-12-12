import { prisma } from "@/lib/db/client";

export type SiteMetricEvent = "telegram_click" | "telegram_connection";

export function getLagosDay(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return new Date(Date.UTC(Number(fields.year), Number(fields.month) - 1, Number(fields.day)));
}

export async function recordSiteMetric(event: SiteMetricEvent) {
  const day = getLagosDay();
  const create = {
    day,
    uniqueVisitors: 0,
    telegramLinkClicks: event === "telegram_click" ? 1 : 0,
    telegramConnections: event === "telegram_connection" ? 1 : 0,
  };
  const update = event === "telegram_click"
    ? { telegramLinkClicks: { increment: 1 } }
    : { telegramConnections: { increment: 1 } };

  try {
    await prisma.siteDailyMetric.upsert({ where: { day }, create, update });
  } catch {
    // Analytics must never block normal requests or Telegram account connections.
    console.warn("Aggregate site metric could not be recorded");
  }
}

export async function recordNewBrowser(visitorHash: string) {
  try {
    await prisma.$transaction(async (tx) => {
      const created = await tx.siteVisitor.createMany({
        data: [{ visitorHash, knownUser: false }],
        skipDuplicates: true,
      });
      if (created.count !== 1) return;

      const day = getLagosDay();
      await tx.siteDailyMetric.upsert({
        where: { day },
        create: { day, uniqueVisitors: 1 },
        update: { uniqueVisitors: { increment: 1 } },
      });
    });
  } catch {
    console.warn("Unique browser analytics could not be recorded");
  }
}

export async function markBrowserAsKnownUser(visitorHash: string) {
  try {
    await prisma.siteVisitor.upsert({
      where: { visitorHash },
      create: { visitorHash, knownUser: true },
      update: { knownUser: true },
    });
  } catch {
    console.warn("Known member browser could not be excluded from acquisition analytics");
  }
}
