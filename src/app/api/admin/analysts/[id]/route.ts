import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

const updateSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  profileImageUrl: z.union([z.string().url().max(500), z.literal("")]).optional(),
  biography: z.string().trim().max(1000).optional(),
  specialisation: z.string().trim().min(2).max(100),
  markets: z.array(z.enum(["FOREX", "CRYPTO", "STOCKS"])).min(1).max(3),
  teamRole: z.enum(["ANALYST", "SENIOR_ANALYST"]),
  isActive: z.boolean(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getApiUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (actor.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile" }, { status: 400 });
  const { id } = await context.params;
  const before = await prisma.analystProfile.findUnique({ where: { id }, select: { isActive: true, userId: true, user: { select: { teamRole: true } } } });
  if (!before) return NextResponse.json({ error: "Analyst not found" }, { status: 404 });
  const { profile, priorGrantCount } = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: before.userId }, data: { teamRole: parsed.data.teamRole } });
    const updatedProfile = await tx.analystProfile.update({ where: { id }, data: { displayName: parsed.data.displayName, profileImageUrl: parsed.data.profileImageUrl || null, biography: parsed.data.biography || null, specialisation: parsed.data.specialisation, markets: parsed.data.markets, isActive: parsed.data.isActive } });
    let activeGrantCount = 0;
    if (before.isActive !== updatedProfile.isActive) {
      const permissionRows = await tx.adminPermission.findMany({ where: { userId: before.userId }, select: { id: true, revokedAt: true } });
      activeGrantCount = permissionRows.filter((row) => !row.revokedAt).length;
      if (updatedProfile.isActive) {
        const baseline = ["signals.read", "signals.create", "signals.edit_own", "signals.submit_review", "performance.view"];
        for (const code of baseline) {
          const permission = await tx.permission.findUnique({ where: { code }, select: { id: true } });
          if (permission) await tx.adminPermission.upsert({ where: { userId_permissionId: { userId: before.userId, permissionId: permission.id } }, create: { userId: before.userId, permissionId: permission.id, grantedBy: actor.id }, update: { grantedBy: actor.id, grantedAt: new Date(), revokedAt: null } });
        }
      } else {
        await tx.adminPermission.updateMany({ where: { userId: before.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      }
    }
    return { profile: updatedProfile, priorGrantCount: activeGrantCount };
  });
  if (before.isActive !== profile.isActive) {
    await audit({ actorId: actor.id, action: profile.isActive ? "ANALYST_REACTIVATED" : "ANALYST_DEACTIVATED", entityType: "AnalystProfile", entityId: id, metadata: { isActive: profile.isActive, permissionGrantCount: priorGrantCount }, ipAddress: getClientIp(request) });
  } else {
    await audit({ actorId: actor.id, action: "ANALYST_UPDATED", entityType: "AnalystProfile", entityId: id, metadata: { markets: profile.markets, previousTeamRole: before.user.teamRole, teamRole: parsed.data.teamRole }, ipAddress: getClientIp(request) });
  }
  return NextResponse.json({ profile });
}
