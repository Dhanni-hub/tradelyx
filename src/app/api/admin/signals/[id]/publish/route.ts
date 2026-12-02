import { NextResponse } from "next/server";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { publishSignal } from "@/lib/signals/service";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await hasPermission(user.id, "signals.publish"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const signal = await publishSignal(id, user.id, getClientIp(request));
    return NextResponse.json({ signal });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to publish signal";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
