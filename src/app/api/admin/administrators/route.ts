import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { hashPassword, normalizeEmail } from "@/lib/auth/crypto";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(10).max(128),
  permissionCodes: z.array(z.string()).min(1),
});

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor || actor.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const emailNormalized = normalizeEmail(parsed.data.email);
  const existing = await prisma.user.findUnique({ where: { emailNormalized } });
  if (existing) {
    return NextResponse.json({ error: "Email already exists" }, { status: 409 });
  }

  const permissions = await prisma.permission.findMany({
    where: { code: { in: parsed.data.permissionCodes } },
  });

  const passwordHash = await hashPassword(parsed.data.password);

  // Delegated admins are always created as ADMIN (never SUPER_ADMIN)
  const admin = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.trim(),
      emailNormalized,
      emailVerified: new Date(),
      passwordHash,
      role: "ADMIN",
      isActive: true,
      permissions: {
        create: permissions.map((p) => ({
          permissionId: p.id,
          grantedBy: actor.id,
        })),
      },
    },
    select: { id: true, email: true, name: true, role: true },
  });

  await audit({
    actorId: actor.id,
    action: "ADMIN_CREATED",
    entityType: "User",
    entityId: admin.id,
    metadata: { permissionCodes: permissions.map((p) => p.code) },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ admin }, { status: 201 });
}
