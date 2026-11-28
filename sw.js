/* AI Campus OS — sw.js
   PWA service worker. Caches the app shell (HTML, CSS, JS, icons)
   so the app opens fast and works offline for on-device data.
   API calls are NEVER cached — login and OTP always go to the server. */

var CACHE_NAME = 'ai-campus-os-v3';
var CORE_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/base.css',
  './css/animations.css',
  './css/pages.css',
  './css/illustrations.css',
  './js/config.js',
  './js/store.js',
  './js/api.js',
  './js/ui.js',
  './js/layout.js',
  './js/auth.js',
  './js/dashboard.js',
  './js/notices.js',
  './js/notes.js',
  './js/plan.js',
  './js/pyq.js',
  './js/tutor.js',
  './js/quiz.js',
  './js/assignments.js',
  './js/attendance.js',
  './js/settings.js',
  './pages/auth.html',
  './pages/dashboard.html',
  './pages/notices.html',
  './pages/notes.html',
  './pages/plan.html',
  './pages/pyq.html',
  './pages/tutor.html',
  './pages/quiz.html',
  './pages/assignments.html',
  './pages/attendance.html',
  './pages/settings.html',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/illustrations/hero-campus.svg',
  './assets/illustrations/empty-notices.svg',
  './assets/illustrations/empty-notes.svg',
  './assets/illustrations/empty-plan.svg',
  './assets/illustrations/empty-pyq.svg',
  './assets/illustrations/empty-tutor.svg',
  './assets/illustrations/empty-quiz.svg',
  './assets/illustrations/empty-assignments.svg',
  './assets/illustrations/empty-attendance.svg',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_FILES);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  // Never cache API calls or cross-origin requests.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Never cache API calls, even if the backend ever shares this origin.
  if (url.pathname.indexOf('/api/') === 0) return;
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      var network = fetch(event.request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
        }
        return response;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
