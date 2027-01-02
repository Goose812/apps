// Written by german/check/offline.mjs. Change that.
// The whole app is saved on the phone and starts from there. All files of a version are saved together or not at all, and the next start after that is the new one.
// The sound has a store of its own, so a new version doesn't fetch it again
const CACHE = 'gnext-c4e14600ef', SOUND = 'gnextsound-1'
const FILES = ["../core.js","../fonts/grenze-gotisch-600-latin.woff2","../fonts/vollkorn-400-700-latin.woff2","../fonts/vollkorn-italic-400-600-latin.woff2","../fsrs.js","../icons/icon-192.png","../icons/icon.svg","../paper.webp","../wood.webp","./","app.js","bells.js","bellsart.js","course.js","game.js","heard.js","index.html","ink.css","judge.js","lesson1.js","lines.js","look.css","manifest.webmanifest","meaning.js","off.svg","pictures.js","review.js","state.js","task.js","today.js","ui.js"]
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => /^gnext(sound)?-/.test(k) && k !== CACHE && k !== SOUND).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
/** Safari asks for sound in pieces and wants a 206 back */
async function piece(res, range) {
  const all = await res.arrayBuffer(), [, a, b] = /bytes=(\d*)-(\d*)/.exec(range) ?? [], size = all.byteLength, from = a ? +a : Math.max(0, size - +b), to = a && b ? Math.min(+b, size - 1) : size - 1
  if (from >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } })
}
async function sound(req) {
  const c = await caches.open(SOUND), url = req.url.split('?')[0]; let res = await c.match(url)
  if (!res) { res = await fetch(url); if (res.status !== 200) return res; await c.put(url, res.clone()).catch(() => {}) }
  const range = req.headers.get('range'); return range ? piece(res, range) : res
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  if (/\/next\/sound\/[\w-]+\.mp3/.test(e.request.url)) { e.respondWith(sound(e.request)); return }
  // The saved copies can be stuck. Then the network has to do
  const saved = Promise.race([caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })), wait(3000)]).catch(() => null)
  e.respondWith(saved.then((res) => res || fetch(e.request)))
})
