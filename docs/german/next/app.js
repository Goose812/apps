// The redone course as a grey trial: every screen in german/phases/2.1/map.md, with lesson 1 in it. Keeps its own place, and never touches the app.
import L from './lesson1.js'
import C from './course.js'
import { second, plain, alone } from './judge.js'
import { LENGTHS, wake, offer, done, plan, leave, jump, here, button, instead } from './today.js'
import { KEY, OLD, DAY, NEW, clean, isCopy, fresh, graded, SHOWN } from './state.js'
import { dayOf, ref, later, AGAIN, asks, tasks, waits, asked } from './review.js'
import { newCard, answerCard } from '../core.js'
import { el, text, p, btn, speak, hush, hasVoice, voicesCome, draw as paint, sound, pic, tape } from './ui.js'
import { FACES, END, HOPS, SIGNS } from './pictures.js'
import { play } from './task.js'
import { bells } from './game.js'

const app = document.getElementById('app'), VERSION = '3.4'
let S = read(), unsaved = false
function read() { try { const x = JSON.parse(localStorage.getItem(KEY)); return x ? clean(x, C) : old() } catch { return NEW() } }
// Somebody who did lesson 1 in the first trial keeps it
function old() { const o = JSON.parse(localStorage.getItem(OLD) ?? 'null'); if (!o) return NEW(); const at = o.day ? Math.floor((new Date(o.day).getTime() + 12 * 36e5) / DAY) : null; return clean(at === null ? { name: o.name ?? '' } : { name: o.name ?? '', memory: o.memory ?? '', first: at, last: at, lesson: 1, lessons: { '0.0': at }, cards: Object.fromEntries(L.new.map((w) => [w, newCard(at * DAY)])) }) }
// A phone that is full or a browser that keeps nothing: the app goes on, and says so on the first page
/** The number only goes up when it was saved: otherwise the older one on the phone looks like the work of another tab, and comes back */
const save = () => { const rev = S.rev; S.rev++; try { localStorage.setItem(KEY, JSON.stringify(S)); unsaved = false } catch { S.rev = rev; unsaved = true } }
/** Open in two places, on the home screen and in the browser: the one you come back to takes over what the other one did */
function catchUp() { let x = null; try { x = JSON.parse(localStorage.getItem(KEY)) } catch { /* then ours counts */ } if (!x || x.rev === S.rev) return; hush(); tape.drop(); S = clean(x, C); run = null; while (at().s !== 'start') { history.replaceState({ s: 'start' }, '') } draw() }
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) catchUp() }); document.addEventListener('visibilitychange', () => { if (!document.hidden) catchUp() })
// Which lesson the saved screens belong to
const STAMP = [...JSON.stringify(L.parts)].reduce((a, c) => (Math.imul(a, 31) + c.codePointAt(0)) | 0, 7).toString(36)
const clock = () => Date.now() + S.shift * DAY
const now = () => { const d = new Date(clock()); return { day: dayOf(d), ...((w) => ({ due: w.length, tonight: w[0] === 'tonight' }))(waiting()), iphone: /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone, offline: navigator.onLine === false } }
const iphone = () => now().iphone
/** On Android the phone itself says when the app can go on the home screen */
let ask = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; if (!run && at()?.s === 'settings') draw() }); addEventListener('appinstalled', () => { ask = null })
const putHome = () => ask && btn('Put it on your home screen', async () => { const e = ask; ask = null; await e.prompt().catch?.(() => {}); draw() })
/** Everything is saved on the phone, and the next start is from there */
let kept = ''
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { kept = 'yes' }, () => { kept = 'no' }).then(() => { if (!run && at().s === 'settings') draw() })
/** Somebody who used the first version of the course */
const before = () => { try { const o = JSON.parse(localStorage.getItem('german.v1')); return Object.keys(o?.cards ?? {}).length > 0 } catch { return false } }

/** How far into lesson 1 you've been: part 1, screen 3 is 3, part 2 is 100 and on */
const far = () => ('0.0' in S.lessons ? 999 : Math.max(S.far ?? -1, S.unit || S.lesson ? 999 : S.part * 100 - 1))

// ── What is in each thing you can open ──
const made = (u, l) => C.units[u]?.lessons[l]?.made
// Practice is never the same twice in a row: another set of lies, another order, and every other task has its other sentence
const LIES = ['lie2', 'lie', 'lie2+', 'lie+'], SIX = (n) => { const l = ['1.5', '1.6', '2.2', '1.9', '2.3', '1.8']; return l.map((_, i) => l[(i * (n % 2 ? 5 : 1) + n) % 6]).map((r, i) => { const [a, b] = r.split('.'); return n && (i + Math.floor(n / 2)) % 2 ? { ...alone(L.parts[a][b]), story: false } : ref(r) }) }
const waiting = () => waits(S, clock(), !S.mute && hasVoice())
/** What went wrong today, in other sentences */
const missed = (n) => { const all = AGAIN.filter((r) => !SHOWN.includes(ref(r).k)), hard = all.filter((r) => (asks(S, r).w ?? []).some((x) => S.hard[x])); return [...hard, ...all.filter((r) => !hard.includes(r))].slice(0, n) }
const LATER = (title, en, choices) => [{ k: 'later', title, en, choices }]
/** The lesson once more: every other task has its other sentence, and next time it's the rest of them. What moves the story stays */
const changed = (part) => L.parts[part].map((s, n) => (s.again && !s.stay && !s.story && (n + (S.seen.redo ?? 0)) % 2 ? { ...second(s), again: s } : s))
function steps(w, M) {
  const X = C.units[w.unit]?.lessons[w.lesson]
  if (w.do === 'lesson' && w.only) return (S.misses['0.0'] ?? []).map(ref)
  if (w.do === 'lesson') return made(w.unit, w.lesson) ? (w.redo ? changed(w.part) : L.parts[w.part]) : LATER(X.title, `This lesson isn't made yet. In the finished app this part takes ${w.min} minutes.${X.tonight && w.part === 2 ? ` After it you can say this: *${X.tonight}* ${X.when}` : ''}`, [['Pretend it\'s done', {}]])
  if (w.do === 'review') return (M.list ??= w.again ? missed(w.n) : [...(w.recap ? ['last'] : []), ...waiting().slice(0, w.n)], tasks(S, M.list))
  if (w.do === 'practice' && w.id === 'bin-bist') return [{ k: 'rule', at: 'hands' }, ref(LIES[(S.seen.other ?? 0) % 4]), ...SIX(S.seen.other ?? 0)]
  if (w.do === 'listen' && C.listen[item(w)?.made]) return [{ k: 'listen', ear: true, do: C.listen[item(w).made].q, ...C.listen[item(w).made] }]
  if (w.do === 'koeln' && item(w)?.made) return C.koeln.pieces.map((x, n) => ({ k: 'piece', title: n ? '' : C.koeln.title, at: x.at, shows: x.shows, en: x.en, ...(x.de && { saying: x.de }), ...(n === C.koeln.pieces.length - 1 && { links: C.koeln.from }) }))
  if (w.do === 'test') return LATER('Test', 'The test comes with the rest of the unit. Each part has six tasks, and tries two things from the unit.', [['Pretend you got them right', { missed: [] }], ['Pretend some went wrong', { missed: [`a${w.part * 2}`] }]])
  if (w.do === 'practice') return LATER('Practice', 'Seven or eight tasks on one thing, in sentences you haven\'t met.', [['Pretend you got them right', { passed: true }], ['Pretend most went wrong', { passed: false }]])
  if (w.do === 'game') return [{}]
  return LATER(w.name, 'This comes with the rest of the unit.', [['Pretend it\'s done', {}]])
}
const item = (w) => C.units.flatMap((u) => u.extras).find((x) => x.id === w.id)
/** At the top of what you're in: which one, when there are several */
const titleOf = (w) => (w.do === 'practice' ? `Practice: ${C.units[w.unit ?? 0].abilities?.find((a) => a.id === w.id)?.name ?? (w.id === 'bin-bist' ? 'ich bin, du bist' : w.id)}` : ['listen', 'koeln'].includes(w.do) && item(w)?.name ? own(item(w).name) : nameOf(w))
/** Its own name, without what kind of thing it is */
const own = (t) => t.replace(/^(?:Listen|Köln): (.)/, (_, c) => c.toUpperCase())
const nameOf = (w) => (w.do === 'lesson' ? (w.only ? 'What I missed' : made(w.unit, w.lesson) && w.part ? `${C.units[w.unit].lessons[w.lesson].title}: ${C.units[w.unit].lessons[w.lesson].parts[w.part].name}` : C.units[w.unit].lessons[w.lesson].title) : { review: 'Review', test: 'Test', practice: 'Practice', game: 'The doorbells', listen: 'Listen', koeln: 'Köln', write: 'Three sentences' }[w.do])

// ── Going from screen to screen. The phone's back button does the same as the arrow and the cross ──
let run = null, home = false, inside = null
const at = () => history.state ?? { s: 'start' }
const show = (s) => { history.pushState(s, ''); arrive() }
const swap = (s) => { history.replaceState(s, ''); arrive() }
const back = () => history.back()
const toStart = (stop) => { home = true; if (stop) S.stopped = now().day; if (at().s === 'start') arrive(); else history.back() }
// The cross leaves, also when you're looking back. The phone's back button first leads back to now
let leaving = false
const leaveIt = () => { leaving = true; history.back() }
addEventListener('popstate', () => { const was = inside, go = leaving; leaving = false; if (!home && !go && was && run?.back?.()) { history.pushState(was, ''); inside = was; return } if (home && at().s !== 'start') return history.back(); home = false; if (stale()) history.replaceState({ s: 'start' }, ''); arrive() })
/** A tab the browser opens again by itself may stand in a lesson that was finished somewhere else since */
const stale = () => { const w = at().s === 'run' && at().what; return w && !S.mid[id(w)] && !(w.do === 'lesson' && !w.redo && !w.only && w.unit === S.unit && w.lesson === S.lesson && w.part === S.part) }
function arrive() {
  hush(); drop(); S = wake(S, now()); run = null
  const s = at()
  if (s.s === 'run') open(s.what); else { save(); draw() }
}
/** Something was being worked through, and now it isn't */
function drop() { tape.drop(); if (S.bells?.muted) S.mute = S.bells.muted = false; const r = S.running; if (!r) return; S.running = null; S = leave(wake(S, now()), now(), r.what, r.rest) }
const id = (w) => [w.do, w.unit, w.lesson, w.part, w.id, w.again && 'once', w.redo && 'redo', w.only && 'only', w.do === 'review' && now().day].map((x) => x ?? '').join(':')
/** Starts something, or goes on where it was left. Chrome knows its voices a moment after the page is there, and what has sound waits for them */
let place = null, warned = null, known = false
function open(what) {
  if (known || hasVoice()) return begun(what)
  const here = at(); voicesCome().then(() => { known = true; if (!run && at() === here) begun(what) })
}
function begun(what) {
  S.stopped = null
  const k = place = id(what), M = S.mid[k] ??= { R: { at: 0, miss: [], again: null, turn: 0 }, min: what.min }, list = steps(what, M)
  if (!list.length) return back()
  if (what.do === 'write') { S.running = { what, rest: {} }; save(); return draw() }
  const wrong = (ws) => { for (const w of ws) if (S.cards[w]) S.cards[w] = answerCard(S.cards[w], 'wrong', clock()) }
  if (what.do === 'game') { run = bells(M.R, { S, top, draw, field, keys, missed: wrong, keep: () => { S.running = { what, rest: {} }; save() }, done: () => finish(what, {}) }); return run.begin() }
  fresh(M, STAMP, list.length)
  const start = () => { run = play(M.R, {
    S, L, name: nameOf(what), words: () => C.words.filter((w) => far() >= w.from), steps: list, once: what.do === 'listen', tasks: what.do === 'review', draw, field, keys,
    // In review a missed tapping task comes back as its other sentence, so that nobody taps it from memory. What you write comes back as it was
    second: (n) => { const r = what.do === 'review' && /^(\d)\.(\d+)$/.exec(M.list?.[n] ?? ''), s = list[n]; return r && ['do', 'catch', 'order'].includes(s.k) ? later(s.one ? ref(r[0]) : { ...alone(L.parts[r[1]][r[2]]), story: false }) : s.again ? second(s) : s },
    top: (count, ago) => top(what.do === 'lesson' && what.part && !what.only && made(what.unit, what.lesson) ? C.units[what.unit].lessons[what.lesson].parts[what.part].name : titleOf(what), count, ago),
    keep: (R) => { if (what.do === 'lesson' && !what.only && made(what.unit, what.lesson) && !R.again) S.far = Math.max(S.far ?? -1, what.part * 100 + R.at); const left = run?.left() ?? list.length, rest = what.do === 'review' ? { n: run?.tasks() ?? left, min: Math.max(1, Math.round((run?.tasks() ?? left) * .3)) } : { min: Math.max(1, Math.round((M.min ?? what.min) * left / list.length)) }; S.running = { what, rest: R.at || R.done ? rest : {} }; save() },
    answered: (n, wrong, again, was, help) => { if (what.do === 'lesson' && !what.only && list[n].call && /\bhund\b/i.test(was) && list[n].k === 'build') S.dog = true; if (again) { if (what.do === 'lesson' && !what.unit && !what.lesson && !wrong) (S.twice ??= {})[`${what.part}.${n}`] = now().day; return } if (what.do === 'review') S.cards = graded(S.cards, list[n], { wrong, was, ...help }, clock(), M.before ??= {}); if (what.do === 'lesson' && wrong && made(what.unit, what.lesson) && list[n].again && !what.only) { const r = `${what.part}.${n}`; S.misses['0.0'] = [...new Set([...(S.misses['0.0'] ?? []), r])] } },
    done: (R) => finish(what, { wrong: R.wrong ?? 0, ...R.more }),
  }); run.begin() }
  // A saved screen that can't be shown: that one begins again, and the rest stays
  try { start() } catch (e) { console.warn(e); const a = Math.floor(M.R.at); M.R = { at: Math.min(Math.max(0, Number.isFinite(a) ? a : 0), list.length - 1), miss: [], again: null, turn: 0 }; start() }
}
function finish(what, more) {
  const before = S.lesson
  // Under the name it began with: a review that was open past the night has yesterday's
  const k = place ?? id(what), { list = [], before: marks = {} } = S.mid[k] ?? {}
  S.running = null; delete S.mid[k]; place = null
  if (what.do === 'lesson' && made(what.unit, what.lesson) && !what.only) for (const s of L.parts[what.part]) for (const w of s.w ?? []) if (L.new.includes(w)) S.cards[w] ??= newCard(clock())
  // Asks the browser not to throw anything away when the phone is full
  if (what.do === 'lesson') navigator.storage?.persist?.().catch(() => {})
  if (what.do === 'lesson' && what.part === 2) { S.mute = false; S.dumb = false }
  if (what.do === 'review') { if (list.includes('lie')) S.seen.lie = true; S.seen.ears = (S.seen.ears ?? 0) + 1; const a = asked(S, list, marks, clock()); S.asked = a.asked; S.hard = a.hard; more = { ...more, back: a.back, hard: Object.keys(marks).filter((w) => marks[w].how === 'wrong'), mine: Object.keys(marks).filter((w) => marks[w].how === 'right'), asked: Object.keys(marks) } }
  if (what.redo && what.part === 2) S.seen.redo = (S.seen.redo ?? 0) + 1
  // Each time you practise, the next of the four sets of lies
  if (what.do === 'practice') S.seen.other = (S.seen.other ?? 0) + 1
  if (what.only) S.misses['0.0'] = []
  S = done(S, C, now(), what, more)
  if (what.do === 'lesson' && !what.redo && what.unit === 0 && what.lesson === 1 && what.part === 2 && !S.shelf.some((x) => x.card)) S.shelf.push({ card: true, day: now().day })
  run = null; save(); swap({ s: 'done', what, more, moved: before !== S.lesson })
}

// ── What they all have in common ──
const top = (name, c, ago) => [el('header', {}, el('button', { type: 'button', className: 'cross', ariaLabel: 'Close', onclick: leaveIt }, paint(SIGNS.x)), el('b', { textContent: name }), ago ? el('button', { type: 'button', className: 'ago', ariaLabel: `${c?.n >= 0 ? `${c.again ? 'Again: ' : ''}${c.n + 1} of ${c.all}. ` : ''}See the screen before`, onclick: ago }, paint(SIGNS.back), nth(c) || 'Before') : nth(c) && el('span', { textContent: nth(c) })), c && stick(c)]
const nth = (c) => (c && c.n >= 0 ? `${c.again ? 'Again: ' : ''}${c.n + 1} of ${c.all}` : '')
/** The tally stick: a notch for each task that's done */
const stick = (c) => el('div', { className: 'stick', ariaHidden: 'true' }, Array.from({ length: c.of }, (_, i) => el('span', { className: i === c.see ? `see ${i < c.cut ? 'cut' : ''}` : i < c.cut ? 'cut' : !c.again && i === c.n ? 'now' : '' })), c.again && Array.from({ length: c.all }, (_, i) => el('span', { className: `more ${i < c.n ? 'cut' : i === c.n ? 'now' : ''}` })))
const head = (name) => el('header', {}, el('button', { type: 'button', className: 'cross', ariaLabel: 'Back', onclick: back }, paint(SIGNS.back)), el('b', { textContent: name }))
const live = el('div', { className: 'live' }); live.ariaLive = 'polite'; document.body.append(live)
const bar = (...x) => el('div', { className: 'bar' }, ...x), mid = (...x) => el('div', { className: 'mid' }, ...x)
const sub = (label, small, go, c = '') => el('button', { type: 'button', className: c, onclick: go }, label, el('small', { textContent: small }))
const hear = (de) => hasVoice([['you', de]], S.name) && sound('Hear it', () => speak([['you', de]], { S }))
function field(v, set, c) { const f = el(c === 'gap' ? 'input' : 'textarea', { className: c ?? '', value: v, lang: 'de', autocapitalize: 'sentences', autocomplete: 'off', spellcheck: false, ariaLabel: 'Your answer', oninput: () => set(f.value), onfocus: () => { app.classList.add('typing'); setTimeout(see, 50) }, onblur: () => setTimeout(() => { if (!document.activeElement?.matches('textarea, input, .keys button')) app.classList.remove('typing') }, 150), onkeydown: (e) => { if (e.key === 'Enter' && c !== 'long') { e.preventDefault(); if (e.repeat) return; app.querySelector('.bar .main:not(:disabled)')?.click() } } }); if (c !== 'gap') f.rows = c === 'long' ? 6 : 2; f.setAttribute('autocorrect', 'off'); return f }
const keys = () => el('div', { className: 'keys' }, ['ä', 'ö', 'ü', 'ß'].map((c) => el('button', { type: 'button', textContent: c, onpointerdown: (e) => e.preventDefault(), onclick: () => { const f = document.activeElement?.matches('textarea, input') ? document.activeElement : app.querySelector('textarea, input'); f.setRangeText(c, f.selectionStart, f.selectionEnd, 'end'); f.dispatchEvent(new Event('input')); f.focus() } })))
function draw() {
  document.documentElement.dataset.theme = S.opts.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.opts.theme
  const typing = document.activeElement?.matches?.('textarea, input'), s = at(), pos = app.querySelector('.mid')?.scrollTop ?? 0, key = run ? `run ${run.key()}` : s.s, same = draw.last === key
  const was = document.activeElement, held = was?.matches?.('#app button') ? was.k ?? was.ariaLabel ?? was.textContent : null
  app.replaceChildren(...(run ? run.view() : (screens[s.s] ?? screens.start)(s)).flat().filter(Boolean))
  // A full phone: say it once, where it happens
  if (run && unsaved && (warned ??= key) === key) app.querySelector('.mid')?.prepend(p('The phone isn\'t saving this. What you do now is gone when you close the app.', 'do'))
  app.classList.toggle('typing', !!typing && !!run)
  // Whoever uses a keyboard or a screen reader stays on the button they pressed
  if (held) [...app.querySelectorAll('button:not(:disabled)')].find((b) => (b.k ?? b.ariaLabel ?? b.textContent) === held)?.focus({ preventScroll: true })
  // The button is gone, as Ring is once you've rung: then to what happened
  if (held && run && document.activeElement === document.body) { const x = app.querySelector('.game .say'); if (x) { x.tabIndex = -1; x.focus({ preventScroll: true }) } }
  const spoken = run?.live?.() ?? ''; if (live.textContent !== spoken) live.replaceChildren(...text(spoken))
  inside = run ? history.state : null
  const f = app.querySelector('textarea, input')
  if (run && typing && f && run.state !== 'told') f.focus()
  app.querySelector('.mid')?.scrollTo(0, same ? pos : 0)
  // Somebody tapping fast through a part shouldn't tap the next one open too
  if (s.s === 'done' && draw.last !== 'done') { app.style.pointerEvents = 'none'; setTimeout(() => { app.style.pointerEvents = '' }, 300) }
  draw.last = key
  if (!run) { draw.main = ''; return below() }
  // And every new screen waits a moment, so that a double tap doesn't skip the answer, or a page with new words
  const main = `${key} ${run.state}`, b = app.querySelector('.bar')
  if (b && main !== draw.main) { b.style.pointerEvents = 'none'; setTimeout(() => { b.style.pointerEvents = '' }, 300) }
  draw.main = main
  // A picture with no room left for it goes away with its lines
  const thin = app.querySelector('.tight > .pic'); if (thin && thin.offsetHeight < 3.5 * parseFloat(getComputedStyle(document.documentElement).fontSize)) thin.hidden = true
  const say = app.querySelector('.mid:not(.game) .say, .found textarea'); say?.scrollIntoView({ block: 'nearest' })
  if (app.classList.contains('typing')) { see(); if (run.state === 'copy' && app.querySelector('.mid .gaps')) app.querySelector('.say .was')?.scrollIntoView({ block: 'start' }) } else if (run.state === 'copy') { const row = app.querySelector('.tiles.built'), m = app.querySelector('.mid'); if (row && !row.querySelector('button')) { if (row.getBoundingClientRect().bottom > m.getBoundingClientRect().bottom) app.querySelector('.say .was')?.scrollIntoView({ block: 'start' }) } else (row ?? app.querySelector('.mid textarea, .mid .gaps'))?.scrollIntoView({ block: 'nearest' }) } else if (say) whole(say); else if (app.querySelector('.tiles.built button')) app.querySelector('.tiles.built').scrollIntoView({ block: 'nearest' })
  if (!app.classList.contains('typing') && !say && !app.querySelector('.game')) whole(app.querySelector('.choices [aria-pressed=true], .tiles.built, .lines.built'))
  below()
}
/** No half line of text under the top bar: scroll on to where the next thing begins */
function whole(say) {
  const m = app.querySelector('.mid'), top = m.getBoundingClientRect().top; if (m.scrollTop < 2) return
  const half = (list) => [...list].find((x) => { const r = x.getBoundingClientRect(); return r.top < top - 2 && r.bottom > top + 2 && !(say && x.contains(say)) }), box = half(m.children), cut = box?.matches('.lines, .choices, .tiles') ? half(box.children) : box; if (!cut || cut.matches('.pic')) return
  const by = cut.getBoundingClientRect().bottom - top + 2, room = m.scrollHeight - m.clientHeight - m.scrollTop
  if (!say?.matches('.say') && by > m.clientHeight / 4) return
  if (by > room) m.style.paddingBottom = `${by - room + 8}px`
  m.scrollTop += by
}
/** When there is more below, the edge of the bar is torn, and says so */
function below() {
  const m = app.querySelector('.mid'), b = app.querySelector('.bar'); if (!m || !b) return
  const all = b.querySelectorAll('button'), only = all.length === 1 && all[0].textContent === 'Next' ? all[0] : null, name = only?.textContent; let on = false
  const down = () => m.scrollBy({ top: m.clientHeight * .7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), tab = el('button', { type: 'button', className: 'below', textContent: 'More below', onclick: down })
  // A button that stands alone says it itself, and goes on once you've seen the rest
  const look = () => { on = m.scrollHeight - m.scrollTop - m.clientHeight > 10; b.classList.toggle('torn', on); b.classList.toggle('room', on && !only && !app.classList.contains('typing')); tab.hidden = !on || !!only || app.classList.contains('typing'); if (only) { const t = on ? 'More below' : name; if (only.textContent !== t) only.textContent = t } }
  if (only) b.addEventListener('click', (e) => { if (on && only.contains(e.target)) { e.stopPropagation(); down() } }, true)
  m.after(el('div', { className: 'edge' }, tab)); m.addEventListener('scroll', look, { passive: true }); look(); setTimeout(look, 250)
  const o = new ResizeObserver(look); for (const x of [m, ...m.children]) o.observe(x)
}
const begin = (o) => { if (o.do === 'install') return show({ s: 'install' }); (at().s === 'done' ? swap : show)({ s: 'run', what: o }) }

/** The button that goes on: what, and under it how long */
const main = (o, c = 'main') => { const [a, ...b] = button(o).split(/, (?=part \d|\d+ min$)/); return el('button', { type: 'button', className: c, onclick: () => begin(o) }, text(a), el('small', { textContent: b.join(', ').replace(/(\d) min/g, '$1\u00a0min') })) }
const unitPic = () => { const met = far() >= 200, x = pic(met ? 'cloth2' : 'street', '', '', S.name); x.style.setProperty('--up', met ? '-31%' : '-24%'); return x }, WHO = ['Renate', 'Kemal', 'Mila'], lessonFace = (key) => /^l[012]$/.test(key) && paint(FACES[WHO[key[1]]])
// Another answer each day, until somebody opens it
const CLONK = ['Clonk, says the box. Mila looks at you.', 'Clonk. Lower down this time.', 'Nothing. Then clonk, when you have let go.', 'Clonk. Renate coughs in the kitchen.', 'Clonk, and something small rolls after it.', 'Clonk. Mila writes down the time.']
const clonk = () => { const say = el('span', { className: 'clonk', role: 'status' }); return el('button', { type: 'button', className: 'box2', onclick: () => { say.textContent = CLONK[now().day % CLONK.length] } }, pic('bells', L.pics.bells, '', S.name), say) }
// ── The screens ──
const screens = {
  start() {
    if (S.box !== 'done' && '0.0' in S.lessons && S.lessons['0.0'] < now().day && S.unit === 0 && S.lesson === 1) return memory()
    const o = offer(S, C, now()), fresh = S.first === null, P = S.plan?.day === now().day ? S.plan : null, left = P ? P.min - (S.today.min - P.from) : 0
    const h = S.lesson < C.units[S.unit].lessons.length && S.stopped === now().day && !o.resume && (o.enough || o.do === 'lesson') ? here(S, C) : null
    const first = mid('0.0' in S.lessons ? pic('gate2', 'The garden gate in March. A shoebox stands in front of it. On the lid it says Lotte.') : pic('gate', 'A garden gate in March. Nobody has opened it for a long time.'), el('h1', { textContent: fresh ? 'The third floor' : o.do === 'lesson' ? C.units[o.unit].lessons[o.lesson].title : item(o)?.name ?? nameOf(o) }), h ? [h.part > 0 && p(`Next time: part ${h.part + 1} of 3.`), p(h.line)] : p(o.line), fresh && before() && p('You\'ve used the first version of this course. What you did there stays there, and doesn\'t count here. This one begins at lesson 1.', 'soft'), unsaved && p('This browser doesn\'t let the app save anything. What you do now is gone when you close it.', 'do'), !fresh && left > 2 && p(`${Math.round(left)} of ${P.min} min left.`, 'soft'))
    first.classList.add('first')
    return [first,
      bar(main(o), fresh ? el('div', { className: 'links' }, far() >= 3 && btn('Words and rules', () => show({ s: 'lookup' }), 'quiet'), btn('Settings', () => show({ s: 'settings' }), 'quiet')) : [el('div', { className: 'row' }, sub('I have … minutes', 'A plan, or a video', () => show({ s: 'minutes' })), sub('All lessons', 'And the game, Köln, listening', () => show({ s: 'lessons' }))), el('div', { className: 'links' }, btn('Words and rules', () => show({ s: 'lookup' }), 'quiet'), (S.shelf.length > 0 || Object.keys(S.said).length > 0) && btn('The shelf', () => show({ s: 'shelf' }), 'quiet'), btn('Settings', () => show({ s: 'settings' }), 'quiet'))])]
  },
  install() {
    const got = S.first !== null || S.far > 0
    return [head('Put it on your home screen'), mid(got && p('The app on your home screen begins empty. Save a copy here first. Then open the new app, tap *Settings* and *Open a saved copy*.', 'do'), got && copyOut(), got && p('The copy is called german.json. You find it in Files, under Downloads.', 'soft'), p('In Safari the phone may throw away what you\'ve done. On the home screen it stays.'), el('ol', { className: 'install' }, [[SIGNS.dots, 'Tap the three dots beside the address. No dots? Go on to 2.'], [SIGNS.share, 'Tap Share, the square with an arrow.'], [SIGNS.add, 'Tap Add to Home Screen, further down. Then tap Add.'], [null, 'Close this page, and open German from your home screen.']].map(([sign, t]) => el('li', {}, sign ? paint(sign) : el('img', { src: '../icons/icon-192.png', alt: '' }), el('span', { textContent: t }))))), bar(got ? btn('Not now', back, 'quiet') : btn('Begin in the browser', () => { S.no = true; save(); swap({ s: 'run', what: offer(S, C, now()) }) }, 'quiet'))]
  },
  minutes() {
    const P = S.plan?.day === now().day ? S.plan : null, left = P ? Math.round(P.min - (S.today.min - P.from)) : 30, o = offer(S, C, now())
    return [head('I have … minutes'), mid(el('div', { className: 'lengths' }, LENGTHS.map((m) => el('button', { type: 'button', textContent: m, ariaPressed: String(P?.min === m), onclick: () => { S = plan(S, now(), m); save(); draw() } }))),
      P && !ahead().length && p(`The rest is done.${fitting(left).length ? ` ${Math.max(0, left)} minutes are left for a video.` : ''}`), P && ahead().length > 0 && [el('h2', { textContent: 'Your plan' }), el('ul', {}, ahead().map((x) => el('li', {}, `${x.name}, ${x.min} min`))), p(spare(left) <= 2 ? `That fills your ${P.min} minutes. A video takes the place of something in it.` : `That's ${left - spare(left)} minutes. ${fitting(spare(left)).length ? `The other ${spare(left)} are for a video.` : now().offline ? '' : `There's no video as short as the other ${spare(left)}.`}`)],
      el('h2', { textContent: 'Videos and podcasts' }), navigator.onLine === false && p('There\'s no network right now, and these need it.'), videos(P && spare(left) > 2 && fitting(spare(left)).length ? spare(left) : left)), P && bar(p(`${Math.max(0, left)} of ${P.min} min left`, 'soft'), main(o))]
  },
  // The evening in one go: who says what lights up. A tap on a line says that one
  whole() {
    const all = L.whole.flatMap((w) => w.lines), mark = (n) => { const ls = [...document.querySelectorAll('.whole .line')]; ls.forEach((x, i) => x.classList.toggle('on', i === n)); ls[n]?.scrollIntoView({ block: 'nearest' }) }, say = (slow) => speak(all, { S, slow, each: mark, then: () => mark(-1) })
    let n = 0
    return [head('The whole evening'), el('div', { className: 'mid whole' }, L.whole.map((w) => [pic(w.at, L.pics[w.at]), el('h2', { textContent: w.title }), w.lines.map(([who, de]) => { const k = n++; return el('button', { type: 'button', className: 'line say1', onclick: () => speak([all[k]], { S, each: () => mark(k), then: () => mark(-1) }) }, el('small', { textContent: who === 'you' ? 'You' : who }), el('span', { lang: 'de', textContent: de.replaceAll('<name>', S.name || '…') })) })])),
      hasVoice(all, S.name) ? bar(el('div', { className: 'two' }, btn('Slower', () => say(true), 'quiet'), btn('Hear it all', () => say(false), 'main'))) : bar(p('No German voice on this phone.', 'soft'))]
  },
  lessons(s) {
    // It opens where you left it
    const look = { open: s.open ?? S.look.open, row: s.row === undefined ? S.look.row : s.row }, open = look.open ?? S.unit, set = (x) => { S.look = { ...look, ...x }; save(); history.replaceState({ ...at(), ...x }, ''); draw() }, out = []
    if (S.unit > 0 || S.lesson >= 5) out.push(btn('Three sentences', () => begin({ do: 'write', id: 'write', name: 'Three sentences', min: 4, line: '' })))
    C.units.forEach((U, u) => {
      const n = U.lessons.filter((_, l) => `${u}.${l}` in S.lessons).length, can = u <= S.unit || n || u === S.unit + 1
      out.push(el('button', { type: 'button', className: 'unit', ariaExpanded: String(open === u), disabled: !can, onclick: () => set({ open: open === u ? -1 : u, row: null }) }, u === 0 && open === u && unitPic(), el('span', {}, can || u === S.unit + 1 ? `Unit ${u + 1}. ${U.title}` : `Unit ${u + 1}`, el('small', { textContent: n === U.lessons.length ? 'Done' : n ? `${n} of ${U.lessons.length} done` : u === S.unit + 1 ? 'Next' : u === S.unit ? 'You\'re here' : 'Comes later' }))))
      if (open !== u || !can) return
      const box = el('div', { className: 'inside' }), row = (key, name, state, inside) => { const isOpen = look.row === key; box.append(el('button', { type: 'button', className: 'row2', ariaExpanded: String(isOpen), onclick: () => set({ row: isOpen ? null : key }) }, u === 0 && lessonFace(key), el('span', { textContent: name }), el('small', {}, state === 'Done' && paint(SIGNS.right), state))); if (isOpen) box.append(el('div', { className: 'inside' }, inside())) }
      if (S.skipped) { const K = S.skipped; box.append(btn(`Go back to lesson ${K.lesson + 1}${K.unit === u ? '' : ` in unit ${K.unit + 1}`}`, () => { S = jump(S, K.unit, K.lesson); save(); toStart() })) }
      const reached = u < S.unit ? U.lessons.length : U.lessons.reduce((m, _, l) => (`${u}.${l}` in S.lessons || S.half[`${u}.${l}`] || (S.skipped?.unit === u && S.skipped.lesson === l) || (u === S.unit && l === S.lesson) ? l : m), -1), ahead = u > S.unit && !n
      if (ahead) box.append(p(`You have ${C.units[S.unit].lessons.length - S.lesson} ${C.units[S.unit].lessons.length - S.lesson === 1 ? 'lesson' : 'lessons'} left in unit ${S.unit + 1}. You can begin here anyway, and go back with one tap.`))
      U.lessons.forEach((X, l) => {
        const isDone = `${u}.${l}` in S.lessons, me = u === S.unit && l === S.lesson, label = `${l + 1}. ${X.title}`
        const start = () => { const o = (() => { const J = jump(S, u, l); return here(J, C) })(); return [p(o.line), btn(button(o), () => { S = jump(S, u, l); save(); begin(here(S, C)) }, 'main')] }
        if (isDone) row(`l${l}`, label, 'Done', () => [X.tonight && [p(`*${X.tonight}* ${X.when}`), hear(X.tonight)], redo(u, l, X), X.made && L.whole && btn('Hear the whole evening', () => show({ s: 'whole' })), X.made && S.misses['0.0']?.length > 0 && btn('Only what I missed', () => begin({ do: 'lesson', redo: true, only: true, unit: u, lesson: l, part: 0, min: 3 }))])
        else if (me) { row(`l${l}`, label, 'You\'re here', start); [...box.querySelectorAll('.row2')].at(-1).classList.add('here') }
        else if (l <= reached || (ahead && !l)) row(`l${l}`, label, ahead ? '' : S.half[`${u}.${l}`] ? `Part ${S.half[`${u}.${l}`]} of 3 done` : 'Not done', start)
        else box.append(el('p', { className: 'coming' }, el('span', { textContent: label }), el('small', { textContent: l && !ahead ? `After lesson ${l}` : 'Later' })))
      })
      const so = U.lessons.filter((_, l) => `${u}.${l}` in S.lessons).length, seen = new Set()
      // In the trial the game is open from the start
      const here1 = u === S.unit && box.querySelector('.here'), first1 = here1?.nextElementSibling?.matches('.inside') ? here1.nextElementSibling : here1; let after1 = first1
      for (const x of U.extras) { if (x.do === 'game') { if (seen.has('game')) continue; seen.add('game') } const ok = u < S.unit || n === U.lessons.length || (x.from ?? x.after) <= so || (x.do === 'game' && u === 0), game = x.do === 'game' ? 'a game, ' : ''; const row1 = (ok && !ahead ? el('button', { type: 'button', className: 'row2', onclick: () => begin(x) }, el('span', { textContent: x.name }), el('small', { textContent: S.heard[x.id] !== undefined ? 'Done' : `${game}${x.min} min` })) : el('p', { className: 'coming' }, el('span', { textContent: x.do === 'listen' ? 'Listen' : x.do === 'koeln' ? 'Köln' : x.name }), el('small', { textContent: ahead ? 'Later' : `${game}after lesson ${x.from || x.after}` }))); if (ok && !ahead && after1) { after1.after(row1); after1 = row1 } else box.append(row1) }
      const T = S.test[u]
      if (n < U.lessons.length) box.append(el('p', { className: 'coming' }, 'Test'))
      else if (T?.day) { row('test', 'Test', 'Done', () => [U.abilities.map((a) => (T.missed.includes(a.id) ? btn(`Practice: ${a.name}, 5 min`, () => begin({ do: 'practice', unit: u, id: a.id, min: 5 })) : p(`You can ${a.can}.`))), btn('Do it again', () => begin({ do: 'test', again: true, unit: u, part: 0, min: 3 }))]) }
      else box.append(el('button', { type: 'button', className: 'row2', onclick: () => begin({ do: 'test', unit: u, part: T?.part ?? 0, min: 3 }) }, el('span', { textContent: 'Test' }), el('small', { textContent: T ? `Part ${T.part + 1} of 3` : '9 min' })))
      out.push(box)
    })
    return [head('All lessons'), mid(out)]
  },
  done({ what, more }) {
    const o = offer(S, C, now()), last = what.do === 'lesson' && what.part === 2 && !what.again, X = C.units[what.unit]?.lessons[what.lesson], P = S.plan?.day === now().day ? S.plan : null, left = P ? Math.round(P.min - (S.today.min - P.from)) : 0
    const part = what.do === 'lesson' && !what.only && !what.again, title = part ? (last ? 'The lesson is done' : `Part ${what.part + 1} of 3 done`) : what.do === 'test' ? (what.part === 2 ? 'The test is done' : `Part ${what.part + 1} of 3 done`) : ['listen', 'koeln'].includes(what.do) ? titleOf(what) : { review: 'The review is done', practice: 'The practice is done', game: 'The doorbells are done', write: 'Your sentences are done' }[what.do] ?? (what.only ? 'That was what you missed' : 'The lesson is done once more')
    const words = Object.values(S.lessons), was = what.do === 'review' && !what.again && words.length && Math.max(...words) < now().day ? Object.entries(S.lessons).sort((a, b) => b[1] - a[1])[0][0] : null, W = was && C.units[was.split('.')[0]].lessons[was.split('.')[1]]
    const body = [el('h1', { textContent: title }), own1(what) ?? paint(part ? [...HOPS, END][what.part] : END)]
    if (last && X.made) { const E = L.parts[2].at(-1); body.unshift(clonk()); body.push(p(E.en), S.dog && p(E.dog)) }
    // The phone offered it, and the app kept quiet then
    if (part && !last && ask && (S.seen.home ??= `${now().day}.${what.part}`) === `${now().day}.${what.part}`) { body.push(p('You\'ll find it faster from your home screen.'), putHome()) }
    if (last && X.tonight) body.push(el('h2', { textContent: 'For tonight' }), p(`*${X.tonight}* ${X.when}`), hear(X.tonight))
    if (last && X.made && L.whole) body.push(btn('Hear the whole evening', () => show({ s: 'whole' })))
    if (last && X.made) body.push(el('h2', { textContent: 'You can say' }), el('div', { className: 'tiles' }, ['Guten Tag.', `Ich bin ${S.name || '…'}. Und du?`, 'Wie bitte?', 'Komm rein!', 'Danke.', 'Bist du neu?', 'Ja, ich bin neu.', 'Ich bin ein Hund.'].map((x) => btn(`*${x}*`, () => speak([['you', /^Ich bin .*du\?$/.test(x) ? `Ich bin ${S.name}. Und du?` : x]], { S })))), S.name && el('label', {}, 'On the doorbell ', el('input', { value: S.name, autocomplete: 'off', oninput: (e) => { S.name = e.target.value.trim() || S.name; save(); for (const b of document.querySelectorAll('.tiles button')) if (/^Ich bin .*Und du\?$/.test(b.textContent)) b.replaceChildren(el('i', { lang: 'de', textContent: `Ich bin ${S.name}. Und du?` })) } })))
    if (last && what.unit === 0 && what.lesson === 1 && !what.redo) body.push(p('On the shelf: the card Mila wrote about you.'))
    if (part && !last && made(what.unit, what.lesson)) { const say = L.says[what.part].replaceAll('<name>', S.name || '…'); body.push(el('div', { className: 'say two2' }, p(`You can say now: *${say}*`), hear(say))) }
    if (W?.tonight) body.push(el('div', { className: 'say' }, p(`*${W.tonight}* ${W.when}`), S.said[was] ? p('Said to somebody. There\'s a mark on the shelf.') : S.seen.notyet === `${was} ${now().day}` ? p(`Then tonight.${S.seen.cat > 1 ? '' : ' You can practise on a cat first.'}`) : [p('Did you say it to somebody?'), el('div', { className: 'links' }, btn('I said it to somebody', () => { S.said[was] = now().day; save(); draw() }), btn('Not yet', () => { S.seen.notyet = `${was} ${now().day}`; S.seen.cat = (S.seen.cat ?? 0) + 1; save(); draw() }))]))
    if (what.do === 'review' && was === '0.0' && S.box === 'done' && (S.seen.eight ??= now().day) === now().day) body.push(eight(more.mine ?? [], more.asked ?? []))
    if (more?.back?.length) body.push(p(`${and(more.back)} ${more.back.length > 1 ? 'were' : 'was'} hard before. Now you knew ${more.back.length > 1 ? 'them' : 'it'}.`))
    if (more?.hard?.length) body.push(p(`${and(more.hard)} ${more.hard.length > 1 ? 'come' : 'comes'} back tomorrow.`))
    if (what.do === 'write') body.push(p('It stands on the shelf.'))
    if (what.do === 'practice' && what.id === 'bin-bist') { const b = ref(LIES[((S.seen.other ?? 1) - 1) % 4]).bye; if (b) body.push(p(b)) }
    if (what.do === 'practice') { const m = (S.test[what.unit]?.missed ?? []).find((x) => x !== what.id), a = m && C.units[what.unit].abilities.find((x) => x.id === m); if (a) body.push(p('Also from the test:'), btn(`Practice: ${a.name}, 5 min`, () => begin({ do: 'practice', unit: what.unit, id: m, min: 5 }))) }
    if (what.do === 'test') for (const a of C.units[what.unit].abilities.slice(what.part * 2, what.part * 2 + 2)) body.push((more.missed ?? []).includes(a.id) ? btn(`Practice: ${a.name}, 5 min`, () => begin({ do: 'practice', unit: what.unit, id: a.id, min: 5 })) : p(`You can ${a.can}.`))
    // Something done again: the rest of it, and then back to where you came from
    if (((what.redo && !what.only) || (what.do === 'test' && !what.main)) && what.part < 2) { const q = { ...what, part: what.part + 1, min: what.redo ? X.parts[what.part + 1].min : 3 }; return [top(nameOf(what), ''), mid(body), bar(btn('Stop here', back), btn(`Go on: ${what.redo ? X.parts[q.part].name : 'Test'}, part ${q.part + 1} of 3, ${q.min} min`, () => swap({ s: 'run', what: q }), 'main'))] }
    if (!what.main && what.do !== 'practice') return [top(nameOf(what), ''), mid(body), bar(main(o, ''), btn('Stop here', back, 'main'))]
    const GO = (c) => main(o, c), STOP = (c) => btn('Stop here', () => toStart(true), c)
    const settled = !o.enough && S.today.reviews > 0 && S.today.parts > 0 && o.rest
    if (o.also && !o.enough) { const X = o.also.do === 'lesson' && !o.also.part && C.units[o.also.unit].lessons[o.also.lesson]; body.push(el('div', { className: 'also' }, btn(X ? `Or straight on: ${X.title}` : instead(o.also), () => begin(o.also)), X && o.also.line && p(o.also.line))) }
    return [top(nameOf(what), ''), mid(body), bar(p(`${settled ? 'That\'s enough for today, if you like. ' : ''}${o.line}${left > 2 && !o.enough ? ` ${left} of ${P.min} min left.` : ''}`, 'next'), o.enough ? [GO(''), o.videos && btn('I have … minutes', () => { toStart(); setTimeout(() => show({ s: 'minutes' }), 80) }), STOP('main')] : el('div', { className: 'two' }, STOP('quiet'), GO('main')))]
  },
  run({ what }) { // Only Three sentences comes here: everything else is a task
    const M = S.mid[id(what)] ??= { R: {} }, f = field(M.text ?? '', (v) => { M.text = v; save(); app.querySelector('#check').disabled = !v.trim() }, 'long'), c = btn('Put it on the shelf', () => { S.shelf.push({ text: M.text.trim(), day: now().day }); finish(what, {}) }, 'main')
    c.id = 'check'; c.disabled = !M.text?.trim()
    return [top('Three sentences', ''), mid(p(C.write.q, 'do'), el('div', { className: 'tiles' }, C.write.begin.map((x) => btn(`*${x}…*`, () => { f.value += (f.value && !/\s$/.test(f.value) ? ' ' : '') + x; f.dispatchEvent(new Event('input')); f.focus() }))), f, p('The app can\'t read this. Somebody who speaks German can.', 'soft')), bar(keys(), c)]
  },
  lookup(s) {
    const list = el('div', { className: 'list' }), q = el('input', { type: 'search', value: s.q ?? '', placeholder: 'German, Swedish or English', autocomplete: 'off', ariaLabel: 'Find a word', oninput: () => { history.replaceState({ ...at(), q: q.value }, ''); fill() } }), met = (w) => far() >= w.from
    const fill = () => { const k = plain(q.value), hit = C.words.filter(met).filter((w) => !k || [w.de, w.en, w.sv, w.forms ?? '', ...Object.entries(w.also ?? {}).flat()].some((x) => plain(x).includes(k))); list.replaceChildren(...(hit.length ? hit.map(word) : [p(k ? 'That one isn\'t in the list. It has the words from your lessons.' : 'The words come as you meet them.')])) }
    const word = (w) => { const open = at().word === w.de; return el('div', { className: 'word' }, el('div', { className: 'two2' }, el('button', { type: 'button', className: 'row2', ariaExpanded: String(open), onclick: () => { history.replaceState({ ...at(), word: open ? null : w.de }, ''); fill() } }, el('b', { lang: 'de', textContent: w.de }), el('small', { textContent: w.en })), hasVoice([['you', w.de]]) && el('button', { type: 'button', className: 'ear', ariaLabel: `Hear ${w.de}`, onclick: () => speak([['you', w.de]], { S }) }, paint(SIGNS.ear))), open && el('div', { className: 'inside' }, p(`In Swedish: ${w.sv}`), w.forms && p(`*${w.forms}*`), w.note && p(w.note), p(`${w.line[0]}: *${w.line[1]}*`), S.cards[w.card ?? w.de] && btn(S.often[w.card ?? w.de] ? 'Asked more often' : 'Ask me this more often', () => { const c = w.card ?? w.de; S.often[c] = !S.often[c]; save(); fill() }))) }
    const X = Object.entries(S.lessons).sort((a, b) => b[1] - a[1])[0], T = X && C.units[X[0].split('.')[0]].lessons[X[0].split('.')[1]], rules = s.tab === 'rules'; fill()
    return [head('Words and rules'), mid(!rules && q, T?.tonight && !rules && el('div', { className: 'say two2' }, p(`For tonight: *${T.tonight}*`), hear(T.tonight)), el('div', { className: 'tabs' }, ['Words', 'Rules'].map((t) => el('button', { type: 'button', textContent: t, ariaPressed: String(rules === (t === 'Rules')), onclick: () => { history.replaceState({ ...at(), tab: t.toLowerCase() }, ''); draw() } }))), rules ? (far() >= 104 ? el('button', { type: 'button', className: 'row2', onclick: () => show({ s: 'rule' }) }, el('b', { lang: 'de', textContent: 'Ich bin. Du bist.' }), el('small', { textContent: 'from lesson 1' })) : p('The first rule comes in lesson 1.')) : list)]
  },
  rule() { return [head('Ich bin. Du bist.'), mid(pic('hands', L.pics.hands), p(L.rule.text), p(L.rule.more), p('Mila: *Bist du neu?*'), p('You: *Ja, ich bin neu.*'), p('In a dictionary you find it under *sein*, to be.', 'soft')), bar(btn('Practice: bin and bist, 5 min', () => begin({ do: 'practice', id: 'bin-bist', unit: 0, min: 5 }), 'main'))] },
  shelf() { return [head('The shelf'), mid(p('What you\'ve got and written here, and what you\'ve said out there.', 'soft'), S.shelf.map((x, n) => el('button', { type: 'button', className: 'row2', onclick: () => show({ s: 'thing', n }) }, x.card ? 'Mila\'s card about you' : el('span', { lang: 'de', textContent: x.text.slice(0, 40) }), el('small', { textContent: new Date(x.day * DAY + 432e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) }))), Object.keys(S.said).length > 0 && [el('h2', { textContent: 'Said to somebody' }), Object.keys(S.said).map((k) => p(`✓ *${C.units[k.split('.')[0]].lessons[k.split('.')[1]].tonight}*`))])] },
  thing({ n }) { const x = S.shelf[n]; return [head(x.card ? 'Mila\'s card about you' : 'What you wrote'), mid(x.card ? [p('You can\'t read all of it yet. It stays here.')] : el('p', { className: 'wrote', lang: 'de', textContent: x.text })), S.shelf[n + 1] && bar(btn('The next thing', () => swap({ s: 'thing', n: n + 1 })))] },
  settings() {
    const pick = (label, o, key) => el('div', { className: 'group' }, el('h2', { textContent: label }), el('div', { className: 'tabs' }, Object.entries(o).map(([t, v]) => el('button', { type: 'button', textContent: t, ariaPressed: String(S.opts[key] === v), onclick: () => { S.opts[key] = v; save(); draw() } }))))
    const file = el('input', { type: 'file', accept: '.json', hidden: true, onchange: async () => { try { const x = JSON.parse(await file.files[0].text()); if (!isCopy(x)) throw 0; history.replaceState({ ...at(), copy: x }, '') } catch { history.replaceState({ ...at(), copy: 'no' }, '') } draw() } }), copy = at().copy
    return [head('Settings'), mid(pick('Light or dark', { Light: 'light', Dark: 'dark', 'Like the phone': 'auto' }, 'theme'), pick('How fast they talk', { Slow: true, Normal: false }, 'slow'), 
      el('label', {}, el('b', { textContent: 'Your name on the doorbell' }), el('input', { value: S.name, autocomplete: 'off', onchange: (e) => { S.name = e.target.value.trim(); save() } })),
      el('h2', { textContent: 'What you\'ve done' }), el('div', { className: 'tiles' }, copyOut(), btn('Open a saved copy', () => file.click()), file),
      copy === 'no' ? p('That file isn\'t a copy from this app.') : copy && el('div', { className: 'say' }, p(`The copy has ${Object.keys(copy.lessons).length} ${Object.keys(copy.lessons).length === 1 ? 'lesson' : 'lessons'} in it. This replaces what is on the phone now.`), el('div', { className: 'two' }, btn('Keep what\'s here', () => { history.replaceState({ s: 'settings' }, ''); draw() }), btn('Replace it', () => { const { rev } = S; S = clean(copy, C); S.rev = rev; save(); history.replaceState({ s: 'settings' }, ''); arrive() }, 'main'))),
      S.unsure.length > 0 && el('details', {}, el('summary', { textContent: `Answers the app couldn't judge: ${S.unsure.length}` }), p('Copy them and send them to whoever makes the app.', 'soft'), el('pre', { textContent: S.unsure.join('\n') })),
      btn('For somebody who speaks German', () => show({ s: 'read' })), iphone() ? btn('Put it on your home screen', () => show({ s: 'install' })) : putHome(), p({ yes: 'The app is saved on this phone, and works without network. Videos need it.', no: 'This browser didn\'t save the app, so it needs the network.' }[kept] ?? 'Not saved on this phone yet. Stay on the network a moment.', 'soft'),
      el('div', { className: 'trial' }, el('h2', { textContent: 'Only in this trial' }), p(`It is day ${now().day - (S.first ?? now().day) + 1}. Here you can move the clock, to see what the app says later.`), el('div', { className: 'tiles' }, btn('Play the doorbells', () => begin({ do: 'game', id: '0.game.2', unit: 0, min: 4 })), btn('One day later', () => { S.shift++; drop(); arrive() }), btn('Two weeks later', () => { S.shift += 14; arrive() }), btn('Begin from nothing', () => { const { rev } = S; S = NEW(); S.rev = rev; save(); history.replaceState({ s: 'settings' }, ''); arrive() }))), p(`Trial ${VERSION}. The voice is your phone's own, and will be replaced.`, 'soft'))]
  },
  read() {
    const all = L.parts.map((part, n) => [`Lesson 1, part ${n + 1}`, [...new Set(part.flatMap((s) => [...(s.de ? [s.de] : []), ...(s.again?.de ? [s.again.de] : []), ...(s.ok && s.k !== 'do' && s.k !== 'catch' && s.k !== 'gap' ? [s.ok[0].replaceAll('<name>', S.name || 'Anna')] : [])]))]]), mine = S.shelf.filter((x) => x.text).map((x) => x.text), marked = Object.keys(S.marked).filter((k) => S.marked[k])
    const line = (t) => el('button', { type: 'button', className: 'row2', lang: 'de', textContent: t, ariaPressed: String(!!S.marked[t]), onclick: () => { S.marked[t] = !S.marked[t]; save(); draw() } })
    return [head('For somebody who speaks German'), mid(p('Tap every line that a German wouldn\'t say. Then send them.'), all.map(([t, ls]) => [el('h2', { textContent: t }), ls.map(line)]), mine.length > 0 && [el('h2', { textContent: 'Written by the learner' }), mine.map(line)]), bar(el('button', { type: 'button', className: 'main', disabled: !marked.length, textContent: 'Send the marked lines', onclick: () => { const t = marked.join('\n'); navigator.share ? navigator.share({ text: t }).catch(() => {}) : navigator.clipboard?.writeText(t) } }), marked.length > 0 && p(`${marked.length} marked`, 'soft'))]
  },
}
const copyOut = () => btn('Save a copy of what I\'ve done', () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })), download: 'german.json' }); a.click() })
/** What you have just listened to or read ends with its own last picture */
const own1 = (w) => { const k = w.do === 'listen' ? C.listen[item(w)?.made]?.after : w.do === 'koeln' && item(w)?.made ? C.koeln.pieces.at(-1).at : null; return k ? pic(k, '') : null }
/** A lesson once more. Left in the middle, it goes on from there */
function redo(u, l, X) {
  const what = (part) => ({ do: 'lesson', redo: true, unit: u, lesson: l, part, min: X.parts[part].min }), half = [0, 1, 2].find((n) => S.mid[id(what(n))])
  if (half === undefined) return btn('Do it again', () => begin(what(0)))
  return [btn(`Go on: ${X.parts[half].name}, part ${half + 1} of 3`, () => begin(what(half))), btn('From the start', () => { delete S.mid[id(what(half))]; save(); begin(what(0)) })]
}
/** What the plan has in it: the button, pressed until the time is used */
function ahead() { let T = structuredClone(S), t = now(), out = []; for (let n = 0; n < 15; n++) { const o = offer(T, C, t); if (o.enough) break; const x = out.at(-1), nm = o.name.replace(/, part \d of 3$/, ''); if (x && o.do === 'lesson' && x.key === `${o.unit}.${o.lesson}` ) { x.min += o.min; x.name = C.units[o.unit].lessons[o.lesson].title } else out.push({ name: o.do === 'lesson' && o.part ? `The rest of ${C.units[o.unit].lessons[o.lesson].title}` : nm, min: o.min, key: o.do === 'lesson' ? `${o.unit}.${o.lesson}` : '' }); T = done(T, C, t, o, {}); if (o.do === 'review') t = { ...t, due: 0 } } return out }
const spare = (left) => Math.max(0, left - ahead().reduce((a, x) => a + x.min, 0))
const fitting = (left) => (now().offline ? [] : C.videos).filter((v) => v.after <= Object.keys(S.lessons).length && v.min <= left + 1 && !S.seen[v.url])
function videos(left) {
  const n = Object.keys(S.lessons).length, all = at().all, only = at().only, pod = (v) => /podcast/.test(v.by), can = C.videos.filter((v) => (v.after <= n || all) && !(only && pod(v))), list = all ? [...can].sort((a, b) => (a.after > n) - (b.after > n) || pod(a) - pod(b) || a.min - b.min) : can.filter((v) => at().marked?.includes(v.url) || (v.min <= left + 1 && !S.seen[v.url])).sort((a, b) => (at().marked?.includes(b.url) ?? 0) - (at().marked?.includes(a.url) ?? 0) || pod(a) - pod(b) || b.min - a.min).slice(0, 3)
  return [(only || list.some(pod)) && el('div', { className: 'tabs' }, [['Videos and podcasts', false], ['Only videos', true]].map(([t, x]) => el('button', { type: 'button', textContent: t, ariaPressed: String(!!only === x), onclick: () => { history.replaceState({ ...at(), only: x }, ''); draw() } }))), list.length ? list.map((v) => el('div', { className: 'video' }, el('a', { href: v.url, target: '_blank', rel: 'noopener noreferrer', onclick: () => { S.told = true; save() } }, v.title), p(`${v.min} min, ${v.in}, ${v.by}`, 'soft'), p(v.after > n ? `After ${v.after} ${v.after === 1 ? 'lesson' : 'lessons'}. ${v.why}` : v.why), btn(S.seen[v.url] ? 'Done' : 'Mark as done', () => { history.replaceState({ ...at(), marked: [...(at().marked ?? []), v.url] }, ''); if (S.seen[v.url]) { delete S.seen[v.url]; if (S.today?.day === now().day) S.today.min = Math.max(0, S.today.min - v.min) } else { S.seen[v.url] = now().day; S = done(S, C, now(), { do: 'video', id: v.url, min: v.min }) } save(); draw() }))) : p('Nothing that short yet.'), !S.told && p('They open on YouTube or the podcast\'s own page. Those pages can see that you visit.', 'soft'), !all && btn('Show all', () => { history.replaceState({ ...at(), all: true }, ''); draw() })]
}
// The day after lesson 1: what is still there, before anything is shown. Only in the trial
const memory = () => [mid(el('h1', { textContent: 'What do you remember?' }), p('Write all the German you remember from lesson 1. Spelling doesn\'t count. This page is only in the trial.'), el('textarea', { className: 'long', rows: 6, value: S.memory ?? '', lang: 'de', autocomplete: 'off', spellcheck: false, ariaLabel: 'The German you remember', oninput: (e) => { S.memory = e.target.value; save() } }),
  p('You see it again after the review, beside what was new.', 'soft')), bar(btn('Keep it, and go on', () => { S.box = 'done'; save(); draw() }, 'main'))]
const and = (ws) => ws.map((w) => `*${w}*`).join(', ').replace(/, ([^,]*)$/, ' and $1')
const eight = (mine, asked) => { const say = (l) => el('div', { className: 'tiles' }, l.map((x) => btn(`*${x}*`, () => speak([['you', x]], { S })))), [a, b, c] = [L.new.filter((x) => mine.includes(x)), L.new.filter((x) => asked.includes(x) && !mine.includes(x)), L.new.filter((x) => !asked.includes(x))]
  return [el('h2', { textContent: 'What you remembered' }), S.memory ? p(`Before the review you wrote: *${S.memory.trim()}*`) : p('Before the review you wrote nothing.'), a.length > 0 && [p(`Today you wrote ${a.length} of the ${L.new.length} new words and phrases without help:`), say(a)], b.length > 0 && [p('Not yet without help:'), say(b)], c.length > 0 && [p('Not asked today:'), say(c)], p('Only in this trial: leave out what you knew before the lesson. If you wrote more than half of the rest, the lesson works.')] }

// As high as what is left above the keyboard, also on an iPhone, where the page itself doesn't get lower
const fit = () => { const v = window.visualViewport; if (!v) return; app.style.height = `${Math.round(v.height)}px`; app.classList.toggle('app-low', v.height < 480); if (v.offsetTop) scrollTo(0, 0); see() }
/** The field you write in, and the line over it */
const see = () => { const f = document.activeElement; if (f?.matches('.mid textarea, .mid input')) { let w = f.closest('.gaps, textarea, input')?.previousElementSibling; while (w && !w.getClientRects().length) w = w.previousElementSibling; w?.scrollIntoView({ block: 'nearest' }); f.scrollIntoView({ block: 'nearest' }) } }
window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit); fit()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw)
// What was measured before the letters were there is measured again
document.fonts?.ready.then(() => { if (run) draw() })
// Left open over night, it starts anew like any other morning, with the newest version if there is one. Except when nothing could be saved
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (S.today && S.today.day !== now().day && !unsaved) return location.reload(); if (!run) arrive() })
if (!history.state) history.replaceState({ s: 'start' }, '')
if (stale()) history.replaceState({ s: 'start' }, '')
if (at().s === 'run') { S.running = null; S = wake(S, now()); open(at().what) } else { arrive(); if (!hasVoice()) voicesCome().then(() => { if (hasVoice() && !run && at().s === 'start') arrive() }) }
