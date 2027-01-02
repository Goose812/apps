// What the app knows without a screen: which answers are right, what comes back when, what to suggest. Tested in tests/german.test.js.
import { fsrs, createEmptyCard, Rating } from './fsrs.js';

/* ── Text ── */
export const plain = (s) => s.toLowerCase().replace(/[.,!?;:"“”„'’()]/g, '').replace(/\s+/g, ' ').trim();
/** ä is as good as ae, ß as good as ss: not every keyboard has them. */
export const loose = (s) => plain(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
/** The sound file of a German text. */
export const soundName = (s) => loose(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const bare = (de) => de.replace(/^(der|die|das) /, '');
export const article = (de) => /^(der|die|das) /.exec(de)?.[1] ?? null;
const same = (a, b) => [...a].sort().join(' ') === [...b].sort().join(' ');

export function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}

/* ── Everything in German in a unit ── */
export const stepsOf = (unit) => [...unit.lessons.flatMap((l) => l.steps), ...unit.check.steps, ...unit.story.parts.filter((p) => p.q).map((p) => p.q)];
export const tasksOf = (unit) => stepsOf(unit).filter((s) => s.id && s.t !== 'word');
/** Sentences and words that are said aloud. */
export function spoken(unit, { words, crack }) {
  const all = [];
  for (const s of stepsOf(unit)) {
    if (s.lines) all.push(...s.lines.map((l) => (s.t === 'talk' ? l[1] : l[0])));
    if (s.hear) all.push(s.hear);
    if (s.full) all.push(s.full);
    if (['build', 'type', 'hear', 'fix'].includes(s.t)) all.push(s.ans[0]);
    if (s.t === 'free') all.push(...s.model);
  }
  for (const w of [...words, ...crack]) { all.push(w.de); if (w.ex) all.push(w.ex[0]); }
  const seen = new Set();
  return all.filter((t) => !seen.has(soundName(t)) && seen.add(soundName(t)));
}

/* ── Judging an answer ── */
const say = (t) => `*${t}*`;
/** → { ok, note, why, sure }. note: right, but worth knowing. why: what went wrong. sure: false when it might be right anyway. */
export function judge(task, text, forms = new Set()) {
  const mine = plain(text), answers = task.ans;
  if (!mine) return { ok: false, sure: true, why: '' };
  const hit = answers.find((a) => plain(a) === mine);
  if (hit) {
    if (task.t === 'build') return { ok: true };
    const typed = text.trim().split(/\s+/), small = hit.split(' ').find((w, i) => i > 0 && /^[A-ZÄÖÜ]/.test(w) && /^[a-zäöü]/.test(typed[i] ?? ''));
    const single = !hit.includes(' ') && /^[A-ZÄÖÜ]/.test(hit) && /^[a-zäöü]/.test(text.trim());
    return { ok: true, note: small || single ? `Nouns and names get a capital: ${say((small || hit).replace(/[.?!]/g, ''))}.` : undefined };
  }
  const other = (task.also ?? []).find(([a]) => loose(a) === loose(text)); if (other) return { ok: true, note: other[1] };
  const loosely = answers.find((a) => loose(a) === loose(text));
  if (loosely) return { ok: true, note: `That counts. With the right letters: ${say(loosely)}` };

  const words = mine.split(' ');
  for (const [pattern, reason] of task.why ?? []) if (` ${loose(text)} `.includes(` ${loose(pattern)} `)) return { ok: false, sure: true, why: reason };
  const jumbled = answers.find((a) => same(plain(a).split(' ').map(loose), words.map(loose)));
  if (jumbled) {
    const v = plain(task.v ?? ''), at = (a) => plain(a).split(' ').indexOf(v);
    if (!v || answers.some((a) => at(a) === words.indexOf(v))) return { ok: false, sure: true, why: 'Right words, wrong order.' };
    return { ok: false, sure: true, why: at(answers[0]) === 0 ? 'This kind of question starts with the verb.' : `The verb goes second.${task.order ? ` ${task.order}` : ''}` };
  }
  // The same sentence but for one word?
  for (const a of answers) {
    const right = plain(a).split(' ');
    if (right.length !== words.length) continue;
    const off = right.map((w, i) => i).filter((i) => loose(right[i]) !== loose(words[i]));
    if (off.length !== 1) continue;
    const [r, m] = [right[off[0]], words[off[0]]];
    if (forms.has(m) && r.slice(0, 3) === m.slice(0, 3)) return { ok: false, sure: true, why: `Right verb, wrong ending: ${say(r)}, not ${say(m)}.` };
    if (/^(der|die|das|eine?)$/.test(r) && /^(der|die|das|eine?)$/.test(m)) return { ok: false, sure: true, why: `It's ${say(`${r} ${a.replace(/[.?!]/g, '').split(' ')[off[0] + 1] ?? ''}`.trim())}.` };
    if (distance(loose(r), loose(m)) <= (r.length > 6 ? 2 : 1)) return { ok: false, sure: true, near: true, why: `Almost. Look at the spelling of ${say(a.replace(/[.?!]/g, '').split(' ')[off[0]])}.` };
    if (right.length === 1) continue;
    return { ok: false, sure: false, why: `The rest is right. Look at ${say(m)}.` };
  }
  return { ok: false, sure: task.t === 'hear' || task.t === 'crack' || task.t === 'build', why: '' };
}

/* ── Building a sentence from words ── */
export const shuffle = (list, rnd = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** The words to tap. The first one loses its capital unless it's a noun or a name, or it would give the answer away. */
export function tiles(task, capitals, rnd) {
  const words = task.ans[0].replace(/[.,!?]/g, '').split(' ');
  if (!capitals.has(words[0])) words[0] = words[0][0].toLowerCase() + words[0].slice(1);
  const right = words.join(' '), all = [...words, ...(task.extra ?? [])];
  for (let i = 0; i < 20; i++) { const s = shuffle(all, rnd); if (!s.join(' ').startsWith(right) || all.length < 3) return s; }
  return all.reverse();
}

/* ── Review. Days start at four in the morning, for those who are still up ── */
const scheduler = fsrs({ enable_fuzz: false, enable_short_term: false, request_retention: 0.9 });
export const MOST = 20;
export const day = (t) => { const d = new Date(t); d.setHours(d.getHours() - 4); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const tomorrow = (now) => { const d = new Date(day(now)); d.setDate(d.getDate() + 1); d.setHours(12); return d.getTime(); };
const pack = (c) => ({ due: new Date(c.due).getTime(), s: +c.stability.toFixed(3), d: +c.difficulty.toFixed(3), n: c.reps, x: c.lapses, st: c.state, last: new Date(c.last_review).getTime(), iv: c.scheduled_days });
const unpack = (p) => ({ ...createEmptyCard(new Date(p.last)), due: new Date(p.due), stability: p.s, difficulty: p.d, reps: p.n, lapses: p.x, state: p.st, last_review: new Date(p.last), scheduled_days: p.iv });
/** A new word comes back the next day. */
export const newCard = (now) => ({ ...pack(scheduler.next(createEmptyCard(new Date(now)), new Date(now), Rating.Good).card), due: tomorrow(now) });
/** how: 'right', 'hard' (right after help or a slip) or 'wrong'. Never due again the same day. */
export function answerCard(card, how, now) {
  const next = pack(scheduler.next(unpack(card), new Date(now), { right: Rating.Good, hard: Rating.Hard, wrong: Rating.Again }[how]).card);
  return { ...next, due: Math.max(next.due, tomorrow(now)) };
}
export const due = (cards, now) => Object.entries(cards).filter(([, c]) => !c.known && day(c.due) <= day(now)).sort((a, b) => a[1].s - b[1].s || a[1].due - b[1].due).map(([id]) => id);
/** Seeing it, writing it and hearing it take turns. Writing counts most, so it comes most often. */
export const ask = (card) => ['see', 'write', 'hear', 'write'][(Math.max(card.n, 1) - 1) % 4];
/** About how long a review takes. */
export const minutes = (n) => Math.max(1, Math.round(n * .3));
/** Words that were still there after three weeks. This can't be tapped up. */
export const sticks = (cards) => Object.values(cards).filter((c) => c.iv >= 21).length;

/** Wrong choices for a word: other words' meanings, from the same unit, of the same kind if possible. */
export function choices(word, words, rnd, n = 3) {
  const noun = Boolean(article(word.de)), others = shuffle(words.filter((w) => w.id !== word.id && w.sv !== word.sv && w.en !== word.en), rnd);
  return others.sort((a, b) => (Boolean(article(b.de)) === noun) - (Boolean(article(a.de)) === noun)).slice(0, n);
}

/* ── "How long do you have?" ── */
const RATE = { easy: 1, right: 0, hard: -1 };
/** Three videos or podcasts that fit. at: the lesson you're on (1–4). seen: { id: 'easy' | 'right' | 'hard' | 'opened' } */
export function suggest(links, { min, kind, at, seen = {}, skip = [], now = Date.now() }) {
  const wish = Object.values(seen).slice(-3).reduce((s, r) => s + (RATE[r] ?? 0), 0); // above 0: wants it harder
  const score = (l) => {
    const close = Math.min(...l.l.map((n) => Math.abs(n - at)));
    return (l.l.includes(at) ? 5 : close === 1 ? 2 : 0) + (seen[l.id] ? -6 : 0) + 3 * Math.min(l.part ? min : l.min, min) / min + (l.hard ? Math.sign(wish) * 3 - 1.5 : -Math.sign(wish));
  };
  return links.filter((l) => l.kind === kind && !l.off && !skip.includes(l.id) && (l.part || l.min <= min) && !(l.until && Date.parse(l.until) < now))
    .map((l) => ({ ...l, score: score(l), why: seen[l.id] ? 'again' : l.hard ? 'hard' : l.l.includes(at) ? 'goes' : 'fun' })).sort((a, b) => b.score - a.score).slice(0, 3);
}
/** A whole session: review first if there is any, then new things, never the same kind twice in a row. */
export function session({ min, dueCount, lessons, story, links, at, seen }) {
  const out = []; let left = min; const take = (x) => { if (x && x.min <= left) { out.push(x); left -= x.min; return true; } return false; };
  const next = [...lessons];
  if (dueCount) take({ do: 'review', min: minutes(Math.min(dueCount, MOST)), n: Math.min(dueCount, MOST) });
  take(next[0] && { do: 'lesson', ...next.shift() });
  take(story && { do: 'story', ...story });
  take(next[0] && { do: 'lesson', ...next.shift() });
  for (const l of suggest(links, { min: Math.max(left, 1), kind: 'watch', at, seen })) if (!l.part && take({ do: 'watch', ...l })) break;
  if (left >= 4) take({ do: 'game', min: 4 });
  take(next[0] && { do: 'lesson', ...next.shift() });
  return out;
}

/* ── Backup ── */
export const EMPTY = () => ({ v: 1, cards: {}, done: {}, can: {}, seen: {}, at: {}, opts: { theme: 'auto', slow: false } });
/** Checks a backup before it replaces anything. Returns null if it isn't one of ours. */
export function readBackup(text) {
  let d; try { d = JSON.parse(text); } catch { return null; }
  if (d?.app !== 'german' || d.data?.v !== 1 || typeof d.data.cards !== 'object' || !d.data.cards) return null;
  const cards = {};
  for (const [id, c] of Object.entries(d.data.cards)) if (/^[a-z0-9.:-]+$/.test(id) && c && [c.due, c.s, c.d, c.n, c.last].every(Number.isFinite)) cards[id] = { due: c.due, s: c.s, d: c.d, n: c.n, x: +c.x || 0, st: +c.st || 2, last: c.last, iv: +c.iv || 0, ...(c.known ? { known: true } : {}) };
  const flat = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[\w./:-]+$/.test(k) && ['string', 'number', 'boolean'].includes(typeof v)));
  return { ...EMPTY(), cards, done: flat(d.data.done), can: flat(d.data.can), seen: flat(d.data.seen), at: flat(d.data.at), opts: { ...EMPTY().opts, theme: ['auto', 'light', 'dark'].includes(d.data.opts?.theme) ? d.data.opts.theme : 'auto' } };
}
