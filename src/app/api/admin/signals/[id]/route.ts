import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { signalSchema } from "@/lib/signals/validation";
import { updateSignal } from "@/lib/signals/service";
import { getClientIp } from "@/lib/auth/rate-limit";

const updateBodySchema = signalSchema.and(
  z.object({ changeNote: z.string().max(300).optional() })
);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.signal.findUnique({ where: { id }, select: { authorId: true, status: true } });
  const canEditAny = await hasPermission(user.id, "signals.edit_any");
  const canEditOwn = existing?.authorId === user.id && await hasPermission(user.id, "signals.edit_own");
  const canReview = await hasPermission(user.id, "signals.review");
  const canEditActive = canEditAny && canReview;
  if (!existing || (existing.status === "ACTIVE" ? !canEditActive : !canEditAny && !canEditOwn)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }
  if (parsed.data.overrideReason && !(await hasPermission(user.id, "signals.edit_any"))) {
    return NextResponse.json({ error: "Only a reviewer or Super Admin can override signal price rules" }, { status: 403 });
  }

  try {
    const signal = await updateSignal(
      id,
      parsed.data,
      user.id,
      parsed.data.changeNote,
      getClientIp(request)
    );
    return NextResponse.json({ signal });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update signal";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
