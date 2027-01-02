import { PICS, SIGNS } from './pictures.js'
// Small helpers for the screens. *stars* mean German
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids.flat(3)) if (k || k === 0) e.append(k); return e }
export const text = (t) => String(t).split('*').map((x, n) => (n % 2 ? el('i', { lang: 'de', textContent: x }) : x))
export const p = (t, c = '') => el('p', { className: c }, text(t))
export const btn = (label, go, c = '') => el('button', { type: 'button', className: c, onclick: go }, text(label.replace(/(\d) min/g, '$1\u00a0min')))

/** A drawing or a sign, as it was written by german/draw */
export const draw = (code) => { const t = document.createElement('template'); t.innerHTML = code; return t.content.firstElementChild }
export const sound = (label, go) => el('button', { type: 'button', className: 'sound', onclick: go }, draw(SIGNS.ear), label)
/** pic: a drawing by its name, or a box that says what will be there. at: what must be seen when there is only room for a strip */
export function pic(name, words, short = '', me = '') {
  const P = PICS[name]; if (!P) return words ? el('div', { className: 'pic box', role: 'img', ariaLabel: `Picture: ${words}` }, el('span', { className: 'whole' }, text(`Picture: ${words.split(/(?<=[.!?]) /).reduce((a, x) => (a && a.length + x.length > 110 ? a : `${a} ${x}`.trim()), '')}`)), short && el('span', { className: 'strip', textContent: `Picture: ${short}` })) : ''
  const b = el('div', { className: 'pic', role: 'img', ariaLabel: words ? `Picture: ${words}` : '' }, draw(P.svg)); if (P.words) b.firstChild.insertAdjacentHTML('beforeend', P.words.map(([x, y, size, t, side], n) => `<text class="f-ink" x="${x}" y="${y}" text-anchor="${side ?? 'start'}" data-n="${n}"></text>`).join('')), b.querySelectorAll('text').forEach((e, n) => { const [, , size, t] = P.words[n], s = t.replace('<name>', me || '…'); e.textContent = s; e.style.fontSize = `${t === '<name>' ? Math.max(15, Math.min(size, 470 / s.length)) : size}px` }); b.style.setProperty('--at', P.at); return b
}

// The phone's own voice, until the real ones are chosen in 2.5
let voices = []
const find = () => { voices = (window.speechSynthesis?.getVoices() ?? []).filter((v) => /^de/i.test(v.lang)) }
find(); window.speechSynthesis?.addEventListener?.('voiceschanged', find)
export const hasVoice = () => voices.length > 0
const PITCH = { Renate: .8, Mila: 1.7, 'The table': 1.7, Kemal: .7, Paul: 1.1 }
/** lines: [[who, what]]. then: what happens when all of it has been said */
export function speak(ls, { S, slow, then } = {}) {
  if (!voices.length) return
  speechSynthesis.cancel(); let last
  for (const [who, de] of ls) { if (de === '…') continue; const u = new SpeechSynthesisUtterance(de.replaceAll('…', ',')); u.lang = 'de-DE'; u.voice = voices.find((v) => v.localService) ?? voices[0]; u.pitch = PITCH[who] ?? 1; u.rate = slow ? .6 : S?.opts?.slow ? .75 : .9; last = u; speechSynthesis.speak(u) }
  if (last && then) last.onend = then
}
let player = null
export const hush = () => { player?.pause(); window.speechSynthesis?.cancel() }
/** 'Paul: Guten Tag. – Renate: Wie bitte?' as [who, what] */
export function lines(s) {
  if (!s.de) return []
  const [who, other] = (s.who ?? '').split(' > ')
  // Whoever comes to the door speaks first, and the rest is the other one's
  if (s.k === 'order') return s.de.split(' · ').map((x, n) => [n ? other : who, x])
  if (!/(^|– )[\p{L} ]+: /u.test(s.de)) return s.de.split(' · ').map((x) => [who, x])
  return s.de.split(' – ').map((x) => { const m = /^([\p{L} ]+): (.*)$/u.exec(x); return m ? [m[1], m[2]] : [who, x] })
}

/** Your own voice, for as long as the task is there */
let rec = null, url = '', stream = null, turn = 0
export const tape = {
  can: !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder), no: false, get on() { return !!rec }, get has() { return !!url },
  async start() {
    tape.drop(); hush(); const mine = turn; let got
    try { got = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { if (mine === turn) tape.no = true; return }
    // Closed or gone on while the phone was asking: the microphone goes off at once
    if (mine !== turn) { for (const t of got.getTracks()) t.stop(); return }
    stream = got
    const bits = []; rec = new MediaRecorder(stream); rec.ondataavailable = (e) => bits.push(e.data); rec.bits = bits; rec.start()
  },
  stop: () => new Promise((done) => { if (!rec) return done(); const r = rec; r.onstop = () => { url = URL.createObjectURL(new Blob(r.bits, { type: r.mimeType })); done() }; r.stop(); rec = null; for (const t of stream.getTracks()) t.stop(); stream = null }),
  /** An iPhone plays only what was begun in a tap. So your voice starts there, without sound, and waits for the other one to end */
  arm() { hush(); const a = player = new Audio(url); a.muted = true; a.play().then(() => { if (a.muted) { a.pause(); a.currentTime = 0; a.muted = false } }).catch(() => {}) },
  play() { const a = player?.src === url ? player : new Audio(url); hush(); player = a; a.muted = false; a.currentTime = 0; a.play().catch(() => {}) },
  drop() { turn++; if (rec) { rec.onstop = null; rec.stop(); rec = null } for (const t of stream?.getTracks() ?? []) t.stop(); stream = null; player?.pause(); player = null; if (url) URL.revokeObjectURL(url); url = ''; tape.no = false },
}
