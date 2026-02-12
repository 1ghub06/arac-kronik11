const CACHE_NAME = "kronik-cache-v1";
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./script.js",
  "./style.css",
  "./manifest.json",
  "./data/common_issues.json",
  "./data/brands.json",
  "./data/models.json",
  "./data/engines.json",
  "./data/rules.json"
];

self.addEventListener("install", event => {
  console.log("[SW] Install event");
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log("[SW] Cache açıldı, dosyalar cache’lendi");
        return cache.addAll(FILES_TO_CACHE);
      })
      .catch(err => console.error("[SW] Cache hatası:", err))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  console.log("[SW] Activate event");
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(key => {
        if (key !== CACHE_NAME) return caches.delete(key);
      }))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
      .catch(err => {
        console.error("[SW] Fetch hatası:", err);
        return new Response("Offline - içerik bulunamadı");
      })
  );
});


