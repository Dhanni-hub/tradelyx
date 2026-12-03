"use client";

import React, { useState } from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";
import { getPasswordResetFormError, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth/password-policy";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !token) return;

    const validationError = getPasswordResetFormError(password, confirmation);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        setError(result?.error ?? "We couldn't reset your password. Request a new link and try again.");
        return;
      }
      setSuccess(true);
      setPassword("");
      setConfirmation("");
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <GlassCard level={2} className="space-y-6 p-7 sm:p-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold text-[#F4F6FA]">Choose a new password</h1>
          <p className="text-sm text-[#AAB6C7]">Use at least 8 characters. Your other active sessions will be signed out.</p>
        </div>

        {success ? (
          <div className="space-y-4 py-3 text-center">
            <p role="status" className="text-sm text-[#57C889]">Your password has been changed. You can now sign in with your new password.</p>
            <Link href="/login" className="glass-btn glass-btn-primary inline-flex rounded-xl px-5 py-2.5 text-sm">Go to Login</Link>
          </div>
        ) : !token ? (
          <div className="space-y-4 py-3 text-center">
            <p role="alert" className="text-sm text-red-200">This reset link is invalid or incomplete. Request a new password reset link to continue.</p>
            <Link href="/forgot-password" className="glass-btn glass-btn-primary inline-flex rounded-xl px-5 py-2.5 text-sm">Request a new link</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <GlassInput
              label="New password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(null); }}
              rightElement={<button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide new password" : "Show new password"} aria-pressed={showPassword} className="rounded px-1 py-1 text-xs font-semibold text-[#AAB6C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{showPassword ? "Hide" : "Show"}</button>}
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              required
            />
            <GlassInput
              label="Confirm new password"
              type={showConfirmation ? "text" : "password"}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => { setConfirmation(event.target.value); setError(null); }}
              rightElement={<button type="button" onClick={() => setShowConfirmation((shown) => !shown)} aria-label={showConfirmation ? "Hide password confirmation" : "Show password confirmation"} aria-pressed={showConfirmation} className="rounded px-1 py-1 text-xs font-semibold text-[#AAB6C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{showConfirmation ? "Hide" : "Show"}</button>}
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              required
            />
            {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
            <GlassButton type="submit" variant="primary" className="w-full py-3" loading={loading} disabled={loading}>
              Update Password
            </GlassButton>
          </form>
        )}

        {!success && <p className="text-center text-xs text-[#AAB6C7]"><Link href="/login" className="text-[#4A9EFF] hover:underline">Back to sign in</Link></p>}
      </GlassCard>
    </div>
  );
}
