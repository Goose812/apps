// One task at a time: everything you work through has this screen. Kinds and answers: german/phases/1.4
// play(R, A): R is what is saved while you're in the middle: { at, miss, again, turn }. A: { steps, L, name, S, keep, top, draw, done, answered }
import { judge, order, plain } from './judge.js'
import { el, text, p, btn, speak, hush, lines, hasVoice } from './ui.js'

const WRITE = ['reply', 'turn', 'write', 'gap'], READ = ['scene', 'words', 'rule', 'end', 'piece', 'later']
export function play(R, A) {
  const { S, L } = A, named = (t) => t.replaceAll('<name>', S.name || '…')
  let now = null, over = false
  const silent = () => S.mute || !hasVoice()
  // Without sound, a line that only the ear could solve is another one to read. Without your voice, you write what you'd have said
  const fit = (s) => { let x = s; if (x?.deaf && silent()) x = { ...x, de: x.deaf.said ?? x.de, ok: x.deaf.ok ? [x.deaf.ok] : x.ok, too: [], slips: [] }; if (x?.k === 'say' && S.dumb) x = { ...x, k: 'reply', do: 'Write what you\'d say.' }; return x }
  const step = () => fit(R.again ? A.second(R.again[R.turn]) : A.steps[R.at])
  const keep = () => A.keep(R)
  const begin = () => { now = { tries: 0, others: 0, text: '', parts: ['', ''], built: [], pick: null, state: 'ask', res: null }; keep(); A.draw(); const s = step(); if (s?.de && !S.mute) speak(lines(s), { S }) }
  const next = () => {
    hush(); now.passed = true
    if (R.again) { R.turn++; if (R.turn >= R.again.length) { R.again = null; return end() } return begin() }
    R.at++
    if (R.at < A.steps.length) return begin()
    if (R.miss.length && !A.once) { R.again = R.miss; R.wrong = R.miss.length; R.miss = []; R.turn = 0; return begin() }
    end()
  }
  const end = () => { over = true; A.done(R) }
  const missed = () => { if (!R.again && !R.miss.includes(R.at)) R.miss.push(R.at) }
  const back = () => missed()

  function check(showMe) {
    const s = step(), give = (r) => { now.res = r; if (now.state === 'done') A.answered?.(R.again ? R.again[R.turn] : R.at, R.miss.includes(R.at) || !!R.again); A.draw() }
    if (s.k === 'lie' && !now.found) {
      if (!showMe && now.pick !== s.says[s.lie]) { missed(); if (!now.tries++) { now.state = 'told'; return give({ as: 'slip', say: s.hint }) } }
      if (showMe) missed()
      const right = !showMe && now.pick === s.says[s.lie]; now.found = true; now.pick = s.says[s.lie]; now.state = 'ask'; now.tries = 0; now.res = right ? null : { as: 'wrong', say: 'It was this one.' }; return A.draw()
    }
    if (['do', 'catch', 'order', 'listen'].includes(s.k)) {
      const ok = [].concat(s.ok)
      if (showMe) { missed(); now.state = 'done'; now.pick = ok[0]; now.built = ok[0].split(' · '); now.open = true; if (s.de) speak(lines(s), { S }); return give({ as: 'wrong', say: s.k === 'order' ? 'It went like this.' : `It was: ${ok[0]}.` }) }
      const g = s.k === 'order' ? order(s, now.built, now.tries) : ok.includes(now.pick) ? { as: 'right', say: 'Right.' } : { as: now.tries && !s.free ? 'wrong' : 'slip', say: now.tries && !s.free ? `It was: ${ok[0]}.` : s.wrong?.[now.pick] ? `${s.wrong[now.pick]} ${s.hint}` : s.hint ?? 'Listen once more.' }
      if (g.as === 'right') { now.state = 'done'; return give(g) }
      if (g.as === 'but') { if (now.others++) { now.state = 'done'; return give({ as: 'right', say: 'Right too.' }) } now.state = 'told'; return give(g) }
      if (!s.free) missed()
      if (g.as === 'wrong') { now.pick = ok[0]; now.built = ok[0].split(' · '); now.open = true; if (s.de) speak(lines(s), { S }); now.state = 'done'; return give(g) }
      now.tries++; now.state = 'told'; return give(g)
    }
    if (s.k === 'say') { now.state = showMe ? 'done' : 'self'; speak([['you', named(s.ok[0])]], { S }); if (showMe) missed(); return give(showMe ? { as: 'wrong', say: 'It goes like this. Say it after:', was: named(s.ok[0]) } : { as: 'self', say: 'Was yours the same?', was: named(s.ok[0]) }) }
    const t = s.k === 'gap' ? now.parts.join(', ') : s.k === 'build' ? now.built.map((n) => s.tiles[n]).join(' ') : now.text
    if (!showMe && !plain(t)) return
    const r = showMe ? { as: 'wrong', was: named(s.ok[0]) } : judge(s, t, { lesson: L, name: S.name || undefined, tries: now.tries })
    now.was = t
    if (['right', 'near'].includes(r.as) && s.me && !S.name) { const m = /(?:bin|heiße) ([^.!,?]+)/i.exec(t); if (m) { S.name = m[1].trim() } }
    if (r.as === 'but' && ++now.others > 2) { now.state = 'done'; return give({ as: 'right', say: `${/^Right\. This time/.test(r.say) ? 'Right too. ' : ''}This is the one that was meant:`, was: named(s.ok[0]) }) }
    if (r.as === 'right' || r.as === 'near') { now.state = 'done'; if (r.as !== 'near') r.was = [...[].concat(s.ok), ...(s.too ?? [])].map(named).find((x) => plain(x) === plain(t)) ?? t; speak([['you', r.was]], { S }) }
    else if (r.as === 'but' || r.as === 'slip' || r.as === 'mark') { now.state = 'told'; if (r.as !== 'but') now.tries++ }
    else if (r.as === 'unknown') { S.unsure.push(`${A.name}: ${s.do} ${t}`); now.state = 'self' }
    else { missed(); now.state = 'copy'; now.text = ''; if (showMe) r.say = 'It goes like this:'; speak([['you', r.was]], { S }) }
    give(r)
  }
  const react = (s) => { if (!s.react) return ''; if (!Array.isArray(s.react)) return s.react; const t = plain(now.was ?? now.pick ?? ''); return (s.react.find((r) => t.includes(plain(r.if))) ?? s.react.at(-1)).then }

  const picture = (s) => { const d = s.shows ?? L.pics[now?.state === 'done' && s.after ? s.after : s.at], short = s.strip ?? L.strip?.[s.at]; return d ? el('div', { className: 'pic' }, el('span', { className: 'whole' }, text(`Picture: ${d}`)), el('span', { className: 'strip', textContent: short ? `Picture: ${short}` : '' })) : '' }
  const flip = (what, on, off, label, other) => (S[what] ? btn(other, () => { S[what] = false; keep(); off?.(); A.draw() }, 'quiet') : btn(label, () => { S[what] = true; hush(); keep(); on?.(); A.draw() }, 'quiet'))
  function talk(s) {
    const ears = s.ear || s.heardFirst || s.fast || s.hide || s.k === 'write' || s.k === 'listen'
    const hidden = ears && !S.mute && hasVoice() && !now.open && !['done', 'copy'].includes(now.state), ls = lines(s), out = []
    if (!ls.length || (s.k === 'order' && !hidden && now.state !== 'done' && !S.mute)) return out
    if (!hidden && !(s.k === 'gap' && now.state !== 'done') && !(s.k === 'order' && S.mute && now.state !== 'done')) for (const [who, de] of ls) out.push(el('div', { className: 'line' }, el('small', { textContent: who }), el('span', { lang: 'de', textContent: de })))
    if (s.sound && !S.mute) out.push(p(`You also hear ${s.sound}.`, 'soft'))
    if (hasVoice()) out.push(el('div', { className: 'tiles' }, btn('Again', () => speak(ls, { S })), btn('Again, slower', () => speak(ls, { S, slow: true })), s.k === 'listen' && hidden && btn('Show the text', () => { now.open = true; A.draw() }), (hidden || S.mute) && flip('mute', null, () => speak(ls, { S }), 'Can\'t listen now', 'Sound on again')))
    else out.push(p('This phone has no German voice, so you read it.', 'soft'))
    return out
  }
  const count = () => (R.again ? `${R.turn + 1} of ${R.again.length} to try again` : `${Math.min(R.at, A.steps.length - 1) + 1} of ${A.steps.length}`)

  function view() {
    const s = step(), mid = [], bar = [], st = now.state, r = now.res
    mid.push(picture(s))
    const NEXT = () => btn('Next', next, 'main')
    if (READ.includes(s.k)) {
      if (s.k === 'rule') mid.push(el('h1', { textContent: 'Bin, bist' }), p(L.rule.text), p(L.rule.more, 'soft'))
      if (s.title) mid.push(el('h1', {}, text(s.title)))
      if (s.en) mid.push(p(s.en)); if (s.how) mid.push(p(s.how))
      if (s.fast && hasVoice() && !S.mute) mid.push(btn('Again', () => speak(lines(s), { S }))); else mid.push(...talk(s))
      for (const [de, en] of Object.entries(s.means ?? {})) mid.push(p(`*${de}* ${en}${L.drawn?.[de] ? ` (small picture: ${L.drawn[de]})` : ''}`))
      if (s.links) mid.push(el('details', {}, el('summary', { textContent: 'Where this comes from' }), s.links.map(([t, url]) => el('p', {}, el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: t })))))
      if (s.choices) for (const [label, more] of s.choices) bar.push(btn(label, () => { R.more = more; next() }, bar.length ? '' : 'main')); else bar.push(NEXT())
      return [A.top(count()), el('div', { className: 'mid' }, mid), el('div', { className: 'bar' }, bar)]
    }
    const gloss = Object.entries(s.tr ?? {}).filter(([, v]) => v).map(([k, v]) => `*${k.replace(/^[\d ]+/, '')}* ${v}`).join(' · ')
    if (s.sit) mid.push(p(s.sit)); mid.push(...talk(s))
    if (st !== 'told' && st !== 'copy') mid.push(p(now.found ? s.fix : s.do, 'do'))
    if (gloss) mid.push(p(gloss, 'soft'))
    const say = r && el('div', { className: 'say', role: 'status' }, p(r.say ?? ''), r.was && st !== 'told' && p(`*${r.was}*`), r.why && p(r.why), st === 'done' && r.as !== 'wrong' && react(s) && p(react(s)))
    if (st === 'told' || st === 'copy') mid.push(say)
    const live = st === 'ask', picks = s.k === 'do' || s.k === 'catch' ? s.pick ?? s.show.split(' · ') : s.k === 'listen' ? s.pick : s.k === 'lie' ? s.says : null
    if (picks && !(s.k === 'lie' && now.found)) mid.push(el('div', { className: 'choices' }, picks.map((x) => el('button', { type: 'button', ...(s.k === 'lie' && { lang: 'de' }), textContent: x, disabled: !live, ariaPressed: String(now.pick === x), onclick: () => { now.pick = x; A.draw() } }))))
    if (s.k === 'lie' && now.found) mid.push(r && live && p(r.say, 'soft'), el('div', { className: 'line' }, el('small', { textContent: s.who }), el('span', { lang: 'de', textContent: s.says[s.lie] })))
    if (s.k === 'order') { const all = s.ok[0].split(' · '), mixed = [...all].sort(); mid.push(el('div', { className: 'choices built' }, now.built.map((x, n) => el('button', { type: 'button', lang: 'de', textContent: `${n + 1}. ${x}`, disabled: !live, onclick: () => { now.built.splice(n, 1); A.draw() } }))), el('div', { className: 'choices' }, mixed.filter((x) => !now.built.includes(x)).map((x) => el('button', { type: 'button', lang: 'de', textContent: x, disabled: !live, onclick: () => { now.built.push(x); A.draw() } })))) }
    if (s.k === 'build') mid.push(el('div', { className: 'tiles built' }, now.built.map((n, at) => el('button', { type: 'button', lang: 'de', textContent: s.tiles[n], disabled: !live, onclick: () => { now.built.splice(at, 1); A.draw() } }))), el('div', { className: 'tiles' }, s.tiles.map((x, n) => !now.built.includes(n) && el('button', { type: 'button', lang: 'de', textContent: x, disabled: !live, onclick: () => { now.built.push(n); A.draw() } }))))
    const writes = ['reply', 'turn', 'write'].includes(s.k) || (s.k === 'lie' && now.found)
    const filled = () => (s.k === 'gap' ? now.parts.every((x) => x.trim()) : s.k === 'build' ? now.built.length : s.k === 'order' ? now.built.length === s.ok[0].split(' · ').length : picks && !now.found ? now.pick : s.k === 'say' ? true : now.text.trim())
    const field = (v, set, c) => A.field(v, (x) => { set(x); const b = document.getElementById('check'); if (b) b.disabled = !filled() }, c)
    if (s.k === 'gap' && st !== 'copy') { let n = 0; mid.push(el('p', { lang: 'de' }, s.show.split('___').flatMap((x, a, all) => { if (a === all.length - 1) return [x]; const k = n++; return [x, live ? field(now.parts[k], (v) => { now.parts[k] = v }, 'gap') : el('b', { textContent: now.parts[k] || '…' })] }))) }
    if ((writes && live) || st === 'copy') mid.push(field(now.text, (v) => { now.text = v }))
    else if (writes && now.was && st === 'told') mid.push(el('p', { className: 'soft', lang: 'de', textContent: now.was }))
    if (st === 'copy') mid.splice(mid.length - 1, 0, p('Write it once.', 'do'), now.copied && p(`You wrote: *${now.copied}*`, 'soft'))
    if (st === 'done' || st === 'self') mid.push(say)
    if (s.k === 'say' && live) mid.push(flip('dumb', null, null, 'Can\'t talk now', 'Can talk again'))
    if (writes && live && S.dumb && A.steps[R.at]?.k === 'say' && !R.again) mid.push(flip('dumb', null, null, '', 'Can talk again'))
    if (((WRITE.includes(s.k) || writes) && live) || st === 'copy') bar.push(A.keys())
    if (live) { const c = btn(s.k === 'say' ? 'Hear it' : 'Check', () => check(), 'main'); c.id = 'check'; c.disabled = !filled(); bar.push(el('div', { className: 'two' }, btn('Show me', () => check(true)), c)) }
    if (st === 'told') bar.push(el('div', { className: 'two' }, btn('Show me', () => check(true)), btn('Try again', () => { now.state = 'ask'; now.res = null; if (picks && !now.found) now.pick = null; if (s.k === 'order') { const w = s.ok[0].split(' · '), i = w.findIndex((x, n) => x !== now.built[n]); now.built = now.built.slice(0, i) } A.draw(); document.querySelector('.mid textarea, .mid input')?.focus() }, 'main')))
    if (st === 'self') bar.push(el('div', { className: 'two' }, btn('Not quite', () => { back(); next() }), btn('I had it', () => { now.state = 'done'; now.res = { as: 'right', say: 'Right.' }; A.draw() }, 'main')))
    if (st === 'done') bar.push(NEXT())
    if (st === 'copy') bar.push(btn('Next', () => { if (now.text.trim() && plain(now.text) !== plain(r.was) && !now.copied) { now.copied = now.text; return A.draw() } A.answered?.(R.again ? R.again[R.turn] : R.at, true); next() }, 'main'))
    return [A.top(count()), el('div', { className: 'mid' }, mid.filter(Boolean)), el('div', { className: 'bar' }, bar)]
  }
  return { begin, view, get over() { return over }, get state() { return now?.state }, get typed() { return now?.text }, left: () => Math.max(1, R.again ? R.again.length - R.turn : A.steps.length - R.at), at: () => step()?.at }
}
