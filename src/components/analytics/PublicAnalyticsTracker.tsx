"use client";

import { useEffect } from "react";
import { trackPublicSiteMetric } from "@/lib/analytics/client";

export function BrowserIdentityTracker({ knownUser }: { knownUser: boolean }) {
  useEffect(() => {
    trackPublicSiteMetric(knownUser ? "known_user" : "new_browser");
  }, [knownUser]);

  return null;
}

export function PublicAnalyticsTracker({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <>
      <BrowserIdentityTracker knownUser={isAuthenticated} />
      <TelegramClickTracker />
    </>
  );
}

function TelegramClickTracker() {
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
