import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export async function POST() {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to connect Telegram." }, { status: 401 });
  const username = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
  if (!username || !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Telegram notifications are not configured yet." }, { status: 503 });
  }

  const token = randomBytes(24).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  await prisma.user.update({
    where: { id: user.id },
    data: { telegramLinkHash: hash, telegramLinkExpiresAt: new Date(Date.now() + 10 * 60_000) },
  });
  return NextResponse.json({ url: `https://t.me/${username}?start=${token}` });
}
