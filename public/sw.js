const CACHE_NAME = "tradelyx-offline-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.add("/offline.html")),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith("tradelyx-offline-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key)),
    )).then(() => self.clients.claim()),
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "TRADElyx update", body: event.data?.text() ?? "You have a new update." };
  }
  if (!payload || typeof payload !== "object") payload = {};

  const title = typeof payload.title === "string" ? payload.title.slice(0, 120) : "TRADElyx update";
  const body = typeof payload.body === "string" ? payload.body.slice(0, 240) : "Open TRADElyx to view the update.";
  const tag = typeof payload.tag === "string" ? payload.tag.slice(0, 200) : "tradelyx:update";
  const url = typeof payload.url === "string" ? payload.url : "/notifications";

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag,
    data: { url },
    renotify: false,
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const requested = typeof event.notification.data?.url === "string"
      ? event.notification.data.url
      : "/notifications";
    let target = new URL("/notifications", self.location.origin);
    try {
      const candidate = new URL(requested, self.location.origin);
      if (candidate.origin === self.location.origin) target = candidate;
    } catch {
      // Keep the safe in-app notifications destination.
    }

    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        if ("navigate" in client) await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => (
      await caches.match("/offline.html") || Response.error()
    )),
  );
});
