// The doorbells on the screen. The rules and the houses are in bells.js, the drawings in bellsart.js
// bells(R, A): R is saved while you're in the middle. A: { S, top, draw, field, keys, keep, missed, done }
import { el, p, btn, text, draw, sound, speak, hush, pic, canSay as hasVoice } from './ui.js'
import { SIGNS } from './pictures.js'
import ART from './bellsart.js'
import { plain } from './judge.js'
import { LEVELS, PLACE, PAINTED, house, sign, holds, says, means, against, wrongFloor, reply, note, mine, cards } from './bells.js'

const STORY = [null, ['', 'One floor more here. So there is *im zweiten Stock* too, two flights up. And from now on nothing is painted on the wall.', 'And across the street. Kemal had a lot of polish.'], [''], ['', 'The next house. The same intercom.']]
const WORDS = [null, { 'Ich wohne': 'I live, in a house or a town', nicht: 'not. Swedish *inte*', unten: 'downstairs, at the bottom', 'im ersten Stock': 'on the first floor, one flight up. Swedish *en trappa upp*', 'im zweiten Stock': 'two flights up', oben: 'upstairs, at the top. *Ganz oben*: right at the top' }, { 'Wo kommst du her?': 'Where are you from? *Woher kommst du?* is the same', 'Kommst du aus Köln?': 'Are you from Cologne?', 'Bist du neu?': 'Are you new?', 'Bist du müde?': 'Are you tired?', 'Ich bin nicht müde.': 'I\'m not tired' }, { 'Hier ist Anna.': 'This is Anna, on an intercom', 'Otto ist oben.': 'Otto is upstairs', 'im zweiten Stock': 'on the second floor, two flights up' }]
const PARCEL = { Otto: ['another pillow', 'a blanket with sleeves', 'an alarm clock. He gives it away at once'], Mira: ['a doormat', 'a map of the city, folded wrong', 'curtains. They don\'t fit'], Emre: ['a megaphone. The whole house goes quiet', 'two hundred cards that say *Hallo!*'], Anna: ['a hat, for lifting when you meet people', 'a bicycle bell. She says *Guten Tag* to it'], Simon: ['a letter from the ear doctor, the third', 'a doorbell that is twice as loud'], Lena: ['a second rain hat, for when the first one is wet', 'three kilos of fish from home'], Aylin: ['a book with only questions in it', 'a letter. It ends with *Und du?*'], Ben: ['a drum', 'five kilos of coffee'] }
const FACT = { müde: [['another pillow', 'an alarm clock, returned'], ['five kilos of coffee', 'a drum']], neu: [['a doormat', 'curtains. They don\'t fit'], ['a card: ten years in the same house', 'a doormat. The old one has a hole']] }
const WHY = { nicht: '*nicht* is not', unten: '*unten* is at the bottom', oben: '*oben* is at the top', 'ganz oben': '*ganz oben* is right at the top', 'im ersten Stock': '*im ersten Stock* is one flight up', 'im zweiten Stock': '*im zweiten Stock* is two flights up' }
// For whoever can't see where a window is, when nothing is painted beside it
const SPOT = { 3: ['bottom window', 'middle window', 'top window'], 4: ['bottom window', 'second window from the bottom', 'third window from the bottom', 'top window'] }
const AT = ['At the bottom', 'On the first floor', 'On the second floor', 'Right at the top']

export function bells(R, A) {
  const S = A.S, B = (S.bells ??= { seen: [], street: [], won: {}, met: {} }); let h = null, look = -1
  const first = LEVELS.slice(1).findIndex((_, n) => B.won[n + 1] !== true) + 1 || 3, open = (l) => S.unit > 0 || S.lesson >= LEVELS[l].from
  const load = () => { if (R.seed) h = house(R.level, R.n, R.seed, R.not) }
  const deal = (n) => { R.not = B.seen.slice(-40); R.n = n; R.seed = 1 + Math.floor(Math.random() * 1e6); load(); B.seen = [...B.seen, sign(h)].slice(-60); Object.assign(R, { at: 1, put: {}, sel: null, win: null, heard: {}, read: {}, cross: {}, crossing: false, clue: null, moved: false, owe: false, english: false, rings: 0, short: false, asked: {}, texts: [], cost: 0, back: false, answer: false, mine: '', said: null, slips: 0, text: '', phase: 'place' }) }
  const go = (x) => { Object.assign(R, x); hush(); A.keep(R); A.draw() }
  const start = (l) => { Object.assign(R, { level: l, solved: 0, solo: false, silent: false }); if (B.met[l]) deal(0); else R.phase = 'words'; go({}) }
  const quiet = () => S.mute || !hasVoice(), who = (f) => h.names.find((n) => h.home[n] === f), at = (f) => h.names.find((n) => R.put[n] === f), up = () => h.names.every((n) => n in R.put), over = () => ['won', 'lost'].includes(R.phase), ears = () => h.level !== 2
  // Large letters on a small phone: the notes say *Köln* in place of *from Köln*
  const tight = () => innerHeight < 46 * parseFloat(getComputedStyle(document.documentElement).fontSize) && innerHeight > 480
  const say1 = (n) => { if (!quiet()) speak([[n, h.line[n].de]], { S }) }
  const hear = (n) => { if (R.heard[n]) return; R.heard[n] = true; if (quiet()) R.silent = true; A.keep(R); A.draw(); say1(n) }
  const place = (n, f) => { const there = at(f); if (there && there !== n) { if (n in R.put) R.put[there] = R.put[n]; else delete R.put[there] } R.put[n] = f; go({ sel: null, win: null, crossing: false, moved: true, ...(R.phase === 'nein' && { phase: 'place' }) }) }

  const person = (n) => { if (over()) return; if (R.win !== null) { if (ears() && !R.heard[n] && !(n in R.put)) return hear(n); const f = R.win; place(n, f); return ears() && hear(n) } go({ sel: R.sel === n ? null : n, crossing: false }); if (ears() && R.sel === n) hear(n) }
  const floor = (f) => {
    if (over()) return h.level === 2 ? R.phase === 'won' && go({ phase: 'ask', win: f, free: true, said: null, text: '' }) : (go({ sel: who(f) }), say1(who(f)))
    if (R.sel && R.crossing) { const c = R.cross[R.sel] ?? []; R.cross[R.sel] = c.includes(f) ? c.filter((x) => x !== f) : [...c, f]; return go({}) }
    if (R.sel) return at(f) === R.sel ? go({ sel: null }) : place(R.sel, f)
    if (at(f) && ears()) return person(at(f))
    go({ win: R.win === f ? null : f })
  }
  /** What this window has said doesn't go with the plate on it */
  const denied = (put) => { for (let f = h.floors - 1; f >= 0; f--) { const n = h.names.find((x) => put[x] === f), x = (R.asked[f] ?? []).find((a) => h.notes[n][a.k] !== h.notes[who(f)][a.k]); if (x) return { f, n, ...x } } return null }
  function ring() {
    if (h.names.every((n) => R.put[n] === h.home[n])) {
      const gave = parcel(); B.street.push({ l: h.level, home: [...Array(h.floors).keys()].map(who), gave, said: [...Array(h.floors).keys()].map((f) => (h.line?.[who(f)] ? [h.line[who(f)].de] : (R.asked[f] ?? []).map((a) => a.short)).filter(Boolean)) }); B.street = B.street.slice(-60); R.solved++; return go({ phase: 'won', sel: null, win: null, gave })
    }
    R.rings++; const c = ears() && against(h, R.put)
    if (c && R.rings === 1) A.missed(cards(says(c, h.floors)))
    if (R.rings > 1 || h.once) {
      const words = ears() ? h.clues.filter((x) => !holds(x, R.put)).map((x) => says(x, h.floors)) : [denied(R.put)?.short ?? missing(R.put).ask]
      A.missed([...new Set(words.flatMap(cards))]); R.wrong = { ...R.put }; R.put = { ...h.home }
      go({ phase: 'lost', sel: null, win: null })
    } else go({ phase: 'nein', sel: null, win: null, moved: false, english: false, owe: !ears() && R.cost < h.questions, ...(c && h.level === 1 && { heard: { ...R.heard, [c.who]: true }, read: { ...R.read, [c.who]: true } }), clue: c && h.level === 1 ? { who: c.who, f: R.put[c.about], de: says(c, h.floors), en: means(c, h.floors) } : null })
    if (!quiet()) speak([['you', 'Nein!'], ...(R.phase === 'nein' && R.clue ? [[R.clue.who, R.clue.de]] : [])], { S })
  }
  function ask() {
    const w = who(R.win), log = (R.asked[R.win] ??= []), r = reply(h, w, R.text, { asked: log.map((x) => x.k), said: R.texts, back: R.answer, open: R.free, short: R.short, me: A.S?.name ?? '' }); if (!r) return
    if (r.whole) R.short = true
    const said = { me: R.text, ...r }
    if (r.as === 'slip') { R.slips++; said.show = R.slips > 1 && r.right; if (said.show) A.missed(cards(r.right)) } else { R.slips = 0; R.text = '' }
    if (r.as === 'mine') { R.answer = false; R.mine = mine(said.me) || R.mine } else if (r.as !== 'slip') R.answer = false
    if (r.as === 'fact' && !R.free) {
      log.push({ k: r.k, short: r.short }); R.texts.push(said.me); (R.evening ??= []).push(said.me); R.cost++; R.owe = false
      // Nobody asks back what you've just told them
      if (R.cost >= h.back && !R.back && !r.told) { said.de += ' Und du?'; R.answer = said.de; R.back = true }
    }
    go({ said }); if (!quiet()) speak([['you', said.de]], { S })
  }
  function parcel() {
    const all = h.names.flatMap((n) => { const N = h.notes?.[n]; return N ? ['müde', 'neu'].filter((k) => h.names.some((x) => h.notes[x][k] !== N[k])).flatMap((k) => FACT[k][N[k] ? 0 : 1].map((x) => [n, x])) : PARCEL[n].map((x) => [n, x]) })
    // Somebody was talked about, and the parcel knows
    const about = h.level === 3 && h.names.map((n) => h.names.find((x) => x !== n && h.line[n].de.includes(`${x} ist`) && /müde|neu/.test(h.line[n].de))).find(Boolean), last = B.street.slice(-4).map((x) => x.gave?.[1]), ok = all.filter(([n, x]) => !last.includes(x) && (!about || n === about)), l = ok.length ? ok : all, [n, x] = l[R.seed % l.length]
    return [n, x === 'a drum' ? (h.names.includes('Otto') ? 'a drum. Otto shuts his window' : 'a drum. The house next door shuts its windows') : x]
  }
  const gave = ([n, x]) => `The parcel is for ${n}: ${x}.`.replace(/\*\.$/, '*').replace(/([.!?])\.$/, '$1')

  // ── What it looks like ──
  const svg = (x) => draw(x), sex = () => (h.names.includes('Jan') ? 'man' : 'woman'), shade = (n) => { const N = h.notes[n], some = (k) => N[k] && h.names.some((x) => !h.notes[x][k]); return ART.win[`${sex()}${some('müde') ? 'Tired' : some('neu') ? 'New' : 'Wave'}`] }
  const windowOf = (f) => { const n = at(f), t = who(f); if (over()) return h.level === 2 ? shade(t) : ART.win[t === 'Otto' && R.phase === 'won' ? 'OttoAsleep' : t]; return h.level === 2 ? ART.win.shut : n ? ART.win.lit : ART.win.dark }
  const painted = () => h.level === 2 || over() || (h.level === 1 && !R.n)
  const front = () => el('div', { className: `house f${h.floors}${over() ? ' over' : ''}` }, el('div', { className: 'roof', ariaHidden: 'true' }, svg(ART.roof)), Array.from({ length: h.floors }, (_, i) => h.floors - 1 - i).map((f) => {
    const n = at(f), log = R.asked[f] ?? [], bad = R.phase === 'nein' && R.clue?.f === f, off = R.sel && !over() && (R.cross[R.sel] ?? []).includes(f), gone = h.names.filter((x) => (R.cross[x] ?? []).includes(f)), name = painted() ? PAINTED[h.floors][f] : SPOT[h.floors][f]
    return el('button', { type: 'button', lang: painted() ? 'de' : 'en', className: `floor ${R.sel && !over() ? 'free' : ''} ${bad ? 'bad' : ''}`, ariaPressed: String(R.win === f || (!!n && R.sel === n)), ariaLabel: `${name}: ${n ?? 'no name'}${log.length ? `. You heard ${log.map((x) => x.short).join(', ')}` : ''}${gone.length ? `. Not ${gone.join(', ')}` : ''}`, onclick: () => floor(f), ...{ k: `floor ${f}` } },
      el('span', { className: 'win', ariaHidden: 'true' }, svg(windowOf(f))), el('span', { className: 'paint', lang: 'de' }, painted() && PAINTED[h.floors][f], log.length && !over() ? el('small', { lang: 'de', textContent: log.map((x) => x.short).join(', ') }) : '', !over() && ears() && gone.length > 0 && el('small', { className: 'gone' }, gone.map((x) => el('s', { textContent: x })))),
      el('span', { className: `plate ${n ? '' : 'none'} ${off ? 'off' : ''}` }, off ? svg(SIGNS.x) : n ?? '')) }))
  const people = () => el('div', { className: 'people notes' }, h.order.map((n) => el('button', { type: 'button', className: `who ${n in R.put ? 'put' : ''} ${ears() ? 'face2' : ''}`, ariaPressed: String(R.sel === n), onclick: () => person(n), k: `who ${n}` },
    ears() && svg(ART.faces[n]), el('span', {}, el('b', { textContent: n }), el('small', { textContent: ears() ? (n in R.put ? '' : R.heard[n] ? (quiet() ? 'Seen' : 'Heard') : quiet() ? 'Read' : 'Listen') : note(h.notes[n], h, tight()).join(', ') })), h.level === 2 && n in R.put && el('small', { className: 'there', lang: 'de', textContent: PAINTED[4][R.put[n]] }))))
  const say = (as, ...kids) => el('div', { className: `say ${as}`, role: 'status' }, as !== 'story' && svg(SIGNS[as]), kids)
  /** The chosen one, under the house: what they say, to hear again, and to read when you've heard it */
  const line = (n) => { const all = quiet() || R.read[n] || over(); return el('div', { className: 'told' }, !quiet() && el('button', { type: 'button', className: 'ear', ariaLabel: `Hear ${n} again`, onclick: () => say1(n) }, draw(SIGNS.ear)), el('div', {}, all ? el('p', {}, el('b', { textContent: `${n}: ` }), el('span', { lang: 'de', textContent: h.line[n].de })) : el('div', { className: 'tiles hear' }, el('b', { textContent: `${n}:` }), btn('Read it', () => { R.read[n] = true; go({}) })), over() && el('small', { textContent: h.line[n].en }))) }
  const todo = () => help() && el('div', { className: 'todo' }, p(help(), 'do help'), R.sel && ears() && btn(R.crossing ? 'Done' : 'Cross out', () => go({ crossing: !R.crossing }), R.crossing ? 'rec' : ''))
  const left = () => `${h.questions - R.cost} left`
  const top = () => A.top(h?.level === 2 && !over() ? `${h.questions - R.cost} ${h.questions - R.cost === 1 ? 'question' : 'questions'} left` : 'The doorbells', !R.solo && LEVELS[R.level].houses.length > 1 ? { n: R.n, all: LEVELS[R.level].houses.length, of: LEVELS[R.level].houses.length, cut: R.n + (over() ? 1 : 0) } : null)
  const mid = (...x) => el('div', { className: 'mid game' }, ...x), bar = (...x) => el('div', { className: 'bar' }, ...x), two = (a, b) => el('div', { className: 'two' }, a, b)
  /** A line from before. It can be heard again when there's a voice for it */
  const heard = (n, de, who = 'you') => el('div', { className: 'told' }, !S.mute && hasVoice([[who, de]], S.name) ? el('button', { type: 'button', className: 'ear', ariaLabel: `Hear: ${de}`, onclick: () => speak([[who, de]], { S }) }, draw(SIGNS.ear)) : el('span'), el('div', {}, el('p', {}, el('b', { textContent: `${n}: ` }), el('span', { lang: 'de', textContent: de }))))
  const street = (big) => { const l = B.street.filter((x) => x.home), from = Math.max(0, l.length - 12), x = l[look]; return l.length > 0 && [el('div', { className: `street${big ? ` big n${Math.min(12, Math.max(3, l.length))}` : ''}` }, l.slice(from).map((_, i) => el('button', { type: 'button', ariaPressed: String(look === from + i), ariaLabel: `House ${from + i + 1}`, onclick: () => { look = look === from + i ? -1 : from + i; A.draw() } }, svg(ART.street[(from + i) % 3 + (from + i === l.length - 1 && big ? 3 : 0)]))), big && Array.from({ length: Math.max(0, 3 - l.length) }, () => el('div', { className: 'dark' }, svg(ART.street[6])))), p(x ? `${x.home.toReversed().join(', ')}, from the top. ${gave(x.gave)}` : 'Tap a house to see who lives there.', x ? 'do' : 'soft'), big && x?.said && x.home.map((n, f) => (x.said[f] ?? []).map((de) => heard(n, de, n))).toReversed()] }
  const sounds = () => hasVoice() && btn(S.mute ? 'Sound on again' : 'Can\'t listen now', () => { S.mute = !S.mute; B.muted = S.mute; go({}) }, 'quiet')

  function levels() {
    // In the trial all three can be played, so none says after which lesson it opens
    const MIN = ['', '3 min', '4 min', '3 min'], P = pic('plates', 'Kemal at the front door with a rag in his hand. Beside him a bucket full of name plates, and post on the steps.'); P.classList.add('tall')
    return [A.top('The doorbells'), mid(P, el('h1', { textContent: 'Who lives where?' }), p('Kemal has polished all the name plates, and now they\'re in a bucket. Put them back, and ring.'),
      el('div', { className: 'list' }, [1, 2, 3].map((l) => el('button', { type: 'button', className: `row2 ${l === first ? 'here' : ''}`, onclick: () => start(l) }, el('span', { textContent: LEVELS[l].name }), el('small', { textContent: `${B.won[l] === 'read' ? 'Solved, by reading. ' : B.won[l] ? 'Solved. ' : ''}${MIN[l]}` })))), street() && el('h2', { textContent: 'Your street' }), street()),
    bar(btn(`Go on: ${LEVELS[first].name}, ${MIN[first]}`, () => start(first), 'main'))]
  }
  const words = () => [A.top(LEVELS[R.level].name), mid(p(LEVELS[R.level].line), el('div', { className: 'means' }, Object.entries(WORDS[R.level]).map(([de, en]) => el('div', {}, el('b', { lang: 'de', textContent: de }), el('span', {}, text(en)), !quiet() && el('button', { type: 'button', className: 'ear', ariaLabel: `Hear ${de}`, onclick: () => speak([['you', de]], { S }) }, draw(SIGNS.ear))))), R.level !== 2 && sounds()), bar(btn('To the first house', () => { B.met[R.level] = true; deal(0); go({}) }, 'main'))]

  /** What an answer means, or why it was none, in one line. All there is room for above a keyboard */
  const brief = (r) => (r.as === 'slip' ? '' : r.near ? 'Right. You see how it\'s written.' : r.whole ? `In full: *${r.whole}*` : r.en ? `${r.en}${r.as === 'again' ? ' Put *auch* in it.' : ''}` : r.tr ? r.tr : R.free ? '' : r.as === 'asked' ? 'You had heard that.' : r.as === 'same' ? 'True of all four.' : r.unsure ? 'I can\'t judge this one.' : '')
  const home = () => { document.activeElement?.blur(); go({ phase: R.free ? 'won' : R.rings && !R.moved ? 'nein' : 'place', win: null, free: false, said: null, text: '', tips: false, answer: false }) }
  function asking() {
    const r = R.said, f = R.win, can = R.free || R.cost < h.questions || R.answer, log = R.asked[f] ?? []
    return [A.top(R.free ? 'Ask what you like' : `${PAINTED[4][f]}, ${left()}`), mid(
      el('div', { className: 'shutter' }, el('span', { className: 'win' }, svg(R.free ? shade(who(f)) : windowOf(f))), el('div', {}, el('b', { lang: 'de', textContent: PAINTED[4][f] }), el('small', { lang: 'de', textContent: R.free ? who(f) : log.map((x) => x.short).join(', ') || '…' }))),
      r && el('div', { className: `talk ${r.as}` }, el('div', { className: 'line' }, el('small', { textContent: 'You' }), el('span', { lang: 'de', textContent: r.near || r.me })), el('div', { className: 'line' }, el('small', { textContent: R.free ? who(f) : 'They' }), el('span', { lang: 'de', textContent: r.de }), r.en && el('small', { textContent: r.en })),
        r.near && p('Right. It\'s written like this:', 'soft'), r.tr && p(r.tr, 'soft'), r.as === 'other' && p(R.free ? 'I can\'t judge that one. Try their name, or *Warum?*' : 'I can\'t judge this one. It cost nothing.', 'soft'), r.unsure && p('I can\'t judge this one.', 'soft'), r.as === 'again' && p('Ask it another way: with *auch* in it, or say something about yourself first, and then *Und du?* It cost nothing.', 'soft'), r.whole && p(`The whole question: *${r.whole}*`, 'soft'), r.as === 'asked' && !R.free && p('You had heard that. It cost nothing.', 'soft'), r.as === 'same' && !R.free && p('That\'s true of all four of them, so it cost nothing.', 'soft')),
      r && brief(r) && p(brief(r), 'brief'),
      r?.as === 'slip' && say('again', p(r.show ? `It goes like this: *${r.show}*` : r.hint)),
      can && p(R.answer ? 'They asked you something. Answering costs nothing. Or ask your next question.' : r?.as === 'slip' ? (r.show ? 'Write it once.' : 'Try again.') : R.free ? 'Ask what you like: their name, or why they\'re tired.' : 'Ask one thing, in German.', 'do'), R.answer && p('Answer, or ask on.', 'brief'),
      can ? A.field(R.text, (v) => { R.text = v; const b = document.getElementById('ask'); if (b) b.disabled = !v.trim() }) : p('That was the last question. Now the plates.', 'do'),
      !r && !R.free && can && p('Only an answer costs a question.', 'soft hint'), R.tips ? p(`From the notes: ${[['aus', 'where they\'re from'], ['neu', 'if they\'re new'], ['müde', 'if they\'re tired']].filter(([k]) => new Set(h.names.map((n) => h.notes[n][k])).size > 1).map(([, t]) => t).join(', or ')}.`, 'soft hint') : can && !R.free && btn('What can I ask?', () => go({ tips: true }), 'quiet hint'),
      !R.free && el('div', { className: 'mini' }, h.order.map((n) => p(`${n}: ${note(h.notes[n], h, true).join(', ')}`, n in R.put && R.put[n] !== f ? 'off' : '')))),
    bar(can && A.keys(), two(el('button', { type: 'button', className: can ? 'home' : 'main', ariaLabel: 'The house', onclick: home }, el('span', { textContent: 'The house' })), can ? Object.assign(btn(R.answer ? 'Answer' : 'Ask', ask, 'main'), { id: 'ask', disabled: !R.text.trim(), onpointerdown: (e) => e.preventDefault() }) : ''))]
  }

  function told() {
    const won = R.phase === 'won', last = R.solo || R.n + 1 >= LEVELS[R.level].houses.length
    const show = won ? [] : !ears() ? missed2() : [el('div', { className: 'tell' }, h.clues.filter((c) => !holds(c, R.wrong)).slice(0, 2).map((c) => el('div', { className: 'miss' }, !quiet() && el('button', { type: 'button', className: 'ear', ariaLabel: `Hear ${c.who} again`, onclick: () => speak([[c.who, says(c, h.floors)]], { S }) }, draw(SIGNS.ear)), el('div', {}, el('small', { textContent: c.who }), el('b', { lang: 'de', textContent: says(c, h.floors) }), el('small', { textContent: means(c, h.floors) })))))]
    const why = won || !ears() ? [] : [...new Set(h.clues.filter((c) => !holds(c, R.wrong)).slice(0, 2).flatMap((c) => [c.no && h.level < 3 && 'nicht', ...c.at.map((f) => PLACE[h.floors][f])]))].filter((w) => WHY[w]).map((w) => WHY[w])
    return [top(), mid(front(), ears() && R.sel && line(R.sel), won ? say('right', p('*Ja!* They all go up, and the lights come on.'), p(gave(R.gave)), R.mine && p(`On the stairs they tell each other that ${R.mine}.`), p(h.level === 2 ? 'The shutters are open. Tap a window and ask more. It costs nothing now.' : `Tap a window to ${quiet() ? 'read' : 'hear'} them once more.`, 'soft')) : say('wrong', p(`*Nein!* They go up by themselves, and the lights show where they live.${ears() ? ' This is what you missed:' : ''}`), show, why.map((w) => p(`${w}.`, 'soft')))),
      bar(btn(last ? 'Next' : 'The next house', () => { if (last) { if (R.solo && !ears() && won) B.won[2] = true; if (!R.solo && R.solved === LEVELS[R.level].houses.length && B.won[R.level] !== true) B.won[R.level] = ears() && R.silent ? 'read' : true; if (B.muted) S.mute = B.muted = false; look = -1; go({ phase: 'end' }) } else { deal(R.n + 1); go({}) } }, 'main'))]
  }
  /** Nothing they said spoke against it. What would have? It names whoever lives there only if nobody else would fit then */
  function missing(put) {
    const f = wrongFloor(h, put), n = h.names.find((x) => put[x] === f), t = who(f), k = ['aus', 'neu', 'müde'].find((x) => h.notes[n][x] !== h.notes[t][x]), fits = h.names.filter((x) => [...(R.asked[f] ?? []).map((y) => y.k), k].every((y) => h.notes[x][y] === h.notes[t][y]))
    return { f, n, ask: { aus: 'Wo kommst du her?', neu: 'Bist du neu?', müde: 'Bist du müde?' }[k], so: fits.length === 1 ? `that it's ${t}` : `that it isn't ${n}` }
  }
  function missed2() {
    const d = denied(R.wrong), m = !d && missing(R.wrong), N = d && h.notes[d.n]
    return p(d ? `${AT[d.f]} somebody told you: *${d.short}*. ${d.n} is ${d.k === 'aus' ? `from ${N.aus}` : `${N[d.k] ? '' : 'not '}${{ neu: 'new', müde: 'tired' }[d.k]}`}, so it couldn't be ${d.n}.` : `${AT[m.f]} you had put ${m.n}. *${m.ask}* would have shown ${m.so}.`)
  }
  function end() {
    const L = LEVELS[R.level], n = R.solo ? 1 : L.houses.length, all = R.solved === n, more = !R.solo && all && R.level < 3 && open(R.level + 1) ? R.level + 1 : 0
    // What you asked this evening, each once, to hear how it sounds
    const mine = [...new Map((R.evening ?? []).map((t) => [plain(t), t])).values()].slice(0, 8)
    return [A.top('The doorbells'), mid(el('h1', { textContent: all ? (n > 1 ? 'Every house is done' : 'Everybody is home') : n > 1 ? `${R.solved} of ${n}` : 'Not this time' }), p(all ? 'The plates are back, and the post is off the steps.' : 'The houses you didn\'t get aren\'t in your street. There are others.'), el('h2', { textContent: 'Your street' }), street(true) || p('Nobody yet.', 'soft'), mine.length > 0 && [el('h2', { textContent: 'What you asked' }), mine.map((t) => heard('You', t))]),
      bar(btn('Stop here', () => A.done(R), more || !all ? '' : 'main'), more ? btn(`Next: ${LEVELS[more].name}`, () => start(more), 'main') : btn('One more house', () => { R.solo = true; R.solved = 0; deal(L.houses.length - 1); go({}) }, all ? '' : 'main'))]
  }
  /** What to do now, in one line. Also read aloud by a screen reader */
  function help() {
    const n = R.sel
    if (n) return R.crossing ? `Tap where ${n} can't live.` : n in R.put ? `Tap where ${n} lives instead.` : Object.keys(R.heard).length < h.names.length && (h.level === 3 || !R.n) ? `${quiet() ? 'Read' : 'Hear'} them all, then place ${n}.` : `Tap where ${n} lives.`
    if (R.win !== null) return ears() ? Object.keys(R.heard).length < h.names.length ? 'Tap a name to hear it, and again to put it here.' : 'Now tap who lives here.' : R.cost < h.questions ? 'Ask, or tap a name to put it here.' : 'Tap a name to put it here.'
    if (up()) return R.owe ? 'Ask one more thing first. Then ring again.' : R.rings ? 'This is the last ring.' : h.once ? 'You can only ring once tonight. Are you sure?' : ears() ? '' : R.cost < h.questions ? 'Ring, or ask some more.' : 'Ring.'
    return ears() ? (Object.keys(R.heard).length === h.names.length ? 'Tap somebody, then their window.' : quiet() ? 'Tap somebody, and read.' : 'Tap somebody, and listen.') : R.cost < h.questions ? 'Tap a window to ask.' : 'Put up the plates, then ring.'
  }
  function view() {
    if (R.phase === 'levels') return levels(); if (R.phase === 'words') return words(); if (R.phase === 'end') return end(); if (R.phase === 'ask') return asking(); if (over()) return told()
    const nein = R.phase === 'nein' && !R.sel && R.win === null, c = R.clue, sure = R.win !== null && h.level === 2 && (R.cost < h.questions || R.answer), story = h.level === 2 && h.once && !R.cost && !R.said && !Object.keys(R.put).length ? 'Tonight you can only ring once. And one of them doesn\'t like hearing the same question twice.' : !Object.keys(R.put).length && !Object.keys(R.heard).length && !R.solo && STORY[h.level][R.n]
    const here = () => btn('Ask here', () => go({ phase: 'ask', said: null, text: '', slips: 0 }), 'main')
    const box = () => say('again', c ? [p('*Nein!* Tap a plate to move it, then ring again.', 'do'), p(`${c.who} said:`), p(`*${c.de}*`, 'was'), R.english ? p(c.en, 'soft') : el('div', { className: 'tiles hear' }, !quiet() && sound('Again', () => speak([[c.who, c.de]], { S })), btn('In English', () => go({ english: true })))] : p(`*Nein!* says the house. ${!ears() && denied(R.put) ? 'One plate doesn\'t fit what they told you. Read under the windows again.' : ears() ? `Somebody is in the wrong place, and they don\'t say who. ${quiet() ? 'Read' : 'Hear'} them again, and read the one you aren\'t sure of.` : 'Somebody is in the wrong place, and they don\'t say who.'}`), p(R.owe ? 'Ask one more thing first. Then ring again.' : 'Move the plates. Then ring once more.', 'do'))
    return [top(), mid(front(), story && p(story, 'story'), nein ? box() : [ears() && (R.sel || (c && !up())) && line(R.sel ?? c.who), todo()], people(), h.level === 3 && !R.sel && sounds()),
    bar(sure ? (up() && !R.owe && (!R.rings || R.moved) ? two(btn(R.rings ? 'Ring again' : 'Ring', ring), here()) : here()) : Object.assign(btn(R.rings ? 'Ring again' : 'Ring', ring, 'main'), { disabled: !up() || R.owe || (R.rings > 0 && !R.moved) }))]
  }
  /** What a screen reader says after a tap */
  const live = () => { if (!h || ['levels', 'words', 'end'].includes(R.phase)) return ''; if (R.phase === 'ask') return R.said ? `${R.said.de} ${R.said.show ? `It goes like this: ${R.said.show}` : R.said.hint ?? brief(R.said)}. ${R.free ? '' : `${left()}.`}` : ''
    if (R.phase === 'won') return `Ja! They all go up, and the lights come on. ${gave(R.gave)}`; if (R.phase === 'lost') return `Nein! They go up by themselves, and the lights show where they live. ${ears() ? `You missed: ${h.clues.filter((c) => !holds(c, R.wrong)).map((c) => `${c.who}: ${says(c, h.floors)}`).join(' ')}` : ''}`
    if (R.phase === 'nein' && !R.sel && R.win === null) return `Nein! ${R.clue ? `Not there. ${R.clue.who} said: ${R.clue.de}` : 'Somebody is in the wrong place.'} ${R.owe ? 'Ask one more thing first. Then ring again.' : 'Move the plates, then ring again.'}`; return `${R.sel && ears() && (quiet() || R.read[R.sel]) ? `${h.line[R.sel].de} ` : ''}${help()}` }
  return { begin() { if (!R.phase) R.phase = 'levels'; load(); A.keep(R); A.draw() }, view, live, back() { if (R.phase !== 'ask') return false; home(); return true }, key: () => `${R.phase} ${R.n} ${R.phase === 'ask' ? R.win : ''} ${R.solo}`, left: () => 1, tasks: () => 1, get state() { return R.phase } }
}
