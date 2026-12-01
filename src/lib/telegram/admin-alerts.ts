const TELEGRAM_API = "https://api.telegram.org";

/** Send a best-effort site event to the private administrator Telegram chat. */
export async function sendAdminTelegramAlert(message: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return;

  try {
    const response = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message.trim().slice(0, 3900),
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(5000),
    });
    const result = await response.json().catch(() => null) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!response.ok || !result?.ok) {
      throw new Error(result?.description ?? `Telegram returned HTTP ${response.status}`);
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown Telegram delivery failure";
    console.error("Telegram admin alert failed:", detail);
  }
}
