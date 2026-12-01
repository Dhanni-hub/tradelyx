"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";
import { NavIcon } from "@/components/ui/NavIcon";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, referralCode: new URLSearchParams(window.location.search).get("ref") ?? undefined }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Unable to create account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <GlassCard level={2} className="p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <NavIcon name="profile" className="size-6 text-[#8FC7B8]" />
          </div>
          <h1 className="text-2xl font-bold text-[#F4F6FA]">
            Create Free Account
          </h1>
          <p className="text-sm text-[#AAB6C7]">
            Start with Free signals across Forex, Crypto &amp; Stocks
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[rgba(220,104,104,0.12)] border border-[rgba(220,104,104,0.35)] px-4 py-3 text-xs text-[#f08080]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <GlassInput
            label="Full Name"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <GlassInput
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <GlassInput
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Use 8+ characters with a mix of letters and numbers."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            rightElement={<button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="rounded px-1 py-1 text-xs font-semibold text-[#AAB6C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{showPassword ? "Hide" : "Show"}</button>}
            minLength={8}
            required
          />
          <GlassButton
            type="submit"
            variant="primary"
            className="w-full py-3"
            loading={loading}
          >
            Create Account
          </GlassButton>
        </form>

        <p className="text-center text-[11px] text-[#AAB6C7] leading-relaxed">
          By registering, you agree to our{" "}
          <Link href="/terms" className="text-[#4A9EFF] hover:underline">
            Terms
          </Link>
          ,{" "}
          <Link href="/privacy" className="text-[#4A9EFF] hover:underline">
            Privacy Policy
          </Link>
          , and{" "}
          <Link href="/risk-disclosure" className="text-[#4A9EFF] hover:underline">
            Risk Disclosure
          </Link>
          .
        </p>

        <p className="text-center text-xs text-[#AAB6C7]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-[#4A9EFF] font-medium hover:text-[#7B6EF6] transition-colors"
          >
            Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
