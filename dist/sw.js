const CACHE = 'cozinha-em-dia-v13-20261123f';
const ASSETS = ['./', './index.html', './style.css?v=20261123f', './app.js?v=20261123f', './db.js?v=20261123f', './calculations.mjs?v=20261123f', './calendar.mjs?v=20261123f', './finance.mjs?v=20261123f', './inventory.mjs?v=20261123f', './packages.mjs?v=20261123f', './sales-units.mjs?v=20261123f', './orders.mjs?v=20261123f', './stock-alerts.mjs?v=20261123f', './costing.mjs?v=20261123f', './planning.mjs?v=20261123f', './pricing.mjs?v=20261123f', './history-impact.mjs?v=20261123f', './sale-duplicates.mjs?v=20261123f', './categories.mjs?v=20261123f', './day-review.mjs?v=20261123f', './backup.mjs?v=20261123f', './backup-file.mjs?v=20261123f', './receipt-ocr.mjs?v=20261123f', './restore.mjs?v=20261123f', './receipt-matching.mjs?v=20261123f', './movements.mjs?v=20261123f', './comparison.mjs?v=20261123f', './payment-date.mjs?v=20261123f', './app-platform.mjs?v=20261123f', './offers.mjs?v=20261123f', './offers-config.mjs?v=20261123f', './pro-access.mjs?v=20261123f', './period-report.mjs?v=20261123f', './spreadsheet.mjs?v=20261123f', './menu-margin.mjs?v=20261123f', './team-local.mjs?v=20261123f', './cloud.mjs?v=20261123f', './manifest.webmanifest', './icon-maskable.png', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cozinha-em-dia-v') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const app = new URL(self.registration.scope);
  const apiPath = new URL('./api/', app).pathname;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith(apiPath)) return;
  if (event.request.method !== 'GET' || url.origin !== app.origin) return;
  const match = request => caches.match(request, {cacheName:CACHE});
  if (event.request.mode === 'navigate') {
    const page = new URL('./index.html', app);
    if (url.pathname !== app.pathname && url.pathname !== page.pathname) return;
    const cachedPage = () => match(page.href);
    event.respondWith(fetch(event.request).then(
      response => response.status >= 500 ? cachedPage().then(cached => cached || response) : response,
      () => cachedPage().then(response => response || Response.error())
    ));
  } else {
    event.respondWith(match(event.request).then(cached => cached || fetch(event.request)));
  }
});
