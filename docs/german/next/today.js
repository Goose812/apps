// What comes next. offer() decides what the main button says, done() writes down what happened. No screen decides it for itself.
// german/check/today.mjs lets made-up people press the button for months, and refuses a day that goes wrong.
//
// C, the course: { units: [{ title, lessons: [{ title, easy, parts: [{ name, min, line }] }], extras: [{ id, do, name, min, after, from, line }], abilities: [{ id, name }] }] }
//   easy: nothing new in it. do: listen, game or koeln. after: how many lessons come before it is offered. from: before it can be opened, if that is earlier
// S, what is saved: see EMPTY. Days are whole numbers, and begin at four in the morning
export const EMPTY = () => ({ first: null, last: null, unit: 0, lesson: 0, part: 0, lessons: {}, half: {}, rest: null, skipped: null, left: null, no: false, offered: {}, heard: {}, test: {}, lately: [], dry: 0, away: 0, back: null, plan: null, today: null })
export const LENGTHS = [5, 10, 15, 30, 60]
// More than TIRED waiting: no new words, but one lesson in a long evening. More than FULL (FULLER in an hour): not then either. MOST in one review. BACK after AWAY days. After DRY days of review and nothing else: an old lesson once more
const TIRED = 20, FULL = 30, FULLER = 40, MOST = 25, BACK = 15, AWAY = 14, SHORT = 5, DRY = 4
export const minutes = (n) => Math.max(1, Math.round(n * .3))
const isNew = (l, p) => !l.easy && p < 2, key = (u, l) => `${u}.${l}`
const all = (S, C, u) => C.units[u].lessons.every((_, l) => key(u, l) in S.lessons)
const ended = (S, C, u) => Math.max(...C.units[u].lessons.map((_, l) => S.lessons[key(u, l)] ?? 0))

/** The app was opened, or the clock passed four. Has to come before the others */
export function wake(S, now) {
  if (S.today?.day === now.day) return S
  const away = S.last === null ? 0 : now.day - S.last
  return { ...S, away, back: away >= AWAY ? now.day : S.back, lately: S.today?.min ? [...S.lately, S.today.min].slice(-3) : S.lately, dry: !S.today?.min ? S.dry : S.today.did.some((x) => ['lesson', 'test', 'practice'].includes(x)) ? 0 : S.dry + 1, today: { day: now.day, waited: now.due, reviews: 0, wrong: 0, news: 0, parts: 0, begun: null, light: false, practised: false, did: [], min: 0 } }
}

/** now: { day, due: how many sentences wait, iphone: in the browser on an iPhone }. Gives { do, name, min, line, ... }. enough: stopping is the better choice. also: the other button. videos: there is time left for one */
export function offer(S, C, now) {
  const { day } = now, t = S.today, U = C.units[S.unit], L = U?.lessons[S.lesson], last = t.did.at(-1), back = S.away >= AWAY
  const P = S.plan?.day === day ? S.plan : null, left = P ? P.min - (t.min - P.from) : Infinity, long = P?.min >= 30, used = P && left < 3
  const tired = t.waited > TIRED && !back, rounds = t.did.filter((x) => x === 'game').length
  // How many parts with new words today: two lessons, three in an hour. When a lot waited: none, or one lesson in a long evening
  // In an hour one more, when all that waited has been done
  const most = tired ? (long && t.waited <= (P.min >= 60 ? FULLER : FULL) ? 2 : 0) + (P?.min >= 60 && t.reviews && now.due < 5 ? 2 : 0) : P?.min >= 60 ? 6 : 4
  const main = (o) => ({ ...o, main: true, ...(o.also && { also: { ...o.also, main: true } }) })

  const lesson = (u, l, part) => { const X = C.units[u].lessons[l], p = X.parts[part]; return { do: 'lesson', unit: u, lesson: l, part, name: `${part ? p.name : X.title}, part ${part + 1} of ${X.parts.length}`, min: S.rest?.key === key(u, l) && S.rest.part === part ? S.rest.min : p.min, line: p.line, fresh: isNew(X, part), ...(back && part > 0 && !t.parts && { recap: true }) } }
  // The first one that isn't done: you may have been there before. At the very end, one you went past
  const nextUnit = () => { for (const u of [...C.units.keys()].sort((a, b) => (a <= S.unit) - (b <= S.unit) || a - b)) { const l = C.units[u].lessons.findIndex((_, n) => !(key(u, n) in S.lessons)); if (l >= 0) return lesson(u, l, S.half[key(u, l)] ?? 0) } return null }, go = () => (L ? lesson(S.unit, S.lesson, S.part) : nextUnit())
  const review = () => {
    const shorts = S.lately.filter((m) => m <= 7).length, few = P ? P.min === 5 : shorts === 3
    const n = Math.min(now.due, back || (S.back !== null && day - S.back < AWAY) ? BACK : few ? (tired ? BACK : SHORT) : (P?.min === 10 && !tired) || (!P && shorts === 2) ? BACK : MOST)
    return { do: 'review', n, name: `Review, ${n} ${n === 1 ? 'thing' : 'things'}`, min: minutes(n), line: back ? 'First what happened last.' : now.tonight !== false && Object.keys(S.lessons).length ? 'First the sentence from your last lesson.' : Object.keys(S.lessons).length ? 'What you\'ve met so far.' : 'First what you\'ve met so far.', ...(back && { recap: true }) }
  }
  // Later the same day: what is still waiting, or what went wrong in the first review, in other sentences
  const second = () => { if (!P || t.reviews !== 1 || last === 'review') return null; const n = Math.min(now.due, MOST); return n > 4 ? { do: 'review', n, name: `Review, ${n} more things`, min: minutes(n), line: 'These were still waiting.' } : t.wrong > 2 ? { do: 'review', again: true, n: t.wrong, name: 'Review, what went wrong before', min: minutes(t.wrong), line: 'The same words in other sentences.' } : null }
  const write = () => (t.did.includes('write') || (!S.unit && S.lesson < 5) ? null : { do: 'write', id: 'write', name: 'Three sentences', min: 4, line: 'Something of your own. It goes on the shelf.' })
  const extras = (kind) => C.units.slice(0, S.unit + 1).flatMap((u, n) => u.extras.filter((x) => x.do === kind && (n < S.unit || (x.from ?? x.after) <= S.lesson)))
  const unheard = (kind) => (last === kind ? null : extras(kind).find((x) => S.heard[x.id] === undefined)), game = () => (last === 'game' || rounds > 1 ? null : extras('game').at(-1))
  const old = () => (last === 'listen' ? null : extras('listen').filter((x) => S.heard[x.id] < day - 2).sort((a, b) => S.heard[a.id] - S.heard[b.id]).map((x) => ({ ...x, line: 'You\'ve heard this one before.' }))[0])
  // An earlier lesson's last part, with somebody else in it. For days when nothing new fits
  const again = () => { if (S.dry < DRY || t.did.includes('lesson')) return null; const [k] = Object.keys(S.lessons).sort((a, b) => (S.heard[`again.${a}`] ?? S.lessons[a]) - (S.heard[`again.${b}`] ?? S.lessons[b])); if (!k) return null; const [u, l] = k.split('.').map(Number), X = C.units[u].lessons[l]; return { do: 'lesson', again: true, id: `again.${k}`, unit: u, lesson: l, part: X.parts.length - 1, name: `${X.title}, once more`, min: X.parts.at(-1).min, line: 'The same words, with somebody else.' } }
  // What was done longest ago comes first
  const when = (x) => (x.do === 'game' ? Math.max(-1, ...extras('game').map((g) => S.heard[g.id] ?? -1)) : S.heard[x.id] ?? -1)
  const light = () => again() ?? unheard('listen') ?? unheard('koeln') ?? [game(), write(), old()].filter((x) => x && x.do !== last).sort((a, b) => when(a) - when(b))[0]
  // Each piece of listening, each round of the game and each piece of Köln comes by itself once, between two lessons
  const placed = () => (S.part ? null : U?.extras.find((e) => e.after === S.lesson && !S.offered[e.id] && e.do !== last && (e.do === 'game' ? rounds < 2 : S.heard[e.id] === undefined)))

  const units = C.units.map((_, n) => n).filter((n) => n <= S.unit && all(S, C, n)), untested = units.find((n) => !S.test[n]?.day && ended(S, C, n) < day), missed = units.find((n) => S.test[n]?.day && S.test[n].missed.length), tonight = units.some((n) => !S.test[n]?.day && ended(S, C, n) === day)
  // Three parts of six questions, as a lesson has. They needn't be done on the same day
  const EVERY = (n) => `You've done every lesson in unit ${n + 1}.`
  const test = (n) => { const k = S.test[n]?.part ?? 0; return { do: 'test', unit: n, part: k, name: `Test, part ${k + 1} of 3`, min: 3, line: k ? 'What you\'ve answered is kept.' : `${EVERY(n)} The test shows what you can say now.` } }
  const practice = () => { const m = S.test[missed].missed; return { do: 'practice', unit: missed, id: m[0], name: `Practice: ${C.units[missed].abilities.find((a) => a.id === m[0])?.name ?? m[0]}`, min: 5, line: m.length > 1 ? `${m.length} things from the test are worth five minutes each. One a day.` : 'One thing from the test is worth five minutes.' } }
  const may = (o) => o && (!o.fresh || (o.part ? t.begun === key(o.unit, o.lesson) || t.news < most : t.news <= most - 2)), fits = (o) => o && o.min <= left + 3

  // Left in the middle, earlier today
  if (S.left?.day === day) return main({ ...S.left.what, line: 'You were in the middle of this.', resume: true })
  if (S.first === null) { const p = lesson(0, 0, 0); return main(now.iphone && !S.no ? { do: 'install', name: 'Put it on your home screen', min: 1, line: 'Put the app on your home screen first. Then the story begins.', begin: true } : S.rest ? { ...p, line: (S.far ?? 0) >= 2 ? 'You were in the middle of this, with Renate at her door.' : 'You were in the middle of this, down by the doorbells.' } : { ...p, begin: true }) }
  const TOMORROW = `${EVERY(S.unit)} The test comes tomorrow.${nextUnit() ? ' You can begin the next unit now.' : ''}`
  // Enough for today. What stands beside Stop here is always the course itself
  const enough = (line) => main({ ...((untested !== undefined && S.test[untested]?.part ? test(untested) : go()) ?? game() ?? { do: 'game', ...extras('game').at(-1) }), enough: true, line })

  if (back && !t.reviews && now.due) return main(review())
  if (used) return enough(`That was your ${P.min} minutes.`)
  if (!t.reviews && now.due && day > S.first) return main(review())
  // What has begun today is finished before anything else comes
  if (S.part && t.begun === key(S.unit, S.lesson) && fits(go())) return main({ ...go(), rest: t.reviews > 0 })
  if (last === 'test' && untested !== undefined && S.test[untested]?.part) return main(test(untested))

  const course = S.part ? go() : untested !== undefined ? test(untested) : missed !== undefined && !t.practised ? practice() : !L && tonight && !long ? null : go()
  const x = placed()
  if (x && fits(x)) return main({ ...x, once: true, ...(may(course) && { also: course }), ...(!L && tonight && { line: `${EVERY(S.unit)} The test comes tomorrow.` }) })
  if (may(course) && fits(course)) return main({ ...course, ...(course.do === 'practice' && may(go()) && { also: go() }), ...(course.do === 'lesson' && t.reviews > 0 && t.parts > 0 && { rest: true }) })
  // Nothing more from the course today. In the time you asked for there is more to do. Otherwise one thing without new words, and then enough
  if (P) { const y = [now.due > 5 || t.wrong > 2 ? second : () => null, light, write, old, game].map((f) => f()).find((o) => o && fits(o)); if (y) return main(y) }
  else if (course && !t.light) { const y = light(); if (y) return main({ ...y, line: tired ? 'A lot came back today. This has no new words.' : 'You\'ve had a lot of new words today. This has none.', also: course }) }
  if (tired && P && left > 10) return { ...enough(`A lot came back today, so no more new words.${now.offline ? '' : ` ${Math.round(left)} minutes are left for a video.`}`), videos: !now.offline }
  if (P && left > 5 && !now.offline && C.videos?.some((v) => v.after <= Object.keys(S.lessons).length && v.min <= left + 1 && !S.seen?.[v.url])) return { ...enough(`The rest of your plan is done. ${Math.round(left)} minutes are left for a video.`), videos: true }
  return enough(tonight && !L ? TOMORROW : !go() ? 'You\'ve done every lesson there is.' : tired ? 'A lot came back today. That\'s enough, and the rest can wait until tomorrow.' : P && left > 5 ? `That's all for today. ${S.part ? 'The rest of the lesson' : 'The next lesson'} has new words, and can wait until tomorrow.` : 'That\'s enough new words for one day.')
}

/** The other button, by what it leads to */
export const instead = (o) => ({ test: 'The test instead', practice: 'Practice instead' })[o.do] ?? (o.part ? 'The rest of the lesson instead' : 'The next lesson instead')
/** What has a colon in its name already says what you do */
export const button = (o) => `${o.do === 'install' ? '' : o.begin ? 'Begin: ' : /^(?:Listen|Köln|Practice): /.test(o.name) ? '' : 'Go on: '}${o.name}, ${o.min} min`

/** Something was finished. what: an offer, or something you opened yourself ({ do, id, min }). Only an offer moves the main button, but a test or a practice counts either way. more: { missed } after a test, { passed } after practice, { wrong: how many } after review */
export function done(S, C, now, what, more = {}) {
  const { day } = now, t = { ...S.today }, N = { ...S, today: t, left: what.main || (S.left && ['do', 'unit', 'part', 'id'].every((k) => S.left.what[k] === what[k])) ? null : S.left, half: { ...S.half }, offered: { ...S.offered }, heard: { ...S.heard }, lessons: { ...S.lessons }, test: { ...S.test } }
  N.first ??= day; N.last = day
  t.did = [...t.did, what.do]; t.min += what.min
  if (what.id) N.heard[what.id] = day
  if (what.do === 'practice') { const m = (S.test[what.unit]?.missed ?? []).filter((x) => x !== what.id), tried = S.test[what.unit]?.tried ?? {}; t.practised = true; N.test[what.unit] = { ...S.test[what.unit], missed: more.passed === false && !tried[what.id] ? [...m, what.id] : m, tried: { ...tried, [what.id]: true } } }
  if (what.do === 'test' && !what.again && what.part === (S.test[what.unit]?.part ?? 0)) { const part = what.part + 1; N.test[what.unit] = { part, missed: [...(S.test[what.unit]?.missed ?? []), ...(more.missed ?? [])], ...(part === 3 && { day }) } }
  if (!what.main) return N
  if (what.do === 'review') { t.reviews++; t.wrong = what.again ? 0 : more.wrong ?? 0 }
  if (what.once) N.offered[what.id] = true; else if (what.again || ['listen', 'koeln', 'game', 'write'].includes(what.do)) t.light = true
  // A part finished in an old tab, long after you went on somewhere else, moves nothing back
  if (what.do === 'lesson' && !what.again && (key(what.unit, what.lesson) in S.lessons || (what.unit === S.unit && what.lesson === S.lesson && what.part < S.part))) return { ...N, left: S.left }
  if (what.do === 'lesson' && !what.again) {
    // Going on past something that was offered: it isn't offered again, and stays in All lessons
    if (!what.part) for (const u of [S.unit, what.unit]) for (const e of C.units[u].extras) if (u < what.unit || e.after <= what.lesson) N.offered[e.id] = true
    const X = C.units[what.unit].lessons
    N.unit = what.unit; N.lesson = what.lesson; N.part = what.part + 1; t.parts++; if (what.fresh) t.news++; t.begun = key(what.unit, what.lesson); N.rest = null; delete N.half[t.begun]
    if (N.part >= X[what.lesson].parts.length) { N.lessons[t.begun] = day; t.begun = null; do N.lesson++; while (N.lesson < X.length && key(N.unit, N.lesson) in N.lessons); N.part = S.half[key(N.unit, N.lesson)] ?? 0; if (S.skipped && key(S.skipped.unit, S.skipped.lesson) in N.lessons) N.skipped = null }
  }
  return N
}
/** You said how long you have. It holds until four in the morning */
export const plan = (S, now, min) => ({ ...S, plan: { day: now.day, min, from: S.today.min } })
/** The cross, in the middle of something. Only what the main button offered comes back there. rest: what is left of it, { n, min } */
export const leave = (S, now, what, rest = {}) => {
  const spent = { ...S, today: { ...S.today, min: S.today.min + Math.max(0, what.min - (rest.min ?? what.min)) } }
  return !what.main ? spent : { ...spent, left: { day: now.day, what: { ...what, begin: false, ...rest, ...(rest.n && { name: `Review, ${rest.n} ${rest.n === 1 ? 'thing' : 'things'}` }) } }, ...(what.do === 'lesson' && !what.again && { rest: { key: key(what.unit, what.lesson), part: what.part, min: rest.min ?? what.min } }) }
}
/** You opened another lesson in All lessons, and the main button follows. The place you left is kept, and one tap takes you back */
export const jump = (S, unit, lesson) => {
  if (S.unit === unit && S.lesson === lesson) return S
  const half = { ...S.half, ...(S.part && { [key(S.unit, S.lesson)]: S.part }) }
  return { ...S, unit, lesson, part: half[key(unit, lesson)] ?? 0, half, left: null, skipped: S.skipped?.unit === unit && S.skipped.lesson === lesson ? null : S.skipped ?? { unit: S.unit, lesson: S.lesson } }
}
/** The next part of the lesson you're at, whatever else waits. For the one you opened yourself */
export const here = (S, C) => { const X = C.units[S.unit].lessons[S.lesson], p = X.parts[S.part]; return { do: 'lesson', main: true, unit: S.unit, lesson: S.lesson, part: S.part, name: `${S.part ? p.name : X.title}, part ${S.part + 1} of ${X.parts.length}`, min: p.min, line: p.line, fresh: isNew(X, S.part) } }
