import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export async function PATCH(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  let passwordHashUpdate: string | undefined;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return NextResponse.json(
        { error: "Current password is required to set a new password." },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    });

    if (
      !dbUser?.passwordHash ||
      !(await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash))
    ) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    passwordHashUpdate = await hashPassword(parsed.data.newPassword);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      ...(passwordHashUpdate ? { passwordHash: passwordHashUpdate } : {}),
    },
  });

  return NextResponse.json({ success: true });
}
