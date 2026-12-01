import { prisma } from "@/lib/db/client";

const API = "https://api.telegram.org";

export async function sendTelegramChatMessage(chatId: string, message: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;
  try {
    const response = await fetch(`${API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message.slice(0, 3900), disable_web_page_preview: false }),
      signal: AbortSignal.timeout(5000),
    });
    const result = await response.json().catch(() => null) as { ok?: boolean; description?: string } | null;
    if (!response.ok || !result?.ok) throw new Error(result?.description ?? `Telegram HTTP ${response.status}`);
    return true;
  } catch (error) {
    console.error("Telegram member update failed:", error instanceof Error ? error.message : "Unknown error");
    return false;
  }
}

export async function sendTelegramToUsers(userIds: string[], message: string) {
  if (!process.env.TELEGRAM_BOT_TOKEN || userIds.length === 0) return;
  const users = await prisma.user.findMany({
    where: { id: { in: [...new Set(userIds)] }, isActive: true, telegramChatId: { not: null } },
    select: { id: true, telegramChatId: true },
  }).catch((error) => {
    console.error("Could not load Telegram subscribers:", error instanceof Error ? error.message : "Unknown error");
    return [];
  });
  for (let index = 0; index < users.length; index += 25) {
    await Promise.all(users.slice(index, index + 25).map(async (user) => {
      if (!user.telegramChatId) return;
      const sent = await sendTelegramChatMessage(user.telegramChatId, message);
      if (!sent) return;
    }));
    if (index + 25 < users.length) await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

export async function sendTelegramToUser(userId: string, message: string) {
  return sendTelegramToUsers([userId], message);
}
