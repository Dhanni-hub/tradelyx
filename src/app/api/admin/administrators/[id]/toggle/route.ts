import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getApiUser();
  if (!actor || actor.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === actor.id) {
    return NextResponse.json({ error: "Cannot deactivate yourself" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.role !== "ADMIN") {
    return NextResponse.json({ error: "Delegated admin not found" }, { status: 404 });
  }

  const nextActive = !target.isActive;

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { isActive: nextActive },
    }),
    ...(!nextActive
      ? [prisma.session.deleteMany({ where: { userId: id } })]
      : []),
  ]);

  await audit({
    actorId: actor.id,
    action: nextActive ? "USER_REACTIVATED" : "ADMIN_DEACTIVATED",
    entityType: "User",
    entityId: id,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ isActive: nextActive });
}
