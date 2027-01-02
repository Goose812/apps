// Walks through the whole app as a learner and writes down what is seen: walk.txt (every screen's words, in order), sheets of pictures, and numbers.
// Reviewers read this instead of all starting a browser of their own. node german/review/walk.mjs <folder outside the repo>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { open } from '../../tests/browser.mjs';
import * as core from '../../docs/german/core.js';
const out = process.argv[2]; if (!out) throw new Error('say where'); mkdirSync(out, { recursive: true });
const json = (f) => JSON.parse(readFileSync(new URL(`../../docs/german/${f}`, import.meta.url))), { words, crack } = json('words.json'), units = json('course/index.json').units.map((u) => json(u.file));
const b = await open(), shots = [], log = [];
const js = (c) => b.js(c), text = async () => (await js(`document.querySelector('#app').innerText`)).replace(/\n{2,}/g, '\n').trim();
async function see(title, picture = true) {
  if (picture) shots.push({ title, png: (await b.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data });
  log.push(`\n[${picture ? `picture ${shots.length}` : 'no picture'}] ${title}\n${(await text()).split('\n').map((l) => `  | ${l}`).join('\n')}`);
}
const go = async (h) => { await js(`location.hash='${h}'`); await b.sleep(150); await js('scrollTo(0,0)'); };
async function answer(s, wrong) {
  if (s.t === 'look') return js(`document.querySelector('.act .btn').click()`);
  if (s.t === 'pick') return js(`document.querySelector('.opt[data-v="${wrong ? 1 : 0}"]').click()`);
  if (s.t === 'box') { const a = core.article(words.find((w) => w.id === s.w).de); return js(`document.querySelector('.opt[data-v="${wrong ? (a === 'der' ? 'die' : 'der') : a}"]').click()`); }
  if (s.t === 'build') { const ws = core.plain(s.ans[0]).split(' '); for (const w of wrong ? ws.reverse() : ws) await js(`[...document.querySelectorAll('.pool .tile')].find((e) => !e.disabled && e.textContent.toLowerCase() === ${JSON.stringify(w)}).click()`); return js(`document.querySelector('.act .btn').click()`); }
  if (['type', 'hear', 'fix', 'crack', 'free'].includes(s.t)) { await js(`document.querySelector('#in').value=${JSON.stringify(wrong ? 'weiß nicht' : s.ans?.[0] ?? s.model[0])}`); return js(`document.querySelector('.act .btn').click()`); }
}
try {
  await b.size(390, 844, 1); await b.scheme('light'); await b.goto('german/'); await b.sleep(900); await see('The very first start');
  for (const u of units) for (const part of [...u.lessons, { ...u.check, id: 'check' }]) {
    await go(part.id === 'check' ? '#/check' : `#/lesson/${part.id}`); let tasks = 0; const again = [];
    for (const [i, s] of part.steps.entries()) {
      await b.sleep(60); await see(`${part.title}, step ${i + 1} of ${part.steps.length} (${s.t}${s.id ? ` ${s.id}` : ''})`);
      if (!['rule', 'word', 'talk'].includes(s.t)) { const wrong = ++tasks % 7 === 3 && s.t !== 'look' && s.t !== 'free'; await answer(s, wrong); if (part.id !== 'check' && (await js(`Boolean(document.querySelector('.panel.no'))`))) again.push(s); await see(`… after ${s.t === 'look' ? 'going on' : wrong ? 'a WRONG answer' : 'a right answer'}`, wrong || tasks % 6 === 1); }
      await js(`document.querySelector('.act .btn').click()`); await b.sleep(40);
    }
    for (const [i, s] of again.entries()) { await see('A task that went wrong comes back', i === 0); await answer(s, false); await js(`document.querySelector('.act .btn').click()`); await b.sleep(40); }
    await see(`The end of: ${part.title}`);
  }
  await go('#/'); await see('The start page when everything is done');
  await js(`(()=>{const s=JSON.parse(localStorage['german.v1']);for(const c of Object.values(s.cards))c.due-=864e5;localStorage['german.v1']=JSON.stringify(s)})()`); await b.cdp('Page.reload'); await b.sleep(700); await go('#/review');
  for (let i = 0; i < 4; i++) { await see(`Review the next day, card ${i + 1}`); if (await js(`Boolean(document.querySelector('.opt'))`)) await js(`document.querySelector('.opt[data-v="0"]').click()`); else if (await js(`Boolean(document.querySelector('#in'))`)) { await js(`document.querySelector('#in').value='weiß nicht'`); await js(`document.querySelector('.act .btn').click()`); } else break; await js(`document.querySelector('.act .btn').click()`); await b.sleep(50); }
  for (const r of ['unit', 'words', 'word/wohnen', 'story', 'game', 'time/10', 'time/60', 'more']) { await go(`#/${r}`); await see(`Page: ${r}`); }
  await go('#/time/30'); await js(`document.querySelectorAll('.segment button')[1].click()`); await see('30 minutes, something to watch');
  await b.scheme('dark'); for (const r of ['', 'word/apfel', 'unit', 'time/30']) { await go(`#/${r}`); await see(`Dark: ${r || 'start page'}`); }
  await b.cdp('Page.navigate', { url: 'about:blank' }); await b.size(1360, 1000, 1);
  for (let i = 0; i < shots.length; i += 8) {
    const html = shots.slice(i, i + 8).map((s, k) => `<figure style="margin:0;width:330px"><figcaption style="font:600 13px sans-serif;height:36px;overflow:hidden">${i + k + 1}. ${s.title.replace(/</g, '&lt;')}</figcaption><img src="data:image/jpeg;base64,${s.png}" style="width:330px;border:1px solid #888"></figure>`).join('');
    await js(`document.body.style='margin:0;background:#fff';document.body.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:8px;padding:4px;width:1348px">'+${JSON.stringify(html)}+'</div>';0`); await b.sleep(250);
    const h = (await b.cdp('Page.getLayoutMetrics')).cssContentSize.height; writeFileSync(`${out}/sheet-${String(i / 8 + 1).padStart(2, '0')}.jpg`, Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1360, height: h, scale: 1 } })).data, 'base64'));
  }
  // Numbers: how often is each taught word met again, and what does a lesson consist of?
  const num = ['How often each word is met inside the unit after its own card (in German that the learner reads, hears or writes)'];
  for (const u of units) {
    const steps = [...u.lessons, u.check].flatMap((l) => l.steps.map((s) => ({ ...s, l: l.title })));
    const german = (s) => [...(s.lines ?? []).map((l) => (s.t === 'talk' ? l[1] : l[0])), s.hear, s.full, ...(s.ans ? [s.ans[0]] : []), ...(s.t === 'free' ? s.model : []), ...(s.t === 'box' ? [words.find((w) => w.id === s.w).de] : []), ...(s.t === 'word' ? [words.find((w) => w.id === s.id).ex?.[0]] : [])].filter(Boolean).join(' ');
    for (const s of steps.filter((x) => x.t === 'word')) { const w = words.find((x) => x.id === s.id), at = steps.indexOf(s), forms = new Set([core.bare(w.de), ...(w.forms ?? '').split(', ').map((f) => f.split(' ').at(-1))].filter(Boolean).map(core.plain)); const n = steps.slice(at + 1).filter((x) => ` ${core.plain(german(x))} `.split(' ').some((t) => forms.has(t)) || (w.de.includes(' ') && core.plain(german(x)).includes(core.plain(w.de)))).length; num.push(`${String(n).padStart(3)}  ${w.de}  (${s.l})`); }
    num.push('', 'What each part consists of'); for (const l of [...u.lessons, u.check]) { const c = {}; for (const s of l.steps) c[s.t] = (c[s.t] ?? 0) + 1; num.push(`${l.title}: ${l.steps.length} steps: ${Object.entries(c).map(([k, v]) => `${v} ${k}`).join(', ')}`); }
  }
  writeFileSync(`${out}/numbers.txt`, num.join('\n')); writeFileSync(`${out}/walk.txt`, `${shots.length} pictures, eight to a sheet: picture n is on sheet ceil(n/8).\n${log.join('\n')}\n`);
  console.log(shots.length, 'pictures', b.errors.length, 'errors');
} catch (e) { console.error(e); process.exitCode = 1; } finally { await b.close(); }
