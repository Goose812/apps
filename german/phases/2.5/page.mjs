// What the listening page says aloud, in each voice you can choose there: node german/phases/2.5/page.mjs
// Writes page.json and seeds/people.json, which say.py reads
import { writeFileSync } from 'node:fs'
export const WHO = {
  renate: { name: 'Renate', voices: ['renate-e', 'renate-f', 'renate-d'], de: ['Nächster Halt: Küche. Bitte alle aussteigen!', 'Ich sage nichts. Ich sage nur: Nimm eine Jacke mit.'] },
  puetz: { name: 'Herr Pütz', voices: ['puetz-b', 'puetz-a'], de: ['Guten Tag. Nummer siebzehn? Nein. Nein, nein, nein.', 'Sehen Sie die Farbe? Das ist kein Orange. Das ist Gold.'] },
  kemal: { name: 'Kemal', voices: ['kemal-b', 'kemal-a'], de: ['Genau genommen darfst du das nicht. Aber ich habe meine Brille nicht auf.', 'Vielleicht. Also nein. Also vielleicht.'] },
  mila: { name: 'Mila', voices: ['mila-c', 'mila-a'], de: ['Warum redest du so langsam? Bist du müde?', 'Was ist in dem Glas? Machen wir es auf? Nur ein bisschen?'] },
  paul: { name: 'Paul', voices: ['paul-c', 'paul-a'], de: ['Guten Tag. Ich bin Paul!', 'Äh, ich habe ein Paket. Nein, warte, ich habe zwei.'] },
  nowak: { name: 'Frau Nowak', voices: ['nowak-a', 'nowak-b'], de: ['Das stimmt leider nicht. Es waren zwölf.', 'Ich habe das aufgeschrieben. Mit dem Datum.'] },
  course: { name: 'The course', voices: ['course-c', 'course-d', 'course-b'], de: ['Die Tür ist schon zu. Das Tor ist schön.', 'Ich möchte zwei Brötchen, bitte.'] },
}
// The same for everybody. The last one has the sounds that are hard: ü, long and short ö, both ch, r and eu
export const SAME = ['Guten Tag.', 'Wie bitte?', 'Bist du neu?', 'Die Tür ist schön. Ich möchte acht Brötchen. Warum kochst du heute nicht?']
const all = Object.values(WHO), here = (f) => new URL(f, import.meta.url), json = (x) => `${JSON.stringify(x, null, 1)}\n`
writeFileSync(here('page.json'), json(all.flatMap((w) => w.voices.flatMap((v) => [...w.de, ...SAME].map((de, n) => ({ file: `${v}-${n}`, who: v, de }))))))
writeFileSync(here('seeds/people.json'), json(Object.fromEntries(all.flatMap((w) => w.voices.map((v) => [v, w.de.join(' ')])))))
