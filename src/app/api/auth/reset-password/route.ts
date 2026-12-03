import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { hashPassword, hashResetToken } from "@/lib/auth/crypto";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth/password-policy";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit/log";

const resetSchema = z.object({
  token: z.string().regex(/^[a-f\d]{64}$/i, "Reset token is invalid or has expired."),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH),
});

class ResetTokenClaimError extends Error {}

function logResetFailure(stage: string, error: unknown) {
  const type = error instanceof Error ? error.name : "UnknownError";
  console.error(`[password-reset] ${stage} failed (${type}).`);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`reset:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  let resetRecord;
  try {
    const rawToken = parsed.data.token;
    resetRecord = await prisma.passwordReset.findFirst({
      where: {
        // The raw-token clause keeps any pre-hash, unexpired tokens usable.
        OR: [{ token: hashResetToken(rawToken) }, { token: rawToken }],
      },
    });
  } catch (error) {
    logResetFailure("token lookup", error);
    return NextResponse.json({ error: "Unable to reset your password right now. Please try again." }, { status: 503 });
  }

  if (
    !resetRecord ||
    resetRecord.usedAt !== null ||
    resetRecord.expiresAt < new Date()
  ) {
    return NextResponse.json(
      { error: "Reset token is invalid or has expired." },
      { status: 400 }
    );
  }

  let passwordHash: string;
  try {
    passwordHash = await hashPassword(parsed.data.password);
  } catch (error) {
    logResetFailure("password hashing", error);
    return NextResponse.json({ error: "Unable to reset your password right now. Please try again." }, { status: 503 });
  }
  const now = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      // Claim the token conditionally inside the transaction. A concurrent
      // request can update at most one row, so it cannot reuse the token.
      const claimed = await tx.passwordReset.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) throw new ResetTokenClaimError("Reset token was already consumed");

      await tx.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      });
      await tx.session.deleteMany({
        where: { userId: resetRecord.userId },
      });
    });
  } catch (error) {
    if (error instanceof ResetTokenClaimError) {
      return NextResponse.json(
        { error: "Reset token is invalid or has expired." },
        { status: 400 }
      );
    }
    logResetFailure("password update", error);
    return NextResponse.json({ error: "Unable to reset your password right now. Please try again." }, { status: 503 });
  }

  try {
    await audit({
      actorId: resetRecord.userId,
      action: "USER_PASSWORD_RESET",
      entityType: "User",
      entityId: resetRecord.userId,
      ipAddress: ip,
    });
  } catch (error) {
    // The password update is complete; audit failure must not expose the token
    // or cause the client to retry a successfully consumed reset link.
    logResetFailure("audit record", error);
  }

  return NextResponse.json({ success: true });
}
