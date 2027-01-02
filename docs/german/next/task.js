// One task at a time: everything you work through has this screen. Kinds and answers: german/phases/1.4
// play(R, A): R is what is saved while you're in the middle: { at, miss, again, turn }. A: { steps, L, name, S, keep, top, draw, done, answered }
import { judge, holes, order, plain } from './judge.js'
import { meaning } from './meaning.js'
import { el, text, p, btn, speak, hush, lines, hasVoice, draw, sound, pic, tape } from './ui.js'
import { SIGNS } from './pictures.js'

const WRITE = ['reply', 'turn', 'write', 'gap'], READ = ['scene', 'words', 'rule', 'end', 'piece', 'later']
/** How it sounds, roughly, to somebody who spells in Swedish */
export const like = (t) => plain(t).replace(/ß/g, 's').replace(/sch|sj/g, 'x').replace(/ck/g, 'k').replace(/eu|äu|oi|oy|oj|öj/g, '0').replace(/ei|ai|ej|aj|ey|ay/g, '1').replace(/ie|ih|y/g, 'i').replace(/w/g, 'v').replace(/c/g, 'k').replace(/ä/g, 'e').replace(/å/g, 'o').replace(/d\b/g, 't').replace(/h\b/g, '').replace(/(.)\1+/g, '$1')
const dot = (t) => (/[.?!…]$/.test(t) ? t : `${t}.`), gaps = (s, parts) => { let n = 0; return s.show.replace(/___/g, () => parts[n++] ?? '…') }
/** The same order each time for the same number, so that nothing jumps when the screen is drawn again */
function mixed(list, seed, not = () => false) { let a = seed >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; let out = list; for (let k = 0; k < 20; k++) { out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] } if (!not(out)) break } return out }
const app = (q) => document.querySelector(q)
export function play(R, A) {
  const { S, L } = A, named = (t) => t.replaceAll('<name>', S.name || '…')
  let now = null, over = false
  // Looking back: which earlier screen is shown, and the one you were on. Only to read and listen, so nothing of it is saved
  // In the review not while a question is open: the screens before have the words in them
  let behind = null, held = null, depth = 0
  const spot = () => (behind === null ? { at: R.at, n: R.again ? R.again[R.turn] : null, turn: R.turn } : R.past[behind])
  const look = (k) => { hush(); held ??= now; behind = k; const m = app('.mid'); if (now === held && m) depth = m.scrollTop; now = k === null ? held : R.past[k]; if (k === null) held = null; A.draw(); if (k === null) app('.mid')?.scrollTo(0, depth) }
  const silent = () => S.mute || !hasVoice(), auto = (ls) => { if (!S.mute) speak(ls, { S }) }
  // Without sound you read the same line that the others hear. quiet: what has to be told another way then. Without your voice, you write what you'd have said
  const fit = (s) => {
    let x = s; if (!x) return x
    if (silent()) { const Q = x.quiet; if (Q) x = { ...x, ...Q, de: Q.line === false ? undefined : x.de, slips: [...(Q.slips ?? []), ...(x.slips ?? [])] }; if (x.do) x = { ...x, do: x.do.replace(/^Listen, and (.)/, (_, c) => c.toUpperCase()).replace(/^Listen\b/, 'Read') } }
    if (x.k === 'write' && silent()) x = { ...x, do: 'Read it, then write it from memory.' }
    if (x.k === 'say' && S.dumb) x = { ...x, k: 'reply', do: x.do.replace(/^Say it aloud: (.)/, (_, c) => c.toUpperCase()).replace(/, aloud( and slowly)?/, '') }
    return x.says ? { ...x, says: x.says.map(named) } : x
  }
  // Without sound there is nothing to write down, and nothing that says which line came first
  const calm = (t) => (t && silent() ? t.replace(/Listen again from/g, 'Look again from').replace(/Listen again/g, 'Read it again').replace(/Listen once more/g, 'Read it once more').replace(/Listen (to|for|from)/g, (_, w) => `Look ${w === 'to' ? 'at' : w}`).replace(/Listen/g, 'Look') : t)
  const skip = (s) => s?.k === 'order' && (R.calm || silent()), raw = () => { const x = spot(); return x.n !== null ? A.second(x.n) : A.steps[x.at] }, mix = (list, not) => { const x = spot(); return mixed(list, R.seed + (x.n !== null ? 1000 + x.turn : x.at) * 97, not) }
  // How many there are stays the same, also for somebody who turns the sound off halfway
  R.calm ??= silent()
  R.seed ??= Math.floor(Math.random() * 1e9)
  const step = () => fit(raw())
  const keep = () => A.keep(R)
  // Everything on the screen is saved, so that the same screen is there when the app is opened again. After an answer too: what happens then is part of the story
  const place = () => `${R.again ? `again${R.turn}` : R.at}`, save = () => { if (now && !over && behind === null) { R.now = { ...now, place: place() }; A.keep(R) } }
  const begin = () => {
    if (R.now?.place === place() && !now) { now = R.now; A.draw(); const s = step(); if (now.state === 'ask' && !now.found) { if (s?.de) auto(lines(s)); if (s?.k === 'lie') auto(told3(s)) } return }
    if (R.done || skip(raw())) return next(); now = { tries: R.tries ?? 0, others: 0, text: '', parts: ['', ''], built: [], pick: null, state: 'ask', res: null, wrong: [] }; keep(); A.draw(); const s = step(); if (s?.de) auto(lines(s)); if (s?.k === 'lie') auto(told3(s))
  }
  // The three lines of a lie, in the order you see them
  const told3 = (s) => mix(s.says).map((x) => [s.who, x])
  const next = () => {
    hush(); tape.drop(); if (now && (now.res || READ.includes(raw()?.k)) && raw()?.k !== 'later') (R.past ??= []).push({ ...now, state: 'done', hid: false, ...(now.told && now.res?.as === 'story' && { res: { ...now.res, say: 'It goes like this:', was: now.told } }), ...spot() })
    R.done = false; R.tries = 0; R.now = null
    if (R.again) { R.turn++; if (R.turn >= R.again.length) { R.again = null; return end() } return begin() }
    R.at++
    // What went wrong comes back before the ending, which stands on the screen that says the lesson is done
    if (R.at < A.steps.length && A.steps[R.at].k !== 'end') return begin()
    if (R.miss.length && !A.once) { R.again = R.miss; R.wrong = R.miss.length; R.miss = []; R.turn = 0; return begin() }
    end()
  }
  const end = () => { over = true; A.done(R) }
  const missed = () => { if (R.again) R.worse = R.turn; if (!R.again && !R.miss.includes(R.at)) R.miss.push(R.at) }
  /** It's answered, and counts once, also for somebody who closes the app before Next */
  const settle = () => { if (R.done) return; R.done = true; A.answered?.(R.again ? R.again[R.turn] : R.at, R.again ? R.worse === R.turn : R.miss.includes(R.at), !!R.again, (R.again ? R.worse === R.turn : R.miss.includes(R.at)) ? now?.mine ?? '' : now?.was ?? '', { slipped: R.tries > 0 || now?.slips > 0, first: now?.first }); keep() }

  function check(showMe) {
    if (tape.on) return tape.stop().then(() => check(showMe))
    const s = step(), give = (r) => { if (r.was) r.was = dot(r.was); r.say = calm(r.say && named(r.say)); r.why = calm(r.why); now.res = r; R.tries = now.found ? 0 : now.tries; keep(); if (now.state === 'done' || now.state === 'copy') settle(); A.draw() }
    if (s.k === 'lie' && !now.found) {
      if (!showMe && now.pick !== s.says[s.lie]) { missed(); now.wrong.push(now.pick); if (!now.tries++) { now.state = 'told'; return give({ as: 'slip', say: `${s.nods?.[s.says.indexOf(now.pick)] ?? ''} ${s.hint}`.trim() }) } }
      if (showMe) missed()
      const right = !showMe && now.pick === s.says[s.lie]; now.found = true; now.pick = s.says[s.lie]; now.state = 'ask'; now.tries = 0; now.res = { as: 'right', say: right ? s.caught : `It was this one. ${s.truth ?? ''}`.trim() }; return A.draw()
    }
    if (['do', 'catch', 'order', 'listen'].includes(s.k)) {
      const ok = [].concat(s.ok)
      if (showMe) { missed(); now.shown = true; now.state = 'done'; now.pick = ok[0]; now.built = ok[0].split(' · '); now.open = true; if (s.de) auto(lines(s)); return give({ as: 'wrong', say: s.k === 'order' ? 'It went like this.' : `It was: ${ok[0]}.` }) }
      const g = s.k === 'order' ? order(s, now.built, now.tries) : ok.includes(now.pick) ? { as: 'right', say: 'Right.' } : { as: now.tries && !s.free ? 'wrong' : 'slip', say: now.tries && !s.free ? `It was: ${ok[0]}.` : s.wrong?.[now.pick] ? `${s.wrong[now.pick]} ${s.hint}` : s.hint ?? 'Listen once more.' }
      if (g.as === 'right') { now.state = 'done'; return give(g) }
      if (g.as === 'but') { if (now.others++) { now.state = 'done'; return give({ as: 'right', say: 'Right too.' }) } now.state = 'told'; return give(g) }
      if (!s.free) missed()
      if (s.k !== 'order') now.wrong.push(now.pick)
      if (g.as === 'wrong') { now.pick = ok[0]; now.built = ok[0].split(' · '); now.open = true; if (s.de) auto(lines(s)); now.state = 'done'; return give(g) }
      now.tries++; now.state = 'told'; return give(g)
    }
    if (s.k === 'say') { now.state = showMe ? 'done' : 'self'; auto([['you', named(s.ok[0])]]); if (showMe) missed(); return give(showMe ? { as: 'wrong', say: silent() ? 'It goes like this. Now you say it:' : 'It goes like this. Say it after:', was: named(s.ok[0]) } : { as: 'self', say: 'Was yours the same?', was: named(s.ok[0]) }) }
    const t = s.k === 'gap' ? now.parts.join(', ') : s.k === 'build' ? built(s) : now.text
    if (!showMe && !plain(t)) return
    if (!showMe) now.mine = t
    const meant = () => { missed(); now.state = 'copy'; now.text = ''; now.parts = ['', '']; now.built = []; now.hid = false; now.shown = true; auto([['you', named(s.ok[0])]]); return give({ as: 'wrong', say: 'It goes like this:', was: named(s.ok[0]) }) }
    const r = showMe ? { as: 'wrong', was: named(s.ok[0]) } : judge(now.found ? { ...s, do: s.fix } : s, t, { lesson: L, name: S.name || undefined, tries: now.tries })
    // The same wrong answer twice says that the hint didn't help. Then another one comes, once
    if (r.as === 'wrong' && !showMe && !now.gap && s.k !== 'gap' && plain(t) === now.before) { const h = holes(r.was, t); if (h) { now.gap = true; now.state = 'told'; now.was = t; now.slips = (now.slips ?? 0) + 1; return give({ as: 'slip', say: `That's the same one. ${h}` }) } }
    now.before = plain(t)
    now.was = s.k === 'gap' ? gaps(s, now.parts) : t; now.shown = showMe
    if (s.k === 'write' && r.as === 'wrong' && !showMe && [].concat(s.ok).some((o) => like(o) === like(t))) { r.say = 'You heard it all. It\'s spelled like this:'; r.why = '' }
    if (s.k === 'gap') { r.was = gaps(s, s.ok[0].split(', ')); r.mine = r.as === 'wrong' && !showMe }
    if (['right', 'near'].includes(r.as) && s.me) named4(t)
    if (r.as === 'but') now.first ??= t
    if (r.as === 'but' && ++now.others > 2) { if (!/^Right/.test(r.say)) return meant(); now.state = 'done'; return give({ as: 'right', say: 'Right too. This is the one that was meant:', was: named(s.ok[0]) }) }
    if (r.as === 'right' || r.as === 'near') { now.state = 'done'; if (r.as !== 'near' && s.k !== 'gap') r.was = [...[].concat(s.ok), ...(s.too ?? [])].map(named).find((x) => plain(x) === plain(t)) ?? t; auto([['you', r.was]]) }
    else if (r.as === 'but' || r.as === 'slip' || r.as === 'mark') { now.state = 'told'; if (r.as !== 'but') { now.tries++; now.slips = (now.slips ?? 0) + 1 } }
    else if (r.as === 'unknown') { S.unsure.push(`${A.name}: ${s.do} ${t}`); now.state = 'self' }
    else { missed(); now.state = 'copy'; now.text = ''; now.parts = ['', '']; now.built = []; now.hid = false; if (showMe) r.say = 'It goes like this:'; auto([['you', r.was]]) }
    give(r)
  }
  const built = (s) => now.built.filter((n) => n !== null).map((n) => s.tiles[n]).join(' ')
  /** What you wrote when you copied it, and whether it's the same. Before the app knows your name, yours goes where the … is */
  const copied = (s) => (s.k === 'gap' ? (now.parts.some((x) => x.trim()) ? gaps(s, now.parts) : '') : s.k === 'build' ? built(s) : now.text).trim()
  const same = (s, mine, was) => { if (plain(mine) === plain(was)) { if (s.me) named4(mine); return true } if (S.name || !/…/.test(was) || !['right', 'near'].includes(judge(s, mine, { lesson: L }).as)) return false; named4(mine); return true }
  // A name gets its capitals, however it was typed. Somebody who writes it another way later means that one
  const named4 = (t) => { const m = /(?:bin|heiße) ([^.!,?]+)/i.exec(t), n = m?.[1].trim(); if (n && (!S.name || (plain(n) === plain(S.name) && n !== n.toLowerCase()))) S.name = n.replace(/(^|[ -])(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase()) }
  /** Until something is written, going on is skipping */
  const wrote = () => { const b = document.getElementById('on'), on = now.state === 'copy' && copied(step()); if (b) { b.textContent = on ? 'Next' : 'Skip'; b.className = on ? 'main' : 'quiet' } }
  /** Whoever got it wrong must still see what happened in the story */
  const tell = (s) => { if (!s.story || R.again) return next(); now.told = now.res?.was; now.state = 'done'; now.res = { as: 'story', say: '' }; A.draw() }
  const react = (s) => { if (!s.react) return ''; if (!Array.isArray(s.react)) return s.react; return said(s).then }

  const said = (s) => { const t = plain(now.was ?? now.pick ?? ''); return s.react.find((r) => t.includes(plain(r.if))) ?? s.react.at(-1) }
  const picture = (s) => { const name = (now?.state === 'done' && ((Array.isArray(s.react) && said(s).after) || s.after)) || s.at, words = (now?.state === 'done' && s.then) || s.shows || L.pics[name], x = pic(name, words, s.strip ?? L.strip?.[s.at], S.name); if (x && s.k === 'order') x.classList.add('low'); return x }
  const flip = (what, on, off, label, other) => (S[what] ? btn(other, () => { S[what] = false; keep(); off?.(); A.draw() }, 'quiet') : btn(label, () => { S[what] = true; hush(); keep(); if (skip(raw())) { now.state = 'gone'; return A.draw() } on?.(); A.draw() }, 'quiet'))
  function talk(s) {
    const ears = s.ear || s.heardFirst || s.fast || s.hide || s.k === 'write' || s.k === 'listen' || s.k === 'order'
    const hidden = ears && !S.mute && hasVoice() && !now.open && !['done', 'copy'].includes(now.state), ls = lines(s), out = []
    if (!ls.length || (s.k === 'order' && !hidden && now.state !== 'done' && !S.mute)) return out
    if (!hidden && !(s.k === 'gap' && now.state !== 'done') && !(s.k === 'order' && S.mute && now.state !== 'done')) ls.forEach(([who, de], n) => {
      // A line you have met the words of says what it means when you tap it. While you choose between answers it would give one away
      const tell = ['do', 'catch', 'listen', 'order', 'write'].includes(s.k) && now.state !== 'done' ? [] : meaning(de, A.words?.() ?? []), inside = [el('small', { textContent: who === s.secret && now.state !== 'done' ? '?' : who }), el('span', { lang: 'de', textContent: de })]
      if (!tell.length) return out.push(el('div', { className: 'line' }, inside))
      const open = now.look === n
      out.push(el('button', { type: 'button', className: 'line tap', ariaExpanded: String(open), onpointerdown: (e) => e.preventDefault(), onclick: () => { now.look = open ? -1 : n; S.seen.tap = true; A.draw() } }, inside))
      if (open) out.push(el('p', { className: 'gist', role: 'status' }, tell.flatMap(([x, en], i) => [i ? ' · ' : '', el('i', { lang: 'de', textContent: x }), ` ${en}`])))
      // Said once, on the first screen where it can be needed
      if (!n && !S.seen.tap && !READ.includes(s.k) && (S.seen.hint ??= `${A.name} ${place()}`) === `${A.name} ${place()}`) out.push(p('Forgotten what it means? Tap the line.', 'soft'))
    })
    if (s.sound && !S.mute) out.push(p(`You also hear ${s.sound}.`, 'soft'))
    if (hasVoice()) out.push(el('div', { className: 'tiles hear' }, !S.mute && sound('Again', () => speak(ls, { S })), !S.mute && btn('Slower', () => speak(ls, { S, slow: true })), s.k === 'listen' && hidden && btn('Show the text', () => { now.open = true; A.draw() }), (hidden || S.mute) && behind === null && flip('mute', null, () => speak(ls, { S }), 'Can\'t listen now', 'Sound on again')))
    else out.push(p('No German voice on this phone.', 'soft'))
    return out
  }
  /** n of all, and how many wait to be tried again. In review the last scene isn't one of them */
  const count = () => {
    const on = (x) => x?.k !== 'end' && !(x?.k === 'order' && R.calm) && !(A.tasks && READ.includes(x?.k)), all = A.steps.filter(on).length, cut = A.steps.slice(0, Math.min(R.at, A.steps.length - 1)).filter(on).length
    if (R.again) return { n: R.turn, all: R.again.filter((n) => on(A.second(n))).length, cut, of: all, again: true }
    return A.tasks && READ.includes(A.steps[R.at]?.k) ? { n: -1, cut: 0, of: all } : { n: cut, all, cut, of: all }
  }

  /** An earlier screen as you left it. The bar only leads back, or further back */
  const before = () => { const b = behind; const [, m] = screen(); const on = (x) => x?.k !== 'end' && !(x?.k === 'order' && R.calm) && !(A.tasks && READ.includes(x?.k)), x = R.past[b], see = x.n === null || x.n === undefined ? A.steps.slice(0, x.at).filter(on).length : null, far = R.past.length - 1 - b
    return [A.top({ ...count(), see }, b > 0 ? () => look(b - 1) : null), m, el('div', { className: 'bar' }, el('div', { className: 'back' }, p(see === null ? `You're looking back at *Again: ${x.turn + 1}*.`.replaceAll('*', '') : A.tasks && READ.includes(A.steps[x.at]?.k) ? 'You\'re looking back.' : `You're looking back at screen ${see + 1}.`, 'soft'), far > 0 && btn('One forward', () => look(b + 1), 'quiet')), el('div', { className: 'two' }, b > 0 ? btn('Further back', () => look(b - 1), 'quiet') : el('span'), btn('Back to now', () => look(null), 'main')))] }
  const view = () => { if (behind !== null) return before(); save(); return screen() }, ago = () => (R.past?.length && !(A.tasks && now.state !== 'done' && !READ.includes(raw()?.k)) ? () => { S.seen.ago = true; look(R.past.length - 1) } : null)
  function screen() {
    const s = step(), mid = [], bar = [], st = now.state, r = now.res
    mid.push(picture(s))
    if (S.mute && hasVoice() && !R.at && !R.again && !lines(s).length) mid.push(flip('mute', null, null, '', 'Sound on again'))
    const NEXT = () => btn('Next', next, 'main')
    // Somebody who can't listen now. One tap too many shouldn't end the lesson
    if (st === 'gone') return [A.top(count(), ago()), el('div', { className: 'mid' }, mid, p('This is a listening task, so it\'s left out.'), btn('Sound on again', () => { S.mute = false; now.state = 'ask'; keep(); auto(lines(s)); A.draw() }, 'quiet')), el('div', { className: 'bar' }, NEXT())]
    if (READ.includes(s.k)) {
      if (s.k === 'rule') mid.push(el('h1', { textContent: 'Ich bin. Du bist.' }), p(L.rule.text), p(L.rule.more, 'soft'))
      if (s.title) mid.push(el('h1', {}, text(s.title)))
      if (s.en) mid.push(p(s.en)); if (s.how) mid.push(p(s.how))
      if (s.fast && hasVoice() && !S.mute) mid.push(sound('Again', () => speak(lines(s), { S }))); else mid.push(...talk(s)); if (s.saying) mid.push(el('p', { className: 'saying', lang: 'de', textContent: s.saying[0] }), p(s.saying[1], 'soft'), hasVoice() && !S.mute && sound('Hear it', () => speak([['you', s.saying[0]]], { S })))
      if (s.means && Object.keys(s.means).length) mid.push(el('div', { className: 'means' }, Object.entries(s.means).map(([de, en]) => el('div', {}, el('b', { lang: 'de', textContent: de }), el('span', {}, text(en)), hasVoice() && !S.mute && el('button', { type: 'button', className: 'ear', ariaLabel: `Hear ${de}`, onclick: () => speak([['you', de]], { S }) }, draw(SIGNS.ear))))))
      if (s.links) mid.push(el('details', {}, el('summary', { textContent: 'Where this comes from' }), s.links.map(([t, url]) => el('p', {}, el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: t })))))
      if (s.choices) for (const [label, more] of s.choices) bar.push(btn(label, () => { R.more = more; next() }, bar.length ? '' : 'main')); else bar.push(NEXT())
      return [A.top(count(), ago()), el('div', { className: 'mid' }, mid), el('div', { className: 'bar' }, bar)]
    }
    const gloss = Object.entries(s.tr ?? {}).filter(([, v]) => v).map(([k, v]) => `*${k.replace(/^[\d ]+/, '')}* ${v}`).join(' · ')
    // While you copy, only what you copy is there, so that it all fits above the keyboard
    if (s.sit && st !== 'copy') mid.push(p(s.sit, 'story')); if (st !== 'copy' && !(s.k === 'say' && st !== 'ask')) mid.push(...talk(s))
    if (s.from && !['done', 'copy'].includes(st)) mid.push(el('div', { className: 'line' }, el('small', { textContent: 'You' }), el('span', { lang: 'de', textContent: s.from })))
    if (now.found && st === 'ask' && r?.say) mid.push(p(r.say, 'story'))
    if (st !== 'told' && st !== 'copy') mid.push(p(now.found ? s.fix : s.do, 'do'))
    if (gloss && !(s.k === 'do' && st === 'told')) mid.push(p(gloss, 'soft'))
    const how = !r ? '' : r.as === 'wrong' && now.shown ? 'again' : r.as === 'right' || r.as === 'near' ? 'right' : r.as === 'wrong' ? (s.k === 'say' ? 'again' : 'wrong') : r.as === 'story' ? 'story' : 'again', mine = how === 'wrong' && st === 'copy' && !now.hid && now.was && s.k !== 'say' && !now.shown ? now.was : ''
    const say = r && el('div', { className: `say ${how}`, role: 'status' }, how !== 'story' && draw(SIGNS[how]), r.kind && p(r.kind), r.say && (s.k === 'order' && r.as === 'wrong' ? el('p', { className: 'was' }, draw(SIGNS.tick), r.say) : p(r.say)), mine && el('p', { className: 'yours', lang: 'de', textContent: mine }), r.was && st !== 'told' && s.k !== 'order' && !(st === 'done' && s.k === 'gap') && el('p', { className: 'was', lang: 'de', hidden: !!now.hid }, r.as === 'wrong' && draw(SIGNS.tick), dot(r.was)), r.why && p(r.why), st === 'done' && (r.as !== 'wrong' || s.story) && react(s) && react(s).split('\n').map((x) => p(x)))
    const writes = ['reply', 'turn', 'write'].includes(s.k) || (s.k === 'lie' && now.found)
    if (writes && now.was && st === 'told') mid.push(el('p', { className: 'wrote', lang: 'de', textContent: now.was }))
    if (st === 'told' || st === 'copy') mid.push(say)
    // Said once, when somebody gets stuck for the first time
    if (st === 'told' && !S.seen.ago && R.past?.length && !A.tasks && (S.seen.agohint ??= `${A.name} ${place()}`) === `${A.name} ${place()}`) { const c = count(); mid.push(p(`To see an earlier screen, tap *${c.again ? 'Again: ' : ''}${c.n + 1} of ${c.all}* at the top.`.replaceAll('*', ''), 'soft')) }
    const live = st === 'ask', picks = s.k === 'do' && !s.pick ? s.show.split(' · ') : s.k === 'lie' ? (now.found ? [s.says[s.lie]] : mix(s.says)) : ['do', 'catch', 'listen'].includes(s.k) ? mix(s.pick ?? s.show.split(' · ')) : null
    const good = s.k === 'lie' ? s.says[s.lie] : [].concat(s.ok)[0], told = (x) => (st === 'done' || now.found ? (x === good || (s.free && x === now.pick) ? (s.k === 'lie' ? 'caught' : 'right') : now.wrong.includes(x) ? 'wrong' : 'off') : now.wrong.includes(x) ? (s.k === 'lie' ? 'true' : 'wrong') : '')
    // When the picture changes with the answer, the others make room for it
    if (picks && st !== 'copy') mid.push(el('div', { className: 'choices' }, (st === 'done' && s.after && r?.as !== 'no' ? picks.filter((x) => told(x) && told(x) !== 'off') : picks).map((x) => { const c = told(x); return el('button', { type: 'button', className: c, ...(s.k === 'lie' && { lang: 'de' }), disabled: !live || !!c, ariaPressed: String(now.pick === x && c !== 'caught'), onclick: () => { now.pick = x; A.draw() } }, el('span', { className: 'ring' }, (SIGNS[c] || c === 'caught' || c === 'true') && c !== 'off' && draw(SIGNS[c === 'caught' ? 'again' : c === 'true' ? 'tick' : c])), el('span', { textContent: x }), c === 'true' && el('small', { lang: 'en', textContent: 'true' })) })))
    if (s.k === 'lie' && !now.found && hasVoice() && !S.mute) mid.push(el('div', { className: 'tiles hear' }, sound('Again', () => speak(told3(s), { S })), btn('Slower', () => speak(told3(s), { S, slow: true }))))
    if (s.k === 'order') { const good = s.ok[0].split(' · '), all = s.decoy ? [...good, s.decoy] : good, list = mix(all, (x) => x.join().startsWith(good.join())); mid.push(el('div', { className: `lines built${st === 'done' ? ' right' : ''}` }, now.built.map((x, n) => el('button', { type: 'button', lang: 'de', textContent: `${n + 1}. ${x}`, disabled: !live, onclick: () => { now.built.splice(n, 1); A.draw() } }))), el('div', { className: 'lines' }, list.filter((x) => !now.built.includes(x)).map((x) => el('button', { type: 'button', lang: 'de', textContent: x, disabled: !live, onclick: () => { now.built.push(x); A.draw() } })))) }
    // A tile you take away leaves its place open, and the next one goes there
    const hide = () => { if (st === 'copy' && !now.hid) { now.hid = true; for (const x of document.querySelectorAll('.say .was, .say .yours')) x.hidden = true; app('#again')?.removeAttribute('hidden') } wrote() }, can = live || st === 'copy'
    const tiles = () => { const good = plain(s.ok[0]).split(' '), order = mix(s.tiles.map((_, n) => n), (x) => { const w = x.map((n) => plain(s.tiles[n])); let i = 0; for (const y of w) if (y === good[i]) i++; return i >= good.length }); return [el('div', { className: 'tiles words built' }, now.built.length ? '' : el('span', { className: 'hole', ariaHidden: 'true' }), now.built.map((n, at) => (n === null ? el('span', { className: 'hole', ariaLabel: 'An empty place' }) : el('button', { type: 'button', lang: 'de', textContent: s.tiles[n], disabled: !can, onclick: () => { now.built[at] = null; while (now.built.length && now.built.at(-1) === null) now.built.pop(); A.draw() } })))), st !== 'done' && el('div', { className: 'tiles words' }, order.map((n) => el('button', { type: 'button', lang: 'de', textContent: s.tiles[n], className: now.built.includes(n) ? 'used' : '', disabled: !can || now.built.includes(n), onclick: () => { const at = now.built.indexOf(null); if (at < 0) now.built.push(n); else now.built[at] = n; hide(); A.draw() } })))] }
    // The ones you can take lie under your thumb, and each leaves its place empty
    if (s.k === 'build') { const [row, rest] = tiles(); if (st !== 'copy' && st !== 'done') mid.push(row); if (rest && can) bar.push(rest) }
    const filled = () => (s.k === 'gap' ? now.parts.every((x) => x.trim()) : s.k === 'build' ? now.built.length && !now.built.includes(null) : s.k === 'order' ? now.built.length === s.ok[0].split(' · ').length : picks && !now.found ? now.pick : s.k === 'say' ? true : now.text.trim())
    const field = (v, set, c) => A.field(v, (x) => { set(x); save(); const b = document.getElementById('check'); if (b) b.disabled = !filled() }, c)
    if (s.k === 'gap' && st !== 'copy') mid.push(gapLine(s, live))
    function gapLine(s, open) { let n = 0; return el('div', { lang: 'de', className: 'gaps' }, s.show.split(' – ').map((line) => el('p', {}, line.split('___').flatMap((x, a, all) => { if (a === all.length - 1) return [x]; const k = n++; return [x, open ? field(now.parts[k], (v) => { now.parts[k] = v; hide() }, 'gap') : el('b', { textContent: (st === 'done' ? s.ok[0].split(', ')[k] : now.parts[k]) || '…' })] })))) }
    // Without sound you read the line, and it goes away when you begin to write
    const memory = s.k === 'write' && silent() && live, away = () => { const on = !!now.text && !now.peek; for (const x of document.querySelectorAll('.mid > .line')) x.hidden = on; const b = app('#look'); if (b) b.style.visibility = on ? '' : 'hidden'; for (const x of document.querySelectorAll('.mid > .soft')) if (/^No German voice/.test(x.textContent)) x.hidden = on; document.activeElement?.scrollIntoView?.({ block: 'nearest' }) }
    if (memory) { mid.push(el('button', { type: 'button', id: 'look', className: 'quiet', textContent: 'Look again', onclick: () => { now.peek = true; away() } })); setTimeout(away) }
    if (writes && live) mid.push(field(now.text, (v) => { now.text = v; if (memory) { now.peek = false; away() } }))
    // Once more, from memory: the sentence goes away when you begin
    if (st === 'copy') mid.push(el('button', { type: 'button', id: 'again', className: 'quiet', hidden: !now.hid, textContent: 'Look again', onclick: () => { now.hid = false; A.draw() } }), p(s.k === 'build' ? 'Build it once.' : s.k === 'gap' ? 'Fill them in once.' : /…/.test(r.was) && !S.name ? 'Write it once, with your own name.' : 'Write it once.', 'do'), now.copied && p(`You wrote: *${now.copied}*`, 'soft'), ...(s.k === 'build' ? [tiles()[0]] : [s.k === 'gap' ? gapLine(s, true) : field(now.text, (v) => { now.text = v; if (v) hide(); else wrote() })]))
    if (st === 'done' || st === 'self') mid.push(say)
    // To compare, the voice and yours lie right under the sentence
    if (s.k === 'say' && !silent()) {
      const it = ['you', named(s.ok[0])], mine = now
      if (st === 'self') say.append(el('div', { className: 'tiles hear' }, tape.has ? [sound('Hear both', () => tape.arm() || speak([it], { S, then: () => { if (now === mine && tape.has) tape.play() } })), btn('Only yours', () => tape.play())] : sound('Hear it', () => speak([it], { S }))))
      if (st === 'done' && r.as === 'wrong') say.append(el('div', { className: 'tiles hear' }, sound('Hear it slower', () => speak([it], { S, slow: true }))))
    } else if (st === 'self' && tape.has) say.append(el('div', { className: 'tiles hear' }, sound('Hear yourself', () => tape.play())))
    // Your own voice beside the other one. It's never saved, and gone with the next task
    if (s.k === 'say' && tape.can && !S.dumb && live) {
      const on = tape.on, go = async () => { await (on ? tape.stop() : tape.start()); A.draw() }
      mid.push(el('div', { className: 'tiles hear' }, btn(on ? 'Stop' : tape.has ? 'Record again' : 'Record yourself', go, on ? 'rec' : ''), tape.has && !on && sound('Hear yourself', () => tape.play())), tape.no ? p('The phone didn\'t let the app use the microphone.', 'soft') : !tape.has && p(on ? 'Say it now.' : 'Only if you want to. It stays on the phone, and is gone when you go on.', 'soft'))
    }
    if (s.k === 'say' && live) mid.push(flip('dumb', null, null, 'Can\'t talk now', 'Can talk again'))
    if (writes && live && S.dumb && A.steps[R.at]?.k === 'say' && !R.again) mid.push(flip('dumb', null, null, '', 'Can talk again'))
    if (((WRITE.includes(s.k) || writes) && live) || (st === 'copy' && s.k !== 'build')) bar.push(A.keys())
    if (live) { const c = btn(s.k === 'say' ? 'I\'ve said it' : 'Check', () => check(), 'main'); c.id = 'check'; c.disabled = !filled(); bar.push(el('div', { className: 'two' }, btn('Show me', () => check(true), 'quiet'), c)) }
    if (st === 'told') bar.push(el('div', { className: 'two' }, btn('Show me', () => check(true), 'quiet'), btn('Try again', () => { now.state = 'ask'; now.res = null; if (picks && !now.found) now.pick = null; if (s.k === 'order') { const w = s.ok[0].split(' · '), i = w.findIndex((x, n) => x !== now.built[n]); now.built = now.built.slice(0, i); auto(lines(s).slice(i)) } A.draw(); document.querySelector('.mid textarea, .mid input')?.focus() }, 'main')))
    if (st === 'self') bar.push(el('div', { className: 'two' }, btn('Not quite', () => { missed(); settle(); if (s.k !== 'say') return tell(s); now.state = 'done'; now.res = { as: 'wrong', say: silent() ? 'Once more, slowly:' : 'Once more, slowly. Say it along with the voice:', was: r.was }; if (!S.mute) speak([['you', named(s.ok[0])]], { S, slow: true }); A.draw() }), btn('I had it', () => { now.state = 'done'; settle(); now.res = { as: 'right', say: 'Right.' }; A.draw() }, 'main')))
    if (st === 'done') bar.push(NEXT())
    if (st === 'copy') { const c = btn('', () => { const mine = copied(s); if (mine && !same(s, mine, r.was) && !now.copied) { now.copied = mine; now.hid = false; return A.draw() } tell(s) }); c.id = 'on'; bar.push(c); setTimeout(wrote) }
    return [A.top(count(), ago()), el('div', { className: `mid${s.k === 'build' || s.k === 'order' || st === 'copy' ? ' tight' : ''}${s.k === 'lie' && now.found ? ' found' : ''}` }, mid.filter(Boolean)), el('div', { className: 'bar' }, bar)]
  }
  return { begin, view, back: () => { if (behind === null) return false; look(null); return true }, get over() { return over }, get state() { return now?.state }, get typed() { return now?.text }, left: () => Math.max(1, R.again ? R.again.length - R.turn : A.steps.length - R.at), key: () => `${behind !== null ? `back${behind}` : R.again ? `again${R.turn}` : R.at}`, tasks: () => (R.again ? R.again.length - R.turn : A.steps.slice(R.at + (R.done ? 1 : 0)).filter((s) => !READ.includes(s.k) && !skip(s)).length) }
}
