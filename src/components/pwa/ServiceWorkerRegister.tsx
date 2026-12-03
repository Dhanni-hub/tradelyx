"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
      console.error("TRADElyx app worker registration failed:", error instanceof Error ? error.message : "Unknown error");
    });
  }, []);

  return null;
}
