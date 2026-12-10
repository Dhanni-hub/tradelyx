export type PublicSiteMetricEvent = "page_view" | "telegram_click";

export function trackPublicSiteMetric(event: PublicSiteMetricEvent) {
  try {
    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event }),
      credentials: "omit",
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics is best effort and must not interrupt navigation.
  }
}
