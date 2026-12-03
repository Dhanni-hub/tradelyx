"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { NavIcon } from "@/components/ui/NavIcon";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function subscribeToInstallState(onChange: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onChange);
  window.addEventListener("appinstalled", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", onChange);
  };
}

function getInstallState() {
  return window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function getIsIos() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function InstallPwaCard() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const installed = useSyncExternalStore(subscribeToInstallState, getInstallState, () => false);
  const isIos = useSyncExternalStore(() => () => {}, getIsIos, () => false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!installPrompt) {
      setShowInstructions((current) => !current);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setShowInstructions(false);
    setInstallPrompt(null);
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5" aria-labelledby="install-app-title">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.08] text-[#D6B46A]">
          <NavIcon name="download" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="install-app-title" className="text-sm font-semibold text-[#F4F6FA]">TRADElyx app</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">
            Add TRADElyx to your device for a full-screen app experience.
          </p>
        </div>
      </div>
      {installed ? (
        <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#16A36A]">
          <NavIcon name="check-circle" className="size-4" /> Installed on this device
        </p>
      ) : (
        <>
          <button type="button" onClick={install} className="glass-btn glass-btn-secondary mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
            <NavIcon name="download" className="size-4" />
            {installPrompt ? "Install app" : isIos ? "How to install" : "Install instructions"}
          </button>
          {showInstructions && (
            <p className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm leading-relaxed text-[#AAB6C7]">
              {isIos
                ? "In Safari, tap Share, then choose Add to Home Screen."
                : "Open your browser menu and choose Install app or Add to Home Screen."}
            </p>
          )}
        </>
      )}
    </section>
  );
}
