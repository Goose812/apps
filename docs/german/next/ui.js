// Small helpers for the screens. *stars* mean German
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids.flat(3)) if (k || k === 0) e.append(k); return e }
export const text = (t) => String(t).split('*').map((x, n) => (n % 2 ? el('i', { lang: 'de', textContent: x }) : x))
export const p = (t, c = '') => el('p', { className: c }, text(t))
export const btn = (label, go, c = '') => el('button', { type: 'button', className: c, onclick: go }, text(label.replace(/(\d) min/g, '$1\u00a0min')))

// The phone's own voice, until the real ones are chosen in 2.5
let voices = []
const find = () => { voices = (window.speechSynthesis?.getVoices() ?? []).filter((v) => /^de/i.test(v.lang)) }
find(); window.speechSynthesis?.addEventListener?.('voiceschanged', find)
export const hasVoice = () => voices.length > 0
const PITCH = { Renate: .8, Mila: 1.7, 'The table': 1.7, Kemal: .7, Paul: 1.1 }
/** lines: [[who, what]] */
export function speak(ls, { S, slow } = {}) {
  if (!voices.length) return
  speechSynthesis.cancel()
  for (const [who, de] of ls) { if (de === '…') continue; const u = new SpeechSynthesisUtterance(de.replaceAll('…', ',')); u.lang = 'de-DE'; u.voice = voices.find((v) => v.localService) ?? voices[0]; u.pitch = PITCH[who] ?? 1; u.rate = slow ? .6 : S?.opts?.slow ? .75 : .9; speechSynthesis.speak(u) }
}
export const hush = () => window.speechSynthesis?.cancel()
/** 'Paul: Guten Tag. – Renate: Wie bitte?' as [who, what] */
export function lines(s) {
  if (!s.de) return []
  const [who, other] = (s.who ?? '').split(' > ')
  // Whoever comes to the door speaks first, and the rest is the other one's
  if (s.k === 'order') return s.de.split(' · ').map((x, n) => [n ? other : who, x])
  if (!/(^|– )[\p{L} ]+: /u.test(s.de)) return s.de.split(' · ').map((x) => [who, x])
  return s.de.split(' – ').map((x) => { const m = /^([\p{L} ]+): (.*)$/u.exec(x); return m ? [m[1], m[2]] : [who, x] })
}
