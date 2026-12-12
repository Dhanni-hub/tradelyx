export type PublicSiteMetricEvent = "new_browser" | "known_user" | "telegram_click";

export function trackPublicSiteMetric(event: PublicSiteMetricEvent) {
  try {
    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event }),
      credentials: "same-origin",
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics is best effort and must not interrupt navigation.
  }
}
