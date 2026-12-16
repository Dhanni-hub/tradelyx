"use client";

import { useEffect, useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/FormInputs";
import { NavIcon } from "@/components/ui/NavIcon";
import Link from "next/link";

interface Preferences {
  allEnabled: boolean;
  signals: boolean;
  signalUpdates: boolean;
  marketNews: boolean;
  announcements: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  timeZone: string;
}

const DEFAULT_PREFERENCES: Preferences = {
  allEnabled: true,
  signals: true,
  signalUpdates: true,
  marketNews: true,
  announcements: true,
  quietHoursStart: null,
  quietHoursEnd: null,
  timeZone: "Africa/Lagos",
};

function decodeVapidKey(encoded: string) {
  const padded = encoded + "=".repeat((4 - (encoded.length % 4)) % 4);
  const binary = window.atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function WebPushSettings({ compact = false }: { compact?: boolean }) {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [supportedByServer, setSupportedByServer] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [deviceCount, setDeviceCount] = useState(0);
  const [busy, setBusy] = useState<"enable" | "disable" | "save" | "test" | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [requiresHomeScreen, setRequiresHomeScreen] = useState(false);

  useEffect(() => {
    const browserSupported =
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window;
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    void Promise.resolve().then(() => {
      setPermission(browserSupported ? Notification.permission : "unsupported");
      setRequiresHomeScreen(isIos && !isStandalone);
    });

    void (async () => {
      try {
        let response: Response | undefined;
        for (let attempt = 0; attempt < 2; attempt++) {
          response = await fetch("/api/push/preferences", { cache: "no-store" });
          if (response.status < 500 || attempt === 1) break;
          await new Promise((resolve) => window.setTimeout(resolve, 1200));
        }
        if (!response) throw new Error("Could not load notification settings.");
        const data = await response.json().catch(() => ({})) as {
          preferences?: Preferences;
          deviceCount?: number;
          supportedByServer?: boolean;
          publicKey?: string | null;
          error?: string;
        };
        if (!response.ok) throw new Error(data.error ?? "Could not load notification settings.");
        setPreferences({ ...DEFAULT_PREFERENCES, ...data.preferences });
        setDeviceCount(data.deviceCount ?? 0);
        setSupportedByServer(data.supportedByServer === true);
        setPublicKey(data.publicKey ?? null);
      } catch {
        setMessage({ type: "error", text: "Notification settings are temporarily unavailable. Please try again shortly." });
      }
    })();

    if (browserSupported) {
      void navigator.serviceWorker.ready
        .then((registration) => registration.pushManager.getSubscription())
        .then((current) => setSubscription(current))
        .catch(() => undefined);
    }
  }, []);

  async function enableOnThisDevice() {
    setBusy("enable");
    setMessage(null);
    try {
      if (permission === "unsupported" || !publicKey || !supportedByServer) {
        throw new Error("Web Push is unavailable. Check browser support and server configuration.");
      }
      if (requiresHomeScreen) {
        throw new Error("On iPhone or iPad, add TRADElyx to your Home Screen, open the installed app, then enable notifications.");
      }

      const granted = await Notification.requestPermission();
      setPermission(granted);
      if (granted !== "granted") {
        throw new Error(granted === "denied"
          ? "Notifications are blocked for this site. Change the permission in your browser settings to enable them."
          : "Notification permission was not granted.");
      }

      const registration = await navigator.serviceWorker.ready;
      const current = await registration.pushManager.getSubscription();
      const nextSubscription = current ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidKey(publicKey),
      });
      const response = await fetch("/api/push/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSubscription.toJSON()),
      });
      const data = await response.json().catch(() => ({})) as { error?: string; deviceCount?: number };
      if (!response.ok) throw new Error(data.error ?? "Could not register this device.");
      setSubscription(nextSubscription);
      setDeviceCount(data.deviceCount ?? deviceCount + 1);
      setMessage({ type: "success", text: "This device is ready to receive TRADElyx notifications." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not enable notifications." });
    } finally {
      setBusy(null);
    }
  }

  async function disableOnThisDevice() {
    if (!subscription) return;
    setBusy("disable");
    setMessage(null);
    try {
      const response = await fetch("/api/push/subscriptions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string; removed?: number };
      if (!response.ok) throw new Error(data.error ?? "Could not remove this device.");
      await subscription.unsubscribe();
      setSubscription(null);
      setDeviceCount((count) => Math.max(0, count - (data.removed ?? 1)));
      setMessage({ type: "success", text: "Notifications are disabled on this device." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not disable this device." });
    } finally {
      setBusy(null);
    }
  }

  async function savePreferences() {
    setBusy("save");
    setMessage(null);
    try {
      const response = await fetch("/api/push/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save preferences.");
      setMessage({ type: "success", text: "Notification preferences saved." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not save preferences." });
    } finally {
      setBusy(null);
    }
  }

  async function sendTest() {
    setBusy("test");
    setMessage(null);
    try {
      const response = await fetch("/api/push/test", { method: "POST" });
      const data = await response.json().catch(() => ({})) as { error?: string; sent?: number };
      if (!response.ok) throw new Error(data.error ?? "Could not send a test notification.");
      setMessage({ type: "success", text: `Test notification sent to ${data.sent ?? 0} device${data.sent === 1 ? "" : "s"}.` });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not send a test notification." });
    } finally {
      setBusy(null);
    }
  }

  const permissionLabel = permission === "unsupported"
    ? "Not supported by this browser"
    : permission === "granted"
      ? "Browser permission granted"
      : permission === "denied"
        ? "Blocked in browser settings"
        : "Permission not requested";

  if (compact) {
    return (
      <GlassCard level={1} className="space-y-3 border border-white/10 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.08] text-[#E6C77F]">
            <NavIcon name="notifications" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-[#F4F6FA]">Stay updated away from TRADElyx</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#AAB6C7]">Enable browser alerts for new setups, signal updates, and announcements.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {subscription ? (
            <span className="text-xs font-medium text-[#8DE0B2]">This device is connected</span>
          ) : (
            <GlassButton type="button" variant="secondary" size="sm" icon="spark" loading={busy === "enable"} disabled={permission === "unsupported" || !supportedByServer || requiresHomeScreen || permission === "denied"} onClick={enableOnThisDevice}>
              Enable notifications
            </GlassButton>
          )}
          <Link href="/settings#web-push" className="inline-flex min-h-10 items-center text-xs font-semibold text-[#D6B46A] hover:text-[#F4F6FA]">Notification settings →</Link>
        </div>
        {message && <p role={message.type === "error" ? "alert" : "status"} className={`text-xs ${message.type === "error" ? "text-[#F39A9A]" : "text-[#8DE0B2]"}`}>{message.text}</p>}
      </GlassCard>
    );
  }

  return (
    <GlassCard level={2} className="space-y-5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.08] text-[#E6C77F]">
          <NavIcon name="notifications" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="web-push" className="text-lg font-semibold text-[#F4F6FA]">Browser notifications</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">
            Get signal publications and updates, verified market news, and important platform announcements when you are away from TRADElyx.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-3">
        <div>
          <p className="text-sm font-semibold text-[#F4F6FA]">{permissionLabel}</p>
          <p className="mt-0.5 text-xs text-[#AAB6C7]">{deviceCount} connected device{deviceCount === 1 ? "" : "s"} on this account</p>
        </div>
        {subscription ? (
          <GlassButton type="button" variant="secondary" icon="trash" loading={busy === "disable"} onClick={disableOnThisDevice}>
            Remove this device
          </GlassButton>
        ) : (
          <GlassButton type="button" variant="primary" icon="spark" loading={busy === "enable"} disabled={permission === "unsupported" || !supportedByServer || requiresHomeScreen || permission === "denied"} onClick={enableOnThisDevice}>
            Enable on this device
          </GlassButton>
        )}
      </div>

      {!supportedByServer && (
        <p className="rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.06] p-3 text-sm leading-relaxed text-[#D8C28E]">
          Web Push is not configured on the server yet. In-site and Telegram notifications continue to work independently.
        </p>
      )}
      {permission === "denied" && (
        <p className="text-sm leading-relaxed text-[#AAB6C7]">Allow notifications for tradelyx.com.ng in your browser or device settings, then return here to connect this device.</p>
      )}
      {requiresHomeScreen && (
        <p className="rounded-xl border border-white/10 bg-white/[0.025] p-3 text-sm leading-relaxed text-[#AAB6C7]">
          On iPhone or iPad, use Share → Add to Home Screen, open the installed TRADElyx app, then enable notifications here. Web Push on iOS/iPadOS requires a Home Screen web app on version 16.4 or later.
        </p>
      )}

      <div className="space-y-3 border-t border-white/10 pt-4">
        <label className="flex items-center justify-between gap-3 text-sm font-semibold text-[#F4F6FA]">
          <span>All browser notifications</span>
          <input type="checkbox" className="size-4 accent-[#D6B46A]" checked={preferences.allEnabled} onChange={(event) => setPreferences((current) => ({ ...current, allEnabled: event.target.checked }))} />
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ["signals", "New signals"],
            ["signalUpdates", "Signal changes and results"],
            ["marketNews", "Verified market news"],
            ["announcements", "Platform announcements"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-sm text-[#D0D5DC]">
              <span>{label}</span>
              <input type="checkbox" className="size-4 accent-[#D6B46A]" checked={preferences[key]} onChange={(event) => setPreferences((current) => ({ ...current, [key]: event.target.checked }))} />
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div>
          <h3 className="text-sm font-semibold text-[#F4F6FA]">Quiet hours (optional)</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#AAB6C7]">Pushes are not sent during these hours; in-site notifications remain available. Set both times to enable quiet hours.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <GlassInput label="Start" type="time" value={preferences.quietHoursStart ?? ""} onChange={(event) => setPreferences((current) => ({ ...current, quietHoursStart: event.target.value || null }))} />
          <GlassInput label="End" type="time" value={preferences.quietHoursEnd ?? ""} onChange={(event) => setPreferences((current) => ({ ...current, quietHoursEnd: event.target.value || null }))} />
          <GlassInput label="Time zone" value={preferences.timeZone} onChange={(event) => setPreferences((current) => ({ ...current, timeZone: event.target.value }))} placeholder="Africa/Lagos" hint="Use an IANA name, e.g. Europe/London." />
        </div>
      </div>

      {message && (
        <p role={message.type === "error" ? "alert" : "status"} className={`rounded-xl border p-3 text-sm ${message.type === "error" ? "border-[#DC6868]/30 bg-[#DC6868]/[0.08] text-[#F39A9A]" : "border-[#56C38B]/25 bg-[#56C38B]/[0.07] text-[#8DE0B2]"}`}>
          {message.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <GlassButton type="button" variant="secondary" icon="save" loading={busy === "save"} onClick={savePreferences}>
          Save preferences
        </GlassButton>
        <GlassButton type="button" variant="secondary" icon="send" loading={busy === "test"} disabled={!subscription} onClick={sendTest}>
          Send test notification
        </GlassButton>
      </div>
    </GlassCard>
  );
}
