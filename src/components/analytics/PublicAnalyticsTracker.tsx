"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackPublicSiteMetric } from "@/lib/analytics/client";

export function PublicAnalyticsTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackPublicSiteMetric("page_view");
  }, [pathname]);

  useEffect(() => {
    function trackTelegramLink(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      try {
        const host = new URL(anchor.href).hostname.toLowerCase();
        if (host === "t.me" || host === "telegram.me") trackPublicSiteMetric("telegram_click");
      } catch {
        // Ignore malformed links.
      }
    }

    document.addEventListener("click", trackTelegramLink);
    return () => document.removeEventListener("click", trackTelegramLink);
  }, []);

  return null;
}
