// Checks the rounds of the doorbell game: exactly one answer, and no line that can be left out. node german/check/doorbells.mjs
// The game will make its own houses with the same rules. A clue is a test on where somebody lives: 0 is unten.
import { pathToFileURL } from 'node:url'
export const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
export const solve = (names, clues) => perms(names.map((_, i) => i)).map((p) => Object.fromEntries(names.map((n, i) => [n, p[i]]))).filter((h) => clues.every(([, test]) => test(h)))
export const ROUNDS = [
  { id: '1, first house', names: ['Anna', 'Emre', 'Otto'], clues: [
    ['Anna: Ich wohne nicht oben.', (h) => h.Anna !== 2], ['Emre: Ich wohne nicht oben und nicht unten.', (h) => h.Emre === 1]] },
  { id: '1, second house', names: ['Anna', 'Simon', 'Emre', 'Otto'], clues: [
    ['Simon: Ich wohne nicht unten und nicht im ersten Stock.', (h) => h.Simon > 1], ['Anna: Ich wohne nicht unten und nicht ganz oben.', (h) => h.Anna === 1 || h.Anna === 2], ['Emre: Ich wohne im zweiten Stock.', (h) => h.Emre === 2]] },
  { id: '1, third house', names: ['Mira', 'Emre', 'Simon', 'Otto'], clues: [
    ['Mira: Ich wohne nicht im zweiten Stock und nicht ganz oben.', (h) => h.Mira < 2], ['Simon: Ich wohne nicht im zweiten Stock und nicht unten.', (h) => h.Simon === 1 || h.Simon === 3], ['Otto: Ich wohne unten.', (h) => h.Otto === 0]] },
  { id: '3', names: ['Anna', 'Simon', 'Emre', 'Otto'], clues: [
    ['Simon: Ich bin müde. Otto ist ganz oben.', (h) => h.Otto === 3], ['Anna: Ich wohne nicht unten.', (h) => h.Anna !== 0], ['Emre: Ich wohne im ersten Stock.', (h) => h.Emre === 1]] },
]
// Level 2: two facts about each, every question is answered with one of them. The most questions the best player can need
const FACTS = { Otto: [0, 0], Anna: [0, 1], Emre: [1, 0], Simon: [1, 1] }
const key = (left, asked) => JSON.stringify([left.map((p) => p.join('')).sort(), asked])
const memo = {}
export function worst(left = perms(Object.keys(FACTS)), asked = '') {
  if (left.length === 1) return 0
  const k = key(left, asked)
  if (memo[k] !== undefined) return memo[k]
  let best = 99
  for (let w = 0; w < 4; w++) for (let f = 0; f < 2; f++) {
    const a = left.filter((p) => FACTS[p[w]][f] === 0), b = left.filter((p) => FACTS[p[w]][f] === 1)
    if (a.length && b.length) best = Math.min(best, 1 + Math.max(worst(a), worst(b)))
  }
  return (memo[k] = best)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0
  for (const r of ROUNDS) {
    const s = solve(r.names, r.clues), spare = r.clues.filter((_, i) => solve(r.names, r.clues.filter((_, j) => j !== i)).length === 1)
    console.log(r.id, s.length === 1 ? JSON.stringify(s[0]) : `${s.length} ANSWERS`, spare.length ? `CAN BE LEFT OUT: ${spare.map((c) => c[0])}` : '')
    if (s.length !== 1 || spare.length) bad++
  }
  console.log('level 2: a good player needs at most', worst(), 'questions')
  process.exit(bad || worst() > 5 ? 1 : 0)
}
