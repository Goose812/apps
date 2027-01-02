// Rules 46 and 47 for what the app says. node german/check/text.mjs <samples.txt or lesson files>
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const MOST = { opening: 40, what: 15, do: 8, rule: 40, more: 20, mistake: 25, note: 20, app: 45, koeln: 120 }
// Not on the list in WRITING.md
const BOOKS = /\b(accusative|dative|nominative|genitive|conjugat\w*|declension|pronouns?|prepositions?|articles?|infinitives?|participles?|tense|plural|singular|clauses?|subject|object|auxiliary|modal|imperative|adjectives?|adverbs?|gender|cases?|separable|prefix\w*|past|stem)\b/i
const HABIT = [[/\b(simply|really|honestly|of course|actually|basically|literally)\b/i, 'filler'], [/\b(oops|almost|sorry|don't worry|great job|amazing|awesome|well done|congratulations|let's|unlock|journey|master)\b/i, 'not our words'], [/—/, 'dash'], [/\b(isn't|not) (just )?[^.,]{1,30}, (it's|but)\b/i, 'not X but Y'], [/\b(dashboard|vocabulary|flashcards?|module|session|streak|XP)\b/i, 'another name for it']]
const count = (t) => t.split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length
export function check(kind, text, where) {
  const out = [], bare = text.replace(/\*[^*]+\*/g, 'x').replace(/’/g, "'")
  for (const s of text.split(/(?<=[.!?:]\*?)\s+|\/\/| · /)) if (count(s) > 20) out.push(`a sentence of ${count(s)} words: ${s.trim()}`)
  // After a mistake the right sentence isn't counted
  const n = count(kind === 'mistake' ? text.replace(/^\*[^*]+\* \/\/|\/\/ \*[^*]+\*$/g, '') : text)
  if (n > (MOST[kind] ?? 45)) out.push(`${n} words, at most ${MOST[kind] ?? 45}`)
  const b = BOOKS.exec(bare); if (b) out.push(`"${b[0]}" isn't one of our words`)
  for (const [r, w] of HABIT) { const m = r.exec(bare); if (m) out.push(`${w}: "${m[0]}"`) }
  if (/!/.test(bare) && kind !== 'react') out.push('an exclamation mark outside German')
  return out.map((x) => `${where}: ${x}`)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = [], n = 0
  const say = (k, t, w) => { if (t) { n++; bad.push(...check(k, t, w)) } }
  for (const f of process.argv.slice(2)) {
    if (f.endsWith('.txt')) { for (const l of readFileSync(f, 'utf8').split('\n')) { const c = l.split(' | '); if (c.length === 3 && !l.startsWith('#')) say(c[0], c[2], c[1]) } continue }
    const L = (await import(pathToFileURL(resolve(f)))).default
    say('rule', L.rule?.text, `${L.id} rule`); say('more', L.rule?.more, `${L.id} rule`)
    L.parts.forEach((p, i) => p.forEach((s, j) => {
      const w = `${L.id}, ${i + 1}.${j + 1}`
      say('opening', s.en, w); say('what', s.sit, w); say('do', s.do, w); say('note', s.hint, w)
      for (const x of [...(s.but ?? []), ...(s.slips ?? [])]) say('mistake', x.say, w)
      if (s.again) { say('what', s.again.sit, w); say('do', s.again.do, w) }
    }))
  }
  console.log(bad.join('\n') || 'nothing to change', `\n${n} texts, ${bad.length} to look at`)
  process.exit(bad.length ? 1 : 0)
}
