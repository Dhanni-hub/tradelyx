"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";

const NAV_LINKS = [
  { href: "/trading-signals", label: "Trading Signals" },
  { href: "/performance", label: "Performance" },
  { href: "/markets", label: "Markets" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export function PublicHeader({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileOpen = openForPath === pathname;
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <nav
        aria-label="Primary navigation"
        className="mx-auto max-w-7xl glass-l2 rounded-2xl px-3 py-2.5 sm:px-6 sm:py-3 flex items-center justify-between"
      >
        <BrandLogo size="default" href={isAuthenticated ? "/dashboard" : "/"} />

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-white/10 text-[#F4F6FA]"
                    : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href={isAuthenticated ? "/dashboard" : "/login"}
            className="px-4 py-2 rounded-xl text-sm font-medium text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5 transition-colors"
          >
            {isAuthenticated ? "Dashboard" : "Login"}
          </Link>
          {!isAuthenticated && <Link
            href="/register"
            className="glass-btn glass-btn-primary text-sm px-4 py-2 rounded-xl"
          >
            Get Started
          </Link>}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setOpenForPath(mobileOpen ? null : pathname)}
          className="md:hidden glass-l3 rounded-xl p-2 text-[#F4F6FA]"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {mobileOpen ? (
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <button aria-label="Close navigation menu" onClick={() => setOpenForPath(null)} className="absolute inset-0 h-full w-full bg-black/90" />
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="absolute right-0 top-0 flex h-dvh w-[min(88vw,22rem)] flex-col gap-2 overflow-y-auto border-l border-white/10 bg-[#0B0B0D] p-5 pt-[max(1.25rem,env(safe-area-inset-top))] shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <BrandLogo size="sm" href={isAuthenticated ? "/dashboard" : "/"} />
              <button type="button" onClick={() => setOpenForPath(null)} className="glass-l3 rounded-xl p-2 text-[#F4F6FA]" aria-label="Close navigation menu">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpenForPath(null)}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-white/10 text-[#F4F6FA]"
                    : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <hr className="divider-glass my-2" />
          <div className="mt-auto flex flex-col gap-2 pb-[env(safe-area-inset-bottom)]">
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              onClick={() => setOpenForPath(null)}
              className="glass-btn glass-btn-secondary text-sm py-2.5 text-center rounded-xl flex-1"
            >
              {isAuthenticated ? "Dashboard" : "Login"}
            </Link>
            {!isAuthenticated && <Link
              href="/register"
              onClick={() => setOpenForPath(null)}
              className="glass-btn glass-btn-primary text-sm py-2.5 text-center rounded-xl flex-1"
            >
              Get Started
            </Link>}
          </div>
          </nav>
        </div>
      )}
    </header>
  );
}
