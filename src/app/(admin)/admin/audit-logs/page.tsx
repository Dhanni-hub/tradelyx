import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { formatRegionalDate } from "@/lib/regions";

export default async function AdminAuditLogsPage() {
  await requireAdminPermission("audit_logs.view");

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { email: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Audit Logs
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Immutable record of security, signal, payment, and administrative events.
        </p>
      </div>

      <GlassCard level={2} className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-white/8 text-left uppercase text-[#AAB6C7]">
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#AAB6C7]">
                  No audit events recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b border-white/5">
                  <td className="px-4 py-3 font-semibold text-[#F4F6FA]">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-[#AAB6C7]">
                    {log.actor?.email ?? "system"}
                  </td>
                  <td className="px-4 py-3 text-[#AAB6C7]">
                    {log.entityType ?? "—"} {log.entityId ? `(${log.entityId.slice(0, 8)})` : ""}
                  </td>
                  <td className="px-4 py-3 font-mono text-[#AAB6C7]">
                    {log.ipAddress ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[#AAB6C7]">
                    {formatRegionalDate(log.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
