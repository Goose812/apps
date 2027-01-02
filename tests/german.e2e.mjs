// Plays unit 1 from start to end in a real Chrome: node tests/german.e2e.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { open } from './browser.mjs';
import * as core from '../docs/german/core.js';
const json = (f) => JSON.parse(readFileSync(new URL(`../docs/german/${f}`, import.meta.url))), unit = json('course/a1-01.json'), { words, crack } = json('words.json');
const b = await open();
const state = () => b.js(`JSON.parse(localStorage['german.v1'] ?? '{}')`), go = async (h) => { await b.js(`location.hash='${h}'`); await b.sleep(120); };
const main = (text) => b.click('.act .btn', text);
async function build(s, answer) {
  for (const w of core.plain(answer).split(' ')) await b.js(`[...document.querySelectorAll('.pool .tile')].find((e) => !e.disabled && e.textContent.toLowerCase() === ${JSON.stringify(w)}).click()`);
  await main('Check');
}
/** Does one step; `wrong` answers it wrongly. */
async function play(s, wrong = false) {
  const on = await b.js(`document.querySelector('[data-step]')?.dataset.step`); assert.equal(on, s.t, `expected ${s.id ?? s.t} ${s.title ?? ''}`);
  if (s.t === 'look') await main('Continue');
  if (s.t === 'pick') await b.js(`document.querySelector('.opt[data-v="${wrong ? 1 : 0}"]').click()`);
  if (s.t === 'box') { const a = core.article(words.find((w) => w.id === s.w).de); await b.js(`document.querySelector('.opt[data-v="${wrong ? (a === 'der' ? 'die' : 'der') : a}"]').click()`); }
  if (s.t === 'build') await build(s, s.ans[0]);
  if (['type', 'hear', 'fix', 'crack', 'write'].includes(s.t)) { await b.type('#in', wrong ? 'quatsch mit soße' : s.ans[0]); await main('Check'); }
  if (s.t === 'free') { await b.type('#in', 'Hallo'); await main('Compare'); }
  if (!['look', 'rule', 'word', 'talk', 'free'].includes(s.t)) assert.equal(await b.js(`document.querySelector('.panel').classList.contains('ok')`), !wrong, `${s.id} got the wrong verdict`);
  assert.ok(await b.js(`document.documentElement.scrollWidth <= innerWidth`), `${s.id ?? s.title}: wider than the phone`);
  await b.js(`document.querySelector('.act .btn').click()`); await b.sleep(40);
}
try {
  await b.size(360, 700, 1); await b.goto('german/'); await b.sleep(700);
  for (const [n, l] of unit.lessons.entries()) {
    await go(`#/lesson/${l.id}`); const miss = l.steps.find((s) => s.t === 'pick');
    for (const [i, s] of l.steps.entries()) {
      if (n === 0 && i === 6) { await b.cdp('Page.reload'); await b.sleep(600); } // closing the app in the middle loses nothing
      await play(s, n === 0 && s === miss);
    }
    if (n === 0) await play(miss); // what went wrong comes back once at the end
    assert.match(await b.text(), /Done/); assert.ok((await state()).done[`a1-01/${l.id}`]);
  }
  await go('#/check'); for (const s of unit.check.steps) await play(s, s.t === 'box');
  const st = await state(); assert.equal(st.can.order, true); assert.equal(st.can.nouns, false); assert.match(await b.text(), /Look again at lesson 4/);
  assert.equal(Object.keys(st.cards).length, unit.lessons.flatMap((l) => l.steps).filter((s) => s.t === 'word' || s.keep).length);
  console.log('unit 1 played through,', Object.keys(st.cards).length, 'cards made');

  await go('#/'); await go('#/review'); assert.match(await b.text(), /Nothing to review/);
  await b.js(`(()=>{const s=JSON.parse(localStorage['german.v1']);for(const c of Object.values(s.cards))c.due-=864e5;localStorage['german.v1']=JSON.stringify(s)})()`); await b.cdp('Page.reload'); await b.sleep(600); await go('#/');
  assert.match(await b.text(), /20 words/); await go('#/review');
  for (let i = 0; i < 20; i++) {
    const t = await b.js(`document.querySelector('[data-step]').dataset.step`), asked = await b.js(`document.querySelector('.step').innerText`);
    if (t === 'pick') await b.js(`document.querySelector('.opt[data-v="0"]').click()`); else {
      const s = t === 'write' ? { ans: [words.find((w) => asked.includes([w.sv, w.en].filter(Boolean).join(' · '))).de] } : core.tasksOf(unit).filter((x) => x.keep && asked.includes(x.src))[0];
      if (t === 'build') await build(s, s.ans[0]); else { await b.type('#in', s.ans[0]); await main('Check'); }
    }
    assert.ok(await b.js(`Boolean(document.querySelector('.panel.ok'))`), `review ${t}: ${asked}`); await b.js(`document.querySelector('.act .btn').click()`); await b.sleep(40);
  }
  assert.match(await b.text(), /All 20 right away/); console.log('review done');

  await go('#/game'); await b.click('.btn', 'Start');
  for (let i = 0; i < 8; i++) { const en = await b.js(`document.querySelectorAll('.rows dd')[document.querySelectorAll('.rows dd').length-1].textContent`), sv = await b.js(`document.querySelectorAll('.rows dd').length > 1 ? document.querySelector('.rows dd').textContent : ''`); const w = crack.find((x) => x.en === en && (x.sv ?? '') === sv); await b.type('#in', core.bare(w.de)); await main('Check'); assert.ok(await b.js(`Boolean(document.querySelector('.panel.ok'))`), w.de); await b.js(`document.querySelector('.act .btn').click()`); await b.sleep(40); }
  assert.match(await b.text(), /Cracked 8 of 8/);

  for (const r of ['', 'unit', 'words', 'word/apfel', 'story', 'time/10', 'time/60', 'more', 'install', 'nonsense']) { await go(`#/${r}`); assert.ok((await b.text()).trim().length > 20, r); assert.ok(await b.js(`document.documentElement.scrollWidth <= innerWidth`), `${r}: wider than the phone`); }
  await go('#/time/30'); await b.click('.segment button', 'Watch'); const one = await b.text(); await b.click('.link', 'Show me others'); assert.notEqual(await b.text(), one);

  // Without internet, after one visit.
  for (let i = 0; i < 40 && !(await b.js(`(async()=>{const k=(await caches.keys()).find((x)=>x.startsWith('germansound'));return k?(await(await caches.open(k)).keys()).length>=150:false})()`)); i++) await b.sleep(500);
  await b.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); await go('#/'); await b.cdp('Page.reload'); await b.sleep(900); assert.match(await b.text(), /Guten/);
  const heard = (await b.cdp('Runtime.evaluate', { userGesture: true, awaitPromise: true, returnByValue: true, expression: `new Promise((ok) => { const a = new Audio('sound/das-haus-ist-gross.mp3'); a.muted = true; a.onended = () => ok('played'); a.onerror = () => ok('no sound'); a.play().catch((e) => ok(e.name)); setTimeout(() => ok('too slow'), 6000); })` })).result.value; assert.equal(heard, 'played', 'sound without internet');
  await b.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await b.goto('german/read.html'); await b.sleep(600); await b.click('button[data-i]', 'Klingt komisch'); await b.type('.odd:not([hidden]) textarea', 'So sagt das keiner'); await b.cdp('Page.reload'); await b.sleep(600); assert.equal(await b.js(`document.querySelector('.odd:not([hidden]) textarea').value`), 'So sagt das keiner');
  const errors = b.errors.filter((e) => !/INTERNET_DISCONNECTED|Failed to fetch/.test(e)); assert.deepEqual(errors, []);
  console.log('all good');
} catch (e) { console.log((await b.text().catch(() => '')).slice(0, 300)); console.error(e); process.exitCode = 1; } finally { await b.close(); }
