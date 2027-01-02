// Made-up people who did lesson 1 and then only review, for 60 days, with the app's own review. node german/check/weeks.mjs [the beginning of a name] prints that person's days and writes nothing. all: only looks
// Without a name it writes phases/3.3/weeks.md. Refuses: a word that was shown before it was asked for, the same sentence in the same version twice in a row, a word nobody asks for, more than 25 things on a day, a word that went wrong and isn't back the next day
import { writeFileSync, mkdirSync } from 'node:fs'
import { NEW, SHOWN, graded } from '../../docs/german/next/state.js'
import { waits, tasks, asked, dayOf } from '../../docs/german/next/review.js'
import { plain } from '../../docs/german/next/judge.js'
import { newCard } from '../../docs/german/core.js'
import L from '../phases/1.8/lesson1.mjs'
const DAY = 864e5, T0 = Date.UTC(2027, 0, 4, 11), has = (t, w) => ` ${plain(t ?? '')} `.includes(` ${plain(w)} `)
const PEOPLE = [['Knows nine of ten', .9], ['Knows three of four', .75], ['Knows half', .5], ['Knows everything', 1], ['Always stuck on *neu*', .9, { stuck: 'neu' }], ['Two weeks away after the first', .85, { away: [1, 15] }], ['Only on Sundays', .85, { only: 7 }], ['Solved every second sentence in the lesson', .85, { twice: true }], ['No voice on the phone', .85, { mute: true }]]
const check = process.argv[2] === 'all', only = check ? '' : process.argv[2], bad = [], out = []
for (const [who, skill, P = {}] of PEOPLE) {
  if (only && !who.replaceAll('*', '').startsWith(only)) continue
  let seed = 7, S = { ...NEW(), lessons: { '0.0': dayOf(T0) } }; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, no = (d, x) => bad.push(`${who}, day ${d}: ${x}`), lines = [], last = {}, times = {}, wrongOn = {}
  for (const w of L.new) S.cards[w] = newCard(T0)
  if (P.twice) for (const [a, part] of L.parts.entries()) part.forEach((s, b) => { if (s.again) S.twice[`${a}.${b}`] = dayOf(T0) })
  let most = 0, days = 0
  for (let d = 1; d <= 60; d++) {
    if (P.away && d >= P.away[0] && d < P.away[1] || P.only && d % P.only) continue
    const t = T0 + d * DAY, list = waits(S, t, !P.mute); if (!list.length) continue
    days++; most = Math.max(most, list.length); if (list.length > 25) no(d, `${list.length} things`)
    const before = {}, shown = [], row = [], all = tasks(S, list)
    for (const [i, r] of list.entries()) {
      const s = all[i], w = s.w ?? [], v = /^\d/.test(r) ? JSON.stringify([s.sit, s.do, s.ok]) : ''
      for (const x of w) if (!SHOWN.includes(s.k)) { times[x] = (times[x] ?? 0) + 1; if (shown.some((z) => has(z, x)) && !before[x]) no(d, `${r} asks for ${x}, which was on the screen before it`) ; if (has(s.de, x) || has(s.sit, x) || has(s.do, x)) no(d, `${r} shows ${x} itself`) }
      if (v && !SHOWN.includes(s.k)) { if (last[r] === v) no(d, `${r} in the same version as last time`); last[r] = v }
      const miss = w.filter((x) => P.stuck === x || rnd() > skill); miss.forEach((x) => { wrongOn[x] = d })
      const knew = w.filter((x) => !miss.includes(x)).join(' '); S.cards = graded(S.cards, s, { wrong: miss.length > 0, was: knew, first: knew }, t, before)
      if (w.length || r !== 'tonight') row.push(SHOWN.includes(s.k) ? `(${s.k})` : `${(s.ok?.[0] ?? '').replace('<name>', 'Robin')}${miss.length ? ` ✗ ${miss.join(', ')}` : ''}`); else row.push('Komm rein!')
      shown.push(...(s.ok ?? []).slice(0, 1), s.de ?? '', JSON.stringify(s.lines ?? ''))
    }
    const A = asked(S, list, before, t); S = { ...S, asked: A.asked, hard: A.hard, seen: { ...S.seen, ears: (S.seen.ears ?? 0) + 1, lie: S.seen.lie || list.includes('lie') } }
    for (const [x, b] of Object.entries(before)) if (b.how === 'wrong' && dayOf(S.cards[x].due) > dayOf(t) + 1) no(d, `${x} went wrong, and comes back after ${dayOf(S.cards[x].due) - dayOf(t)} days`)
    lines.push(`| ${d} | ${list.length} | ${row.join(' · ')} |`)
  }
  for (const w of L.new) if (w !== 'Komm rein!' && !times[w]) no(60, `${w} was never asked for`)
  const wait = L.new.map((w) => Math.round((S.cards[w].due - S.cards[w].last) / DAY)).sort((a, b) => a - b)
  out.push(`## ${who}\n\n${days} reviews in 60 days, at most ${most} things. At the end a word waits ${wait[0]} to ${wait.at(-1)} days.\n\n| Day | Things | What it asked for |\n|---|---|---|\n${lines.join('\n')}\n`)
  if (only) console.log(out.at(-1))
}
if (!only && !check) { mkdirSync(new URL('../phases/3.3/', import.meta.url), { recursive: true }); writeFileSync(new URL('../phases/3.3/weeks.md', import.meta.url), `# Sixty days of review after lesson 1\n\nWritten by german/check/weeks.mjs, with the app's own code. ✗ went wrong. In brackets: something to tap or to hear, which says nothing about a word. Lessons after the first would bring more to ask, so this is the thinnest the review gets.\n\n${out.join('\n')}`) }
console.log(bad.length ? [...new Set(bad)].slice(0, 40).join('\n') + `\n${bad.length} things wrong` : 'the review goes as it should'); process.exitCode = bad.length ? 1 : 0
