import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { markBrowserAsKnownUser, recordNewBrowser, recordSiteMetric } from "@/lib/analytics/site-metrics";

const VISITOR_COOKIE = "tlx_visitor";
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 * 2;
const eventSchema = z.object({
  event: z.enum(["new_browser", "known_user", "telegram_click"]),
}).strict();

function isCrawler(userAgent: string) {
  return /\b(bot|crawler|spider|facebookexternalhit|meta-externalagent|preview)\b/i.test(userAgent);
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return new NextResponse(null, { status: 403 });
  try {
    if (new URL(origin).origin !== new URL(request.url).origin) {
      return new NextResponse(null, { status: 403 });
    }
  } catch {
    return new NextResponse(null, { status: 403 });
  }

  const limit = checkRateLimit("site-analytics:" + getClientIp(request), 60, 60_000);
  if (!limit.allowed) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

  const body = await request.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  if (parsed.data.event === "telegram_click") {
    await recordSiteMetric("telegram_click");
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  // On authentication database errors, skip analytics rather than risk counting a member as a new visitor.
  let user;
  try {
    user = await getApiUser();
  } catch {
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  if (parsed.data.event === "known_user" && !user) {
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  const existingToken = request.cookies.get(VISITOR_COOKIE)?.value;
  const hasValidToken = Boolean(existingToken && /^[A-Za-z0-9_-]{40,50}$/.test(existingToken));
  const token = hasValidToken ? existingToken! : randomBytes(32).toString("base64url");
  const visitorHash = createHash("sha256").update(token).digest("hex");

  if (parsed.data.event === "known_user" || user) {
    await markBrowserAsKnownUser(visitorHash);
  } else if (!isCrawler(request.headers.get("user-agent") ?? "")) {
    await recordNewBrowser(visitorHash);
  }

  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (!hasValidToken) {
    response.cookies.set(VISITOR_COOKIE, token, {
      httpOnly: true,
      secure: new URL(request.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: VISITOR_COOKIE_MAX_AGE,
    });
  }
  return response;
}
