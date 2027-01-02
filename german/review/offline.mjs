// The app without network, after an update, and beside the first version of the course: node german/review/offline.mjs
import { createHash } from 'node:crypto'
import { open } from '../../tests/browser.mjs'
let down = false, next = false, old = false, cut = false; const NEWER = (t) => t.replace(/VERSION = '[^']*'/, "VERSION = 'NEWER'"), sum = (t) => createHash('sha256').update(t.replaceAll('\r\n', '\n')).digest('hex').slice(0, 12); let mark = ''; const bad = [], asked = []
const b = await open({ change: new Proxy({}, { get: (_, f) => (/\.(js|css|html|svg|json|webmanifest)$/.test(f) || down) && ((t) => { asked.push(f); if (down || (cut && f === 'german/next/judge.js')) throw new Error('no network'); return next && f === 'german/next/sw.js' ? t.replace(/gnext-\w+/, 'gnext-newer').replace(/"app\.js":"\w+"/, `"app.js":"${mark}"`) : next && f === 'german/next/app.js' && !old ? NEWER(t) : t }) }) })
// Everything goes through as text, except what isn't text
const say = (what, ok, more = '') => { console.log(`${ok ? 'right' : 'WRONG'}  ${what}${ok ? '' : `  ${more}`}`); if (!ok) bad.push(what) }
const until = async (code, ms = 8000) => { for (let i = 0; i < ms / 100; i++) { if (await b.js(code).catch(() => false)) return true; await b.sleep(100) } return false }
const tap = async (t) => { if (!await until(`[...document.querySelectorAll('button')].some(e=>e.getClientRects().length&&e.textContent.includes(${JSON.stringify(t)}))`)) return false; await b.js(`[...document.querySelectorAll('button')].find(e=>e.getClientRects().length&&e.textContent.includes(${JSON.stringify(t)})).click()`); await b.sleep(200); return true }
import { readFileSync } from 'node:fs'
mark = sum(NEWER(readFileSync(new URL('../../docs/german/next/app.js', import.meta.url), 'utf8')))
try {
  await b.size(390, 760)
  // The first version has been here, with its own copy of everything
  await b.goto('german/'); await until('navigator.serviceWorker.controller'); await b.sleep(1500)
  await b.js(`localStorage.setItem('german.v1',JSON.stringify({v:1,cards:{hallo:{due:1,last:1,n:1}}}))`)
  await b.goto('german/next/')
  say('somebody who used the first version is told what happens', (await b.text()).includes('This one begins at lesson 1'))
  say('it gets saved on the phone', await until(`navigator.serviceWorker.getRegistration('./').then(r=>!!r?.active&&r.scope.endsWith('/next/'))`) && await until(`caches.keys().then(k=>k.some(x=>x.startsWith('gnext-'))&&k.some(x=>x.startsWith('german-')))`), JSON.stringify(await b.js('caches.keys()')))
  await tap('Settings'); say('the settings say so', await until(`document.body.innerText.includes('works without network')`))
  await b.js(`history.replaceState({s:'start'},'')`); b.errors.length = 0; down = true; asked.length = 0
  await b.goto('german/next/'); say('it starts without network', await until(`document.body.innerText.includes('The third floor')`), (await b.text()).slice(0, 200))
  await tap('Begin'); say('a lesson begins', await until(`document.querySelector('.bar button')&&document.querySelectorAll('svg,img').length>0&&!document.body.innerText.includes('Begin:')`), (await b.text()).slice(0, 200))
  say('the letters are there', await b.js(`document.fonts.ready.then(()=>[...document.fonts].some(f=>f.status==='loaded'))`))
  say('nothing was missing', !b.errors.some((e) => !/sw\.js|favicon|404/.test(e)), b.errors.slice(0, 3).join(' '))
  await tap('Next'); await tap('Next'); const at = await b.js(`JSON.parse(localStorage.getItem('german.next.v2')).running?.what?.do`)
  // A new version, and the server still hands out one old file. Nothing of it is kept, and the app starts as before
  down = false; next = true; old = true
  await b.goto('german/next/'); await b.sleep(2500)
  say('a version with an old file in it isn\'t kept', !(await b.js('caches.keys()')).includes('gnext-newer'), JSON.stringify(await b.js('caches.keys()')))
  await b.goto('german/next/'); say('and the app starts as before', await until(`document.querySelectorAll('#app button').length>0`), (await b.text()).slice(0, 200))
  // The new version, whole, in the middle of a lesson
  old = false
  await b.goto('german/next/'); await until(`caches.keys().then(k=>k.includes('gnext-newer'))`); await b.goto('german/next/')
  say('the place in the lesson is kept', at === 'lesson' && await b.js(`JSON.parse(localStorage.getItem('german.next.v2')).mid['lesson:0:0:0:::::']?.R?.at>0||Object.values(JSON.parse(localStorage.getItem('german.next.v2')).mid).some(m=>m.R.at>0)`), at)
  await b.goto('german/next/'); await b.js(`history.replaceState({s:'settings'},'');location.reload()`); await b.sleep(700)
  say('the start after an update is the new version', await until(`document.body.innerText.includes('NEWER')`), (await b.text()).slice(-120))
  say('one copy is kept, and the first version keeps its own', await until(`caches.keys().then(k=>k.filter(x=>x.startsWith('gnext-')).length===1&&k.some(x=>x.startsWith('german-')))`), JSON.stringify(await b.js('caches.keys()')))
  // The very first visit, and one file never comes
  await b.js(`navigator.serviceWorker.getRegistrations().then(r=>Promise.all(r.map(x=>x.unregister()))).then(()=>caches.keys()).then(k=>Promise.all(k.map(x=>caches.delete(x))))`); cut = true; await b.goto('about:blank').catch(() => {}); await b.goto('german/next/'); await b.sleep(6000)
  say('a start that was cut off says so', await b.js(`getComputedStyle(document.querySelector('.late')).opacity==='1'&&document.body.innerText.includes('Try again')`).catch(() => false), (await b.text()).slice(0, 200)); cut = false
} catch (e) { bad.push(String(e)); console.log(e) } finally { await b.close() }
console.log(bad.length ? `${bad.length} things wrong` : 'works without network'); process.exitCode = bad.length ? 1 : 0
