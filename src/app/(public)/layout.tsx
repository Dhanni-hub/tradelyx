import React from "react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getSessionUser } from "@/lib/auth/session";
import { PublicAnalyticsTracker } from "@/components/analytics/PublicAnalyticsTracker";
import { GlobalMarketBackdrop } from "@/components/marketing/GlobalMarketBackdrop";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const isAuthenticated = Boolean(user);
  return (
    <div className="atmo-bg min-h-dvh flex flex-col">
      <GlobalMarketBackdrop />
      <div className="atmo-content flex-1 flex flex-col">
        <PublicAnalyticsTracker isAuthenticated={isAuthenticated} />
        <PublicHeader isAuthenticated={isAuthenticated} />
        <main className="flex-1">{children}</main>
        <PublicFooter isAuthenticated={isAuthenticated} />
      </div>
    </div>
  );
}
