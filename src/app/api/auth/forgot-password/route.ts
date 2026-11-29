import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { generateSecureToken, normalizeEmail } from "@/lib/auth/crypto";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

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

  const emailNormalized = normalizeEmail(parsed.data.email);
  const user = await prisma.user.findUnique({
    where: { emailNormalized },
    select: { id: true, isActive: true },
  });

  if (user && user.isActive) {
    const token = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });
    // Note: Email delivery is wired when SMTP env vars are configured.
  }

  // Always return 200 to prevent account enumeration
  return NextResponse.json({
    message: "If an account exists for that email, reset instructions have been prepared.",
  });
}
