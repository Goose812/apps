// The pictures of lesson 1 that aren't in places.mjs. What each must show is in phases/1.8/lesson1.mjs, and so is what must be seen when there's only room for a strip
import { s, o, k, ks, at, crop, rim } from './wood.mjs';
import { renate, mila, milaBack, kemal, paul, paulBack, THICK, THIN } from './people.mjs';
import { kitchen, wall, frame, steps, grinder, ARM, FIST, LADLE, cup } from './places.mjs';
const W = 390, H = 260, done = (list) => list.map(([f, q]) => [f, q, 'done']), pic = (...l) => crop(l.flat(), 0, 0, W, H);
const doorway = (x0 = 94, x1 = 296) => [...s('wall2', `M${x0} 0L${x1} 0L${x1} 260L${x0} 260z`), ...at(x0 - 94, 0, 1, frame().slice(0, 1)), ...at(x1 - 296, 0, 1, frame().slice(1, 2)), ...ks('ink', [`M${x0 - 8} 10L${x0 - 8} 250`, `M${x1 + 8} 10L${x1 + 8} 250`], THIN, { blunt: .6 })];
const box = (x, y, z = 1, r = 0) => at(x, y, z, [...s('straw', 'M-34 -24L34 -24L33 0L-33 0z'), ...s('cream', 'M-38 -34L38 -34L38 -22L-38 -22z')], r);
export const case_ = (x, y, z = 1, r = 0) => at(x, y, z, [...k('ink', 'M-13 -72Q-12 -86 0 -86Q12 -86 13 -72', THICK, { blunt: .8 }), ...s('leaf', 'M-43 -72L43 -72L43 0L-43 0z'), ...ks('ink', ['M-27 -71L-27 -1', 'M27 -71L27 -1'], THIN, { blunt: .8 }), ...s('straw', 'M-7 -70L7 -70L7 -62L-7 -62z')], r);
/** Somebody who goes on below the picture */
export const bust = (list, a = 20, b = 172) => [...s('ink', `M${a} 237L${b} 237L${b + 4} 300L${a - 4} 300z`), ...list];
/** The parcel, tied with string */
const parcel = (x, y, z = 1, r = 0) => at(x, y, z, [...s('straw', 'M-32 -26L32 -26L32 26L-32 26z'), ...ks('ink', ['M-31 0L31 0', 'M0 -25L0 25'], THIN, { blunt: .9 }), ...ks('ink', ['M0 0L-9 -8L-3 -10z', 'M0 0L9 -8L3 -10z'], THIN, { blunt: .8 })], r);
/** Fingers round an edge, seen from the front */
export const grip = (x, y, z = 1, r = 0) => at(x, y, z, [...s('cream', 'M-11 9L-12 -6Q-10 -13 0 -13Q11 -13 12 -5L10 9z'), ...ks('ink', ['M-5 -11L-4 0', 'M1 -12L1 0', 'M7 -11L6 0'], THIN, { blunt: .5 })], r);
const tile = (x, y, w, h) => [...s('cream', `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}z`)];
// Where the app sets the names on the bells: [x, y, size, text]
export const WORDS = {
  hands: [[122, 62, 30, 'ich bin', 'middle'], [300, 62, 30, 'du bist', 'middle']],
  // Lotte is on the lid, and your name is on the slip
  bells: [[100, 47, 24, 'Schäfer'], [219, 97, 28, '<name>', 'middle'], [273, 165, 22, 'LOTTE', 'middle']],
  street: [[228, 50.5, 17.8, 'Schäfer, 3. Stock'], [228, 89.5, 17.8, 'Nowak, 2. Stock'], [228, 128.5, 17.8, 'Kaya, 1. Stock'], [228, 167.5, 17.8, 'Becker']],
};

const bell = (x, y) => [...o('ink', x, y, 10, 10, 12), ...done(o('cream', x, y, 5.5, 5.5, 9))];
const boots = at(0, 0, 1, [...s('ink', 'M138 262L140 236Q150 224 162 236L164 262z'), ...s('ink', 'M172 262L174 236Q186 224 196 236L198 262z'), ...ks('cream', ['M145 244Q151 238 157 244', 'M180 244Q186 238 191 244', 'M145 252Q151 246 157 252', 'M180 252Q186 246 191 252'], THIN, { blunt: .4 })]);
function street() {
  return pic(wall([[120, 120, 60], [290, 110, 60]], 220), s('floor', 'M0 212L390 212L390 262L0 262z'), ks('ink', ['M0 212L390 212'], THICK, { blunt: .8 }), ks('ink', ['M224 214L210 260', 'M330 214L346 260', 'M96 214L78 260', 'M12 236L82 236', 'M222 238L338 238'], THIN, { blunt: .6 }),
    // the door, with a step
    at(-20, 0, 1, [s('ink', 'M48 8L178 8L178 212L48 212z'), done(s('terra', 'M56 16L170 16L170 206L56 206z')), ks('ink', ['M113 18L113 204'], THIN, { blunt: .9 }), done([...s('cream', 'M64 24L106 24L106 92L64 92z'), ...s('cream', 'M120 24L162 24L162 92L120 92z')]), ks('leaf', ['M70 52Q82 38 100 34', 'M126 52Q138 38 156 34', 'M70 62Q84 50 102 44'], THIN), ks('ink', ['M66 106L104 106L104 194L66 194L66 105', 'M122 106L160 106L160 194L122 194L122 105'], THIN, { blunt: .9 }), o('straw', 121, 146, 5, 5, 8),
    s('cream', 'M38 206L188 206L192 220L34 220z')].flat()),
    // four bells
    s('straw', 'M184 20L386 20L386 186L184 186z'), ...[0, 1, 2, 3].map((i) => [...bell(203, 44 + i * 39), ...tile(220, 29 + i * 39, 161, 30)]),
    case_(30, 262, .9), boots);
}

/** Paul holds the parcel up to her. You come up behind him */
function up() {
  const body = at(206, 34, .96, paulBack());
  return pic(wall([[250, 110, 90]]), doorway(20, 196), at(24, 38, .92, bust(renate('calm'))), steps.slice(0, 0),
    s('ink', 'M246 262L228 196L204 154L226 142L270 190L292 262z'), ks('cream', ['M232 164L256 200'], THIN), s('cream', 'M202 152L225 140L229 148L207 161z'), rim(body.slice(0, 1)), body, parcel(208, 112, .86, -6), grip(211, 138, 1, -28));
}
const cupped = [...s('ink', 'M30 262L22 214Q16 188 32 168L42 150L64 160L56 184Q54 196 66 214L84 262z'), ...ks('cream', ['M36 176Q28 196 38 226'], THIN), ...s('cream', 'M42 152L66 164L68 156L45 145z'), ...s('cream', 'M46 148L44 128Q44 108 58 96Q66 92 72 98L66 108L72 112L66 120L72 126L66 134L74 142L64 156z'), ...ks('ink', ['M58 108L66 108', 'M55 120L65 120', 'M56 132L65 134'], THIN, { blunt: .5 })];
/** The same door, and behind her what makes the noise */
function noise(on = true) {
  return pic(wall([[40, 110, 40]]), doorway(60, 372), s('leaf', 'M68 168L190 168L190 262L68 262z'), s('ink', 'M68 158L200 158L200 168L68 168z'), k('ink', 'M128 172L128 260', THIN, { blunt: .6 }), cup(88, 158), at(146, 158, 1.5, grinder(0, 0, on)),
    at(180, 24, 1, [...renate('puzzled'), ...rim(cupped.slice(0, 1)), ...cupped]));
}
const pointer = (r, x, y) => at(x, y, 1, at(-194, -166, 1, [...LADLE, ...FIST]), r);
/** Wide open. She has stepped aside, and the ladle says where to go */
function open() {
  const arm = [...s('ink', 'M300 262L284 222L236 206L226 178L204 186L214 226Q218 234 228 236L268 262z'), ...ks('cream', ['M222 222L214 192', 'M236 228L272 244'], THIN)];
  return pic(wall([[40, 110, 40]]), doorway(60, 376), s('floor', 'M60 222L376 222L376 262L60 262z'), k('ink', 'M60 222L376 222', THICK, { blunt: .8 }),
    // what there is to see inside: the window with the cactus, the table
    at(-14, 0, .92, kitchen(0).filter(([, q]) => q.every(([x, y]) => x > 86 && x < 262 && y < 124))), s('ink', 'M76 190L82 190L82 246L76 246z'), s('ink', 'M176 190L182 190L182 246L176 246z'), s('terra', 'M66 166L190 166L194 226L182 219L170 226L158 219L146 226L134 219L122 226L110 219L98 226L86 219L74 226L62 219z'), done([[84, 182], [112, 196], [140, 182], [168, 196]].flatMap(([x, y]) => o('cream', x, y, 3, 3, 7))), o('cream', 110, 164, 26, 5, 14), done([98, 112, 124].flatMap((x) => o('straw', x, 160, 7, 4, 9))),
    s('terra', 'M52 0L60 0L60 262L40 262L40 0z'), at(392, 30, -.94, bust(renate('pleased'))), rim(arm.slice(0, 1)), pointer(-52, 214, 178), arm, pointer(-52, 214, 178).slice(-5), frame().slice(1, 2).flatMap(() => []));
}
/** She looks over your head. Paul is back */
function back(what) {
  const P = at(-34, 22, 1.02, paul('puzzled', { look: [3, -1], open: what !== 'parcel' })), hold = what === 'parcel' ? [...parcel(80, 236, .95), ...grip(46, 240, 1, 80), ...grip(114, 240, 1, -80)] : what === 'glove' ? GLOVE : [];
  return pic(wall([[150, 110, 60]]), doorway(190, 392), at(384, 10, -1.02, bust(renate('annoyed'))), rim(P.slice(0, 1)), P, hold);
}
const GLOVE = [...s('ink', 'M150 262L160 214L186 216L188 262z'), ...s('cream', 'M160 216L186 216L186 206L160 206z'), ...s('terra', 'M164 196L158 168L164 164L170 182L171 150L179 149L181 180L184 152L192 153L192 184L198 164L204 166L200 198z'), ...s('cream', 'M158 208L158 196Q172 186 190 194L190 208z'), ...ks('ink', ['M166 196L166 206', 'M174 193L174 205', 'M182 193L182 205'], THIN, { blunt: .5 })];

/** Me and you, as hands. An open hand on a chest, and one that is held out to you */
function hands() {
  return pic(wall([[100, 150, 90], [290, 150, 90]]), s('leaf', 'M24 262L32 120Q72 92 104 86L122 106L140 86Q176 92 212 120L220 262z'), k('ink', 'M104 86L122 106L140 86', THICK, { blunt: .8 }), at(18, 76, 1.72, [...s('leaf', 'M4 112L16 84L44 72L56 88L44 112z'), ...s('cream', 'M42 74L50 58L60 50L78 44L82 48L70 56L87 52L90 57L73 62L88 61L90 66L72 69L83 71L83 76L68 76L56 88z'), ...ks('ink', ['M70 56L62 59', 'M73 62L64 64', 'M72 69L64 69'], THIN, { blunt: .5 }), ...s('cream', 'M50 62L49 44L55 42L60 54L58 64z')]),
    // the other one comes towards you
    s('straw', 'M392 262L392 176L330 168L312 196L340 262z'), ks('ink', ['M388 190L340 184'], THIN), s('cream', 'M336 166L318 152L292 146L226 151Q218 156 226 163L272 166L270 176L274 198L290 206L314 202z'), ks('ink', ['M274 166L302 164', 'M271 178L296 177', 'M274 190L297 189'], THIN, { blunt: .5 }), ks('ink', ['M296 150Q282 156 280 166'], THIN, { blunt: .5 }));
}

/** Kemal brings what is yours */
function carried() {
  return pic(wall([[195, 120, 110]]), doorway(), at(200, 92, .98, at(-100, -115, 1, kemal('worried', { look: [0, 3] })), 5), s('ink', 'M112 262L104 224L112 204L130 190L146 214L142 262z'), s('ink', 'M284 262L292 214L268 196L252 214L256 262z'), at(198, 300, 1.5, case_(0, 0).slice(1)), box(198, 192, 1.5), grip(134, 212, 1.15, 88), grip(262, 212, 1.15, -88));
}

const room = (...near) => [...wall(near), ...s('floor', 'M0 216L390 216L390 262L0 262z'), ...ks('ink', ['M0 217L390 217'], THICK, { blunt: .8 }), ...ks('ink', ['M10 236L120 235', 'M150 246L300 244', 'M250 231L385 232'], THIN)];
const chair = (x, y, z = 1) => at(x, y, z, [...s('wood', 'M-44 -96L-36 -96L-36 60L-44 60z'), ...s('wood', 'M36 -96L44 -96L44 60L36 60z'), ...s('wood', 'M-40 -90L40 -90L40 -76L-40 -76z'), ...s('wood', 'M-40 -62L40 -62L40 -50L-40 -50z'), ...ks('ink', ['M-36 -75L36 -75', 'M-36 -49L36 -49'], THIN, { blunt: .8 })]);
const press = [...s('ink', 'M140 240L150 206L172 196L190 166L206 176L192 212L166 240z'), ...ks('cream', ['M176 202L190 178', 'M186 210L200 184'], 4, { blunt: .6, solid: true }), ...s('cream', 'M188 168L186 154L192 144L202 142L222 138L223 144L208 149L210 158L206 176z'), ...ks('ink', ['M198 150L207 150', 'M198 157L208 157'], THIN, { blunt: .5 })];
/** Her own doorbell */
function ring() {
  return pic(room([110, 120, 100], [300, 110, 80]), at(22, 0, 1, kitchen(0).filter(([, q]) => q.every(([x, y]) => x > 200 && x < 252 && y < 84))), chair(330, 168, 1.1), at(250, 46, .82, kemal('worried', { look: [-4, 1] })), s('ink', 'M240 262L252 242L400 242L400 262z'), case_(246, 268, .78), box(246, 212, .78), at(232, 160, 1, [...s('straw', 'M-9 -15L11 -15L11 15L-9 15z'), ...o('ink', 1, 0, 6.5, 6.5, 9)]), ks('ink', ['M247 148L257 142', 'M249 160L261 160', 'M247 172L257 178'], THIN, { blunt: .5 }), at(0, 24, 1, [...milaBack(), ...rim(press.slice(0, 1)), ...press]));
}
function caught() {
  return pic(room([110, 120, 100], [300, 110, 80]), at(22, 0, 1, kitchen(0).filter(([, q]) => q.every(([x, y]) => x > 200 && x < 252 && y < 84))), chair(330, 168, 1.1), at(250, 46, .82, kemal('worried', { bare: true, look: [-4, 1] })), s('ink', 'M240 262L252 242L400 242L400 262z'), case_(246, 268, .78), box(246, 212, .78), at(0, 24, 1, mila('pleased', { crumbs: false, hat: true })));
}
/** Nobody can see that it's her */
const alone = () => pic(wall([[196, 130, 100]]), doorway(), at(94, 52, 1, mila('calm', { crumbs: false })), s('ink', 'M130 262Q132 236 162 236Q194 246 228 236Q258 236 262 262z'));

/** On the phone. What stands on the cupboard is there only when you have heard what it's about */
const receiver = [...k('ink', 'M152 86Q128 110 142 148', 13, { blunt: .9, solid: true }), ...o('ink', 156, 84, 11, 9, 9), ...o('ink', 147, 150, 11, 9, 9)];
function phone(shoebox) {
  const hand = [...s('ink', 'M30 262L26 218Q24 200 40 192L54 176L72 192L64 208L92 262z'), ...ks('cream', ['M38 210Q34 226 44 246'], THIN), ...s('cream', 'M52 178L70 192L74 186L56 172z'), ...k('ink', 'M80 100Q60 124 74 158', 11, { blunt: .9, solid: true }), ...o('ink', 82, 102, 10, 9, 9), ...o('ink', 82, 160, 10, 8, 9), ...s('cream', 'M56 174L54 152Q54 138 66 136L78 140L77 147L82 150L78 156L82 161L76 166L76 176z'), ...ks('ink', ['M66 146L77 148', 'M66 155L78 156', 'M66 164L76 165'], THIN, { blunt: .5 })];
  return pic(wall([[230, 120, 90]]), s('wood', 'M14 74L112 74L112 262L14 262z'), s('ink', 'M8 66L118 66L118 75L8 75z'), ks('ink', ['M63 82L63 260', 'M22 84L22 258', 'M104 84L104 258'], THIN, { blunt: .8 }), o('straw', 56, 168, 3.6, 3.6, 7), o('straw', 70, 168, 3.6, 3.6, 7), shoebox ? box(62, 66, 1.05) : [],
    // the telephone hangs on the wall
    s('ink', 'M304 56L366 56L362 130L308 130z'), done([...o('cream', 335, 94, 20, 20, 16), ...o('ink', 335, 94, 6, 6, 8)]), done([...Array.from({ length: 9 }, (_, i) => o('ink', 335 + 13.5 * Math.cos(i * .6 - .6), 94 + 13.5 * Math.sin(i * .6 - .6), 2.3, 2.3, 6)).flat()]), ks('ink', ['M318 54L318 46', 'M352 54L352 46'], 6, { blunt: 1, solid: true }),
    at(126, 28, .98, [...renate('puzzled'), ...rim(hand.slice(0, 1)), ...hand]), k('ink', 'M207 188Q212 226 250 232Q300 232 318 190Q326 164 328 130', THIN, { blunt: .9 }));
}

const folded = [...s('ink', 'M38 226Q60 202 100 214Q140 202 162 226L154 244Q100 236 46 244z'), ...ks('cream', ['M50 228Q76 216 104 228', 'M96 234Q126 218 150 228'], 5, { blunt: .5, solid: true }), ...s('cream', 'M134 214L148 208L156 214L152 226L136 226z'), ...ks('ink', ['M142 211L142 222', 'M148 212L148 222'], THIN, { blunt: .5 })];
const LYING = [...k('ink', 'M254 236Q244 236 244 244Q244 252 254 252', THICK, { blunt: .8 }), ...s('leaf', 'M254 222L364 222L364 262L254 262z'), ...ks('ink', ['M255 232L363 232', 'M255 254L363 254'], THIN, { blunt: .8 }), ...s('straw', 'M253 239L262 239L262 249L253 249z')];
const cushion = at(0, 0, 1, [...[[-44, -32, -45], [44, -32, 45], [-44, 32, 45], [44, 32, -45]].flatMap(([x, y, r]) => at(x, y, 1, [...s('straw', 'M-7 -9L7 -9L9 9L3 5L0 10L-3 5L-9 9z')], y < 0 ? 180 + r : r)), ...s('terra', 'M-44 -24Q-44 -34 -32 -33Q0 -24 32 -33Q44 -34 44 -24Q36 0 44 24Q44 34 32 33Q0 24 -32 33Q-44 34 -44 24Q-36 0 -44 -24z'), ...ks('ink', ['M-34 -24Q-14 -12 -6 -4', 'M34 -24Q14 -12 6 -4', 'M-34 24Q-14 12 -6 4', 'M34 24Q14 12 6 4'], THIN), ...o('straw', 0, 0, 5, 5, 8)]);
/** He is somebody else now, and very straight */
function actor(gift) {
  return pic(wall([[120, 110, 90], [310, 120, 70]]), doorway(28, 218), at(28, 32, .96, kemal('calm')), gift ? [...s('ink', 'M26 262L48 222L84 226L82 262z'), ...s('ink', 'M222 262L200 222L166 226L168 262z'), ...at(124, 226, .8, cushion), ...grip(89, 228, 1, 84), ...grip(160, 228, 1, -84)] : [],
    s('floor', 'M226 228L392 228L392 262L226 262z'), k('ink', 'M226 228L392 228', THICK, { blunt: .8 }), chair(318, 172, .86), at(250, 42, .7, [...mila(gift ? 'puzzled' : 'calm', { crumbs: false, look: [-4, 0], small: true }), ...rim(folded.slice(0, 1)), ...folded]), s('ink', 'M274 262L280 206L360 206L366 262z'), at(372, 236, .78, case_(0, 0), -90).slice(0, 0), LYING);
}
/** This time she gets there first */
function first() {
  const ear = [...s('ink', 'M134 242L164 226Q170 206 148 186L126 198L134 212L112 232z'), ...ks('cream', ['M138 198Q152 208 146 226'], 5, { blunt: .5, solid: true }), ...s('cream', 'M128 194L112 180L101 160Q98 140 108 130L117 133L113 146L119 160L134 172L144 186z'), ...ks('ink', ['M104 142L113 146', 'M103 154L116 155', 'M110 168L122 164'], THIN, { blunt: .5 })];
  return pic(wall([[200, 120, 100]]), doorway(70, 372), s('wall', 'M70 0L372 0L372 262L70 262z'), at(0, 0, 1, steps), s('ink', 'M364 0L372 0L372 262L364 262z'), at(290, 118, 1, at(-100, -130, 1.08, [...s('ink', 'M10 236L190 236L196 300L4 300z'), ...paul('pleased', { look: [-4, 3] })]), -10), s('ink', 'M30 200L190 200L196 262L24 262z'), at(4, 14, .98, [...milaBack(), ...rim(ear.slice(0, 1)), ...ear]));
}
/** The end: what happened downstairs, and what is up there on the cupboard */
function last() {
  const M = at(141, 196, 1, at(-66, -94, .66, bust(mila('thinking', { crumbs: false, look: [3, -4], small: true }), 36, 164)), 19);
  return [...crop([...wall([[40, 60, 40]], 124).slice(0, 1), ...s('straw', 'M20 10L370 10L370 116L20 116z'), ...at(54, 40, 1.5, bell(0, 0)), ...tile(84, 20, 270, 38), ...at(219, 88, 1, [...s('cream', 'M-136 -21L136 -21L134 21L-135 20z'), ...s('terra', 'M-150 -22L-122 -26L-121 -14L-149 -10z'), ...s('terra', 'M122 -26L150 -22L149 -10L121 -14z')], -1)], 0, 0, W, 124),
    ...crop([...at(0, 130, 1, [...s('wall', 'M0 0L390 0L390 132L0 132z')]), ...M, ...s('wood', 'M150 232L392 232L392 262L150 262z'), ...s('ink', 'M142 222L392 222L392 232L142 232z'), ...s('straw', 'M178 166L368 166L364 222L182 222z'), ...s('cream', 'M166 142L380 142L380 170L166 170z')], 0, 130, W, H)];
}
export const MORE = { street, stairs: up, grinder: () => noise(), grinderoff: () => noise(false), dooropen: open, paulback: () => back(), paulglove: () => back('glove'), paulparcel: () => back('parcel'), cloth3: () => kitchen(2, { gone: true }), hands, men: carried, playring: ring, play: caught, playring2: alone, hall: () => phone(false), hall2: () => phone(true), paulring: () => actor(false), paulgame: () => actor(true), miladoor: first, bells: last };
