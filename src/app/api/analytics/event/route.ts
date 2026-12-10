import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { recordSiteMetric } from "@/lib/analytics/site-metrics";

const eventSchema = z.object({ event: z.enum(["page_view", "telegram_click"]) }).strict();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  try {
    if (new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const limit = checkRateLimit("public-site-metrics:" + getClientIp(request), 240, 60_000);
  if (!limit.allowed) return new NextResponse(null, { status: 204 });

  const body = await request.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid metric event" }, { status: 400 });

  await recordSiteMetric(parsed.data.event);
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
