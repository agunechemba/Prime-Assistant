// Change VERSION whenever you upload a new index.html.
const VERSION = 'prime-v3';
const CDN = 'https://cdn.jsdelivr.net/npm/';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  CDN + 'pdfjs-dist@4.0.379/build/pdf.min.mjs',
  CDN + 'pdfjs-dist@4.0.379/build/pdf.worker.min.mjs',
  CDN + 'mammoth@1.8.0/mammoth.browser.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('prime-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(request, response) {
  if (response.ok) (await caches.open(VERSION)).put(request, response.clone());
  return response;
}
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  if (request.url.startsWith(CDN)) {
    // pinned library versions never change: cache first
    e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((r) => save(request, r))));
  } else if (new URL(request.url).origin === location.origin) {
    // own files: newest when online, saved copy when offline
    e.respondWith(fetch(request).then((r) => save(request, r))
      .catch(async () => (await caches.match(request)) || (await caches.match('./')) || Response.error()));
  }
});
