// The pieces of grammar, in the order they are taught. node german/phases/1.3/grammar.mjs checks them and writes grammar.md
// label: sv = like Swedish, en = like English, both, new. needs: what must be taught before. back: units where it is needed again.
import { writeFileSync } from 'node:fs'
const P = [
  [1, 'question', 'Asking by putting the verb first, no "do"', 'sv', 'Kommst du aus Schweden?', [], [2, 3, 4]],
  [1, 'endings1', 'ich -e, du -st', 'new', 'Ich wohne hier. Wo wohnst du?', [], [2, 3, 4, 5]],
  [1, 'sein', 'bin, bist, ist', 'both', 'Ich bin müde. Der Dom ist nicht fertig.', [], [2, 3, 6, 7]],
  [1, 'ja-nein', 'nicht, and where it stands', 'sv', 'Das ist nicht mein Koffer.', ['sein'], [2, 5, 6]],
  [2, 'gender', 'der, die, das and ein, eine', 'new', 'Das ist ein Hund. Der Hund ist alt.', [], [3, 4, 8, 9]],
  [2, 'endings2', 'er/sie -t, wir/sie -en', 'en', 'Sie wohnt hier. Wir essen jetzt.', ['endings1'], [3, 4, 5]],
  [2, 'haben', 'haben', 'both', 'Hast du Geschwister?', ['endings2'], [3, 6]],
  [2, 'mein', 'mein, dein', 'sv', 'Das ist meine Schwester.', ['gender'], [3, 4, 6]],
  [2, 'kein', 'kein', 'sv', 'Ich habe keinen Hunger.* Das ist kein Bier.', ['gender'], [3, 5]],
  [2, 'plain-adj', 'The adjective after "is" never changes', 'en', 'Die Suppe ist gut. Das Bier ist gut.', ['sein', 'gender'], [3, 7, 8]],
  [3, 'Sie', 'Sie -en, to strangers', 'both', 'Haben Sie auch Kuchen?', ['endings2'], [5, 7, 8]],
  [3, 'den', 'den, einen, keinen: the one something is done to', 'new', 'Ich nehme den Kaffee. Ich suche einen Bäcker.', ['gender', 'kein'], [4, 5, 6, 8]],
  [3, 'plural', 'More than one', 'both', 'zwei Birnen, drei Gläser', ['gender'], [4, 8]],
  [3, 'moechte', 'möchte with a thing', 'en', 'Ich möchte einen Kaffee.', ['den'], [4, 5]],
  [4, 'time-first', 'Time first, then the verb', 'sv', 'Am Samstag komme ich.', ['endings2'], [5, 6, 7]],
  [4, 'clock', 'halb drei', 'sv', 'Um halb drei.', [], [7, 9]],
  [4, 'loose', 'Loose parts of verbs go last', 'new', 'Kommst du mit? Ich rufe dich um sechs an.', ['time-first'], [5, 7, 8]],
  [4, 'ihr', 'ihr -t', 'new', 'Wo seid ihr? Kommt ihr?', ['endings2'], [9, 10]],
  [4, 'order', 'Komm! Nimm! Telling a friend what to do', 'both', 'Warte! Nimm die Achtzehn!', ['endings1', 'loose'], [5, 9]],
  [4, 'es-gibt', 'es gibt', 'sv', 'Es gibt Kuchen.', ['den'], [5, 8]],
  [5, 'modal', 'kann, muss, darf, will, möchte, and the other verb last', 'new', 'Ich muss heute arbeiten.', ['moechte', 'loose'], [6, 7, 8, 10]],
  [5, 'muss-nicht', 'muss nicht and darf nicht', 'sv', 'Du musst nicht gießen. Du darfst nicht gießen.', ['modal', 'ja-nein'], [7, 10]],
  [5, 'ihn', 'mich, dich, ihn, sie, es', 'both', 'Ich gieße ihn.', ['den'], [6, 7, 9]],
  [5, 'man', 'man', 'sv', 'Das darf man nicht.', ['modal'], [7, 8]],
  [6, 'war', 'war, hatte', 'both', 'Ich war müde. Es war heiß.', ['sein', 'haben'], [7, 9, 10]],
  [6, 'perfect', 'Telling what happened: habe … gemacht', 'new', 'Ich habe ihn nicht gegossen.', ['haben', 'modal', 'ihn'], [7, 8, 9, 10]],
  [6, 'sein-ihr', 'sein, ihr: his and her', 'en', 'Das ist sein Kürbis. Das ist ihr Baum.', ['mein'], [7, 9]],
  [7, 'bin-gefallen', 'bin gefallen: moving and changing take sein', 'new', 'Er ist von der Leiter* gefallen.', ['perfect'], [8, 9, 10]],
  [7, 'Sie-order', 'Telling a stranger what to do', 'sv', 'Bleiben Sie liegen! Warten Sie!', ['Sie', 'order'], [8, 10]],
  [7, 'seit', 'seit: still going on, present tense', 'new', 'Ich warte seit zwei Stunden.*', ['clock'], [8, 10]],
  [8, 'im', 'Where something is: im, in der, am, auf dem', 'new', 'Das Bad ist im Keller. Der Schlüssel liegt auf dem Tisch.', ['gender'], [9, 10]],
  [8, 'mit-dem', 'mit, bei, von, zu, aus, nach take the same form', 'new', 'Ich fahre mit dem Bus zum Amt.', ['im'], [9, 10]],
  [8, 'more', 'größer als, höchstens', 'both', 'Siebzehn ist größer als achtzehn.', ['plain-adj'], [9, 10]],
  [9, 'mir', 'mir, dir, ihm, ihr, uns, Ihnen', 'new', 'Der Kürbis gehört mir nicht. Hilfst du mir?', ['ihn', 'im'], [10]],
  [9, 'wem', 'wer, wen, wem', 'en', 'Wem gehört das?', ['mir', 'den'], [10]],
  [10, 'ins', 'Where something goes: ins, in die, ans, auf den', 'new', 'Ich stelle den Zwerg ans Tor. Er steht am Tor.', ['im', 'den'], []],
  [10, 'aber', 'aber, denn, und, also: joining sentences', 'sv', 'Also machen wir zwei Gärten.', ['time-first'], []],
]
// Said before it is taught: learned whole, marked * in 1.1
const WHOLE = [
  [1, 'Freut mich! · Wie geht’s? · Und dir? · Das habe ich nicht verstanden. · Ich möchte üben. · Setz dich! · Komm rein!', 'ihn, mir, perfect, modal, order'],
  [2, 'Ich habe keinen Hunger. · Danke für die Einladung. · Es war sehr schön. · Hast du gut geschlafen? · Kann ich helfen? · Ich muss langsam los.', 'den, war, perfect, modal'],
  [3, 'Ich hätte gern … · Wo muss ich raus? · zum Dom · mit der Achtzehn · Das gefällt mir.', 'modal, mit-dem, mir'],
  [4, 'Tut mir leid! · Um wie viel Uhr? · Alles Gute zum Geburtstag! · Das ist für dich. · Da kann ich leider nicht.', 'mir, modal, mit-dem'],
  [5, 'Mila ist seit gestern krank. · im Brauhaus · zu Hause', 'seit, im'],
  [6, 'im Garten · im Mai · seit Juli', 'im, seit'],
  [7, 'Mein Bein tut weh. · Was tut Ihnen weh? · von der Leiter · beim Arzt', 'mir, mit-dem'],
]
let bad = 0
const at = Object.fromEntries(P.map((p, i) => [p[1], { u: p[0], i }]))
P.forEach(([u, id, , , , needs, back], i) => {
  for (const n of needs) if (!at[n] || at[n].i >= i) { console.log(`${id}: needs ${n}, which comes later or is missing`); bad++ }
  for (const b of back) if (b <= u) { console.log(`${id}: comes back in ${b}, before it is taught`); bad++ }
  const min = u >= 9 ? 0 : u === 8 ? 2 : 2
  if (back.length < min) { console.log(`${id}: comes back only ${back.length} times`); bad++ }
})
const news = {}
for (const p of P) if (p[3] === 'new') (news[p[0]] ??= []).push(p[1])
for (const [u, n] of Object.entries(news)) if (n.length > 1) console.log(`unit ${u}: ${n.length} new (${n.join(', ')}), give a reason in units.md`)
const L = { sv: 'like Swedish', en: 'like English', both: 'like both', new: '**new**' }
writeFileSync(new URL('grammar.md', import.meta.url), `# Grammar, in order\n\nWritten by [grammar.mjs](grammar.mjs). \\* is a set phrase.\n\n| Unit | What | | Example | Needs | Comes back in |\n|---|---|---|---|---|---|\n${P.map(([u, , n, l, ex, needs, back]) => `| ${u} | ${n} | ${L[l]} | *${ex.replaceAll('*', '\\*')}* | ${needs.map((x) => P[at[x].i][2].split(':')[0]).join('; ') || ' '} | ${back.join(', ') || ' '} |`).join('\n')}\n\n## Said before it is taught\n\nLearned whole. The unit that explains it says so: "You've been saying this since March."\n\n| From unit | Phrases |\n|---|---|\n${WHOLE.map((w) => `| ${w[0]} | ${w[1]} |`).join('\n')}\n`)
console.log(`${P.length} pieces, ${bad} faults`)
process.exit(bad ? 1 : 0)
