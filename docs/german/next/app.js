// The trial of the redone course: lesson 1, in grey. Steps 1.9 and 2.2 in german/PHASES.md. Keeps its own place, and never touches the app.
import L from './lesson1.js'
import { judge, order, plain, second } from './judge.js'

const KEY = 'german.next.v1', app = document.getElementById('app')
const S = Object.assign({ at: 'start', part: 0, i: 0, miss: [], turn: 0, name: '', quiet: false, mute: false, done: [], unsure: [] }, read())
function read() { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* A trial: without storage it starts over */ } }

// Small helpers. *stars* mean German
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids.flat()) if (k || k === 0) e.append(k); return e }
const text = (t) => String(t).split('*').map((x, n) => (n % 2 ? el('i', { lang: 'de', textContent: x }) : x))
const p = (t, c = '') => el('p', { className: c }, text(t))
const btn = (label, go, c = '') => el('button', { type: 'button', className: c, onclick: go }, text(label))
const named = (t) => t.replaceAll('<name>', S.name || '…')
const WRITE = ['reply', 'turn', 'write', 'gap']

// The phone's own voice, until the real ones are chosen in 2.5
let voices = []
const find = () => { voices = (window.speechSynthesis?.getVoices() ?? []).filter((v) => /^de/i.test(v.lang)) }
find(); window.speechSynthesis?.addEventListener?.('voiceschanged', find)
const PITCH = { Renate: .8, Mila: 1.7, 'The table': 1.7, Kemal: .7, Paul: 1.1 }
function speak(lines, slow) {
  if (!voices.length) return
  speechSynthesis.cancel()
  for (const [who, de] of lines) { const u = new SpeechSynthesisUtterance(de.replaceAll('…', ',')); u.lang = 'de-DE'; u.voice = voices.find((v) => v.localService) ?? voices[0]; u.pitch = PITCH[who] ?? 1; u.rate = slow ? .6 : .9; speechSynthesis.speak(u) }
}
const hush = () => window.speechSynthesis?.cancel()
// 'Paul: Guten Tag. – Renate: Wie bitte?' as [who, what]
function lines(s) {
  if (!s.de) return []
  const who = (s.who ?? '').split(' > ')[0]
  if (!/(^|– )\p{L}+: /u.test(s.de)) return s.de.split(' · ').map((x) => [who, x])
  return s.de.split(' – ').map((x) => { const m = /^(\p{L}+): (.*)$/u.exec(x); return m ? [m[1], m[2]] : [who, x] })
}

// One step and where it has got to
let now = null
const steps = () => L.parts[S.part]
const silent = () => S.mute || !voices.length
// Without sound, a line that only the ear could solve is another one to read
const quiet = (s) => (s?.deaf && silent() ? { ...s, de: s.deaf.said ?? s.de, ok: s.deaf.ok ? [s.deaf.ok] : s.ok, too: [], slips: [] } : s)
const step = () => quiet(S.miss2 ? second(steps()[S.miss2[S.turn]]) : steps()[S.i])
function begin() { now = { tries: 0, others: 0, text: '', parts: ['', ''], built: [], pick: null, state: 'ask', res: null, heard: false }; keep(); draw(); const s = step(); if (s?.de && !S.mute) speak(lines(s)) }
function next() {
  hush()
  if (S.miss2) { S.turn++; if (S.turn >= S.miss2.length) { S.miss2 = null; return end() } return begin() }
  S.i++
  if (S.i < steps().length) return begin()
  if (S.miss.length) { S.miss2 = S.miss; S.miss = []; S.turn = 0; return begin() }
  end()
}
function end() { S.done = [...new Set([...S.done, S.part])]; if (S.done.length >= L.parts.length) S.day = today(); S.at = 'pause'; keep(); draw() }
const missed = () => { if (!S.miss2 && !S.miss.includes(S.i)) S.miss.push(S.i) }

function check(showMe) {
  const s = step(), give = (r) => { now.res = r; draw() }
  if (s.k === 'do' || s.k === 'catch' || s.k === 'order') {
    if (showMe) { missed(); now.state = 'done'; now.pick = s.ok[0]; now.built = s.ok[0].split(' · '); now.open = true; if (s.de) speak(lines(s)); return give({ as: 'wrong', say: s.k === 'order' ? 'It went like this.' : `It was: ${s.ok[0]}.` }) }
    const g = s.k === 'order' ? order(s, now.built, now.tries) : s.ok.includes(now.pick) ? { as: 'right', say: 'Right.' } : { as: now.tries && !s.free ? 'wrong' : 'slip', say: now.tries && !s.free ? `It was: ${s.ok[0]}.` : s.wrong?.[now.pick] ? `${s.wrong[now.pick]} ${s.hint}` : s.hint }
    if (g.as === 'right') { now.state = 'done'; return give(g) }
    if (g.as === 'but') { if (now.others++) { now.state = 'done'; return give({ as: 'right', say: 'Right too.' }) } now.state = 'told'; return give(g) }
    if (!s.free) missed()
    if (g.as === 'wrong') { now.pick = s.ok[0]; now.built = s.ok[0].split(' · '); now.open = true; if (s.de) speak(lines(s)); now.state = 'done'; return give(g) }
    now.tries++; now.state = 'told'; return give(g)
  }
  if (s.k === 'say') { now.state = 'self'; now.said = true; speak([['you', named(s.ok[0])]]); return give({ as: 'self', say: 'Was yours the same?', was: named(s.ok[0]) }) }
  const t = s.k === 'gap' ? now.parts.join(', ') : s.k === 'build' ? now.built.map((n) => s.tiles[n]).join(' ') : now.text
  if (!showMe && !plain(t)) return
  const known = S.name || undefined, r = showMe ? { as: 'wrong', was: named(s.ok[0]) } : judge(s, t, { lesson: L, name: known, tries: now.tries })
  now.was = t
  if (['right', 'near'].includes(r.as) && s.me && !S.name) { const m = /(?:bin|heiße) ([^.!,?]+)/i.exec(t); if (m) S.name = m[1].trim() }
  if (r.as === 'but' && ++now.others > 2) { now.state = 'done'; return give({ as: 'right', say: `${/^Right\. This time/.test(r.say) ? 'Right too. ' : ''}This is the one that was meant:`, was: named(s.ok[0]) }) }
  if (r.as === 'right' || r.as === 'near') { now.state = 'done'; if (r.as !== 'near') r.was = t; speak([['you', r.was]]) }
  else if (r.as === 'but' || r.as === 'slip' || r.as === 'mark') { now.state = 'told'; if (r.as !== 'but') now.tries++ }
  else if (r.as === 'unknown') { S.unsure.push(`${S.part + 1}.${(S.miss2 ? S.miss2[S.turn] : S.i) + 1} ${s.do} ${t}`); keep(); now.state = 'self' }
  else { missed(); now.state = 'copy'; now.text = ''; if (showMe) r.say = 'It goes like this:'; speak([['you', r.was]]) }
  give(r)
}
const react = (s) => { if (!s.react) return ''; if (!Array.isArray(s.react)) return s.react; const t = plain(now.was ?? now.pick ?? ''); return (s.react.find((r) => t.includes(plain(r.if))) ?? s.react.at(-1)).then }

// What is on the screen
function picture(s) { const d = L.pics[now?.state === 'done' && s.after ? s.after : s.at]; return d ? el('div', { className: 'pic' }, el('span', {}, text(`Picture: ${d}`))) : '' }
function talk(s) {
  const hidden = (s.ear || s.heardFirst || s.fast || s.hide || s.k === 'write') && !S.mute && voices.length && !now.open && now.state !== 'done' && now.state !== 'copy', ls = lines(s), out = []
  if (!ls.length || (s.k === 'order' && !hidden && now.state !== 'done' && !S.mute)) return out
  if (!hidden && !(s.k === 'gap' && now.state !== 'done') && !(s.k === 'order' && S.mute && now.state !== 'done')) for (const [who, de] of ls) out.push(el('div', { className: 'line' }, el('small', { textContent: who }), el('span', { lang: 'de', textContent: de })))
  if (s.sound && !S.mute) out.push(p(`You also hear ${s.sound}.`, 'soft'))
  if (voices.length) out.push(el('div', { className: 'tiles' }, btn('Again', () => speak(ls)), btn('Again, slower', () => speak(ls, true)), hidden && btn("Can't listen now", () => { S.mute = true; hush(); keep(); draw() }, 'quiet'), S.mute && btn('Sound on again', () => { S.mute = false; keep(); draw(); speak(ls) }, 'quiet')))
  else out.push(p('This phone has no German voice, so you read it.', 'soft'))
  return out
}
function draw() {
  const typing = document.activeElement?.matches?.('textarea, input')
  app.replaceChildren(...(S.at === 'start' ? start() : S.at === 'pause' ? pause() : lesson()).flat().filter(Boolean))
  app.classList.toggle('typing', !!typing && S.at === 'lesson')
  const f = app.querySelector('textarea, input')
  if (typing && f && now.state !== 'told') f.focus()
  if (!typing) app.querySelector('.mid')?.scrollTo(0, 0)
  if (now?.res) app.querySelector('.say')?.scrollIntoView({ block: 'nearest' })
}
const top = (name, count) => el('header', {}, el('button', { type: 'button', className: 'cross', ariaLabel: 'Stop here', textContent: '×', onclick: () => { hush(); S.at = 'start'; keep(); draw() } }), el('b', { textContent: name }), el('span', { textContent: count }))
const go = (part) => () => { S.part = part; S.i = 0; S.miss = []; S.miss2 = null; S.at = 'lesson'; begin() }

const fresh = () => { S.done = []; S.name = ''; S.mute = false; S.memory = ''; S.shown = false; go(0)() }
const today = () => new Date().toDateString()
// The day after: what is still there, before anything is shown
const memory = () => [el('h2', { textContent: 'What do you remember?' }), p('Write all the German you remember. Spelling doesn\'t count.'), el('textarea', { className: 'long', rows: 6, value: S.memory ?? '', lang: 'de', autocomplete: 'off', spellcheck: false, ariaLabel: 'The German you remember', oninput: (e) => { S.memory = e.target.value; keep() } }),
  S.shown ? [p('These eight were new:'), el('div', { className: 'tiles' }, L.new.map((x) => btn(`*${x}*`, () => speak([['you', x]])))), p('Count the ones you wrote. Leave out those you knew before the lesson. If you have more than half of the rest, the lesson works.')] : btn('Show the eight things', () => { S.shown = true; keep(); draw() })]
function start() {
  const mid = S.done.length < L.parts.length && (S.i > 0 || S.miss2 || S.done.length), n = S.done.includes(S.part) ? S.part + 1 : S.part
  return [el('div', { className: 'mid' }, el('h1', { textContent: 'Lesson 1, The third floor' }), p('A trial, without drawings. The grey boxes say what the picture will show. The voice is your phone\'s own, and will be replaced.'), p('You need about 13 minutes, in three parts. You can stop anywhere.'),
    S.unsure.length > 0 && el('details', {}, el('summary', { textContent: `Answers the app couldn't judge: ${S.unsure.length}` }), p('Copy them and send them to whoever makes the app.', 'soft'), el('pre', { textContent: S.unsure.join('\n') })),
    S.done.length >= L.parts.length && (S.day === today() ? p('You\'ve done all of it. Come back tomorrow: then there is an empty box here, for the German you remember.') : memory())),
  mid && S.mute && voices.length && btn('Sound on again', () => { S.mute = false; keep(); draw() }, 'quiet'),
  el('div', { className: 'bar' }, mid && n < L.parts.length ? btn(`Go on: ${PART[n]}, 5 min`, () => { if (S.done.includes(S.part)) return go(n)(); S.at = 'lesson'; begin() }, 'main') : btn(S.done.length ? 'Do it again, 13 min' : 'Begin: The third floor, 13 min', fresh, 'main'), mid && btn('From the start', fresh, 'quiet'))]
}
// The parts are called what happens in them
const PART = ['at the door', 'in the kitchen', 'a man with your suitcase']
const CAN = () => ['Guten Tag.', `Ich bin ${S.name || '…'}. Und du?`, 'Wie bitte?', 'Komm rein!', 'Danke.', 'Bist du neu?', 'Ja, ich bin neu.', 'Ich bin ein Hund.']
function pause() {
  const last = S.part === L.parts.length - 1
  return [top(L.title, ''), el('div', { className: 'mid' }, last && el('button', { type: 'button', className: 'pic', onclick: (e) => { e.currentTarget.firstChild.textContent = 'Clonk, says the box. Mila looks at you.' } }, el('span', { textContent: `Picture: ${L.pics.bells}` })), el('h1', { textContent: last ? 'The lesson is done' : `Part ${S.part + 1} of ${L.parts.length} done` }),
    last && [p(`Now: ${L.now}`), el('h2', { textContent: 'For tonight' }), p(`*${L.tonight}* ${L.when}`), voices.length && p(L.open), el('h2', { textContent: 'You can say' }), el('div', { className: 'tiles' }, CAN().map((x) => btn(`*${x}*`, () => speak([['you', x]])))), S.name && el('label', {}, 'On the doorbell ', el('input', { value: S.name, autocomplete: 'off', onchange: (e) => { S.name = e.target.value.trim() || S.name; keep(); draw() } }))]),
  el('div', { className: 'bar' }, !last && btn(`Go on: ${PART[S.part + 1]}, 5 min`, go(S.part + 1), 'main'), btn('Stop here', () => { S.at = 'start'; keep(); draw() }, last ? 'main' : ''))]
}
function lesson() {
  const s = step(), list = steps(), mid = [], bar = [], st = now.state, r = now.res
  const count = S.miss2 ? `${S.turn + 1} of ${S.miss2.length} to try again` : `${S.i + 1} of ${list.length}`
  mid.push(picture(s))
  const NEXT = () => btn('Next', next, 'main')
  if (['scene', 'words', 'rule', 'end'].includes(s.k)) {
    if (s.k === 'rule') mid.push(el('h1', { textContent: 'Bin, bist' }), p(L.rule.text), p(L.rule.more, 'soft'))
    if (s.en) mid.push(p(s.en)); if (s.how) mid.push(p(s.how))
    if (s.fast && voices.length && !S.mute) mid.push(btn('Again', () => speak(lines(s)))); else mid.push(...talk(s))
    for (const [de, en] of Object.entries(s.means ?? {})) mid.push(p(`*${de}* ${en}${L.drawn?.[de] ? ` (small picture: ${L.drawn[de]})` : ''}`))
    return [top(L.title, count), el('div', { className: 'mid' }, mid), el('div', { className: 'bar' }, NEXT())]
  }
  const gloss = Object.entries(s.tr ?? {}).filter(([, v]) => v).map(([k, v]) => `*${k.replace(/^[\d ]+/, '')}* ${v}`).join(' · ')
  if (s.sit) mid.push(p(s.sit)); mid.push(...talk(s))
  if (st !== 'told' && st !== 'copy') mid.push(p(s.do, 'do'))
  if (gloss) mid.push(p(gloss, 'soft'))
  const say = r && el('div', { className: 'say', role: 'status' }, p(r.say ?? ''), r.was && st !== 'told' && p(`*${r.was}*`), r.why && p(r.why), st === 'done' && r.as !== 'wrong' && react(s) && p(react(s)))
  if (st === 'told' || st === 'copy') mid.push(say)
  const live = st === 'ask'
  if (s.k === 'do' || s.k === 'catch') mid.push(el('div', { className: 'choices' }, (s.pick ?? s.show.split(' · ')).map((x) => el('button', { type: 'button', textContent: x, disabled: !live, ariaPressed: String(now.pick === x), onclick: () => { now.pick = x; draw() } }))))
  if (s.k === 'order') { const all = s.ok[0].split(' · '), mixed = [...all].sort(); mid.push(el('div', { className: 'choices built' }, now.built.map((x, n) => el('button', { type: 'button', lang: 'de', textContent: `${n + 1}. ${x}`, disabled: !live, onclick: () => { now.built.splice(n, 1); draw() } }))), el('div', { className: 'choices' }, mixed.filter((x) => !now.built.includes(x)).map((x) => el('button', { type: 'button', lang: 'de', textContent: x, disabled: !live, onclick: () => { now.built.push(x); draw() } })))) }
  if (s.k === 'build') mid.push(el('div', { className: 'tiles built' }, now.built.map((n, at) => el('button', { type: 'button', lang: 'de', textContent: s.tiles[n], disabled: !live, onclick: () => { now.built.splice(at, 1); draw() } }))), el('div', { className: 'tiles' }, s.tiles.map((x, n) => !now.built.includes(n) && el('button', { type: 'button', lang: 'de', textContent: x, disabled: !live, onclick: () => { now.built.push(n); draw() } }))))
  const field = (v, set, c) => { const f = el(c === 'gap' ? 'input' : 'textarea', { className: c ?? '', value: v, lang: 'de', autocapitalize: 'sentences', autocomplete: 'off', spellcheck: false, ariaLabel: 'Your answer', oninput: () => { set(f.value); keys() }, onfocus: () => app.classList.add('typing'), onblur: () => setTimeout(() => { if (!document.activeElement?.matches('textarea, input, .keys button')) app.classList.remove('typing') }, 150), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); app.querySelector('.bar .main:not(:disabled)')?.click() } } }); if (c !== 'gap') f.rows = 2; f.setAttribute('autocorrect', 'off'); return f }
  const keys = () => { const c = app.querySelector('#check'); if (c) c.disabled = !filled() }
  const filled = () => (s.k === 'gap' ? now.parts.every((x) => x.trim()) : s.k === 'build' ? now.built.length : s.k === 'order' ? now.built.length === s.ok[0].split(' · ').length : s.k === 'do' || s.k === 'catch' ? now.pick : s.k === 'say' ? true : now.text.trim())
  if (s.k === 'gap' && st !== 'copy') { let n = 0; mid.push(el('p', { lang: 'de' }, s.show.split('___').flatMap((x, a, all) => { if (a === all.length - 1) return [x]; const k = n++; return [x, live ? field(now.parts[k], (v) => { now.parts[k] = v }, 'gap') : el('b', { textContent: now.parts[k] || '…' })] }))) }
  if ((['reply', 'turn', 'write'].includes(s.k) && live) || st === 'copy') mid.push(field(now.text, (v) => { now.text = v }))
  else if (['reply', 'turn', 'write'].includes(s.k) && now.was && st === 'told') mid.push(el('p', { className: 'soft', lang: 'de', textContent: now.was }))
  if (st === 'copy') mid.splice(mid.length - 1, 0, p('Write it once.', 'do'), now.copied && p(`You wrote: *${now.copied}*`, 'soft'))
  if (st === 'done' || st === 'self') mid.push(say)
  if ((WRITE.includes(s.k) && live) || st === 'copy') bar.push(el('div', { className: 'keys' }, ['ä', 'ö', 'ü', 'ß'].map((c) => el('button', { type: 'button', textContent: c, onpointerdown: (e) => e.preventDefault(), onclick: () => { const f = document.activeElement?.matches('textarea, input') ? document.activeElement : app.querySelector('textarea, input'); f.setRangeText(c, f.selectionStart, f.selectionEnd, 'end'); f.dispatchEvent(new Event('input')); f.focus() } }))))
  if (live) { const c = btn(s.k === 'say' ? 'Hear it' : 'Check', () => check(), 'main'); c.id = 'check'; c.disabled = !filled(); bar.push(el('div', { className: 'two' }, btn('Show me', () => check(true)), c)) }
  if (st === 'told') bar.push(el('div', { className: 'two' }, btn('Show me', () => check(true)), btn('Try again', () => { now.state = 'ask'; if (s.k === 'do' || s.k === 'catch') now.pick = null; if (s.k === 'order') { const w = s.ok[0].split(' · '), i = w.findIndex((x, n) => x !== now.built[n]); now.built = now.built.slice(0, i) } draw(); app.querySelector('textarea, input')?.focus() }, 'main')))
  if (st === 'self') bar.push(el('div', { className: 'two' }, btn('Not quite', () => { missed(); next() }), btn('I had it', () => { now.state = 'done'; now.res = { as: 'right', say: 'Right.' }; draw() }, 'main')))
  if (st === 'done') bar.push(NEXT())
  if (st === 'copy') bar.push(btn('Next', () => { if (now.text.trim() && plain(now.text) !== plain(r.was) && !now.copied) { now.copied = now.text; return draw() } next() }, 'main'))
  return [top(L.title, count), el('div', { className: 'mid' }, mid.filter(Boolean)), el('div', { className: 'bar' }, bar)]
}
// Another day: the box for what you remember comes before anything that shows the German
const newDay = () => { if (S.at === 'lesson' || S.done.length < L.parts.length || S.day === today()) return false; S.at = 'start'; keep(); return true }
document.addEventListener('visibilitychange', () => { if (!document.hidden && !S.shown && newDay()) draw() })
newDay()
if (S.at === 'lesson') begin(); else draw()
