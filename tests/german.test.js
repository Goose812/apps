import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as core from '../docs/german/core.js';
import { art } from '../docs/german/art.js';
const at = (f) => new URL(`../docs/german/${f}`, import.meta.url), read = (f) => readFileSync(at(f), 'utf8'), json = (f) => JSON.parse(read(f));
const lists = json('words.json'), all = [...lists.words, ...lists.crack], units = json('course/index.json').units.map((u) => json(u.file)), links = json('links.json');
const checked = JSON.parse(readFileSync(new URL('../german/check/words.json', import.meta.url))).words, language = JSON.parse(readFileSync(new URL('../german/check/language.json', import.meta.url))).texts;
const capitals = new Set([...units.flatMap((u) => u.names), ...all.filter((w) => core.article(w.de)).map((w) => core.bare(w.de))]);

test('every word has been looked up, and the dictionaries agree', () => {
  assert.equal(new Set(all.map((w) => w.id)).size, all.length, 'an id is used twice');
  for (const w of all) {
    assert.ok(w.de && w.en, w.id); const name = core.bare(w.de); if (name.includes(' ')) continue; // greetings are checked as sentences
    const c = checked[w.id]; assert.ok(c, `${w.de}: run german/check/words.mjs`); assert.equal(c.de, w.de, `${w.id} changed since it was checked`);
    for (const s of [c.wiktionary, c.wikidata]) {
      if (core.article(w.de)) { assert.ok(s.article.includes(core.article(w.de)), `${w.de}: wrong article?`); if (w.pl) assert.ok(s.plural.includes(w.pl.slice(4)), `${w.pl}: wrong plural?`); }
      if (/^ich/.test(w.forms ?? '')) for (const f of w.forms.split(', ')) assert.ok(s.forms.includes(f.split(' ')[1]), `${w.de}: ${f}`);
    }
    if (w.pic) assert.ok(art[w.pic], w.pic);
  }
});

test('every German text has been through LanguageTool, and has a sound', () => {
  for (const u of units) for (const t of core.spoken(u, lists)) {
    assert.ok(language[t], `"${t}" hasn't been checked: see .github/workflows/german.yml`); assert.deepEqual(language[t], [], t);
    assert.ok(existsSync(at(`sound/${core.soundName(t)}.mp3`)), `no sound: ${t}`);
  }
  for (const u of units) for (const s of core.tasksOf(u)) if (s.t === 'crack') assert.ok(all.some((w) => core.bare(w.de) === s.ans[0]), `${s.ans[0]} isn't a word with a sound`);
  for (const u of units) for (const s of core.tasksOf(u)) for (const t of [...(s.ans ?? []), ...(s.also ?? []).map((a) => a[0])]) if (t.includes(' ')) assert.deepEqual(language[t], [], t);
  for (const [name, p] of Object.entries(json('sound/credits.json'))) { assert.ok(existsSync(at(`sound/p-${name}.mp3`)), name); assert.ok(p.by && p.licence && p.licenceUrl?.startsWith('http') && p.page.startsWith('https://commons.wikimedia.org/'), name); }
});

test('lessons only use words that have been taught', () => {
  for (const u of units) {
    const known = new Set(u.names.map(core.plain)), learn = (w) => { for (const x of [core.bare(w.de), w.forms ?? '', w.pl ? core.bare(w.pl) : ''].join(' ').split(/[ ,]+/)) known.add(core.plain(x)); };
    for (const a of ['der', 'die', 'das']) known.add(a);
    const ok = (text, where) => { for (const w of core.plain(text).split(' ')) assert.ok(known.has(w), `${where}: "${w}" in "${text}" isn't taught yet`); };
    for (const l of [...u.lessons, u.check]) {
      for (const s of l.steps) if (s.t === 'word') learn(lists.words.find((w) => w.id === s.id));
      for (const s of l.steps) {
        if (s.t === 'word') { const w = lists.words.find((x) => x.id === s.id); if (w.ex) ok(w.ex[0], w.id); }
        if (s.hear) ok(s.hear, s.id); if (s.full) ok(s.full, s.id);
        if (['build', 'type', 'hear', 'fix'].includes(s.t)) s.ans.forEach((a) => ok(a, s.id));
        if (s.t === 'talk') s.lines.forEach((x) => ok(x[1].replace('Ah,', ''), 'talk'));
      }
    }
  }
});

test('every task can be answered, and every rule has a source', () => {
  for (const u of units) {
    const ids = core.tasksOf(u).map((t) => t.id); assert.equal(new Set(ids).size, ids.length, 'a task id is used twice');
    for (const s of core.stepsOf(u)) {
      if (s.t === 'rule') assert.ok(s.src?.length && s.src.every(([n, url]) => n && url.startsWith('https://')), s.title);
      if (s.t === 'word') assert.ok(lists.words.some((w) => w.id === s.id), s.id);
      if (s.t === 'pick') { assert.ok(s.opts.length > 1 && new Set(s.opts.map((o) => o[0])).size === s.opts.length, s.id); assert.ok(s.q); }
      if (s.t === 'box') assert.ok(core.article(lists.words.find((w) => w.id === s.w).de), s.id);
      if (s.ans) for (const a of s.ans) {
        assert.equal(core.judge(s, a).ok, true, s.id);
        if (s.v && a === s.ans[0]) assert.ok(core.plain(a).split(' ').includes(core.plain(s.v)), `${s.id}: ${s.v}`);
      }
      for (const [a, note] of s.also ?? []) assert.equal(core.judge(s, a).note, note, s.id);
      if (s.t === 'build') {
        const t = core.tiles(s, capitals, Math.random); assert.equal(t.length, s.ans[0].split(' ').length + (s.extra?.length ?? 0), s.id);
        for (const [p] of s.why ?? []) assert.ok(t.map(core.loose).includes(core.loose(p)), `${s.id}: nobody can answer "${p}"`);
      }
      if (s.t === 'fix') assert.equal(core.judge(s, s.bad).ok, false, s.id);
      if (s.can) assert.ok(u.can[s.can], s.id);
    }
    for (const c of Object.keys(u.can)) assert.ok(u.check.steps.some((s) => s.can === c), `the check never asks about ${c}`);
    for (const l of u.lessons) for (const id of l.more) assert.ok(links.some((x) => x.id === id), id);
  }
});

test('answers get the right verdict and the right reason', () => {
  const s = { t: 'type', ans: ['Morgen trinke ich Wasser.', 'Ich trinke morgen Wasser.'], v: 'trinke' }, forms = new Set(['trinke', 'trinkst']);
  const j = (x, task = s) => core.judge(task, x, forms);
  assert.ok(j('  morgen trinke ich Wasser ').ok); assert.match(j('Morgen trinke ich wasser').note, /capital.*Wasser/); assert.equal(j('Morgen trinke ich Wasser').note, undefined);
  assert.match(j('Morgen ich trinke Wasser').why, /goes second/); assert.match(j('Morgen trinkst ich Wasser').why, /ending/); assert.ok(j('Morgen trinke ich Waser').near);
  assert.equal(j('Ich trinke Bier').sure, false); assert.equal(j('').ok, false);
  assert.equal(j('xxxx', { t: 'crack', ans: ['machen'] }).why, '', 'one word has no rest that could be right');
  const q = { t: 'build', ans: ['Wie heißt du?'], v: 'heißt', why: [['was', 'how, not what']] };
  assert.ok(j('wie heisst du', q).ok); assert.equal(j('was heißt du', q).why, 'how, not what'); assert.match(j('wie du heißt', q).why, /second/);
  assert.match(j('du bist müde', { t: 'build', ans: ['Bist du müde?'], v: 'bist' }).why, /starts with the verb/);
  assert.match(j('das Hund ist groß', { t: 'type', ans: ['Der Hund ist groß.'], v: 'ist' }).why, /der Hund/i);
});

test('review: new words tomorrow, never twice a day, longer each time', () => {
  const now = new Date(2027, 0, 5, 20).getTime(), days = (t) => Math.round((core.day(t) - core.day(now)) / 864e5);
  let c = core.newCard(now); assert.equal(days(c.due), 1); assert.deepEqual(core.due({ a: c }, now), []); assert.deepEqual(core.due({ a: c }, now + 864e5), ['a']);
  let last = 0; for (let i = 0; i < 4; i++) { const t = c.due; c = core.answerCard(c, 'right', t); assert.ok(c.iv > last, `${c.iv}`); last = c.iv; }
  assert.ok(core.sticks({ a: c }) === 1); const w = core.answerCard(c, 'wrong', c.due); assert.ok(w.iv < last && core.day(w.due) > core.day(c.due));
  assert.deepEqual(core.due({ a: { ...c, due: now, known: true } }, now), []);
  assert.equal(core.day(new Date(2027, 0, 6, 2).getTime()), core.day(now), 'two at night is still the day before');
});

test('suggestions fit the time and follow what you say about them', () => {
  for (const min of [10, 20, 30, 60]) for (const kind of ['watch', 'listen']) for (const at2 of [1, 2, 3, 4]) { const s = core.suggest(links, { min, kind, at: at2 }); assert.ok(s.length >= 1, `${min} ${kind}`); for (const l of s) assert.ok(l.part || l.min <= min); }
  const first = core.suggest(links, { min: 30, kind: 'watch', at: 2 })[0]; assert.ok(first.l.includes(2));
  assert.notEqual(core.suggest(links, { min: 30, kind: 'watch', at: 2, seen: { [first.id]: 'right' } })[0].id, first.id);
  const lessons = units[0].lessons.map((l) => ({ id: l.id, title: l.title, min: l.min }));
  for (const min of [10, 20, 30, 60]) for (const dueCount of [0, 14, 90]) { const s = core.session({ min, dueCount, lessons, story: { title: 'x', min: 5 }, links, at: 1, seen: {} }); assert.ok(s.length && s.reduce((a, x) => a + x.min, 0) <= min); for (let i = 1; i < s.length; i++) assert.notEqual(s[i].do, s[i - 1].do); }
  for (const l of links) assert.ok(l.id && l.url.startsWith('https://') && l.min > 0 && l.title && l.by && l.in && l.about && l.l.length, l.id);
});

test('a backup comes back whole, and nonsense is refused', () => {
  const data = { ...core.EMPTY(), cards: { apfel: core.newCard(Date.now()), 't:a1-01:2.1': { ...core.newCard(Date.now()), known: true } }, done: { 'a1-01/1': 5 }, can: { greet: true }, seen: { 'pqfC-3NL9dQ': 'right' }, at: { 2: 4 } };
  assert.deepEqual(core.readBackup(JSON.stringify({ app: 'german', data })), { ...data, opts: { theme: 'auto', slow: false } });
  for (const bad of ['', '{}', 'null', '{"app":"plants","data":{"v":1,"cards":{}}}', '{"app":"german","data":{"v":1}}']) assert.equal(core.readBackup(bad), null);
  assert.deepEqual(core.readBackup(JSON.stringify({ app: 'german', data: { v: 1, cards: { '<b>': data.cards.apfel, x: { due: 'no' } } } })).cards, {});
});

test('the saved copy of the app has every file and the right version', () => {
  const sw = read('sw.js'); assert.equal(sw.match(/VERSION = '(.+?)'/)[1], json('version.json').version, 'raise the version in sw.js too');
  const files = [...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'(.+?)'/g)].map((m) => m[1]);
  for (const f of files) assert.ok(existsSync(at(f)), f);
  // next/ is a trial of the redone course, not a part of the app. It always comes from the network
  for (const f of readdirSync(at(''), { recursive: true }).map((x) => x.replaceAll('\\', '/'))) if (!f.startsWith('next/') && /\.(js|css|html|json|webp|woff2)$/.test(f) && !['sw.js', 'version.json'].includes(f)) assert.ok(files.includes(f), `${f} is missing in sw.js`);
});
