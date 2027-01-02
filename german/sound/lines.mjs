// Everything lesson 1 says aloud, by who says it, as files to record: node german/sound/lines.mjs
// Writes german/sound/lines.json (for say.py) and docs/german/next/heard.js (which recordings the app has). --missing lists those not made yet
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import L from '../phases/1.8/lesson1.mjs'
import MORE from '../phases/2.2/more.mjs'

import { bits, file, lines, WHO } from '../../docs/german/next/lines.js'
const dir = new URL('../../docs/german/next/sound/', import.meta.url), all = new Map()
const add = (who, de) => { for (const t of bits(de, '<name>')) all.set(file(who, t), { who: WHO[who] ?? 'course', de: t }) }
const step = (s) => {
  for (const [who, de] of lines(s)) add(who, de)
  for (const x of s.says ?? []) if (s.k === 'lie') add(s.who, x)
  // What you say yourself, to compare with. Only whole sentences
  if (s.ok && !['do', 'catch', 'order', 'gap', 'listen'].includes(s.k)) add('you', s.ok[0])
  if (s.k === 'write' || s.k === 'gap') for (const [who, de] of lines(s)) add(who, de)
  for (const w of Object.keys(s.means ?? {})) add('you', w)
  if (s.again) step({ k: s.k, who: s.who, ...s.again })
  if (s.later) step({ k: s.k, who: s.who, de: s.de, ...s.later })
}
L.parts.flat().forEach(step); for (const w of L.whole ?? []) for (const [who, de] of w.lines) add(who, de)
 Object.values(MORE).forEach((x) => x?.k && step(x))
for (const w of [...L.new, ...L.know]) add('you', w)
const list = [...all].map(([f, x]) => ({ file: f, ...x })).sort((a, b) => (a.file < b.file ? -1 : 1)), have = list.filter((x) => existsSync(new URL(`${x.file}.mp3`, dir)))
writeFileSync(new URL('lines.json', import.meta.url), `${JSON.stringify(list, null, 1)}\n`)
writeFileSync(new URL('../../docs/german/next/heard.js', import.meta.url), `// Written by german/sound/lines.mjs: the recordings that are there\nexport default new Set(${JSON.stringify(have.map((x) => x.file))})\n`)
const extra = existsSync(dir) ? readdirSync(dir).map((f) => f.replace(/\.mp3$/, '')).filter((f) => !all.has(f)) : []
console.log(`${list.length} lines, ${have.length} recorded${extra.length ? `, ${extra.length} nobody says any more: ${extra.join(' ')}` : ''}`)
if (process.argv.includes('--missing')) for (const x of list) if (!have.includes(x)) console.log(`${x.who}: ${x.de}`)
