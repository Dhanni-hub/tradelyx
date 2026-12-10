import { prisma } from "@/lib/db/client";

export type SiteMetricEvent = "page_view" | "telegram_click" | "telegram_connection";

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
    publicPageViews: event === "page_view" ? 1 : 0,
    telegramLinkClicks: event === "telegram_click" ? 1 : 0,
    telegramConnections: event === "telegram_connection" ? 1 : 0,
  };
  const update = event === "page_view"
    ? { publicPageViews: { increment: 1 } }
    : event === "telegram_click"
      ? { telegramLinkClicks: { increment: 1 } }
      : { telegramConnections: { increment: 1 } };

  try {
    await prisma.siteDailyMetric.upsert({ where: { day }, create, update });
  } catch {
    // Analytics must never block a page view or Telegram account connection.
    console.warn("Aggregate site metric could not be recorded");
  }
}
