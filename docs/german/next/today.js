// What comes next. offer() decides what the main button says, done() writes down what happened. No screen decides it for itself.
// german/check/today.mjs lets made-up people press the button for months, and refuses a day that goes wrong.
//
// C, the course: { units: [{ name, title, lessons: [{ title, easy, parts: [{ name, min, line }] }], extras: [{ id, do, name, min, after, line }], abilities: [{ id, name }] }] }
//   easy: nothing new in it. after: how many lessons come before it is offered. from: before it can be opened, if that is earlier. do: game, listen or koeln
// S, what is saved: see EMPTY. Days are whole numbers, and begin at four in the morning
export const EMPTY = () => ({ first: null, last: null, unit: 0, lesson: 0, part: 0, left: null, no: false, offered: {}, heard: {}, ended: {}, test: {}, lately: [], away: 0, back: null, plan: null, today: null })
const TIRED = 20, MOST = 25, BACK = 15, AWAY = 14, SHORT = 5
export const minutes = (n) => Math.max(1, Math.round(n * .3))
/** The app was opened, or the clock passed four. Has to come before offer() and done() */
export function wake(S, now) {
  if (S.today?.day === now.day) return S
  return { ...S, away: S.last === null ? 0 : now.day - S.last, back: S.last !== null && now.day - S.last >= AWAY ? now.day : S.back, lately: S.today?.min ? [...S.lately, S.today.min].slice(-3) : S.lately, today: { day: now.day, waited: now.due, review: false, light: false, practised: false, fresh: 0, parts: 0, did: [], min: 0 } }
}
// Three days in a row with seven minutes or less: then a review mustn't eat all of it
const brief = (S) => S.lately.length >= 3 && S.lately.slice(-3).every((m) => m <= 7)
const isNew = (l, p) => !l.easy && p < 2

// What each length holds. 'course' is whatever the course has next: one part. 'lesson' is a whole one. 'extra': the oldest piece of listening, game or Köln you haven't met, or else another round of the game
export const PLANS = { 5: ['course'], 10: ['review', 'course'], 15: ['review', 'course', 'course'], 30: ['review', 'lesson', 'extra', 'extra'], 60: ['review', 'lesson', 'extra', 'extra', 'lesson', 'extra', 'easy', 'write'] }

/** now: { day, due: how many sentences wait, iphone: in the browser on an iPhone }. Gives { do, name, min, line, ... }, and sometimes enough (stopping is the better choice) and also (the other button) */
export function offer(S, C, now) {
  const { day } = now, t = S.today, U = C.units[S.unit], L = U?.lessons[S.lesson]
  const { waited } = t, back = S.away >= AWAY
  // The next part of the course
  const part = () => {
    if (!L) return null
    const p = L.parts[S.part], again = back && S.part > 0 && !t.parts
    return { do: 'lesson', unit: S.unit, lesson: S.lesson, part: S.part, name: `${S.part ? p.name : L.title}, part ${S.part + 1} of ${L.parts.length}`, min: p.min, line: p.line, fresh: isNew(L, S.part), ...(again && { recap: true }) }
  }
  const review = () => {
    const n = Math.min(now.due, back || (S.back !== null && day - S.back < AWAY) ? BACK : (S.plan?.day === day ? S.plan.min === 5 : brief(S)) && waited <= TIRED ? SHORT : waited > TIRED && !S.plan && brief(S) ? BACK : MOST)
    return { do: 'review', n, name: `Review, ${n} ${n === 1 ? 'thing' : 'things'}`, min: minutes(n), line: back ? 'First what happened last.' : 'First the sentence from yesterday.', ...(back && { recap: true }) }
  }
  const extras = (kind) => C.units.slice(0, S.unit + 1).flatMap((u, n) => u.extras.filter((x) => (n < S.unit || (x.from ?? x.after) <= S.lesson) && (!kind || x.do === kind)))
  const show = (x) => ({ ...x })
  // Something without new words that hasn't been done today: first what you've never done, and the game last, since it never runs out
  const light = (kinds = ['listen', 'koeln', 'game']) => { const last = t.did.at(-1); for (const k of kinds) { if (k === last) continue; const x = extras(k).filter((y) => !S.heard[y.id]).at(-1) ?? (k === 'game' ? extras(k).at(-1) : null); if (x) return show(x) } return null }
  const nextUnit = () => { const u = C.units[S.unit + 1]; if (!u) return null; const p = u.lessons[0].parts[0]; return { do: 'lesson', unit: S.unit + 1, lesson: 0, part: 0, name: `${u.lessons[0].title}, part 1 of ${u.lessons[0].parts.length}`, min: p.min, line: p.line, fresh: isNew(u.lessons[0], 0) } }
  // Whoever sits down for half an hour or more gets something new, also when a lot came back: one lesson
  const long = S.plan?.day === day && S.plan.min >= 30, tired = waited > TIRED && !back && !(long && t.fresh < 1), two = t.fresh >= 2

  const write = (line = 'About your day. They go on the shelf.') => ({ do: 'write', id: 'write', name: 'Three sentences', min: 4, line })
  // Three parts of six questions, as a lesson has. They needn't be done on the same day
  const test = (n) => { const k = S.test[n]?.part ?? 0; return { do: 'test', unit: n, part: k, name: `Test, part ${k + 1} of 3`, min: 3, line: k ? 'What you\'ve answered is kept.' : `You've done every lesson in ${C.units[n].title} This is to see what you can say now.` } }
  const units = Object.keys(S.ended).map(Number), untested = units.find((n) => !S.test[n]?.day && S.ended[n] < day), missed = units.find((n) => S.test[n]?.day && S.test[n].missed.length)
  // What the course itself has next. Between two lessons an older test comes first, and then one thing a day that went wrong in it. Nothing on the evening before a test, and nothing after the last one
  const go = () => (L ? part() : nextUnit())
  const next = () => {
    if (S.part) return part()
    if (untested !== undefined) return test(untested)
    if (missed !== undefined && !t.practised) { const m = S.test[missed].missed; return { do: 'practice', unit: missed, id: m[0], name: `Practice, ${C.units[missed].abilities.find((a) => a.id === m[0])?.name ?? m[0]}`, min: 5, line: m.length > 1 ? `${m.length} things from the test are worth five minutes each. One a day.` : 'The last thing from the test.', also: go() } }
    return !L && S.ended[S.unit] === day && !long ? null : go()
  }
  const TOMORROW = 'You\'ve done every lesson in this unit. The test comes tomorrow, and the next month can begin tonight if you like.', wait = (x) => x?.fresh && (tired || two)
  // Each piece of listening, each round of the game and each piece of Köln is offered once by itself, between two lessons
  const placed = () => (S.part || (!L && S.test[S.unit]?.day) ? null : U.extras.find((e) => e.after === S.lesson && !S.offered[e.id] && e.do !== t.did.at(-1)))
  const course = () => {
    const x = placed(), n = next()
    if (x) return { ...x, once: true, ...(n ? { also: n } : S.ended[S.unit] === day ? { line: TOMORROW } : {}) }
    if (!n) { const u = nextUnit(), y = (t.did.filter((x) => x === 'game').length < 2 || !u) && (light() ?? light(['game', 'listen', 'koeln'])) || u || write(); return { ...y, enough: true, ...(u && y !== u && { also: u }), line: S.ended[S.unit] === day ? TOMORROW : 'You\'ve done all of it.' } }
    if (!wait(n)) return { ...n, ...(n.do === 'lesson' && t.review && t.parts > 0 && { rest: true }) }
    const y = t.light ? null : light()
    return y ? { ...y, line: two ? 'Two lessons with new words today. This has none.' : 'A lot came back today. This has nothing new.', also: n } : { ...n, enough: true, line: two ? 'That\'s enough new German for today. The next lesson is just as good tomorrow.' : 'That\'s enough for today. Nothing new until these have settled.' }
  }

  if (S.first === null) { const p = part(); return now.iphone && !S.no ? { do: 'install', name: 'put it on your home screen', min: 1, line: p.line, begin: true } : { ...p, begin: true } }
  if (back && !t.review && now.due) return review()
  // Left in the middle, earlier today
  if (S.left?.day === day) return { ...S.left.what, line: 'You were in the middle of this.', resume: true }
  const P = S.plan?.day === day ? S.plan : null
  if (P) {
    const left = P.min - (t.min - P.from), last = t.did.at(-1), rounds = t.did.filter((x) => x === 'game').length, calm = () => light(rounds < 3 ? ['listen', 'koeln', 'game'] : ['listen', 'koeln'])
    const give = { review: () => (!t.review && now.due ? review() : null), course: () => { const n = next(); return wait(n) ? calm() : n }, easy: () => (L?.easy ? part() : calm()), write: () => (t.did.includes('write') ? null : write()), game: () => (rounds < 3 ? light(['game']) : null), listen: () => light(['listen']), koeln: () => light(['koeln']) }
    give.lesson = give.course
    give.extra = () => { const x = extras().filter((y) => !S.heard[y.id] && y.do !== last).sort((a, b) => a.after - b.after)[0]; return x ?? (rounds < 2 ? light(['game']) : null) }
    give.old = () => extras('listen').filter((x) => S.heard[x.id] < day - 2).sort((a, b) => S.heard[a.id] - S.heard[b.id]).map((x) => ({ ...x, line: 'You\'ve heard it once. See how much more you get now.' }))[0]
    give.third = () => (P.min >= 60 && t.fresh < 3 ? next() : null)
    // First what was planned, and then, if there is time left, whatever fits
    for (const [i, step] of [...P.steps, 'course', 'easy', 'write', 'listen', 'koeln', 'third', 'old', 'game'].entries()) {
      const x = left >= 3 || i === 0 && P.steps.length && left > 0 ? give[step]() : null
      if (x && x.min <= left + 3 && !(x.do === last && !['lesson', 'practice', 'test'].includes(x.do))) return { ...x, plan: { step: i < P.steps.length ? i : -1, left, of: P.min } }
    }
  }
  if (!t.review && now.due && day > S.first) return review()
  const c = course()
  return P ? { ...c, enough: true, line: `That was your ${P.min} minutes.` } : c
}

/** Something was finished. what: an offer, or anything else you opened yourself. more: { missed } after a test, { again: true } for something done once more */
export function done(S, C, now, what, more = {}) {
  const { day } = now, t = { ...S.today }, N = { ...S, today: t, left: null, offered: { ...S.offered }, heard: { ...S.heard }, ended: { ...S.ended }, test: { ...S.test } }
  N.first ??= day; N.last = day
  t.did = [...t.did, what.do]; t.min += what.min
  if (what.id) N.heard[what.id] = day
  if (what.do === 'review') t.review = true
  if (['listen', 'koeln', 'game'].includes(what.do)) { if (!what.once) t.light = true; if (what.once) N.offered[what.id] = true }
  if (what.do === 'practice') { t.practised = true; N.test[what.unit] = { ...N.test[what.unit], missed: (N.test[what.unit]?.missed ?? []).filter((x) => x !== what.id) } }
  if (what.do === 'test') { const k = what.part + 1, missed = [...(S.test[what.unit]?.missed ?? []), ...(more.missed ?? [])]; N.test[what.unit] = { part: k, missed, ...(k === 3 && { day }) } }
  // Doing something once more never moves the main button
  if (what.do === 'lesson' && !more.again) {
    // Going on past something that was offered: it isn't offered again, and stays in All lessons
    for (const e of C.units[S.unit].extras) if (e.after <= (what.unit > S.unit ? 99 : what.lesson) && (what.part === 0)) N.offered[e.id] = true
    N.unit = what.unit; N.lesson = what.lesson; N.part = what.part + 1; t.parts++
    const l = C.units[what.unit].lessons[what.lesson]
    if (N.part >= l.parts.length) { N.part = 0; N.lesson++; if (!l.easy) t.fresh++; if (N.lesson >= C.units[what.unit].lessons.length) N.ended[what.unit] = day }
  }
  // A whole lesson in the plan is done when its last part is
  const P = S.plan, i = what.plan?.step
  if (P?.day === day && i >= 0) N.plan = { ...P, steps: P.steps.slice(['lesson', 'easy'].includes(P.steps[i]) && what.do === 'lesson' && N.part ? i : i + 1) }
  return N
}
/** You said how long you have. It holds until four in the morning */
export const plan = (S, now, min) => ({ ...S, plan: { day: now.day, min, from: S.today.min, steps: [...PLANS[min]] } })
/** The cross, in the middle of something */
export const leave = (S, now, what) => ({ ...S, left: { day: now.day, what } })
export const button = (o) => `${o.begin ? 'Begin' : 'Go on'}: ${o.begin && o.do === 'install' ? 'first, ' : ''}${o.name}, ${o.min} min`
