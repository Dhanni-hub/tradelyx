import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getClientIp } from "@/lib/auth/rate-limit";
import { reviewSignal, submitSignalForReview } from "@/lib/signals/service";

const bodySchema = z.object({
  action: z.enum(["SUBMIT", "APPROVE", "REJECT", "RETURN"]),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const { id } = await context.params;
  const action = parsed.data.action;
  if (action === "SUBMIT") {
    const signal = await prisma.signal.findUnique({ where: { id }, select: { authorId: true } });
    if (!signal || signal.authorId !== user.id) return NextResponse.json({ error: "Only the signal author can submit it" }, { status: 403 });
    if (!(await hasPermission(user.id, "signals.submit_review"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    try { await submitSignalForReview(id, user.id, getClientIp(request)); return NextResponse.json({ ok: true }); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not submit signal" }, { status: 400 }); }
  }
  const signal = action === "APPROVE"
    ? await prisma.signal.findUnique({ where: { id }, select: { authorId: true } })
    : null;
  if (action === "APPROVE" && !signal) return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  const permission = action === "APPROVE"
    ? signal?.authorId === user.id ? "signals.approve_own" : "signals.approve"
    : "signals.review";
  if (!(await hasPermission(user.id, permission))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await reviewSignal(id, action, user.id, parsed.data.reason, getClientIp(request));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not review signal" }, { status: 400 });
  }
}
