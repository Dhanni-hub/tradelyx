import { requireSuperAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { AnalystManager } from "@/components/admin/AnalystManager";

export default async function AnalystsAdminPage() {
  await requireSuperAdmin();
  const profiles = await prisma.analystProfile.findMany({ include: { user: { select: { email: true, teamRole: true } } }, orderBy: { addedAt: "asc" } });
  return <section className="space-y-5"><header><h1 className="text-2xl font-bold text-[#F4F6FA]">Analyst management</h1><p className="mt-1 text-sm text-[#AAB6C7]">Manage public analyst biographies and their signal authoring access.</p></header><AnalystManager analysts={profiles.map((profile) => ({ id: profile.id, email: profile.user.email, displayName: profile.displayName, profileImageUrl: profile.profileImageUrl, biography: profile.biography, specialisation: profile.specialisation, markets: profile.markets, isActive: profile.isActive, teamRole: profile.user.teamRole === "SENIOR_ANALYST" ? "SENIOR_ANALYST" : "ANALYST" }))} /></section>;
}
