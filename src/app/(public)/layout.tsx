import React from "react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getSessionUser } from "@/lib/auth/session";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const isAuthenticated = Boolean(user);
  return (
    <div className="atmo-bg min-h-dvh flex flex-col">
      <div className="atmo-content flex-1 flex flex-col">
        <PublicHeader isAuthenticated={isAuthenticated} />
        <main className="flex-1">{children}</main>
        <PublicFooter isAuthenticated={isAuthenticated} />
      </div>
    </div>
  );
}
