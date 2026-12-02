import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/crypto";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";

const deleteSchema = z.object({ password: z.string().min(1), confirmation: z.literal("DELETE") });

export async function DELETE(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to delete your account." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter your password and type DELETE to confirm." }, { status: 400 });

  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true, role: true, analystProfile: { select: { id: true } } } });
  if (!account?.passwordHash || !(await verifyPassword(parsed.data.password, account.passwordHash))) {
    return NextResponse.json({ error: "The password is incorrect." }, { status: 400 });
  }

  if (account.role === "SUPER_ADMIN") {
    const otherSuperAdmins = await prisma.user.count({ where: { role: "SUPER_ADMIN", isActive: true, id: { not: user.id } } });
    if (otherSuperAdmins === 0) return NextResponse.json({ error: "Transfer Super Admin access before deleting the last active Super Admin account." }, { status: 409 });
  }
  if (account.analystProfile) {
    return NextResponse.json({ error: "This account is linked to published analyst history. Contact the Super Admin to deactivate it and review the retained records." }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.deleteMany({ where: { userId: user.id } });
    await tx.subscription.deleteMany({ where: { userId: user.id } });
    await tx.user.delete({ where: { id: user.id } });
  });

  await sendAdminTelegramAlert(`TRADElyx · Member account deleted\nRole: ${account.role}`);

  return NextResponse.json({ success: true });
}
