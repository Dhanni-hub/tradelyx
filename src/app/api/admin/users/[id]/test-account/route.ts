import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getClientIp, checkRateLimit } from "@/lib/auth/rate-limit";
import { writeAuditInTransaction } from "@/lib/audit/log";

const bodySchema = z.object({ isTestAccount: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getApiUser();
  if (!actor || !(await hasPermission(actor.id, "USERS_MANAGE"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const limit = checkRateLimit(`test-account:${actor.id}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid test-account setting." }, { status: 400 });
  }

  const { id } = await context.params;
  const ipAddress = getClientIp(request);
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { id },
      select: { id: true, isTestAccount: true },
    });
    if (!existing) return null;

    if (existing.isTestAccount === parsed.data.isTestAccount) {
      return { isTestAccount: existing.isTestAccount };
    }

    await tx.user.update({
      where: { id },
      data: { isTestAccount: parsed.data.isTestAccount },
    });
    await writeAuditInTransaction(tx, {
      actorId: actor.id,
      action: "USER_TEST_ACCOUNT_CHANGED",
      entityType: "User",
      entityId: id,
      metadata: {
        previousIsTestAccount: existing.isTestAccount,
        isTestAccount: parsed.data.isTestAccount,
      },
      ipAddress,
    });
    return { isTestAccount: parsed.data.isTestAccount };
  });

  if (!result) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json(result);
}
