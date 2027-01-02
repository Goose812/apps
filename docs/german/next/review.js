// What the review asks, and how. No screen in here, so a made-up learner can live through two months of it: node german/check/weeks.mjs
import L from './lesson1.js'
import C from './course.js'
import { second, plain, alone } from './judge.js'
import { DAY, SHOWN } from './state.js'
import { due } from '../core.js'

/** Days start at four in the morning */
export const dayOf = (t) => { const d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4 - 4 * 36e5) / DAY) }
export const ref = (r) => alone(r === 'last' ? { k: 'scene', at: 'bells', title: 'What happened last', en: L.last } : r === 'tonight' ? C.tonight : r.endsWith('+') ? { ...second(C[r.slice(0, -1)]), again: C[r.slice(0, -1)] } : ['lie', 'lie2', 'come'].includes(r) ? C[r] : second(L.parts[r.split('.')[0]][r.split('.')[1]]))
/** In review: whoever solved the second sentence yesterday gets the first one today, and not the same one again */
export const later = (s) => (s?.later ? { ...s, ...s.later } : s)
/** A sentence has two versions, and they take turns: first the one you didn't solve last in the lesson */
const made = (S, r, first) => { const s = first && L.parts[r.split('.')[0]][r.split('.')[1]], x = later(s ? { ...alone(s), story: false, one: true, w: counts(s) } : ref(r))
  // What shows you the words gives them no credit, and takes none away. And tiles become a field to write in
  const there = ` ${plain(x.de ?? '')} `, w = (x.w ?? []).filter((y) => !there.includes(` ${plain(y)} `))
  return SHOWN.includes(x.k) ? { ...x, w: [] } : x.k === 'build' ? { ...x, w, k: 'reply', tiles: undefined } : { ...x, w } }
const mine = (s) => !SHOWN.includes(s.k) && s.w.length > 0
export const asks = (S, r) => { if (!/^\d/.test(r)) return made(S, r, false)
  const turn = Boolean(S.twice?.[r]) !== (S.asked?.[r]?.n ?? 0) % 2 > 0, x = made(S, r, turn), y = made(S, r, !turn)
  return !mine(x) && mine(y) && !EARS.includes(r) ? y : x }
/** The words you had to know yourself. Tapping and putting in order show them to you, so those never count as remembered */
const counts = (s) => (SHOWN.includes(s.k) ? [] : [...new Set(s.m ?? [])])
export const AGAIN = L.parts.flatMap((part, a) => part.flatMap((s, b) => (s.again?.w?.length ? [`${a}.${b}`] : []))), EARS = ['2.8', '2.5', 'come', '0.2']
/** All the German somebody sees in a task, answer and all */
const seen = (S, r) => { const s = r === 'tonight' ? C.tonight : asks(S, r), all = JSON.stringify([s.ok?.[0], s.de, s.sit, s.do, s.lines, s.react, s.call]); return ` ${plain(all.replace(/[^\p{L}'ß]+/gu, ' '))} ` }
/** What review would ask: sentences that between them have every word that waits. What somebody solved at the second try yesterday comes after the rest */
export function waits(S, t, voice) {
  // A word you asked for more often waits every day
  const open = new Set([...due(S.cards, t), ...Object.keys(S.cards).filter((w) => S.often[w] && dayOf(S.cards[w].last) < dayOf(t))]), list = []; if (!open.size) return []
  const due0 = new Set(open)
  if ('0.0' in S.lessons && open.has('Komm rein!')) { list.push('tonight'); open.delete('Komm rein!') }
  const day = dayOf(t), old = (r) => day - (S.asked?.[r]?.day ?? -99)
  // Each word is asked for from memory. Of two sentences that do as much, the one you haven't had for longest
  const rest = AGAIN.map((r) => [r, asks(S, r)]).filter(([, s]) => !SHOWN.includes(s.k)).map(([r, s]) => [r, s.w ?? [], (S.twice?.[r] >= day - 1 ? 1.5 : 0) + Math.max(0, .9 - old(r) / 10)])
  while (open.size) { const score = ([, ws, less]) => ws.filter((w) => open.has(w)).length - less, can = rest.filter(([r, ws]) => !list.includes(r) && ws.some((w) => open.has(w))).sort((a, b) => score(b) - score(a)); if (!can.length) break; list.push(can[0][0]); can[0][1].forEach((w) => open.delete(w)) }
  // What went wrong last time comes first. But a sentence with a word in it that is still to be asked for would give that word away, so it waits
  const of = (r) => rest.find(([x]) => x === r)?.[1] ?? ['Komm rein!'], left = [...list].sort((a, b) => (b === 'tonight') - (a === 'tonight') || of(b).some((w) => S.hard?.[w]) - of(a).some((w) => S.hard?.[w])), known = new Set(); list.length = 0
  while (left.length) { const n = left.findIndex((r) => ![...due0].some((w) => !known.has(w) && !of(r).includes(w) && left.some((x) => of(x).includes(w)) && seen(S, r).includes(` ${plain(w)} `))), [r] = left.splice(Math.max(n, 0), 1); list.push(r); of(r).forEach((w) => known.add(w)) }
  // What shows words comes after what asks for them: three lines from Mila once, and then one thing to listen for
  if ('0.0' in S.lessons && !S.seen.lie) list.push('lie')
  // And one thing to listen for, last, since it has the words in it
  if (list.length > 2 && voice) list.push(EARS[(S.seen.ears ?? 0) % EARS.length])
  return list
}
/** The tasks themselves. Now and then two sentences give each other away. Then the word in the second one gets no credit, and waits until tomorrow */
export function tasks(S, list) {
  const known = new Set(), all = Object.keys(S.cards); let before = ' '
  return list.map((r) => { const s = asks(S, r), w = (s.w ?? []).filter((x) => known.has(x) || !before.includes(` ${plain(x)} `)); w.forEach((x) => known.add(x)); before += seen(S, r) + ' '; return all.length ? { ...s, w } : s })
}
/** After a review: which version of each sentence comes next time, and which words were hard. before: see graded() */
export function asked(S, list, before, t) {
  const day = dayOf(t), A = { ...S.asked }, H = { ...S.hard }, back = []
  for (const r of list) if (/^\d/.test(r)) A[r] = { n: (A[r]?.n ?? 0) + 1, day }
  for (const [w, b] of Object.entries(before)) { if (b.how !== 'right') H[w] = day; else if (H[w]) { delete H[w]; back.push(w) } }
  return { asked: A, hard: H, back }
}
