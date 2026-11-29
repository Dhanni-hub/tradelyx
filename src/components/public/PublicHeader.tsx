"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";

const NAV_LINKS = [
  { href: "/markets", label: "Markets" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <nav
        aria-label="Primary navigation"
        className="mx-auto max-w-7xl glass-l2 rounded-2xl px-4 py-3 sm:px-6 flex items-center justify-between"
      >
        <BrandLogo size="default" />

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
            href="/login"
            className="px-4 py-2 rounded-xl text-sm font-medium text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5 transition-colors"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="glass-btn glass-btn-primary text-sm px-4 py-2 rounded-xl"
          >
            Get Started
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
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
        <div
          id="mobile-nav-menu"
          className="md:hidden mx-auto max-w-7xl mt-2 glass-l2 rounded-2xl p-4 flex flex-col gap-2"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-white/10 text-[#F4F6FA]"
                    : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <hr className="divider-glass my-1" />
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="glass-btn glass-btn-secondary text-sm py-2.5 text-center rounded-xl flex-1"
            >
              Login
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="glass-btn glass-btn-primary text-sm py-2.5 text-center rounded-xl flex-1"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
