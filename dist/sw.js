// Healthric Service Worker for offline capability & fast asset caching
const CACHE_NAME = "healthric-cache-v1";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.svg",
];

// Install event — precache basic assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("Service worker precache partial fail:", err);
      });
    })
  );
  self.skipWaiting();
});

// Activate event — clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event — network first for APIs, cache first for static fonts & images
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Never intercept or cache Supabase auth/data API calls or Claude vision calls
  if (
    url.hostname.includes("supabase.co") ||
    url.pathname.includes("/functions/v1/") ||
    event.request.method !== "GET"
  ) {
    return;
  }

  // Google fonts and static assets: stale-while-revalidate
  if (url.hostname.includes("fonts.gstatic.com") || url.hostname.includes("fonts.googleapis.com")) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Standard navigation & JS/CSS chunks: network first with offline fallback
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === "navigate") {
            return caches.match("/index.html").then((indexResponse) => {
              return indexResponse || new Response("Offline", { status: 503, statusText: "Offline" });
            });
          }
          return new Response("Offline", { status: 503, statusText: "Offline" });
        });
      })
  );
});
