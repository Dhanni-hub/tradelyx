import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { generateSecureToken, hashResetToken, normalizeEmail } from "@/lib/auth/crypto";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { buildPasswordResetUrl, sendPasswordResetEmail } from "@/lib/email/password-reset";

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

const genericResponse = () => NextResponse.json({
  message: "If this email matches an active account, reset instructions will be sent. If they do not arrive, contact support.",
});

function logFailure(stage: string, error: unknown) {
  const type = error instanceof Error ? error.name : "UnknownError";
  console.error(`[password-reset] ${stage} failed (${type}).`);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`forgot:${ip}`, 5, 60_000);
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

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  try {
    const emailNormalized = normalizeEmail(parsed.data.email);
    const user = await prisma.user.findUnique({
      where: { emailNormalized },
      select: { id: true, email: true, name: true, isActive: true },
    });

    if (user?.isActive) {
      const token = generateSecureToken(32);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await prisma.passwordReset.create({
        data: {
          userId: user.id,
          token: hashResetToken(token),
          expiresAt,
        },
      });

      try {
        await sendPasswordResetEmail({
          to: user.email,
          displayName: user.name,
          resetUrl: buildPasswordResetUrl(token),
        });
      } catch (error) {
        // Keep the response indistinguishable from an unknown address; never log
        // the destination, token, URL, SMTP message, or credentials.
        logFailure("email delivery", error);
      }
    }
  } catch (error) {
    // Returning the same generic response prevents account enumeration even
    // when the database is temporarily unavailable.
    logFailure("request processing", error);
  }

  return genericResponse();
}
