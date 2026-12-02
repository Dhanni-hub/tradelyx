import React from "react";
import { requireSuperAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { AdminManagerClient } from "@/components/admin/AdminManagerClient";

export default async function AdminAdministratorsPage() {
  await requireSuperAdmin();

  const [admins, permissions] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
      include: {
        permissions: {
          where: { revokedAt: null },
          include: { permission: { select: { code: true } } },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.permission.findMany({ orderBy: { code: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Administrators
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Super Admin control over delegated administrators and least-privilege
          permissions.
        </p>
      </div>

      <AdminManagerClient
        admins={admins.map((a) => ({
          id: a.id,
          email: a.email,
          name: a.name,
          role: a.role,
          teamRole: a.teamRole,
          isActive: a.isActive,
          permissions: a.permissions.map((p) => p.permission.code),
        }))}
        availablePermissions={permissions.map((p) => ({
          code: p.code,
          description: p.description,
        }))}
      />
    </div>
  );
}
