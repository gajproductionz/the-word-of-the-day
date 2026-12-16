// Service worker for The Word of the Day — handles both web push and
// offline caching of public content. Registered on every page load (see
// src/components/PWARegister.tsx) purely for caching; this never
// requests notification permission itself — that stays gated behind an
// intentional "REMIND ME" click (src/components/PushOptIn.tsx).

// Bump this on any change to the caching logic below (or just to force
// every visitor onto a fresh cache) — activate() deletes every
// differently-named cache, so this string IS the cache invalidation
// mechanism.
const CACHE_VERSION = "wotd-cache-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll([OFFLINE_URL]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

/**
 * Never intercept anything outside this site, and — the hard
 * requirement — never cache Studio (admin), any API route (subscriber
 * data, prayer submissions, analytics), or anything that isn't a plain
 * GET. Journals and prayer lists never reach here at all; they're
 * localStorage-only and never fetched from the server (see
 * src/lib/localJourney.ts).
 */
function isCacheable(request) {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/studio")) return false;
  if (url.pathname.startsWith("/api/")) return false;
  return true;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (!isCacheable(request)) return; // let the browser handle it normally

  if (request.mode === "navigate") {
    // Network-first for pages: always prefer the live version when
    // online (so a reader never sees stale devotional content by
    // default), falling back to whatever was last cached for that
    // exact page, and finally to the offline page if it was never
    // visited at all.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // Static assets (CSS/JS/images) — serve from cache instantly if
  // present while refreshing it in the background, so repeat visits
  // feel fast without ever serving something permanently stale.
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }

  const title = data.title || "Good morning family ☀️";
  const options = {
    body: data.body || "Your Word is ready.",
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(self.clients.openWindow(url));
});
