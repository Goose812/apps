// Who says what, and the recording that belongs to it. No screen in here, so german/sound/lines.mjs can use it too

/** 'Paul: Guten Tag. – Renate: Wie bitte?' as [who, what] */
export function lines(s) {
  if (!s.de) return []
  const [who, other] = (s.who ?? '').split(' > ')
  // Whoever comes to the door speaks first, and the rest is the other one's
  if (s.k === 'order') return s.de.split(' · ').map((x, n) => [n ? other : who, x])
  if (!/(^|– )[\p{L} ]+: /u.test(s.de)) return s.de.split(' · ').map((x) => [who, x])
  return s.de.split(' – ').map((x) => { const m = /^([\p{L} ]+): (.*)$/u.exec(x); return m ? [m[1], m[2]] : [who, x] })
}

/** Whose voice. Everybody else is the course, which also says what you say */
export const WHO = { Renate: 'renate', Mila: 'mila', 'The table': 'mila', Table: 'mila', Paul: 'paul', Kemal: 'kemal', 'Herr Pütz': 'puetz', 'Frau Nowak': 'nowak' }
/** A line in pieces, with a pause between. Nobody can record your name, so the voice stops where it stands, and you fill it in */
export const bits = (de, name) => (name ? de.split(name) : [de]).flatMap((x) => x.split('…')).map((x) => x.trim().replace(/^[.,!?]+\s*/, '').replace(/,$/, '').trim()).filter((x) => /\p{L}/u.test(x))
/** The name of the file. *Wie bitte?* and *Wie bitte!* are two recordings */
export const file = (who, de) => `${WHO[who] ?? 'course'}-${de.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/\?/g, ' q').replace(/!/g, ' x').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
