import { PICS, SIGNS } from './pictures.js'
import ALL from './heard.js'
import { bits, file, lines } from './lines.js'
export { lines }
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

// The recordings of german/sound, each in its person's voice. What has none is said by the phone's own German voice, if there is one
const HEARD = window.noRecordings ? new Set() : ALL // for trying the app without sound
let voices = []
const find = () => { voices = (window.speechSynthesis?.getVoices() ?? []).filter((v) => /^de/i.test(v.lang)) }
find(); window.speechSynthesis?.addEventListener?.('voiceschanged', find)
/** Chrome knows its voices only a moment after the start. Before that nobody should be told there are none */
export const voicesCome = () => new Promise((ok) => { if (voices.length || HEARD.size || !window.speechSynthesis) return ok(); const end = () => { clearInterval(t); clearTimeout(z); ok() }, t = setInterval(() => { find(); if (voices.length) end() }, 50), z = setTimeout(end, 1000) })
/** Is there sound at all? With lines: can just these be heard. german/sound/lines.mjs sees to it that everything in the lessons is recorded */
export const hasVoice = (ls, name) => voices.length > 0 || (ls ? ls.every(([who, de]) => cut(who, de, name).every((x) => HEARD.has(file(who, x)))) : HEARD.size > 0)
/** The phone itself can say anything you give it */
export const canSay = () => voices.length > 0
// Paul may have your name. What was recorded whole stays whole
const cut = (who, de, name) => (HEARD.has(file(who, de)) ? [de] : bits(de, name))
const PITCH = { Renate: .8, Mila: 1.7, 'The table': 1.7, Kemal: .7, Paul: 1.1 }, VOICE = new Audio(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
let turn2 = 0, player = null
// One element for everything: an iPhone lets it go on by itself once a tap has started it
const play1 = (src, rate) => new Promise((ok, no) => { VOICE.onended = ok; VOICE.onpause = () => VOICE.ended || no(); VOICE.onerror = no; VOICE.src = src; VOICE.playbackRate = VOICE.defaultPlaybackRate = rate; VOICE.play().catch(no) })
const say1 = (who, de, rate) => new Promise((ok) => { const u = new SpeechSynthesisUtterance(de); u.lang = 'de-DE'; u.voice = voices.find((v) => v.localService) ?? voices[0]; u.pitch = PITCH[who] ?? 1; u.rate = rate; u.onend = u.onerror = ok; speechSynthesis.speak(u) })
/** lines: [[who, what]]. each: called with the number of every line as it begins. then: what happens when all of it has been said */
export async function speak(ls, { S, slow, then, each } = {}) {
  hush(); const mine = turn2, rate = slow ? .68 : S?.opts?.slow ? .8 : .92, // they were recorded at the speed of a German kitchen
     all = ls.flatMap(([who, de], n) => cut(who, de, S?.name).map((x, k) => ({ who, x, f: HEARD.has(file(who, x)) && `sound/${file(who, x)}.mp3`, gap: k ? 550 : n ? 350 : 0, n }))).filter((x) => x.f || voices.length)
  for (const { f } of all.slice(1)) if (f) fetch(f).catch(() => {})
  for (const { who, x, f, gap, n } of all) {
    if (gap) await wait(gap / rate); if (mine !== turn2) return
    each?.(n)
    try { await (f ? play1(f, rate) : say1(who, x, rate)) } catch { if (mine !== turn2) return }
    if (mine !== turn2) return
  }
  then?.()
}
export const hush = () => { turn2++; player?.pause(); VOICE.pause(); window.speechSynthesis?.cancel() }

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
