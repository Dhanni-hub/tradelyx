import React from "react";
import { requireSuperAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { PlatformSettingsForm } from "@/components/admin/PlatformSettingsForm";

export default async function AdminSettingsPage() {
  await requireSuperAdmin();

  const settings = await prisma.platformSetting.findMany({
    orderBy: { key: "asc" },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Platform Settings
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Super Admin configuration for history limits, maintenance mode, and
          platform rules.
        </p>
      </div>

      <PlatformSettingsForm
        settings={settings.map((s) => ({
          key: s.key,
          value: s.value,
          description: s.description,
        }))}
      />
    </div>
  );
}
