import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { hashPassword, normalizeEmail } from "@/lib/auth/crypto";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit/log";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  referralCode: z.string().trim().min(1).max(40).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const emailNormalized = normalizeEmail(parsed.data.email);
  const existing = await prisma.user.findUnique({
    where: { emailNormalized },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const referrer = parsed.data.referralCode
    ? await prisma.user.findUnique({ where: { referralCode: parsed.data.referralCode }, select: { id: true } })
    : null;
  if (parsed.data.referralCode && !referrer) {
    return NextResponse.json({ error: "This invite link is not valid." }, { status: 400 });
  }

  // Always create as MEMBER (Free) — never accept role from client
  const user = await prisma.user.create({
    data: {
      email: parsed.data.email.trim(),
      emailNormalized,
      name: parsed.data.name,
      passwordHash,
      role: "MEMBER",
      isActive: true,
      referredById: referrer?.id,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });

  await createSession(user.id, {
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") ?? undefined,
  });

  await audit({
    actorId: user.id,
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: user.id,
    ipAddress: ip,
  });

  await sendAdminTelegramAlert(`TRADElyx · New member registered\nRole: ${user.role}\nReferral: ${referrer ? "Referred signup" : "Direct signup"}`);

  return NextResponse.json({ user }, { status: 201 });
}
