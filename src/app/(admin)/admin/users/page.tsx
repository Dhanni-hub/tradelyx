import React from "react";
import { hasPermission, requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { formatRegionalDate } from "@/lib/regions";
import { TestAccountControl } from "@/components/admin/TestAccountControl";

export default async function AdminUsersPage() {
  const admin = await requireAdminPermission("USERS_READ");
  const canManageUsers = await hasPermission(admin.id, "USERS_MANAGE");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      isTestAccount: true,
      createdAt: true,
      lastLoginAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">Users</h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Registered member and administrator accounts.
        </p>
        {canManageUsers && (
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[#858E9A]">
            Mark founder or internal accounts as test to exclude them from customer and revenue reporting. This does not change membership access or payment records.
          </p>
        )}
      </div>

      <GlassCard level={2} className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8 text-left text-xs uppercase text-[#AAB6C7]">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Customer reporting</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-white/5">
                <td className="px-4 py-3">
                  <p className="font-medium text-[#F4F6FA]">{u.name ?? "—"}</p>
                  <p className="text-xs text-[#AAB6C7]">{u.email}</p>
                </td>
                <td className="px-4 py-3 text-xs text-[#F4F6FA]">{u.role}</td>
                <td className="px-4 py-3 text-xs">
                  <span className={u.isActive ? "text-[#16A36A]" : "text-[#DC6868]"}>
                    {u.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {canManageUsers ? (
                    <TestAccountControl userId={u.id} isTestAccount={u.isTestAccount} />
                  ) : u.isTestAccount ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D6B46A]/25 bg-[#D6B46A]/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#D6B46A]">
                      Internal / test
                    </span>
                  ) : (
                    <span className="text-xs text-[#858E9A]">Customer</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-[#AAB6C7]">
                  {formatRegionalDate(u.createdAt, { dateStyle: "medium" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
