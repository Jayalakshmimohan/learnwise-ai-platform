/* ============================================================
   LearnWise AI — Service Worker (PWA)
   - Offline caching (network-first, falls back to cache)
   - Service-worker notifications (survive better than page ones)
   - Optional scheduled "closed tab" alarm via Notification Triggers
     (TimestampTrigger) WHERE THE BROWSER SUPPORTS IT.

   NOTE: A web app cannot guarantee a notification at an exact time
   while fully closed without either (a) a browser that supports the
   experimental Notification Triggers API, or (b) a backend Push
   server. This SW does the best the platform allows.
   ============================================================ */
const CACHE = "learnwise-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.webmanifest",
  "./assets/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network-first for same-origin GET (fresh files when online, cache when offline) */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;                 // skip API POSTs (e.g. Groq)
  if (!req.url.startsWith(self.location.origin)) return; // skip cross-origin (fonts, API)

  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || caches.match("./index.html")))
  );
});

/* Clicking a notification focuses (or opens) the app */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow("./index.html");
    })
  );
});

/* The page can ask the SW to show a notification immediately */
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type === "SHOW_NOTIFICATION") {
    self.registration.showNotification(d.title || "LearnWise AI Reminder", {
      body: d.body,
      icon: d.icon || "./assets/icon.svg",
      badge: d.icon || "./assets/icon.svg",
      tag: "lw-alarm",
    });
  }
});
