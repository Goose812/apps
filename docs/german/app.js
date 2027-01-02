import { setTheme, onSystemTheme } from '../shared/theme.js';
import { art } from './art.js';
import { texts } from './text.js';
import * as core from './core.js';
import { load, save as store, onOutsideChange, keep } from './store.js';

const T = texts.en, $ = (s) => document.querySelector(s);
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => (v instanceof Html ? v.s : Array.isArray(v) ? v.map(esc).join('') : v === false || v == null ? '' : String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`));
const h = (s, ...v) => new Html(s.reduce((a, x, i) => a + esc(v[i - 1]) + x));
/** **bold** and *italic* in our own texts. */
const md = (s) => new Html(esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>'));
const t = (k, v) => md(fill(T[k], v));
const pic = (k) => new Html(art[k]);

const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
let S = load(), unit, lists, links, people = {}, run = null, heard = '', installEvent, toastTimer, version = '';
const now = () => Date.now();
const save = () => { if (!store(S)) toast(T.full); };
const word = (id) => lists.words.find((w) => w.id === id) ?? lists.crack.find((w) => w.id === id);
const task = (id) => core.tasksOf(unit).find((x) => `t:${unit.id}:${x.id}` === id);
const key = (x) => `t:${unit.id}:${x.id}`;
const isDone = (k) => Boolean(S.done[`${unit.id}/${k}`]);
const at = () => unit.lessons.findIndex((l) => !isDone(l.id)) + 1 || unit.lessons.length;
const dueNow = () => core.due(S.cards, now()).filter((id) => word(id) || task(id));
let capitals, forms, voices;

/* ── Sound: one player for everything, since phones want a tap before the first sound. Tap again for slower ── */
const player = new Audio(); let last = '', slow = false;
/** The computer voice is weakest on short words, so those come from a real person when there is one. Nouns don't: the recordings lack der, die, das. */
const byPerson = (text) => !core.article(text) && people[core.soundName(text)];
function play(text, again = false) {
  slow = again && last === text && !slow; last = text;
  player.src = `sound/${text.startsWith('p-') ? text : byPerson(text) ? `p-${core.soundName(text)}` : core.soundName(text)}.mp3`; player.playbackRate = slow ? .72 : 1; player.preservesPitch = true;
  player.play().catch((e) => { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') toast(T.noSound); });
}
const speaker = (text, cls = '') => h`<button class="say ${cls}" data-a="say" data-v="${text}" aria-label="${fill(T.hear, { w: text })}">${pic('sound')}</button>`;
function toast(text) { const e = $('#toast'); e.textContent = text; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 3500); }
/** Fetches the unit's sound once, quietly, so it also works without internet. */
async function fetchSound() {
  if (!('caches' in window) || !navigator.serviceWorker?.controller) return;
  const names = [...core.spoken(unit, lists).map(core.soundName), ...Object.keys(people).map((k) => `p-${k}`)];
  const key2 = (await caches.keys()).find((k) => k.startsWith('germansound-')), saved = key2 ? (await (await caches.open(key2)).keys()).length : 0;
  if (saved >= names.length) return;
  for (let i = 0; i < names.length; i += 6) await Promise.all(names.slice(i, i + 6).map((n) => fetch(`sound/${n}.mp3`).catch(() => {})));
}

/* ── Pieces ── */
const top = (back, title, right = '') => h`<div class="top"><a class="icon" href="${back}" aria-label="${T.back}">${pic('back')}</a><div class="grow"><p>${title}</p></div>${right}</div>`;
const sex = (de) => { const a = core.article(de); return a && h`<span class="sex ${a}">${pic(a)}</span>`; };
const marked = (s) => new Html(esc(s).replace(/\[(.+?)\]/g, '<b>$1</b>'));
const src = (list) => list && h`<p class="src">${T.source} ${list.map(([n, u]) => h`<a href="${u}" target="_blank" rel="noopener">${n}</a> `)}</p>`;
const table = (rows) => h`<table><tr>${rows[0].map((c) => h`<th>${md(c)}</th>`)}</tr>${rows.slice(1).map((r) => h`<tr>${r.map((c) => h`<td>${md(c)}</td>`)}</tr>`)}</table>`;
const sentence = ([lang, words, bad]) => h`<div class="sent ${bad ? 'bad' : ''}"><span>${lang}<em>${bad}</em></span><div class="boards roll">${words.map((w) => h`<span class="plank ${w[0] === '*' ? 'keg' : ''}">${w.replace('*', '')}</span>`)}</div></div>`;
const gnome = (text) => text && h`<div class="help">${pic('gnome')}<p>${md(text)}</p></div>`;
const line = (de, other, open) => h`<div class="line">${speaker(de)}<button class="t" data-a="open" aria-expanded="${String(Boolean(open))}"><span class="de" lang="de">${de}</span><small ${open ? '' : new Html('hidden')}>${other}</small></button></div>`;

function card(w, full = false) {
  const a = core.article(w.de), cmp = w.cmp, name = [T.sv, T.en, T.de, T.koeln], order = cmp?.[3] ? [0, 1, 3, 2] : [0, 1, 2], voice = core.soundName(w.de);
  return h`<div class="card">${w.pic ? h`<div class="pic">${pic(w.pic)}</div>` : h`<div class="pic small">${pic(['flower', 'flower2', 'flower3'][w.id.length % 3])}</div>`}
    <div class="word">${speaker(w.de)}<div class="got ${w.de.length > 11 ? 'long' : ''}" lang="de">${a ? h`<span>${a}</span> ${core.bare(w.de)}` : w.de}</div></div>
    ${w.pl && h`<p><i>${fill(T.two, { p: w.pl })}</i></p>`}${w.forms && h`<p lang="de">${w.forms}</p>`}</div>
    <dl class="rows">${cmp ? order.filter((i) => cmp[i] !== '–').map((i) => h`<dt>${name[i]}</dt><dd>${marked(cmp[i])}</dd>`)
      : h`<dt>${T.sv}</dt><dd class="small">${w.sv || '–'}</dd><dt>${T.en}</dt><dd class="small">${w.en}</dd><dt>${T.de}</dt><dd class="small" lang="de">${sex(w.de)}${w.de}</dd>`}
      ${cmp && a && h`<dt></dt><dd class="small" lang="de">${sex(w.de)}${w.de}</dd>`}</dl>
    ${cmp && (w.sv && !loosely(cmp[0], w.sv)) && h`<p class="c">${w.sv} · ${w.en}</p>`}
    ${w.note && h`<p>${md(w.note)}</p>`}${w.say && full && h`<p>${md(w.say)}</p>`}
    ${w.ex && line(w.ex[0], `${w.ex[1]} ${w.ex[2]}`, full)}
    ${full && people[voice] && h`${a && h`<button class="link" data-a="say" data-v="p-${voice}">${T.person}</button>`}<p class="note">${T.recording} ${credit(people[voice])}</p>`}`;
}
const credit = (p) => h`<a href="${p.page}" target="_blank" rel="noopener"><u>${p.by}</u></a> (<a href="${p.licenceUrl}" target="_blank" rel="noopener"><u>${p.licence}</u></a>)`;
const loosely = (c, sv) => c.replace(/[[\]]/g, '') === sv;

/* ── Screens ── */
function home() {
  const hour = new Date().getHours(), hello = hour < 4 || hour >= 18 ? T.evening : hour < 11 ? T.morning : T.day;
  const n = at(), l = unit.lessons[n - 1], all = unit.lessons.every((x) => isDone(x.id)), d = Math.min(dueNow().length, core.MOST);
  const go = all ? (isDone('check') ? { t: T.all } : { href: '#/check', t: T.check, s: fill(T.minutes, { n: unit.check.min }) }) : { href: `#/lesson/${l.id}`, t: l.title, s: `${S.at[l.id] ? T.continue : fill(T.lesson, { n })}, ${fill(T.minutes, { n: l.min })}` };
  const fresh = S.fresh; if (fresh) { delete S.fresh; save(); }
  return h`<main class="home"><div class="scene">${pic('scene')}</div><h1 lang="de">${hello}</h1>
    <nav class="hops" aria-label="${T.lessons}"><span class="vine">${pic('vine')}</span>${[...unit.lessons, unit.check].map((x, i) => { const ok = isDone(x.id); return h`${i > 0 && h`<span class="leaf">${pic('leaf')}</span>`}<a class="${ok ? '' : 'green'} ${fresh === x.id ? 'ripe' : ''}" href="${x.id === 'check' ? '#/check' : `#/lesson/${x.id}`}" aria-label="${x.title}${ok ? `, ${T.done}` : ''}">${pic('hop')}</a>`; })}</nav>
    ${go.t === T.all ? h`<a class="btn next" href="#/unit">${pic('flower3')}<span>${T.all}</span><small>${T.lessons}</small>${pic('flower3')}</a>` : h`<a class="btn next" href="${go.href}">${pic('flower3')}<span>${go.t}</span><small>${go.s}</small>${pic('flower3')}</a>`}
    <div class="two"><a href="#/review"><strong>${T.review}</strong><small>${d ? fill(T.reviewSome, { n: d, m: core.minutes(d) }) : T.reviewNone}</small></a>
      <a href="#/story"><strong>${T.stories}</strong><small>${isDone('story') ? T.storyRead : T.storyNew}</small></a></div>
    <p><b>${T.howLong}</b></p><div class="caps">${[10, 20, 30, 60].map((m) => h`<a class="cap" href="#/time/${m}" aria-label="${m} min">${pic('cap')}${m}</a>`)}</div>
    <nav class="foot"><a class="link" href="#/unit">${T.lessons}</a><a class="link" href="#/words">${T.words}</a><a class="link" href="#/game">${T.game}</a><a class="link" href="#/more">${T.more}</a></nav></main>`;
}

const canList = () => h`<ul class="ups">${Object.entries(unit.can).map(([k, [text, n]]) => h`<li class="${S.can[k] ? '' : 'open'}">${S.can[k] ? pic('ok') : pic(k in S.can ? 'no' : 'leaf')}<span>${text}${k in S.can && !S.can[k] && h`<br><a href="#/lesson/${n}">${fill(T.canOpen, { n })}</a>`}</span></li>`)}</ul>`;
function unitScreen() {
  const item = (x, href, small) => h`<li><a class="item" href="${href}"><span class="hop ${isDone(x.id === 's1' ? 'story' : x.id) ? '' : 'green'}">${pic('hop')}</span><span><strong>${x.title}</strong><small>${small}</small></span></a></li>`;
  return h`${top('#/', fill(T.unit, { t: unit.title }))}<main class="unit"><ul class="list">${unit.lessons.map((l, i) => item(l, `#/lesson/${l.id}`, `${fill(T.lesson, { n: i + 1 })}, ${fill(T.minutes, { n: l.min })}`))}
    ${item(unit.check, '#/check', fill(T.minutes, { n: unit.check.min }))}${item(unit.story, '#/story', `${T.stories}, ${fill(T.minutes, { n: unit.story.min })}`)}</ul>
    <h2>${T.canTitle}</h2>${!Object.keys(S.can).length && h`<p class="note">${T.canNew}</p>`}${canList()}${!unit.read && h`<p class="note gap">${T.notRead}</p>`}</main>`;
}

/* ── Playing through steps: lessons, the check, review and the game ── */
function begin(kind, id, steps, from = 0) { run = { kind, id, steps, i: Math.min(from, steps.length - 1), again: [], wrong: new Set(), asked: 0, met: 0, state: {}, can: {} }; }
const step = () => run.steps[run.i];
const seeded = (id) => { let x = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; };
/** A word from the review box as a task. */
function fromCard(id) {
  const c = S.cards[id], w = word(id);
  if (!w) return { ...task(id), card: id };
  let how = core.ask(c); if (how === 'see' && id.startsWith('c-')) how = 'write';
  const mean = (x) => [x.sv, x.en].filter(Boolean).join(' · ');
  if (how === 'write') return { id, card: id, t: 'write', w, ans: [w.de], sv: w.sv, en: w.en };
  return { id, card: id, t: 'pick', w, hear: how === 'hear' ? w.de : undefined, show: how === 'see' ? w.de : undefined, q: how === 'hear' ? T.whatHeard : T.meaning, opts: [[mean(w)], ...core.choices(w, lists.words, Math.random).map((x) => [mean(x), `That's *${x.de}*.`])] };
}

const isTask = (s) => Boolean(s.ans || s.opts || s.t === 'box' || s.t === 'free');
const views = {
  look: (s) => h`<p class="q">${md(s.ask)}</p><div>${s.lines.map(([de, sv, en]) => line(de, `${sv} ${en}`))}</div>${run.state.more ? h`<div class="panel">${pic('flower')}<p>${md(s.say)}</p></div>` : ''}`,
  rule: (s) => h`${s.rows && h`<div class="garland">${pic('garland')}</div>`}<p class="label">${s.half ? T.label_half : T[`label_${s.label}`]}</p><h1>${md(s.title)}</h1>${s.rows?.map(sentence)}${s.table && s.label !== 'both' && table(s.table)}
    ${s.say.map((p) => h`<p>${md(p)}</p>`)}${s.table && s.label === 'both' && table(s.table)}${gnome(s.gnome)}${src(s.src)}`,
  word: (s) => card(word(s.id)),
  talk: (s) => h`<h1>${s.title}</h1><p>${md(s.intro)}</p><div class="talk">${s.lines.map(([who, de, en], i) => h`<div class="bubble ${i % 2 ? 'b' : ''}"><strong>${who}</strong>${line(de, en)}</div>`)}</div>`,
  pick: (s) => h`${s.hear && speaker(s.hear, 'big')}${s.show && h`<p class="de c" lang="de">${s.w ? speaker(s.show) : ''}${s.show}</p>`}<p class="q ${s.show || s.hear ? 'c' : ''}">${md(s.q)}</p>
    <div class="opts">${run.state.order.map((i) => { const a = run.state.answer; return h`<button class="opt ${a && i === 0 ? 'right' : a && a.i === i ? 'wrong' : ''}" data-a="pick" data-v="${i}" ${a ? new Html('disabled') : ''}>${s.opts[i][0]}${a && i === 0 ? pic('ok') : a && a.i === i ? pic('no') : ''}</button>`; })}</div>`,
  box: (s) => { const w = word(s.w), a = run.state.answer, right = core.article(w.de); return h`<div class="card">${w.pic ? h`<div class="pic">${pic(w.pic)}</div>` : ''}<p class="got" lang="de">${a ? w.de : core.bare(w.de)}</p><p>${w.sv} · ${w.en}</p></div><p class="q c">${T.whichBox}</p>
    <div class="boxes">${['der', 'die', 'das'].map((x) => h`<button class="opt ${a && x === right ? 'right' : a?.i === x ? 'wrong' : ''}" data-a="box" data-v="${x}" ${a ? new Html('disabled') : ''}><span class="sex ${x}">${pic(x)}</span>${x}</button>`)}</div>`; },
  build: (s) => { const st = run.state; return h`<p>${T[`say_${s.from}`]}</p><p class="q">${md(s.src)}</p><div class="out" aria-live="polite">${st.picked.map((i) => h`<button class="tile" data-a="unpick" data-v="${i}" lang="de">${st.tiles[i]}</button>`)}</div>
    <div class="pool">${st.answer ? '' : st.tiles.map((w, i) => h`<button class="tile" data-a="tile" data-v="${i}" lang="de" ${st.picked.includes(i) ? new Html('disabled') : ''}>${w}</button>`)}</div>`; },
  type: (s) => h`<p>${T[`say_${s.from}`]}</p><p class="q">${md(s.src)}</p>${field()}`,
  write: (s) => h`<p>${T.inGerman}</p><p class="q">${[s.sv, s.en].filter(Boolean).join(' · ')}</p>${field()}`,
  hear: (s) => h`<p class="q c">${T.hearIt}</p>${speaker(s.ans[0], 'big')}${field()}`,
  fix: (s) => h`<p>${T.fixIt}</p><p class="de" lang="de">${s.bad}</p><p><i>${s.en}</i></p>${field()}`,
  crack: (s) => h`<p class="c">${T.crackIt}</p><dl class="rows">${s.sv && h`<dt>${T.sv}</dt><dd>${s.sv}</dd>`}<dt>${T.en}</dt><dd>${s.en}</dd></dl>${run.state.hint && h`<p class="de c">${run.state.hint}</p>`}${field()}`,
  free: (s) => h`<p class="q">${md(s.q)}</p><textarea id="in" lang="de" aria-label="${T.write}" placeholder="${T.write}" autocapitalize="sentences" autocorrect="off" spellcheck="false">${run.state.text ?? ''}</textarea>${run.state.answer ? '' : keys()}
    ${run.state.answer && h`<div><p><b>${T.example}</b></p>${s.model.map((m) => line(m, ''))}<p class="gap">${md(s.say)}</p></div>`}`,
};
const keys = () => h`<div class="keys">${['ä', 'ö', 'ü', 'ß'].map((k) => h`<button class="tile" data-a="key" data-v="${k}">${k}</button>`)}</div>`;
const field = () => h`<div><input id="in" lang="de" aria-label="${T.write}" placeholder="${T.write}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" value="${run.state.text ?? ''}" ${run.state.answer ? new Html('readonly') : ''}>${run.state.answer ? '' : keys()}</div>`;

/** A single word is said with its article: Schiff → das Schiff. */
const aloud = (x) => (x.includes(' ') ? x : [...lists.words, ...lists.crack].find((w) => core.bare(w.de) === x)?.de ?? x);
/** Gets a step ready the first time it's shown. */
function ready(s) {
  const st = run.state; if (st.ready) return; st.ready = true;
  if (s.opts) st.order = core.shuffle(s.opts.map((_, i) => i));
  if (s.t === 'build') { st.tiles = core.tiles(s, capitals, seeded(s.id + run.again.length)); st.picked = []; }
  const first = s.hear ?? (s.t === 'hear' ? s.ans[0] : s.t === 'word' ? word(s.id).de : s.t === 'pick' && s.w && s.show ? s.show : null);
  if (first) setTimeout(() => { if (run && step() === s) play(first); }, 250);
}
function panel(s) {
  const a = run.state.answer; if (!a || s.t === 'free') return '';
  const right = (s.ans && aloud(s.ans[0])) ?? s.full ?? (s.t === 'box' ? word(s.w).de : s.w?.de), show = right && (!a.ok || s.t === 'hear' || s.full || s.t === 'crack' || s.t === 'write');
  return h`<div class="panel ${a.ok ? 'ok' : 'no'}" role="status">${pic(a.ok ? 'ok' : 'no')}<div><p><strong>${a.ok ? T.right[run.asked % T.right.length] : T.wrong}</strong> ${md(a.ok ? a.note ?? '' : a.why ?? '')}</p>
    ${show && h`<div class="line">${speaker(right)}<span class="de" lang="de">${right}</span></div>`}${s.say && (a.ok || !a.why) && h`<p>${md(s.say)}</p>`}
    ${a.sure === false && h`<button class="link" data-a="mine">${T.alsoRight}</button>`}</div></div>`;
}
function stepScreen() {
  const s = step(); ready(s);
  const st = run.state, waiting = isTask(s) && !st.answer, title = { lesson: () => unit.lessons.find((l) => l.id === run.id).title, check: () => T.check, review: () => T.review, game: () => T.game }[run.kind]();
  const button = !waiting ? (s.t === 'look' && !st.more ? h`<button class="btn wide" data-a="more">${T.continue}</button>` : h`<button class="btn wide" data-a="next">${s.t === 'word' ? T.next : T.continue}</button>`)
    : s.t === 'free' ? h`<button class="btn wide" data-a="compare">${T.compare}</button>` : ['pick', 'box'].includes(s.t) ? '' : h`<button class="btn wide" data-a="check">${T.checkIt}</button>${s.t === 'crack' && !st.hint && h`<p class="c"><button class="link" data-a="hint">${T.hint}</button></p>`}`;
  return h`<div class="top"><a class="icon" href="#/" aria-label="${T.close}">${pic('close')}</a><div class="grow"><div class="bar" role="progressbar" aria-label="${title}" aria-valuenow="${run.i}" aria-valuemax="${run.steps.length}"><i></i></div></div></div>
    <main><div class="step" data-step="${s.t}">${run.again.length > 0 && run.i === run.steps.length - run.again.length && h`<p class="label">${T.again}</p>`}${views[s.t](s)}</div><div class="act">${panel(s)}${st.near && !st.answer && h`<div class="panel no" role="status">${pic('no')}<p>${md(st.near)} ${T.tryAgain}</p></div>`}${button}</div>
    ${isTask(s) && st.answer && h`<p class="c"><button class="link" data-a="report">${T.wrongHere}</button></p>`}</main>`;
}

function answered(ok, more = {}) {
  const s = step(), st = run.state, retry = run.again.includes(s); st.answer = { ok, ...more }; run.asked++;
  if (!ok) { run.wrong.add(s); }
  if (run.kind === 'check') (run.can[s.can] ??= []).push(ok);
  if (!retry && s.card) { S.cards[s.card] = core.answerCard(S.cards[s.card], ok ? (more.note || st.near ? 'hard' : 'right') : 'wrong', now()); save(); }
  if (!retry && run.kind === 'game' && !ok && !S.cards[s.id]) { S.cards[s.id] = core.newCard(now()); save(); }
  if (!ok && !retry && run.kind !== 'check' && run.kind !== 'game') { run.again.push({ ...s, card: undefined, was: s }); run.steps.push(run.again.at(-1)); if (run.kind === 'lesson') redo(); }
  const sound = (s.ans && aloud(s.ans[0])) ?? s.full ?? (s.t === 'box' ? word(s.w).de : null); if (sound && !(s.t === 'hear' && ok)) play(sound);
  render(); $('.panel')?.scrollIntoView({ block: 'nearest' });
}
const redo = () => { (S.redo ??= {})[run.id] = run.again.map((x) => x.id); save(); };
function next() {
  const s = step();
  if (run.kind === 'lesson' && !run.again.includes(s)) {
    const id = s.t === 'word' ? s.id : s.keep ? key(s) : null;
    if (id && !S.cards[id]) { S.cards[id] = core.newCard(now()); if (s.t === 'word') run.met++; }
    S.at[run.id] = run.i + 1;
  }
  if (run.i + 1 >= run.steps.length) return finish();
  run.i++; run.state = {}; save(); render(); scrollTo(0, 0);
}
function finish() {
  const k = run.kind, n = run.steps.length - run.again.length;
  if (k === 'lesson' || k === 'check') { const id = k === 'check' ? 'check' : run.id; if (!isDone(id)) S.fresh = id; S.done[`${unit.id}/${id}`] = now(); delete S.at[run.id]; if (S.redo) delete S.redo[run.id]; }
  if (k === 'check') for (const [c, r] of Object.entries(run.can)) S.can[c] = r.every(Boolean);
  save(); keep();
  run.end = { n, wrong: [...run.wrong].filter((s) => !run.again.includes(s)) }; render(); scrollTo(0, 0);
}
function endScreen() {
  const { n, wrong } = run.end, k = run.kind, tomorrow = core.due(S.cards, now() + 864e5).length, more = (title, body, buttons) => h`${top('#/', '')}<main class="step"><div class="garland">${pic('garland')}</div><h1>${title}</h1>${body}<div class="stack gap">${buttons}</div></main>`;
  if (k === 'lesson') {
    const i = unit.lessons.findIndex((l) => l.id === run.id), l = unit.lessons[i], nx = unit.lessons[i + 1] ?? unit.check;
    return more(T.done, h`<p class="c">${md(l.done)}</p>${run.met > 0 && h`<p class="c">${fill(T.doneNew, { n: run.met })} ${fill(T.doneReview, { m: core.minutes(Math.min(tomorrow, core.MOST)) })}</p>`}`,
      h`<a class="btn wide" href="${nx === unit.check ? '#/check' : `#/lesson/${nx.id}`}">${nx.title}</a>${!isDone('story') && h`<a class="btn outline wide gap" href="#/story">${unit.story.title}</a>`}<p class="gap"><b>${T.watch}</b></p><ul class="list">${l.more.map((id) => tip(links.find((x) => x.id === id)))}</ul><a class="link gap" href="#/">${T.home}</a>`);
  }
  if (k === 'check') return more(T.checkDone, h`<p class="c">${Object.values(S.can).every(Boolean) ? T.checkAll : T.checkSome}</p>${canList()}`, h`<a class="btn wide" href="#/">${T.continue}</a>`);
  if (k === 'game') return more(T.game, h`<p class="c">${fill(T.gameLine, { r: n - wrong.length, n })}</p>${wrong.length > 0 && h`<p>${T.gameMiss}</p><ul class="list">${wrong.map((s) => wordItem(word(s.id)))}</ul>`}`, h`<button class="btn wide" data-a="game">${T.gameAgain}</button><a class="link gap" href="#/">${T.home}</a>`);
  const left = dueNow().length;
  return more(T.reviewDone, h`<p class="c">${wrong.length ? fill(T.reviewLine, { r: n - wrong.length, n }) : fill(T.reviewAll, { n })}</p>${left > 0 && h`<p class="c">${fill(T.reviewMore, { n: left })}</p>`}`, h`<a class="btn wide" href="#/">${T.continue}</a>${left > 0 && h`<button class="link gap" data-a="review">${T.takeMore}</button>`}`);
}

function lesson(id) {
  const l = unit.lessons.find((x) => x.id === id); if (!l) return lost();
  if (!(run?.kind === 'lesson' && run.id === id)) {
    begin('lesson', id, [...l.steps], S.at[id] ?? 0);
    for (const x of S.redo?.[id] ?? []) { const was = l.steps.find((y) => y.id === x); if (was) run.again.push({ ...was, was }); } // went wrong before the app was closed
    run.steps.push(...run.again); if (run.again.length && S.at[id] >= l.steps.length) run.i = l.steps.length;
  }
  return run.end ? endScreen() : stepScreen();
}
function check() { if (run?.kind !== 'check') begin('check', 'check', [...unit.check.steps]); return run.end ? endScreen() : stepScreen(); }
function review() {
  if (run?.kind !== 'review') { const ids = core.shuffle(dueNow().slice(0, core.MOST)); if (!ids.length) return h`${top('#/', T.review)}<main class="step"><div class="garland">${pic('garland')}</div><h1>${T.reviewEmpty}</h1><p class="c">${T.reviewEmptyText}</p><a class="btn wide" href="#/">${T.continue}</a></main>`; begin('review', 'review', ids.map(fromCard)); }
  return run.end ? endScreen() : stepScreen();
}
function game() {
  if (run?.kind !== 'game') return h`${top('#/', '')}<main class="step"><div class="garland">${pic('garland')}</div><h1>${T.game}</h1><p>${T.gameIntro}</p>${table([[T.pattern, ''], ...Object.values(lists.patterns).map((p) => { const k = Object.keys(lists.patterns).find((x) => lists.patterns[x] === p), w = lists.crack.find((x) => x.p === k); return [`**${p}**`, `${w.en}, *${core.bare(w.de)}*`]; })])}<div class="act"><button class="btn wide" data-a="game">${T.start}</button></div></main>`;
  return run.end ? endScreen() : stepScreen();
}
/** Schiff → Sch _ _ _ */
const hintFor = (w) => { const n = /^sch/i.test(w) ? 3 : /^pf/i.test(w) ? 2 : 1; return w.slice(0, n) + ' _'.repeat(w.length - n); };
function startGame() {
  const known = new Set(Object.keys(S.cards)), pool = core.shuffle(lists.crack).sort((a, b) => known.has(a.id) - known.has(b.id)).slice(0, 8);
  begin('game', 'game', pool.map((w) => ({ id: w.id, t: 'crack', sv: w.sv, en: w.en, w, ans: [w.de, core.bare(w.de)], say: `${lists.patterns[w.p]}. ${w.say ?? ''}`.trim(), hint: hintFor(core.bare(w.de)) })));
  render(); scrollTo(0, 0);
}

function story() {
  const s = unit.story; if (!run || run.kind !== 'story') { run = { kind: 'story', state: {}, steps: [s.parts.find((p) => p.q).q], i: 0, again: [], wrong: new Set(), asked: 0 }; }
  const q = run.steps[0]; ready(q);
  return h`${top('#/', T.stories)}<main class="step"><div class="garland">${pic('garland')}</div><h1>${s.title}</h1>${s.parts.map((p) => (p.q ? h`${views.pick(q)}${panel(q)}` : h`${p.head && h`<h2>${p.head}</h2>`}${p.table && table(p.table)}${p.say.map((x) => h`<p>${md(x)}</p>`)}`))}
    ${src(s.src)}<a class="btn wide" href="#/" data-a="storyDone">${T.done}</a></main>`;
}

/* ── How long do you have? ── */
const tip = (l, min) => h`<li><a class="item" href="${l.url}" target="_blank" rel="noopener" data-a="opened" data-v="${l.id}"><span><strong>${l.title}</strong><small>${l.by}. ${l.about}</small><small>${l.part && min ? fill(T.partly, { n: min, m: l.min }) : fill(T.minutes, { n: l.min })} · ${fill(T.inLang, { l: l.in })}${l.se && ` · ${T.onlySweden}`}${l.why && ` · ${T[`why_${l.why}`]}`}</small></span></a>
  ${S.seen[l.id] && h`<div class="segment" role="group" aria-label="${T.wasIt}">${[['easy', T.easy], ['right', T.fits], ['hard', T.hard]].map(([v, n]) => h`<button data-a="rate" data-v="${v}" data-id="${l.id}" aria-pressed="${String(S.seen[l.id] === v)}">${n}</button>`)}</div>`}</li>`;
let want = 'any', skip = [];
function time(m) {
  const min = [10, 20, 30, 60].includes(+m) ? +m : 30, n = at(), tabs = [['any', T.anything], ['watch', T.watchIt], ['listen', T.listenIt]];
  let body;
  if (want === 'any') {
    const open = unit.lessons.filter((l) => !isDone(l.id)).map((l) => ({ id: l.id, title: l.title, min: l.min })), list = core.session({ min, dueCount: dueNow().length, lessons: open.length || isDone('check') ? open : [{ id: 'check', title: T.check, min: unit.check.min }], story: !isDone('story') && { title: unit.story.title, min: unit.story.min }, links, at: n, seen: S.seen });
    const row = (href, name, small) => h`<li><a class="item" href="${href}"><span><strong>${name}</strong><small>${small}</small></span></a></li>`;
    body = list.length ? h`<p>${fill(T.planned, { n: list.reduce((a, x) => a + x.min, 0) })}</p><ul class="list">${list.map((x) => (x.do === 'watch' ? tip(x) : row({ review: '#/review', lesson: x.id === 'check' ? '#/check' : `#/lesson/${x.id}`, story: '#/story', game: '#/game' }[x.do], { review: T.review, game: T.game }[x.do] ?? x.title, `${{ review: fill(T.reviewSome, { n: x.n, m: x.min }), story: `${T.stories}, ${fill(T.minutes, { n: x.min })}` }[x.do] ?? fill(T.minutes, { n: x.min })}`)))}</ul>` : h`<p>${T.nothing}</p>`;
  } else {
    let list = core.suggest(links, { min, kind: want, at: n, seen: S.seen, skip, now: now() }); if (!list.length && skip.length) { skip = []; list = core.suggest(links, { min, kind: want, at: n, seen: S.seen, now: now() }); }
    time.shown = list.map((l) => l.id);
    body = list.length ? h`<ul class="list">${list.map((l) => tip(l, min))}</ul><button class="link" data-a="others">${T.others}</button><p class="note">${T.needNet} ${T.shelf}</p>` : h`<p>${T.nothing}</p>`;
  }
  return h`${top('#/', T.howLong)}<main class="step"><div class="caps">${[10, 20, 30, 60].map((x) => h`<a class="cap" href="#/time/${x}" aria-pressed="${String(x === min)}" aria-label="${x} min">${pic('cap')}${x}</a>`)}</div>
    <div class="segment" role="group">${tabs.map(([v, name]) => h`<button data-a="want" data-v="${v}" aria-pressed="${String(want === v)}">${name}</button>`)}</div>${body}</main>`;
}

/* ── Words ── */
const wordItem = (w) => h`<li><a class="item" href="#/word/${w.id}"><span><strong lang="de">${sex(w.de)}${w.de}</strong><small>${[w.sv, w.en].filter(Boolean).join(' · ')}</small></span></a></li>`;
const hits = (q) => { const x = core.loose(q).replace(/^(der|die|das) /, ''), pool = [...lists.words, ...lists.crack.filter((w) => S.cards[w.id])]; return x ? pool.filter((w) => [core.bare(w.de), w.sv, w.en, w.forms ?? ''].some((v) => core.loose(v).includes(x))) : pool.filter((w) => S.cards[w.id]); };
const wordList = () => { const list = hits(heard); return list.length ? h`<ul class="list">${list.map(wordItem)}</ul>` : h`<p>${heard ? T.noHit : T.noWords}</p>`; };
function words() {
  const met = Object.keys(S.cards).filter((id) => word(id)).length, stuck = core.sticks(S.cards);
  return h`${top('#/', T.words)}<main class="step"><input id="find" type="search" value="${heard}" placeholder="${T.search}" aria-label="${T.search}" autocapitalize="none" autocorrect="off" spellcheck="false">${met > 0 && h`<p class="note">${fill(T.wordsLine, { n: met })} ${stuck > 0 && fill(T.stick, { n: stuck })}</p>`}<div id="hits">${wordList()}</div></main>`;
}
function wordScreen(id) {
  const w = word(id), c = S.cards[id]; if (!w) return lost();
  const d = c && new Date(c.due).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return h`${top('#/words', T.words)}<main class="step">${card(w, true)}<p class="note">${c ? (c.known ? '' : fill(T.nextTime, { d })) : T.never}</p>${c && h`<button class="link" data-a="known" data-v="${id}">${c.known ? T.unknown : T.known}</button>`}</main>`;
}

/* ── More ── */
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1), isAndroid = /android/i.test(navigator.userAgent);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const readerUrl = () => new URL('read.html', location.href).href;
function moreScreen() {
  return h`${top('#/', T.more)}<main><h2>${T.theme}</h2><div class="segment" role="group">${['auto', 'light', 'dark'].map((x) => h`<button data-a="theme" data-v="${x}" aria-pressed="${String(S.opts.theme === x)}">${T[x]}</button>`)}</div>
    ${!installed() && h`<h2>${T.install}</h2><p>${T.installText}</p><p><a class="link" href="#/install">${T.install}</a></p>`}
    <h2>${T.backup}</h2><p>${T.backupText}</p><div class="row gap"><button class="btn outline" data-a="backup">${T.backup}</button><button class="btn outline" data-a="pickBackup">${T.restore}</button><input id="file" type="file" accept=".json,application/json" hidden></div>
    <h2>${T.reader}</h2><p>${T.readerText}</p><div class="row gap"><button class="btn outline" data-a="shareReader">${T.share}</button><a class="link" href="read.html">${T.look}</a></div>
    <h2>${T.about}</h2><p>${T.aboutText}</p><p>${T.made}</p><p class="note">${md(T.voice)} ${[...new Map(Object.values(people).map((p) => [`${p.by}${p.licence}`, p])).values()].map((p, i) => h`${i > 0 && ', '}${credit(p)}`)}. ${Object.keys(people).length > 0 && T.edited}</p><p class="note">${T.fonts} ${fill(T.version, { v: version })}</p></main>`;
}
function installScreen() {
  const list = (x) => h`<ol class="steps">${x.map((s) => h`<li>${md(s)}</li>`)}</ol>`, apple = h`${list(T.installApple)}<p>${T.installAppleNote}</p>`, android = installEvent ? h`<button class="btn wide gap" data-a="install">${T.installDo}</button>` : list(T.installAndroid);
  return h`${top('#/', T.install)}<main><h1>${T.install}</h1>${installed() ? h`<p class="gap">${T.installed}</p>` : h`<p class="gap">${T.installText}</p>${isApple ? apple : isAndroid ? android : h`<h2>iPhone</h2>${apple}<h2>Android</h2>${android}`}`}<div class="gap"><a class="btn outline" href="#/">${T.start}</a></div></main>`;
}
const lost = () => h`${top('#/', '')}<main><p>${T.lost}</p></main>`;

/* ── Moving around ── */
const PLAYS = { lesson: 'lesson', check: 'check', review: 'review', game: 'game', story: 'story' };
function render() {
  const [, a = '', b] = location.hash.slice(1).split('/');
  if (run && PLAYS[a] !== run.kind) run = null; if (run?.kind === 'lesson' && run.id !== b) run = null;
  const view = { '': home, unit: unitScreen, lesson: () => lesson(b), check, review, game, story, time: () => time(b), words, word: () => wordScreen(b), more: moreScreen, install: installScreen }[a] ?? lost;
  $('#app').innerHTML = view().toString(); $('#app').classList.toggle('player', Boolean(run && !run.end && run.kind !== 'story'));
  const bar = $('.bar i'); if (bar) bar.style.width = `${Math.round(run.i / run.steps.length * 100)}%`;
  document.title = a ? `${$('.top p')?.textContent || 'German'}` : 'German';
}
function submit() {
  const s = step(), st = run.state; if (st.answer) return next();
  const text = s.t === 'build' ? st.picked.map((i) => st.tiles[i]).join(' ') : $('#in').value; if (!text.trim()) return;
  st.text = text; const r = core.judge({ ...s, t: s.t === 'write' ? 'type' : s.t }, text, forms);
  if (r.near && !st.near) { st.near = r.why; render(); const i = $('#in'); i?.focus(); return; }
  // In review the noun alone is accepted, but it is the article that needs learning.
  if (!r.ok && s.t === 'write' && core.article(s.w.de) && core.loose(text) === core.loose(core.bare(s.w.de))) return answered(true, { note: fill(T.withArticle, { w: s.w.de }) });
  answered(r.ok, { note: r.note, why: r.why, sure: r.sure });
}

const actions = {
  say: (v) => play(v, true),
  open(v, el) { const s = el.querySelector('small'); s.hidden = !s.hidden; el.setAttribute('aria-expanded', String(!s.hidden)); },
  more() { run.state.more = true; render(); $('.panel')?.scrollIntoView({ block: 'nearest' }); },
  next, check: submit,
  pick(v) { const s = step(), i = +v; answered(i === 0, { i, why: s.opts[i][1] ?? '' }); },
  box(v) { answered(v === core.article(word(step().w).de), { i: v }); },
  tile(v) { run.state.picked.push(+v); if (voices.has(core.soundName(run.state.tiles[+v]))) play(run.state.tiles[+v]); render(); },
  unpick(v) { if (run.state.answer) return; run.state.picked = run.state.picked.filter((i) => i !== +v); render(); },
  key(v) { const i = $('#in'), p = i.selectionStart ?? i.value.length; i.setRangeText(v, p, i.selectionEnd ?? p, 'end'); i.focus(); },
  hint() { run.state.text = $('#in').value; run.state.hint = step().hint ?? hintFor(core.bare(step().ans[0])); render(); $('#in').focus(); },
  compare() { run.state.text = $('#in').value; run.state.answer = { ok: true }; run.asked++; render(); },
  mine() { const s = step(); run.wrong.delete(s); const a = run.again.at(-1); if (a?.was === s) { run.again.pop(); run.steps.pop(); if (run.kind === 'lesson') redo(); } if (run.kind === 'check') run.can[s.can].splice(-1, 1, true); run.state.answer = { ok: true, note: '' }; render(); },
  async report() { const s = step(), text = `German ${version}, ${unit.id}, ${s.card ?? s.id}: ${s.src ?? s.q ?? s.bad ?? s.en ?? ''} → ${s.ans?.[0] ?? s.opts?.[0][0] ?? ''}${run.state.text ? ` (I wrote: ${run.state.text})` : ''}`; await copy(text); toast(T.wrongCopied); },
  game: startGame,
  review() { run = null; render(); scrollTo(0, 0); },
  storyDone() { S.done[`${unit.id}/story`] = now(); save(); },
  want(v) { want = v; skip = []; render(); },
  others() { skip.push(...time.shown); render(); },
  opened(v) { S.seen[v] ??= 'opened'; save(); setTimeout(render, 400); },
  rate(v, el) { S.seen[el.dataset.id] = v; save(); toast(T.noted); render(); },
  known(v) { if (S.cards[v].known) delete S.cards[v].known; else S.cards[v].known = true; save(); render(); },
  theme(v) { S.opts.theme = v; save(); setTheme(v); render(); },
  async install() { const e = installEvent; installEvent = null; await e?.prompt(); render(); },
  async shareReader() { const url = readerUrl(); if (navigator.share) { try { await navigator.share({ url }); } catch { /* changed their mind */ } } else { await copy(url); toast(T.copied); } },
  async backup() {
    const file = new File([JSON.stringify({ app: 'german', saved: new Date().toISOString(), data: S })], `german-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (isApple && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* changed their mind */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(T.backupSaved);
  },
  pickBackup: () => $('#file').click(),
};
async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } }
function confirm(text) { const d = $('#ask'); d.querySelector('p').textContent = text; const [no, yes] = d.querySelectorAll('button'); no.textContent = T.no; yes.textContent = T.yes; d.showModal(); return new Promise((ok) => { const end = (v) => { d.close(); ok(v); }; no.onclick = () => end(false); yes.onclick = () => end(true); d.oncancel = () => ok(false); }); }

document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (el) actions[el.dataset.a]?.(el.dataset.v, el); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && run && !run.end && !e.isComposing && e.target.tagName !== 'TEXTAREA' && (e.target.id === 'in' || e.target === document.body)) { e.preventDefault(); if (isTask(step()) && !run.state.answer) { if (!step().opts && step().t !== 'box' && step().t !== 'free') submit(); } else next(); } });
document.addEventListener('input', (e) => { if (e.target.id === 'find') { heard = e.target.value; $('#hits').innerHTML = wordList().toString(); } });
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const d = core.readBackup(await e.target.files[0].text()); e.target.value = '';
  if (!d) return toast(T.restoreNo); if (!(await confirm(T.restoreAsk))) return;
  S = d; save(); setTheme(S.opts.theme); toast(T.restored); render();
});
addEventListener('hashchange', () => { player.pause(); heard = ''; render(); scrollTo(0, 0); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (location.hash === '#/install') render(); });
onOutsideChange(() => { if (!run) { S = load(); render(); } });
onSystemTheme(() => setTheme(S.opts.theme));

setTheme(S.opts.theme);
try {
  const index = await get('course/index.json');
  [unit, lists, links, people, { version }] = await Promise.all([get(index.units[0].file), get('words.json'), get('links.json'), get('sound/credits.json').catch(() => ({})), get('version.json').catch(() => ({ version: '' }))]);
  capitals = new Set([...unit.names, ...[...lists.words, ...lists.crack].filter((w) => core.article(w.de)).map((w) => core.bare(w.de))]);
  forms = new Set(lists.words.flatMap((w) => (w.forms ? w.forms.split(', ').map((f) => f.split(' ').at(-1)) : [])).concat(lists.words.filter((w) => /en$/.test(w.de)).map((w) => w.de)));
  voices = new Set(core.spoken(unit, lists).map(core.soundName));
  render();
  if ('serviceWorker' in navigator) { await navigator.serviceWorker.register('sw.js').catch(() => {}); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((r) => { navigator.serviceWorker.oncontrollerchange = r; }); fetchSound(); }
} catch (e) { console.error(e); }
