import { NextResponse } from "next/server";
import { destroySession, getApiUser } from "@/lib/auth/session";
import { getClientIp } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit/log";

export async function POST(request: Request) {
  const user = await getApiUser();
  await destroySession();

  if (user) {
    await audit({
      actorId: user.id,
      action: "USER_LOGOUT",
      entityType: "User",
      entityId: user.id,
      ipAddress: getClientIp(request),
    });
  }

  return NextResponse.json({ success: true });
}
