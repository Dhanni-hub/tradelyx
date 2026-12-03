import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

const profileSchema = z.object({
  email: z.string().email().max(254), displayName: z.string().trim().min(2).max(80),
  profileImageUrl: z.union([z.string().url().max(500), z.literal("")]).optional(),
  biography: z.string().trim().max(1000).optional(), specialisation: z.string().trim().min(2).max(100),
  markets: z.array(z.enum(["FOREX", "CRYPTO", "STOCKS"])).min(1).max(3),
  teamRole: z.enum(["ANALYST", "SENIOR_ANALYST"]),
});
const BASE_PERMISSIONS = ["signals.read", "signals.create", "signals.edit_own", "signals.submit_review", "signals.approve_own", "performance.view"];

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (actor.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile" }, { status: 400 });
  const email = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { emailNormalized: email }, select: { id: true, role: true, teamRole: true, analystProfile: { select: { id: true } } } });
  if (!user) return NextResponse.json({ error: "Create the person's member account first, then attach the analyst profile." }, { status: 404 });
  if (user.role === "SUPER_ADMIN" || user.analystProfile) return NextResponse.json({ error: "This account cannot be assigned as a new analyst." }, { status: 409 });
  try {
    const profile = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({ where: { id: user.id }, data: { role: "ADMIN", teamRole: parsed.data.teamRole } });
      for (const code of BASE_PERMISSIONS) {
        const permission = await tx.permission.findUnique({ where: { code }, select: { id: true } });
        if (!permission) continue;
        await tx.adminPermission.upsert({ where: { userId_permissionId: { userId: user.id, permissionId: permission.id } }, create: { userId: user.id, permissionId: permission.id, grantedBy: actor.id }, update: { grantedBy: actor.id, grantedAt: new Date(), revokedAt: null } });
      }
      return tx.analystProfile.create({ data: { userId: updatedUser.id, displayName: parsed.data.displayName, profileImageUrl: parsed.data.profileImageUrl || null, biography: parsed.data.biography || null, specialisation: parsed.data.specialisation, markets: parsed.data.markets } });
    });
    await audit({ actorId: actor.id, action: "ANALYST_CREATED", entityType: "AnalystProfile", entityId: profile.id, metadata: { teamRole: parsed.data.teamRole, markets: parsed.data.markets }, ipAddress: getClientIp(request) });
    return NextResponse.json({ profile }, { status: 201 });
  } catch { return NextResponse.json({ error: "Could not create analyst profile." }, { status: 500 }); }
}

export async function GET() {
  const analysts = await prisma.analystProfile.findMany({ where: { isActive: true }, select: { displayName: true, profileImageUrl: true, biography: true, specialisation: true, markets: true, addedAt: true, user: { select: { id: true } } }, orderBy: { addedAt: "asc" } });
  return NextResponse.json({ analysts: analysts.map((profile) => ({ displayName: profile.displayName, profileImageUrl: profile.profileImageUrl, biography: profile.biography, specialisation: profile.specialisation, markets: profile.markets, addedAt: profile.addedAt })) });
}
