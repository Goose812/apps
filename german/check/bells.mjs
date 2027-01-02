// Tries the doorbells: node german/check/bells.mjs. Makes thousands of houses, plays them in stupid ways, and puts questions to the windows
//   --sets prints which evenings are good, for DEALS in docs/german/next/bells.js
import { house, LEVELS, fitting, against, sign, DEALS, worst, perms, reply, says, mine, cards } from '../../docs/german/next/bells.js'
const ORDERS = perms([4, 2, 1])
/** Asking by rote: one thing at every window from the top until it's settled, then the next, and then a guess and one ring. How often that wins here */
const rote = (set, home, order) => { let left = perms(set), k = 0; for (const b of order) for (let w = 3; w >= 0; w--) { if (k >= 5 || new Set(left.map((p) => p[w] & b)).size < 2) continue; k++; left = left.filter((p) => (p[w] & b) === (home[w] & b)) } return 1 / left.length }
if (process.argv.includes('--sets')) {
  // Three from one town and one from the other, five questions enough, and at least two orders that aren't. Where it's only the two that begin with the town, it's left out: then everybody would begin with something else
  const out = []
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) for (let d = c + 1; d < 8; d++) {
    const s = [a, b, c, d], all = perms(s); if (![1, 3].includes(s.filter((x) => x & 4).length) || [2, 1].some((x) => new Set(s.map((v) => v & x)).size < 2) || worst(all) > 5) continue
    for (const p of all) { const f = ORDERS.filter((o) => rote(s, p, o) < 1); if (f.length > 2 || (f.length === 2 && f.some((o) => o[0] !== 4))) out.push(`${s.join('')}:${p.join('')}`) }
  }
  console.log(out.sort().join(' ')); process.exit(0)
}
let bad = 0; const no = (...x) => { bad++; if (bad < 40) console.log(...x) }
for (const level of [1, 2, 3]) {
  const seen = [], N = 600; let again = 0
  for (let seed = 1; seed <= N; seed++) LEVELS[level].houses.forEach((_, n) => {
    const h = house(level, n, seed, seen.slice(-60)), s = sign(h); if (seen.slice(-60).includes(s)) again++; seen.push(s)
    if (level !== 2) { if (fitting(h.names, h.clues).length !== 1) no('not one answer', h); for (const p of fitting(h.names, [])) if (h.names.some((x) => p[x] !== h.home[x]) && !against(h, p)) no('nothing speaks against', h, p) }
    if (!h.clues.some((c) => c.no) && level !== 2) no('no nicht', h)
  })
  console.log(`level ${level}: ${seen.length} houses, ${new Set(seen).size} different, ${again} the same within twenty rounds`)
}
// Asking in the same order every evening, or only the first question on the list, and then ringing
for (const o of ORDERS) { const w = DEALS.reduce((a, [s, p]) => a + rote(s, p, o), 0) / DEALS.length; console.log(`level 2, always ${o.map((b) => ({ 4: 'town', 2: 'new', 1: 'tired' }[b])).join(', ')}: wins ${Math.round(w * 100)}%`); if (w > .85) no('asking in the same order wins too often', o) }
for (const [s] of DEALS) if (worst(perms(s)) > 5) no('five questions aren\'t enough', s)
const copied = DEALS.reduce((a, [s, p]) => a + 1 / perms(s).filter((q) => [3, 2, 1].every((w) => (q[w] & 4) === (p[w] & 4))).length, 0) / DEALS.length
// Ringing without reading: twice per house, or once in the evening
const blind = { 1: 1 / 6 * 1 / 24 * 1 / 24 * 8, 2: 1 / 24, 3: (2 / 24) ** 2 }
for (const [l, p] of Object.entries(blind)) console.log(`level ${l}: ringing without reading wins ${(p * 100).toFixed(1)}%`)
console.log(`level 2: one copied question at three windows wins ${(copied * 100).toFixed(0)}%`)
// Questions. [what you write, what it must be]
const H = { names: ['Jan', 'Ali', 'Tim', 'Max'], notes: { Jan: { aus: 'Köln', neu: true, müde: false } } }
const TRY = [
  ['Bist du neu?', 'neu'], ['bist du neu', 'neu'], ['Hallo! Bist du neu hier?', 'neu'], ['Bist du auch neu?', 'neu'], ['Bist du nicht neu?', 'neu'], ['Du bist neu?', 'neu'], ['Ich bin neu. Und du?', 'neu'], ['Und du? Bist du neu?', 'neu'], ['Entschuldigung, bist du neu?', 'neu'],
  ['Bist du müde?', 'müde'], ['Bist du mude?', 'müde'], ['Bist du immer noch müde?', 'müde'], ['Bist du heute müde?', 'müde'], ['Bist du wach?', 'müde'], ['Ich bin müde. Und du?', 'müde'],
  ['Woher kommst du?', 'aus'], ['Wo kommst du her?', 'aus'], ['Woher kommst du denn?', 'aus'], ['Kommst du aus Köln?', 'aus'], ['Bist du aus Hamburg?', 'aus'], ['Kommst du aus Koeln?', 'aus'], ['Kommst du aus Köln oder aus Hamburg?', 'aus'], ['Kommst du aus Köln oder Hamburg?', 'aus'], ['Ich komme aus Schweden. Und du?', 'aus'], ['Du kommst aus Köln?', 'aus'], ['Guten Abend! Kommst du aus Bonn?', 'aus'], ['Wo bist du her?', 'aus'], ['Kommst du auch aus Hamburg?', 'aus'], ['Kommst du nicht aus Köln?', 'aus'],
  ['Wie heißt du?', 'name'], ['Bist du Jan?', 'name'], ['Wer bist du?', 'name'], ['Heißt du Tim?', 'name'], ['Jan?', 'name'], ['Wo wohnst du?', 'here'], ['Wohnst du hier?', 'here'], ['Wo bist du?', 'here'], ['Wie geht\'s?', 'polite'], ['Wie geht es dir?', 'polite'], ['Hallo?', 'polite'], ['Bist du ein Hund?', 'polite'],
  ['Magst du Kaffee?', 'other'], ['Bist du krank?', 'other'], ['Hast du einen Hund?', 'other'], ['Wie alt bist du?', 'other'], ['Lernst du Deutsch?', 'other'], ['Ist Jan neu?', 'other'], ['Kommst du aus Schweden?', 'aus'], ['Bist du aus Deutschland?', 'aus'], ['Du, bist du neu?', 'neu'], ['Was machst du?', 'other'],
  ['Bin du neu?', 'slip'], ['Du bist neu', 'slip'], ['Ist du neu?', 'slip'], ['Bist du nue?', 'slip'], ['Bist du trött?', 'slip'], ['Kommt du aus Köln?', 'slip'], ['Komme du aus Köln?', 'slip'], ['Kommst du von Köln?', 'slip'], ['Kommst du Köln?', 'slip'], ['Wo kommst du aus?', 'slip'], ['Wo kommst du?', 'slip'], ['Wohin kommst du?', 'slip'], ['Neu du?', 'slip'], ['Sind Sie neu?', 'slip'], ['Kommen Sie aus Köln?', 'slip'], ['Du kommst aus Köln', 'slip'], ['Bist ich neu?', 'slip'], ['Kommst du aus Kölnn?', 'aus'],
  ['Bist du müde oder nicht?', 'müde'], ['Müde?', 'müde'], ['Neu?', 'neu'], ['Aus Köln?', 'aus'], ['Bist du müde heute?', 'müde'], ['Bist du gar nicht müde?', 'müde'], ['Aus welcher Stadt bist du?', 'aus'], ['Kommst du ursprünglich aus Köln?', 'aus'], ['Von wo kommst du?', 'aus'], ['Woher kommst du, Jan?', 'aus'], ['Du bist neu, nicht wahr?', 'neu'], ['Bist du neu oder nicht?', 'neu'], ['Kommst du aus Köln, Jan?', 'aus'],
  ['Ich bin neu hier. Und du?', 'neu'], ['Ich bin neu. Bist du auch neu?', 'neu'], ['Ich bin Robin. Woher kommst du?', 'aus'], ['Ich komme aus Schweden. Woher kommst du?', 'aus'], ['Und du? Woher kommst du?', 'aus'], ['Ich bin Robin. Und du?', 'name'], ['Heißt du Anna?', 'name'], ['Bist du Anna?', 'name'], ['Ich bin nicht müde, und du?', 'müde'],
  ['Und du?', 'slip'], ['Ich bin neu.', 'slip'], ['Bist müde?', 'slip'], ['Kommst aus Köln?', 'slip'], ['Are you tired?', 'slip'], ['Är du neu?', 'slip'], ['Woher bist du aus?', 'slip'], ['Wo kommst du von?', 'slip'], ['Woher kommst du von?', 'slip'], ['Var kommst du her?', 'slip'], ['Bist du ny hier?', 'slip'], ['Bist du nicht trött?', 'slip'], ['Kommst du auch von Köln?', 'slip'], ['Woher kommt du?', 'slip'],
  ['Bist du oben?', 'here'], ['Wohnst du oben?', 'here'], ['Danke!', 'polite'], ['Gut, danke.', 'polite'], ['Auch gut.', 'polite'], ['Warum bist du hier?', 'polite'], ['Warum?', 'polite'],
  // What the second review found
  ['Ich bin trött. Und du?', 'slip'], ['Ich bin ny. Und du?', 'slip'], ['Ich bin müd. Und du?', 'slip'], ['Ich bist müde. Und du?', 'slip'], ['Ich komme von Schweden. Und du?', 'slip'], ['Ich bin Schwede. Und du?', 'slip'], ['Ich komme nicht aus Köln. Und du?', 'aus'],
  ['Ich bin aus Schweden, und woher kommst du?', 'aus'], ['Ich bin neu, bist du auch neu?', 'neu'], ['Ich bin müde und bist du müde?', 'müde'], ['Bist du echt müde?', 'müde'], ['Bist du wieder müde?', 'müde'], ['Bist du zufällig aus Köln?', 'aus'], ['Woher genau kommst du?', 'aus'], ['Woher kommst du genau?', 'aus'], ['Wo genau kommst du her?', 'aus'], ['Bist du neu in diesem Haus?', 'neu'], ['Hallo Jan, bist du müde?', 'müde'], ['Hallo Jan bist du müde?', 'müde'], ['Ich bin müde. Du auch?', 'müde'], ['Noch wach?', 'müde'],
  ['Woher kommst du her?', 'slip'], ['Kommst du aus in Köln?', 'slip'], ['Bist du aus neu?', 'slip'], ['Bist neu du?', 'slip'], ['Bist dü neu?', 'slip'], ['Bist du Köln?', 'slip'], ['Wo kommst du från?', 'slip'], ['Kommst du ifrån Köln?', 'slip'], ['Bist du inte neu?', 'slip'], ['Wo bist du aus?', 'slip'], ['Seid du neu?', 'slip'], ['Hast du müde?', 'slip'], ['Bist du neu und müde?', 'slip'], ['Bist du neu oder müde?', 'slip'], ['Bist du neu und bist du müde?', 'slip'], ['Kommst du her?', 'slip'], ['Woher du kommst?', 'slip'], ['Bist du möde?', 'slip'], ['Bist du myde?', 'slip'],
  ['Gut, danke. Und dir?', 'polite'], ['Nicht so gut.', 'polite'], ['Es geht.', 'polite'], ['Gute Nacht!', 'polite'], ['Hast du Hunger?', 'other'],
]
// What it should be, when it went wrong twice
const RIGHT = [['Bist du möde?', 'Bist du müde?'], ['Bist du myde?', 'Bist du müde?'], ['Ich bin trött. Und du?', 'Ich bin müde. Und du?'], ['Ich komme von Schweden. Und du?', 'Ich komme aus Schweden. Und du?'], ['Bist du nue?', 'Bist du neu?'], ['Bist du Köln?', 'Kommst du aus Köln?']]
// The words of the answer, not only its kind. Jan is from Köln, new, and not tired. Lisa is the other way round in everything
const LISA = { names: ['Lisa'], notes: { Lisa: { aus: 'Bonn', neu: false, müde: true } } }
const SAYS = [
  ['Kommst du aus Köln oder nicht?', 'Ja, ich komme aus Köln.', 'Ich komme aus Bonn.'], ['Kommst du aus Köln, Jan?', 'Ja, ich komme aus Köln.'], ['Kommst du aus Cologne?', 'Ja, ich komme aus Köln.'], ['Kommst du aus Kölnn?', 'Ja, ich komme aus Köln.'], ['Kommst du aus dem Rheinland?', 'Ich komme aus Köln.'], ['Kommst du aus Europa?', 'Ich komme aus Köln.'], ['Kommst du nicht aus Deutschland?', 'Doch, aus Köln.'], ['Kommst du aus Berlin?', 'Nein, ich komme aus Köln.', 'Nein, ich komme aus Bonn.'],
  ['Bist du nicht wach?', 'Doch. Ich bin nicht müde.', 'Nein, ich bin müde.'], ['Ich bin nicht neu. Und du?', 'Ich bin neu.', 'Ich auch nicht.'], ['Ich bin neu. Und du?', 'Ich auch.', 'Ich nicht.'], ['Ich bin müde. Und du?', 'Ich nicht.', 'Ich auch.'], ['Ich komme aus Schweden. Und du?', 'Ich komme aus Köln.', 'Ich komme aus Bonn.'], ['Bist du nicht neu?', 'Doch, ich bin neu.', 'Nein, ich bin nicht neu.'],
]
for (const [t, a, b] of SAYS) for (const [h, w, want] of [[H, 'Jan', a], [LISA, 'Lisa', b]]) if (want) { const r = reply(h, w, t); if (r.de !== want && !(t.includes('Köln') && w === 'Lisa' && r.de === `Nein, ${want[0].toLowerCase()}${want.slice(1)}`)) no(`"${t}" gives ${w}: ${r.de}, and should be ${want}`) }
// What you said about yourself, as the stairs tell it
for (const [t, want] of [['Nein, ich komme nicht aus Köln.', 'you\'re not from Köln'], ['Ich bin nicht so müde.', 'you\'re not so tired'], ['Ich komme aus der Schweiz.', ''], ['Ich komme aus Schweden.', 'you\'re from Schweden'], ['Ich bin neu.', 'you\'re new'], ['Ich auch.', '']]) if (mine(t) !== want) no(`"${t}" is told as: ${mine(t)}`)
// Every word that goes to review is one the course has
{ const U = JSON.stringify((await import('../phases/1.7/unit1.mjs')).default); for (const w of new Set(['Bist du neu?', 'Ich bin müde. Und du?', 'Wo kommst du her?', 'Kommst du aus Köln?', 'nicht oben', 'unten'].flatMap(cards))) if (!U.includes(`"${w}"`) && !U.includes(`"${w}?"`) && !U.toLowerCase().includes(`"${w.toLowerCase()}"`)) no(`"${w}" would go to review, and the course doesn't have it`) }
// The second evening: one of them won't answer a sentence that's been used
{ const h = { ...H, fussy: 'Jan', notes: { ...H.notes, Ali: { aus: 'Bonn', neu: false, müde: true } } }; if (reply(h, 'Jan', 'Bist du neu?', { said: ['Bist du neu?'] }).as !== 'again' || reply(h, 'Jan', 'Bist du auch neu?', { said: ['Bist du neu?'] }).as !== 'fact' || reply(h, 'Ali', 'Bist du neu?', { said: ['Bist du neu?'] }).as !== 'fact') no('the fussy one') }
const PROMPTS = [['Ich komme auch aus Köln.', 'mine'], ['Nein, ich komme nicht aus Köln.', 'mine'], ['Ich komme ursprünglich aus Schweden.', 'mine'], ['Ich komme hier aus Köln.', 'mine'], ['Ich komme auch Köln', 'slip', 'Ich komme auch aus Köln.'], ['Ich auch.', 'mine'], ['Ich auch nicht.', 'mine'], ['Ich nicht.', 'mine'], ['Müde.', 'mine'], ['Auch müde', 'mine'], ['Ja, müde', 'mine'], ['Ein bisschen müde.', 'mine'], ['Aus Schweden', 'mine'], ['Ja, ich bin neu. Und du?', 'mine'], ['Ich heiße Robin.', 'mine'], ['Ich bin nicht so müde', 'mine'], ['Ich komme von Schweden', 'slip', 'Ich komme aus Schweden.'], ['Ich komme Schweden', 'slip', 'Ich komme aus Schweden.'], ['Ich bin tired', 'slip', 'Ich bin müde.'], ['Ich ben müde', 'slip', 'Ich bin müde.'], ['Ich bin ny', 'slip', 'Ich bin neu.'], ['Ich bist neu.', 'slip', 'Ich bin neu.'], ['Ich kommst aus Schweden.', 'slip', 'Ich komme aus Schweden.'], ['Ich bin glücklich', 'mine']]
for (const [t, want, right] of PROMPTS) { const r = reply(H, 'Jan', t, { back: true, asked: ['neu'] }); if (r.as !== want || (right && r.right !== right)) no(`answering back "${t}" gives ${r.as} ${r.right ?? ''}`) }
for (const [t, want] of RIGHT) { const r = reply(H, 'Jan', t); if (r.right !== want) no(`"${t}" twice shows: ${r.right}`) }
// The one who won't hear a sentence twice must cope with all of them too, and a greeting isn't another sentence
for (const said of [[], ['Bist du neu?', 'Ich bin müde. Und du?']]) for (const [t] of [...TRY, ...SAYS]) for (const back of [false, true]) { const r = reply({ ...H, fussy: 'Jan' }, 'Jan', t, { said, back }); if (!r?.de) no(`"${t}" gives nothing at the fussy one`); if (/aus .*\baus /.test(r.right ?? '') && !/oder/.test(r.right)) no(`"${t}" is mended to: ${r.right}`) }
if (reply({ ...H, fussy: 'Jan' }, 'Jan', 'Hallo, bist du neu, bitte?', { said: ['Bist du neu?'] }).as !== 'again') no('a greeting gets past the fussy one')
// Nobody gives anything away by being asked why
for (const t of ['Warum?', 'Warum bist du müde?', 'Warum bist du neu?']) if (new Set([reply(H, 'Jan', t).de, reply(LISA, 'Lisa', t).de]).size > 1) no(`"${t}" tells them apart`)
for (const [t, want] of TRY) { const r = reply(H, 'Jan', t), got = ['fact', 'asked'].includes(r.as) ? r.k : r.as; if (got !== want) no(`"${t}" gives ${got}, and should be ${want}`, JSON.stringify(r)); else if (process.argv.includes('--show')) console.log(`${t} → ${r.de} ${r.hint ?? ''} ${r.right ?? ''}`) }
for (const [t, want] of [['Ja, ich bin neu.', 'mine'], ['Ich komme aus Schweden.', 'mine'], ['Nein, ich bin nicht müde', 'mine'], ['Ja', 'mine'], ['Ich bist neu', 'slip'], ['Bist du neu?', 'neu']]) { const r = reply(H, 'Jan', t, { back: true }), got = r.k ?? r.as; if (got !== want) no(`answering back "${t}" gives ${got}`) }
if (process.argv.includes('--show')) for (const l of [1, 3]) for (let n = 0; n < LEVELS[l].houses.length; n++) for (const s of [3, 4]) { const h = house(l, n, s); console.log(l, n, JSON.stringify(h.home), Object.entries(h.line).map(([a, b]) => `${a}: ${b.de}`).join(' · ')) }
{ const r = reply({ ...H, notes: { Jan: H.notes.Jan, Ali: { aus: 'Hamburg', neu: true, müde: true } } }, 'Jan', 'Bist du neu?'); if (r.as !== 'same') no('what is true of all of them cost a question') }
console.log(bad ? `${bad} things wrong` : 'every house has one answer, and every question gets what it should'); process.exit(bad ? 1 : 0)
