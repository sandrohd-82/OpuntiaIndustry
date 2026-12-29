/* Opuntia Industry — Web Push / Firebase (PC + PWA smartphone) */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request));
});

function payloadFromPush(event) {
  let raw = {};
  try {
    raw = event.data ? event.data.json() : {};
  } catch {
    raw = { body: event.data ? event.data.text() : "" };
  }
  const data = raw.data && typeof raw.data === "object" ? raw.data : raw;
  const notification =
    raw.notification && typeof raw.notification === "object" ? raw.notification : {};
  return {
    title: data.title || notification.title || raw.title || "Opuntia Industry",
    body: data.body || notification.body || raw.body || "",
    href: data.href || raw.href || data.link || "/app/dashboard",
    tipo: data.tipo || raw.tipo || "sistema",
    entityId: data.entityId || raw.entityId || "",
    tag: data.tag || raw.tag || "",
  };
}

self.addEventListener("push", (event) => {
  const data = payloadFromPush(event);
  event.waitUntil(
    (async () => {
      const list = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of list) {
        client.postMessage({
          type: "oi-notifica-push",
          title: data.title,
          body: data.body,
          href: data.href,
          tipo: data.tipo,
          entityId: data.entityId,
        });
      }
      await self.registration.showNotification(data.title, {
        body: data.body,
        data: { href: data.href, tipo: data.tipo },
        tag: data.tag || `oi-${data.tipo}`,
        renotify: true,
        icon: "/haccp-campo/icon-192.png",
        badge: "/haccp-campo/icon-192.png",
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = event.notification.data?.href || "/app/dashboard";
  event.waitUntil(
    (async () => {
      const url = new URL(href, self.location.origin).href;
      const list = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of list) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            await client.navigate(url);
          }
          client.postMessage({ type: "oi-notifica-open", href });
          return;
        }
      }
      await self.clients.openWindow(url);
    })()
  );
});
