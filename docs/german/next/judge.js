// What the app says to a written answer. The table in german/phases/1.4/lesson.md, from the top: the first line that fits.
// judge(step, text, { lesson, name, tries }) gives { as: 'right' | 'near' | 'but' | 'slip' | 'mark' | 'unknown' | 'wrong', say, was, why }
//   tries: how many mistakes there have been in this task. as 'wrong' means: was is shown, with what was wrong in why, and the task comes back.
//   name: what the learner is called, if the app knows. Until then a name in was is …
// In a lesson: but, slips and common are [{ if, say }]. if: a whole answer, '~x' has x in it, '^x' starts with x, '?x' ends with a question mark, and | between several.
//   too: right answers with German from outside the lesson. to: who is spoken to, when no right answer says so.
//   common also has about: 'me' or 'you' (for tasks about yourself, or about the other person), has: a word that the right answer must have, and right: true if it's no mistake.
//   again.same: { Kemal: 'Paul' } the second sentence is the same task with other names, so the right answers of the first count there too.
//   again.replies: true if its replies fit as well. again.words: what changes in them, { He: 'She' }
//   free: phrases that are good German before or after a right answer, whatever the task is. extra: words that are right German in one, but not what was asked for
//   does: what each phrase is for, so that the right phrase in the wrong place gets an answer. not: real words that look like a slip of the finger.
export const plain = (t) => (t.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").match(/[\p{L}\d]+('[\p{L}]+)?/gu) ?? []).join(' ')
const loose = (t) => plain(t).replaceAll('ß', 'ss').replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue')
const bare = (t) => plain(t).replaceAll('ß', 'ss').replaceAll('ä', 'a').replaceAll('ö', 'o').replaceAll('ü', 'u')
const HOLE = 'Nnamee', BEING = /^(b[a-zäöü]{1,4}|ist?|am|are|är|sind|seid|heter|is)$/
export const fill = (t, name) => t.replaceAll('<name>', name ?? 'Robin')
const has = (t, x) => ` ${t} `.includes(` ${x} `)
// One letter: 'missing', 'extra', 'other', or 'swapped' for two that changed places. a is the right word
function one(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return ''
  let i = 0, j = 0
  while (i < a.length && a[i] === b[i]) i++
  while (j < a.length - i && j < b.length - i && a.at(-1 - j) === b.at(-1 - j)) j++
  if (Math.max(a.length, b.length) - i - j <= 1) return a.length > b.length ? 'missing' : a.length < b.length ? 'extra' : 'other'
  return a.length === b.length && a.length - i - j === 2 && a[i] === b[i + 1] && a[i + 1] === b[i] ? 'swapped' : ''
}
// Words that are never somebody's name: how the same thing starts in the learner's other languages, and what else people are
const OTHER = "i i'm am my name is the jag är heter mitt namn hej hello hi and you och dig inte ej ingen not no gut gute hier nicht nich kein keine von aus svensk svenska schwedisch schwede schwedin swedish müde krank student studentin lehrer lehrerin hungrig allein fertig spät sie ist sind der die das ein eine auch sehr so es da glücklich froh traurig katze kaktus tisch mann frau mädchen junge kind nachbar nachbarin lottes mein meine dein deine ihr enkel enkelin mieter freund freundin gast ingenieur ingenieurin schweden köln deutscher deutsche familie neffe nichte und oder aber ein neu neue ny new hund deutsch englisch komme wohne suche lebe lerne spreche arbeite mag habe möchte will kann gehe brauche wie wer wo was geht geht's nach från from en ett trött tired happy glad old gammal här here nett kind snäll heiße heisse heiss heißt heisst".split(' ')
const SV = 'hej hejsan hallå tack jag är heter mitt namn och dig ny god dag vad va'.split(' '), EN = "hello i i'm am my is thanks thank you and new what".split(' ')
const FOREIGN = OTHER.slice(0, OTHER.indexOf('gut'))
export const WORDS = (L) => new Set([OTHER, L && [L.new, L.know, L.old, L.names, L.rule?.forms]].flat(2).filter(Boolean).flatMap((w) => plain(w).split(' ')))
// A badly written bin isn't a name either, where the verb is missing. In Ich bin Ben it is
// Words from home that slip in around a right sentence, with the German one where the lesson has it
/** The same, for words that stand where a German one should */
const WORD = { jag: 'Swedish', är: 'Swedish', ny: 'Swedish', dig: 'Swedish', tack: 'Swedish', i: 'English', am: 'English', are: 'English', you: 'English', new: 'English', thanks: 'English' }
const HOME = { nej: 'Swedish', nä: 'Swedish', no: 'English', hej: 'Swedish', hejsan: 'Swedish', hallå: 'Swedish', och: 'Swedish', and: 'English', inte: 'Swedish', not: 'English', jo: 'Swedish', yes: 'English', men: 'Swedish', but: 'English' }, OFF = /^(?:nen|nine|nain|näin|nien|neine|nin)$/
const VERB = /^(b[ieu]*n+|b[ei]+[ms]?|bn|bins?|biin|hei.*|heter|heis.*)$/
// The same sentence? <name> is any one to three words that the lesson doesn't know
function same(want, got, name, own, inside, open = inside) {
  const w = plain(want.replaceAll('<name>', HOLE)), verb = / (bin|heiße|heisse|heiss|ist|bist|am|är|heter|is) /.test(` ${w} `)
  const m = new RegExp(`${inside ? '(?:^| )' : '^'}${w.replaceAll(plain(HOLE), '([^ ]+(?: [^ ]+){0,2}?)')}${open ? '(?= |$)' : '$'}`, 'gu')
  // Every place where it could stand, since the first one may hold a word that is no name
  for (let x; (x = m.exec(got)); m.lastIndex = x.index + 1) if (x.slice(1).every((n) => n === plain(name ?? '') || !/\d/.test(n) && !n.split(' ').some((y, i) => own?.has(y) || (!verb && !i && VERB.test(y))))) return true
  return false
}
export const fits = (rule, text, name, own) => rule.split('|').some((r) => {
  const [, how, what] = /^([~?^]*)(.*)$/s.exec(r)
  return (!how.includes('?') || /\?\s*$/.test(text)) && same(what, plain(text), name, own, how.includes('~'), /[~^]/.test(how))
})
// What is never too much: small words, a greeting, the name of whoever you talk to, and who you are. Gives every shorter way to read the answer
const SMALL = 'ja nein na ach ah oh hm doch hallo hi hey okay ok'.split(' '), FIRST = /^(?:hallo|hi|hey|ah|oh|ja|na|ach|okay|ok|gut|klar) /
const ASKS = /^(?:(?:ja|nein|na|ah|oh|hallo|hi|guten tag) )*bin ich(?= |$)/
const GREET = /^(guten tag|hallo|hi|hey)(?= |$)/
function shorter(got, s, L, oks, name) {
  const all = oks.map(plain), used = (x) => all.some((o) => has(o, x)), yesno = all.length > 0 && all.every((o) => /(^| )(ja|nein)( |$)/.test(o))
  const ours = [...(s.call ?? []).map(plain), ...(L?.names ?? []).map(plain), 'frau schäfer', 'frau schaefer'].filter((n) => (s.call ?? []).some((c) => plain(c) === n) || all.some((o) => has(` ${o} `.replaceAll(` bin ${n} `, ' '), n)) || (s.to ?? '').toLowerCase().includes(n) || (n.startsWith('frau') && (used('renate') || /Renate/.test(s.to))))
  const cut = [(t) => (name ? t.replace(new RegExp(`^${plain(name)} (?=ich bin ${plain(name)}( |$))`), '') : t), (t) => t.split(' ').filter((w, i, a) => !SMALL.includes(w) || used(w) || /^(ich|guten|wie)$/.test(a[i - 1]) || (/^(bin|bist)$/.test(a[i - 1]) && (a[i + 1] === 'du' || a[i + 1] === 'ich' || !/^(ja|doch)$/.test(w)))).join(' '), (t) => t.replace(/^(guten tag|hallo|hi|hey) /, ''), (t) => t.replace(FIRST, ''), (t) => t.replace(/^tag (?=.)/, 'guten tag '), (t) => t.replace(/ ja (?=komm )/, ' '), (t) => t.replace(/^(hi|hey)(?= |$)/, 'hallo'),
    ...ours.flatMap((n) => [(t) => t.replace(new RegExp(`^${n} `), ''), (t) => t.replace(new RegExp(` ${n}$`), ''), (t) => t.replace(new RegExp(`^(hallo|hi|hey|guten tag|danke|wie bitte|ja|nein) ${n}(?= |$)`), '$1'),
      // The name at the other end, or after who you are
      ...(name ? [(t) => t.replace(`ich bin ${plain(name)} ${n}`, `ich bin ${plain(name)}`)] : []),
      (t) => t.replace(new RegExp(`^(hallo|guten tag) (.+) ${n}$`), `$1 ${n} $2`), (t) => t.replace(new RegExp(`^${n} (hallo|guten tag)(?= |$)`), `$1 ${n}`)]),
    // Said twice, bitte nearly anywhere, hier and auch beside the word they go with, und between two sentences
    (t) => t.replace(/(?<![^ ])(ja|nein|danke|hallo|bitte) (?=\1(?: |$))/g, ''), (t) => t.replace(/^bitte /, ''), (t) => t.replace(/(?<! (?:ich|bin|bist|du|guten))(?<!wie) bitte$/, ''), (t) => t.replace(/(^| )(komm|rein|ja|nein|danke) bitte(?= )/, '$1$2'), (t) => t.replace(/ bitte (?=komm )/, ' '), (t) => t.replace(/(^| )(?:na |ja )?(?:gut|klar|okay|ok) (?=komm )/, '$1'), (t) => t.replace(/(^| )(ja|danke) (gern|gerne|klar)(?= |$)/, '$1$2'),
    (t) => t.replace(/(^| )du (?=bist du )/, '$1'), (t) => t.replace(/(^| )(auch|hier) (?=neu(?: |$))/, '$1'), (t) => t.replace(/ neu hier(?= |$)/, ' neu'), (t) => t.replace(/(^| )auch (?=ein )/, '$1'), (t) => t.replace(/(^| )(und|also) (?=(bist|ich|komm|wie) )/, '$1'),
    (t) => (name && !used(`ich bin ${plain(name)}`) ? ` ${t} `.replace(` ich bin ${plain(name)} `, ' ').trim() : t)]
  // What no right answer has is taken away at once, and the rest is tried in every combination
  const tidy = (t) => t.replace(/ +/g, ' ').trim(), always = [], maybe = []
  for (const p of [...(L?.free ?? []), ...(s.free ?? [])].map((p) => plain(fill(p, name ?? HOLE))).sort((a, b) => b.length - a.length)) (used(p) || /^(hallo|guten tag)$/.test(p) || (s.too ?? []).some((o) => has(plain(fill(o, name ?? HOLE)), p)) || all.some((o) => p.startsWith('ich bin ') && has(o, 'ich bin') && !/ (neu|ein hund)$/.test(p)) ? maybe : always).push((t) => tidy(` ${t} `.replace(` ${p} `, ' ')))
  const first = always.reduce((t, c) => c(t) || t, got), seen = new Set([got, first].filter(Boolean))
  for (const t of seen) for (const c of [...cut, ...maybe]) { const x = tidy(c(t)); if (x && seen.size < 400) seen.add(x) }
  // What every right answer has, and this reading lost: then nobody may ask for it
  const needs = [...ours.filter((n) => all.length && all.every((o) => has(o, n))), ...(all.length && all.every((o) => GREET.test(o)) ? ['guten tag', 'hallo', 'hi', 'hey'] : []), ...(yesno ? ['ja', 'nein'] : []), ...[...(L?.free ?? []), ...(s.free ?? [])].map((p) => plain(fill(p, name ?? HOLE))).filter((p) => all.length && all.every((o) => has(o, p)))].filter((x) => has(got, x))
  return [...seen].slice(1).map((t) => ({ t, whole: needs.every((x) => has(t, x) || (/^(hi|hey)$/.test(x) && has(t, 'hallo'))) }))
}
const count = (words) => words.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map())
// Word by word, the shortest way from the right answer to this one. Each step: [what, the right word's place, the learner's word's place]
//   same, soft (how it's written), spell (one letter), other (another word), gone, more. A word of the lesson is never a slip of the finger
function align(o, got, real, strict) {
  const A = plain(o).split(' '), B = got.split(' '), T = []
  const pair = (a, b) => { const x = loose(a), y = loose(b); return a === b ? ['same', 0] : x === y || (bare(a) === bare(b) && !strict.has(x) && !real.has(y)) ? ['soft', .1] : a === plain(HOLE) ? ['other', real.has(y) ? 1.9 : .5] : real.has(y) ? ['other', 1.9] : one(x, y) ? [x.length >= 5 && !strict.has(x) ? 'soft' : 'spell', .6] : ['other', 1.3] }, YESNO = (x) => x === 'ja' || x === 'nein'
  for (let i = 0; i <= A.length; i++) for (let j = 0; j <= B.length; j++) {
    const ways = []
    if (i && j) { const [k, c] = YESNO(A[i - 1]) && YESNO(B[j - 1]) && A[i - 1] !== B[j - 1] ? ['other', 3] : pair(A[i - 1], B[j - 1]), t = T[i - 1][j - 1]; ways.push({ c: t.c + c, way: [...t.way, [k, i - 1, j - 1]] }) }
    if (i) { const t = T[i - 1][j]; ways.push({ c: t.c + 1, way: [...t.way, ['gone', i - 1, j]] }) }
    if (j) { const t = T[i][j - 1]; ways.push({ c: t.c + 1, way: [...t.way, ['more', i, j - 1]] }) }
    (T[i] ??= [])[j] = ways.sort((a, b) => a.c - b.c)[0] ?? { c: 0, way: [] }
  }
  const { c, way } = T[A.length][B.length], off = way.filter(([k]) => k !== 'same')
  return { o, A, off, c: [...A].sort().join() === [...B].sort().join() && off.length ? Math.min(c, .9) : c, met: way.length - off.length }
}
const start = (o, got) => { const a = plain(o).split(' '), b = got.split(' '), i = a.findIndex((w, n) => w !== b[n]); return i < 0 ? a.length : i }
export const about = (s) => s.about ?? (/\bich bin\b/i.test(s.ok?.[0] ?? '') ? 'me' : /\bbist du\b/i.test(s.ok?.[0] ?? '') ? 'you' : '')
// The sentence that comes when the first one was missed. It has only its own replies and the common ones
const CLEAR = ['why', 'free', 'to', 'show', 'tiles', 'react', 'ear', 'de', 'who', 'r', 'wrong', 'deaf', 'quiet', 'enough', 'after', 'hide', 'sound', 'lines', 'friend', 'later', 'truth', 'alone', 'bye']
const swap = (t, map) => (Object.keys(map).length ? t.replace(new RegExp(`(?<!\\p{L})(${Object.keys(map).join('|')})(?!\\p{L})`, 'giu'), (w) => { const k = Object.keys(map).find((x) => x === w) ?? Object.keys(map).find((x) => x.toLowerCase() === w); return k ? (k === w ? map[k] : map[k].toLowerCase()) : w }) : t)
export function second(s) {
  const a = s.again; if (!a) return s
  const both = { ...Object.fromEntries(Object.entries(a.same ?? {}).map(([x, y]) => [y, x])), ...a.same }, turn = (list) => (a.replies ? (list ?? []).map((b) => ({ ...b, if: swap(b.if, both), say: swap(b.say, a.words ?? {}) })) : [])
  return { ...s, ...Object.fromEntries(CLEAR.map((k) => [k, undefined])), ...a, k: s.k === 'build' && !a.tiles ? 'reply' : s.k, ok: a.ok ?? [], but: [...(a.but ?? []), ...turn(s.but)], slips: [...(a.slips ?? []), ...turn(s.slips)], too: [...(a.too ?? []), ...(a.same ? [...(s.ok ?? []), ...(s.too ?? [])].map((o) => swap(o, both)) : [])] }
}

/** Outside the lesson nobody has just seen what came before, so some steps have another line there. By then you know who is under the table */
export const alone = (s) => (s?.alone ? { ...s, sit: s.alone, ...(/^(?:Mila is under|The table)/.test(s.alone) && { to: 'Mila', but: (s.but ?? []).filter((b) => !/don't know yet/.test(b.say)) }) } : s)

export function judge(s, text, { lesson: L, name, tries = 0 } = {}) {
  const got = plain(text), own = WORDS(L), nobody = new Set([...own, ...(L?.typos ?? []).filter((w) => w !== plain(name ?? ''))]), raw = [...(s.ok ?? []), ...(s.too ?? [])]
  if (!got) return { as: 'empty' }
  const typed = !['gap', 'write', 'build'].includes(s.k), G = got.split(' '), seen = text.match(/[\p{L}\d]+(['’][\p{L}]+)?/gu) ?? G
  // Whoever hasn't said their name yet may have said it here. Only what stands right after bin (or a slip of it) or heiße counts
  const said = name ?? (() => { const i = G.findIndex((w, n) => n && !nobody.has(w) && !/\d/.test(w) && (/^(bin|heiße|heisse|är|heter|am|is)$/.test(G[n - 1]) || (n > 1 && G[n - 2] === 'ich' && (VERB.test(G[n - 1]) || /^(bist|ist)$/.test(G[n - 1]))) || (G[n - 1] === 'ich' && !VERB.test(w) && (/^\p{Lu}/u.test(seen[n]) || n === G.length - 1)))); return i < 0 ? null : seen[i] })()
  const mine = (t) => fill(t, said ?? HOLE), show = (t) => { const x = t.replaceAll(HOLE, '…').replaceAll('….', '…'); return typed || /\s/.test(x) ? (/[.?!…]$/.test(x) ? x : `${x}.`) : x }
  const oks = (s.ok ?? []).map(mine), hit = raw.find((o) => same(o, got, name, nobody))
  if (hit) return { as: 'right', say: 'Right.', was: show(mine(hit)) }
  // Der Kemal, die Mila: people do say that, and it changes nothing
  const plainer = typed && [...(L?.names ?? []), said].filter(Boolean).reduce((t, n) => t.replace(new RegExp(`(?<=(?:^|[^\\p{L}])(?:bin|bist|nicht)\\s+)(?:der|die)\\s+(?=${n.replace(/[^\p{L}\d ]/gu, '.')}(?!\\p{L}))`, 'giu'), ''), text)
  if (plainer && plainer !== text) { const r = judge(s, plainer, { lesson: L, name, tries }); return r.as === 'right' ? { ...r, was: text.trim() } : r }
  const slipped = (s.slips ?? []).some((x) => fits(x.if, text, name, nobody))
  // Right, but for a word from home
  const abroad = typed && !slipped && G.find((w) => (HOME[w] || OFF.test(w)) && w !== plain(name ?? ''))
  if (abroad && G.length > 1 && judge(s, seen.filter((_, n) => G[n] !== abroad).join(' '), { lesson: L, name, tries }).as === 'right') {
    const w = seen[G.indexOf(abroad)], from = HOME[abroad]
    return tries ? { as: 'wrong', say: 'Not that either. It goes like this:', was: show(oks[0]), why: from ? `*${w}* is ${from}.` : '' } : { as: 'slip', say: `The rest is right. ${from ? `*${w}* is ${from}. ${/^(?:och|and|inte|not|men|but)$/.test(abroad) ? 'You can leave it out.' : 'You know the German word.'}` : `Look at *${w}* again.`}`, was: show(oks[0]) }
  }
  // In your own life it's somebody the app has never heard of
  if (s.friend && !slipped && G.length > 2 && !(s.but ?? []).some((b) => fits(b.if, text, name, nobody))) { const i = seen.findIndex((w, n) => /^\p{Lu}/u.test(w) && !nobody.has(G[n]) && !/^(bin|heiße|heisse)$/.test(G[n - 1] ?? '') && (n ? !new RegExp(`[.!?]\\s*${w}`).test(text) : /^\S+\s*[,!]/.test(text))); const small = /^(?:(?:ja|na) )?(?:hallo |hi |guten abend )?(?:ja )?komm rein (\p{Ll}{2,})$/u.exec(got)?.[1] ?? /^(?:hallo|hi|guten abend) (\p{Ll}{2,}) komm rein$/u.exec(got)?.[1]; if (i < 0 && small && !nobody.has(small) && !HOME[small] && !/^(?:schnell|bitte|doch|mal|jetzt|los|endlich|ruhig|gern|gerne|sofort|da|so|ja|nur|freund|freundin)$/.test(small)) return { as: 'near', say: 'Right. A name has a capital letter:', was: text.trim().replace(new RegExp(`(?<!\\p{L})${small}(?!\\p{L})`, 'u'), (w) => w[0].toUpperCase() + w.slice(1)) }; if (i >= 0) { const r = judge({ ...s, friend: false }, text.replace(seen[i], ''), { lesson: L, name, tries }); return r.as === 'right' ? { ...r, was: text.trim() } : r } }
  // First of all ich and du, sentence by sentence, in every task and however much is right around them. Nothing kind is said before this
  const LIKE = new Set('ist bis ben binn är am are is'.split(' ').filter((w) => ![L?.new, L?.know, L?.old].flat().some((x) => x && plain(x) === w)))
  const broken = (typed || s.k === 'build') && ((L?.rule?.forms ?? []).includes('bist') || (L?.old ?? []).includes('bist')) ? text.split(/[.!?,;:…]+/).map((x) => plain(x).split(' ')).flatMap((w) => w.flatMap((v, i) => { const near = [w[i - 1], w[i + 1]], who = { bin: ['du', 'ich'], bist: ['ich', 'du'] }[v]; return (who ? near.includes(who[0]) && !near.includes(who[1]) : LIKE.has(v) && (near.includes('ich') || near.includes('du'))) ? [[near[0] === 'ich' || near[0] === 'du' ? `${near[0]} ${v}` : `${v} ${near[1]}`, near.includes('ich') && !(LIKE.has(v) && near[0] === 'du') ? 'ich' : 'du']] : [] }))[0] : undefined
  // Where one sentence says it all, more may stand around it, as long as it's German from the lesson that is true here. Anything else: only that sentence, please
  if (s.enough && !broken && fits(`~${name ? fill(s.enough, name) : s.enough}`, text, name, nobody) && ![...(s.slips ?? [])].some((x) => fits(x.if, text, name, nobody))) {
    const me = plain(name ?? said ?? HOLE), key = plain(name ? fill(s.enough, name) : s.enough).replace(plain(HOLE), me), gone = (t, x) => ` ${t} `.replaceAll(' ', '  ').replaceAll(` ${x.replaceAll(' ', '  ')} `, ' ').replace(/ +/g, ' ').trim()
    const rest = [key, `ich bin ${me}`, 'ich bin neu', 'ich bin nicht mila', `du bist nicht ${me}`, 'du bist nicht kemal', 'du bist nicht neu', 'du bist nicht ich', 'du bist mila', 'nicht kemal', 'nicht du', 'hallo mila', 'hallo', 'und du', 'mila', 'und', 'klar', 'genau', 'stimmt', 'quatsch', 'bitte', ...SMALL].reduce(gone, got), home = rest.split(' ').find((w) => HOME[w] && w !== me)
    if (home) return tries ? { as: 'wrong', say: 'Not that either. It goes like this:', was: show(oks[0]), why: `*${home}* is ${HOME[home]}.` } : { as: 'slip', say: `*${home}* is ${HOME[home]}. The rest is enough without it.`, was: show(oks[0]) }
    return rest ? { as: 'but', say: `*${key.replace(me, name ?? said ?? '…').replace(/^./, (c) => c.toUpperCase()).replace(/ mila$/, ' Mila')}* is right. This time only that.` } : { as: 'right', say: 'Right.', was: text.trim() }
  }
  const COMMON = (L?.common ?? []).filter((c) => (!c.about || c.about === about(s)) && (!c.has || oks.some((o) => has(plain(o), c.has === '<name>' ? plain(said ?? HOLE) : c.has))) && (!c.only || oks.every((o) => plain(o).startsWith(c.only) && plain(o).split(' ').length < 4))), BUT = [...(s.but ?? []), ...COMMON.filter((c) => c.right)]
  const but = !broken && BUT.find((b) => fits(b.if, text, name, nobody) && !(name && b.if === '<name>' && got !== plain(name))); if (but) return { as: 'but', say: but.say }
  const less = typed ? shorter(got, s, L, oks, said) : []
  if (less.some(({ t }) => raw.some((o) => same(o, t, name, nobody)))) return { as: 'right', say: 'Right.', was: text.trim() }
  // The right answer that is nearest to this one. What the app says, and what it shows after a second mistake, both come from comparing these two
  const strict = new Set([...(L?.rule?.strict ?? []), ...(L?.strict ?? [])].map(loose)), real = new Set([...own, ...(L?.not ?? []).map(plain)].map(loose)), known = new Set([L?.new, L?.know, L?.old, L?.names, said ?? HOLE].flat().filter(Boolean).flatMap((w) => plain(w).split(' ')))
  // From too only one that greets the way you did
  const hi = GREET.exec(got)?.[1], pool = [...oks, ...(hi ? (s.too ?? []).map(mine).filter((o) => plain(o).startsWith(`${hi} `) && !oks.some((x) => plain(x).startsWith(`${hi} `)) && plain(o).split(' ').every((w) => known.has(w))) : [])]
  const ways = [got, ...less.filter((x) => x.whole).map((x) => x.t).sort((a, b) => b.length - a.length).slice(0, 24)].flatMap((t, n) => pool.map((o) => ({ ...align(o, t, real, strict), t, n })))
  // One word for an answer: a slip in it is still a slip
  const best = ways.sort((a, b) => a.c + (a.n ? .2 : 0) - b.c - (b.n ? .2 : 0) || start(b.o, got) - start(a.o, got))[0], close = best.met > 0 || (best.A.length === 1 && best.off.length === 1 && ['soft', 'spell'].includes(best.off[0][0])), near = close ? best.o : oks[0], A = plain(near).split(' '), T = best.t.split(' '), off = close ? best.off : []
  const my = (w) => seen[G.indexOf(w)] ?? w, cased = (w) => { const x = near.match(/[\p{L}\d]+('[\p{L}]+)?/gu) ?? []; return x.find((y) => plain(y) === w) ?? w }
  const mixed = off.length > 0 && [...A].sort().join() === [...T].sort().join(), [how, a, b] = off.length === 1 ? off[0] : []
  const far = (a, b) => b !== plain(name ?? '') && !real.has(loose(b)) && !SV.includes(b) && !EN.includes(b) && !BEING.test(b) && (a[0] !== b[0] || Math.abs(a.length - b.length) > 2)
  const alone = G.filter((w) => /^(bin|bist)$/.test(w) || LIKE.has(w)).length, cap = (t) => { const i = plain(text).split(' ').findIndex((w, n, a) => `${w} ${a[n + 1]}` === t); return i < 0 ? t : `${seen[i]} ${seen[i + 1]}` }
  const isName = (w) => (L?.names ?? []).some((n) => plain(n) === w)
  // Nothing says what was wrong, or only that the order was: what can still be said for sure
  const why = () => {
    const t = because(), has2 = (x) => has(got, x) && !has(plain(near), x)
    if (mixed && (typed || s.k === 'build') && !(s.why ?? []).some((x) => fits(x.if, text, name, nobody))) { if (has(plain(near), 'bist du') && has2('du bist')) return '*Du bist* tells. A question starts with *bist*.'; if (/^bist du/.test(plain(near)) && !/^bist/.test(got)) return 'A question starts with *bist*.'; if (has(plain(near), 'ich bin') && has2('bin ich')) return ASKS.test(got) ? '*Bin ich* asks. An answer starts with *ich*.' : 'Here *ich* goes first, and then *bin*.' }
    if (s.k === 'gap') { const off = [...new Set(A.filter((w, i) => w !== G[i] && /^(bin|bist)$/.test(w)))]; if (off.length && G.length === A.length) return off.map((w, n) => `${n ? 'with' : 'With'} *${w === 'bin' ? 'ich' : 'du'}* it's *${w}*`).join(', and ') + '.' }
    if (t) return t
    if (has(plain(near), 'und du') && has2('bist du')) return 'To ask back it\'s *und du*, without *bist*.'
    const from = (list) => G.find((w) => list.includes(w) && !has(plain(near), w)), sv = from(SV), en = from(EN)
    return sv ? `*${my(sv)}* is Swedish.` : en ? `*${my(en)}* is English.` : ''
  }
  const because = () => {
    const mine = (s.why ?? []).find((x) => fits(x.if, text, name, nobody)); if (mine) return mine.say
    if (broken && alone < 2 && about(s) === 'you' && broken[1] === 'ich' && !oks.some((o) => has(plain(o), 'ich'))) return "You wrote *ich*. That's yourself. To somebody else it's *bist du*."
    if (broken && alone < 2 && broken[1] === 'ich' && has(plain(near), 'du bist') && !has(plain(near), 'ich')) return "You wrote *ich*. That's yourself. To somebody else it's *du bist*."
    if (broken && alone < 2 && about(s) === 'me' && broken[1] === 'du') return `You wrote *${cap(broken[0])}*. About yourself it's *ich bin*.`
    if (broken && (alone > 1 || !about(s))) return `You wrote *${cap(broken[0])}*. With *${broken[1]}* it's *${{ ich: 'bin', du: 'bist' }[broken[1]]}*.`
    if (mixed) return 'You had the same words in another order.'
    // Another phrase of the lesson stands there instead. What it's for is the only thing that is surely true
    const phrase = Object.entries(L?.does ?? {}).find(([p]) => ` ${got}`.endsWith(` ${plain(p)}`) && !has(plain(near), plain(p)))
    if (about(s) === 'me' && !has(plain(near), 'du bist') && !has(got, 'ich bin') && / du bist( |$)(?!.*(paul|kemal|mila|renate))/.test(` ${got}`)) return "You wrote *du bist*. About yourself it's *ich bin*."
    if (about(s) === 'you' && /(^| )(ich bin|bin ich)( |$)/.test(got) && !has(plain(near), 'ich bin') && !/(^| )(bist|du)( |$)/.test(got)) return "You wrote about yourself. To somebody else it's *bist du*."
    if (phrase && off.length > 1 && s.k === 'write') return `*${phrase[0].replace(/[?!.]$/, '')}* wasn't in it this time.`
    if (phrase && off.length > 1) return `*${phrase[0]}* ${phrase[1]}`
    // Only when most of it was right can the words be compared one by one
    if (off.filter(([k]) => k !== 'more').length > best.met && A.length > 1) return ''
    const list = off.filter(([, a]) => A[a] !== plain(HOLE)), pair = ([k]) => !['gone', 'more'].includes(k), BE = { test: (w) => /^(b[a-zäöü]{1,4}|ist?|am|are|är|sind|seid|heter|is)$/.test(w) && (/^bist?n?$/.test(w) || !known.has(w)) }, ruled = list.find(([k, a, b]) => pair([k]) && { bin: 1, bist: 1 }[A[a]] && BE.test(T[b]) && has(got, { bin: 'ich', bist: 'du' }[A[a]]))
    const one = ([k, a, b]) => {
      if (k === 'gone') return `You left out *${cased(A[a])}*.`
      if (k === 'more') return !real.has(loose(T[b])) || BE.test(T[b]) || raw.some((o) => has(plain(o), T[b])) ? '' : `*${my(T[b])}* was one word too many.`
      const who = { bin: 'ich', bist: 'du' }[A[a]]
      if (who && !BE.test(T[b])) return ''
      // Two words of different kinds say nothing about each other
      if (k === 'other' && !who && known.has(T[b]) && !(isName(A[a]) && isName(T[b]))) return ''
      return `You wrote *${my(T[b])}*. ${who && has(plain(near), who) ? `With *${who}* it's *${A[a]}*.` : `It's *${cased(A[a])}*.`}`
    }
    if (list.length < 2) return list.length ? one(list[0]) : ''
    if (list.length === 2 && list.every(pair) && list.every(([k, a, b]) => k !== 'other' || (BE.test(T[b]) && BE.test(A[a])) || (isName(A[a]) && isName(T[b])))) return `You wrote *${my(T[list[0][2]])}* and *${my(T[list[1][2]])}*. It's *${cased(A[list[0][1]])}* and *${cased(A[list[1][1]])}*.`
    if (list.length === 2 && list.every(([k]) => k === 'gone') && list[1][1] === list[0][1] + 1) return `You left out *${list.map(([, a]) => cased(A[a])).join(' ')}*.`
    return ruled ? one(ruled) : ''
  }
  const no = (say, as = 'slip') => (tries ? { as: 'wrong', say: `Not that either. It goes like this${near.includes(HOLE) ? ', with your own name in it' : ''}:`, was: show(near), why: why() || (broken ? `You wrote *${cap(broken[0])}*. With *${broken[1]}* it's *${{ ich: 'bin', du: 'bist' }[broken[1]]}*.` : '') } : { as, say, was: show(near), ...(broken && off.length === 1 && as === 'slip' && has(plain(near), broken[1]) && { kind: 'You\'d be understood.' }) })
  if (/(^| )bist du$/.test(got) && !has(got, 'wer bist du') && oks.length && oks.every((o) => has(plain(o), 'und du'))) return no('*Bist du* needs something after it. To ask back, think of “and you?”. The table said it in two words.')
  // A misspelled verb after ich, and then a name
  if (typed && about(s) === 'me') { const i = G.indexOf('ich'); if (i >= 0 && G[i + 2] && !own.has(G[i + 1]) && G[i + 1].length < 5 && !VERB.test(G[i + 1]) && /^\p{Ll}/u.test(seen[i + 1])) return no('*Ich* is right. Look at the word after it.') }
  // More than one sentence: the word beside the wrong one says which
  if (broken && (alone > 1 || !about(s))) return no(`*${broken[1] === 'ich' ? 'Ich' : 'Du'}* is right. Look at the word beside it.`)
  // One letter off in the name of somebody in the lesson isn't your own name
  if (typed) for (const n of L?.names ?? []) { const i = G.findIndex((w) => !nobody.has(w) && w !== plain(name ?? '') && one(plain(n), w)); if (i >= 0 && raw.some((o) => has(plain(o), plain(n)) && same(o, G.map((w, k) => (k === i ? plain(n) : w)).join(' '), name, nobody))) return { as: 'near', say: 'Right. It\'s written like this:', was: show(text.trim().replace(seen[i], n)) } }
  const slip = [...(s.slips ?? []), ...COMMON.filter((c) => !c.right)].find((x) => fits(x.if, text, name, nobody) && !(mixed && /missing/.test(x.say)))
  // In a dictation something else may be off too. Then that is said at once
  if (slip) { const there = plain(slip.if.replace(/[|~?]/g, ' ')).split(' '), too = s.k === 'write' && off.find(([k, , j]) => ['soft', 'spell', 'other'].includes(k) && !there.includes(T[j])); return no(slip.say + (too ? ` And look at *${my(T[too[2]])}* once more.` : '')) }
  if (broken) return no(`*${broken[1] === 'ich' ? 'Ich' : 'Du'}* is right. Look at the word beside it.`)
  for (const { t, whole } of less) if (whole && !(/^(ja|nein)$/.test(t) && has(got, 'ich bin'))) { const x = BUT.find((y) => fits(y.if, t, name, nobody)); if (x) return { as: 'but', say: x.say } }
  // Said to somebody who isn't there
  if (typed) for (const n of (L?.names ?? []).map(plain)) if (has(got, n) && G[G.indexOf(n) - 1] !== 'bin' && !(s.to ?? '').toLowerCase().includes(n) && !oks.some((o) => has(plain(o), n)) && raw.some((o) => same(o, ` ${got} `.replace(` ${n} `, ' ').trim(), name, nobody))) return no(`*${my(n)}*? Look who you're talking to.`)
  // The beginning of a right answer. Or its end
  if (typed && !tries && pool.some((o) => plain(o).startsWith(`${got} `))) return { as: 'but', say: `Right so far. Once more: ${s.do}` }
  // A phrase of the lesson that is for something else
  const other = typed && Object.entries(L?.does ?? {}).find(([p]) => [got, ...less.map((x) => x.t)].includes(plain(p)))
  if (other && !has(plain(oks[0]), plain(other[0]))) return no(`*${other[0]}* ${other[1]} Once more: ${s.do}`)
  // One word more, in an answer that is whole without it
  const more = typed && off.length === 1 && how === 'more' && ((L?.extra ?? []).includes(T[b]) || !real.has(loose(T[b]))) && !A.includes(T[b])
  if (more) return tries ? no() : { as: 'but', say: `The rest is right. This time without *${my(T[b])}*.` }
  // The name is there, and then comes more than a name
  if (typed && /^(hallo |guten tag )?ich bin [^ ]/.test(got) && (s.ok ?? []).every((o) => /ich bin <name>\.?$/i.test(o))) return tries ? no() : { as: 'but', say: /ich bin [^.!?]+[.!?]+\s*\S/i.test(text) ? 'Right. This time only who you are.' : '*Ich bin* is right. This time only your name after it.' }
  const end = typed && pool.filter((o) => plain(o).endsWith(` ${got}`)).sort((x, y) => x.length - y.length)[0]
  if (end && !how) return no('The end is right. Something comes before it.')
  const glued = oks.find((o) => o.includes(' ') && plain(o).replaceAll(' ', '') === got.replaceAll(' ', ''))
  if (glued) return { as: 'near', say: 'Right. It\'s written like this:', was: show(glued) }
  // Spelling that doesn't matter: ss for ß, ae for ä, one letter in a long word. Never in what the rule is about, and never into another word
  if (off.length && off.every(([k]) => k === 'soft')) return { as: 'near', say: 'Right. It\'s written like this:', was: show(near) }
  const hard = off.filter(([k]) => k !== 'soft')
  if (hard.length === 1 && !(hard[0][0] !== 'more' && A[hard[0][1]] === plain(HOLE))) {
    const [k, i, j] = hard[0], w = my(T[j])
    // Your own name, where somebody else is meant
    if (k !== 'gone' && typed && name && T[j] === plain(name)) return no(`*${w}* is you. Who are you talking to, or about?`)
    if (k === 'spell') { const even = A[i].length === T[j].length, x = even ? A[i] : loose(A[i]), y = even ? T[j] : loose(T[j]); return no({ missing: `One letter is missing ${y === x.slice(1) ? 'at the start of' : y === x.slice(0, -1) ? 'at the end of' : 'in'} *${w}*.`, extra: `One letter in *${w}* is too many.`, other: `One letter in *${w}* is wrong.`, swapped: `Two letters in *${w}* have changed places.` }[one(x, y) || 'other']) }
    if (k === 'gone' && s.k !== 'write' && (typed || i < A.length - 1)) return no(j ? `One word is missing after *${my(T[j - 1])}*.` : 'One word is missing at the start.')
    if (k === 'more' && typed) return no(`The rest is right, but *${w}* is one word too many.`)
    // A word the lesson doesn't know, and nothing like the one that was meant. It may well be right
    if (k === 'other' && typed && A.length > 1 && far(A[i], T[j]) && !HOME[T[j]] && !WORD[T[j]]) return { as: 'but', say: `The rest is right. I don't know *${w}*, so this time with a word from the lesson.` }
    if (k === 'other' && typed && A.length > 1) return no((HOME[T[j]] || WORD[T[j]]) && A[i] !== 'tag' ? `The rest is right. *${w}* is ${HOME[T[j]] ?? WORD[T[j]]}. You know the German word.` : `The rest is right. Look at *${w}* again.`)
  }
  if (typed && mixed) return no(A.length > 2 ? 'The words are right. Look at their order.' : 'Both words are right. Swap them.')
  if (!typed) {
    const i = A.findIndex((w, n) => w !== G[n])
    if (i < 0) return no(`Right up to *${cased(A.at(-1))}*. What comes after it is too much.`, 'mark')
    if (!i) return no(s.k === 'write' ? 'Listen again from the start.' : 'Look at the first word. Another one goes there.', 'mark')
    return no(`Right up to *${cased(A[i - 1])}*. ${s.k === 'write' ? 'Listen again from there.' : i >= G.length ? 'Something is missing after it.' : 'Look at what comes after it.'}`, 'mark')
  }
  // Every word is from the lesson, and still it isn't on any list. Then it's for the learner to try again, and no miss
  if (!tries && G.every((w) => (own.has(w) && !FOREIGN.includes(w)) || SMALL.includes(w) || w === plain(said ?? ''))) return { as: 'but', say: `I can't make that fit here. Once more: ${s.do}` }
  return tries ? no() : { as: 'unknown', say: `I can't judge this one. Here is one that's right${near.includes(HOLE) ? ', with your own name in it' : ''}:`, was: show(near) }
}

// Pieces in order: how far it is right
export function order(s, said, tries = 0) {
  const want = s.ok[0].split(' · ')
  if (s.ok.includes(said.join(' · '))) return { as: 'right', say: 'Right.' }
  const but = (s.but ?? []).find((x) => { const [a, b] = x.if.split(' before '); return said.indexOf(a) < said.indexOf(b) && said.filter((p) => p !== a).join() === want.filter((p) => p !== a).join() })
  if (but) return { as: 'but', say: but.say }
  const i = want.findIndex((w, n) => w !== said[n])
  return tries ? { as: 'wrong', say: 'It went like this.', was: want.join(' ') } : { as: 'slip', say: i ? `Right up to *${want[i - 1]}* Listen again from there.` : s.hint }
}
/** Another hint for whoever writes the same wrong answer twice: the right sentence with the first letter of what was wrong. It never writes out a word that wasn't there. Nothing if that would give all of it */
export function holes(was, mine) {
  const W = was.split(' '), M = plain(mine).split(' '), long = (w) => `${['', 'One letter', 'Two letters', 'Three letters', 'Four letters', 'Five letters', 'Six letters', 'Seven letters'][w.length] ?? `${w.length} letters`}.`
  if (W.length === 1) return `It starts with *${was[0]}*, and has ${plain(was).length} letters.`
  // The words are right, and only their order isn't. A gap would point at a word that was fine
  if (plain(was).split(' ').sort().join() === [...M].sort().join()) return W.length < 3 ? '' : /^bist du /.test(plain(was)) ? 'A question starts with *bist*.' : / bist du /.test(` ${plain(was)} `) && !` ${plain(mine)} `.includes(' bist du ') ? 'The question starts with *bist*, and then *du*.' : / ich bin /.test(` ${plain(was)} `) && !` ${plain(mine)} `.includes(' ich bin ') ? 'Here *ich* goes first, and then *bin*.' : `It starts with *${W[0].replace(/[^\p{L}]+$/u, '')}*.`
  const lost = [], out = W.map((w) => { const i = M.indexOf(plain(w)); if (i < 0) return w.replace(/[\p{L}'’]+/u, (x) => { lost.push(x); return x.length < 2 ? '_' : `${x[0]}${'_'.repeat(x.length - 1)}` }); M.splice(0, i + 1); return w })
  if (lost.length === W.length) return `It starts with *${lost[0][0]}*. The first word has ${lost[0].length} letters.`
  return lost.length ? `Here it is, with ${lost.length === 1 ? 'a gap' : 'gaps'}: *${out.join(' ')}*${lost.length === 1 ? ` ${long(lost[0])}` : ''}` : ''
}
