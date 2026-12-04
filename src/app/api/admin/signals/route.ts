import { NextResponse } from "next/server";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { signalSchema } from "@/lib/signals/validation";
import { createSignal } from "@/lib/signals/service";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await hasPermission(user.id, "signals.create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signalSchema.safeParse(body);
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
    const signal = await createSignal(
      parsed.data,
      user.id,
      getClientIp(request)
    );
    return NextResponse.json({ signal }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create signal";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
