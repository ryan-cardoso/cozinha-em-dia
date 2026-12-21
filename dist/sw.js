const CACHE = 'cozinha-em-dia-v13-20261221a';
// O modelo de leitura de fotos é preparado sob demanda em cache próprio (receipt-ocr.mjs).
// Offline, este Service Worker também deve servir os arquivos dessa pasta.
const OCR_CACHES = ['cozinha-em-dia-ocr-v2', 'cozinha-em-dia-ocr-v3'];
const ASSETS = ['./', './index.html', './style.css?v=20261221a', './app.js?v=20261221a', './demo-seed.mjs?v=20261221a', './db.js?v=20261221a', './calculations.mjs?v=20261221a', './calendar.mjs?v=20261221a', './finance.mjs?v=20261221a', './inventory.mjs?v=20261221a', './packages.mjs?v=20261221a', './sales-units.mjs?v=20261221a', './orders.mjs?v=20261221a', './stock-alerts.mjs?v=20261221a', './costing.mjs?v=20261221a', './planning.mjs?v=20261221a', './pricing.mjs?v=20261221a', './history-impact.mjs?v=20261221a', './sale-duplicates.mjs?v=20261221a', './categories.mjs?v=20261221a', './day-review.mjs?v=20261221a', './backup.mjs?v=20261221a', './backup-file.mjs?v=20261221a', './receipt-ocr.mjs?v=20261221a', './restore.mjs?v=20261221a', './receipt-matching.mjs?v=20261221a', './movements.mjs?v=20261221a', './comparison.mjs?v=20261221a', './payment-date.mjs?v=20261221a', './app-platform.mjs?v=20261221a', './offers.mjs?v=20261221a', './offers-config.mjs?v=20261221a', './pro-access.mjs?v=20261221a', './period-report.mjs?v=20261221a', './spreadsheet.mjs?v=20261221a', './menu-margin.mjs?v=20261221a', './team-local.mjs?v=20261221a', './cloud.mjs?v=20261221a', './manifest.webmanifest', './icon-maskable.png', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cozinha-em-dia-v') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const app = new URL(self.registration.scope);
  const apiPath = new URL('./api/', app).pathname;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith(apiPath)) return;
  if (event.request.method !== 'GET' || url.origin !== app.origin) return;
  const match = request => caches.match(request, {cacheName:CACHE});
  const ocrDir = new URL('./ocr/', app).pathname;
  const matchOcr = async request => {
   for (const name of OCR_CACHES) {
    const found = await caches.match(request, {cacheName:name});
    if (found) return found;
   }
   return undefined;
  };
  if (event.request.mode === 'navigate') {
    const page = new URL('./index.html', app);
    if (url.pathname !== app.pathname && url.pathname !== page.pathname) return;
    const cachedPage = () => match(page.href);
    event.respondWith(fetch(event.request).then(
      response => response.status >= 500 ? cachedPage().then(cached => cached || response) : response,
      () => cachedPage().then(response => response || Response.error())
    ));
  } else {
    const ocrFallback = url.pathname.startsWith(ocrDir) ? matchOcr(event.request) : Promise.resolve(undefined);
    event.respondWith(match(event.request).then(cached => cached || ocrFallback.then(ocr => ocr || fetch(event.request))));
  }
});
