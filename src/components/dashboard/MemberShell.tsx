"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AccessBadge } from "@/components/ui/Badges";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import { GlobalMarketBackdrop } from "@/components/marketing/GlobalMarketBackdrop";
import type { SessionUser } from "@/types";

interface MemberShellProps {
  user: SessionUser;
  isPro: boolean;
  unreadNotifications: number;
  children: React.ReactNode;
}

const DESKTOP_NAV = [
  { href: "/dashboard", label: "Overview", icon: "overview" },
  { href: "/signals", label: "Signals", icon: "signals" },
  { href: "/performance", label: "Performance", icon: "chart" },
  { href: "/subscription", label: "Pro & Billing", icon: "plans" },
  { href: "/notifications", label: "Notifications", icon: "notifications" },
  { href: "/profile", label: "Profile", icon: "profile" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/signals", label: "Signals", icon: "signals" },
  { href: "/subscription", label: "Pro", icon: "plans" },
];

export function MemberShell({
  user,
  isPro,
  unreadNotifications,
  children,
}: MemberShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [lastPathname, setLastPathname] = React.useState(pathname);
  const [lastUnreadCount, setLastUnreadCount] =
    React.useState(unreadNotifications);
  const [dismissedUnreadNotifications, setDismissedUnreadNotifications] =
    React.useState(pathname === "/notifications");

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    if (pathname === "/notifications") setDismissedUnreadNotifications(true);
  }
  if (unreadNotifications !== lastUnreadCount) {
    setLastUnreadCount(unreadNotifications);
    if (pathname !== "/notifications") {
      setDismissedUnreadNotifications(false);
    }
  }

  const isNotificationsPage = pathname === "/notifications";
  const hasUnreadNotifications =
    unreadNotifications > 0 &&
    !isNotificationsPage &&
    !dismissedUnreadNotifications;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="atmo-bg min-h-dvh flex flex-col md:flex-row">
      <GlobalMarketBackdrop />
      {/* Desktop Floating Glass Sidebar */}
      <aside
        aria-label="Member navigation"
        className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 p-4 z-30"
      >
        <div className="glass-l2 rounded-2xl flex-1 flex flex-col p-4 justify-between">
          <div className="space-y-6">
            <div className="px-2 pt-1 flex items-center justify-between">
              <BrandLogo size="default" href="/dashboard" />
              <AccessBadge tier={isPro ? "PRO" : "FREE"} />
            </div>

            <nav className="space-y-1">
              {DESKTOP_NAV.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-white/12 text-[#F4F6FA] border border-white/15"
                        : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <NavIcon
                        name={item.icon as NavIconName}
                        className={`size-[17px] opacity-75 ${
                          item.href === "/notifications" && hasUnreadNotifications
                            ? "notification-bell-attention"
                            : ""
                        }`}
                      />
                      {item.label}
                    </span>
                    {item.href === "/notifications" && hasUnreadNotifications && (
                      <span className="rounded-full bg-[#4A9EFF] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                        {unreadNotifications}
                      </span>
                    )}
                  </Link>
                );
              })}

              {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
                <Link
                  href="/admin"
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#D6B46A] hover:bg-[rgba(214,180,106,0.1)] transition-colors mt-3 border border-[rgba(214,180,106,0.2)]"
                >
                  <NavIcon name="admins" className="size-[17px]" />
                  Admin Panel
                </Link>
              )}
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/8">
            <Link href="/" className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5 transition-colors">
              <NavIcon name="globe" className="size-4" />
              Go to website
            </Link>
            <div className="px-2">
              <p className="text-xs font-semibold text-[#F4F6FA] truncate">
                {user.name ?? "Member"}
              </p>
              <p className="text-[11px] text-[#AAB6C7] truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium text-[#AAB6C7] hover:text-[#DC6868] hover:bg-white/5 transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 px-4 pt-3">
        <div className="glass-l2 rounded-2xl px-4 py-2.5 flex items-center justify-between">
          <BrandLogo size="sm" href="/dashboard" />
          <div className="flex items-center gap-2.5">
            <Link href="/performance" aria-label="Performance" title="Performance" className="rounded-lg p-1.5 text-[#AAB6C7] hover:bg-white/5 hover:text-[#F4F6FA]">
              <NavIcon name="chart" className="size-[18px]" />
            </Link>
            <Link href="/" aria-label="Go to website" title="Go to website" className="rounded-lg p-1.5 text-[#AAB6C7] hover:bg-white/5 hover:text-[#F4F6FA]">
              <NavIcon name="globe" className="size-[18px]" />
            </Link>
            <Link
              href="/notifications"
              className="relative p-1.5 text-[#AAB6C7] hover:text-[#F4F6FA]"
              aria-label={
                hasUnreadNotifications
                  ? `Notifications, ${unreadNotifications} unread`
                  : "Notifications"
              }
            >
              <NavIcon
                name="notifications"
                className={`size-[19px] ${
                  hasUnreadNotifications ? "notification-bell-attention" : ""
                }`}
              />
              {hasUnreadNotifications && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#4A9EFF]" />
              )}
            </Link>
            <AccessBadge tier={isPro ? "PRO" : "FREE"} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="atmo-content flex-1 md:pl-64 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-10">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Floating mobile navigation: three grouped destinations and a separate profile action */}
      <nav
        aria-label="Mobile bottom navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto flex w-full max-w-[420px] items-center justify-center gap-3">
          <div className="pointer-events-auto flex min-w-0 flex-1 items-center justify-around rounded-full border border-white/10 bg-[#15171B]/95 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
            {MOBILE_BOTTOM_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full px-1 py-2.5 text-[10px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    active
                      ? "bg-[#292C32] text-[#F4F6FA] shadow-inner"
                      : "text-[#AAB6C7] hover:bg-white/[0.06] hover:text-[#F4F6FA]"
                  }`}
                >
                  <NavIcon name={item.icon as NavIconName} className="size-5" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <Link
            href="/profile"
            aria-label="Profile"
            aria-current={pathname === "/profile" ? "page" : undefined}
            className={`pointer-events-auto flex size-[54px] shrink-0 items-center justify-center rounded-full border shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              pathname === "/profile"
                ? "border-white/20 bg-[#292C32] text-white"
                : "border-white/10 bg-[#15171B]/95 text-[#AAB6C7] hover:bg-[#22252A] hover:text-white"
            }`}
          >
            <NavIcon name="profile" className="size-[22px]" />
          </Link>
        </div>
      </nav>
    </div>
  );
}
