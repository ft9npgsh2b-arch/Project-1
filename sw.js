// ============================================================
// СЕРВИС-ВОРКЕР — «помощник» браузера, который работает отдельно от страницы.
// Он сохраняет файлы сайта в памяти телефона, поэтому сайт открывается
// даже без интернета. Схема простая:
//   • при установке сразу сохраняем «каркас» сайта;
//   • остальное (части рецептов, картинки) — когда понадобится в первый раз;
//   • при каждом запросе сначала смотрим в память, потом в интернет.
// При изменении сайта увеличь номер VERSION — старая память очистится.
// ============================================================
const VERSION = "kk-v1";
const CORE = [
  "./", "index.html", "favorites.html", "shopping.html", "my-recipes.html", "manifest.webmanifest",
  "css/style.css", "css/lace.svg", "css/lace-dark.svg", "css/lace-logo.svg", "css/lace-logo-dark.svg",
  "css/tray.svg", "css/tray-dark.svg",
  "js/recipes-data.js", "js/common.js", "js/details.js", "js/icons.js", "js/cooking.js", "js/extras.js",
  "js/dish-index.js", "js/illustrations.js", "js/collections.js", "js/generator.js", "js/app.js",
  "js/loader.js", "js/data/manifest.js", "js/data/web-1.js",
  "js/favorites.js", "js/shopping.js", "js/my-recipes.js",
  "img/icons/icon-192.png", "img/icons/icon-64.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // HTML и код: сначала интернет (чтобы обновления приходили сразу), без сети — из памяти
  const fresh = /\.(html|js|css|webmanifest)$|\/$/.test(new URL(req.url).pathname);
  event.respondWith(
    caches.open(VERSION).then(async cache => {
      const cached = await cache.match(req);
      if (fresh || !cached) {
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch (e) {
          if (cached) return cached;
          throw e;
        }
      }
      return cached;   // картинки и данные — из памяти мгновенно
    })
  );
});
