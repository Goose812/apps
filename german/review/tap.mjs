// The grey app without hands: node german/review/tap.mjs <who> "Begin" "Next" "type: Ich bin Robin" "Check" …
// Says what is on the screen after each tap, buttons in [brackets]. <who> is any word: the next call with the same word goes on where that one stopped.
// Two gaps in one task: "type: bin | Bist". "keyboard" first: 330 px high, as when a phone's keyboard is up
// Also: "back" (the phone's own back button) · "close" (the app is closed and opened again) · "no voice" first, for a phone without German · "iphone" first · "start over" first · "after lesson 1" first: somebody who did it a moment ago · "game" first: the doorbells, from the beginning. Tap a person by name, and a window by its floor ("ganz oben") · "only last" first: prints only the last screen
// The last screen is saved as a picture, and its path is printed. One browser at a time: others wait.
import { mkdirSync, readFileSync, writeFileSync, rmdirSync, statSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { open } from '../../tests/browser.mjs'
const [who, ...taps] = process.argv.slice(2), dir = path.join(tmpdir(), 'german-taps'), lock = path.join(dir, 'lock'), file = path.join(dir, `${who.replace(/\W/g, '')}.json`); mkdirSync(dir, { recursive: true })
for (let n = 0; ; n++) { try { mkdirSync(lock); break } catch { try { if (Date.now() - statSync(lock).mtimeMs > 120000) { rmdirSync(lock); continue } } catch { continue } if (n > 600) throw new Error('somebody else has the browser'); await new Promise((r) => setTimeout(r, 500)) } }
process.on('exit', () => { try { rmdirSync(lock) } catch { /* gone */ } })
const has = (w) => { const i = taps.indexOf(w); if (i >= 0) taps.splice(i, 1); return i >= 0 }
const after = has('after lesson 1'), game = has('game'), over = has('start over') || after || game, mute = has('no voice'), iphone = has('iphone'), last = has('only last'), big = has('130'), low = has('keyboard'), was = !over && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const b = await open(), out = []
{ const click = b.click; b.click = async (...a) => { if (a[0].startsWith('.bar')) await b.sleep(320); return click(...a) } } // a new button waits a moment before it can be tapped
const SCREEN = `(()=>{const o=[];const go=(n)=>{for(const c of n.childNodes){if(c.nodeType===3){if(c.textContent.trim())o.push(c.textContent.trim().replace(/\\s+/g,' '));continue}if(c.nodeType!==1||!c.getClientRects().length)continue;const t=(c.getAttribute('aria-label')||c.innerText||'').trim().replace(/\\s*\\n\\s*/g,' / ');if(c.tagName==='BUTTON'||c.tagName==='SUMMARY'||c.tagName==='A'){o.push('['+t+']'+(c.disabled?' (off)':'')+(c.ariaPressed==='true'?' (chosen)':'')+(c.ariaExpanded==='true'?' (open)':''));continue}if(c.matches('textarea,input')){o.push('<field: '+(c.value||c.placeholder||'empty')+'>');continue}if(/^(P|H1|H2|LI)$/.test(c.tagName)&&!c.querySelector('button,input')){o.push((c.tagName[0]==='H'?'# ':'')+c.innerText.trim());continue}if(c.className==='line'){o.push(c.innerText.replace(/\\s*\\n\\s*/,': '));continue}go(c)}};const a=document.querySelector('#app');go(a);const m=a.querySelector('.mid'),h=m?m.scrollHeight-m.clientHeight:0;if(h>4)o.push('('+h+' px more when you scroll)');return o.join('\\n')})()`
try {
  await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__said=[];${`const v=${mute ? '[]' : "[{lang:'de-DE',name:'test',localService:true}]"};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>v,speak:(u)=>window.__said.push(u.text),cancel:()=>{},addEventListener:()=>{}}});window.SpeechSynthesisUtterance=function(t){this.text=t};`}` })
  if (iphone) await b.cdp('Network.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari' })
  await b.size(360, low ? 330 : 640, 1); await b.goto('german/next/')
  await b.js(`(()=>{localStorage.clear();const w=${JSON.stringify(was)};if(w){localStorage.setItem('german.next.v2',w.store);if(w.at?.s!=='start'){history.replaceState({s:'start'},'');history.pushState(w.at,'')}}else history.replaceState(null,'')})()`); await b.goto('german/next/')
  if (after) { await b.js(`(async()=>{const c=await import('../core.js'),L=(await import('./lesson1.js')).default,d=new Date(),day=Math.floor((d.getTime()-d.getTimezoneOffset()*6e4-144e5)/864e5),e='german.next.v2';localStorage.setItem(e,JSON.stringify({first:day,last:day,lesson:1,lessons:{'0.0':day},name:'Robin',misses:{'0.0':['1.6','2.2']},offered:{},today:{day,waited:0,reviews:0,wrong:0,news:2,parts:3,begun:null,light:false,practised:false,did:['lesson','lesson','lesson'],min:13},cards:Object.fromEntries(L.new.map(w=>[w,c.newCard(Date.now())]))}))})()`); await b.goto('german/next/') }
  if (was?.at && was.at.s !== 'start') { await b.js(`history.replaceState({s:'start'},'');history.pushState(${JSON.stringify(was.at)},'');location.reload()`); await b.sleep(500) }
  if (game) { await b.js(`localStorage.setItem('german.next.v2',JSON.stringify({name:'Robin',lesson:0,lessons:{}}));history.replaceState({s:'start'},'');history.pushState({s:'run',what:{do:'game',name:'The doorbells',min:5}},'');location.reload()`); await b.sleep(600) }
  if (big) await b.js(`document.documentElement.style.fontSize='130%'`)
  const see = async (t) => { const said = await b.js(`window.__said.splice(0)`), s = await b.js(SCREEN); out.push(`\n== ${t}\n${said.length ? `(you hear: ${said.join(' – ')})\n` : ''}${s}`) }
  await see(was ? 'Where you were' : 'The app opens')
  for (const t of taps) {
    if (t.startsWith('type:')) { await b.click('.mid textarea, .mid input:not([hidden])'); const parts = t.slice(5).split('|'); for (const [n, x] of parts.entries()) { await b.js(`(()=>{const f=[...document.querySelectorAll('.mid textarea, .mid input:not([hidden])')][${n}];if(!f)return;f.focus();f.value='';f.dispatchEvent(new Event('input'))})()`); await b.cdp('Input.insertText', { text: x.trim() }) } await b.sleep(60) }
    else if (t === 'back') { await b.js('history.back()'); await b.sleep(250) } else if (t === 'close') { await b.js(`history.replaceState(null,'')`); await b.goto('german/next/') }
    else {
      const hit = await b.js(`(()=>{const k=${JSON.stringify(t)}.toLowerCase(),name=(e)=>(e.getAttribute('aria-label')||e.innerText||'').trim().replace(/\\u00a0/g,' ').replace(/\\s*\\n\\s*/g,' / ').toLowerCase(),all=[...document.querySelectorAll('button,a,summary')].filter(e=>e.getClientRects().length),e=all.find(e=>name(e)===k)??all.find(e=>name(e).startsWith(k))??all.find(e=>name(e).includes(k));if(!e)return 'none';if(e.disabled)return 'off';document.querySelectorAll('[data-tap]').forEach(x=>x.removeAttribute('data-tap'));e.setAttribute('data-tap','1');return e.tagName})()`)
      if (hit === 'none' || hit === 'off') { out.push(`\n!! "${t}" ${hit === 'off' ? 'can\'t be tapped now' : 'isn\'t on this screen'}. Stopped here.`); break }
      if (hit === 'A') { out.push(`\n== ${t}\n(opens another page: ${await b.js(`document.querySelector('[data-tap]').href`)})`); continue }
      await b.click('[data-tap]'); await b.sleep(380)
    }
    await see(t)
  }
  const pic = path.join(dir, `${who.replace(/\W/g, '')}.jpg`); writeFileSync(pic, Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'))
  writeFileSync(file, JSON.stringify(await b.js(`({store:localStorage.getItem('german.next.v2'),at:history.state})`)))
  console.log((last ? out.slice(-1) : out).join('\n')); console.log(`\n(picture of the last screen: ${pic})${b.errors.length ? `\nERRORS IN THE PAGE:\n${b.errors.join('\n')}` : ''}`)
} catch (e) { console.log(out.join('\n')); console.log(`!! ${e.message}`, b.errors.join('\n')) } finally { await b.close() }
process.exit(0)
