"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

type ToastType = "success" | "error" | "warning" | "info";

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  toast: (opts: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((opts: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    const duration = opts.duration ?? 4000;
    setToasts((prev) => [...prev, { ...opts, id }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

const toastColors: Record<ToastType, string> = {
  success: "border-emerald-400/50 bg-[#0D1A15] text-emerald-300",
  error: "border-rose-400/55 bg-[#1B1011] text-rose-300",
  warning: "border-amber-300/55 bg-[#1B1710] text-amber-200",
  info: "border-[#78A69B]/50 bg-[#111816] text-[#9BC5B7]",
};

function ToastContainer({
  toasts,
  dismiss,
}: {
  toasts: Toast[];
  dismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed inset-x-3 bottom-24 z-50 flex w-auto flex-col gap-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-enter rounded-xl border p-4 ${toastColors[t.type]} flex items-start gap-3 shadow-2xl`}
          role="alert"
        >
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-current text-sm font-bold" aria-hidden="true">
            {t.type === "success" ? "✓" : t.type === "error" ? "!" : t.type === "warning" ? "!" : "i"}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-[#F5F3EE]">{t.title}</p>
            {t.message && (
              <p className="text-xs text-[#AAB6C7] mt-0.5">{t.message}</p>
            )}
          </div>
          <button
            onClick={() => dismiss(t.id)}
            className="text-[#AAB6C7] hover:text-[#F4F6FA] transition-colors shrink-0 text-lg leading-none"
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
