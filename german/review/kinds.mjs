// Every kind of task in every state, as pictures: node german/review/kinds.mjs <folder> <width> <height> [light|dark] [130] [only=build,order] [silent]
// Writes <folder>/<kind>-<n>-<state>.png. The tasks are those of lesson 1, and two from the review. One browser at a time, like tap.mjs.
import { mkdirSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { open } from '../../tests/browser.mjs'
const [dir, W, H, ...how] = process.argv.slice(2), lock = path.join(tmpdir(), 'german-taps', 'lock'); mkdirSync(dir, { recursive: true }); mkdirSync(path.dirname(lock), { recursive: true })
for (let n = 0; ; n++) { try { mkdirSync(lock); break } catch { try { if (Date.now() - statSync(lock).mtimeMs > 120000) { rmdirSync(lock); continue } } catch { continue } if (n > 1200) throw new Error('somebody else has the browser'); await new Promise((r) => setTimeout(r, 500)) } }
process.on('exit', () => { try { rmdirSync(lock) } catch { /* gone */ } })
// part.step, what is wrong, what is right. lie, listen: opened by their own way
const ALL = {
  scene: ['1.1'], words: ['1.4'], rule: ['2.5'], do: ['1.2', 'Becker', 'Schäfer, 3. Stock', 'Nowak, 2. Stock'], catch: ['1.3', "She doesn't want the parcel", "She can't hear him", "He's on the wrong floor"], reply: ['1.6', 'Ich bist Robin', 'Ich bin Robin'], say: ['1.7'], write: ['1.9', 'Wie bitte? Kom rein', 'Wie bitte? Komm rein!'],
  gap: ['2.4', 'bist|bin', 'bin|Bist'], turn: ['2.7', 'Du bist neu', 'Bist du neu?'], build: ['2.9', 'Ja ich bin neu', 'Nein ich bin ein Hund'], order: ['3.9', '3 0 1 2', ''], lie: ['practice', 'Ich bin Mila.', 'Du bist Mila.'],
}
const only = how.find((x) => x.startsWith('only='))?.slice(5).split(','), big = how.includes('130'), theme = how.includes('dark') ? 'dark' : 'light', low = +H < 450, b = await open(), L = (await import('../../docs/german/next/lesson1.js')).default
{ const click = b.click; b.click = async (...a) => { if (a[0].startsWith('.bar')) await b.sleep(320); return click(...a) } } // a new button waits a moment before it can be tapped
let n = 0
const shot = async (name) => { if (low) await b.js(`document.querySelector('.mid textarea:not(:disabled),.mid input')?.focus()`); await b.sleep(180); writeFileSync(path.join(dir, `${name}.png`), Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); n++
  const bad = await b.js(`(()=>{const o=[],m=document.querySelector('.bar'),r=m?.getBoundingClientRect();if(r&&r.bottom>innerHeight+1)o.push('the bar is outside');if(document.documentElement.scrollWidth>innerWidth+1)o.push('wider than the screen');for(const e of document.querySelectorAll('button,textarea,input:not([type=file])')){const q=e.getBoundingClientRect();if(q.width&&(q.right>innerWidth+1||q.left<-1))o.push('sticks out: '+(e.innerText||e.tagName).slice(0,30));if(q.width&&q.height<40)o.push('low: '+Math.round(q.height)+' '+(e.innerText||e.tagName).slice(0,30))}const f=document.querySelector('.mid textarea:not(:disabled),.mid input'),y=f?.getBoundingClientRect(),k=document.querySelector('.mid')?.getBoundingClientRect();if(${low}&&f&&(y.bottom>k.bottom+1||y.top<k.top-1))o.push('the field is hidden');return o})()`)
  if (bad.length) console.log(name, '·', [...new Set(bad)].join(' · ')) }
const bar = () => b.js(`[...document.querySelectorAll('.bar button')].map(e=>e.textContent).join('|')`), press = async (t) => { await b.click('.bar button', t) }
async function put(kind, x) {
  if (!x && kind !== 'order') return
  if (kind === 'do' || kind === 'catch') return b.click('.choices button:not(:disabled)', x)
  if (kind === 'build') { await b.js(`(()=>{let e;while(e=document.querySelector('.tiles.built button'))e.click()})()`); for (const w of x.split(' ')) await b.js(`[...document.querySelectorAll('.tiles:not(.built) button')].find(e=>e.textContent.toLowerCase()===${JSON.stringify(w.toLowerCase())})?.click()`); return }
  if (kind === 'order') { await b.js(`(()=>{let e;while(e=document.querySelector('.lines.built button'))e.click()})()`); const all = L.parts[2][8].ok[0].split(' · '); for (const t of x ? x.split(' ').map((i) => all[i]) : all) await b.click('.lines:not(.built) button', t); return }
  for (const [i, v] of x.split('|').entries()) await b.js(`(()=>{const f=[...document.querySelectorAll('.mid textarea,.mid input')][${i}];f.focus();f.value=${JSON.stringify(v)};f.dispatchEvent(new Event('input'))})()`)
}
async function go(kind) {
  const [p, i] = kind === 'lie' ? [1, 2] : ALL[kind][0].split('.').map(Number), what = kind === 'lie' ? { do: 'practice', id: 'bin-bist', name: 'Practice', min: 5 } : { do: 'lesson', main: true, unit: 0, lesson: 0, part: p - 1, name: '', min: 5 }
  await b.js(`(()=>{localStorage.clear();localStorage.setItem('german.next.v2',JSON.stringify({name:'Robin',opts:{theme:'${theme}',slow:false,clock:false},mid:{[${JSON.stringify(kind === 'lie' ? 'practice::::bin-bist::::false' : `lesson:0:0:${p - 1}:::::false`)}]:{R:{at:${i - 1},miss:[],again:null,turn:0,seed:5},min:5}}}));history.replaceState(${JSON.stringify({ s: 'run', what })},'')})()`)
  await b.goto('german/next/'); await b.sleep(200)
}
try {
  await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `${big ? "new MutationObserver((l,o)=>{if(document.documentElement){document.documentElement.style.fontSize='130%';o.disconnect()}}).observe(document,{childList:true});" : ''}const v=${how.includes('silent') ? '[]' : "[{lang:'de-DE',name:'test',localService:true}]"};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>v,speak:()=>{},cancel:()=>{},addEventListener:()=>{}}});window.SpeechSynthesisUtterance=function(t){this.text=t}` })
  await b.cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await b.size(+W, +H, 1); await b.goto('german/next/')
  for (const kind of Object.keys(ALL).filter((k) => (!only || only.includes(k)) && !(k === 'order' && how.includes('silent')))) {
    const [, wrong, right, other] = ALL[kind]; try {
      await go(kind); const was = await b.js(`document.querySelector('.mid')?.innerText.slice(0,60)`); await shot(`${kind}-1-first`)
      if (['scene', 'words', 'rule'].includes(kind)) continue
      if (kind === 'say') { await press('said it'); await shot('say-2-was-it-the-same'); await press('Not quite'); await shot('say-3-not-quite'); await go(kind); await press('said it'); await press('I had it'); await shot('say-4-right'); continue }
      if (kind === 'lie') {
        const text = (v) => put('reply', v), tap = async (x) => { await b.click('.choices button:not(:disabled)', x); await press('Check') }
        await tap(wrong); await shot('lie-2-wrong'); await press('Try again'); await tap(right); await shot('lie-3-caught'); await text('Du bist Robin'); await press('Check'); await shot('lie-4-wrong'); await press('Try again'); await text('Ich bist Robin'); await press('Check'); await shot('lie-5-wrong-again'); await text('Ich bin Robin'); await press('Next'); await shot('lie-6-copied'); await go(kind); await press('Show me'); await shot('lie-7-show-me'); await text('Ich bin Robin'); await press('Check'); await shot('lie-8-right'); continue
      }
      await put(kind, wrong); await shot(`${kind}-2-chosen`); await press('Check'); await shot(`${kind}-3-wrong`)
      if (/Try again/.test(await bar())) { await press('Try again'); await shot(`${kind}-4-again`); await put(kind, other ?? wrong); await press('Check'); await shot(`${kind}-5-wrong-again`) }
      await go(kind); await press('Show me'); await shot(`${kind}-6-show-me`); await go(kind); await put(kind, right); await press('Check'); await shot(`${kind}-7-right`)
    } catch (e) { console.log(kind, '!!', e.message); await shot(`${kind}-8-stopped`) }
  }
} finally { await b.close() }
console.log(n, 'pictures', b.errors.join('\n')); process.exit(0)
