// Service worker: permite usar GymProgress sin conexión.
// Cambia VERSION en cada despliegue para que los usuarios reciban la actualización.
const VERSION = 'gp-v1.2.1';
const ASSETS = [
  "./",
  "./css/styles.css",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./js/anatomy.js",
  "./js/app.js",
  "./js/calc.js",
  "./js/charts.js",
  "./js/data/exercises.js",
  "./js/data/photos.js",
  "./js/data/plans.js",
  "./js/demo.js",
  "./js/figure.js",
  "./js/game.js",
  "./js/icons.js",
  "./js/photos.js",
  "./js/rest.js",
  "./js/store.js",
  "./js/theme.js",
  "./js/ui.js",
  "./js/views/achievements.js",
  "./js/views/body.js",
  "./js/views/exercises.js",
  "./js/views/goals.js",
  "./js/views/history.js",
  "./js/views/home.js",
  "./js/views/more.js",
  "./js/views/onboarding.js",
  "./js/views/plans.js",
  "./js/views/progress.js",
  "./js/views/routines.js",
  "./js/views/settings.js",
  "./js/views/shared.js",
  "./js/views/tools.js",
  "./js/views/workout.js",
  "./manifest.webmanifest",
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Red primero para archivos propios (siempre la última versión si hay internet),
// caché como respaldo cuando no hay conexión. Fuentes de Google: caché primero.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com');
  if (url.origin !== location.origin && !isFont) return;
  if (isFont) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    })));
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});
