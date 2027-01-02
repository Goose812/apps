// Made-up people press the main button, day after day. node german/check/today.mjs [name of one of them]
// Refuses: an empty button, the same thing twice in a row, a third lesson with new words, a day that doesn't begin with review, a test on the same day, something nobody ever meets. Writes phases/2.1/days.md
import { writeFileSync } from 'node:fs'
import { EMPTY, wake, offer, done, plan, leave, button, PLANS } from '../../docs/german/next/today.js'
import { newCard, answerCard, due } from '../../docs/german/core.js'
import unit1 from '../phases/1.7/unit1.mjs'
const parts = (title, names) => [5, 4, 4].map((min, i) => ({ name: names?.[i] ?? title, min, line: `(what happened last in ${title})` }))
const extras = (u, n) => [['listen', 1, 2], ['game', 2, 4], ['koeln', 3, 4], ['listen', 4, 3], ['game', 5, 4], ['listen', 7, 3], ['game', n, 4]].map(([k, after, min], i) => ({ id: `${u}.${k}.${i}`, do: k, name: { listen: `Listen, piece ${i + 1}`, game: 'The doorbells', koeln: 'Köln' }[k], min, after, ...(k === 'koeln' && { from: 0 }), line: `(a line about it)` }))
export const course = { units: Array.from({ length: 10 }, (_, u) => { const n = u === 3 ? 9 : 8; return {
  title: u ? `unit ${u + 1}` : unit1.title, extras: extras(u + 1, n), abilities: u ? Array.from({ length: 6 }, (_, i) => ({ id: `a${i}`, name: `thing ${i + 1}` })) : unit1.test.map((a, i) => ({ id: `a${i}`, name: a.can })),
  lessons: Array.from({ length: n }, (_, i) => { const title = u ? `Lesson ${i + 1} of unit ${u + 1}` : unit1.lessons[i].title; return { title, easy: i === 4 || i === 7, parts: parts(title), words: i === 4 || i === 7 ? 0 : 8 } }) } }) }
const DAY = 864e5, T0 = Date.UTC(2027, 0, 4, 12)
// has: minutes on a day, 0 for none. asks: taps a length first. goes: presses on even when told it's enough. leaves: the cross in the middle on that day
const PEOPLE = [
  ['Five minutes every day', { days: 400, has: () => 5 }],
  ['Ten minutes every day', { days: 300, has: () => 10 }],
  ['A lesson a day', { days: 130, has: () => 20 }],
  ['A lesson a day, and it is hard', { days: 90, has: () => 20, skill: .8 }],
  ['An hour every Sunday, and nothing else', { days: 70, has: (d) => (d % 7 ? 0 : 60), asks: 60 }],
  ['An hour every Sunday, and five minutes on other days', { days: 60, has: (d) => (d % 7 === 6 ? 60 : 5), asks: 60 }],
  ['Three lessons on a Sunday without asking for a plan', { days: 50, has: (d) => (d % 7 === 6 ? 70 : 13), goes: true }],
  ['Two weeks away with a lesson half done', { days: 50, has: (d) => (d > 12 && d < 28 ? 0 : 20), leaves: 12 }],
  ['Misses four of six in the test', { days: 40, has: () => 20, missed: ['a1', 'a3', 'a4', 'a5'] }],
  ['Half an hour when there is time', { days: 50, has: (d) => [30, 0, 0, 15, 0, 30, 0][d % 7], asks: true }],
]
// Only when it's run by itself. The map borrows the course
if (/today\.mjs$/.test(process.argv[1])) {
const only = process.argv[2], bad = [], out = [], sums = []
for (const [who, P] of PEOPLE) {
  if (only && !who.startsWith(only)) continue
  let S = EMPTY(), seed = 11, n = 0; const cards = {}, rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, lines = [] , no = (d, x) => bad.push(`${who}, day ${d + 1}: ${x}`)
  let most = 0, firstUnit = null, all = null, newDays = 0, active = 0, tried = 0, kinds = new Set(), gone = false
  for (let d = 0; d < P.days; d++) {
    const min = P.has(d); if (!min) continue
    active++
    const now = () => ({ day: d, due: Math.ceil(due(cards, T0 + d * DAY).length / 1.5) })
    const wait = now().due; most = Math.max(most, wait)
    S = wake(S, now())
    const ask = P.asks === true ? min : min === 60 ? P.asks : 0, log = []
    if (ask && PLANS[ask] && S.first !== null) S = plan(S, now(), ask)
    let used = 0, last = null, fresh = 0, k = 0, parts = 0
    const away = S.last === null ? 0 : d - S.last
    while (k++ < 20) {
      const o = offer(S, course, now())
      if (!o?.do || !o.name || !(o.min > 0) || !o.line) { no(d, `an empty button: ${JSON.stringify(o)}`); break }
      if (last && o.do === last.do && !['lesson', 'practice', 'test'].includes(o.do)) no(d, `${o.name} straight after ${last.name}`)
      if (o.do === 'review' && o.n > (away >= 14 ? 15 : 25)) no(d, `${o.n} things in one review`)
      if (k === 1 && wait && S.first !== null && o.do !== 'review') no(d, `${wait} things wait, and the day begins with ${o.name}`)
      if (o.fresh && !o.enough && fresh >= (o.plan?.of >= 60 ? 3 : 2)) no(d, `a third lesson with new words: ${o.name}`)
      if (o.fresh && !o.enough && wait > 20 && away < 14 && !(o.plan?.of >= 30 && fresh < 1) && !(o.plan?.of >= 60)) no(d, `${wait} things wait, and it offers new words: ${o.name}`)
      if (o.do === 'test' && S.ended[o.unit] === d) no(d, 'the test on the same day as the last lesson')
      const stop = o.enough ? !P.goes || fresh >= 3 : ask ? !o.plan : used + o.min > min + 2
      if (stop && k > 1) { log.push(`${o.enough ? '**Stop here**, and beside it ' : 'stops. Next: '}*${button(o)}*${/^\(/.test(o.line) ? '' : `. ${o.line}`}`); break }
      if (P.leaves === d && o.do === 'lesson' && o.part === 1 && !gone) { gone = true; S = leave(done(S, course, now(), { do: 'nothing', min: 1 }), now(), o); log.push(`*${button(o)}*, and the cross in the middle`); break }
      log.push(`*${button(o)}*${o.plan ? ` (${o.plan.left} of ${o.plan.of} min left)` : ''}${o.recap ? ' (first the last scene once more)' : ''}${o.also ? `, or *${button(o.also)}*` : ''}`)
      used += o.min; last = o; kinds.add(o.do)
      if (o.do === 'review') for (const id of due(cards, T0 + d * DAY).slice(0, Math.floor(o.n * 1.5))) cards[id] = answerCard(cards[id], rnd() < (P.skill ?? .88) ? 'right' : 'wrong', T0 + d * DAY)
      if (o.do === 'lesson') { const l = course.units[o.unit].lessons[o.lesson]; parts++; if (o.part < 2) for (let i = 0; i < l.words / 2; i++) cards[`w${n++}`] = newCard(T0 + d * DAY); if (o.part === 2 && !l.easy) fresh++ }
      S = done(S, course, now(), o, { missed: o.do === 'test' ? P.missed?.filter((_, i) => i % 3 === o.part) : [] })
    }
    if (ask >= 30 && !parts && !log.some((x) => x.includes('Test')) && S.first !== d) no(d, 'a long evening with nothing new')
    if (S.today.did.filter((x) => x === 'game').length > 3) no(d, 'the same game more than three times')
    if (S.test[0]?.missed?.length && d - S.test[0].day > 6) no(d, 'a thing from the test nobody asks for')
    if (all === null && S.test[9]?.day) all = d + 1
    if (parts) newDays++
    if (ask && Math.abs(used - ask) > ask * .25 + 1 && S.first !== d) no(d, `asked for ${ask} minutes and got ${used}`)
    if (firstUnit === null && S.unit > 0) { firstUnit = d + 1; tried = active }
    if (firstUnit && !S.test[0]?.day && active > tried + 6) no(d, 'the test of unit 1 is still not done')
    if (S.test[0]?.day === d) for (const kind of ['listen', 'game', 'koeln']) if (!kinds.has(kind)) no(d, `done with unit 1 and never met ${kind}`)
    // Parts of one lesson that come straight after each other, as one
    for (let i = 0; i < log.length; i++) { const m = /^\*((?:Go on|Begin): (.+), part )(\d) of 3, (\d+) min\*(.*)$/.exec(log[i]); if (!m) continue; let n = +m[3], k = i + 1, sum = +m[4]; while (log[k]?.startsWith(`*Go on: ${m[2]}, part ${n + 1} of 3, `)) { n++; sum += +/(\d+) min/.exec(log[k])[1]; k++ } if (k > i + 1) log.splice(i, k - i, `*${m[1].replace('part ', 'parts ')}${m[3]} to ${n}, ${sum} min*${m[5]}`) }
    lines.push(`- **Day ${d + 1}**${wait ? `, ${wait} ${wait === 1 ? 'waits' : 'wait'}` : ''}, ${used} min: ${log.join(' → ')}`)
  }
  sums.push(`| ${who} | ${firstUnit ? `day ${firstUnit}` : 'not yet'} | ${all ? `all done on day ${all}` : `unit ${S.unit + 1}, lesson ${S.lesson + 1} on day ${P.days}`} | ${most} | ${newDays} of ${active} |`)
  const show = { 'Ten': 12, 'Five': 12, 'A lesson a day': 16, 'A lesson a day, and it is hard': 0 }[who] ?? { Five: 12, Ten: 12 }[who.split(' ')[0]] ?? 99
  const from = who.startsWith('Two weeks') ? lines.slice(9, 20) : who.startsWith('Misses') ? lines.slice(7, 18) : lines.slice(0, Math.min(show, 12))
  if (from.length && show) out.push(`## ${who}\n\n${from.join('\n')}`)
  if (only) console.log(lines.join('\n'))
}
if (!only) writeFileSync(new URL('../phases/2.1/days.md', import.meta.url), `# The main button, day by day

Written by german/check/today.mjs. Made-up people press the button, with the same code and the same scheduler as the app. 88 answers in 100 are right, 80 for the one who finds it hard. Only the days that say something are shown. The lines about the story come with each lesson. *Stops* is where that person's time is up. *or* is the other button, *The next lesson instead*.

| Who | Unit 2 begins | Where they are | Most things waiting | Days with a piece of a lesson |
|---|---|---|---|---|
${sums.join('\n')}

${out.join('\n\n')}
`)
console.log(sums.join('\n')); console.log([...new Set(bad)].slice(0, 40).join('\n') || 'every day goes as it should', bad.length || '')
process.exit(bad.length ? 1 : 0)
}
