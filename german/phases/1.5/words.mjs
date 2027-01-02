// Checks the word list and writes words.md. node german/phases/1.5/words.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const here = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
const flat = (t) => t.toLowerCase().replaceAll('ß', 'ss').replace(/<[^>]+>|\*/g, ' ').replace(/[^\p{L}\d]+/gu, ' ').trim()
let bad = 0
const fault = (t) => { console.log(t); bad++ }

export const U = []
let u, group
for (const [i, raw] of here('words.txt').split('\n').entries()) {
  const l = raw.trim()
  if (!l || l.startsWith('#')) continue
  if (l.startsWith('=')) { u = { n: +l.slice(1), groups: [] }; U.push(u) }
  else if (l.startsWith('@')) { group = { name: l.slice(1).trim(), back: [], words: [] }; u.groups.push(group) }
  else if (l.startsWith('+')) group.back.push(...l.slice(1).split(/, (?![^(]*\))/).map((x) => x.trim()).filter(Boolean))
  else {
    const c = l.split(';').map((x) => x.trim())
    if (c.length !== 5 && c.length !== 6) fault(`line ${i + 1}: ${c.length} parts: ${l}`)
    const [de, forms, sv, en, m, like] = c
    if (/f/.test(m) !== !!like) fault(`line ${i + 1}: a trap says what it looks like: ${de}`)
    const key = /^(der|die|das) /.test(de) ? de.split(',')[0] : de
    group.words.push({ de, key, forms, sv, en, like, m: m ?? '', u: u.n, know: /k/.test(m), phrase: /p/.test(m) })
  }
}
const all = U.flatMap((x) => x.groups.flatMap((g) => g.words)), use = all.filter((w) => !w.know)
// "sechs, sieben, acht" is three words. "dreizehn bis zwanzig" is counted by the two or three that are new in kind, as its line says with (=3)
const size = (w) => +(/\(=(\d+)\)/.exec(w.en)?.[1] ?? 1)
const sum = (ws) => ws.reduce((a, w) => a + size(w), 0)
const count = {}
for (const x of U) {
  const ws = x.groups.flatMap((g) => g.words), n = sum(ws.filter((w) => !w.know)), k = ws.filter((w) => w.know).length
  count[x.n] = [n, k]
  const max = x.n === 4 ? 56 : 48
  if (n > max) fault(`unit ${x.n}: ${n} words to use, at most ${max}`)
  if (k > 32) fault(`unit ${x.n}: ${k} to recognise, at most 32`)
  if (x.n === 1) for (const g of x.groups) { const a = sum(g.words.filter((w) => !w.know)), b = g.words.filter((w) => w.know).length; if (a > 8 || b > 4) fault(`lesson ${g.name}: ${a} to use, ${b} to recognise`) }
}
const total = sum(use)
if (total < 400 || total > 480) fault(`${total} words to use in all, should be 400 to 480`)
// Twice in the list: only when it is recognised first and used later
for (const [i, w] of all.entries()) { const e = all.findIndex((x) => x.key === w.key); if (e < i && !(all[e].know && !w.know)) fault(`twice: ${w.de} (${all[e].u}, ${w.u})`) }
// Rule 4, by unit: each word is used again in the next one, in a named situation
U.forEach((x, i) => {
  const next = U[i + 1]
  if (!next) return
  const back = next.groups.flatMap((g) => g.back), here = x.groups.flatMap((g) => g.words), mine = here.filter((w) => !w.know).map((w) => w.key)
  for (const w of mine) if (!back.includes(w)) fault(`unit ${x.n}: "${w}" doesn't come back in ${next.n}`)
  for (const b of back) if (!here.some((w) => w.key === b)) fault(`unit ${next.n}: "${b}" is said to come back, but isn't in ${x.n}`)
})
// What the grammar of each unit brings, and names
const GRAMMAR = {
  1: 'ich du bin bist ist ja nein nicht hallo wie', 2: 'er sie es wir der die das ein eine sind meine deine hat habt hast im mein dein', 3: 'den einen keinen kein keine ihre ihr sie dem achtzehn welche welcher welches dieser diese dieses diesen euro',
  4: 'euer eure seid habt kommt geht an auf ab aus am um mit meinen', 5: 'mich dich ihn kann kannst können muss musst müssen darf will hin wem fangen', 6: 'habe hat haben war warst waren hatte sein seine seinen ihren unsere', 7: 'soll geh komm nimm warte bleib bin dem der einem einer meinem meiner beim vom zum zur seinen', 8: 'im am auf dem in der ihm',
  7.5: 'jahren', 9: 'mir dir ihm ihr uns euch ihnen wen wem', 10: 'ins ans auf den in die zum',
}
const NUMBERS = 'eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf', MONTHS = 'januar februar märz april mai juni juli august september oktober november dezember montag dienstag mittwoch donnerstag freitag'
// Seen on a sign before the word is taught, with its meaning on the spot
const SPOT = { 2: 'kürbis preis oktober warteliste', 3: 'juni' }
const NAMES = 'oh anna petra renate mila kemal kaya derya pütz nowak schäfer becker brandt jonas weber lotte paul hamburg ice köln neumarkt opa oma herr frau dom l r m birnbaum parzelle'
const known = (n) => {
  const s = new Set(NAMES.split(' '))
  for (const w of all) if (w.u <= n) for (const t of flat(`${w.de} ${w.forms}`).split(' ')) s.add(t)
  for (const t of NUMBERS.split(' ')) s.add(t)
  if (n >= 4) for (const t of MONTHS.split(' ')) s.add(t)
  for (const t of (SPOT[n] ?? '').split(' ')) s.add(t)
  for (const t of [...s]) s.add(t.replaceAll('ß', 'ss'))
  for (const [g, t] of Object.entries(GRAMMAR)) if (+g <= n) for (const x of t.split(' ')) s.add(x.replaceAll('ß', 'ss'))
  return s
}
// Everything you say in 1.1 and everything that can be read in 1.2
const unitOf = {}
for (const l of here('../1.3/units.md').split('## All 46 moments')[1].split('\n')) { const c = l.split('|').map((x) => x.trim()); if (/^\d+$/.test(c[1] ?? '')) for (const n of c[2].match(/\d+/g) ?? []) unitOf[n] = +c[1] }
const say = []
for (const l of here('../1.1/moments.md').split('\n')) { const c = l.split('|').map((x) => x.trim()); if (/^\d+$/.test(c[1] ?? '')) for (const s of c[4].split(' · ')) say.push([unitOf[c[1]], s, `moment ${c[1]}`]) }
const table = here('../1.2/story.md').split('## Everything that can be read')[1]
const read = here('../1.3/grammar.mjs').split('const READ = {')[1].split('\n}')[0].match(/^ {2}'([^']+)'/gm).map((x) => flat(x))
for (const l of table.split('**In the jar**')[0].split('\n')) { const c = l.split('|').map((x) => x.trim()); if (/^\d+$/.test(c[1] ?? '') && !/phone/.test(c[2])) say.push([+c[1], c[3].replace(/\*[^*]+\*/g, ' · '), `read in ${c[1]}: ${c[2]}`]) }
for (const [n, part] of [[9, table.split('**In the jar**')[1].split("**Lotte's letter**")[0]], [10, table.split("**Lotte's letter**")[1].split('## Where the ending')[0]]]) for (const l of part.split('\n')) if (l.startsWith('> ')) say.push([n, l.slice(2), `read in ${n}`])
// What you say yourself in 1.1 is made of words to use, or learned whole
const usable = (n, t) => {
  let line = ` ${flat(t)} `
  const ws = all.filter((w) => w.u <= n && !w.know), ph = ws.filter((w) => w.phrase || / /.test(w.key.replace(/^(der|die|das|sich) /, '')))
  for (const p of ph) for (const part of flat(p.de).split(/ … |…/).map((x) => x.trim()).filter((x) => x.length > 2)) line = line.replace(` ${part} `, ' ')
  const on = new Set([...FREE, ...ws.filter((w) => !ph.includes(w)).flatMap((w) => flat(`${w.de} ${w.forms}`).split(' '))])
  return line.split(' ').filter((x) => x && !on.has(x))
}
const FREE = new Set('hallo ja nein schweden köln am im ein eine einen so du ich wie sie es ist bin bist wir ihr er meine dein deine den mich minuten oh'.split(' ')), moment = {}
for (const [n, t, w] of say) if (w.startsWith('moment')) (moment[w] ??= []).push([t, usable(Math.max(n, 2) + 1, t)])
const cant = Object.entries(moment).flatMap(([w, ls]) => ls.filter(([, h]) => h.length).map(([t, h]) => `${t} (${w}: ${h})`))
console.log(`lines you say in 1.1 with a word that isn't to use yet: ${cant.length} of ${Object.values(moment).flat().length}\n  ${cant.join('\n  ')}`)
for (const [w, ls] of Object.entries(moment)) { const ok = ls.filter(([, h]) => !h.length).length; if (ok < ls.length / 3) fault(`${w}: only ${ok} of ${ls.length} lines are made of words to use`) }
const missing = {}
for (const [n, s, where] of say) {
  const k = known(n)
  for (const bit of s.split(/ · | \/ |(?<=[.!?]) /)) {
    if (read.some((r) => flat(bit) && (r.includes(flat(bit)) || flat(bit).includes(r)))) continue
    for (const t of flat(bit).split(' ')) if (t && !/^\d/.test(t) && t.length > 1 && !k.has(t)) (missing[t] ??= []).push(`${n} (${where})`)
  }
}
const needed = new Set(say.flatMap(([, t]) => flat(t).split(' ')))
console.log(`recognised, but in no moment and nothing to read: ${all.filter((w) => w.know && !flat(`${w.key.replace(/^(der|die|das) /, '')} ${w.forms} ${w.de}`).split(' ').some((t) => t.length > 2 && !['der', 'die', 'das'].includes(t) && needed.has(t))).map((w) => `${w.key} (${w.u})`).join(', ')}`)
for (const [t, w] of Object.entries(missing)) fault(`"${t}" is needed in ${w.join(', ')}`)
// No fillers: every word to use is said or read somewhere in 1.1, 1.2 or 1.3, in some form
const corpus = ` ${flat(['../1.1/moments.md', '../1.2/story.md', '../1.3/units.md', '../1.3/grammar.mjs', '../1.4/example.mjs', '../1.4/tasks.md'].map(here).join(' '))} `
const filler = use.filter((w) => !flat(`${w.key.replace(/^(der|die|das|sich) /, '')} ; ${w.forms}`).split(' ').some((t) => t.length > 1 && (corpus.includes(` ${t} `) || (t.length > 4 && corpus.includes(` ${t.slice(0, -1)}`)))))
const lines = here('lines.txt').split('\n').filter((l) => /^\d/.test(l)).map((l) => l.split('|').map((x) => x.trim()))
for (const w of filler) if (!lines.some(([n, k]) => +n === w.u && k === w.key)) fault(`nobody says "${w.key}" (${w.u})`)
for (const l of here('lines.txt').split('\n').filter((x) => x.startsWith('+'))) { const [n, k] = l.slice(1).split('|').map((x) => x.trim()); if (!all.some((w) => w.u === +n - 1 && w.key === k)) fault(`lines: ${k} doesn't come back in ${n}`) }
for (const [n, k, t] of lines) {
  const w = use.find((x) => x.u === +n && x.key === k), de = flat(t.replace(/(^|– )[^:–]+:/g, ' '))
  if (!w) { fault(`lines: ${k} isn't to use in ${n}`); continue }
  if (!flat(`${k.replace(/^(der|die|das) /, '')} ${w.forms} ${w.de}`).split(' ').some((f) => f.length > 2 && !['der', 'die', 'das'].includes(f) && ` ${de}`.includes(` ${f}`))) fault(`lines: "${k}" isn't in "${t}"`)
  const ok = known(+n)
  for (const x of de.split(' ')) if (x && !/^\d/.test(x) && !ok.has(x) && !ok.has(x.replace(/(e|er|es|en|em)$/, ''))) console.log(`look: "${x}" in the line for ${k} (${n}) isn't known yet`)
}
// Words that get mixed up don't meet in the same lesson of unit 1
for (const pair of [['wie', 'wo'], ['wo', 'wer'], ['wer', 'wie'], ['links', 'rechts'], ['oben', 'unten'], ['und dir', 'und ihnen'], ['und du', 'und dir'], ['wer', 'wem']]) for (const g of U[0].groups) if (pair.every((p) => g.words.some((w) => flat(w.de) === p))) fault(`look: ${pair.join(' and ')} in the same lesson, ${g.name}`)
// Rule 8. A made-up learner does a lesson a day, and each review goes well 88 times in 100 (FSRS, as in the app). Recognise-only words aren't reviewed.
// A review sentence asks for one to three words that are due. Here it's two, and words used again in the lesson of the day aren't counted off
const { newCard, answerCard, due } = await import('../../../docs/german/core.js')
const DAY = 864e5, start = Date.UTC(2027, 0, 4, 12), lessons = []
for (const x of U) { const ws = x.groups.flatMap((g) => g.words).filter((w) => !w.know).flatMap((w) => Array.from({ length: size(w) }, (_, i) => `${w.key}.${w.u}.${i}`)), per = x.n === 1 ? ws.length / 6 : 8; for (let i = 0; i < (x.n === 4 ? 9 : 8); i++) lessons.push(i === 4 || i === 7 ? [] : ws.splice(0, Math.ceil(per))); if (ws.length) lessons.at(-1).push(...ws) }
// What is served is never more than 25. What counts is how many would be waiting.
export function load({ gap = 0, skill = .88, seed = 7, each = 1.5, days = 90 } = {}) {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cards = {}, wait = []
  let easy = 0, l = 0, end = 0
  for (let d = 0; d < days; d++) {
    const now = start + d * DAY
    if (gap && d >= 40 && d < 40 + gap) { wait.push(0); continue }
    const ids = due(cards, now), n = Math.ceil(ids.length / each), back = gap && d >= 40 && d < 55 + gap
    wait.push(n)
    for (const id of ids.slice(0, Math.floor((back ? 15 : 25) * each))) cards[id] = answerCard(cards[id], rnd() < skill ? 'right' : 'wrong', now)
    // More than 20 sentences waiting: today's lesson is one without new words
    if (n > 20) { easy++; continue }
    for (const id of lessons[l++] ?? []) cards[id] = newCard(now)
    if (l >= lessons.length && !end) end = d + 1
  }
  return { wait, easy, end }
}
for (const skill of [.88, .8]) for (const each of [2, 1.5]) {
  const runs = Array.from({ length: 20 }, (_, i) => load({ skill, each, seed: 7 + i * 101, days: 200 })), mid = (a) => a.sort((x, y) => x - y)[10]
  const at = (d) => mid(runs.map((r) => r.wait[d])), most = runs.map((r) => Math.max(...r.wait))
  for (const d of [30, 60]) if (at(d) > 25) fault(`rule 8: ${skill * 100}% right, ${each} words a sentence: ${at(d)} waiting on day ${d}`)
  console.log(`${skill * 100}% right, ${each} words a sentence: waiting on day 30 ${at(30)}, day 60 ${at(60)}, worst day ${mid(most)}, worst of all ${Math.max(...most)}. At most 25 a day, about 7 min. Days without new words because of it: ${mid(runs.map((r) => r.easy))}. All ${lessons.length} lessons done on day ${mid(runs.map((r) => r.end))}`)
}
const MARK = { s: 'sv', e: 'en', b: 'both', f: '**trap**' }
writeFileSync(new URL('words.md', import.meta.url), `# The words

Written by [words.mjs](words.mjs) from [words.txt](words.txt). **${total}** to use and **${all.length - use.length}** to recognise. *Italics* are learned whole. The last column: related to Swedish (sv), English (en), both, or a trap. Under each situation stands what comes back there from the unit before.

| Unit | ${U.map((x) => x.n).join(' | ')} |
|---|${U.map(() => '---|').join('')}
| To use | ${U.map((x) => count[x.n][0]).join(' | ')} |
| To recognise | ${U.map((x) => count[x.n][1]).join(' | ')} |

${U.map((x) => `## ${x.n}\n\n${x.groups.map((g) => `### ${g.name}\n\n${g.back.length ? `Comes back: ${g.back.join(' · ')}\n\n` : ''}${g.words.length ? `| German | Forms | Swedish | English | |\n|---|---|---|---|---|\n${g.words.map((w) => `| ${w.phrase ? `*${w.de}*` : w.de}${w.know ? ' (recognise)' : ''} | ${w.forms} | ${w.sv} | ${w.en.replace(/ \(=\d+\)/, '')} | ${[...w.m].map((c) => MARK[c]).filter(Boolean).join(', ')}${w.like ? `: ${w.like}` : ''} |`).join('\n')}\n` : ''}`).join('\n')}`).join('\n')}`)
console.log(JSON.stringify(count), total, 'to use,', all.length - use.length, 'to recognise,', say.length, 'texts,', bad, 'faults')
process.exit(bad ? 1 : 0)
