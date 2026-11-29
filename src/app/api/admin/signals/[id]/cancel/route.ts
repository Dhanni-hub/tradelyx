import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { cancelSignal } from "@/lib/signals/service";
import { getClientIp } from "@/lib/auth/rate-limit";

const cancelSchema = z.object({
  cancelReason: z.string().trim().min(3, "Cancellation reason is required").max(500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await hasPermission(user.id, "SIGNALS_PUBLISH"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Cancellation reason required" },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  try {
    const signal = await cancelSignal(
      id,
      parsed.data.cancelReason,
      user.id,
      getClientIp(request)
    );
    return NextResponse.json({ signal });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to cancel signal";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
