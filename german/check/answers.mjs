// The table of step 3.2: about twenty answers to every writing task of lesson 1 and of the first reviews, and what the app says to each.
// node german/check/answers.mjs            does the app still answer as in german/phases/3.2/answers.json? npm test asks the same
// node german/check/answers.mjs write      writes the table anew, answers.json and answers.md. Read what changed (git diff) before you keep it
import { readFileSync, writeFileSync } from 'node:fs'
import { alone, judge, plain, fill, second } from '../../docs/german/next/judge.js'
import L from '../phases/1.8/lesson1.mjs'
import X from '../phases/2.2/more.mjs'
const name = 'Robin', WRITTEN = ['gap', 'write', 'reply', 'turn', 'lie', 'build']
/** What somebody who knows Swedish and English puts when the German word won't come */
const ELSE = { ich: ['jag', 'I', 'ish'], bin: ['är', 'am', 'bist', 'ben'], bist: ['är', 'are', 'bin', 'bis'], du: ['you', 'do'], neu: ['ny', 'new', 'nue', 'noi'], und: ['och', 'and'], nein: ['nej', 'no', 'nien'], ja: ['yes'], danke: ['tack', 'thanks', 'danka'], guten: ['god', 'gutten', 'gute'], tag: ['dag', 'tack'], wie: ['vi', 'we'], bitte: ['bitter', 'bite'], komm: ['kom', 'come', 'kommen'], rein: ['in', 'rien'], hund: ['dog', 'hunt'], ein: ['en', 'a', 'eine'] }
const OFF = ['Guten Tag!', 'Danke!', 'Wie bitte?', 'Komm rein!', 'Bist du neu?', 'Ich bin Robin.', 'Ich bin ein Hund.', 'Nein, danke.', 'Und du?', 'Ja.'], ODD = ['Keine Ahnung', 'Ich möchte ein Bier', 'I have no idea', 'asdf']

/** Every sentence that is asked for: [where, the task] */
export function tasks() {
  const out = []
  L.parts.forEach((p, a) => p.forEach((s, b) => { if (!WRITTEN.includes(s.k)) return; out.push([`${a + 1}.${b + 1}`, s]); if (s.again?.ok) out.push([`${a + 1}.${b + 1} again`, second(s)]) }))
  for (const k of ['tonight', 'lie', 'lie2']) { out.push([k, alone(X[k])]); if (X[k].again?.ok) out.push([`${k} again`, second(X[k])]) }
  // Once the lie is found, the app asks what to write instead
  return out.map(([at, s]) => [at, s.k === 'lie' ? { ...s, do: s.fix } : s])
}
const cap = (t) => t[0].toUpperCase() + t.slice(1)
/** Right, right another way, nearly, wrong, and something else altogether */
export function answers(s) {
  const a = [], ok = [...s.ok, ...(s.too ?? [])].map((t) => fill(t, name)), add = (...ts) => { for (const t of ts) if (t && !a.some((x) => plain(x) === plain(t) && x === t)) a.push(t) }, w = ok[0].split(' ')
  if (s.k === 'gap') { const g = ok[0].split(', '); return [ok[0], ok[0].toLowerCase(), [...g].reverse().join(', '), g.map(() => g[0]).join(', '), g.map(() => g.at(-1)).join(', '), ...['är', 'am', 'are', 'ist', 'ben', 'bis', 'heiße', 'sind', 'neu'].flatMap((x) => [[x, ...g.slice(1)].join(', '), [...g.slice(0, -1), x].join(', ')])].filter((x, n, l) => l.indexOf(x) === n).slice(0, 18) }
  if (s.k === 'build') { const T = s.tiles, swap = (x, y) => w.map((z) => (plain(z) === x ? y : z)).join(' '); add(...ok, [...w].reverse().join(' '), ...w.map((_, i) => (w.length > 1 ? w.toSpliced(i, 1).join(' ') : '')), ...T.map((x) => `${w.join(' ')} ${x}`).slice(0, 3), ...w.slice(1).map((_, i) => w.toSpliced(i, 2, w[i + 1], w[i]).join(' ')), swap('bin', 'bist'), swap('bist', 'bin'), swap('ich', 'du'), T.join(' '), T.slice(0, 2).join(' ')); return a.slice(0, 20) }
  add(...ok.slice(0, 5), ok[0].toLowerCase().replace(/[.!?,]/g, ''))
  add(...(s.but ?? []).map((b) => b.if.split('|').find((x) => !/^[~?^]/.test(x))).filter(Boolean).slice(0, 5).map((x) => cap(fill(x, name))))
  w.forEach((x, i) => { const r = ELSE[plain(x)]; if (r) add(...r.slice(0, 2).map((y) => w.with(i, x[0] === x[0].toUpperCase() ? cap(y) : y).join(' '))) })
  if (w.length > 1) add(w.slice(0, -1).join(' '), w.slice(1).join(' '), w.toSpliced(w.length - 2, 2, w.at(-1), w.at(-2)).join(' '))
  add(...OFF.slice(0, 6), ...ODD.slice(0, 2), ODD[3])
  return a
}
/** What the app says the first time, and when it's the second mistake */
export const say = (s, t) => { const one = judge(s, t, { lesson: L, name }), two = ['slip', 'mark'].includes(one.as) ? judge(s, t, { lesson: L, name, tries: 1 }) : null; return [one.as, one.say, ['right', 'slip', 'mark'].includes(one.as) ? '' : one.was ?? '', one.why ?? '', two ? [two.as, two.say, two.was ?? '', two.why ?? ''].filter(Boolean).join(' ') : ''] }
const FILE = new URL('../phases/3.2/answers.json', import.meta.url)
/** Where the app no longer answers as it did when the table was read */
export function changed() {
  const T = JSON.parse(readFileSync(FILE, 'utf8')), all = Object.fromEntries(tasks()), out = []
  for (const [at, rows] of Object.entries(T)) for (const [t, ...was] of rows) { const s = all[at]; if (!s) { out.push(`${at} isn't there any more`); break } const is = say(s, t); if (JSON.stringify(is) !== JSON.stringify(was)) out.push(`${at} "${t}" gave ${was.slice(0, 2).join(': ')}, and now ${is.slice(0, 2).join(': ')}`) }
  for (const at of Object.keys(all)) if ((T[at]?.length ?? 0) < 15) out.push(`${at} has ${T[at]?.length ?? 0} answers, and should have 15`)
  return out
}
if (process.argv[1]?.endsWith('answers.mjs')) {
  if (process.argv[2] === 'write') {
    const T = {}, md = ['# What the app says to what you write', '', 'Written by `node german/check/answers.mjs write`. Every writing task of lesson 1, its second sentence (*again*), and the first reviews. *First* is what the app says to it as a first answer, *second* when it was the second mistake.', '']; let n = 0, lost = 0
    for (const [at, s] of tasks()) {
      T[at] = answers(s).map((t) => [t, ...say(s, t)]); n += T[at].length; lost += T[at].filter((r) => r[1] === 'unknown').length
      md.push(`## ${at} ${s.k}`, '', [s.sit, s.de && `${s.who ?? ''}: *${s.de}*`, s.show && `On the screen: *${s.show}*`, s.tiles && `Tiles: ${s.tiles.join(' | ')}`, `**${s.do}**`].filter(Boolean).join(' ').replace(/\s+/g, ' '), '', '| Answer | | First | Second |', '|---|---|---|---|', ...T[at].map(([t, as, ...r]) => `| ${t} | ${as} | ${r.slice(0, 3).filter(Boolean).join(' ')} | ${r[3]} |`), '')
    }
    writeFileSync(FILE, `{\n${Object.entries(T).map(([k, r]) => `${JSON.stringify(k)}: [\n${r.map((x) => JSON.stringify(x)).join(',\n')}]`).join(',\n')}\n}\n`); writeFileSync(new URL('answers.md', FILE), md.join('\n')); console.log(`${Object.keys(T).length} tasks, ${n} answers, can't judge ${lost}`)
  } else { const c = changed(); console.log(c.join('\n') || 'every answer gets what it got when the table was read'); process.exit(c.length ? 1 : 0) }
}
