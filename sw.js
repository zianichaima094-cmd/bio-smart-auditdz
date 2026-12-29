const CACHE_NAME = "bio-smart-auditdz-v1";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json"
];

// تثبيت الـ Service Worker وتخزين ملفات التطبيق الأساسية
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// تفعيل النسخة الجديدة وحذف الكاش القديم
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

// جلب الملفات: إذا لم يوجد إنترنت يعرض النسخة المخزنة
self.addEventListener("fetch", (event) => {
  // نتجاهل طلبات المزامنة مع Google Sheets و Gemini API
  const url = event.request.url;
  if (
    url.includes("script.google.com") ||
    url.includes("docs.google.com") ||
    url.includes("generativelanguage.googleapis.com")
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request)
        .then((networkResponse) => {
          // تخزين الموارد الخارجية (مثل Tailwind و Lucide و Cairo) تلقائياً عند أول فتح بالويفي
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // عند انقطاع الإنترنت بالكامل، ارجعي دائماً إلى index.html
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});
