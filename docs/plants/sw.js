// Always the newest version when online, the saved one when offline. Only the app's own files: plants and photos are in store.js.
const CACHE = 'plants';
const FILES = ['../shared/design.css', '../shared/theme.js', '../shared/fonts/inter-400-700-latin.woff2',
  '../shared/fonts/space-grotesk-400-700-latin.woff2', '../shared/fonts/dm-mono-400-latin.woff2', './', 'index.html', 'style.css', 'app.js', 'care.js', 'core.js', 'sources.js', 'store.js', 'text.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' }); // else old and new files can mix just after an update
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
