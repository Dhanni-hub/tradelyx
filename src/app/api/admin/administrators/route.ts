import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { hashPassword, normalizeEmail } from "@/lib/auth/crypto";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";
import { TEAM_ROLE_PERMISSIONS } from "@/lib/signals/workflow";

const createAdminSchema = z.object({
  name: z.string().trim().max(80).optional().default(""),
  email: z.string().trim().email(),
  password: z.string().max(128).optional().default(""),
  permissionCodes: z.array(z.string()).min(1),
  teamRole: z.enum(["ANALYST", "SENIOR_ANALYST", "REVIEWER", "PUBLISHER"]).nullable().optional(),
});

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor || actor.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const emailNormalized = normalizeEmail(parsed.data.email);
  const teamRole = parsed.data.teamRole ?? "REVIEWER";
  if (teamRole === "ANALYST" || teamRole === "SENIOR_ANALYST") {
    return NextResponse.json({ error: "Create analyst accounts through Analyst Management so their public profiles are linked." }, { status: 400 });
  }
  const permissionCodes = [...new Set([...parsed.data.permissionCodes, ...TEAM_ROLE_PERMISSIONS[teamRole]])];
  const existing = await prisma.user.findUnique({ where: { emailNormalized } });
  const permissions = await prisma.permission.findMany({
    where: { code: { in: permissionCodes } },
  });
  if (permissions.length !== permissionCodes.length) {
    return NextResponse.json({ error: "One or more selected permissions are invalid." }, { status: 400 });
  }

  if (existing) {
    if (existing.role !== "MEMBER") {
      return NextResponse.json({ error: "This email already belongs to an administrator." }, { status: 409 });
    }
    if (!existing.isActive) {
      return NextResponse.json({ error: "This member account is inactive. Reactivate it before granting administrator access." }, { status: 409 });
    }

    try {
      await prisma.$transaction(async (tx) => {
        const promoted = await tx.user.updateMany({
          where: { id: existing.id, role: "MEMBER", isActive: true },
          data: { role: "ADMIN", teamRole },
        });
        if (promoted.count !== 1) throw new Error("ACCOUNT_CHANGED");

        for (const permission of permissions) {
          await tx.adminPermission.upsert({
            where: { userId_permissionId: { userId: existing.id, permissionId: permission.id } },
            create: { userId: existing.id, permissionId: permission.id, grantedBy: actor.id },
            update: { grantedBy: actor.id, grantedAt: new Date(), revokedAt: null },
          });
        }
      });
    } catch (error) {
      if (error instanceof Error && error.message === "ACCOUNT_CHANGED") {
        return NextResponse.json({ error: "This account changed while you were assigning access. Refresh and try again." }, { status: 409 });
      }
      throw error;
    }

    const admin = await prisma.user.findUniqueOrThrow({
      where: { id: existing.id },
      select: { id: true, email: true, name: true, role: true },
    });
    await audit({
      actorId: actor.id,
      action: "ADMIN_PROMOTED",
      entityType: "User",
      entityId: admin.id,
      metadata: { teamRole, permissionCodes: permissions.map((permission) => permission.code) },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ admin, promoted: true });
  }

  if (parsed.data.name.trim().length < 2 || parsed.data.password.length < 10) {
    return NextResponse.json({ error: "For a new account, enter a name and an initial password of at least 10 characters." }, { status: 400 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  let admin;
  try {
    admin = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim(),
        emailNormalized,
        emailVerified: new Date(),
        passwordHash,
        role: "ADMIN",
        teamRole,
        isActive: true,
        permissions: {
          create: permissions.map((permission) => ({
            permissionId: permission.id,
            grantedBy: actor.id,
          })),
        },
      },
      select: { id: true, email: true, name: true, role: true },
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: "An account with that email was just created. Refresh and promote the existing account instead." }, { status: 409 });
    }
    throw error;
  }

  await audit({
    actorId: actor.id,
    action: "ADMIN_CREATED",
    entityType: "User",
    entityId: admin.id,
    metadata: { teamRole, permissionCodes: permissions.map((permission) => permission.code) },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ admin, promoted: false }, { status: 201 });
}
