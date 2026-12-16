import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { isWebPushConfigured, sendWebPushTest } from "@/lib/push/server";

export async function POST() {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to test push notifications." }, { status: 401 });
  if (!isWebPushConfigured()) return NextResponse.json({ error: "Web Push is not configured on this server." }, { status: 503 });
  if (!checkRateLimit(`push-test:${user.id}`, 3, 5 * 60_000).allowed) {
    return NextResponse.json({ error: "Please wait before sending another test notification." }, { status: 429 });
  }
  const result = await sendWebPushTest(user.id);
  if (!result.sent) {
    const error = result.reason === "no-subscriptions"
      ? "Enable notifications on this device before sending a test."
      : "The test notification could not be delivered. Re-enable notifications on this device and try again.";
    return NextResponse.json({ error }, { status: 502 });
  }
  return NextResponse.json({ sent: result.sent });
}
