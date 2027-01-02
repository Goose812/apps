// Plays the doorbells in a hidden browser and photographs it: node german/review/game.mjs <folder> <width> <height> [light|dark] [130] [level=2] [lose] [silent]
import { mkdirSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { open } from '../../tests/browser.mjs'
import { house, note } from '../../docs/german/next/bells.js'
const [dir, W, H, ...how] = process.argv.slice(2), lock = path.join(tmpdir(), 'german-taps', 'lock'); mkdirSync(dir, { recursive: true }); mkdirSync(path.dirname(lock), { recursive: true })
for (let n = 0; ; n++) { try { mkdirSync(lock); break } catch { try { if (Date.now() - statSync(lock).mtimeMs > 120000) { rmdirSync(lock); continue } } catch { continue } if (n > 1200) throw new Error('somebody else has the browser'); await new Promise((r) => setTimeout(r, 500)) } }
process.on('exit', () => { try { rmdirSync(lock) } catch { /* gone */ } })
const level = +(how.find((x) => x.startsWith('level='))?.slice(6) ?? 1), lose = how.includes('lose'), big = how.includes('130'), theme = how.includes('dark') ? 'dark' : 'light', b = await open()
{ const click = b.click; b.click = async (...a) => { if (a[0].startsWith('.bar')) await b.sleep(320); return click(...a) } } // a new button waits a moment before it can be tapped
let n = 0, bad = 0
const shot = async (name) => { await b.sleep(150); writeFileSync(path.join(dir, `${level}${lose ? 'x' : ''}-${String(++n).padStart(2, '0')}-${name}.png`), Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
  const w = await b.js(`(()=>{const o=[],r=document.querySelector('.bar')?.getBoundingClientRect(),m=document.querySelector('.mid');if(r&&r.bottom>innerHeight+1)o.push('the bar is outside');if(document.documentElement.scrollWidth>innerWidth+1)o.push('wider than the screen');if(m.scrollWidth>m.clientWidth+1)o.push('the middle is wider than the screen');if(m.scrollHeight>m.clientHeight+2)o.push('scrolls '+(m.scrollHeight-m.clientHeight));for(const e of document.querySelectorAll('button')){const q=e.getBoundingClientRect();if(q.width&&q.height<40)o.push('low button: '+e.textContent)}return o})()`)
  if (w.length) { console.log(name, '·', w.join(' · ')); if (w.some((x) => !/^scrolls/.test(x))) bad++ } }
const state = () => b.js(`(()=>{const s=JSON.parse(localStorage.getItem('german.next.v2'));return Object.values(s.mid).find(x=>x.R&&x.R.phase)?.R})()`)
const tap = async (sel, t) => { const ok = await b.js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>(e.querySelector('b')??e).textContent.includes(${JSON.stringify(t)})&&!e.disabled);e?.click();return !!e})()`); if (!ok) { bad++; console.log('!! nothing to tap:', sel, t) } await b.sleep(60) }
try {
  const mute = false
  await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__said=[];${`const v=${mute ? '[]' : "[{lang:'de-DE',name:'test',localService:true}]"};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>v,speak:(u)=>window.__said.push(u.text),cancel:()=>{},addEventListener:()=>{}}});window.SpeechSynthesisUtterance=function(t){this.text=t};`}` })
  await b.size(+W, +H, 1); await b.goto('german/next/')
  await b.js(`localStorage.setItem('german.next.v2',JSON.stringify({...JSON.parse(localStorage.getItem('german.next.v2')??'{}'),opts:{theme:'${theme}'},mute:${how.includes('silent')}}))`)
  await b.goto('german/next/'); await b.sleep(400); if (big) await b.js(`document.documentElement.style.fontSize='146%'`)
  await b.js(`history.pushState({s:'run',what:{do:'game',id:'0.game.2',unit:0,min:4}},'');dispatchEvent(new PopStateEvent('popstate'))`); await b.sleep(200); await shot('levels')
  await tap('.list button', ['', 'They tell you', 'You ask', 'You only hear'][level]); await shot('words'); await tap('.bar button', 'To the first house')
  for (let round = 0; round < 3; round++) {
    let R = await state(); if (!R || R.phase === 'end') break
    const h = house(R.level, R.n, R.seed, R.not), plate = ['unten', '', '', '']
    const window_ = async (f) => { await b.js(`document.querySelectorAll('.floor')[${h.floors - 1 - f}].click()`); await b.sleep(50) }
    await shot(`house${R.n + 1}`)
    if (level !== 2) { for (const x of h.order) { await tap('.who', x); if (x === h.order[0]) await shot('heard-one') } if (!how.includes('silent')) await tap('.told button', 'Read it'); await shot('heard'); await tap('.todo button', 'Cross out'); await window_(0); await shot('crossed'); await tap('.todo button', 'Done'); await tap('.who', h.order.at(-1)); await window_(1); await shot('window-first'); await window_(1) }
    if (level === 2) {
      await window_(3); await shot('chosen'); await tap('.bar button', 'Ask here'); await shot('ask')
      for (const t of ['Bist du nue?', 'Ist du neu?', 'Bist du neu?', lose ? 'Ich bin neu.' : 'Wie heißt du?', 'Woher kommst du?', 'Magst du Kaffee?', 'Ich bin neu.', 'Bist du müde?']) { await b.js(`(()=>{const f=document.querySelector('textarea');if(!f)return;f.focus();f.value=${JSON.stringify(t)};f.dispatchEvent(new Event('input'))})()`); await shot(`typed`); await b.js(`document.getElementById('ask')?.click()`); await b.sleep(80); await shot(t.replace(/\W+/g, '-')) }
      await tap('.bar button', 'The house'); await shot('known')
    }
    const put = { ...h.home }; if (lose) { const [a, c] = [h.names[0], h.names[1]];[put[a], put[c]] = [put[c], put[a]] }
    for (const x of h.names) { const R2 = await state(); if (R2.sel !== x) await tap('.who', x); await window_(put[x]) }
    await shot('all-up'); await tap('.bar button', 'Ring'); await shot(lose ? 'nein' : 'won')
    if (lose) { const s1 = await state(); if (s1.phase === 'nein') { if (!(await b.js(`[...document.querySelectorAll('.bar button')].find((x) => x.textContent === 'Ring again')?.disabled`))) { bad++; console.log('!! ring again is open before a plate has moved') }
      if (s1.owe) { await window_(0); await tap('.bar button', 'Ask here'); for (const q of ['Bist du auch müde?', 'Bist du auch neu?', 'Kommst du aus Köln?']) if ((await state()).owe) { await b.js(`(()=>{const f=document.querySelector('textarea');f.value='${q}';f.dispatchEvent(new Event('input'))})()`); await b.js(`document.getElementById('ask').click()`); await b.sleep(80) } await tap('.bar button', 'The house') }
      const [x, y] = [h.names[0], h.names[1]]; await tap('.who', x); await shot('moving'); await window_(h.home[x]); await shot('moved'); await tap('.who', x); await window_(h.home[y]); await tap('.bar button', 'Ring again') } await shot('lost') }
    R = await state(); if (!['won', 'lost'].includes(R.phase)) { bad++; console.log('!! expected an end, and it is', R.phase) }
    if (level === 2 && !lose) { await window_(2); await shot('free') ; await b.js(`(()=>{const f=document.querySelector('textarea');f.value='Wie heißt du?';f.dispatchEvent(new Event('input'))})()`); await b.js(`document.getElementById('ask').click()`); await shot('name'); await tap('.bar button', 'The house') }
    if (level !== 2 && !lose) { await window_(1); await shot('once-more') }
    await tap('.bar button', await b.js(`[...document.querySelectorAll('.bar button')].at(-1).textContent`))
  }
  await shot('end'); if (!lose) { await tap('.street button', ''); await shot('street'); await tap('.bar button', 'One more house').catch(() => {}); await shot('one-more') }
  if (b.errors.filter((x) => !/favicon/.test(x)).length) { bad++; console.log([...new Set(b.errors)].join('\n').slice(0, 1500)) }
} finally { await b.close() }
console.log(`${n} pictures, ${bad} things wrong`); process.exit(bad ? 1 : 0)
