import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { completeSignal } from "@/lib/signals/service";
import { getClientIp } from "@/lib/auth/rate-limit";

const completeSchema = z.object({
  outcome: z.enum([
    "TP1",
    "TP2",
    "TP3",
    "STOP_LOSS",
    "BREAKEVEN",
    "MANUALLY_CLOSED",
  ]),
  exitPrice: z.number().positive().finite().optional(),
  actualEntryPrice: z.number().positive().finite().optional(),
});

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outcome" }, { status: 400 });
  }

  const { id } = await context.params;
  try {
    const signal = await completeSignal(
      id,
      parsed.data.outcome,
      parsed.data.exitPrice ?? null,
      user.id,
      getClientIp(request),
      parsed.data.actualEntryPrice ?? null
    );
    return NextResponse.json({ signal });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to complete signal";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
