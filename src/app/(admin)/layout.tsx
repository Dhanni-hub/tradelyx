import React from "react";
import type { Metadata } from "next";
import { getUserPermissionCodes, requireAdmin } from "@/lib/auth/session";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { BrowserIdentityTracker } from "@/components/analytics/PublicAnalyticsTracker";
import { GlobalMarketBackdrop } from "@/components/marketing/GlobalMarketBackdrop";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  const permissions = await getUserPermissionCodes(user.id);

  return (
    <>
      <BrowserIdentityTracker knownUser />
      <div className="atmo-bg min-h-dvh flex flex-col lg:flex-row">
        <GlobalMarketBackdrop />
        <AdminSidebar user={user} permissions={permissions} />
        <main className="atmo-content flex-1 lg:pl-64 pb-12">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
