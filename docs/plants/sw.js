// The whole app is saved on the phone and starts from there, so a slow or missing connection never stops it. All files of a version
// are saved together or not at all: old and new never mix. Raise VERSION with version.json; the next start after that is the new one.
// Plants and photos are in store.js, not here.
const VERSION = '0.4', CACHE = `plants-${VERSION}`;
const FILES = ['../shared/design.css', '../shared/theme.js', '../shared/fonts/inter-400-700-latin.woff2',
  '../shared/fonts/space-grotesk-400-700-latin.woff2', '../shared/fonts/dm-mono-400-latin.woff2', './', 'index.html', 'style.css', 'app.js', 'care.js', 'core.js', 'sources.js', 'store.js', 'text.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => /^plants(-|$)/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // The saved copies can be stuck too. Then the network has to do.
  const saved = Promise.race([caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })), wait(3000)]).catch(() => null);
  e.respondWith(saved.then((res) => res || fetch(e.request)));
});
