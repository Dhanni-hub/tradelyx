"use client";

import React, { useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";

export function UpgradeProButton({ label }: { label: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/checkout/initialize", {
        method: "POST",
      });
      const data = (await res.json()) as {
        authorizationUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.authorizationUrl) {
        setError(data.error ?? "Unable to initialize Paystack checkout.");
        return;
      }
      window.location.href = data.authorizationUrl;
    } catch {
      setError("Network error while starting checkout.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <GlassButton
        variant="gold"
        icon="arrow"
        onClick={handleCheckout}
        loading={loading}
      >
        {label}
      </GlassButton>
      {error && <p className="text-xs text-[#DC6868]">{error}</p>}
    </div>
  );
}
