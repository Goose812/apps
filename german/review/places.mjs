// The app where things go wrong: a phone that saves nothing, a damaged save, a foreign file, two places at once, and the phone's own back button. node german/review/places.mjs
import { open } from '../../tests/browser.mjs'
import { ears } from './ears.mjs'
const b = await open(), K = 'german.next.v2', bad = []; let n = 0
const is = (name, ok, more = '') => { n++; if (!ok) bad.push(`${name} ${more}`) }, shown = () => b.js(`document.querySelector('#app').innerText.replace(/\\s+/g,' ')`), go = async (x = '') => { await b.goto(`german/next/?${n}${x}`); await b.sleep(250) }
const begin = async () => { await b.js('localStorage.clear()'); await go(); await b.click('.bar .main'); await b.sleep(400) }, next = async (t = 'Next') => { await b.sleep(350); await b.click('.bar button', t); await b.sleep(400) }
try {
  await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ears(false) }); await b.size(360, 640, 1); await b.goto('german/next/')
  // Damaged: it opens all the same
  for (const x of ['{', 'null', '[]', '7', '{"lessons":7,"mid":[],"cards":null,"today":4,"name":{}}', '{"unit":99,"lesson":-4,"part":"x","plan":{"a":1}}']) { await b.js(`localStorage.setItem('${K}', ${JSON.stringify(x)})`); await go(); is(`damaged: ${x}`, /Begin|Go on|Lesson|minutes/.test(await shown()), await shown()) }
  // The phone's back button: leaves the lesson, and Start goes on from there
  await begin(); await next(); const was = await shown(); await b.js('history.back()'); await b.sleep(400); is('back leaves the lesson', /Go on/.test(await shown()), await shown()); await b.click('.bar .main'); await b.sleep(400); is('and it goes on there', (await shown()) === was, `${was} / ${await shown()}`)
  // A screen from a lesson that has changed since
  await b.js(`(()=>{const s=JSON.parse(localStorage.getItem('${K}'));for(const m of Object.values(s.mid)){m.stamp='other';m.R.at=999}localStorage.setItem('${K}',JSON.stringify(s))})()`); await go(); await b.click('.bar .main'); await b.sleep(400); is('a changed lesson opens near where you were', /10 of 10/.test(await shown()), await shown())
  // Another tab did more than this one
  await begin(); await b.js(`(()=>{const s=JSON.parse(localStorage.getItem('${K}'));s.rev+=50;s.name='Anna';s.lessons={'0.0':s.today?.day??1};s.lesson=1;s.first??=1;localStorage.setItem('${K}',JSON.stringify(s));document.dispatchEvent(new Event('visibilitychange'))})()`); await b.sleep(300); is('what the other one did is here', /All lessons/.test(await shown()), await shown()); is('and wasn\'t overwritten', await b.js(`JSON.parse(localStorage.getItem('${K}')).name`) === 'Anna')
  // Nothing can be saved
  await begin(); await b.js('history.back()'); await b.sleep(300); await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}` }); await go('full'); await b.click('.bar .main'); await b.sleep(400); await next(); await b.js('history.back()'); await b.sleep(400); is('it says that it can\'t save', /doesn't let the app save/.test(await shown()), await shown())
} catch (e) { bad.push(`stopped: ${e.message} ${await shown().catch(() => '')}`) } finally { await b.close?.() }
console.log([...bad, ...b.errors].join('\n') || `all ${n} went as they should`); process.exit(bad.length ? 1 : 0)
