import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";

export default async function AdminContentPage() {
  await requireAdminPermission("CONTENT_MANAGE");

  const settings = await prisma.platformSetting.findMany({
    orderBy: { key: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Website Content
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Public copy, disclaimers, and platform configuration keys.
        </p>
      </div>

      <GlassCard level={2} className="p-6 space-y-4">
        <p className="text-sm text-[#AAB6C7]">
          Key platform configuration values stored in PostgreSQL:
        </p>
        <div className="space-y-2">
          {settings.map((s) => (
            <div
              key={s.id}
              className="glass-l1 rounded-xl px-4 py-3 flex items-center justify-between text-xs"
            >
              <div>
                <p className="font-mono font-semibold text-[#F4F6FA]">{s.key}</p>
                {s.description && (
                  <p className="text-[#AAB6C7]">{s.description}</p>
                )}
              </div>
              <span className="font-mono text-[#4A9EFF]">{s.value}</span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
