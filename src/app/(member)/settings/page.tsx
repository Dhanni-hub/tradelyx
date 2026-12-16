import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { SettingsForm } from "@/components/dashboard/SettingsForm";
import { DeleteAccountSection } from "@/components/dashboard/DeleteAccountSection";
import { StarterGuideLink } from "@/components/dashboard/StarterGuideLink";
import { WebPushSettings } from "@/components/dashboard/WebPushSettings";

export default async function SettingsPage() {
  const user = await requireAuth();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Account Settings
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Update your display name or change your password.
        </p>
      </div>

      <div className="flex justify-end"><StarterGuideLink /></div>

      <SettingsForm initialName={user.name ?? ""} email={user.email} />
      <WebPushSettings />
      <DeleteAccountSection />
    </div>
  );
}
