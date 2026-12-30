
const CACHE_NAME = "jlp-offline-v1";

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(["./", "./index.html"]);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter(k => k !== CACHE_NAME)
          .map(k => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (
          response &&
          (response.ok || response.type === "opaque")
        ) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const saved = await cache.match(request);

        if (saved) return saved;

        if (request.mode === "navigate") {
          return (
            await cache.match("./index.html")
          ) || Response.error();
        }

        return Response.error();
      }
    })()
  );
});
