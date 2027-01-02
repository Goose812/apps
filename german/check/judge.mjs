// Tries the answers of a lesson in the app's own judge, docs/german/next/judge.js
// node german/check/judge.mjs <lesson file>             checks every answer a lesson lists
// node german/check/judge.mjs <lesson file> 1.5 again "an answer"   the sentence that comes when the first was missed
// node german/check/judge.mjs <lesson file> 1.5         shows a screen. With "an answer" after it: what the app says. With a third: the second try
import { alone, judge, order, plain, fits, fill, about, second, WORDS } from '../../docs/german/next/judge.js'

// --pairs (two minutes): every two phrases of the lesson in a row, twice, in every task. --why: the same, and prints each reason

// Everything a lesson lists, tried
export function check(L) {
  const out = [], name = 'Robin', no = (at, t) => out.push(`${at} ${t}`)
  L.parts.forEach((p, i) => p.forEach((s, j) => {
    if (!['gap', 'write', 'reply', 'turn', 'lie', 'build'].includes(s.k)) return
    const at = `${i + 1}.${j + 1}`, all = (list, as) => {
      for (const b of list ?? []) for (const r of b.if.split('|')) {
        const t = fill(r.replace(/^[~?^]+/, ''), name), q = r[0] === '?' ? `${t}?` : t, g = judge(s, q, { lesson: L, name })
        if ((g.as !== as || g.say !== b.say) && !(g.as === as && /^[~^]/.test(r) && list.slice(0, list.indexOf(b)).some((y) => y.say === g.say))) no(at, `"${q}" gives ${g.as}: ${g.say}, not: ${b.say}`)
        if (r[0] === '~') for (const o of [...s.ok, ...(s.too ?? [])]) if (fits(r, fill(o, name), name, WORDS(L))) no(at, `"${r}" is in a right answer: ${o}`)
      }
    }
    for (const o of [...s.ok, ...(s.too ?? [])]) { const g = judge(s, fill(o, name), { lesson: L, name }); if (g.as !== 'right') no(at, `"${o}" isn't right`) }
    // Your own name is never one the app doesn't know, whatever stands around it. And a wrong *not* is never right
    for (const t of [s, s.again?.ok ? second(s) : null]) if (['reply', 'turn', 'lie'].includes(t?.k)) {
      for (const q of [`Du bist ${name}`, `Bist du ${name}?`, `Ja, du bist ${name}. Und du?`, `Komm rein, ${name}!`, `Hallo, ${name}`]) { const g = judge(t, q, { lesson: L, name }); if (/don't know \*/.test(g.say)) no(at, `"${q}" gives: ${g.say}`) }
      for (const x of ['inte', 'not', 'no', 'kein', 'nich', 'ingen', 'ej']) for (const q of [`Ich bin ${x} Mila`, `Du bist ${x} Kemal`, `Nein, ich bin ${x} neu`]) { const g = judge(t, q, { lesson: L, name }); if (['right', 'near'].includes(g.as) || /^Right/.test(g.say)) no(at, `"${q}" gives ${g.as}: ${g.say}`) }
    }
    all(s.but, 'but'); all(s.slips, 'slip')
    // Me and you changed places: it has to be a mistake, and the reply has to be the one for this task
    if (about(s) && s.k !== 'gap') for (const o of s.ok) for (const [a, b, c] of [[/\bich bin\b/i, 'ich bist', 'me'], [/\bich bin\b/i, 'du bin', 'me'], [/\bbist du\b/i, 'bin du', 'you']]) if (about(s) === c && a.test(o)) { const g = judge(s, fill(o.replace(a, b), name), { lesson: L, name }); if (g.as !== 'slip' || !/^Me or you|goes first|is right. Look at the word beside/.test(g.say)) no(at, `"${o.replace(a, b)}" gives ${g.as}: ${g.say}`) }
    // The second sentence, when the first was missed
    const two = s.again?.ok ? second(s) : null
    // Why something was wrong belongs to its own sentence
    if (two && s.why && two.why === s.why) no(at, 'the second sentence has the reasons of the first')
    for (const o of two?.ok ?? []) { const g = judge(two, fill(o, name), { lesson: L, name }); if (g.as !== 'right') no(at, `again: "${o}" isn't right`) }
    // Small words that change nothing are never a mistake, with or without the learner's name known
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const o of t.ok) for (const x of ['Ja, ', 'Na, ', 'Ach, ', 'Oh! ', 'Ah! ', 'Hallo! ']) for (const n of [name, undefined]) { const g = judge(t, fill(x + o[0] + o.slice(1), name), { lesson: L, name: n }); if (['slip', 'mark', 'unknown'].includes(g.as)) no(at, `"${x}${o}" gives ${g.as}: ${g.say}`) }
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const o of t.ok) if (o.includes('Ich bin <name>')) { const g = judge(t, fill(o, name).replace('Ich bin', 'Ich heiße'), { lesson: L, name }); if (g.as !== 'but') no(at, `heißen gives ${g.as}: ${g.say}`) }
    // A greeting and the name of whoever is there are never too much, at either end. And nobody asks for what's already there
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const o of t.ok) {
      const own = L.names.find((n) => o.includes(n) && !o.includes(`bin ${n}`)), who = own ?? L.names.find((n) => (t.to ?? '').includes(n)), all = t.ok.every((x) => L.names.some((n) => x.includes(n)))
      const rest = fill(o, name).replace(new RegExp(`^(Guten Tag|Hallo)(,? ${who})?[,.!]? ?`), '').replace(new RegExp(`, ${who}[.?!]$`), '')
      if (!rest || /^[.?!]$/.test(rest) || L.names.some((n) => rest.includes(n))) continue
      for (const q of [...['Hallo', 'Guten Tag', 'Hi'].flatMap((g) => [`${g}! ${rest}`, ...(who ? [`${g}, ${who}! ${rest}`, `${g}! ${rest.replace(/[.?!]$/, '')}, ${who}?`] : [])]), ...(who ? [`${who}, ${rest}`] : [])]) {
        const g = judge(t, q, { lesson: L, name }), named = who && q.includes(who), greeted = /^(Hallo|Guten|Hi)/.test(q)
        if (['slip', 'mark', 'unknown'].includes(g.as) && !(all && !named)) no(at, `${t === two ? 'again: ' : ''}"${q}" gives ${g.as}: ${g.say}`)
        if (g.as === 'but' && ((named && /with the name/.test(g.say)) || (greeted && /greet/i.test(g.say.split('Once more')[0])))) no(at, `"${q}" is asked for what it has: ${g.say}`)
      }
    }
    for (const o of two?.too ?? []) { const g = judge(two, fill(o, name), { lesson: L, name }); if (g.as !== 'right') no(at, `again: "${fill(o, name)}" gives ${g.as}: ${g.say}`) }
    // Ja between two sentences changes nothing, if nobody asked. And the wrong name is never called a missing word
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const o of t.ok) {
      if (/Komm rein/.test(o)) { const q = fill(o, name).replace('Komm rein', 'Ja, komm rein'), g = judge(t, q, { lesson: L, name }); if (g.as !== 'right') no(at, `"${q}" gives ${g.as}: ${g.say}`) }
      for (const n of L.names) for (const m of L.names) if (m !== n && o.includes(n) && !o.includes(`bin ${n}`)) { const q = o.replaceAll(n, m), g = judge(t, fill(q, name), { lesson: L, name }); if (/missing|too many/.test(g.say)) no(at, `"${q}" gives ${g.as}: ${g.say}`) }
    }
    // More right German around a right answer: bitte, danke twice, hier and auch beside neu, the other greeting, and whole phrases from the lesson. None of it is a mistake
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const o of t.ok) for (const n of [name, undefined]) {
      const q = fill(o, name), some = new Set()
      if (/rein/.test(q)) for (const [a, b] of [['omm rein', 'omm bitte rein'], ['omm rein', 'omm rein, bitte'], ['Komm rein', 'Bitte komm rein']]) some.add(q.replace(a, b))
      if (/(nein|ja|danke)/i.test(q)) some.add(q.replace(/(nein|ja|danke)/i, '$1, $1')), some.add(q.replace(/(nein|ja)(?!, danke)/i, '$1, bitte'))
      if (/ neu/.test(q)) for (const x of [' neu hier', ' hier neu', ' auch neu', ' auch neu hier']) some.add(q.replace(' neu', x))
      if (/^Guten Tag/.test(q)) some.add(q.replace('Guten Tag', 'Hallo'))
      for (const f of [...(L.free ?? []), ...(t.free ?? [])]) if (!plain(q).includes(plain(f).split(' ').slice(0, 2).join(' '))) some.add(`${fill(f, name)}. ${q}`.replace('?.', '?')), some.add(`${q.replace(/[.!]?$/, '. ').replace('?. ', '? ')}${fill(f, name)}`)
      for (const x of some) { const g = judge(t, x, { lesson: L, name: n }); if (['slip', 'mark', 'unknown'].includes(g.as) || /can't make that fit|without \*/.test(g.say)) no(at, `${t === two ? 'again: ' : ''}${n ? '' : '(no name yet) '}"${x}" gives ${g.as}: ${g.say}`) }
    }
    // The mistake the lesson is about, beside everything the app would call right: nothing kind may come first
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const x of [...t.ok, ...(t.but ?? []).flatMap((b) => b.if.split('|').map((y) => y.replace(/^[~?^]+/, '')))]) for (const e of ['Ich bist neu', 'Du bin neu', 'Bin du neu?', 'Ich ist neu', 'Ist du neu?', 'Ich bist <name>']) for (const q of [`${x}. ${e}`, `${e}. ${x}`]) { const g = judge(t, fill(q, name), { lesson: L, name }); if (g.as !== 'slip') no(at, `${t === two ? 'again: ' : ''}"${fill(q, name)}" gives ${g.as}: ${g.say}`) }
    // Und du bist? is how people ask too. It's never a mistake about ich and du
    for (const t of [s, two]) if (t) for (const o of t.ok ?? []) if (/Und du\?$/.test(o) && s.k !== 'say') { const q = fill(o, name).replace(/Und du\?$/, 'Und du bist?'), g = judge(t, q, { lesson: L, name }); if (g.as !== 'but') no(at, `${t === two ? 'again: ' : ''}"${q}" gives ${g.as}: ${g.say}`) }
    // A German word nobody has listed, somewhere in a right answer: nobody may ask for what is there, or call the word wrong
    for (const t of [s, two]) if (['reply', 'turn'].includes(t?.k)) for (const o of t.ok) { const w = fill(o, name).split(' '); for (const x of ['klar', 'gut', 'gern', 'also', 'Entschuldigung', 'super']) for (const k of [0, w.length]) { const q = w.toSpliced(k, 0, x).join(' '), g = judge(t, q, { lesson: L, name }); if (/^Right\. This time (say|greet|thank|a whole)/.test(g.say) || g.as === 'unknown') no(at, `${t === two ? 'again: ' : ''}"${q}" gives ${g.as}: ${g.say}`) } }
    // Two phrases of the lesson in a row, and twice the same mistake: what the app calls wrong then has to be the word that is wrong
    if (['reply', 'turn'].includes(s.k) && (process.argv.includes('--pairs') || process.argv.includes('--why'))) for (const t of [s, two].filter(Boolean)) {
      const all = [...new Set(L.parts.flat().flatMap((x) => (['reply', 'turn', 'say', 'build'].includes(x.k) ? x.ok ?? [] : [])).concat(L.free ?? []).map((x) => fill(x, name)))]
      for (const a of all) for (const b of ['', ...all]) { const x = b ? `${a} ${b}` : a, g = judge(t, x, { lesson: L, name, tries: 1 }), w = /^You wrote \*([^*]+)\*\. With/.exec(g.why ?? ''); if (w && !/^(bin|bist|ist|ben|är)$/i.test(w[1])) no(at, `"${x}" twice: ${g.why}`); if (g.why && process.argv.includes('--why')) console.log(`${at} ${x} → ${g.was} ${g.why}`) }
    }
    // Who was there the first time isn't there the second. No reply may say that name, unless it's a hint at somebody from before
    if (two && s.again.same) for (const b of [...(two.but ?? []), ...(two.slips ?? [])]) for (const n of Object.keys(s.again.same)) if (!Object.values(s.again.same).includes(n) && new RegExp(`\\b${n}\\b`).test(b.say) && !/door|put it|Renate (said|used)/.test(b.say)) no(at, `again: "${b.if}" says "${b.say}", and ${n} isn't there`)
    // What the second sentence lists for itself, and what it takes over
    if (two) for (const [list, as] of [[two.but, 'but'], [two.slips, 'slip']]) for (const b of list ?? []) for (const x of b.if.split('|')) { const g = judge(two, fill(x.replace(/^[~?^]+/, ''), name), { lesson: L, name }); if (g.as !== as || (g.say !== b.say && (s.again[as === 'but' ? 'but' : 'slips'] ?? []).includes(b))) no(at, `again: "${x}" gives ${g.as}: ${g.say}`) }
    // Likely mistakes, made by the script, to read: a word left out, two that changed places, and the words of the rule mixed up
    if (process.argv.includes('--mistakes')) for (const [S, o] of [...s.ok.slice(0, 2).map((o) => [s, o]), ...(two?.ok ?? []).slice(0, 1).map((o) => [two, o])]) for (const n of [name, undefined]) {
      const w = fill(o, name).match(/[\p{L}]+/gu), all = new Set()
      w.forEach((x, k) => { if (w.length > 1) all.add(w.toSpliced(k, 1).join(' ')); if (k) all.add(w.toSpliced(k - 1, 2, x, w[k - 1]).join(' ')); for (const f of ['bin', 'bist', 'ist', 'ben', 'bis']) if (/^(bin|bist)$/i.test(x) && f !== x.toLowerCase()) all.add(w.with(k, f).join(' ')) })
      for (const t of all) { const g = judge(S, t, { lesson: L, name: n }), h = judge(S, t, { lesson: L, name: n, tries: 1 }); if (g.as !== 'right') console.log(`${at}${S === two ? ' again' : ''}${n ? '' : ' (no name yet)'} "${t}" → ${g.as}: ${g.say}${h.as === 'wrong' ? ` | second time: ${h.was} ${h.why ?? ''}` : ''}`) }
    }
    // Every other right answer of the lesson, tried here: what does the app say?
    if (process.argv.includes('--mixed')) { const seen = new Set(); for (const q of L.parts.flat()) for (const o of q.ok ?? []) if (['reply', 'turn', 'say', 'build'].includes(q.k) && !seen.has(o) && ['reply', 'turn'].includes(s.k)) { seen.add(o); const g = judge(s, fill(o, name), { lesson: L, name }); if (g.as !== 'right') console.log(`${at} "${fill(o, name)}" → ${g.as}: ${g.say}`) } }
    if (s.k === 'build') for (const x of [...s.ok, ...(s.deaf?.ok ? [s.deaf.ok] : [])]) { const t = s.tiles.map(plain); for (const w of plain(x).split(' ')) { const n = t.indexOf(w); if (n < 0) no(at, `no tile for "${w}" in "${x}"`); else t.splice(n, 1) } }
  }))
  // A picture that the lesson itself shows first in a later part would give that part away
  const first = {}; L.parts.forEach((p, i) => p.forEach((s) => { for (const a of [s.at, s.after]) if (a) first[a] ??= i }))
  L.parts.forEach((p, i) => p.forEach((s, j) => { for (const a of [s.at, s.after, s.again?.at]) if (a && !s.shows && !L.pics?.[a]) no(`${i + 1}.${j + 1}`, `no picture called ${a}`); if (first[s.again?.at] > i) no(`${i + 1}.${j + 1}`, `the second try shows ${s.again.at}, which belongs to part ${first[s.again.at] + 1}`) }))
  for (const a of Object.keys(L.pics ?? {})) if (!L.strip?.[a]) no('pics', `${a}: nothing says what stays above the keyboard`)
  return out
}

// Single answers somebody found: where, what, what it must be, and what the reply has in it
const FOUND = [
  ...['lie', 'lie2+'].flatMap((l) => [[l, 'Nej, du bist Mila', 'slip', 'Swedish'], [l, 'Hej du bist Mila', 'slip', 'Swedish'], [l, 'Nen, du bist Mila', 'slip', 'Nen'], [l, 'Du bist Mila inte Kemal', 'slip'], [l, 'Du bist Milla', 'near', ''], [l, 'Nein, du bist Mila', 'right'], [l, 'Klar, du bist Mila', 'right']]),
  ...['lie2', 'lie2+'].flatMap((l) => [[l, 'Nej, ich bin Robin', 'slip', 'Swedish'], [l, 'No, ich bin Robin', 'slip', 'English'], [l, 'Ich bin Robin och du bist Mila', 'slip', 'och'], [l, 'Ich bin Robin, nicht du', 'right'], [l, 'Du bist Mila, nicht ich', 'right'], [l, 'Nein, ich bin Robin!', 'right']]),
  ['lie+', 'Nej, ich bin neu', 'slip', 'Swedish'], ['lie+', 'Nein, ich bin neu, nicht du', 'right'], ['lie2+', 'Du bist nicht ich', 'right'],
  ['2.7 alone', 'Mila, bist du neu?', 'right'], ['2.7 alone', 'Bist du neu, Mila?', 'right'], ['2.7 alone', 'Hallo Mila! Bist du neu?', 'right'], ['2.10 alone', 'Ich bin Robin. Und du, Mila?', 'right'], ['2.7', 'Bist du neu, Mila?', 'but', "don't know"],
  ['3.5', 'Wie bitte? Komm!', 'slip', 'One more word'], ['3.5', 'Wie bitte? Kom!', 'slip', 'two'], ['3.5', 'Wie bitte? Nein, du bist ein Hund!', 'right'], ['3.5', 'Wie bitte? Du bist ein Hund!', 'but', 'giggles'], ['3.5+', 'Wie bitte? Komm!', 'slip', 'One more word'],
  ['tonight', 'Gut Abend, komm rein', 'slip', 'Abend'], ['tonight', 'Gute Abend, komm rein', 'slip', 'Abend'], ['tonight', 'Hallo anna, komm rein', 'near', 'capital'], ['tonight', 'Komm rein anna', 'near', 'capital'], ['tonight', 'Ja, komm rein, anna', 'near', 'capital'], ['tonight', 'Hallo Anna, komm rein', 'right'], ['tonight', 'Komm rein bitte', 'right'],
  // What the German reviewer found in 3.2
  ...['lie', 'lie2+'].flatMap((l) => [[l, 'Du bist Mila du Katze ein', 'but', 'only that'], [l, 'Du bist Mila und ich heißt Robin', 'but', 'only that'], [l, 'Du bist Mila und Kemal', 'but', 'only that'], [l, 'Du bist Mila. Ich bin Kemal', 'but', 'only that'], [l, 'Du bist Mila und ich bin Robin', 'right'], [l, 'Du bist die Mila', 'right']]),
  ['lie+', 'Ich bin neu Hund', 'but', 'only that'], ['lie2+', 'Du bist Mila und du bist Robin', 'slip', 'who is she'], ['lie2+', 'Ich bin der Robin', 'right'], ['lie2', 'Ich bin der Robin', 'right'], ['lie2', 'Nein, du bist nicht ich. Ich bin Robin.', 'right'], ['lie', 'Du bist der Robin', 'slip', 'who is she'],
  ...['1.6', '1.6+', '3.4', '3.4+', '3.7', '3.7+'].flatMap((l) => ['Guter', 'Gutes'].flatMap((g) => [`${g} Tag`, `${g} Tag, Paul`, `${g} Tag, Kemal. Bist du neu?`, `${g} Tag. Ich bin Robin`].map((q) => [l, q, 'slip']))), ['1.5', 'Guter Tag, Renate', 'slip', 'end of'], ['1.5', 'Guter Tag. Ich bin Robin', 'but', 'first word'], ['1.5+', 'Gutes Tag. Ich bin Robin', 'but', 'first word'], ['1.5+', 'Gutes Tag, Paul', 'slip', 'end of'], ['3.4', 'Guter Tag, Kemal. Bist du neu?', 'slip', 'word before it'], ['3.6+', 'Guter Tag. Ein Hund? Nein!', 'slip', 'word before it'],
  ['2.9+', 'Nein, bin ich nicht.', 'but', 'whole sentence'], ['2.9+', 'Ja, hier bin ich neu', 'but', 'whole sentence'], ['3.3+', 'Nein, bin ich nicht. Und du?', 'but', 'whole sentence'], ['3.3+', 'Nein, das bin ich nicht', 'but', 'whole sentence'],
  ['2.7', 'Du, bist du neu?', 'right'], ['2.7', 'Hallo Tisch, bist du neu?', 'right'], ['3.2', 'Danke! Bist du das, Kemal?', 'right'], ['3.5+', 'Bitte? Komm rein!', 'but', 'two words'], ['2.10', 'Ich bin Robin. Du?', 'but', 'for short'],
  ['3.4+', 'Guten Tag, Paul', 'but', 'Paul is new'], ['3.7+', 'Komm rein, Frau Schäfer!', 'but', "that's her"], ['3.7', 'Komm hinein, Paul!', 'slip', 'Hinein'], ['tonight', 'Komm hinein!', 'slip', 'Hinein'], ['3.7', 'Komm herein, Paul!', 'but', 'shorter'],
  ['1.5', 'Tach', 'but', 'people say'], ['1.5', 'Grüß Gott, Renate', 'but', 'people say'], ['1.10', 'Herzlichen Dank', 'right'], ['2.2', 'Wie war das?', 'but', 'two words'], ['2.2', 'We bitte?', 'slip', 'missing'],
  ['2.9+', 'Nein, ich bin müde', 'right'], ['3.3+', 'Nein, ich bin müde. Und du?', 'right'], ['3.3+', 'Nein, ich bin ein Katze. Und du?', 'but', 'eine Katze'],
]
export function found(L, X) {
  return FOUND.flatMap(([at, q, as, has = '']) => { const key = at.replace(/\+| alone/g, ''), [i, j] = key.split('.'), base = X[key] ?? L.parts[i - 1][j - 1], s = at.endsWith('+') ? second(base) : at.endsWith('alone') ? alone(base) : base, g = judge(s, q, { lesson: L, name: 'Robin' }); return g.as === as && g.say.includes(has) ? [] : [`${at} "${q}" gives ${g.as}: ${g.say}, and should be ${as} ${has}`] })
}

if (process.argv[1]?.endsWith('judge.mjs') && process.argv[2]) {
  const { pathToFileURL } = await import('node:url'), { resolve } = await import('node:path')
  const { default: L } = await import(pathToFileURL(resolve(process.argv[2]))), [, , , at, ...said] = process.argv
  if (!at || at.startsWith('--')) { const X = (await import('../phases/2.2/more.mjs')).default, o = [...check(L), ...check({ ...L, parts: [[X.tonight, X.lie, X.lie2]], pics: Object.fromEntries(Object.keys(L.strip).map((a) => [a, a])) }).map((x) => `more ${x}`), ...found(L, X)]; console.log(o.join('\n') || 'every listed answer gives what it should'); process.exit(o.length ? 1 : 0) }
  const [p, n] = at.split('.').map(Number), later = said[0] === 'again' && said.shift(), first = L.parts[p - 1]?.[n - 1], s = later && first?.again ? second(first) : first
  if (!s) { console.log(`The end of part ${p}.`); process.exit() }
  const en = (o) => (o ? Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ') : ''), react = (t) => (Array.isArray(s.react) ? (s.react.find((r) => plain(t).includes(plain(r.if))) ?? s.react.at(-1)).then : s.react ?? '')
  const write = ['gap', 'write', 'reply', 'turn', 'lie', 'build'].includes(s.k)
  if (!said.length) {
    console.log(`[picture] ${L.pics?.[s.at] ?? ''}`)
    if (s.hide) console.log('[the text of the line below is hidden until you have answered]')
    if (s.k === 'rule') console.log(`[rule] ${L.rule.text}\n[small] ${L.rule.more}`)
    if (s.en) console.log(s.en)
    if (s.sit) console.log(`What happens: ${s.sit}`)
    if (s.de) console.log(`${s.ear || s.heardFirst || s.fast ? '[sound only, no text] ' : '[text and sound] '}${s.who}: ${s.de}${s.sound ? ` [also heard: ${s.sound}]` : ''}`)
    if (s.show) console.log(`[on the screen] ${s.show}`)
    if (s.how) console.log(s.how)
    if (s.means) console.log(`[new] ${en(s.means)}`)
    if (en(s.tr)) console.log(`[small] ${en(s.tr)}`)
    if (s.k === 'rule') console.log('[small drawing] as in the picture')
    if (s.pick) console.log(`[choose] ${s.pick.join(' | ')}`)
    if (s.tiles) console.log(`[tiles] ${s.tiles.join(' | ')}`)
    if (s.k === 'order') console.log(`[pieces, mixed up] ${s.ok[0].split(' · ').sort().join(' | ')}`)
    console.log(s.do ? `What to do: ${s.do}` : '[Next]')
  } else {
    let tries = 0
    for (const t of said) {
      let g
      if (write) g = judge(s, t, { lesson: L, tries })
      else if (s.k === 'say') g = { as: 'yours to judge', say: `It goes: ${s.ok[0]}` }
      else if (s.k === 'order') g = order(s, t.split(' | '), tries)
      else if (s.wrong?.[t]) g = { as: 'slip', say: `${s.wrong[t]} ${s.hint}` }
      else g = s.ok.some((o) => plain(o) === plain(t)) ? { as: 'right', say: 'Right.' } : tries ? { as: 'wrong', say: `It was: ${s.ok[0]}` } : { as: 'slip', say: s.hint }
      console.log(`"${t}" → ${g.say}${['wrong', 'unknown', 'near'].includes(g.as) && g.was ? ` ${g.was}` : ''}${g.why ? ` ${g.why}` : ''}${['right', 'near', 'yours to judge', 'unknown'].includes(g.as) ? `\n${react(t)}` : ''}${s.after && ['right', 'near', 'unknown'].includes(g.as) ? `\n[picture] ${L.pics[s.after]}` : ''}${g.as === 'wrong' ? `\nThen once more, later: ${s.again ? [s.again.sit, s.again.de, s.again.show, s.again.do].filter(Boolean).join(' / ') : 'the same one'}` : ''}`)
      if (['slip', 'mark'].includes(g.as)) tries++
      if (['right', 'near', 'wrong', 'unknown', 'yours to judge'].includes(g.as)) break
    }
  }
}
