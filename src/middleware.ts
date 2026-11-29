import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const MEMBER_ROUTES = [
  "/dashboard",
  "/signals",
  "/subscription",
  "/notifications",
  "/profile",
  "/settings",
];
const ADMIN_ROUTES = ["/admin"];
const SESSION_COOKIE_NAME = "tradelyx_session";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isMemberRoute = MEMBER_ROUTES.some((r) => pathname.startsWith(r));
  const isAdminRoute = ADMIN_ROUTES.some((r) => pathname.startsWith(r));

  if (!isMemberRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Note: Full session + role + entitlement validation always runs server-side
  // in page Server Components, Server Actions, and API handlers.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/health|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
