// Counts what can be counted in a lesson. node german/check/lesson.mjs <lesson file> [more files, in order]
// A lesson: { id, title, tonight, before, now, minutes, new: [], know: [], rule: {id, text, more}, parts: [[step, ...], ...] }
// A step: { k: kind, ... } Kinds without a task: scene, words, rule, end. With a task: see TASKS.
//   w: new words met here. m: new words the learner has to get from memory here (they count as met too).
//   ear: can only be solved by listening. whole: a whole sentence. me: true about yourself. r: about the rule.
//   react: someone in the picture does something because of the answer. en: words of English the learner reads.
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

export const TASKS = {
  do: { pick: true }, catch: { pick: true }, order: {}, build: { tiles: true }, gap: {}, write: {}, reply: {}, say: {}, turn: {}, lie: {},
}
const SHOW = ['scene', 'words', 'rule', 'end']
const words = (t) => (t ?? '').split(/\s+/).filter((x) => /\p{L}|\d/u.test(x)).length

export function count(L) {
  const S = L.parts.flat(), T = S.filter((s) => TASKS[s.k]), out = [], fact = {}
  const no = (rule, text) => out.push(`rule ${rule}: ${text}`)
  const pct = (n) => Math.round((100 * n) / T.length)
  for (const s of S) if (!TASKS[s.k] && !SHOW.includes(s.k)) no('-', `no such kind: ${s.k}`)
  // 1
  if (L.new.length > 8) no(1, `${L.new.length} new words`)
  if ((L.know ?? []).length > 4) no(1, `${L.know.length} to recognise`)
  // 2
  let run = 0
  S.forEach((s, i) => {
    run = TASKS[s.k] ? 0 : run + 1
    if (run > 2) no(2, `step ${i + 1}: three steps without a task`)
    if (s.k === 'words' && S[i + 1]?.k === 'words') no(2, `step ${i + 1}: two word cards in a row`)
  })
  fact.noTask = Math.round((100 * (S.length - T.length)) / S.length)
  if (fact.noTask > 30) no(2, `${fact.noTask}% of the steps have no task`)
  // 3
  const shown = {}
  S.forEach((s, i) => { if (s.k === 'words') { if (s.w.length > 4) no(3, `step ${i + 1}: ${s.w.length} new at once`); for (const w of s.w) shown[w] ??= i } })
  for (const w of L.new) {
    if (shown[w] === undefined) { no(3, `"${w}" is never shown`); continue }
    const met = S.filter((s) => s.w?.includes(w) || s.m?.includes(w)).length
    const mem = S.map((s, i) => (s.m?.includes(w) ? i : -1)).filter((i) => i >= 0)
    const ask = S.map((s, i) => (TASKS[s.k] && i > shown[w] && (s.w?.includes(w) || s.m?.includes(w)) ? i : -1)).filter((i) => i >= 0)
    if (!(ask[0] - shown[w] <= 3)) no(3, `"${w}" is first asked for ${ask[0] - shown[w]} steps after it is shown`)
    if (!ask.some((i) => i - shown[w] >= 5)) no(3, `"${w}" isn't asked for 5 steps or more later`)
    if (met < 5) no(3, `"${w}" is met ${met} times`)
    if (mem.length < 3) no(3, `"${w}" comes from memory ${mem.length} times`)
  }
  for (const s of S) for (const w of [...(s.w ?? []), ...(s.m ?? [])]) if (!L.new.includes(w) && !(L.know ?? []).includes(w) && !(L.old ?? []).includes(w)) no(3, `"${w}" is in a step but in no list`)
  // 5
  fact.ear = pct(T.filter((s) => s.ear).length)
  if (fact.ear < 35) no(5, `${fact.ear}% of the tasks need the ear`)
  const first = S.findIndex((s) => s.heardFirst)
  if (first < 0) no(5, 'no scene is heard before it is read')
  // 6
  const whole = T.filter((s) => s.whole), say = whole.filter((s) => s.k === 'say')
  const counted = whole.length - Math.max(0, say.length - 2)
  fact.whole = pct(counted)
  if (fact.whole < 30) no(6, `${fact.whole}% write or say a whole sentence`)
  fact.me = whole.filter((s) => s.me).length
  if (fact.me < 2) no(6, `${fact.me} whole sentences are true about the learner`)
  fact.pick = pct(T.filter((s) => TASKS[s.k].pick).length)
  if (fact.pick > 30) no(6, `${fact.pick}% are picking`)
  fact.free = pct(T.filter((s) => ['write', 'reply', 'turn', 'lie', 'gap'].includes(s.k) && !s.tiles).length + Math.min(2, T.filter((s) => s.k === 'say').length))
  if (fact.free < 20) no(6, `${fact.free}% are written without tiles`)
  // 7
  if (L.rule) {
    if (words(L.rule.text) > 40) no(7, `the rule has ${words(L.rule.text)} words`)
    if (words(L.rule.more) > 20) no(7, `the exceptions have ${words(L.rule.more)} words`)
    const r = T.filter((s) => s.r), kinds = new Set(r.map((s) => s.k))
    fact.rule = `${r.length} tasks, ${kinds.size} kinds`
    if (r.length < 6) no(7, `${r.length} tasks about the rule`)
    if (kinds.size < 3) no(7, `${kinds.size} kinds of task about the rule`)
  }
  // 21
  for (const [i, s] of S.entries()) if (s.k === 'scene' && words(s.en) > 40) no(21, `step ${i + 1}: ${words(s.en)} words of English`)
  // 30
  fact.kinds = new Set(T.map((s) => s.k)).size
  if (fact.kinds < 5) no(30, `${fact.kinds} kinds of task`)
  T.forEach((s, i) => { if (i > 1 && T[i - 1].k === s.k && T[i - 2].k === s.k) no(30, `${s.k} three times in a row`) })
  fact.react = T.filter((s) => s.react).length
  if (fact.react < 2) no(30, `${fact.react} tasks get a reaction`)
  // 32
  L.parts.forEach((p, i) => { if (p.length > 10) no(32, `part ${i + 1} has ${p.length} screens`) })
  for (const k of ['tonight', 'before', 'now']) if (!L[k]) no(k === 'tonight' ? 11 : 18, `"${k}" is missing`)
  return { steps: S.length, tasks: T.length, ...fact, faults: out }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0
  for (const f of process.argv.slice(2)) {
    const L = (await import(pathToFileURL(resolve(f)))).default
    const { faults, ...facts } = count(L)
    console.log(L.id, L.title, JSON.stringify(facts))
    for (const x of faults) console.log('  ' + x)
    bad += faults.length
  }
  process.exit(bad ? 1 : 0)
}
