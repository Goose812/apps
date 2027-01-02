// What is saved on the phone, and how it gets back in one piece: an old version, a damaged copy, or a file from somewhere else
import { EMPTY } from './today.js'
import { plain } from './judge.js'
import { answerCard, newCard } from '../core.js'

export const KEY = 'german.next.v2', OLD = 'german.next.v1', DAY = 864e5
export const NEW = () => ({ ...EMPTY(), name: '', mute: false, dumb: false, unsure: [], cards: {}, mid: {}, running: null, shift: 0, opts: { theme: 'auto', slow: false, clock: false }, shelf: [], said: {}, often: {}, seen: {}, marked: {}, misses: {}, twice: {}, asked: {}, hard: {}, far: -1, dog: false, told: false, stopped: null, memory: '', box: 'wait', look: {}, rev: 0 })

const plainly = (x) => x !== null && typeof x === 'object' && !Array.isArray(x), number = (x) => Number.isFinite(x)
/** What may stand where NEW has null */
const MAYBE = { first: number, last: number, rest: () => true, skipped: () => true, left: (x) => plainly(x) && plainly(x.what) && typeof x.what.name === 'string' && number(x.what.min) && number(x.day), back: () => true, plan: (p) => plainly(p) && number(p.day) && number(p.min) && number(p.from), today: (t) => plainly(t) && Array.isArray(t.did) && number(t.day), stopped: number, running: (r) => plainly(r) && plainly(r.what) }
const card = (c) => plainly(c) && number(c.due) && number(c.last)
/** Something being worked through: where you are, and what went wrong so far */
const half = (m) => plainly(m) && plainly(m.R) && (number(m.R.at) ? Array.isArray(m.R.miss) : m.R.at === undefined) && (m.R.past === undefined || (Array.isArray(m.R.past) && m.R.past.every((x) => plainly(x) && number(x.at))))
const only = (o, ok) => Object.fromEntries(Object.entries(o).filter(([, v]) => ok(v)))

/** Everything that fits is kept, and the rest begins anew. So one broken thing never costs the others. What this version has never heard of is carried along: a newer one may have saved it */
export function clean(x, C) {
  const S = NEW(); if (!plainly(x)) return S
  for (const [k, v] of Object.entries(x)) {
    if (!(k in S)) { if (k === 'bells' && plainly(v) && ['seen', 'street'].every((y) => Array.isArray(v[y])) && plainly(v.won) && plainly(v.met)) S.bells = v; else if (k !== 'bells' && v !== undefined) S[k] = v; continue }
    const was = S[k]
    if (was === null) { if (v !== null && MAYBE[k]?.(v)) S[k] = v } else if (Array.isArray(was)) { if (Array.isArray(v)) S[k] = v } else if (typeof was === 'object') { if (plainly(v)) S[k] = { ...was, ...v } } else if (typeof v === typeof was && (typeof v !== 'number' || number(v))) S[k] = v
  }
  S.cards = only(S.cards, card); S.mid = only(S.mid, half); S.lessons = only(S.lessons, number); S.shelf = S.shelf.filter(plainly)
  S.unsure = S.unsure.filter((t) => typeof t === 'string').slice(-200)
  for (const k of ['unit', 'lesson', 'part']) S[k] = Math.max(0, Math.floor(S[k]))
  // A place that isn't in the course: the last one there is
  if (C) { S.unit = Math.min(S.unit, C.units.length - 1); S.lesson = Math.min(S.lesson, C.units[S.unit].lessons.length); S.part = Math.min(S.part, 2) }
  return S
}
/** Is this a copy from this app? Anything else would only empty the phone */
export const isCopy = (x) => plainly(x) && plainly(x.lessons) && plainly(x.cards) && ('first' in x)
/** The place in a lesson is kept when the lesson has changed since, but not what stood on the screen */
export function fresh(M, stamp, length) {
  if (M.stamp === stamp) return M
  const { R } = M; if (M.stamp !== undefined || R.at >= length) { delete R.now; delete R.past; R.at = Math.min(R.at ?? 0, length - 1); R.miss = R.miss?.filter((n) => n < length) ?? []; if (R.again) { R.again = R.again.filter((n) => n < length); R.turn = Math.min(R.turn, R.again.length - 1); if (!R.again.length) R.again = null } delete M.list }
  M.stamp = stamp; return M
}
/** What an answer says about the words it was about. Tapping, putting in order and writing down what you hear show them to you, so those say nothing. was: what you wrote last, first: what you wrote before any help. A word that stood in both was never the trouble, whatever else was wrong in the sentence.
 * Right in another way than with the word that was asked for: then that word still waits. Wrong, but this word was there: then it was only hard */
export const SHOWN = ['do', 'catch', 'order', 'write', 'listen', 'gap']
/** before: what each word was before this review. A word that is asked for twice in one review counts once, by the worst of the two */
export function graded(cards, step, { wrong, slipped, was, first }, at, before = {}) {
  if (SHOWN.includes(step.k)) return cards
  const out = { ...cards }
  const there = (t, w) => ` ${plain(t)} `.includes(` ${plain(w)} `)
  for (const w of step.w ?? []) if (out[w] && (wrong || !was || there(was, w))) {
    const how = wrong ? (was && there(was, w) ? (first && there(first, w) ? 'right' : 'hard') : 'wrong') : (first ? there(first, w) : !slipped) ? 'right' : 'hard', b = (before[w] ??= { card: out[w], how: 'right' })
    if (['wrong', 'hard', 'right'].indexOf(how) < ['wrong', 'hard', 'right'].indexOf(b.how)) b.how = how
    // Whatever the schedule says, what went wrong is asked again the next day
    out[w] = answerCard(b.card, b.how, at); if (b.how === 'wrong') out[w].due = newCard(at).due
    // And what only came after help never waits much longer than it just did
    if (b.how === 'hard') out[w].due = Math.max(newCard(at).due, Math.min(out[w].due, at + Math.max(5, 1.3 * (at - b.card.last) / DAY) * DAY))
  }
  return out
}
