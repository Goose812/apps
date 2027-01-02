// Written by german/check/offline.mjs. Change that.
// The whole app is saved on the phone and starts from there. All files of a version are saved together or not at all, and the next start after that is the new one.
// The sound has a store of its own, so a new version doesn't fetch it again
const CACHE = 'gnext-839fd94d65', SOUND = 'gnextsound-1'
// Each file with its own mark. Right after an update a server can still hand out an old one, and a mix would never start
const FILES = {"../core.js":"eb4019a86bae","../fonts/grenze-gotisch-600-latin.woff2":"e817800b464d","../fonts/vollkorn-400-700-latin.woff2":"3d9ff812bd54","../fonts/vollkorn-italic-400-600-latin.woff2":"2b21f0fe01d9","../fsrs.js":"8f692e4c0394","../icons/icon-192.png":"feef686af7fe","../icons/icon.svg":"57df2ca55586","../paper.webp":"3103e9c8239d","../wood.webp":"85d902258066","./":"6c092e7c2d5e","app.js":"e4d9ed9b4710","bells.js":"1717e08d028c","bellsart.js":"9dc28713036a","course.js":"0280a135e3a5","game.js":"cfb8bb345e6f","heard.js":"072c70336c25","index.html":"6c092e7c2d5e","ink.css":"0c9d4f80355f","judge.js":"e869854a306d","lesson1.js":"3dbfc14ec733","lines.js":"ba98e3f4f9c8","look.css":"88b0763fc540","manifest.webmanifest":"f92d15daaf82","meaning.js":"ea817319dede","off.svg":"15acd5dd1e55","pictures.js":"f71f28d75ce6","review.js":"1b2e37da68ac","state.js":"48836f331e53","task.js":"7c4ddef81c55","today.js":"124ac3b547cc","ui.js":"62d8f4923b10"}
async function sum(res) { const b = new Uint8Array(await res.arrayBuffer()), t = b.filter((x, i) => x !== 13 || b[i + 1] !== 10); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', t))].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('') }
async function install() {
  const had = await caches.has(CACHE)
  const all = await Promise.all(Object.entries(FILES).map(async ([f, mark]) => { const res = await fetch(f, { cache: 'reload' }); if (!res.ok || await sum(res.clone()) !== mark) throw new Error(`${f} isn't from this version`); return [f, res] }))
  // Only now, when all of them fit. If the phone is too full for it, nothing half stays behind
  try { const c = await caches.open(CACHE); await Promise.all(all.map(([f, res]) => c.put(f, res))) } catch (x) { if (!had) await caches.delete(CACHE); throw x }
  await self.skipWaiting()
}
// If it fails, the version before this one stays, and the next start tries again
self.addEventListener('install', (e) => e.waitUntil(install()))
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
