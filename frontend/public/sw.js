/**
 * FabricMind — Service Worker
 * Strategy: network-first for pages and API, stale-while-revalidate for static assets
 */

const CACHE_NAME = "fabricmind-v2";
const PRECACHE_URLS = [
  "/",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/favicon.svg",
];

// ── Install: precache essential assets ──
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: clean old caches ──
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ── Fetch: routing strategy ──
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== "GET") return;

  // Skip chrome-extension and other non-http(s) schemes
  if (!url.protocol.startsWith("http")) return;

  // Pages (HTML) and API calls: network-first, so a new deployment shows up on the first load
  if (
    request.mode === "navigate" ||
    url.hostname.includes("onrender.com") ||
    url.pathname.startsWith("/api")
  ) {
    event.respondWith(networkFirst(request));
    return;
  }

  // App shell & static assets: stale-while-revalidate
  event.respondWith(staleWhileRevalidate(request));
});

// ── Network-first: try network, fall back to cache ──
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response("Offline", { status: 503 });
  }
}

// ── Stale-while-revalidate: serve cache, update in background ──
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  return cached || (await networkFetch) || new Response("Offline", { status: 503 });
}
