import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { formatRegionalDate } from "@/lib/regions";

export default async function AdminUsersPage() {
  await requireAdminPermission("USERS_READ");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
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
      </div>

      <GlassCard level={2} className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8 text-left text-xs uppercase text-[#AAB6C7]">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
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
