const CACHE_NAME = "streakpilot-shell-v3";
const APP_SHELL_URLS = ["/", "/manifest.webmanifest", "/icons/icon-192.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Only build assets and icons are served from the cache: their names change with
// their content. Pages and their data always come from the network, otherwise an
// installed app keeps showing the previous release.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match("/")) || Response.error())
    );
    return;
  }

  if (!url.pathname.startsWith("/_next/static/") && !url.pathname.startsWith("/icons/")) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});

const BUILDER_CENTER_URL = "https://builder.aws.com/";
// Android puts the installed app's logo on a notification itself, so an icon would
// only add a second, smaller picture next to the text.
const SHOWS_APP_LOGO = /Android/i.test(self.navigator.userAgent);

self.addEventListener("push", (event) => {
  let payload = {
    title: "StreakPilot Reminder",
    body: "You have an upcoming activity due before reset.",
    url: "/dashboard",
    tag: "streakpilot-reminder",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: SHOWS_APP_LOGO ? undefined : "/icons/icon-192.png",
      badge: "/icons/status-96.png",
      tag: payload.tag,
      data: { url: payload.url || "/dashboard" },
      actions: [{ action: "open-builder-center", title: "Open Builder Center" }],
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "open-builder-center") {
    event.waitUntil(self.clients.openWindow(BUILDER_CENTER_URL));
    return;
  }
  const targetUrl = (event.notification.data && event.notification.data.url) || "/dashboard";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
