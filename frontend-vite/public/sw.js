// Service Worker for Inorah Enterprise AI Command Center PWA (iOS & Android)
const CACHE_NAME = "inorah-shell-v2";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(["/", "/manifest.json"]))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.pathname.startsWith("/health") ||
    url.pathname.startsWith("/packs") ||
    url.pathname.startsWith("/agent") ||
    url.pathname.startsWith("/voice") ||
    url.pathname.startsWith("/traces") ||
    url.pathname.startsWith("/audit") ||
    url.pathname.startsWith("/evals") ||
    url.pathname.startsWith("/routing") ||
    url.pathname.startsWith("/usage")
  ) {
    return;
  }
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
