// Walks through the trial once on a small phone: every screen's words in walk.txt, pictures, and what doesn't fit.
// node german/review/next.mjs <folder outside the repo> [wrong] [twice] [130] [close]   close: closes the app on every screen of a lesson, and opens it again. wrong: a mistake first in every task. twice: and then another one. 130: larger text. voice: as if the phone could speak German. look: looks back at every earlier screen, from every screen
import { mkdirSync, writeFileSync } from 'node:fs'
import { open } from '../../tests/browser.mjs'
import { ears } from './ears.mjs'
import L from '../phases/1.8/lesson1.mjs'
const [out, ...how] = process.argv.slice(2), wrong = how.includes('wrong'), big = how.includes('130'); mkdirSync(out, { recursive: true })
const b = await open(), log = [], bad = []; let n = 0
{ const click = b.click; b.click = async (...a) => { if (a[0].startsWith('.bar')) await b.sleep(320); return click(...a) } } // a new button waits a moment before it can be tapped
let looked = 0
const see = async (title, pic) => {
  const r = await b.js(`(()=>{const a=document.querySelector('#app'),m=a.querySelector('.mid'),bar=a.querySelector('.bar'),q=bar?.getBoundingClientRect();return{t:a.innerText.replace(/\\n{2,}/g,'\\n'),wide:document.documentElement.scrollWidth-innerWidth,mid:m?m.scrollWidth-m.clientWidth:0,hid:m?m.scrollHeight-m.clientHeight:0,bar:q?innerHeight-q.bottom:-1,small:[...a.querySelectorAll('button')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<40).length}})()`)
  log.push(`\n== ${title}${r.hid > 0 ? ` (${r.hid} px to scroll)` : ''}\n${r.t.trim().split('\n').map((x) => `  | ${x}`).join('\n')}`)
  if (r.wide > 0 || r.mid > 0) bad.push(`${title}: too wide`); if (r.bar < -1) bad.push(`${title}: the buttons are outside the screen`); if (r.small) bad.push(`${title}: ${r.small} buttons under 40 px`)
  // Closed in the middle and opened again: the same screen, with what was written, chosen and built
  // Every screen so far can be looked at again, and then this one is back as it was
  if (how.includes('look') && await b.js(`!!document.querySelector('.ago')`)) {
    const is = () => b.js(`document.querySelector('#app').innerText.replace(/More below/g,'').replace(/\\s+/g,' ')`), was = await is(), type = await b.js(`document.querySelector('textarea, input')?.value ?? ''`); let k = 0
    await b.click('.ago')
    for (; k < 3; k++) {
      await b.sleep(40); const now = await is(), o = await b.js(`[...document.querySelectorAll('.mid > *')].filter((e) => e.getClientRects().length).length + ':' + (document.documentElement.scrollWidth > innerWidth + 1) + ':' + document.querySelectorAll('.mid textarea, .mid input').length`)
      if (k % 4 === 0 && log.length % 9 === 0) writeFileSync(`${out}/back-${log.length}-${k + 1}.jpg`, Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'))
      if (!/You.re looking back/.test(now)) bad.push(`${title}: ${k + 1} back doesn't say that you look back`)
      if (/^0:|true|:[1-9]/.test(o)) bad.push(`${title}: ${k + 1} back is empty, too wide or has a field (${o})`)
      if (!await b.js(`[...document.querySelectorAll('.bar button')].some((e) => e.textContent === 'Further back')`)) break
      await b.click('.bar button', 'Further back')
    }
    if (await b.js(`/It goes like this:/.test(document.querySelector('.mid').innerText)&&![...document.querySelectorAll('.say .was')].some(e=>!e.hidden&&e.textContent.trim())`)) bad.push(`${title}: looking back, and the right sentence isn't there`)
    looked = Math.max(looked, k + 1); await b.click('.bar button', 'Back to now'); await b.sleep(40)
    const then = await is(), typed = await b.js(`document.querySelector('textarea, input')?.value ?? ''`); if (then !== was || typed !== type) bad.push(`${title}: after looking back the screen is another: ${was} => ${then}`)
  }
  if (how.includes('close') && !/^(Start|The box|Where|Part . done)/.test(title)) {
    const here = () => b.js(`(()=>{const m=document.querySelector('.mid');return [document.querySelector('header')?.innerText,...[...document.querySelectorAll('.mid > :not(.pic), .mid button, .bar button')].filter(e=>e.offsetParent).map(e=>e.innerText+(e.disabled?' (off)':'')+(e.getAttribute('aria-pressed')==='true'?' (on)':'')),...[...document.querySelectorAll('.mid textarea, .mid input')].map(e=>'='+e.value)].join(' / ').replace(/\\s+/g,' ')})()`)
    const was = await here(); await b.cdp('Page.navigate', { url: 'about:blank' }); await b.goto(`german/next/?again=${log.length}`); for (let t = 0; t < 40 && !await b.js(`!!document.querySelector('.bar .main')`).catch(() => false); t++) await b.sleep(100); if (big) await b.js(`document.documentElement.style.fontSize='130%'`)
    await b.click('.bar .main'); await b.sleep(380); const is = await here(); if (is !== was) { bad.push(`${title}: another screen after closing`); log.push(`   was: ${was}\n   is:  ${is}`) }
  }
  if (pic) writeFileSync(`${out}/${String(++n).padStart(2, '0')}.jpg`, Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'))
  return r
}
const press = async (t) => { for (let k = 0; k < 6 && await b.js(`document.querySelector('.bar .main')?.textContent==='More below'`); k++) { await b.click('.bar .main'); await b.sleep(450) } return b.click('.bar button', t) }
// Next, or Skip when nothing was copied. What happened in the story comes after a mistake too, with a Next of its own
const bar = () => b.js(`[...document.querySelectorAll('.bar button')].map(e=>e.textContent.replace('More below','Next')).join('|')`), on = async (s) => { const was = await bar(); await press(was.includes('Skip') ? 'Skip' : 'Next'); if (was.includes('Skip') && s?.story) await press('Next') }
const put = async (t) => { await b.click('.mid textarea, .mid input'); await b.js(`(()=>{const f=document.querySelector('.mid textarea, .mid input');f.value='';f.dispatchEvent(new Event('input'))})()`); await b.cdp('Input.insertText', { text: t }) }
async function answer(s, right) {
  const ok = right ? s.ok[0].replaceAll('<name>', 'Robin') : null
  if (s.k === 'say') return press('said it')
  if (s.k === 'do' || s.k === 'catch') return b.click('.choices button', right ? ok : (s.pick ?? s.show.split(' · ')).find((x) => !s.ok.includes(x))).then(() => press('Check'))
  if (s.k === 'order') { const list = s.ok[0].split(' · '); if (!right) list.reverse(); await b.js(`(()=>{let e;while(e=document.querySelector('.lines.built button'))e.click()})()`); for (const x of list) await b.click('.lines:not(.built) button', x); return press('Check') }
  if (s.k === 'build') { await b.js(`(()=>{let e;while(e=document.querySelector('.tiles.built button'))e.click()})()`); const ws = (right ? ok : 'neu').match(/[\p{L}]+/gu), left = async (w) => b.js(`(()=>{const e=[...document.querySelectorAll('.tiles:not(.built) button')].find(e=>e.textContent.toLowerCase()===${JSON.stringify(w.toLowerCase())});if(!e)throw new Error('no tile ${w}');e.click()})()`); for (const w of ws) await left(w); return press('Check') }
  if (s.k === 'gap') { const v = right ? ok.split(', ') : ['bist', 'bin'], c = await b.js(`document.querySelectorAll('.mid input').length`); for (let i = 0; i < c; i++) await b.js(`(()=>{const f=document.querySelectorAll('.mid input')[${i}];f.value=${JSON.stringify(v[i])};f.dispatchEvent(new Event('input'))})()`); return press('Check') }
  await put(right ? ok : 'Gurke'); return press('Check')
}
const again = async (pi) => { for (let j = 0; j < 12 && await b.js(`/Again: /.test(document.querySelector('header')?.innerText)`); j++) { await see(`Part ${pi + 1}, once more`, j === 0); await press('Show me'); await see(`Part ${pi + 1}, once more, shown`, false); await on() } }
let voices = 0
try {
  await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ears(!how.includes('voice')) })
  await b.size(360, 640, 1); await b.goto('german/next/'); await b.js('localStorage.clear()'); await b.goto('german/next/'); if (big) await b.js(`document.documentElement.style.fontSize='130%'`)
  voices = await b.js(`speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang)).length`); log.push(`German voices here: ${voices}`)
  await see('Start', true); await press('Begin')
  for (const [pi, part] of L.parts.entries()) {
    for (const [i, raw] of part.entries()) {
      const at = `${pi + 1}.${i + 1} ${raw.k}`, s = raw; if (raw.k === 'order' && !voices) continue; if (raw.k === 'end') continue; await see(at, true)
      if (['scene', 'words', 'rule'].includes(s.k)) { await press('Next'); continue }
      if (['reply', 'turn', 'write'].includes(s.k)) { await b.click('.mid textarea'); await see(`${at}, writing`, pi === 0) }
      if (wrong && s.k !== 'say') { await answer(s, false); await see(`${at}, a mistake`, i % 3 === 0); const state = await bar(); if (state.includes('Try again')) { await press('Try again'); if (how.includes('twice')) { await answer(s, false); await see(`${at}, the second mistake`, i % 4 === 0); const then = await b.js(`[...document.querySelectorAll('.bar button')].map(e=>e.textContent).join('|')`); if (/Next|Skip/.test(then)) { await on(s); continue } if (then.includes('Try again')) { await press('Try again'); await answer(s, false); await see(`${at}, the same mistake again`, i % 4 === 0); const last = await bar(); if (/Next|Skip/.test(last)) { await on(s); continue } if (last.includes('Try again')) await press('Try again') } } } else if (state.includes('I had it')) { await press('Not quite'); if (s.story) await press('Next'); continue } }
      await answer(s, true); await see(`${at}, answered`, i % 4 === 0)
      const state = await bar()
      if (state.includes('I had it')) await press('I had it'); else if (!state.includes('Next')) bad.push(`${at}: no way on: ${state}`)
      await on()
    }
    await again(pi)
    await see(`Part ${pi + 1} done`, true); await b.sleep(350); if (pi < 2) await press('Go on')
  }
  await b.click('button.box2'); await see('The box tapped', false); await press('Stop here'); await see('Start, when it is done', true)
} catch (e) { bad.push(`stopped: ${e.message}`); await see('Where it stopped', true).catch(() => {}) } finally { await b.close?.() }
writeFileSync(`${out}/walk.txt`, log.join('\n')); console.log([...new Set(bad), ...b.errors].join('\n') || 'nothing in the way'); console.log(`${log.length} screens, ${n} pictures${how.includes('look') ? `, looked back at ${looked} at most` : ''}`); process.exit(0)
