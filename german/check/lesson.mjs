// Counts what can be counted in a lesson. node german/check/lesson.mjs <lesson file> [the next lessons, in order]
// A lesson: { id, title, tonight, when: a moment to say it, before, now, open, new: [], know: [], old: [], names: [], rule: {id, text, more, forms: [], tried: [] five known words and the one that fits worst, strict: []: words and endings where one wrong letter is a mistake}, parts: [[step, ...], ...], draft }
// A step: { k: kind, ... }
//   who: 'Renate > you'. form: 'du' (default), 'Sie' or 'neutral'. de: German heard or read. tr: untaught words in it, with what they mean.
//   sit: what happens, at most 15 words. do: what to do, at most 8 words, starting with one of DO.
//   w: new words met here. m: new words the learner finds alone. Both are checked against the German in the step.
//   ok: right answers. but: [{if, say}] right German that misses the task. slips: [{if, say}] likely mistakes. again: {sit, do, ok} the same words later, in another sentence.
//   hint: what the app says after the first wrong pick or order. fast: a line that is meant to be too fast to follow; once a lesson, and no task may need its words.
//   deaf: {said, ok} for every ear task but writing down: another likely line they could have said here, and the answer that would be right then. With order, ok is the same pieces in another order that makes sense.
//   quiet: what the app says instead without sound: {sit, how, hint, slips}, and line: false when the line itself would give the answer. Otherwise the line is shown as text.
//   again on an ear task has who, de, ear and deaf too, so that a missed line is heard again.
//   react: what somebody in the picture does, or [{if, then}] when it depends on the answer.
//   ear: the answer can't be found without listening. whole: a whole sentence. me: true about yourself. r: needs the rule's choice. notice: where the learner sees the rule before it is told.
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

export const TASKS = { do: 12, catch: 35, order: 40, build: 25, gap: 20, write: 25, reply: 25, say: 20, turn: 25, lie: 30 }
const SHOW = { scene: 20, words: 30, rule: 30, end: 15 }
const PICK = ['do', 'catch'], HINTED = [...PICK, 'order', 'lie'], TYPED = ['gap', 'write', 'reply', 'turn', 'lie'], ANSWERED = [...TYPED, 'build']
const DO = ['Listen', 'Write', 'Build', 'Answer', 'Ask', 'Find', 'Say', 'Tell', 'Thank', 'Greet', 'Tap', 'Ring', 'Put', 'Fill', 'Pick', 'Go', 'Show']
const words = (t) => (t ?? '').split(/\s+/).filter((x) => /\p{L}|\d/u.test(x)).length
const flat = (t) => ` ${(t ?? '').toLowerCase().replace(/<name>/g, 'namex').replace(/[^\p{L}\d]+/gu, ' ').trim()} `
const has = (text, w) => flat(text).includes(flat(w))

export function count(L) {
  const S = L.parts.flat(), T = S.filter((s) => TASKS[s.k]), out = [], fact = {}, table = {}
  const no = (rule, text) => out.push(`rule ${rule}: ${text}`)
  const pct = (n) => Math.round((100 * n) / T.length)
  const at = (s) => { const p = L.parts.findIndex((x) => x.includes(s)); return `${p + 1}.${L.parts[p].indexOf(s) + 1}` }
  for (const s of S) if (!TASKS[s.k] && !SHOW[s.k]) no('-', `${at(s)}: no such kind, ${s.k}`)
  // 1, 2
  if (L.new.length > 8) no(1, `${L.new.length} new words`)
  if ((L.know ?? []).length > 4) no(1, `${L.know.length} to recognise`)
  let run = 0
  S.forEach((s, i) => {
    run = TASKS[s.k] ? 0 : run + 1
    if (run > 2) no(2, `${at(s)}: three steps without a task`)
    if (s.k === 'words' && S[i + 1]?.k === 'words') no(2, `${at(s)}: two word cards in a row`)
  })
  fact.noTask = Math.round((100 * (S.length - T.length)) / S.length)
  if (fact.noTask > 30) no(2, `${fact.noTask}% of the steps have no task`)
  // 3. Writing down what was just heard, and building with the word on a tile, count as one of the three times from memory each, no more
  const german = (s) => [s.de?.replace(/(^|– )[\p{L} ]+: /gu, '$1'), s.pick || s.k === 'order' ? '' : s.deaf?.ok, s.deaf?.said, s.again?.de, ...(s.pick ? [] : s.ok ?? []), s.show, s.tiles?.join(' ')].filter(Boolean).join(' . ')
  const shown = {}
  S.forEach((s, i) => { if (s.k === 'words') { if (s.w.length > 4) no(3, `${at(s)}: ${s.w.length} new at once`); for (const w of s.w) shown[w] ??= i } })
  for (const s of S) {
    for (const w of s.w ?? []) if (s.k !== 'words' && !has(german(s), w)) no(3, `${at(s)}: "${w}" is marked but not there`)
    for (const w of s.m ?? []) for (const a of s.ok ?? ['']) if (!has(a, w)) no(3, `${at(s)}: "${w}" is marked as remembered, but the answer "${a}" does without it`)
    // The review counts what the second sentence asks for, and it isn't always what the first one did
    if (s.again) { if (!s.again.w?.length) no(3, `${at(s)}: the second sentence doesn't say which words it asks for`); for (const w of s.again.w ?? []) for (const a of s.again.ok) if (!PICK.includes(s.k) && !has(s.k === 'gap' ? [s.again.show, a].join(' ') : a, w) && !(s.k === 'gap' && flat(a).includes(flat(w.split(' ').find((x) => /^bi/i.test(x)) ?? w)))) no(3, `${at(s)}: "${w}" isn't in the second answer "${a}"`) }
    for (const w of [...(s.w ?? []), ...(s.m ?? [])]) if (![...L.new, ...(L.know ?? []), ...(L.old ?? [])].includes(w)) no(3, `${at(s)}: "${w}" is in no list`)
  }
  for (const w of L.new) {
    if (shown[w] === undefined) { no(3, `"${w}" is never shown`); continue }
    const meet = S.filter((s) => s.w?.includes(w) || s.m?.includes(w) || (s.k !== 'words' && has(s.de, w)))
    const mem = S.filter((s) => s.m?.includes(w)), given = ['write', 'build'].map((k) => mem.filter((s) => s.k === k).length), real = given.reduce((a, n) => a - Math.max(0, n - 1), mem.length)
    const ask = S.map((s, i) => (TASKS[s.k] && i > shown[w] && (s.w?.includes(w) || s.m?.includes(w)) ? i : -1)).filter((i) => i >= 0)
    table[w] = { met: meet.map(at).join(' '), remembered: mem.map(at).join(' ') }
    if (!(ask[0] - shown[w] <= 3)) no(3, `"${w}" is first asked for ${ask[0] - shown[w]} steps after it is shown`)
    if (!ask.some((i) => i - shown[w] >= 5)) no(3, `"${w}" isn't asked for 5 steps or more later`)
    if (meet.length < 5) no(3, `"${w}" is met ${meet.length} times`)
    if (real < 3) no(3, `"${w}" comes from memory ${real} times`)
  }
  // 21. Every German word is new, known, old or translated on the spot
  const known = flat([...L.new, ...(L.know ?? []), ...(L.old ?? []), ...(L.names ?? []), ...(L.rule?.forms ?? []), 'namex'].join(' '))
  const met = new Set(known.trim().split(' '))
  for (const s of S) {
    for (const k of Object.keys(s.tr ?? {})) for (const t of flat(k).trim().split(' ')) met.add(t)
    for (const t of flat(german(s)).trim().split(' ')) if (t && !met.has(t)) no(21, `${at(s)}: "${t}" is never explained`)
    if (s.k === 'scene' && words(s.en) > 40) no(21, `${at(s)}: ${words(s.en)} words of English`)
  }
  // Two people in one line, and nothing that says who is who
  for (const s of S) for (const x of [s, s.again]) for (const t of [x?.de, x?.deaf?.said, x?.lines]) if (t?.includes(' – ') && t.split(' – ').some((y) => !/^[\p{L} ]+: /u.test(y))) no(21, `${at(s)}: nobody knows who says "${t}"`)
  // at most two untaught words in a scene
  const taught = new Set(known.trim().split(' ')), fast = S.filter((s) => s.fast)
  if (fast.length > 1) no(21, `${fast.length} scenes are let off for being fast`)
  for (const s of S) if (s.de && !s.fast) { const n = new Set(flat(s.de).trim().split(' ').filter((t) => t && !taught.has(t) && (s.tr?.[t] ?? s.tr?.[t[0].toUpperCase() + t.slice(1)]) !== '')); if (n.size > 2) no(21, `${at(s)}: ${n.size} untaught words: ${[...n].join(', ')}`) }
  // 5, 6
  for (const s of T) if (s.ear && s.k !== 'write') {
    const parts = (t) => t.split(' · ').sort().join()
    if (s.notice) no(5, `${at(s)}: noticing the rule isn't listening`)
    if (s.deaf && s.pick && !s.pick.includes(s.deaf.ok)) no(5, `${at(s)}: "${s.deaf.ok}" can't be picked`)
    if (s.deaf && s.k === 'order' && parts(s.deaf.ok) !== parts(s.ok[0])) no(5, `${at(s)}: the other order has other pieces`)
    if (ANSWERED.includes(s.k) && s.again && !(s.again.ear && s.again.de && s.again.deaf)) no(5, `${at(s)}: the second sentence can't be heard`)
    if (s.k === 'build' && s.deaf?.ok && !flat(s.deaf.ok).trim().split(' ').every((t) => has(s.tiles.join(' '), t))) no(5, `${at(s)}: "${s.deaf.ok}" can't be built`)
    if (!s.deaf?.ok || (!s.deaf.said && s.k !== 'order')) no(5, `${at(s)}: marked as listening, but no answer would be wrong without it`)
    else if ((s.ok ?? []).some((a) => flat(a) === flat(s.deaf.ok))) no(5, `${at(s)}: right without listening: ${s.deaf.ok}`)
  }
  fact.ear = pct(T.filter((s) => s.ear).length)
  if (fact.ear < 35) no(5, `${fact.ear}% of the tasks need the ear`)
  if (!S.some((s) => s.heardFirst)) no(5, 'no scene is heard before it is read')
  const whole = T.filter((s) => s.whole), says = whole.filter((s) => s.k === 'say').length
  fact.whole = pct(whole.length - Math.max(0, says - 2))
  if (fact.whole < 30) no(6, `${fact.whole}% write or say a whole sentence`)
  fact.me = whole.filter((s) => s.me).length
  if (fact.me < 2) no(6, `${fact.me} whole sentences are true about the learner`)
  fact.pick = pct(T.filter((s) => PICK.includes(s.k)).length)
  if (fact.pick > 30) no(6, `${fact.pick}% are picking`)
  fact.free = pct(T.filter((s) => TYPED.includes(s.k)).length + Math.min(2, T.filter((s) => s.k === 'say').length))
  if (fact.free < 20) no(6, `${fact.free}% are written without tiles`)
  // 7, 9
  if (L.rule) {
    if (words(L.rule.text) > 40) no(7, `the rule has ${words(L.rule.text)} words`)
    if (words(L.rule.more) > 20) no(7, `the exceptions have ${words(L.rule.more)} words`)
    const i = S.findIndex((s) => s.k === 'rule'), r = T.filter((s) => s.r), kinds = new Set(r.map((s) => s.k))
    if (!S.slice(Math.max(0, i - 3), i).some((s) => s.notice)) no(7, 'nothing lets the learner notice the rule before it is told')
    for (const s of r) {
      if (S.indexOf(s) < i) no(7, `${at(s)}: about the rule before it is told`)
      if (s.k === 'write') no(9, `${at(s)}: writing what you hear doesn't need the rule`)
      if (!(s.ok ?? []).every((a) => L.rule.forms.some((f) => has(a, f)))) no(9, `${at(s)}: can be answered without the rule`)
      if (L.rule.forms.some((f) => has([s.sit, s.do].join(' '), f))) no(9, `${at(s)}: gives the form away`)
    }
    if (!L.rule.strict?.length) no(13, 'the rule doesn\'t say where one wrong letter is a mistake')
    if (!(L.rule.tried?.length >= 5)) no(13, 'the rule hasn\'t been tried on five words')
    fact.rule = `${r.length} tasks, ${kinds.size} kinds`
    if (r.length < 6) no(7, `${r.length} tasks need the rule`)
    if (kinds.size < 3) no(7, `${kinds.size} kinds of task need the rule`)
  }
  // 12, 20, 30
  for (const s of S) if (s.de && !s.who) no(12, `${at(s)}: nobody says it`)
  fact.kinds = new Set(T.map((s) => s.k)).size
  if (fact.kinds < 5) no(30, `${fact.kinds} kinds of task`)
  T.forEach((s, i) => { if (i > 1 && T[i - 1].k === s.k && T[i - 2].k === s.k) no(30, `${at(s)}: ${s.k} three times in a row`) })
  fact.react = T.filter((s) => s.react).length
  for (const s of T) if (!s.react) no(20, `${at(s)}: nobody reacts`)
  // A fork: two answers are both right, and lead to different things
  fact.forks = T.filter((s) => Array.isArray(s.react) && s.react.filter((r) => (s.ok ?? []).some((a) => has(a, r.if))).length > 1).length
  if (!fact.forks) no(30, 'no answer changes what happens')
  // 32, 11, 18, 35
  L.parts.forEach((p, i) => { if (p.length > 10) no(32, `part ${i + 1} has ${p.length} screens`) })
  const sec = S.reduce((a, s) => a + (TASKS[s.k] ?? SHOW[s.k]), 0) + 75
  fact.minutes = Math.round(sec / 6) / 10
  if (fact.minutes > 14) no(32, `about ${fact.minutes} minutes with three repeats`)
  for (const k of ['tonight', 'when', 'before', 'now', 'open']) if (!L[k]) no(k === 'tonight' ? 11 : 18, `"${k}" is missing`)
  for (const s of T) {
    if (!s.do) no(35, `${at(s)}: nothing says what to do`)
    else if (words(s.do) > 8 || !DO.includes(s.do.split(/[ ,.]/)[0])) no(35, `${at(s)}: "${s.do}"`)
    if (words(s.sit) > 15) no(35, `${at(s)}: ${words(s.sit)} words before the task`)
  }
  // 15, 16
  const mute = T.filter((s) => HINTED.includes(s.k) && !s.hint)
  if (mute.length) no(16, `no hint after a wrong pick: ${mute.map(at).join(' ')}`)
  const open = T.filter((s) => ANSWERED.includes(s.k) && !(s.slips?.length && s.again))
  if (open.length) L.draft ? (fact.toWrite = `${open.length} tasks without slips and again`) : no(16, `no slips or no second sentence: ${open.map(at).join(' ')}`)
  return { steps: S.length, tasks: T.length, ...fact, table, faults: out }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0
  const all = []
  for (const f of process.argv.slice(2)) {
    const L = (await import(pathToFileURL(resolve(f)))).default, { faults, table, ...facts } = count(L)
    all.push(L)
    console.log(L.id, L.title, JSON.stringify(facts))
    for (const [w, t] of Object.entries(table)) console.log(`  ${w.padEnd(18)} met ${t.met}   remembered ${t.remembered}`)
    for (const x of faults) console.log('  ' + x)
    bad += faults.length
  }
  // 4 and 7: back in two of the next three lessons
  const uses = (L, w) => L.parts.flat().some((s) => TASKS[s.k] && [s.de, ...(s.ok ?? [])].some((t) => has(t, w)))
  all.forEach((L, i) => {
    const next = all.slice(i + 1, i + 4)
    if (next.length < 3) return
    for (const w of L.new) if (next.filter((n) => uses(n, w)).length < 2) { console.log(`  rule 4: "${w}" from ${L.id} doesn't come back enough`); bad++ }
  })
  process.exit(bad ? 1 : 0)
}
