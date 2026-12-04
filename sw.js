/* Smart Tracker - OPTIONAL service worker (offline app shell + cached libraries).
 * The app works fully without this file. Put it next to index.html on GitHub Pages.
 * Never caches the Apps Script API. */
const CACHE = 'smart-tracker-shell-v1';
const LIB_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html']).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !LIB_HOSTS.includes(url.hostname)) return;   // API calls etc. go straight to network

  // Shell: serve cached copy instantly and refresh it in the background (updates appear next visit).
  // Libraries / fonts: cache-first.
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    const net = fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    });
    if (hit) { if (sameOrigin) net.catch(() => {}); return hit; }
    return net.catch(() => Response.error());
  })());
});