// Avisos en el móvil. Solo eso: no guarda páginas ni funciona sin conexión.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Safari retira el permiso si llega un aviso y no se enseña.
const mustShow = /iPhone|iPad|Macintosh(?!.*Chrome)/.test(self.navigator.userAgent);

self.addEventListener("push", (event) => {
  const message = event.data?.json() ?? {};
  event.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const visible = pages.some((p) => p.visibilityState === "visible");
      // Con la app delante, el reloj de la página ya pita.
      if (message.tag === "rest" && visible && !mustShow) return;
      await self.registration.showNotification(message.title ?? "Gym", {
        body: message.body,
        tag: message.tag,
        renotify: message.tag === "rest",
        icon: "/icon-192.png",
        badge: "/badge.png",
        vibrate: [200, 80, 200, 80, 200],
        data: { url: message.url ?? "/" },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin);
  event.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = pages.find((p) => new URL(p.url).pathname === url.pathname);
      return open ? open.focus() : self.clients.openWindow(url.href);
    })(),
  );
});
