// The redone German course checks itself with scripts of its own. The quick ones run here. SLOW=1 runs the rest too, about a minute: after any change in docs/german/next/ or german/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('..', import.meta.url)), L = 'german/phases/1.8/lesson1.mjs'
const run = (...a) => spawnSync(process.execPath, a, { cwd: root, encoding: 'utf8' })
const quick = [
  ['lesson 1 follows the rules', 'german/check/lesson.mjs', L],
  ['its texts are short and plain', 'german/check/text.mjs', L],
  ['the map of the app holds', 'german/check/map.mjs', 'german/phases/2.1/map.mjs'],
  ['the colours can be read', 'german/check/colours.mjs'],
  ['what is saved on the phone is the newest', 'german/check/offline.mjs', 'check'],
  ['sixty days of review go as they should', 'german/check/weeks.mjs', 'all'],
], slow = [
  ['every answer gets the reply it should', 'german/check/judge.mjs', L],
  ['the table of answers still holds', 'german/check/answers.mjs'],
  ['each day offers the right thing next', 'german/check/today.mjs'],
  ['the doorbells can be solved, and answer what they should', 'german/check/bells.mjs'],
  ['nothing private', 'german/check/private.mjs'],
]
for (const [name, ...args] of process.env.SLOW ? [...quick, ...slow] : quick) test(`German, next: ${name}`, () => { const r = run(...args); assert.equal(r.status, 0, r.stdout.slice(-1500) + r.stderr.slice(-800)) })
test('German, next: the app has the lesson as it is written', () => {
  const f = new URL('../docs/german/next/lesson1.js', import.meta.url), was = readFileSync(f, 'utf8').replaceAll('\r\n', '\n'), r = run('german/check/build.mjs')
  assert.equal(r.status, 0, r.stderr); assert.equal(readFileSync(f, 'utf8').replaceAll('\r\n', '\n'), was, 'run node german/check/build.mjs')
})
test('German, next: the second hint never writes out a word that wasn\'t there', async () => {
  const { holes, plain } = await import('../docs/german/next/judge.js'), { default: lesson } = await import('../docs/german/next/lesson1.js')
  for (const right of new Set(lesson.parts.flat().filter((s) => ['reply', 'turn', 'say', 'write', 'build'].includes(s.k)).flatMap((s) => [...(s.ok ?? []), ...(s.again?.ok ?? [])]))) if (!/<name>/.test(right)) for (const mine of ['Guten Tag', 'Ich bist neu', 'Danke du', 'Komm', 'neu bist du']) {
    const shown = holes(right, mine).match(/\*[^*]+\*/g) ?? [], had = plain(mine).split(' ')
    if (/^Here it is/.test(holes(right, mine))) for (const w of plain(shown[0].replace(/\p{L}?_+/gu, ' ')).split(' ')) assert.ok(!w || had.includes(w), `${right} · ${mine} · ${holes(right, mine)}`)
  }
})
test('German, next: one slip says nothing about the other words in the sentence', async () => {
  const { graded } = await import('../docs/german/next/state.js'), { newCard } = await import('../docs/german/core.js'), t = Date.UTC(2027, 0, 4, 11), D = 864e5, s = { k: 'reply', w: ['Ich bin', 'neu'] }, m = {}
  const cards = graded({ 'Ich bin': newCard(t), neu: newCard(t) }, s, { first: 'Ich bist neu', was: 'Ich bin neu', slipped: true }, t + D, m)
  assert.deepEqual([m['Ich bin'].how, m.neu.how], ['hard', 'right']); assert.ok(cards['Ich bin'].due - t - D <= 5 * D)
  const old = { 'Ich bin': { ...cards['Ich bin'], last: t, due: t + 32 * D } }, later = graded(old, s, { first: 'neu', was: 'Ich bin neu', slipped: true }, t + 32 * D, {})
  assert.ok(later['Ich bin'].due - t - 32 * D <= 42 * D)
})
