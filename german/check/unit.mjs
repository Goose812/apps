// Checks a unit's plan against the word list and the rules that can be counted, and writes it as a page to read.
// node german/check/unit.mjs german/phases/1.7/unit1.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const file = resolve(process.argv[2]), { default: U } = await import(pathToFileURL(file))
const bad = [], no = (rule, t) => bad.push(`rule ${rule}: ${t}`)
const flat = (t) => t.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\d']+/gu, ' ').replace(/'/g, ' ').trim()
const words = {}
{
  let u = 0, l = 0
  for (const raw of readFileSync(new URL('../phases/1.5/words.txt', import.meta.url), 'utf8').split('\n')) {
    const t = raw.trim()
    if (!t || t[0] === '#' || t[0] === '+') continue
    if (t[0] === '=') { u = +t.slice(1); continue }
    if (t[0] === '@') { l = parseInt(t.slice(1)) || 0; continue }
    if (u !== U.n) continue
    const [de, forms, , en, m = ''] = t.split(';').map((x) => x.trim()), key = /^(der|die|das) /.test(de) ? de.split(',')[0] : de
    ;(words[l] ??= []).push({ key, de, forms, know: m.includes('k'), size: +(/\(=(\d+)\)/.exec(en)?.[1] ?? 1) })
  }
}
const NUM = { 'eins bis vier': 'eins zwei drei vier' }
const toks = (w) => flat(`${w.de} ${w.forms} ${NUM[w.key] ?? ''} ${w.key.startsWith('die ') || w.key.startsWith('der ') ? w.de : ''}`).split(' ')
const known = new Set('renate mila kemal paul lotte schäfer pütz nowak frau herr köln bonn radio ich du bin bist und ist der die das ein eine englisch english oh hello'.split(' '))
const byLesson = {}, taught = {}
const needs = (where, L, t) => {
  if (!t.ok || t.tiles || /^the whole talk$/.test(t.ok)) return
  for (const a of t.ok.split(' / ')) {
    let x = ` ${flat(a)} `
    if (t.read) x = x.replace(` ${flat(t.read)} `, ' ')
    for (const k of L.only) if (x.includes(` ${k} `)) no(1, `${where}: "${a}" needs "${k}", which is only to recognise`)
    for (const w of x.trim().split(' ')) if (w && !/^\d+$/.test(w) && !L.useful.has(w) && !`${t.tr ?? ''}`.toLowerCase().includes(w) && !['boot', 'paket'].includes(w)) no(1, `${where}: "${a}" needs "${w}", which isn't to use yet`)
  }
}
for (const L of U.lessons) {
  const ws = words[L.n] ?? [], use = ws.filter((w) => !w.know), rec = ws.filter((w) => w.know), n = use.reduce((a, w) => a + w.size, 0)
  byLesson[L.n] = { L, use, rec, n }
  L.useful = new Set([...Object.values(byLesson).flatMap((b) => b.use.flatMap(toks)), ...'renate mila kemal paul lotte nowak frau herr köln bonn du bist ich bin ja nein ist ein eine hallo'.split(' '), ...L.n >= 7 ? ['der', 'die', 'das'] : []])
  L.only = Object.values(byLesson).flatMap((b) => b.rec.map((w) => flat(w.de.split(/[,…]/)[0]))).filter((x) => x.includes(' '))
  if (L.easy ? n : n > 8) no(1, `lesson ${L.n}: ${n} new words`)
  if (rec.length > 4) no(1, `lesson ${L.n}: ${rec.length} to recognise`)
  for (const w of use) taught[w.key] = L.n
  for (const w of ws) for (const t of toks(w)) known.add(t)
  for (const f of ['title', 'place', 'tonight', 'when', 'before', 'now', 'open', 'joke']) if (!L[f]) no(f === 'tonight' ? 11 : 18, `lesson ${L.n}: no ${f}`)
  if (L.easy && L.rule) no(7, `lesson ${L.n} has nothing new, so no rule`)
  if (L.written) continue
  for (const f of ['happens', 'scene', 'ask', 'you', 'fork', 'back']) if (!L[f]) no(18, `lesson ${L.n}: no ${f}`)
  const min = L.easy ? 8 : 4, lines = L.scene.length
  if (lines < min || lines > 12) no(5, `lesson ${L.n}: ${lines} lines in the scene, ${min} to 12`)
  const odd = new Set()
  for (const [, de, tr = ''] of [...L.scene, ...(L.second ?? [])]) for (const t of flat(de).split(' ')) if (t && !known.has(t) && !flat(tr).split(' ').includes(t)) odd.add(t)
  if (odd.size) no(21, `lesson ${L.n}: in a scene, not taught and not translated: ${[...odd].join(', ')}`)
  const glossed = [...L.scene, ...(L.second ?? [])].filter((x) => x[2]).length
  if (glossed > 2 * (L.second ? 2 : 1)) no(21, `lesson ${L.n}: ${glossed} translated in a scene`)
  // Words to recognise: somebody says each, and no answer needs one
  const heard = ` ${[...L.scene, ...(L.second ?? []), ...(L.also ?? [])].map((x) => flat(x[1])).join(' | ')} `
  for (const w of rec) if (![w.de.split(/[,…]/)[0], w.key.replace(/^(der|die|das) /, ''), ...w.forms.split(',')].some((x) => flat(x) && heard.includes(` ${flat(x)} `))) no(19, `lesson ${L.n}: nobody says "${w.key}"`)
  for (const t of [...L.you, ...Object.values(L.again).flat(), ...(L.comes ?? [])]) needs(`lesson ${L.n}`, L, t)
  for (const t of L.you) for (const x of flat(t.ok.replace(/\bthe whole talk\b/g, '')).split(' ')) if (x && !known.has(x) && !/^\d+$/.test(x) && !(t.tr ?? '').toLowerCase().includes(x) && !(t.react ?? '').toLowerCase().includes(x) && !['boot', 'paket', 'name'].includes(x)) no(21, `lesson ${L.n}: "${t.do}" needs "${x}"`)
  if (L.you.filter((t) => t.me).length < 2) no(6, `lesson ${L.n}: fewer than two true things about yourself`)
  if (L.you.filter((t) => t.ear).length < L.you.length * .35) no(5, `lesson ${L.n}: ${L.you.filter((t) => t.ear).length} of ${L.you.length} main tasks by ear`)
  if (L.rule && L.you.filter((t) => t.r === L.rule.id).length < 3) no(7, `lesson ${L.n}: under three main tasks on its own rule`)
}
// Rule 4: in two of the next three lessons, across the border into the next unit
const meet = (key, n) => n <= U.lessons.length ? key in (byLesson[n].L.back ?? {}) : key in (U.next?.[n - U.lessons.length] ?? {})
const table = []
for (const [key, n] of Object.entries(taught)) {
  const at = [n + 1, n + 2, n + 3].filter((x) => meet(key, x)), open = Math.max(0, n + 3 - U.lessons.length - 2)
  table.push([key, n, at])
  if (at.length < 2) no(4, `"${key}" (lesson ${n}) comes back only in ${at.join(', ') || 'none'} of the next three`)
}
for (const L of U.lessons) for (const k of Object.keys(L.back ?? {})) if (!(taught[k] < L.n)) no(4, `lesson ${L.n}: "${k}" isn't from an earlier lesson`)
// And at least once in this unit it is you who says it again
for (const [key, n] of Object.entries(taught)) if (n <= 5) {
  const w = byLesson[n].use.find((x) => x.key === key), forms = [w.de.split(/[,…?]/)[0], ...w.forms.split(',')].map(flat).filter(Boolean)
  const say = U.lessons.filter((L) => L.n > n).flatMap((L) => [...L.you, ...Object.values(L.again).flat(), ...(L.comes ?? [])].flatMap((t) => t.ok.split(' / ').map((x) => ` ${flat(x)} `)))
  if (!say.some((x) => forms.some((f) => x.includes(` ${f} `)))) no(4, `after lesson ${n} you never say "${key}" yourself`)
}
// Rule 7: two tasks in each of the next three lessons
for (const L of U.lessons) if (L.rule) for (let i = L.n + 1; i <= L.n + 3; i++) {
  const t = i <= U.lessons.length ? byLesson[i].L.again?.[L.rule.id]?.filter((x) => x.do && x.ok) : i === U.lessons.length + 1 ? U.next?.rules?.[L.rule.id] : 0
  const own = i <= U.lessons.length ? byLesson[i].L.you?.filter((x) => x.r === L.rule.id).length ?? 0 : 0
  if (t !== 0 && (t?.length ?? 0) + own < 2) no(7, `${L.rule.id}: ${(t?.length ?? 0) + own} tasks in lesson ${i}, two needed`)
}
if (new Set(U.lessons.map((L) => L.tonight)).size < U.lessons.length) no(11, 'the same sentence for tonight twice')
const easy = U.lessons.filter((L) => L.easy).length
if (easy < U.lessons.length / 4) no(1, `${easy} lessons with nothing new`)
// Words that are easy to mix up aren't new together
for (const p of [['wo', 'wer'], ['links', 'rechts'], ['oben', 'unten'], ['Und du?', 'Und dir?'], ['Und dir?', 'Und Ihnen?'], ['bis', 'bitte']]) if (taught[p[0]] && taught[p[0]] === taught[p[1]]) no(1, `${p.join(' and ')} are new together`)
if (!U.lessons.some((L) => L.koeln?.sources?.length >= 2)) no(49, 'no piece of Köln with two sources')
// Rule 10: the test
const all = new Set(U.lessons.flatMap((L) => [...(L.scene ?? []), ...(L.second ?? [])].map((x) => flat(x[1])).concat([...(L.you ?? []), ...Object.values(L.again ?? {}).flat(), ...(L.comes ?? [])].flatMap((t) => t.ok.split(' / ').map(flat)))))
let heard = 0
for (const a of U.test) {
  const ear = a.tasks.filter((t) => t.ear), wr = a.tasks.filter((t) => !t.ear)
  heard += ear.length
  if (a.tasks.length !== 3 || ear.length !== 1 || wr.length !== 2) no(10, `"${a.can}": two written and one heard`)
  for (const t of ear) if (all.has(flat(t.ear))) no(10, `"${t.ear}" was in a lesson`)
  for (const t of wr) for (const o of t.ok.split(' / ')) if (!o.includes('…') && all.has(flat(o))) no(10, `"${o}" was in a lesson`)
  for (const t of a.tasks) for (const x of flat(`${t.ear ?? ''} ${t.ear ? '' : t.ok}`).split(' ')) if (x && !known.has(x) && !(t.tr ?? '').includes(x)) no(10, `test: "${x}" was never taught`)
  for (const t of wr) needs('test', U.lessons.at(-1), t)
}
// An hour: the German of a game or a listening piece has been in a lesson before it
{
  let n = 0
  for (const [name, h] of U.hours ?? []) for (const [what, , de] of h) {
    if (/^Lesson/.test(what)) { n = +what.slice(7); continue }
    if (!de) continue
    const k = new Set('renate mila kemal paul nowak köln bonn the suitcase hallo ja nein ich du der die das ist dom fertig oh'.split(' '))
    for (let i = 1; i <= n; i++) for (const w of [...byLesson[i].use, ...byLesson[i].rec]) for (const t of toks(w)) k.add(t)
    for (const t of flat(de).split(' ')) if (t && !k.has(t)) no('hour', `${name}, ${what}: "${t}" hasn't been in a lesson yet`)
  }
}
// Rule 8, for somebody who does two or three lessons an evening: what waits the next days
const evenings = []
{
  const { newCard, answerCard, due } = await import('../../docs/german/core.js')
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cards = {}, DAY = 864e5
  for (let d = 0; d < 7; d++) {
    const now = Date.UTC(2027, 2, 1, 19) + d * DAY, ids = due(cards, now), n = Math.ceil(ids.length / 1.5)
    if (d) evenings.push(n)
    for (const id of ids.slice(0, 37)) cards[id] = answerCard(cards[id], rnd() < .88 ? 'right' : 'wrong', now)
    for (const [what] of U.hours[d]?.[1] ?? []) if (/^Lesson/.test(what)) for (const w of byLesson[+what.slice(7)].use) for (let i = 0; i < w.size; i++) cards[w.key + i] = newCard(now)
  }
  if (Math.max(...evenings) > 25) no(8, `three evenings of an hour: ${evenings.join(', ')} waiting`)
}
for (const [name, h] of U.hours ?? []) { const m = h.reduce((a, x) => a + x[1], 0); if (m < 45 || m > 62) no('hour', `${name}: ${m} minutes`); for (let i = 1; i < h.length; i++) if (h[i][0].split(/[ :,]/)[0] === h[i - 1][0].split(/[ :,]/)[0] && !/^If/.test(h[i][0])) no('hour', `${name}: ${h[i][0]} twice in a row`); if (h.filter((x) => /^Lesson/.test(x[0]) && !byLesson[+x[0].slice(7)].L.easy).length > 2) no('hour', `${name}: more than two lessons with new words`) }

const say = (s) => s.map(([who, de, tr]) => `> **${who}:** ${de}${tr ? ` *(${tr})*` : ''}`).join('\n>\n')
writeFileSync(file.replace(/\.mjs$/, '.md'), `# Unit ${U.n}, ${U.title}

Written by german/check/unit.mjs from ${file.split(/[\\/]/).pop()} and the word list. Change those. **Spoilers** for this unit.

${U.time}

| | Lesson | New to use | To recognise | Rule | For tonight |
|---|---|---|---|---|---|
${U.lessons.map((L) => `| ${L.n} | ${L.title} | ${byLesson[L.n].use.map((w) => w.key).join(' · ') || '–'} | ${byLesson[L.n].rec.map((w) => w.key).join(' · ') || '–'} | ${L.rule?.text ?? '–'} | ${L.tonight} |`).join('\n')}
${U.lessons.map((L) => `
## ${L.n}. ${L.title}
*${L.place}*

- **Before** ${L.before}
- **Now** ${L.now}
- **Left open** ${L.open}
- **For tonight** *${L.tonight}* ${L.when}
- ${L.rule ? `**Rule** *${L.rule.text}*${L.rule.more ? ` ${L.rule.more}` : ''} (${L.rule.from})` : L.easy ? '**Nothing new to use, and no rule.** A longer scene' : '**No rule**'}${L.sound ? `\n- **Sound** ${L.sound}` : ''}
${L.written ? `\nWritten out in [${L.written}](${L.written}).` : `
${L.happens}

**First you hear**

${say(L.scene)}

*${L.ask}*
${L.also ? `\n**Also said** ${L.also.map(([w, d]) => `${w}: *${d}*`).join(' · ')}\n` : ''}${L.second ? `\n**${L.secondWith ?? 'Then, with you in it'}**\n\n${say(L.second)}\n` : ''}
**Then it's you**
${L.you.map((t) => `- ${t.do} → *${t.ok}*${[t.ear && 'by ear', t.r && `rule ${t.r}`, t.me && 'true about you', t.aloud && 'aloud', t.kind].filter(Boolean).map((x) => ` · ${x}`).join('')}${t.react ? ` → ${t.react}` : ''}${t.read ? ' · you read it off what you see' : ''}${t.tiles ? ' · tiles' : ''}${t.slip ? `\n  - ${t.slip}` : ''}${t.note ? `\n  - ${t.note}` : ''}`).join('\n')}

**What you choose** ${L.fork}
${L.koeln ? `\n**Köln** ${L.koeln.what} *${L.koeln.lines}* Sources: ${L.koeln.sources.join('; ')}.\n` : ''}${L.picture ? `\n**The picture** ${L.picture}\n` : ''}
**Comes back** ${Object.entries(L.back).map(([k, v]) => `*${k}* (${v})`).join(' · ')}${L.comes ? `\n\n**You say it again** ${L.comes.map((t) => `${t.do} → *${t.ok}*`).join(' ')}` : ''}

**Rules that come back** ${Object.entries(L.again).map(([k, v]) => `${k}: ${v.map((t) => `${t.do} → *${t.ok}*`).join(' ')}`).join(' · ')}`}

**Joke** ${L.joke}`).join('\n')}

## The next unit has to bring back
${Object.entries(U.next).filter(([k]) => k !== 'rules').map(([k, v]) => `- Lesson ${k}: ${Object.entries(v).map(([a, b]) => `*${a}* (${b})`).join(' · ')}`).join('\n')}
- Rules: ${Object.entries(U.next.rules).map(([k, v]) => `${k}: ${v.map((t) => `${t.do} → *${t.ok}*`).join(' ')}`).join(' · ')}

## An hour
${U.hours.map(([n, h]) => `- **${n}:** ${h.map(([a, m]) => `${a} (${m})`).join(' → ')}. ${h.reduce((a, x) => a + x[1], 0)} min`).join('\n')}

*Listen* is a short new scene: what happens in the house when you aren't in the room. *The house today* is one picture of it with what you changed: the name on the bell, the card, the saucer, the calendar. After three such evenings a made-up learner has ${evenings.join(', ')} sentences waiting on the days after, at most 25 a day.

## The test
Opens the day after the last lesson. ${U.test.length * 3} tasks. You have an ability when two of its three are right. What you don't have is named, with *Practise …, 5 min*. Nothing is locked: you can go on to the next unit either way.

${U.test.map((a) => `**You can ${a.can}**\n${a.tasks.map((t) => `- ${t.ear ? `Hear: *${t.ear}* ` : ''}${t.do} → ${t.ear ? t.ok : `*${t.ok}*`}${t.outOf ? ` (1 of ${t.outOf})` : ''}`).join('\n')}`).join('\n\n')}

**And then** ${U.last}
`)
console.log(table.map(([k, n, at]) => `${k} (${n}): ${at.join(' ')}`).join(' · '))
console.log(Object.values(byLesson).map((b) => `${b.L.n}: ${b.n}+${b.rec.length}`).join('  '))
console.log(bad.join('\n') || 'nothing against the rules')
process.exit(bad.length ? 1 : 0)
