// Tradelyx — Auth & RBAC session helpers (server-side only)

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/db/client";
import { generateSecureToken } from "@/lib/auth/crypto";
import { PERMISSIONS, type PermissionCode, type SessionUser } from "@/types";

export const SESSION_COOKIE_NAME = "tradelyx_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

/** Create a DB-backed session and set an HTTP-only cookie */
export async function createSession(
  userId: string,
  meta?: { ipAddress?: string; userAgent?: string }
): Promise<string> {
  const token = generateSecureToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
      ipAddress: meta?.ipAddress ?? null,
      userAgent: meta?.userAgent ?? null,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

/** Destroy the current session in DB and clear cookie */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await prisma.session.deleteMany({ where: { token } }).catch(() => {});
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

/** Get the current session user from the request context */
export const getSessionUser = cache(async function getSessionUserImpl(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatarUrl: true,
          isActive: true,
          teamRole: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: session.user.role,
    avatarUrl: session.user.avatarUrl,
    teamRole: session.user.teamRole,
  };
});

/** Require authentication — redirects to /login if not authenticated */
export async function requireAuth(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/** Require authenticated user for API routes (returns null instead of redirecting) */
export async function getApiUser(): Promise<SessionUser | null> {
  return getSessionUser();
}

/** Require ADMIN or SUPER_ADMIN role */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }
  return user;
}

/** Require SUPER_ADMIN role */
export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }
  return user;
}

export async function requireAdminPermission(permissionCode: PermissionCode | string): Promise<SessionUser> {
  const user = await requireAdmin();
  if (!(await hasPermission(user.id, permissionCode))) redirect("/dashboard");
  return user;
}

/** Check if an admin user holds a specific permission (Super Admin holds all) */
export async function hasPermission(
  userId: string,
  permissionCode: PermissionCode | string
): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, isActive: true, teamRole: true },
  });

  if (!user || !user.isActive) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role !== "ADMIN") return false;
  if (
    permissionCode === "signals.approve_own" &&
    (user.teamRole === "ANALYST" || user.teamRole === "SENIOR_ANALYST")
  ) return true;

  const aliases: Record<string, string[]> = {
    "signals.read": ["SIGNALS_READ"],
    "signals.create": ["SIGNALS_CREATE"],
    "signals.edit_any": ["SIGNALS_UPDATE"],
    "signals.publish": ["SIGNALS_PUBLISH"],
    "signals.cancel": ["SIGNALS_PUBLISH"],
    "signals.approve": ["SIGNALS_PUBLISH"],
    "signals.approve_own": ["SIGNALS_CREATE"],
    "signals.review": ["SIGNALS_PUBLISH"],
    "signals.submit_review": ["SIGNALS_CREATE", "SIGNALS_UPDATE"],
    "performance.view": ["SIGNALS_READ"],
  };
  const codes = [permissionCode as string, ...(aliases[permissionCode as string] ?? [])];
  const perm = await prisma.adminPermission.findFirst({
    where: {
      userId,
      revokedAt: null,
      permission: { code: { in: codes } },
    },
  });

  return perm !== null;
}

export async function getUserPermissionCodes(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true, teamRole: true } });
  if (!user?.isActive) return [];
  if (user.role === "SUPER_ADMIN") return Object.keys(PERMISSIONS);
  const grants = await prisma.adminPermission.findMany({
    where: { userId, revokedAt: null },
    select: { permission: { select: { code: true } } },
  });
  const codes = grants.map((grant) => grant.permission.code);
  const mayApproveOwn =
    user.teamRole === "ANALYST" ||
    user.teamRole === "SENIOR_ANALYST" ||
    codes.some((code) => code === "signals.create" || code === "SIGNALS_CREATE");
  return [...new Set([...codes, ...(mayApproveOwn ? ["signals.approve_own"] : [])])];
}

/** Require a specific permission for an admin action */
export async function requirePermission(
  permissionCode: PermissionCode | string
): Promise<SessionUser> {
  const user = await requireAdmin();
  const allowed = await hasPermission(user.id, permissionCode);
  if (!allowed) {
    throw new Error(`FORBIDDEN: Missing permission ${permissionCode}`);
  }
  return user;
}
