// The pieces of grammar, in the order they are taught, and every sentence that may come too early.
// node german/phases/1.3/grammar.mjs checks and writes grammar.md
// label: sv = like Swedish, en = like English, both, new. needs: what must be taught before. back: units where it is needed again.
import { readFileSync, writeFileSync } from 'node:fs'
const P = [
  [1, 'question', 'Asking by putting the verb first, no "do"', 'sv', 'Kommst du aus Schweden?', [], [2, 3, 4]],
  [1, 'endings1', 'ich -e, du -st. After ß, s and z only -t: du heißt', 'new', 'Ich wohne hier. Wo wohnst du?', [], [2, 3, 4, 5]],
  [1, 'sein', 'bin, bist, ist', 'en', 'Ich bin neu. Bist du neu?', [], [2, 3, 6, 7]],
  [1, 'nicht1', 'nicht after bin, bist, ist', 'sv', 'Ich bin nicht müde.', ['sein'], [2, 3, 5]],
  [2, 'nicht15', 'nicht last, after a verb that stands alone. Before a place', 'sv', 'Ich weiß nicht. Ich trinke nicht. Ich wohne nicht hier.', ['nicht1', 'endings1'], [3, 4, 5]],
  [2, 'letters', 'The names of the letters. W sounds like Swedish V, O like Swedish Å', 'new-letters', 'Ich buchstabiere: K, W, O.', [], [3, 4, 8]],
  [2, 'names', 'The -s on a name. After s, ß, x and z only an apostrophe', 'sv', 'Das ist Renates Kaffee. Das ist Pütz\' Kürbis.', [], [3, 6]],
  [2, 'gender', 'der, die, das and ein, eine', 'new', 'Das ist ein Hund. Der Hund ist alt.', [], [3, 4, 8, 9]],
  [2, 'endings2', 'er/sie/es -t, like English -s. Things too: der Kaffee is er, die Milch sie, das Brot es. wir/sie -en, and sind. du arbeitest, er arbeitet', 'en', 'Sie wohnt hier. Der Kaffee? Er ist heiß. Wir essen jetzt.', ['endings1', 'sein'], [3, 4, 5]],
  [2, 'vowel', 'Some verbs change their vowel after du and er/sie', 'new', 'Ich esse, du isst. Ich spreche, sie spricht. Ich fahre, er fährt.', ['endings2'], [3, 4, 5, 9]],
  [2, 'haben', 'haben', 'en', 'Hast du Geschwister?', ['endings2'], [3, 6]],
  [2, 'mein', 'mein, dein', 'sv', 'Das ist meine Schwester.', ['gender'], [3, 4, 6]],
  [3, 'den', 'den, einen, keinen: the one something is done to', 'new', 'Ich nehme den. Ich habe keinen Besen.', ['gender', 'haben'], [4, 5, 6, 8]],
  [3, 'Sie', 'Sie -en and Ihr, to strangers, also when you tell them what to do', 'new', 'Haben Sie Brötchen? Ist das Ihr Paket? Warten Sie!', ['endings2', 'mein'], [5, 7, 8]],
  [3, 'plural', 'More than one: der, die and das all become die, also for the one something is done to', 'sv', 'ein Fuß, zwei Füße. Die Füße sind nass.', ['gender'], [4, 7, 8]],
  [3, 'welcher', 'welcher, dieser: the endings of der', 'new-small', 'Welche Größe? Diesen Schuh, bitte.', ['den'], [4, 7]],
  [3, 'moechte', 'möchte with a thing, or with one verb', 'en', 'Ich möchte einen Kaffee. Wir möchten zahlen.', ['den'], [4, 5]],
  [4, 'time-first', 'Time first, or something else, and then the verb', 'sv-hard', 'Am Samstag* komme ich.', ['endings2'], [5, 6, 7]],
  [4, 'loose', 'Loose parts of verbs go last', 'new', 'Kommst du mit? Ich rufe um sechs an.', ['time-first'], [5, 7, 8]],
  [4, 'ihr', 'ihr -t, when you talk to more than one. euer', 'new', 'Wo seid ihr? Habt ihr Hunger?', ['endings2'], [5, 6, 9, 10]],
  [4, 'es-gibt', 'es gibt', 'sv', 'Es gibt einen Kuchen.', ['den'], [5, 8]],
  [5, 'modal', 'kann, muss, darf, will, möchte, and the other verb last', 'new', 'Ich muss um sechs aufstehen. Kann ich helfen?', ['moechte', 'loose'], [6, 7, 8, 10]],
  [5, 'nicht2', 'nicht comes after the thing and before a verb at the end. Before gern, and still before a place. With ein or no article it stays kein', 'new', 'Ich gieße den Kürbis nicht. Ich wohne nicht in Köln. Das esse ich nicht gern.', ['nicht1', 'den'], [6, 7, 10]],
  [5, 'mustnt', 'muss nicht = behöver inte, darf nicht = får inte', 'new', 'Sie müssen den Kürbis nicht gießen.', ['modal', 'nicht2'], [7, 8, 10]],
  [5, 'ihn', 'mich, dich, and ihn, sie, es, for things too. After für and ohne as well', 'sv', 'Der Kürbis? Ich gieße ihn. Das ist für mich.', ['den'], [6, 7, 9, 10]],
  [6, 'perfect', 'Telling what happened: habe … gemacht', 'new', 'Ich habe ihn nicht gegossen. Ich habe angerufen.', ['haben', 'nicht2', 'ihn', 'loose'], [7, 8, 9, 10]],
  [6, 'war', 'war, hatte', 'both', 'Ich war müde. Es war heiß.', ['sein', 'haben'], [7, 9, 10]],
  [6, 'sein-ihr', 'sein, ihr, unser', 'en', 'Das ist sein Kürbis. Das ist ihr Baum.', ['mein'], [7, 9]],
  [7, 'bin-gefallen', 'bin gefallen: getting somewhere yourself, or changing, takes sein, and so does bleiben. Moving a thing takes haben', 'new', 'Er ist gefallen. Ich bin geblieben.', ['perfect'], [8, 9, 10]],
  [7, 'soll', 'soll: somebody else has told you to. Never for your own plans', 'half', 'Ich soll viel gehen.', ['modal'], [8, 9]],
  [7, 'order', 'Komm! Nimm! Telling a friend what to do', 'sv', 'Warte! Nimm die Leiter!', ['vowel', 'loose'], [9, 10]],
  [7, 'mit-dem', 'mit, bei, von, zu, seit, and then dem or der, einem or einer. What is still going on stays in the present with seit', 'new', 'Er wartet seit einer Woche. Das gehört zur Leiter.', ['gender'], [8, 9, 10]],
  [8, 'im', 'Where something is: im, in der, am, auf dem. aus and nach take the same form', 'new', 'Der Zettel liegt auf dem Tisch. Das Bad ist im Keller.', ['mit-dem'], [9, 10]],
  [8, 'more', 'größer als, höchstens', 'both', 'Garten 17 ist größer als Garten 18.', ['sein'], [9, 10]],
  [9, 'mir', 'mir, dir, ihm, ihr, uns, euch, ihnen, Ihnen, also after mit, bei, von, zu', 'new', 'Der Kürbis gehört mir nicht. Hilfst du mir?', ['ihn', 'mit-dem'], [10]],
  [9, 'wem', 'wer, wen, wem', 'en', 'Wem gehört das?', ['mir', 'den'], [10]],
  [10, 'ins', 'Where something goes: ins, in die, ans, auf den', 'new', 'Ich stelle den Zwerg ans Tor. Er steht am Tor.', ['im', 'den'], []],
  [10, 'also', 'also for "that is why", and then the verb', 'sv', 'Also machen wir zwei Gärten.', ['time-first'], []],
]
// Said before it is taught: learned whole
const WHOLE = {
  1: ['Freut mich!', "Wie geht's?", 'Und dir?', 'Und Ihnen?', 'Wie geht es Ihnen?', 'Das habe ich nicht verstanden.', 'Ich möchte üben.', 'Guten Tag!', 'Setz dich!', 'Komm rein!', 'Das ist für euch.', 'Soll ich …?', 'die Schuhe', 'Ist hier noch frei?', 'wo ist die Toilette?', 'ein Freund von', 'eine Freundin von', 'ein bisschen', 'Der Dom ist nicht fertig.', 'Eine Woche.', 'Am Montag.', 'Du sprichst ja Deutsch!', 'Wo kommst du her?', 'im ersten Stock'],
  2: ['Ja, einen Bruder.', 'Guten Morgen!', 'Gute Nacht!', 'Guten Appetit!', 'Hast du einen Hund?', 'Danke für die Einladung', 'Es war sehr schön.', 'Hast du gut geschlafen?', 'Kann ich …?', 'Ich muss langsam los.', 'bei …', 'Was machen wir heute?'],
  3: ['Vielen Dank!', 'Schöne Wohnung!', 'Ich hätte gern …', 'Können wir bitte die Karte haben?', 'Wo muss ich raus?', 'zum Dom', 'mit der Achtzehn', 'Mit Karte', 'Das gefällt mir.', 'im Mai', 'Haben Sie das auch in Blau?', 'Hast du das selbst gemacht?', 'Bitte machen Sie den Weg frei.', 'Sie haben ein Paket für mich'],
  4: ['Tut mir leid!', 'Um wie viel Uhr?', 'Alles Gute zum Geburtstag!', 'Das ist für dich.', 'Was kann ich mitbringen?', 'Ich kann leider nicht', 'Da kann ich leider nicht', 'da kann ich', 'Von welchem Gleis?', 'am Samstag', 'am Freitag', 'haben Sie das verstanden?', 'allergisch gegen', 'ins Kino', 'in die Stadt', 'in den Garten', 'nach Hause', 'nach Köln', 'zehn Minuten später', 'am zwanzigsten Juni'],
  5: ['Gute Besserung!', 'jeden Tag', 'Das steht auf dem Zettel.', 'seit gestern', 'im Brauhaus', 'zu Hause', 'ist mein erster Tag'],
  6: ['Und bei euch?', 'Mir ist kalt.', 'im Garten', 'im Kino', 'in der Stadt', 'Ich bin nach Köln gefahren.', 'seit Juli', 'Ich bin hier geboren.', 'Wir waren in Köln'],
  7: ['von der Leiter', 'Mein Bein tut weh.', 'Was tut Ihnen weh?', 'Ich bin in der …straße', 'seit zwei Tagen', 'seit sieben Monaten', 'seit sechs Jahren', 'etwas gegen Halsschmerzen'],
  8: ['im dritten Stock'],
}
// Read or heard before it is taught, with a translation on the spot. No task needs the grammar in it
const READ = {
  'TÜR KLEMMT. TRETEN!': 'the plain form as an order, as on signs',
  'NICHT ESSEN. 1987.': 'the same: *Nicht essen!* gets one line of explanation here, and it is on every sign',
  'KÜRBIS: IM MAI IN DIE ERDE. NICHT FRÜHER. PÜTZ FRAGT? NICHTS SAGEN.': '*in die Erde*, *früher*',
  'Was machen Sie mit dem Baum??': '*mit dem*',
  'Mit freundlichen Grüßen': 'how letters end',
  'Bis zum 20. Juni:': 'a date with *zum*',
  'Am Samstag werde ich neun.': '*werde*',
  'Du musst Deutsch sprechen.': '*musst*, one unit early',
  'SCHNAPS IST HINTER DEN PFLASTERN.': '*hinter den*',
  'Wenn der Verein Ja sagt, sagen wir auch Ja.': '*wenn*, A2',
  'Ich konnte am Anfang auch nichts.': '*konnte*',
  'Der Baum war vor mir da. Er soll auch nach mir noch da sein.': '*vor mir, nach mir*',
}
// What gives a piece away in a sentence. Rough on purpose: better a false alarm than a miss
const SIGNS = {
  modal: /\b(kann|kannst|können|muss|musst|müssen|darf|darfst|dürfen|will|willst|wollen)\b|möchten? .*\b(üben|haben|trinken|anmelden|bleiben)\b/i,
  soll: /\b(soll|sollst|sollen)\b/i, moechte: /\bmöchte/i, im: /\b(im|am|in der|auf dem|hinter den|hinter dem)\b/i, 'mit-dem': /\b(mit (dem|der|einem|einer|freund|karte)|bei|beim|von|vom|zum|zur|seit)\b/i,
  mir: /\b(mir|dir|ihm|uns|euch|ihnen)\b/i, perfect: /\b(habe|hast|hat|haben)\b.*\b(ge[a-zäöü]+(t|en)|verstanden)\b/i, 'bin-gefallen': /\b(bin|bist|ist|sind)\b.*\bge(fallen|kommen|blieben|fahren|gangen|boren)\b/i,
  war: /\b(war|waren|hatte|hatten)\b/i, ihn: /\b(mich|dich|ihn)\b|\bfür (mich|dich|einen|den)\b/i, den: /\b(den|einen|keinen|meinen|kein|keine)\b/i, gender: /\b(der|die|das|ein|eine)\b(?! ist)/i, mein: /\b(meine?|deine?)\b/i,
  haben: /\b(habe|hast|hat)\b/i, ins: /\b(ins|ans|in die|an den|auf den)\b/i, loose: /\b(mit|an|ab|raus|zurück|aus)[.?!]*$/i, vowel: /\b(sprichst|spricht|isst|fährst|fährt|nimmst|nimmt|hilfst|misst|nimm|iss)\b/i,
  ihr: /\bihr\b(?! (Paket|Name|Baum))/, more: /\b(größer|höchstens|früher|später)\b/i, A2: /\b(wenn|weil|dass|werde|konnten?|könnten?|wollte|musste|dachte|welchem)\b/i,
  order: /^ (komm|nimm|warte|bleib|lass|iss)\b/i, her: /\b(her|hin|geht's hin)\b/i, welcher: /\b(welche[rns]?|diese[rnsm]?)\b/i,
}
let bad = 0
const fault = (t) => { console.log(t); bad++ }
const at = Object.fromEntries(P.map((p, i) => [p[1], { u: p[0], i }]))
P.forEach(([u, id, , , , needs, back], i) => {
  for (const n of needs) if (!at[n] || at[n].i >= i) fault(`${id}: needs ${n}, which comes later or is missing`)
  for (const b of back) if (b <= u) fault(`${id}: comes back in ${b}, before it is taught`)
  if (u < 9 && back.length < 2) fault(`${id}: comes back only ${back.length} times`)
})
const news = {}
for (const p of P) if (p[3] === 'new') (news[p[0]] ??= []).push(p[1])
for (const [u, n] of Object.entries(news)) if (n.length > 1) { console.log(`unit ${u}: ${n.length} new (${n.join(', ')}), needs a reason in units.md`); if (n.length > (u === '5' ? 3 : 2)) bad++ }

// Every sentence the learner says (1.1) and every text that can be read (1.2)
const here = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
const flat = (t) => t.toLowerCase().replace(/[\\*.,!?:…]/g, '').replace(/\s+/g, ' ').trim()
const unitOf = {}
for (const l of here('units.md').split('## All 46 moments')[1].split('\n')) {
  const c = l.split('|').map((x) => x.trim())
  if (/^\d+$/.test(c[1] ?? '')) for (const n of c[2].match(/\d+/g) ?? []) unitOf[n] = +c[1]
}
const say = []
for (const l of here('../1.1/moments.md').split('\n')) {
  const c = l.split('|').map((x) => x.trim())
  if (/^\d+$/.test(c[1] ?? '')) for (const s of c[4].split(' · ')) say.push([unitOf[c[1]], s.replace(/\\\*/g, ''), `moment ${c[1]}`])
}
const story = here('../1.2/story.md'), table = story.split('## Everything that can be read')[1]
for (const l of table.split('**In the jar**')[0].split('\n')) {
  const c = l.split('|').map((x) => x.trim())
  if (/^\d+$/.test(c[1] ?? '') && !/phone/.test(c[2])) for (const s of c[3].replace(/\*\(.*\)\*|\*[^*]+\*/g, '·').split(/ · |·| \/ |(?<=[a-zäöüßA-ZÄÖÜ]{2}[.!?]) /)) if (s.trim()) say.push([+c[1], s.trim(), `unit ${c[1]}, ${c[2]}`])
}
for (const [u, part] of [[9, table.split('**In the jar**')[1].split("**Lotte's letter**")[0]], [10, table.split("**Lotte's letter**")[1].split('## Where the ending')[0]]])
  for (const l of part.split('\n')) if (l.startsWith('> ')) for (const s of l.slice(2).split(/(?<=[a-zäöüß]{2}[.!?]) /)) say.push([u, s, `unit ${u}, read or spoken`])
const read = Object.keys(READ).map(flat)
let tested = 0
const early = []
const check = (u, s) => {
  let rest = ` ${flat(s)} `
  const whole = Object.entries(WHOLE).flatMap(([n, list]) => (+n <= u ? list : [])).map(flat).sort((a, b) => b.length - a.length)
  for (const w of whole) rest = rest.replace(` ${w} `, '  ')
  return Object.entries(SIGNS).filter(([id, re]) => (id === 'A2' ? 99 : id === 'her' ? 4 : at[id].u) > u && re.test(id === 'order' ? rest.replace(/\s+/g, ' ') : rest.trim())).map(([id]) => id)
}
for (const [u, s, where] of say) {
  tested++
  if (read.some((r) => r.includes(flat(s)) || flat(s).includes(r))) continue
  for (const id of check(u, s)) fault(`${where}: "${s}" needs ${id}, unit ${at[id]?.u ?? id}`)
}
// What is only heard: what they say in 1.1, and every spoken line in the story and in units.md. These may be early, but then they are on a list
const heard = []
for (const l of here('../1.1/moments.md').split('\n')) {
  const c = l.split('|').map((x) => x.trim())
  if (/^\d+$/.test(c[1] ?? '')) for (const s of c[3].replace(/\*\*/g, '').split(' · ')) heard.push([unitOf[c[1]], s])
}
for (const part of story.split('\n### ').slice(1)) {
  const u = parseInt(part)
  for (const m of part.split('\n## ')[0].matchAll(/(?<!\*)\*([^*\n]+)\*(?!\*)/g)) for (const s of m[1].split(/ – |(?<=[a-zäöüß]{2}[.!?]) /)) heard.push([u, s])
}
for (const part of here('units.md').split('\n## ').slice(1)) {
  const u = parseInt(part)
  if (u) for (const l of part.split('\n').filter((l) => /scene that needs|Without it|Köln/.test(l))) for (const m of l.replace(/\*\*(.*?)\*\*/g, '$1').matchAll(/\*([^*\n]+)\*/g)) for (const s of m[1].split(/ – |(?<=[a-zäöüß]{2}[.!?]) /)) heard.push([u, s])
}
for (const [u, s] of heard) if (!Object.entries(WHOLE).some(([n, l]) => +n <= u && l.includes(s)) && !/\b(the|you|met|has|her kitchen)\b/i.test(s) && !/Renate's/.test(s) && !read.some((r) => r.includes(flat(s)) || flat(s).includes(r)) && check(u, s).length && !early.some((e) => e[1] === s)) early.push([u, s, check(u, s)])
early.sort((a, b) => a[0] - b[0])
const L = { sv: 'like Swedish', 'sv-hard': 'like Swedish, but English gets in the way', half: 'half like Swedish, with a trap', 'new-letters': 'new, small: ten names differ, and the vowel in U and Q', en: 'like English', both: 'like both', new: '**new**', 'new-small': 'new, small: same endings' }
writeFileSync(new URL('grammar.md', import.meta.url), `# Grammar, in order

Written by [grammar.mjs](grammar.mjs), which also checks the ${tested} lines you say in 1.1 or read in 1.2: none needs something before it has been taught, unless it is on one of the lists below. The check goes by rough patterns, so it can miss things. \\* is a set phrase.

| Unit | What | | Example | Needs | Comes back in |
|---|---|---|---|---|---|
${P.map(([u, , n, l, ex, needs, back]) => `| ${u} | ${n} | ${L[l]} | *${ex.replaceAll('*', '\\*')}* | ${needs.map((x) => P[at[x].i][2].split(/[:,]/)[0]).join('; ') || ' '} | ${back.join(', ') || ' '} |`).join('\n')}

## Said or heard whole, before it is taught

Learned whole. The unit that explains it says so: "You've been saying this since March."

| From unit | Phrases |
|---|---|
${Object.entries(WHOLE).map(([u, w]) => `| ${u} | ${w.join(' · ')} |`).join('\n')}

## Heard before it is taught

Found by the script in what they say in 1.1, in the spoken lines of the story and in units.md (${heard.length} lines). Each gets its meaning on the spot, and no task asks for what is early in it. What you say yourself is never on this list.

| Unit | Lines |
|---|---|
${[...new Set(early.map((e) => e[0]))].map((u) => `| ${u} | ${early.filter((e) => e[0] === u).map((e) => e[1]).join(' · ')} |`).join('\n')}

## Read with a translation

No task needs the grammar in these.

| Text | What is early |
|---|---|
${Object.entries(READ).map(([t, w]) => `| ${t} | ${w} |`).join('\n')}
`)
console.log(`${P.length} pieces, ${tested} sentences, ${heard.length} heard (${early.length} early), ${bad} faults`)
process.exit(bad ? 1 : 0)
