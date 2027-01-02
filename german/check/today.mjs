// Made-up people press the main button, day after day. node german/check/today.mjs [the beginning of a name] prints that person's days and writes nothing
// Refuses a day that goes wrong, see no() below. Without a name it writes phases/2.1/days.md
import { writeFileSync } from 'node:fs'
import { EMPTY, wake, offer, done, plan, leave, jump, here, button, instead, LENGTHS } from '../../docs/german/next/today.js'
import { newCard, answerCard, due } from '../../docs/german/core.js'
import unit1 from '../phases/1.7/unit1.mjs'
const extras = (u, n) => [['listen', 1, 2], ['game', 2, 4], ['koeln', 3, 4], ['listen', 4, 3], ['game', 5, 4], ['listen', 7, 3], ['game', n, 4]].map(([k, after, min], i) => ({ id: `${u}.${k}.${i}`, do: k, name: { listen: `Listen, piece ${{ 0: 1, 3: 2, 5: 3 }[i]} of unit ${u}`, game: 'The doorbells', koeln: 'Köln' }[k], min, after, ...(k === 'koeln' && { from: 0 }), line: '(a line about it)' }))
export const course = { units: Array.from({ length: 10 }, (_, u) => { const n = u === 3 ? 9 : 8; return {
  title: u ? `unit ${u + 1}` : unit1.title, extras: extras(u + 1, n), abilities: u ? Array.from({ length: 6 }, (_, i) => ({ id: `a${i}`, name: `thing ${i + 1}` })) : unit1.test.map((a, i) => ({ id: `a${i}`, name: a.name })),
  lessons: Array.from({ length: n }, (_, i) => { const title = u ? `Lesson ${i + 1} of unit ${u + 1}` : unit1.lessons[i].title; return { title, easy: i === 4 || i === 7, parts: [5, 4, 4].map((min) => ({ name: title, min, line: '(what happened last in the story)' })), words: i === 4 || i === 7 ? 0 : 8 } }) } }) }
// Only when it's run by itself. The map borrows the course
if (/today\.mjs$/.test(process.argv[1])) {
const DAY = 864e5, T0 = Date.UTC(2027, 0, 4, 12), D0 = 20000
// has: minutes on a day, 0 for none. asks: taps a length first. goes: presses on even when told it's enough. show: which days are printed in days.md
const PEOPLE = [
  ['Five minutes every day', { days: 400, has: () => 5, show: [1, 12] }],
  ['Taps 5 every day', { days: 200, has: () => 5, asks: 5 }],
  ['Taps 5 every day, and it is hard', { days: 200, has: () => 5, asks: 5, skill: .8 }],
  ['Ten minutes every day', { days: 250, has: () => 10, show: [1, 12] }],
  ['Taps 10 every day', { days: 250, has: () => 10, asks: 10, show: [1, 8] }],
  ['Taps 10 every day, and it is hard', { days: 250, has: () => 10, asks: 10, skill: .8, show: [60, 72] }],
  ['Taps 15 every day, and it is hard', { days: 200, has: () => 15, asks: 15, skill: .77 }],
  ['Taps 15 every day', { days: 200, has: () => 15, asks: 15 }],
  ['A lesson a day', { days: 130, has: () => 20, show: [1, 12] }],
  ['A lesson a day, and it is hard', { days: 160, has: () => 20, skill: .8, show: [39, 48] }],
  ['An hour every Sunday, and nothing else', { days: 210, has: (d) => (d % 7 ? 0 : 60), asks: 60, show: [1, 64] }],
  ['An hour every Sunday, and it is hard', { days: 210, has: (d) => (d % 7 ? 0 : 60), asks: 60, skill: .8 }],
  ['An hour every Sunday, and five minutes on other days', { days: 120, has: (d) => (d % 7 === 6 ? 60 : 5), asks: 60, show: [13, 21] }],
  ['An hour every day', { days: 60, has: () => 60, asks: 60, show: [1, 5] }],
  ['Half an hour when there is time', { days: 120, has: (d) => [30, 0, 0, 15, 0, 30, 0][d % 7], asks: true, show: [1, 20] }],
  ['Half an hour when there is time, and it is hard', { days: 120, has: (d) => [30, 0, 0, 15, 0, 30, 0][d % 7], asks: true, skill: .75 }],
  ['Three lessons on a Sunday without asking for a plan', { days: 60, has: (d) => (d % 7 === 6 ? 70 : 13), goes: true, show: [7, 8] }],
  ['Two weeks away with a lesson half done', { days: 60, has: (d) => (d > 12 && d < 28 ? 0 : 20), leaves: 12, show: [12, 33] }],
  ['Misses four of six in the test', { days: 40, has: () => 20, missed: ['a1', 'a3', 'a4', 'a5'], show: [7, 13] }],
  ['Does lesson 2 again and leaves in the middle', { days: 30, has: () => 20, again: 5, show: [6, 7] }],
  ['Jumps to unit 2 and comes back', { days: 40, has: () => 20, jumps: [4, 7], show: [4, 9] }],
  ['Always presses the other button', { days: 60, has: () => 20, other: true, missed: ['a1', 'a3'], show: [2, 9] }],
  ['Presses the other button and leaves in the middle', { days: 40, has: () => 20, other: true, halfway: true }],
  ['Does the test and the practice from All lessons', { days: 40, has: () => 20, missed: ['a1', 'a3'], byhand: true, show: [8, 11] }],
]
const only = process.argv[2], bad = [], out = [], sums = [], LINES = new Map()
for (const [who, P] of PEOPLE) {
  if (only && !who.startsWith(only)) continue
  let S = EMPTY(), seed = 11, n = 0, most = 0, second = null, end = null, active = 0, gone = false, words = 0, mins = { review: 0, lesson: 0, game: 0, rest: 0 }
  const finished = new Set(), cards = {}; let dry = 0
  const lines = [], rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, no = (d, x) => bad.push(`${who}, day ${d + 1}: ${x}`), skill = P.skill ?? .88, tried = {}
  for (let d = 0; d < P.days; d++) {
    const min = P.has(d); if (!min) continue
    if (end && d > end + 2) break
    active++
    const now = () => ({ day: D0 + d, due: Math.ceil(due(cards, T0 + d * DAY).length / 1.5) }), wait = now().due, log = [], away = S.last === null ? 0 : D0 + d - S.last
    most = Math.max(most, wait)
    S = wake(S, now())
    const ask = P.asks === true || LENGTHS.includes(P.asks) && P.asks === min ? min : 0
    if (ask && S.first !== null) S = plan(S, now(), ask)
    if (P.again === d) { const o = { do: 'lesson', unit: 0, lesson: 1, part: 0, min: 2 }, place = [S.unit, S.lesson, S.part].join(); S = leave(S, now(), o, { min: 1 }); S = done(S, course, now(), o); if ([S.unit, S.lesson, S.part].join() !== place || S.left) no(d, 'doing something again moved the main button'); log.push('opens lesson 2 from All lessons, and leaves it in the middle') }
    if (P.jumps?.[0] === d) { S = jump(S, 1, 0); log.push('opens unit 2 in All lessons') }
    if (P.jumps?.[1] === d) { const s = S.skipped; S = jump(S, s.unit, s.lesson); const h = here(S, course); if (h.unit !== s.unit || h.lesson !== s.lesson || !h.part) no(d, 'going back began the lesson anew'); log.push('taps *Go back to lesson*') }
    if (P.byhand) { for (let n = 0; n < 2; n++) if (course.units[n].lessons.every((_, l) => S.lessons[`${n}.${l}`] < D0 + d)) { const T = S.test[n]; if (!T?.day) { for (let part = T?.part ?? 0; part < 3; part++) S = done(S, course, now(), { do: 'test', unit: n, part, min: 3 }, { missed: P.missed.filter((_, i) => i === part) }); log.push(`does the test of unit ${n + 1} from All lessons`) } else if (T.missed.length) { S = done(S, course, now(), { do: 'practice', unit: n, id: T.missed[0], min: 5 }, { passed: true }); log.push('practises one thing from All lessons') } } }
    let past = false, used = 0, last = null, k = 0, parts = 0, news = 0, stopped = false
    while (k++ < 25) {
      let o = offer(S, course, now())
      const first = o
      if (P.other && o.also) { o = o.also; if (P.halfway && !(k % 2)) { S = leave(S, now(), o, { min: 1 }); const r = offer(S, course, now()); if (!r.resume || r.name !== o.name || r.min !== 1) no(d, `left ${o.name} in the middle, and the button says ${r.name}`); o = r } }
      if (!o?.do || !o.name || !(o.min > 0) || !o.line || !o.main) { no(d, `an empty button: ${JSON.stringify(o)}`); break }
      if (!o.line.startsWith('(') && !LINES.has(o.line.replace(/\d+/g, '…'))) LINES.set(o.line.replace(/\d+/g, '…'), [o.line, `${o.enough ? '*Stop here*, ' : ''}*${button(o)}*`, `${who}, day ${d + 1}`])
      if (last && o.do === last.do && !o.enough && !['lesson', 'practice', 'test'].includes(o.do)) no(d, `${o.name} straight after ${last.name}`)
      if (o.do === 'review' && o.n > (away >= 14 ? 15 : 25)) no(d, `${o.n} things in one review`)
      if (k === 1 && wait && S.first !== null && o.do !== 'review') no(d, `${wait} things wait, and the day begins with ${o.name}`)
      past ||= !!o.enough || (o !== first && wait > 20); if (o.fresh && !past) { if (news >= (o.plan?.min ?? ask) / 10 && news >= 6) no(d, `too many new words: ${o.name}`); if (!ask && news >= 5) no(d, `a third lesson with new words: ${o.name}`); if (wait > 20 && away < 14 && news >= (ask >= 60 && now().due < 5 ? 4 : ask >= 30 ? 2 : 0)) no(d, `${wait} things wait, and it offers new words: ${o.name}`) }
      if (o.do === 'test' && Math.max(...course.units[o.unit].lessons.map((_, l) => S.lessons[`${o.unit}.${l}`])) === D0 + d) no(d, 'the test on the same day as the last lesson')
      if (last && !o.enough && ((last.do === 'lesson' && last.part < 2 && !last.again && o.do !== 'lesson') || (last.do === 'test' && last.part < 2 && o.do !== 'test'))) no(d, `${o.name} in the middle of ${last.name}`)
      const stop = o.enough ? !P.goes || news >= 6 : ask && S.plan ? false : used + o.min > min + 2
      if (o.enough && ((last?.do === 'test' && last.part < 2 && o.do !== 'test') || (last?.do === 'lesson' && last.part < 2 && !last.again && o.do !== 'lesson'))) no(d, `beside Stop here: ${o.name}, in the middle of ${last.name}`)
      if (stop && k > 1) { stopped = o.enough; log.push(`${o.enough ? '**Stop here**, and beside it ' : 'stops. Next: '}*${button(o)}*${/^\(/.test(o.line) ? '' : `. ${o.line}`}`); break }
      if (P.leaves === d && o.do === 'lesson' && o.part === 1 && !gone) { gone = true; S = leave(S, now(), o); S = { ...S, last: D0 + d, today: { ...S.today, min: 5 } }; log.push(`*${button(o)}*, and the cross in the middle`); break }
      log.push(`*${button(o)}*${o !== first && !o.resume ? ' (the other button)' : ''}${o.recap ? ' (first the last scene once more)' : ''}${o.also ? `, or *${instead(o.also)}*` : ''}`)
      used += o.min; last = o; mins[mins[o.do] === undefined ? 'rest' : o.do] += o.min
      let wrong = 0
      if (o.do === 'review' && !o.again) for (const id of due(cards, T0 + d * DAY).slice(0, Math.floor(o.n * 1.5))) { const ok = rnd() < skill; if (!ok) wrong++; cards[id] = answerCard(cards[id], ok ? 'right' : 'wrong', T0 + d * DAY) }
      const id = [o.do, o.unit, o.lesson, o.part].join(); if (!o.again && ['lesson', 'test'].includes(o.do)) { if (finished.has(id)) no(d, `${o.name} again, and it was done`); finished.add(id) }
      if (o.do === 'lesson' && !o.again) { const l = course.units[o.unit].lessons[o.lesson]; parts++; if (o.fresh) { news++; for (let i = 0; i < l.words / 2; i++) { cards[`w${n++}`] = newCard(T0 + d * DAY); words++ } } }
      S = done(S, course, now(), o, { wrong, passed: rnd() < .8, missed: o.do === 'test' ? P.missed?.filter((_, i) => i % 3 === o.part) : [] })
      if (o.do === 'test' && o.part === 2) for (const kind of ['listen', 'game', 'koeln']) if (!P.other && !course.units[o.unit].extras.some((e) => e.do === kind && S.heard[e.id])) no(d, `done with unit ${o.unit + 1} and never met ${kind}`)
    }
    dry = S.today.did.some((x) => ['lesson', 'test', 'practice'].includes(x)) ? 0 : dry + 1; if (dry > 5) no(d, `${dry} days of review and nothing else`)
    if (ask && !stopped && S.first !== D0 + d) no(d, `the ${ask} minutes ended without Stop here`)
    if (ask && !S.test[9]?.day && S.first !== D0 + d && (used > ask * 1.2 + 2 || used < ask * (wait > 20 ? .5 : .75) - 1)) no(d, `asked for ${ask} minutes and got ${used}`)
    if (ask >= 30 && !parts && wait <= (ask >= 60 ? 40 : 30) && !end && S.first !== D0 + d && !log.some((x) => x.includes('Test'))) no(d, `${ask} minutes and no lesson`)
    if (S.today.did.filter((x) => x === 'game').length > 2 && !P.goes) no(d, 'the same game more than twice')
    course.units.forEach((u, i) => { if (u.lessons.every((_, l) => S.lessons[`${i}.${l}`]) && !S.test[i]?.day) { tried[i] = (tried[i] ?? 0) + 1; if (tried[i] === 8) no(d, `the test of unit ${i + 1} is still not done`) } })
    if (S.test[0]?.missed?.length && D0 + d - S.test[0].day > 10) no(d, 'something from the test that nobody asks for')
    if (second === null && S.unit) second = d + 1; if (end === null && S.test[9]?.day) end = d + 1
    for (let i = 0; i < log.length; i++) { const m = /^\*((?:Go on|Begin): (.+), part )(\d) of 3, (\d+) min\*(.*)$/.exec(log[i]); if (!m) continue; let a = +m[3], j = i + 1, sum = +m[4]; while (log[j]?.startsWith(`*Go on: ${m[2]}, part ${a + 1} of 3, `)) { a++; sum += +/(\d+) min/.exec(log[j])[1]; j++ } if (j > i + 1) log.splice(i, j - i, `*${m[1].replace('part ', 'parts ')}${m[3]} to ${a}, ${sum} min*${m[5]}`) }
    lines.push([d + 1, `- **Day ${d + 1}**${wait ? `, ${wait} ${wait === 1 ? 'waits' : 'wait'}` : ''}, ${used} min: ${log.join(' → ')}`])
  }
  if (most > 60) no(P.days - 1, `${most} things waiting`)
  const total = Object.values(mins).reduce((a, b) => a + b), pc = (x) => `${Math.round(x / total * 100)}%`, weeks = (end ?? P.days) / 7
  sums.push(`| ${who} | ${second ?? '–'} | ${end ? `all done on day ${end}` : `unit ${S.unit + 1}, lesson ${Math.min(S.lesson + 1, 9)} on day ${P.days}`} | ${most} | ${Math.round(words / weeks)} | ${pc(mins.lesson)} | ${pc(mins.review)} | ${pc(mins.game)} |`)
  if (P.show) out.push(`## ${who}\n\n${lines.filter(([d]) => d >= P.show[0] && d <= P.show[1]).map(([, l]) => l).join('\n')}`)
  if (only) console.log(lines.map(([, l]) => l).join('\n'))
}
if (!only) writeFileSync(new URL('../phases/2.1/days.md', import.meta.url), `# The main button, day by day

Written by german/check/today.mjs. Made-up people press the button, with the same code and the same scheduler as the app. 88 answers in 100 are right, 80 or 75 for those who find it hard. Only some days are shown, and \`node german/check/today.mjs "Taps 15"\` prints all of somebody's. *stops* is where that person's time is up, and *or* is the other button. The lines from the story come with each lesson.

| Who | Unit 2 begins on day | Where they are | Most things waiting | New words a week | Time in lessons | In review | In the game |
|---|---|---|---|---|---|---|---|
${sums.join('\n')}

${out.join('\n\n')}

## Every line above the button, once

| The line | The button under it | First for |
|---|---|---|
${[...LINES.values()].map((x) => `| ${x.join(' | ')} |`).join('\n')}
`)
console.log(sums.join('\n')); console.log([...new Set(bad)].slice(0, 40).join('\n') || 'every day goes as it should', bad.length || '')
process.exit(bad.length ? 1 : 0)
}
