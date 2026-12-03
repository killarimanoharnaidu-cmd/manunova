/* NOVA ENGLISH AI service worker.
 * Network-first for navigation and always network-first for hashed assets so a
 * redeploy can never leave a stale shell behind (the classic black-screen cause).
 * Only successful GET responses are cached, and HTML is never served from cache
 * unless the network is genuinely unavailable.
 */
const CACHE = 'nova-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/manifest.webmanifest', '/icon.svg']).catch(() => undefined)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept the API or the browser-artifact endpoints.
  if (url.pathname.startsWith('/api/')) return;

  const isDocument = request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html');

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && !isDocument) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (isDocument) {
          const shell = await caches.match('/');
          if (shell) return shell;
        }
        return new Response('Offline — please reconnect and reload.', {
          status: 503,
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        });
      }),
  );
});
