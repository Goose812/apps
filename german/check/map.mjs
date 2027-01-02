// Checks the map of screens and writes it as a page. node german/check/map.mjs german/phases/2.1/map.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { EMPTY, wake, offer, plan, leave, button, instead } from '../../docs/german/next/today.js'
import { course as C } from './today.mjs'
const file = resolve(process.argv[2]), { default: M } = await import(pathToFileURL(file)), bad = []
const by = Object.fromEntries(M.screens.map((s) => [s.id, s])), all = (s) => [...(s.main ? [s.main] : []), ...s.taps]
// What the main button says in each of the moments, from the app's own code
const KIND = { install: 'install', lesson: 'lesson', review: 'review', test: 'test', practice: 'practice', game: 'game', listen: 'listen', koeln: 'koeln', write: 'write' }
const moments = M.moments.map(([when, m, d]) => {
  const now = { day: 50, due: d.due ?? 0, iphone: d.iphone }; let S = EMPTY()
  // Everything before the place is done, ten days ago or when the moment says
  if (m.at) S = { ...S, first: 1, last: m.away ? 50 - m.away : 49, unit: m.at[0], lesson: m.at[1], part: m.at[2], lately: m.lately ?? [20], lessons: Object.fromEntries(Array.from({ length: m.at[1] }, (_, l) => [`0.${l}`, 50 - (m.ended ?? 10)])), offered: Object.fromEntries(C.units[0].extras.filter((x) => x.after < m.at[1] || m.offered?.includes(x.after)).map((x) => [x.id, true])), test: m.test ? { 0: { part: 3, day: 49, missed: m.test } } : {} }
  S = wake(S, now); Object.assign(S.today, { reviews: m.review ? 1 : 0, news: (m.fresh ?? 0) * 2, light: !!m.light, parts: m.fresh ? 6 : 0, waited: m.waited ?? now.due })
  if (m.used) { S = plan(S, now, m.used); S.today.min = m.used } else if (m.plan) S = plan(S, now, m.plan)
  if (m.left) S = leave(S, now, offer(S, C, now), { min: 2 })
  return [when, offer(S, C, now)]
})
const next = Object.values(KIND), links = (s) => all(s).flatMap(([, to]) => (to === 'next' ? next : ['here', 'back', 'out', 'from'].includes(to) ? [] : [to])).concat(s.after ?? [])
for (const s of M.screens) {
  for (const t of links(s)) if (!by[t]) bad.push(`${s.id}: leads to "${t}", which isn't there`)
  if (!s.alone || !s.for || !s.shows) bad.push(`${s.id}: doesn't say what it is for, what it shows, or why it isn't part of another`)
  if (!links(s).length && !all(s).some(([, to]) => ['back', 'from'].includes(to))) bad.push(`${s.id}: no way out`)
  if (!s.run && !s.part && s.id !== M.first && s.id !== 'install' && !s.taps.some(([x]) => x === 'back')) bad.push(`${s.id}: no arrow back`)
  if (s.run && !s.taps.some(([x]) => x === 'The cross')) bad.push(`${s.id}: no cross`)
}
// Rule 31: at most six things to tap on the first screen, and two taps from there to a task
if (all(by[M.first]).length > 6) bad.push(`rule 31: ${all(by[M.first]).length} things to tap on the first screen`)
const far = { [M.first]: 0 }, q = [M.first]
while (q.length) { const a = q.shift(); for (const t of links(by[a])) if (!(t in far)) { far[t] = far[a] + 1; q.push(t) } }
for (const s of M.screens) { if (!(s.id in far)) bad.push(`${s.id}: nothing leads to it`); else if (far[s.id] > 3) bad.push(`${s.id}: ${far[s.id]} taps away`) }
// Rule 38: one name for one place
const to = {}
for (const s of M.screens) for (const [label, t] of all(s)) if (!['here', 'next', 'out', 'back', 'from'].includes(t)) (to[label] ??= new Set()).add(t)
for (const [l, t] of Object.entries(to)) if (t.size > 1 && !['back', 'The cross'].includes(l)) bad.push(`rule 38: "${l}" leads to ${[...t].join(' and ')}`)
// Every name stands in the table in WRITING.md
const table = readFileSync(new URL('../WRITING.md', import.meta.url), 'utf8').match(/\| Name \|[\s\S]*?\n\n/)[0]
for (const s of M.screens) if (!table.includes(`**${s.name}**`)) bad.push(`rule 38: "${s.name}" isn't in WRITING.md's table`)
// Every button's words stand in WRITING.md's list
const words = readFileSync(new URL('../WRITING.md', import.meta.url), 'utf8').match(/\*\*Buttons:\*\*[^\n]*/g).join(' · ').replace(/\*/g, ''), listed = new Set(words.replace(/^Buttons:/, '').split(/ · |\n|: (?=[A-Z5])/).map((x) => x.replace(/ \(.*?\)\.?|\.$/g, '').trim())), names = new Set([...M.screens.map((s) => s.name), 'Go on: …, … min', 'I don\'t know'])
for (const s of M.screens) for (const [l] of all(s)) if (!l.startsWith('~') && !['back', 'The cross'].includes(l)) for (const x of l.split(' · ')) if (!listed.has(x) && !names.has(x)) bad.push(`${s.id}: the button "${x}" isn't in WRITING.md's list`)
// From everywhere back to the first screen
for (const s of M.screens) { const seen = new Set([s.id]), w = [s.id]; while (w.length) for (const t of ((id) => [...links(by[id]), ...(all(by[id]).some(([, x]) => x === 'from') ? [M.first] : [])])(w.shift())) if (!seen.has(t)) { seen.add(t); w.push(t) } if (!seen.has(M.first)) bad.push(`${s.id}: no way back to ${M.first}`) }
// The days: each tap has to be there, on the screen you're on, and lead where it says. Something finished has the buttons of done
for (const [day, ...steps] of M.days) { let at = M.first; for (const [label, where] of steps) { const t = where.split(':')[0], on = [by[at], ...(by[at].run ? [by.done] : [])].flatMap(all), hit = on.find(([l, x]) => (l.replace(/^~/, '') === label || l.startsWith(`${label}:`) || (/^(Go on|Begin)$/.test(label) && /^Go on/.test(l)) || l.split(' · ').includes(label)) && (x === t || (x === 'next' && (next.includes(t) || t === 'done')) || ['back', 'from'].includes(x))); if (!hit) bad.push(`${day}: "${label}" on ${at} doesn't lead to ${t}`); if (!['here', 'out', 'done'].includes(t)) at = t } }
for (const [w, o] of moments) if (!by[KIND[o.do]]) bad.push(`${w}: ${o.do}`)
for (const [w, where] of M.wishes) for (const x of where.split(', ')) if (!by[x.split(':')[0]]) bad.push(`wish "${w}": no screen ${x}`)
const nm = (t) => ({ from: 'where you came from', here: 'stays here', back: 'where you came from', out: 'another app or page', next: 'what comes next' })[t] ?? by[t].name, from = (id) => M.screens.filter((s) => links(s).includes(id)).map((s) => s.name)
writeFileSync(file.replace(/\.mjs$/, '.md'), `# The map

Written by german/check/map.mjs from ${file.split(/[\\/]/).pop()}. Change that. ${M.screens.length} entries, of which ${M.screens.filter((s) => s.run).length} are the same screen with other tasks in it.

## What the main button says
After everything you finish. On Start it is the same, without *Stop here*. One piece of code decides it, the same one as in the app ([today.js](../../../docs/german/next/today.js)), and these lines come out of it. In [days.md](days.md) twenty-four made-up people press it for months, and every line it can say stands at the end.

| When | The button | The line above it | Beside it |
|---|---|---|---|
${moments.map(([w, o]) => `| ${w} | ${o.enough ? `*Stop here*, and beside it **${button(o)}**` : `**${button(o)}**`} | ${/^\(/.test(o.line) ? '*from the story*' : o.line} | ${o.also ? `*${instead(o.also)}*: ${o.also.name}` : ''} |`).join('\n')}

## When you leave in the middle

| | Saved | Next time |
|---|---|---|
${M.leave.map((r) => `| ${r.join(' | ')} |`).join('\n')}

## Errands, tap by tap
${M.days.map(([d, ...x]) => `- **${d}:** ${x.map(([l, t]) => { const [id, note] = t.split(': '); return `*${l === 'back' ? 'The arrow back' : l}*${id === 'here' ? '' : ` → ${nm(id)}`}${note ? ` (${note})` : ''}` }).join(', ')}`).join('\n')}

## What the owner asked for, and where it is
${M.wishes.map(([w, x]) => `- ${w}: ${x.split(', ').map((y) => by[y.split(':')[0]].name + (y.includes(':') ? ` (${y.split(': ')[1]})` : '')).join(', ')}`).join('\n')}

## Every screen
${M.frame}
${M.screens.map((s) => `
### ${s.name}
${s.only ? `*Only: ${s.only}*\n\n` : ''}**For** ${s.for}
**Shows** ${s.shows}
**Why it isn't part of another** ${s.alone}
${s.main ? `**Main button** *${s.main[0]}* → ${nm(s.main[1])}${s.main[2] ? `. ${s.main[2]}` : ''}\n` : ''}${s.taps.length ? `**Also** ${s.taps.map(([l, t, n]) => `${l.startsWith('~') ? l.slice(1) : `*${l === 'back' ? 'The arrow back' : l}*`} → ${nm(t)}${n ? ` (${n})` : ''}`).join(' · ')}\n` : ''}**Comes from** ${from(s.id).join(', ') || '–'}${s.id === M.first ? '' : ` · ${far[s.id]} ${far[s.id] === 1 ? 'tap' : 'taps'} from Start`}`).join('\n').replace(/\n\*\*/g, '  \n**')}
`)
console.log(bad.join('\n') || 'nothing against the rules')
process.exit(bad.length ? 1 : 0)
