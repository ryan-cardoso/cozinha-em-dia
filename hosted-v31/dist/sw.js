const CACHE = 'cozinha-em-dia-v22-20261205-correcoes';
const ASSETS = ['./daily-tools.mjs?v=20261205-correcoes','./', './index.html', './style.css?v=20261205-correcoes', './app.js?v=20261205-correcoes', './db.js?v=20261205-correcoes', './calculations.mjs?v=20261205-correcoes', './calendar.mjs?v=20261205-correcoes', './finance.mjs?v=20261204-validacao', './inventory.mjs?v=20261205-correcoes', './packages.mjs?v=20261205-correcoes', './sales-units.mjs?v=20261205-correcoes', './orders.mjs?v=20261205-correcoes', './stock-alerts.mjs?v=20261205-correcoes', './costing.mjs?v=20261204-validacao', './planning.mjs?v=20261205-correcoes', './pricing.mjs?v=20261204-validacao', './history-impact.mjs?v=20261204-validacao', './sale-duplicates.mjs?v=20261204-validacao', './categories.mjs?v=20261204-validacao', './day-review.mjs?v=20261205-correcoes', './backup.mjs?v=20261204-validacao', './backup-file.mjs?v=20261204-validacao', './receipt-ocr.mjs?v=20261204-validacao', './restore.mjs?v=20261205-correcoes', './receipt-matching.mjs?v=20261205-correcoes', './movements.mjs?v=20261204-validacao', './comparison.mjs?v=20261205-correcoes', './payment-date.mjs?v=20261205-correcoes', './app-platform.mjs?v=20261204-validacao', './offers.mjs?v=20261204-validacao', './offers-config.mjs?v=20261204-validacao', './pro-access.mjs?v=20261204-validacao', './period-report.mjs?v=20261205-correcoes', './visual-summary.mjs?v=20261205-correcoes', './spreadsheet.mjs?v=20261204-validacao', './menu-margin.mjs?v=20261205-correcoes', './team-local.mjs?v=20261205-correcoes', './cloud.mjs?v=20261204-validacao', './manifest.webmanifest', './icon-maskable.png', './icon.svg', './icon-192.png', './icon-512.png', './supplier-cost.mjs?v=20261204-validacao', './supplier-view.mjs?v=20261205-correcoes', './supplier-sheet.mjs?v=20261204-validacao', './supplier-zip.mjs?v=20261204-validacao', './supplier-engine.mjs?v=20261204-validacao', './supplier-mapping.mjs?v=20261204-validacao'];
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
    if (url.searchParams.get('recuperar-dados') === '1') {
      event.respondWith(cachedPage().then(response => response || fetch(event.request)));
      return;
    }
    event.respondWith(fetch(event.request).then(
      response => response.status >= 500 ? cachedPage().then(cached => cached || response) : response,
      () => cachedPage().then(response => response || Response.error())
    ));
  } else {
    event.respondWith(match(event.request).then(cached => cached || fetch(event.request)));
  }
});
