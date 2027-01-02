// What the German course saves: nothing that comes back from a phone or a file may break it
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NEW, clean, isCopy, fresh, graded, SHOWN } from '../docs/german/next/state.js'
import { wake, offer, done } from '../docs/german/next/today.js'
import { newCard } from '../docs/german/core.js'
import C from '../docs/german/next/course.js'
import { plain, holes } from '../docs/german/next/judge.js'
import L from '../docs/german/next/lesson1.js'
const now = (day) => ({ day, due: 0, iphone: false })

test('German, saved: what was saved comes back the same', () => {
  const S = { ...NEW(), name: 'Robin', first: 5, last: 6, lessons: { '0.0': 5 }, cards: { Danke: newCard(5 * 864e5) }, mid: { a: { R: { at: 3, miss: [1], again: null, turn: 0 }, min: 4 } }, shelf: [{ text: 'Hallo' }], bells: { seen: [], street: [], won: {}, met: {} } }
  assert.deepEqual(clean(JSON.parse(JSON.stringify(S))), JSON.parse(JSON.stringify(S)))
})
test('German, saved: one broken thing never costs the others', () => {
  const junk = [null, undefined, 1, 'x', '<b>', [], {}, [1], { a: 1 }, NaN, -3, true], S = { ...NEW(), name: 'Robin', first: 5, last: 6, lessons: { '0.0': 5 }, cards: { Danke: newCard(5 * 864e5) } }
  for (const k of Object.keys(NEW())) for (const v of junk) {
    const x = clean({ ...S, [k]: v }); if (k !== 'name') assert.equal(x.name, 'Robin'); if (k !== 'cards') assert.ok(x.cards.Danke, `${k} ${v}`)
    for (const [y, was] of Object.entries(NEW())) if (was !== null) assert.equal(Array.isArray(x[y]) ? 'list' : typeof x[y], Array.isArray(was) ? 'list' : typeof was, `${k}: ${JSON.stringify(v)} gave ${y}: ${JSON.stringify(x[y])}`)
  }
  for (const v of junk) assert.doesNotThrow(() => clean(v))
})
test('German, saved: the next day works after any single broken thing', () => {
  for (const k of Object.keys(NEW())) for (const v of [null, 1, 99, 'x', [], {}, { a: 1 }, -3]) {
    const S = clean({ ...NEW(), first: 5, last: 5, lesson: 1, lessons: { '0.0': 5 }, [k]: v }, C)
    assert.doesNotThrow(() => { const w = wake(S, now(7)), o = offer(w, C, now(7)); assert.ok(o.do); done(w, C, now(7), o, {}) }, `${k}: ${JSON.stringify(v)}`)
  }
})
test('German, saved: a file from somewhere else is not a copy', () => {
  for (const x of [null, [], {}, { lessons: {} }, { lessons: [], cards: {}, first: 1 }, { groups: [] }]) assert.equal(isCopy(x), false)
  assert.equal(isCopy(NEW()), true)
})
test('German, saved: a lesson that has changed keeps your place, not the screen', () => {
  const M = { stamp: 'a', R: { at: 9, miss: [2, 12], again: [3, 12], turn: 1, now: { place: '9' } } }
  assert.equal(fresh(structuredClone(M), 'a', 10).R.now.place, '9')
  const x = fresh(structuredClone(M), 'b', 8).R; assert.deepEqual([x.at, x.miss, x.again, x.turn, x.now], [7, [2], [3], 0, undefined])
})
test('German, review: only what somebody wrote from memory counts', () => {
  const D = 864e5, cards = Object.fromEntries(['Bist du', 'neu', 'Und du?'].map((w) => [w, newCard(0)])), go = (k, w, o) => graded(cards, { k, w }, { wrong: false, slipped: false, was: '', ...o }, D), moved = (x) => Object.keys(x).filter((w) => x[w] !== cards[w])
  for (const k of ['do', 'catch', 'order', 'write', 'listen', 'gap']) for (const wrong of [true, false]) assert.deepEqual(moved(go(k, ['Bist du', 'neu'], { wrong })), [], `${k} changed a card`)
  assert.deepEqual(moved(go('reply', ['neu', 'Und du?'], { was: 'Nein, ich bin Robin. Und du?' })), ['Und du?'])
  assert.deepEqual(moved(go('say', ['Und du?'])), ['Und du?']); assert.deepEqual(moved(go('reply', ['neu'], { wrong: true, was: 'Gurke' })), ['neu'])
  const [a, b, c] = [{}, { slipped: true }, { wrong: true }].map((o) => go('reply', ['neu'], { was: 'Bist du neu?', ...o }).neu.due); assert.ok(a > b && b >= c, `right ${a}, after a slip ${b}, wrong ${c}`)
  // Twice in one review: the worst counts, whichever came first
  for (const order of [[true, false], [false, true]]) { const before = {}; let x = cards; for (const wrong of order) x = graded(x, { k: 'reply', w: ['neu'] }, { wrong, was: wrong ? '' : 'neu' }, D, before); assert.equal(x.neu.due, go('reply', ['neu'], { wrong: true, was: '' }).neu.due) }
  { const before = {}; let x = cards; for (let i = 0; i < 2; i++) x = graded(x, { k: 'reply', w: ['neu'] }, { was: 'neu' }, D, before); assert.equal(x.neu.due, go('reply', ['neu'], { was: 'neu' }).neu.due) }
  // Help with a word counts for that word, and a word that was there is never called forgotten
  const due = (o) => { const x = go('reply', ['Bist du', 'neu'], o); return ['Bist du', 'neu'].map((w) => x[w].due) }
  const [b1, n1] = due({ was: 'Danke! Bist du neu?', first: 'Danke! Du bist neu?' }); assert.ok(b1 < n1, 'help with the order counts as hard for Bist du, and only for that')
  const [b2, n2] = due({ wrong: true, was: 'Bist du nue?' }), [b3] = due({ wrong: true, was: '' }); assert.ok(b2 > n2 || b2 >= b3, 'what was right in a wrong answer is not forgotten'); assert.notDeepEqual(go('reply', ['Bist du'], { wrong: true, was: 'Bist du nue?' })['Bist du'], go('reply', ['Bist du'], { wrong: true, was: '' })['Bist du'])
})
test('German, review: every new word has a sentence that asks for it from memory', () => {
  const has = (t, w) => ` ${plain(t ?? '')} `.includes(` ${plain(w)} `)
  for (const w of L.new) assert.ok(L.parts.flat().some(({ again: g, k }) => g?.w?.includes(w) && !SHOWN.includes(g.k ?? k) && !has(g.de, w)), `${w} is only ever shown`)
})
test('German: the hint after the same mistake twice never gives the whole sentence', () => {
  for (const [was, mine, want] of [['Ich bin Robin.', 'Ich är Robin', '*Ich b__ Robin.* Three letters'], ['Danke!', 'Tack', 'starts with *D*'], ['Guten Tag.', 'god dag', 'starts with *G*. The first word has 5'], ['Wie bitte? Komm rein!', 'Wi bitte kom rein', '*W__ bitte? K___ rein!*'], ['Ich bin neu.', 'ich bin neu hier', null], ['Ich bin neu.', 'Ich neu bin', 'first, and then *bin*'], ['Bist du neu?', 'Bist neu du?', 'starts with *bist*'], ['Guten Tag.', 'Tag Guten', null]]) { const h = holes(was, mine); if (want) { assert.ok(h.includes(want), `${was} / ${mine}: ${h}`); assert.ok(!h.includes(was)) } else assert.equal(h, '') }
})
