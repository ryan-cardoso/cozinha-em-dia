const CACHE = 'cozinha-em-dia-v13-20261123f';
const ASSETS = ['./', './index.html', './style.css?v=20261123f', './app.js?v=20261123f', './db.js?v=20261123f', './calculations.mjs?v=20261123f', './calendar.mjs?v=20261123f', './finance.mjs?v=20261123f', './inventory.mjs?v=20261123f', './packages.mjs?v=20261123f', './sales-units.mjs?v=20261123f', './orders.mjs?v=20261123f', './stock-alerts.mjs?v=20261123f', './costing.mjs?v=20261123f', './planning.mjs?v=20261123f', './pricing.mjs?v=20261123f', './history-impact.mjs?v=20261123f', './sale-duplicates.mjs?v=20261123f', './categories.mjs?v=20261123f', './day-review.mjs?v=20261123f', './backup.mjs?v=20261123f', './backup-file.mjs?v=20261123f', './receipt-ocr.mjs?v=20261123f', './restore.mjs?v=20261123f', './receipt-matching.mjs?v=20261123f', './movements.mjs?v=20261123f', './comparison.mjs?v=20261123f', './payment-date.mjs?v=20261123f', './app-platform.mjs?v=20261123f', './offers.mjs?v=20261123f', './offers-config.mjs?v=20261123f', './pro-access.mjs?v=20261123f', './period-report.mjs?v=20261123f', './spreadsheet.mjs?v=20261123f', './menu-margin.mjs?v=20261123f', './team-local.mjs?v=20261123f', './cloud.mjs?v=20261123f', './manifest.webmanifest', './icon-maskable.png', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cozinha-em-dia-v') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (new URL(event.request.url).pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(response => response.ok ? response : caches.match('./index.html')).catch(() => caches.match('./index.html')));
  } else {
    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
  }
});
