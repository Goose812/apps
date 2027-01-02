// The doorbells, without the screen: makes houses, knows who lives where, and answers questions. Rules: german/phases/1.4/games.md. Tried by german/check/bells.mjs
// house(level, n, seed, not): { level, floors, names, home: { Anna: 2 }, clues, notes, questions }. Floor 0 is unten. n: which house of the round
import { plain, judge } from './judge.js'

export const LEVELS = [null,
  { name: 'They tell you', houses: [3, 4, 4], from: 3, line: 'They stand on the pavement and say where they live. Or where they don\'t. Or something else entirely.' },
  { name: 'You ask', houses: [4], from: 6, line: 'It\'s evening, and the shutters are down. You have a note about each of the four. Ask at the windows to find out who is who. Five questions are enough, if you choose them well.' },
  { name: 'You only hear them', houses: [4, 4], from: 8, line: 'The intercom works again. They say who they are, and talk about each other.' },
]
export const PLACE = { 3: ['unten', 'im ersten Stock', 'oben'], 4: ['unten', 'im ersten Stock', 'im zweiten Stock', 'ganz oben'] }
export const PAINTED = { 3: ['unten', '1. Stock', 'oben'], 4: ['unten', '1. Stock', '2. Stock', 'ganz oben'] }
const EN = { 3: ['at the bottom', 'on the first floor', 'at the top'], 4: ['at the bottom', 'on the first floor', 'on the second floor', 'right at the top'] }
// Who lives in this street. They come back from house to house, and stay who they are
export const WOMEN = ['Anna', 'Mira', 'Lena', 'Aylin'], MEN = ['Otto', 'Emre', 'Simon', 'Ben']
const IDLE = { Otto: ['Ich bin müde.', 'I\'m tired.'], Mira: ['Ich bin neu.', 'I\'m new.'], Emre: ['Hallo!', 'Hello!'], Anna: ['Guten Tag.', 'Hello.'], Simon: ['Wie bitte?', 'Sorry?'], Lena: ['Ich komme aus Hamburg.', 'I\'m from Hamburg.'], Aylin: ['Hallo! Und du?', 'Hello! And you?'], Ben: ['Ich bin nicht müde.', 'I\'m not tired.'] }
/** In level 3, whoever has nothing to say about a floor talks about a neighbour */
const GOSSIP = [['Otto', 'Otto ist müde.', 'Otto is tired.'], ['Mira', 'Mira ist neu.', 'Mira is new.'], ['Ben', 'Ben ist nicht müde.', 'Ben isn\'t tired.']]
// Strangers, for the evening. A house has only men or only women, so that the voice gives nothing away
export const EVENING = [['Jan', 'Ali', 'Tim', 'Max'], ['Eva', 'Nadia', 'Lisa', 'Sara']], TOWNS = ['Köln', 'Hamburg', 'Berlin', 'Bonn']

export const dice = (seed) => { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; f.of = (l) => l[Math.floor(f() * l.length)]; f.mix = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }; return f }
export const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
/** Is this true when they live like that? A clue: { who: says it, about, no, at: [floors] } */
export const holds = (c, home) => (c.no ? !c.at.includes(home[c.about]) : c.at.includes(home[c.about]))
export const fitting = (names, clues) => perms(names.map((_, i) => i)).map((p) => Object.fromEntries(names.map((n, i) => [n, p[i]]))).filter((h) => clues.every((c) => holds(c, h)))
export const says = (c, n) => { const at = c.at.map((f) => PLACE[n][f]), me = c.who === c.about; return `${me ? 'Ich wohne' : `${c.about} ist`} ${c.no ? at.map((x) => `nicht ${x}`).join(' und ') : at[0]}.` }
export const means = (c, n) => { const at = c.at.map((f) => EN[n][f]), me = c.who === c.about; return `${me ? 'I' : c.about} ${c.no ? `${me ? 'don\'t live' : 'isn\'t'} ${at.join(' or ')}` : `${me ? 'live' : 'is'} ${at[0]}`}.` }

/** Level 1 and 3: exactly one answer, no line that can be left out, and never without a nicht */
function told(level, n, r) {
  const size = LEVELS[level].houses[n], floors = [...Array(size).keys()]
  // With four floors somebody has to say it straight out: if everybody had two places left, there would be two answers
  for (let i = 0; ; i++) {
    if (i > 20000) throw new Error(`no house for level ${level}, ${n}`)
    const women = r.mix(WOMEN), men = r.mix(MEN), names = r.mix([...women.slice(0, 2), ...men.slice(0, 2)]).slice(0, size), home = Object.fromEntries(r.mix(floors).map((f, i) => [names[i], f])), clues = []
    for (const who of names) {
      if (r() < (level === 1 ? .15 : .25)) continue
      const about = level === 3 && r() < .6 ? r.of(names.filter((x) => x !== who)) : who, other = floors.filter((f) => f !== home[about]), no = r() < .75
      clues.push({ who, about, no, at: no ? r.mix(other).slice(0, r() < .6 ? 2 : 1).sort() : [home[about]] })
    }
    const plainly = clues.filter((c) => !c.no).length, told = clues.filter((c) => c.who !== c.about).length
    if (fitting(names, clues).length !== 1 || clues.some((c) => fitting(names, clues.filter((x) => x !== c)).length === 1)) continue
    if (plainly > 1 || clues.length < (size === 3 ? 2 : 3) || (level === 3 && (told < 2 || told === clues.length))) continue
    return { level, floors: size, names, home, clues }
  }
}

// Level 2. Three things about each of the four: from the first town or the other, new or not, tired or not. Five questions are always enough when you ask well.
// After the first house, three come from one town and one from the other, and nobody wins by asking in the same order every evening. Which order is good depends on the notes
// From german/check/bells.mjs --sets. Four people, and where they may live, from the bottom up. Each number is one person: 4 the other town, 2 not new, 1 not tired
export const DEALS = (() => { const D = '0125:0251 0125:2051 0125:2501 0125:2510 0125:5201 0125:5210 0126:0162 0126:1062 0126:1602 0126:1620 0126:6102 0126:6120 0134:1340 0134:3140 0134:3401 0134:3410 0134:4301 0134:4310 0137:0173 0137:0713 0137:0731 0137:1073 0137:7013 0137:7031 0234:2340 0234:3240 0234:3402 0234:3420 0234:4302 0234:4320 0237:0273 0237:0723 0237:0732 0237:2073 0237:7023 0237:7032 0457:0745 0457:0754 0457:5704 0457:7045 0457:7054 0457:7504 0467:0746 0467:0764 0467:6704 0467:7046 0467:7064 0467:7604 1235:2351 1235:2513 1235:2531 1235:3251 1235:5213 1235:5231 1236:1362 1236:1623 1236:1632 1236:3162 1236:6123 1236:6132 1456:1645 1456:1654 1456:4615 1456:6145 1456:6154 1456:6415 1567:1657 1567:1675 1567:6157 1567:6175 1567:6715 1567:7615 2456:2546 2456:2564 2456:4526 2456:5246 2456:5264 2456:5426 2567:2567 2567:2576 2567:5267 2567:5276 2567:5726 2567:7526 3457:3457 3457:3475 3457:4357 3457:4375 3457:4537 3457:5437 3467:3467 3467:3476 3467:4367 3467:4376 3467:4637 3467:6437'; return D.split(' ').map((x) => x.split(':').map((y) => [...y].map(Number))) })(), FIRST = [[0, 2, 4, 6], [0, 1, 4, 5]]
const facts = (b) => ({ aus: b >> 2 & 1, neu: b >> 1 & 1, müde: b & 1 })
/** The most questions the best player can need. left: who can live where, each as four numbers from the bottom */
export function worst(left, memo = new Map(), depth = 0) {
  if (left.length < 2) return 0
  if (left.length > 2 ** (6 - depth)) return 9
  const k = left.map((p) => p.join('')).sort().join(); if (memo.has(k)) return memo.get(k)
  let best = 9
  for (let w = 0; w < left[0].length; w++) for (const bit of [4, 2, 1]) { const a = left.filter((p) => p[w] & bit), b = left.filter((p) => !(p[w] & bit)); if (a.length && b.length) best = Math.min(best, 1 + Math.max(worst(a, memo, depth + 1), worst(b, memo, depth + 1))) }
  memo.set(k, best); return best
}
/** Asking by rote: one thing at every window from the top until it's settled, then the next. How many questions that takes here */
export function rote(set, home, order) {
  let left = perms(set), asked = 0
  for (const bit of order) for (let w = home.length - 1; w >= 0; w--) { if (new Set(left.map((p) => p[w] & bit)).size < 2) continue; asked++; left = left.filter((p) => (p[w] & bit) === (home[w] & bit)) }
  return asked
}
function asked(first, r) {
    const names = r.mix(r.of(EVENING)), from = first ? r.mix(r.of(FIRST)) : r.of(DEALS)[1], towns = r.mix(TOWNS).slice(0, 2), up = names.map((_, i) => i), who = Object.fromEntries(names.map((x, i) => [x, from[i]])), home = Object.fromEntries(up.map((f) => [names[f], f]))
    return { level: 2, floors: 4, names, home, clues: [], towns, notes: Object.fromEntries(names.map((x) => { const f = facts(who[x]); return [x, { aus: towns[f.aus], neu: !f.neu, müde: !f.müde }] })), questions: 5, back: r.of([1, 2]), once: !first, order: r.mix(names), ...(!first && { fussy: r.of(names) }) }
}
/** The same puzzle, whatever they're called */
export const sign = (h) => `${h.level}:${h.names.map((n) => `${h.home[n]}${h.notes ? JSON.stringify(h.notes[n]) : h.clues.filter((c) => c.who === n).map((c) => `${c.no ? '-' : '+'}${h.home[c.about]}@${c.at}`)}`).sort().join('|')}`
export function house(level, n, seed, not = []) {
  const r = dice(seed * 7919 + n * 101 + level)
  for (let i = 0; ; i++) { const h = level === 2 ? asked(!not.some((x) => x.startsWith('2:')), r) : told(level, n, r); if (i < 200 && not.includes(sign(h))) continue; return { ...h, line: Object.fromEntries(h.names.map((x) => [x, line(h, x)])), order: h.order ?? r.mix(h.names) } }
}
/** What somebody says, and in English */
function line(h, who) {
  const c = h.clues.find((x) => x.who === who), [de, en] = c ? [says(c, h.floors), means(c, h.floors)] : (h.level === 3 && GOSSIP.find(([x]) => x !== who && h.names.includes(x))?.slice(1)) || (IDLE[who] ?? ['', ''])
  return h.level === 3 ? { de: `Hier ist ${who}. ${de}`, en: `This is ${who}. ${en}` } : { de, en }
}
/** The line that says these plates are wrong. There always is one */
export const against = (h, put) => h.clues.find((c) => !holds(c, put))
export const wrongFloor = (h, put) => Math.min(...h.names.filter((n) => put[n] !== h.home[n]).map((n) => put[n]))

// ── Questions in the evening ──
const T = 'köln|koeln|koln|cologne|hamburg|berlin|bonn', TOWN = (t) => TOWNS.find((x) => plain(x) === t.replace(/koeln|koln|cologne/, 'köln')) ?? t
const LITTLE = '(?:auch |denn |eigentlich |nicht |gar |schon |doch |hier |noch |immer |sehr |so |ganz |jetzt |heute |abend |wirklich |vielleicht |ursprünglich |ein bisschen |etwas |gerade |im moment |echt |total |richtig |wieder |etwa |zufällig |oft |auch so |nicht mehr |hier im haus |im haus |in diesem haus |in köln |in der stadt |mehr )*', LATE = '(?: hier| im haus| hier im haus| in diesem haus| in dem haus| in der stadt| in köln| heute| heute abend| jetzt| gerade| auch)*'
const TIRED = '(?:müde|muede|mude)'
const ASK = [
  [/^(?:woher|wo|von wo|von woher)(?: genau)? (?:kommst|bist) du(?: denn| eigentlich| ursprünglich| genau)*(?<her> her)?(?: genau)?$/, 'from'], [/^(?:aus )?welcher stadt (?:kommst|bist) du$/, 'from'],
  [new RegExp(`^(?:(?:kommst|bist|stammst) du ${LITTLE}|auch |nicht |vielleicht )?aus (?<a>${T})(?: oder (?:aus )?(?<b>${T}))?$`), 'aus'], [new RegExp(`^du (?:kommst|bist) ${LITTLE}aus (?<a>${T})$`), 'aus', '?'],
  [new RegExp(`^bist du ${LITTLE}neu${LATE}$`), 'neu'], [new RegExp(`^(?:du bist ${LITTLE})?(?:auch |noch |nicht |schon )*neu${LATE}$`), 'neu', '?'],
  [new RegExp(`^bist du ${LITTLE}${TIRED}${LATE}$`), 'müde'], [new RegExp(`^(?:du bist ${LITTLE})?(?:auch |schon |nicht |sehr |so )*${TIRED}${LATE}$`), 'müde', '?'], [new RegExp(`^bist du ${LITTLE}wach$`), 'wach'], [/^(?:noch |auch |schon )*wach$/, 'wach', '?'],
]
const START = /^(?:hallo|guten tag|guten abend|hi|hey|entschuldigung|entschuldige|sag mal|und|bitte|du(?= [^ ]+ du\b)|sorry|okay|ok|gut|danke|ach so|ach|ah|oh|na|ja|nein|aber) (?=.+)/, END = / (?:bitte|ja|oder|danke|oder nicht|nicht wahr|richtig|stimmt's|nein)$/
// What goes wrong when you ask, with where. The first that fits
const SLIPS = [
  [/^(?:are you|where are|where do|do you|är du|var|varifrån|kommer du|från)\b/, 'They only speak German here. The first word is *bist*, *kommst* or *wo*.'],
  [/(?<!\p{L})(?:här|där)(?!\p{L})/u, 'One word is still Swedish. Here is *hier*, and *Wo kommst du …* ends with *her*.'], [/^(?:woher|wo) (?:kommst|bist)(?: her)?$/, 'Who are you asking? One word is missing after *kommst*.'], [/^wo her (?:kommst|bist) du(?: her)?$/, 'Those are two questions in one. *Wo kommst du her?* or *Woher kommst du?* Take one.'],
  [/^(?:bist|kommst) (?:dü|dû)(?!\p{L})/u, 'Look at the second word. It\'s *du*, without dots.'], [/^(?:bist|kommst) (?:do|tu|duu|dy|de)(?!\p{L})/u, 'Look at the second word. It\'s spelt as in Swedish: *du*.'], [new RegExp(`^bist (?:neu|${TIRED}) du$`), 'The words are right. *Du* goes straight after *bist*.'],
  [/\b(?:seid|hast|hat|sei) du\b.* (?:neu|müde|muede|mude)\b|^(?:seid|hast|hat) du (?:neu|müde|muede|mude)\b/, '*Du* is right. Look at the word before it. You are: *du …*'],
  [/(?<!\p{L})(?:inte|också|ikke|not)(?!\p{L})/u, 'One word in there isn\'t German. “Not” is *nicht*, and “too” is *auch*.'],
  [/^(?:bist|kommst) (?!(?:du|dich|dir|ich|sie|ihr)\b)/, 'Who are you asking? One word is missing after the first.'],
  [/(?<!\p{L})(?:bin|ist|sind|är|are) du\b|\bdu (?:bin|ist|är)(?!\p{L})/u, '*Du* is right. Look at the word beside it.'],
  [/\b(?:komme|kommt|kommen|kom|komm|kommer) du\b/, '*Du* is right. Look at the end of the word before it.'],
  [/\bkommst (?:dich|dir|ich|sie|ihr)\b|\bbist (?:dich|dir|ich|sie|ihr)\b/, 'Who are you talking to? Look at the word after the first one.'],
  [/^wo (?:kommst|bist) du (?:aus|von|ifrån|från|from)$/, 'The question ends with another word. *Aus* goes in the answer.'], [/^wo kommst du$/, 'One small word is missing at the end.'], [/^(?:woher|wohin) (?:kommst|bist) du (?:her|aus|von|ifrån|från|from)$|^wohin kommst du$/, 'Those are two questions in one. *Wo kommst du her?* or *Woher kommst du?* Take one.'],
  [new RegExp(`^(?:kommst|bist) du ${LITTLE}(?:von|in|from|från|ifrån) (?!hier$|hier oben$)(?:\\p{L}+ ?){1,2}$`, 'u'), 'Look at the word before the town. What did you say about Sweden?'], [new RegExp(`^(?:kommst|bist) du ${LITTLE}(?:${T})$`), 'A small word is missing before the town.'], [/\baus (?:in|von|från|ifrån)\b/, 'One small word before the town is enough: *aus*.'], [/\baus (?:neu|müde|muede|mude)\b/, '*Aus* goes before a place. Before *neu* and *müde* there\'s nothing.'],
  [/^(?:kommst du her|woher du kommst|wo du herkommst|wo du kommst(?: her)?|du kommst (?:woher|wo her))$/, 'Start with *wo*, then *kommst du*, and *her* at the end.'],
  [new RegExp(`^bist du ${LITTLE}(?:nue|noi|noy|nei|new|ny|neue?|neuer|nytt)${LATE}$`), 'Look at the last word. It has three letters, with *eu* at the end.'], [new RegExp(`^bist du ${LITTLE}(?:trött|tired|müd|müder|möde|myde)${LATE}$`), 'Look at the last word. It ends with an *e*, and has dots on the *u*.'],
  [new RegExp(`^(?:neu|${TIRED}) (?:bist )?du$|^(?:neu|${TIRED}) du bist$`), 'Start with *bist* when you ask.'], [new RegExp(`^du (?:neu|${TIRED})$`), 'A word is missing. It goes first when you ask.'],
]
const TELLS = /^du (?:bist|kommst) /
// Where you answer back, or tell them something first
const SELF = '(?:auch |nicht |noch |sehr |so |ganz |immer |ein bisschen |etwas |heute |hier |schon |gar |jetzt |aber |leider |ursprünglich |eigentlich |echt |total |richtig |wieder |wirklich )*'
const ABOUT = [[new RegExp(`^ich (?:bin|komme|komm) ${SELF}(?:aus (?!(?:auch|hier|her|neu|müde|nicht)$)(?:.+)|von hier)$`), 'aus'], [new RegExp(`^ich bin ${SELF}neu${LATE}$`), 'neu'], [new RegExp(`^ich bin ${SELF}(?:müde|muede|mude)${LATE}$`), 'müde'], [/^ich (?:bin|heiße|heisse) [^ ]+$/, 'name']]
const SHORT = new RegExp(`^(?:ich )?(?:auch(?: nicht)?|nicht|ja|nein|doch|immer|${SELF}(?:neu|müde|muede|mude)${LATE}|ein bisschen|sehr|nicht so|aus (?:[^ ]+ ?){1,3})$`)
const WRONG = [[/^ich bin komm/, 'One of the two is enough: *ich bin* or *ich komme*.'], [new RegExp(`^ich bin ${SELF}(?:von|från|from|ifrån) (?!hier$)`, 'u'), 'A town or a country comes after another little word: the one in their own answers.'], [/\b(?:mude|muede)\b/, 'Look at the last word. It has dots on the *u*.'], [/\bich ist\b/, '*Ich* is right. Look at the word after it.'], [/\bich (?:bist|ist|kommst|kommt|är|am|kommer|kom|komme? ?r)\b/, '*Ich* is right. Look at the word after it.'], [/\b(?:ben|binn|bien)\b/, 'Look at the word after *ich*. It has an *i* in it.'], [/\bich komme? (?:auch |nicht )?(?:von|från|from|in) (?!hier$)/, 'A town or a country comes after another little word: the one in their own answers.'], [/^ich komme? (?!.*\b(?:aus|von hier)\b)/, 'A small word is missing before the place.'], [/\b(?:ny|new|nue|noi)\b/, 'That isn\'t the German word for *new* yet. It has three letters.'.replace(/\*new\*/, '“new”')], [/\b(?:trött|tired|müd)\b/, 'You need the German word for “tired”. It starts with *m*.'], [/^(?:i am|i'm|jag)\b/, 'They only speak German here. Start with *ich*.']]
const mended = (t) => t.replace(/\bich (?:bist|ist|är|am|ben|binn|bien)\b/g, 'ich bin').replace(/\bich (?:kommst|kommt|kommer|kom|komm)\b/g, 'ich komme').replace(/^ich bin komm[^ ]*/, 'ich komme').replace(new RegExp(`^(ich komme ${SELF})(?:von|från|ifrån|from|in) (?!hier$)`, 'u'), '$1aus ').replace(new RegExp(`^(ich bin ${SELF})(?:von|från|ifrån|from) (?!hier$)`, 'u'), '$1aus ').replace(/^ich komme (?!.*\b(?:aus|von hier)\b)((?:auch |nicht |ursprünglich |eigentlich |hier )*)/, 'ich komme $1aus ').replace(/\b(?:ny|new|nue|noi)\b/g, 'neu').replace(/\b(?:trött|tired|müd|mude|muede)\b/g, 'müde').replace(/^(?:i am|i'm|jag är|jag)\b/, 'ich bin')
// The only sentences that are shown as right. Whatever else comes out of the repairs isn't shown at all
const SURE = (names) => new RegExp(`^Ich (?:(?:bin|heiße) (?:${names.join('|')}|Schwede|Schwedin|Student|Studentin)|bin (?:(?:auch|nicht|so|hier|sehr|heute|jetzt|immer|noch|ein bisschen) )*(?:neu|müde)(?: hier| auch| heute| heute Abend)?|(?:komme|bin) (?:(?:auch|nicht|ursprünglich|eigentlich|hier) )*(?:aus (?:der Schweiz|der Türkei|den USA|den Niederlanden|(?!(?:Der|Die|Das|Den|Dem|Ein|Eine|Einem|Einer|Mein|Meine|Meinem|Meiner|Schweiz|Türkei|Usa|USA|Niederlande|Süd|Nord|Deutsch|Schwedisch|Auch|Hier|Neu|Müde|Nicht)(?!\\p{L}))\\p{Lu}\\p{L}+(?:-\\p{Lu}\\p{L}+)?(?: in (?:Schweden|Deutschland|Norwegen|Finnland|Dänemark|England|Österreich|der Schweiz))?)|von hier))\\.$`, 'u')
const LANDS = { usa: 'den USA', schweiz: 'der Schweiz', türkei: 'der Türkei', niederlande: 'den Niederlanden', niederlanden: 'den Niederlanden', sweden: 'Schweden', sverige: 'Schweden', germany: 'Deutschland', tyskland: 'Deutschland' }
const KNOWN = ['Robin', 'Anna', 'Mila', 'Kemal', 'Paul', 'Renate', ...EVENING.flat()]
/** The sentence you meant, with your own capitals, or null when it might not be German. me: your name, if the app has it */
function mend(t, text = '', me = '') {
  const own = new Map(text.split(/[^\p{L}-]+/u).filter((w) => /^\p{Lu}/u.test(w) && !/^(?:ich|neu|müde|auch|nicht|aus|und|du|jag|bin|komme|ja|nein|hallo|aber)$/i.test(w)).map((w) => [w.toLowerCase(), w])), big = (w) => own.get(w) ?? w[0].toUpperCase() + w.slice(1)
  const x = mended(t.replace(/ und (?:ich )?wohne .*$/, '').replace(/^jag (?:kommer|komme|kom)\b/, 'ich komme').replace(/^jag (?:är|bin|bist)(?!\p{L})/u, 'ich bin').replace(/(?<!\p{L})(?:här|here)(?!\p{L})/gu, 'hier')).replace(/\baus ((?:der |dem |den )?)(\p{L}[\p{L}-]*)/u, (_, a, w) => `aus ${a}${big(w)}`).replace(/\baus (?:d\p{L}\p{L} )?(\p{L}+)(?= |$)/iu, (x, w) => (LANDS[w.toLowerCase()] ? `aus ${LANDS[w.toLowerCase()]}` : x)).replace(/(?<= in )(\p{L}+)$/u, (w) => LANDS[w] ?? big(w)).replace('heute abend', 'heute Abend').replace(/^(ich (?:bin|heiße)) (?!(?:neu|müde|aus)$)(\p{L}+)$/iu, (_, a, w) => `${a} ${own.has(w) ? big(w) : w}`).replace(/^./, (c) => c.toUpperCase())
  return SURE([...KNOWN, ...(/^\p{Lu}\p{L}*$/u.test(me) ? [me] : [])]).test(`${x}.`) ? `${x}.` : null
}
/** What you said about yourself, for the stairs afterwards. Nothing when it isn't sure */
export function mine(text) {
  const t = plain(text).replace(/ und du$/, ''), no = /\bnicht\b/.test(t), m = /(?:^| )(neu|müde)(?: |$)/.exec(t), c = /\baus (\p{Lu}[\p{L}-]+)/u.exec(text)
  if (c) return `you're ${no ? 'not ' : ''}from ${c[1]}`
  return m ? `you're ${no ? (/nicht (?:so|sehr) /.test(t) ? `not ${/nicht so /.test(t) ? 'so' : 'very'} ` : 'not ') : ''}${{ neu: 'new', müde: 'tired' }[m[1]]}` : ''
}
/** One letter wrong, missing or too many */
const close = (a, b) => { if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) }
/** You write something to a window. as: fact (costs a question), asked (the same as before), same (true of all four), polite, name, here, other, slip, again (somebody has asked that), mine (you answered back).
 *  asked: what this window has told you. said: every question so far, at any window. back: they asked you something */
export function reply(h, who, text, { asked: log = [], said = [], back = false, open = false, short = false, me = '' } = {}) {
  // *Du auch?* after something about yourself is *Und du?*
  text = text.replace(/^(ich .*[^\p{L}])(?:und )?du auch\s*\?*\s*$/iu, '$1Und du?').replace(/^(ich .*[.,!]\s*)du\s*\?+\s*$/iu, '$1Und du?').replace(/ oder (?:kommst|bist) du aus /i, ' oder aus ').replace(/[\s,.?!]*(?<!\p{L})(?:ja oder nein|oder (?:bist du )?nicht(?: (?:neu|müde))?)\s*\?*\s*$/iu, (x) => (/^(?:bist|kommst|neu|müde)/i.test(text.trim()) ? '?' : x))
  // With more than one sentence about yourself, the last one counts. *Ich bin Robin und komme aus Schweden* too
  const bits = text.replace(/[\s,.!?]*(?<!\p{L})und du\s*[?.!]*\s*$/iu, '').split(/[.!?]+\s*|,\s*(?:und\s+)?|\s+und\s+(?=(?:ich\s+)?(?:bin|komme|heiße|heisse)(?!\p{L}))/iu).map((x) => plain(x).replace(/^(?=(?:bin|komme|heiße|heisse)(?!\p{L}))/u, 'ich ')).filter(Boolean)
  const parts = text.split(/(?<=[.!?])\s+|,\s*(?=(?:und |aber )?(?:bist|kommst|wo|woher|wie)\b|und du\b)|\s+(?=(?:und|oder) (?:bist|kommst|wo|woher|wie)\b)/i).map((x) => x.trim()).filter((x) => plain(x)); if (!parts.length) return null
  let full = ''
  const N = h.notes[who], lead2 = (x) => lead(x).replace(END, ''), whole = plain(text), lead = (x) => { for (let i = 0; i < 4; i++) x = x.replace(START, ''); return x }
  const before = lead(whole.replace(/(?:^| )und du$/, '')), final = lead(bits.at(-1) ?? ''), first = bits.length > 1 && /^ich /.test(final) ? final : before, about = (x) => ABOUT.find(([re]) => re.test(x))?.[1], told = about(first), ends = /(?:^| )und du$/.test(whole)
  // They greet whoever says who they are, and don't ask back what they have just been told
  const met = bits.length > 1 && bits.slice(0, -1).some((x) => about(lead(x)) === 'name') ? 'Hallo! ' : '', heard = bits.some((x) => about(lead(x)))
  // You answer what they asked. And so you do when you ask back the thing they have just told you
  if (back && (!/\bdu\b/.test(whole) || (ends && (!told || log.includes(told))))) {
    const t = first.replace(/^(?:ja|nein|doch) (?=.)/, ''), bad = WRONG.find(([re]) => re.test(t))
    if (bad) return slip(bad[1], false, mend(t, text, me))
    if (/^ich auch$/.test(t) && /\bnicht\b/.test(back)) return slip('They said *nicht*. To say *me neither*, it\'s *Ich auch nicht*.', false, 'Ich auch nicht.')
    // *You too* only when it's true of them
    const so = told === 'neu' || told === 'müde' ? N[told] : told === 'aus' ? first.includes(plain(N.aus)) : true
    const too = so && /\bauch\b/.test(t) && !/\bnicht\b/.test(t)
    return ABOUT.some(([re]) => re.test(t)) || SHORT.test(t) ? (too ? { as: 'mine', de: 'Ach, du auch!', en: 'Oh, you too!' } : { as: 'mine', de: 'Ah!', en: '' }) : { as: 'mine', de: 'Ah!', en: '', unsure: true }
  }
  // Something about yourself, and then back to them
  if (ends && !/^(?:mir |es |sehr |auch )?(?:geht|gut|schlecht|nicht so)/.test(first)) {
    const bad = (!told || told === 'name') && WRONG.find(([re]) => re.test(first))
    if (bad) { const m = mend(first, text, me); return slip(bad[1], false, m && `${m} Und du?`) }
    if (told === 'name' && /\b[Ii]ch (?:bin|hei(?:ß|ss)e) \p{Lu}/u.test(text) && !/schwed|deutsch/.test(first)) return name('w')
    if (/^ich\b/.test(first) && (!told || told === 'name')) return slip('I can\'t judge the first part. Write the whole question.', true)
    if (told) { const no = /\bnicht\b/.test(first); return fact(told, met + (told === 'aus' ? `${!no && first.split(' ').includes(plain(N.aus)) ? 'Ich auch. ' : ''}Ich komme aus ${N.aus}.` : no ? (N[told] ? `Ich bin ${told}.` : 'Ich auch nicht.') : N[told] ? 'Ich auch.' : 'Ich nicht.'), told === 'aus' ? '' : no ? (N[told] ? '' : '*Ich auch nicht*: me neither.') : N[told] ? '*Ich auch*: me too.' : '*Ich nicht*: I\'m not.') }
    return slip('They didn\'t hear what you said to the others. Write the whole question.', true)
  }
  // Only the last sentence is the question. A name after it, or *oder nicht*, changes nothing
  const asks = (x) => /^(?:bist|kommst|wo|woher) /.test(lead(plain(x))), kind = (x) => (/\bneu\b/.test(plain(x)) ? 'neu' : /müde|muede|mude|wach/.test(plain(x)) ? 'müde' : 'aus')
  // A question, and then something about yourself: the question is still the question
  const last = parts.length > 1 && !asks(parts.at(-1)) && (about(lead(plain(parts.at(-1)))) || /^ich (?:auch|nicht|auch nicht)$/.test(plain(parts.at(-1)))) && asks(parts.at(-2)) ? parts.at(-2) : parts.at(-1), q = /\?\s*$/.test(last.trim()); let t = plain(last.replace(/^((?:hallo|hi|hey|guten (?:tag|abend)),? )\p{Lu}\p{L}+,? (?=\p{L})/iu, '$1').replace(/,\s*\p{Lu}\p{L}+\s*([.?!]*)$/u, (x, m) => (/^(?:köln|hamburg|berlin|bonn)/i.test(x.slice(1).trim()) ? x : m))); const bare = t
  for (let i = 0; i < 4; i++) t = t.replace(START, '').replace(END, (x) => (t.split(' ').length > 2 ? '' : x))
  const not = / (?:nicht|gar nicht) /.test(` ${t} `)
  const yes = (b, good, bad) => (b ? `${not ? 'Doch' : 'Ja'}, ${good}` : `Nein, ${bad}`)
  function fact(k, de, tr = '') {
    // From the second evening on, one of them won't answer the sentence that another window has heard. *Hallo* or *bitte* doesn't make it another sentence
    if (!open && h.fussy === who && !log.includes(k) && said.some((x) => lead2(plain(x)) === lead2(whole))) return { as: 'again', de: 'Das hat schon jemand gefragt.', en: 'Somebody has already asked that.' }
    // What is true of all four settles nothing, and costs nothing
    const same = Object.values(h.notes).every((x) => x[k] === N[k]) && Object.keys(h.notes).length > 1
    return { as: log.includes(k) ? 'asked' : same ? 'same' : 'fact', k, de, tr: /^Doch/.test(de) ? '*Doch*: yes, after a question with *nicht*.' : tr, ...(full && { whole: full }), short: k === 'aus' ? `aus ${N.aus}` : `${N[k] ? '' : 'nicht '}${k}`, told: heard || ends }
  }
  function name(x) { return open ? { as: 'polite', de: /^w/.test(x) ? `Ich bin ${who}.` : x.endsWith(plain(who)) ? `Ja, ich bin ${who}.` : `Nein, ich bin ${who}.`, en: '' } : { as: 'name', de: 'Das sage ich nicht.', en: 'I\'m not telling you.' } }
  // Two questions in a row about different things
  if (parts.length > 1 && asks(last) && asks(parts.at(-2)) && last !== parts.at(-2) && kind(last) !== kind(parts.at(-2))) return slip('One thing at a time. Ask about the first, and then about the second.', true)
  if (/^bist du .*\b(?:wach oder (?:bist du )?(?:müde|muede|mude)|(?:müde|muede|mude) oder (?:bist du )?wach)$/.test(t)) return fact('müde', `Ich bin ${N.müde ? '' : 'nicht '}müde.`)
  if ((parts.length > 1 && asks(last) && /^(?:und|oder) /i.test(last) && asks(parts.at(-2)) && !/[?]$/.test(parts.at(-2))) || /^bist du .*\b(?:neu|müde|muede|mude)\b.* (?:und|oder) (?:auch )?(?:neu|müde|muede|mude|aus|wach)\b/.test(t)) return slip('One thing at a time. Ask about the first, and then about the second.', true)
  // *Neu?* is right, and people say it. The first time it's answered, with the whole question beside it. After that they want it whole, since asking is what this is for
  const only = q && new RegExp(`^(?:auch |schon |noch |nicht )?(?:(neu)(?: hier| im haus)?|(${TIRED})(?: heute| heute abend)?|(wach)|aus (${T}))$`).exec(t); if (only && !open) { full = only[1] ? 'Bist du neu?' : only[2] ? 'Bist du müde?' : only[3] ? 'Bist du wach?' : `Kommst du aus ${TOWN(only[4])}?`; if (short) return slip('People do ask like that. But tonight they want the whole question, with *du* in it.', false, full) }
  if (/^bist du .*\bneu\b/.test(t) && /\bin (?:köln|koeln|der stadt)\b/.test(t)) return fact('neu', `Ich bin ${N.neu ? '' : 'nicht '}neu im Haus.`)
  if (/^kommst du (?:auch )?von hier$/.test(t)) return fact('aus', `Ich komme aus ${N.aus}.`)
  if (new RegExp(`^bist du ${LITTLE}(?:deutsche?r?|schwede|schwedin|schwedisch)$`).test(t)) return fact('aus', `${/schwed/.test(t) ? 'Nein, ich' : 'Ich'} komme aus ${N.aus}.`)
  // One town they could have, and one that only you thought of
  if (new RegExp(`^(?:kommst|bist) du ${LITTLE}aus (?:(?:${T}) oder (?:aus )?[^ ]+|[^ ]+ oder (?:aus )?(?:${T}))$`).test(t) && !new RegExp(`aus (?:${T}) oder (?:aus )?(?:${T})$`).test(t)) return fact('aus', `Ich komme aus ${N.aus}.`)
  for (const [re, what, need] of ASK) {
    const m = re.exec(t); if (!m) continue
    if (need === '?' && !q) return slip('That tells them. To ask, start with the other word.')
    if (what === 'from') { if (/^wo /.test(t) && !m.groups?.her) { if (/^wo bist/.test(t)) return { as: 'here', de: 'Hier.', en: 'Here.' }; continue } if (/^woher /.test(t) && m.groups?.her) continue; return fact('aus', `Ich komme aus ${N.aus}.`) }
    if (what === 'aus') { const a = TOWN(m.groups.a), b = m.groups.b && TOWN(m.groups.b); return fact('aus', b ? `Aus ${N.aus}.` : yes(a === N.aus, `ich komme aus ${N.aus}.`, `ich komme aus ${N.aus}.`)) }
    if (what === 'wach') return fact('müde', N.müde ? 'Nein, ich bin müde.' : `${not ? 'Doch' : 'Ja'}. Ich bin nicht müde.`)
    return fact(what, yes(N[what], `ich bin ${what}.`, `ich bin nicht ${what}.`))
  }
  // Any other place they can answer too, and the answer tells you the town. Nobody says no to a place the app doesn't know
  const place = new RegExp(`^(?:kommst|bist) du ${LITTLE}aus (?!(?:in|von|från|ifrån|neu|müde|muede|mude)\\b)((?:[^ ]+ ?){1,3})$`).exec(t)?.[1]
  if (place) return fact('aus', /^(?:der )?(?:brd|deutschland)$/.test(place) ? `${not ? 'Doch' : 'Ja'}, aus ${N.aus}.` : place.split(' ').some((x) => close(x, plain(N.aus))) ? `${not ? 'Doch' : 'Ja'}, ich komme aus ${N.aus}.` : `Ich komme aus ${N.aus}.`)
  const names = h.names.map(plain), called = /^(?:Bist|bist|Heißt|heißt|Heisst|heisst) du (?:die |der )?\p{Lu}[\p{L}]+\s*\??$/u.test(last) && !new RegExp(`neu|müde|${T}`, 'i').test(last)
  // After *Bist du* a capital can be any word, so only names we know are taken for one
  const known = [...h.names, ...EVENING.flat(), ...Object.keys(IDLE), 'Mila', 'Kemal', 'Paul', 'Renate', 'Robin', 'Anna'].map(plain), isName = /^hei/i.test(last) || known.includes(t.split(' ').at(-1))
  const hi = /^(?:hallo|hi|hey|hej|moin|guten tag|guten abend|guten morgen) (\p{L}+)$/u.exec(bare)?.[1]
  if (hi && !/^(?:hallo|du|ihr)$/.test(hi)) return { as: 'polite', de: open && known.includes(hi) && hi !== plain(who) ? `Nein, ich bin ${who}.` : 'Hallo.', en: open && hi !== plain(who) ? '' : 'Hello.' }
  if ((called && isName) || /^(?:wie heißt du|wie heisst du|wie heist du|wer bist du|wer ist da|wie ist dein name|was ist dein name)$/.test(t) || names.some((n) => [`bist du ${n}`, `heißt du ${n}`, `heisst du ${n}`, `du bist ${n}`, n].includes(t))) return name(t)
  if (/^(?:wo wohnst du|(?:wohnst|bist) du (?:hier|hier oben|oben|unten|in köln|ganz oben|ganz unten|im (?:ersten|zweiten) stock))$/.test(t)) return { as: 'here', de: /^wo /.test(t) ? 'Hier.' : /^bist/.test(t) ? 'Ich bin hier.' : 'Ich wohne hier.', en: /^wo /.test(t) ? 'Here.' : /^bist/.test(t) ? 'I\'m here.' : 'I live here.' }
  if (/^(?:wie geht'?s|wie geht es dir|wie geht's dir|wie gehts|geht's gut)(?: heute| heute abend| so)?$/.test(t)) return { as: 'polite', de: 'Gut. Und dir?', en: 'Good. And you?' }
  if (/^(?:auch |sehr |ganz )?gut(?: danke)?$/.test(plain(last)) || /^(?:mir |es )?(?:geht's |geht es )?(?:mir )?(?:auch )?gut(?: danke)?$/.test(plain(last))) return { as: 'polite', de: 'Schön.', en: 'Nice.' }
  const you = plain(text)
  if (/^(?:mir geht'?s |mir geht es |es geht mir )?(?:auch |sehr |ganz )?gut(?: danke)? und (?:dir|du)$/.test(you) || /^danke (?:auch |sehr )?gut und dir$/.test(you)) return { as: 'polite', de: 'Auch gut, danke.', en: 'Good too, thanks.' }
  if (/^(?:mir geht'?s |mir geht es |es geht mir )?(?:nicht (?:so )?gut|schlecht|es geht|geht so|so lala)(?: danke)?(?: und (?:dir|du))?$/.test(you)) return { as: 'polite', de: 'Oh.', en: '' }
  if (/^(?:danke |ja |ok |okay )*(?:gute nacht|schlaf gut|schlaf schön|bis morgen|tschüss|tschüs|auf wiedersehen|bis bald)(?: \p{L}+)?$/u.test(bare)) return { as: 'polite', ...(/tsch|wiedersehen|bald/.test(bare) ? { de: 'Tschüss!', en: 'Bye!' } : { de: 'Gute Nacht!', en: 'Good night!' }) }
  if (/^(?:danke|danke schön|vielen dank)$/.test(bare)) return { as: 'polite', de: 'Bitte.', en: 'You\'re welcome.' }
  if (/^(?:hallo|guten tag|guten abend|guten morgen|hi|hey|hej|hejsan|moin|moin moin|hallo hallo)$/.test(bare)) return { as: 'polite', de: 'Hallo.', en: 'Hello.' }
  if (/^bist du ein hund$/.test(t)) return { as: 'polite', de: 'Wuff.', en: 'Woof.' }
  // Before the shutters are up, *warum* gives nothing away
  if (/^(?:warum|wieso|weshalb)\b/.test(t)) {
    const k = not ? '' : /neu/.test(t) ? 'neu' : /müde|muede|mude/.test(t) ? 'müde' : '', next = h.home && h.names.find((n) => Math.abs(h.home[n] - h.home[who]) === 1 && !h.notes[n].müde), she = EVENING[1].includes(who)
    return { as: 'polite', ...(!open || !k ? { de: 'Warum nicht?', en: 'Why not?' } : !N[k] ? { de: `Ich bin nicht ${k}.`, en: '' } : k === 'neu' ? { de: 'Das frage ich mich auch.', en: 'I ask myself that too.' } : next ? { de: `Mein${she ? 'e Nachbarin' : ' Nachbar'} ist nicht müde.`, en: 'My neighbour isn\'t tired.' } : { de: 'Warum nicht?', en: 'Why not?' }) }
  }
  if (/^(?:sind sie|kommen sie|woher kommen sie|wie heißen sie|wo kommen sie)\b/.test(t)) return slip('That\'s right to somebody you don\'t know. In this house everybody says *du*.', true)
  for (const [re, hint] of SLIPS) if (re.test(t)) return slip(hint)
  if (TELLS.test(t) && !q) return slip('That tells them. To ask, start with the other word.')
  if (/^(?:ich|i am|i'm|jag)\b/.test(t)) { const bad = WRONG.find(([re]) => re.test(t)), m = mend(t, text, me); return bad ? slip(bad[1], false, m && `${m} Und du?`) : slip('That\'s about you. Ask about them, or put *Und du?* after it.', true) }
  // One letter off in something they'd understand
  const J = judge({ k: 'reply', do: '', about: 'you', ok: CANON }, t, { lesson: WORDS, tries: 0 })
  if (J.as === 'near') return { ...reply(h, who, J.was, { asked: log, said, open }), near: J.was }
  if (J.as === 'slip' && /^(?:One letter|Two letters) /.test(J.say)) return slip(J.say)
  return /\b(?:du|dir|dich|dein|deine)\b/.test(t) ? { as: 'other', de: 'Das sage ich nicht.', en: 'I\'m not telling you.' } : { as: 'other', de: 'Das weiß ich nicht.', en: 'I don\'t know.' }
  function slip(hint, right = false, show = '') { return { as: 'slip', de: 'Wie bitte?', en: 'Sorry?', hint, right: right || show === null ? '' : show || near(lead(whole)) } }
}
const CANON = ['Bist du neu?', 'Bist du müde?', 'Woher kommst du?', 'Wo kommst du her?', ...TOWNS.map((t) => `Kommst du aus ${t}?`)]
const WORDS = { new: ['bist', 'du', 'neu', 'müde', 'woher', 'kommst', 'wo', 'her', 'aus', 'nicht', 'ich', 'bin', ...TOWNS], know: ['ja', 'nein', 'hallo'], names: [] }
/** What they probably wanted to ask, when it went wrong twice */
const near = (t) => (/m[uüöy]|tr[öo]tt|tired/.test(t) ? 'Bist du müde?' : /ne|noi|ny|nu/.test(t) && /du|you/.test(t) && !/k[oö]/.test(t) ? 'Bist du neu?' : new RegExp(T).test(t) ? `Kommst du aus ${TOWN(new RegExp(T).exec(t)[0])}?` : /^woher/.test(t) ? 'Woher kommst du?' : /kom|wo|aus|var|where/.test(t) ? 'Wo kommst du her?' : 'Bist du neu?')
/** The cards a question belongs to, for review. Only words the course has taught by then */
export const cards = (de) => [[/\bbist du\b/i, 'Bist du'], [/\bneu\b/i, 'neu'], [/\bmüde\b/i, 'müde'], [/\bich bin\b/i, 'Ich bin'], [/\bund du\b/i, 'Und du?'], [/\bnicht\b/i, 'nicht'], [/\bkomm(?:st|e)\b/i, 'kommen'], [/\baus\b/i, 'aus'], [/\bwo(?:her)? kommst\b/i, 'Wo kommst du her?'], [/\boben\b/i, 'oben'], [/\bunten\b/i, 'unten']].filter(([re]) => re.test(de)).map(([, w]) => w)
/** What is on a note, in English, so that the German is yours. short: for the smallest screens */
export const note = (N, h, short = false) => [h.names.some((x) => h.notes[x].aus !== N.aus) && (short ? N.aus : `from ${N.aus}`), h.names.some((x) => h.notes[x].neu !== N.neu) && (N.neu ? 'new' : 'not new'), h.names.some((x) => h.notes[x].müde !== N.müde) && (N.müde ? 'tired' : 'not tired')].filter(Boolean)
