// Writes docs/german/next/sw.js, which saves the whole app on the phone: node german/check/offline.mjs, after any change in docs/german/next/. Run by build.mjs too
// check: only says if it's out of date. The version is made from the files themselves, so nobody has to remember to raise a number
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const at = new URL('../../docs/german/next/', import.meta.url), read = (f) => readFileSync(new URL(f, at))
const own = readdirSync(at).filter((f) => /\.(js|css|svg|webmanifest)$/.test(f) && !['sw.js', 'style.css', 'parts.js'].includes(f) || f === 'index.html'), all = (re, t) => [...t.matchAll(re)].map((m) => m[1])
const used = own.filter((f) => /\.(js|css|html)$/.test(f)).flatMap((f) => { const t = read(f).toString(); return [...all(/from '(\.[^']+)'/g, t), ...all(/url\(['"]?([\w./-]+)['"]?\)/g, t), ...all(/(?:src|href)[=:] ?['"]([\w./-]+\.(?:png|svg|css|js|webp|webmanifest))['"]/g, t)] })
const fsrs = all(/from '\.\/([^']+)'/g, read('../core.js').toString()).map((f) => `../${f}`)
const files = [...new Set(['./', ...own, ...used.map((f) => f.replace(/^\.\//, '')), ...fsrs])].sort()
const hash = createHash('sha256'); for (const f of files) if (f !== './') hash.update(f).update(read(f).toString('latin1').replaceAll('\r\n', '\n'), 'latin1')
const text = `// Written by german/check/offline.mjs. Change that.
// The whole app is saved on the phone and starts from there. All files of a version are saved together or not at all, and the next start after that is the new one.
// The sound has a store of its own, so a new version doesn't fetch it again
const CACHE = 'gnext-${hash.digest('hex').slice(0, 10)}', SOUND = 'gnextsound-1'
const FILES = ${JSON.stringify(files)}
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => /^gnext(sound)?-/.test(k) && k !== CACHE && k !== SOUND).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
/** Safari asks for sound in pieces and wants a 206 back */
async function piece(res, range) {
  const all = await res.arrayBuffer(), [, a, b] = /bytes=(\\d*)-(\\d*)/.exec(range) ?? [], size = all.byteLength, from = a ? +a : Math.max(0, size - +b), to = a && b ? Math.min(+b, size - 1) : size - 1
  if (from >= size) return new Response(null, { status: 416, headers: { 'Content-Range': \`bytes */\${size}\` } })
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': \`bytes \${from}-\${to}/\${size}\`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } })
}
async function sound(req) {
  const c = await caches.open(SOUND), url = req.url.split('?')[0]; let res = await c.match(url)
  if (!res) { res = await fetch(url); if (res.status !== 200) return res; await c.put(url, res.clone()).catch(() => {}) }
  const range = req.headers.get('range'); return range ? piece(res, range) : res
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  if (/\\/next\\/sound\\/[\\w-]+\\.mp3/.test(e.request.url)) { e.respondWith(sound(e.request)); return }
  // The saved copies can be stuck. Then the network has to do
  const saved = Promise.race([caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })), wait(3000)]).catch(() => null)
  e.respondWith(saved.then((res) => res || fetch(e.request)))
})
`
let was = ''; try { was = read('sw.js').toString().replaceAll('\r\n', '\n') } catch { /* the first time */ }
if (process.argv[2] === 'check') { console.log(was === text ? `saved on the phone: ${files.length} files` : 'docs/german/next/ has changed since sw.js was written: node german/check/offline.mjs'); process.exitCode = was === text ? 0 : 1 } else { writeFileSync(new URL('sw.js', at), text); console.log(`${files.length} files: ${files.join(' ')}`) }
