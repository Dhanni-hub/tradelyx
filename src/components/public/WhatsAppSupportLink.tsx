"use client";

import { useEffect, useState } from "react";

export function WhatsAppSupportLink() {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site/support", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return null;
        return await response.json() as { whatsappUrl?: string | null };
      })
      .then((data) => setUrl(data?.whatsappUrl ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[#8FC7B8] transition-colors hover:text-white">
      <span aria-hidden="true" className="size-2 rounded-full bg-[#45C486]" />
      WhatsApp Support
    </a>
  );
}
