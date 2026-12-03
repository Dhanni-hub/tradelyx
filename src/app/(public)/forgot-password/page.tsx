"use client";

import React, { useState } from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json().catch(() => null) as { error?: string; message?: string } | null;
      if (!response.ok) {
        setError(result?.error ?? "We couldn't process this request. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <GlassCard level={2} className="p-7 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold text-[#F4F6FA]">Reset Password</h1>
          <p className="text-sm text-[#AAB6C7]">
            Enter your account email and we&apos;ll send reset instructions if an
            account exists.
          </p>
        </div>

        {sent ? (
          <div className="text-center space-y-4 py-4">
            <p className="text-sm text-[#16A36A]">
              If <strong>{email}</strong> matches an active account, reset instructions will be sent. Check your inbox and spam folder. If no email arrives, contact support.
            </p>
            <Link
              href="/login"
              className="glass-btn glass-btn-secondary px-5 py-2.5 text-sm rounded-xl inline-flex"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <GlassInput
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {error && (
              <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            )}
            <GlassButton
              type="submit"
              variant="primary"
              className="w-full py-3"
              loading={loading}
              disabled={loading}
            >
              Send Reset Link
            </GlassButton>
          </form>
        )}

        <p className="text-center text-xs text-[#AAB6C7]">
          <Link href="/login" className="text-[#4A9EFF] hover:underline">
            Back to sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
