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

const toastIcons: Record<ToastType, string> = {
  success: "✓",
  error: "✕",
  warning: "⚠",
  info: "ℹ",
};

const toastColors: Record<ToastType, string> = {
  success: "border-l-[#16A36A] text-[#16A36A]",
  error: "border-l-[#DC6868] text-[#DC6868]",
  warning: "border-l-[#E3A93B] text-[#E3A93B]",
  info: "border-l-[#4A9EFF] text-[#4A9EFF]",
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
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`glass-l2 rounded-xl p-4 border-l-4 ${toastColors[t.type]} flex items-start gap-3 shadow-2xl`}
          role="alert"
        >
          <span className="text-base font-bold shrink-0 mt-0.5">
            {toastIcons[t.type]}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#F4F6FA]">{t.title}</p>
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
