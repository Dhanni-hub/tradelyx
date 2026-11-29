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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setSent(true);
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
              If an account matches <strong>{email}</strong>, password reset
              instructions have been prepared.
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
            <GlassButton
              type="submit"
              variant="primary"
              className="w-full py-3"
              loading={loading}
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
