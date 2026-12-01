"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";
import { NavIcon } from "@/components/ui/NavIcon";

export default function LoginPage() {
  const router = useRouter();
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
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Invalid email or password.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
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
          <h1 className="text-2xl font-bold text-[#F4F6FA]">Welcome back</h1>
          <p className="text-sm text-[#AAB6C7]">
            Sign in to access your Tradelyx workspace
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
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            rightElement={<button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="rounded px-1 py-1 text-xs font-semibold text-[#AAB6C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{showPassword ? "Hide" : "Show"}</button>}
            required
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs text-[#4A9EFF] hover:text-[#7B6EF6] transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <GlassButton
            type="submit"
            variant="primary"
            className="w-full py-3"
            loading={loading}
          >
            Sign In
          </GlassButton>
        </form>

        <p className="text-center text-xs text-[#AAB6C7]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="text-[#4A9EFF] font-medium hover:text-[#7B6EF6] transition-colors"
          >
            Create free account
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
