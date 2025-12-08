// Service Worker для PWA без кэширования версий
const CACHE_NAME = "mppulse-admin-v1";

// Устанавливаем service worker
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Активируем service worker
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Обрабатываем запросы - НЕ кэшируем, всегда берем из сети
self.addEventListener("fetch", (event) => {
  // Пропускаем API запросы к mppulse.ru, чтобы избежать дублирования
  if (event.request.url.includes("app.mppulse.ru/api/")) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Возвращаем свежий ответ из сети
        return response;
      })
      .catch((error) => {
        // В случае ошибки сети можно показать офлайн страницу
        return new Response("Offline", {
          status: 503,
          statusText: "Service Unavailable",
        });
      })
  );
});
