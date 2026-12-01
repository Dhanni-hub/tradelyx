import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export async function POST() {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage Telegram." }, { status: 401 });
  await prisma.user.update({
    where: { id: user.id },
    data: { telegramChatId: null, telegramLinkedAt: null, telegramLinkHash: null, telegramLinkExpiresAt: null },
  });
  return NextResponse.json({ success: true });
}
