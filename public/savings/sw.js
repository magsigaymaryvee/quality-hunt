// Keeps a copy of the Savings app's own files so it opens without internet.
// It only ever stores these files: never anything the buyer types or ticks.
// Change VERSION whenever any file below changes, so phones pick up the new copy.
const VERSION = 'qh-savings-4';
const FILES = ['index.html', 'app.css', 'app.js', 'villagers.js', 'manifest.webmanifest', 'fonts/bricolage.woff2', 'fonts/dm-sans.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'vendor/exceljs.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('qh-savings-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// network first (so updates arrive), the saved copy when offline
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
  );
});
