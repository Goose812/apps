// The places, 390 wide and 260 high. You see them from where you stand, and you are never in them.
import { s, o, k, ks, at, crop, rim } from './wood.mjs';
import { renate, mila, kemal, paul, gnome, THICK, THIN } from './people.mjs';
const W = 390, H = 260, done = (list) => list.map(([f, q]) => [f, q, 'done']);

/** Short cuts in the wall, so that it looks printed. They go round whoever stands there, `near` is [x, y, how far] */
export const wall = (near, h = H) => [...s('wall', `M0 0H${W}V${h}H0z`), ...Array.from({ length: 70 }, (_, i) => [(i * 83 + 11) % W, (i * 47 + 9) % (h - 46)]).flatMap(([x, y]) => near.flatMap(([a, b, d]) => { const r = Math.hypot(x - a, y - b); if (r < d || r > d + 46) return []; const n = Math.atan2(y - b, x - a) + Math.PI / 2, l = 7; return k('wall2', `M${x - Math.cos(n) * l} ${y - Math.sin(n) * l}L${x + Math.cos(n) * l} ${y + Math.sin(n) * l}`, THIN); }))];
const cactus = (x, y, r = 0) => at(x, y, 1, [
  ...at(0, 0, 1, [...s('leaf', 'M-9 0L-9 -26Q-9 -38 0 -39Q9 -38 9 -26L9 0z'), ...s('leaf', 'M-8 -12L-19 -14Q-22 -22 -18 -29L-13 -27L-13 -20L-8 -19z'), ...s('leaf', 'M8 -16L16 -18L16 -29L21 -29Q24 -18 20 -12L8 -9z'), ...ks('ink', ['M-3 -4L-4 -32', 'M4 -4L4 -32'], THIN, { blunt: .3 })], r),
  ...s('straw', 'M-19 -10L-12 -4L-6 -11L0 -4L6 -11L12 -4L19 -10L13 20L-13 20z'), ...s('terra', 'M-15 4L15 4L14 9L-14 9z')]);
// It runs by itself: that's why she can't hear you
export const grinder = (x, y, on) => at(x, y, 1, [
  ...s('ink', 'M-20 0L-17 -34L17 -34L20 0z'), ...s('straw', 'M-10 -5L-10 -18L10 -18L10 -5z'), ...o('ink', 0, -12, 2.4, 2.4, 6), ...o('cream', 0, -27, 3, 3, 7), ...s('cream', 'M-14 -36L14 -36L20 -60L-20 -60z'), ...s('ink', 'M-13 -38L13 -38L16 -49Q6 -54 0 -49Q-8 -54 -16 -49z'),
  ...(on ? [...[[-15, -68], [-25, -79], [-5, -82], [10, -70], [22, -84]].flatMap(([a, b], i) => at(a, b, 1, [...o('ink', 0, 0, 4.6, 3.3, 8), ...k('cream', 'M-3 0L3 0', 1.6, { blunt: .5 })], i * 47)), ...ks('ink', ['M-27 -50Q-31 -40 -27 -28', 'M27 -50Q31 -40 27 -28'], THIN)] : s('ink', 'M-22 -60L22 -60L20 -65L-20 -65z'))]);
export const biscuit = (x, y) => [...o('straw', x, y, 8.5, 4.5, 11), ...done([...o('ink', x - 3, y - 1, 1.1, .9, 5), ...o('ink', x + 2, y + 1, 1.1, .9, 5), ...o('ink', x + 4, y - 1.500, 1.1, .9, 5)])];
const boot = (x, y) => at(x, y, 1, [...s('ink', 'M-8 -22L6 -22L7 -10Q20 -10 21 0L-8 0z'), ...ks('cream', ['M-6 -16L4 -16', 'M-6 -3L17 -3'], THIN, { blunt: .4 })]);
export const cup = (x, y) => [...k('ink', `M${x + 8} ${y - 13}Q${x + 17} ${y - 11} ${x + 7} ${y - 4}`, THICK, { blunt: .6 }), ...s('cream', `M${x - 9} ${y - 16}L${x + 9} ${y - 16}L${x + 6} ${y}L${x - 6} ${y}z`), ...k('terra', `M${x - 7} ${y - 9}L${x + 7} ${y - 9}`, THICK, { blunt: .7 })];

// Two rules for every place. Renate's arm is bent at the elbow, with something in the fist: never a straight arm with a flat hand, and no single finger.
// And what is dark never lies straight on something dark: the floor is light enough, and on cloth there is a `rim` round it
export const ARM = [...s('ink', 'M284 262L270 226L214 212L206 176L184 180L190 232Q194 240 204 242L256 262z'), ...ks('cream', ['M200 228L194 190', 'M212 232L254 246'], THIN), ...s('cream', 'M183 181L207 176L206 170L184 174z')];
export const FIST = [...s('cream', 'M182 174L181 158Q184 149 194 149Q206 149 207 158L207 172z'), ...ks('ink', ['M188 150L189 162', 'M195 149L195 162', 'M201 150L201 162'], THIN, { blunt: .5 }), ...s('cream', 'M182 164L199 161Q203 165 199 169L184 172z')];
// A soup ladle. In German that's a Kelle, and so is the disc that sends off a tram
export const LADLE = [...s('ink', 'M190.500 182L191 92L197.500 92L198 182Q198 190 191 190L191 185z'), ...o('straw', 194, 77, 17, 17, 15), ...done(o('ink', 194, 77, 13, 12.5, 14)), ...k('straw', 'M186 80Q190 87 199 85', THIN)];
const LAID = [...s('ink', 'M190 143L223 139L223 143L190 147z'), ...s('straw', 'M172 137L192 139Q191 148 182 148Q173 147 172 137z')];

const SLEEVE = s('ink', 'M87 213L84 200L76 168L92 143L107 138L112 145L100 152L92 169L98 196L102 213z');
/** The kitchen. 1 Renate calls. 2 She looks the other way, and somebody under the table is hungry. 3 Mila stands there, and Renate looks at the plate */
export function kitchen(state = 1, { grinding = false, dog = false, strip = false, gone = false } = {}) {
  const gap = state === 2 && !gone;
  return crop([
    ...wall([state === 2 ? [290, 150, 92] : [270, 150, 96], [56, 130, 78]]), ...s('floor', `M0 216H${W}V${H}H0z`), ...ks('ink', ['M0 217L390 217'], THICK, { blunt: .8 }), ...ks('ink', ['M10 236L120 235', 'M150 246L300 244', 'M250 231L385 232', 'M20 253L90 252'], THIN),
    // the window, with the cactus you brought. It looks at whatever happens
    ...s('ink', 'M96 10L184 10L184 102L96 102z'), ...done([...s('cream', 'M101 15L122 15L122 97L101 97z'), ...s('cream', 'M127 15L179 15L179 97L127 97z')]), ...ks('leaf', ['M103 44Q110 34 120 32', 'M130 32Q140 24 150 23', 'M130 41Q142 31 154 29'], THIN), ...s('ink', 'M88 102L185 102L185 109L88 109z'), ...cactus(156, 82, [0, -4, -14, 6][state]),
    // the calendar
    ...s('cream', 'M206 18L246 18L246 80L206 80z'), ...s('ink', 'M206 18L246 18L246 24L206 24z'), ...s('terra', 'M211 34L241 34L243 50L209 50z'), ...done([...s('cream', 'M213 37L219 37L219 43L213 43z'), ...s('cream', 'M223 37L230 37L230 43L223 43z'), ...s('cream', 'M234 37L240 37L240 43L234 43z')]), ...s('ink', 'M211 48L241 48L239 53L213 53z'), ...k('ink', 'M209 56L243 56', THIN, { blunt: .9 }), ...k('ink', 'M209 26.500L243 26.500', THIN, { blunt: .9 }), ...k('ink', 'M219 34L226 27L233 34', THIN, { blunt: .8 }), ...ks('ink', ['M211 65L241 65', 'M211 72L232 72'], THIN, { blunt: .5 }),
    // a shelf with two cups
    ...cup(338, 44), ...cup(366, 44), ...s('ink', 'M316 44L390 44L390 50L316 50z'),
    // the worktop, far right
    ...s('leaf', 'M328 146L392 146L392 217L328 217z'), ...s('ink', 'M322 138L390 138L390 147L322 147z'), ...k('ink', 'M362 150L362 214', THIN, { blunt: .6 }), ...o('ink', 354, 178, 2.6, 2.6, 6), ...o('ink', 370, 178, 2.6, 2.6, 6), ...grinder(362, 138, grinding),
    ...(state && state < 3 ? [...boot(142, 239), ...boot(170, 240)] : []), ...(gone ? done([[150, 234, 2.2], [163, 236, 1.8], [178, 234, 2.4], [132, 242, 2], [190, 243, 2.2], [156, 245, 1.8]].flatMap(([x, y, r]) => o('straw', x, y, r, r * .8, 5))) : []),
    ...s('ink', 'M68 160L73 160L71 240L66 240z'), ...s('ink', 'M206 160L211 160L213 240L208 240z'),
    ...s('ink', 'M56 150L224 150L224 159L56 159z'),
    // the cloth
    ...s('terra', gap ? 'M60 147L220 147L224 222L210 215L196 222L182 215L171 220L140 158L104 158L82 220L68 215L56 222z' : 'M60 147L220 147L224 222L210 215L196 222L182 215L168 222L154 215L140 222L126 215L112 222L98 215L84 222L70 215L56 222z'),
    ...ks('cream', gap ? ['M59 208L70 202L84 207', 'M170 205L182 202L196 208L210 202L221 208'] : ['M59 208L70 202L84 208L98 202L112 208L126 202L140 208L154 202L168 208L182 202L196 208L210 202L221 208'], THIN, { blunt: .5 }),
    ...done([[76, 168], [190, 184], [208, 168], [172, 168]].concat(gap ? [] : [[94, 186], [112, 168], [142, 186], [148, 168]]).flatMap(([x, y]) => o('cream', x, y, 3, 3, 7))),
    // Mila in the gap. You see her hair and her eyes, and she holds the cloth in front of her mouth
    ...(gap ? [...done(s('wall2', 'M104 159L140 159L169 216L82 216z')), ...ks('ink', ['M104 159L83 214', 'M140 159L167 212'], THIN, { blunt: .8 }), ...crop([...s('ink', 'M90 224L99 212L111 207L141 207L157 213L164 224z'), ...at(91, 153, .345, mila('calm', { body: false, crumbs: false, small: true, look: [3.5, -2] }))], 82, 159.500, 170, 215),
] : []),
    // the plate
    ...o('cream', 132, 145, 30, 5.5, 16), ...(gap ? [] : biscuit(state < 3 ? 116 : 124, 141)), ...(state < 3 && !gone ? biscuit(133, 142) : []), ...biscuit(150, 141),
    ...(state > 1 ? LAID : []),
    ...(gap ? [...rim(SLEEVE), ...SLEEVE, ...k('cream', 'M82 186L95 183', THIN, { blunt: .7 }), ...k('cream', 'M81 172L95 170', THIN, { blunt: .7 }), ...s('cream', 'M106 139Q112 133 121 136L124 140L112 146z'), ...biscuit(119, 137), ...s('terra', 'M166 204L140 211L118 209L97 208L80 211L83 222L98 215L112 222L126 215L140 222L154 215L168 222L173 219z')] : []),
    ...(dog ? biscuit(206, 144) : []),
    ...(state === 3 ? at(46 * -.12, 249 * -.12, 1.12, girl(46)) : []),
    ...(!state ? [] : state === 1 ? [...(strip ? [] : at(5, 0, 1, [...rim(ARM.slice(0, 1)), ...LADLE, ...ARM, ...FIST])), ...at(369, 60, -.86, renate('calm', { mouthOpen: true }))] : state === 2 ? at(214, 66, .82, renate('calm')) : at(360, 60, -.86, renate('puzzled'))),
  ], 0, 0, W, H);
}
// Mila from head to boots. The cloth hangs over her shoulder, and she writes on her hand
const pencil = [...s('straw', 'M-2.600 -8L2.600 -8L2.600 -46L-2.600 -46z'), ...s('cream', 'M0 0L2.600 -8L-2.600 -8z'), ...o('ink', 0, -1.500, 1.7, 2.2, 6)];
const girl = (x) => [
  ...boot(x - 20, 247), ...boot(x + 6, 248), ...s('leaf', `M${x - 30} 206L${x + 24} 206L${x + 20} 229L${x + 2} 229L${x - 3} 217L${x - 8} 229L${x - 26} 229z`),
  ...s('ink', `M${x - 30} 180L${x + 24} 180L${x + 27} 210L${x - 33} 210z`), ...at(x - 58, 60, .55, mila('pleased', { proud: true, crumbs: false, small: true })), ...k('cream', `M${x - 31} 200Q${x - 3} 207 ${x + 25} 200`, THIN, { blunt: .6 }),
  ...done(s('terra', `M${x + 22} 150L${x + 52} 147L${x + 70} 200L${x + 46} 216L${x + 34} 204L${x + 24} 212L${x + 12} 192L${x + 6} 184Q${x + 10} 172 ${x + 22} 167z`)), ...k('ink', `M${x + 30} 149L${x + 23} 167Q${x + 9} 173 ${x + 6} 184L${x + 12} 193L${x + 24} 212L${x + 34} 204L${x + 46} 217`, THIN, { blunt: .8 }), ...k('ink', `M${x + 44} 152Q${x + 36} 178 ${x + 40} 200`, THIN),
  // left hand flat, palm up, with something written in it already, and the pencil in the right one. In front of her jumper, never in her lap
  ...s('ink', `M${x - 24} 172Q${x - 35} 174 ${x - 38} 184L${x - 42} 195Q${x - 41} 206 ${x - 31} 206L${x - 13} 203L${x - 14} 194L${x - 28} 194L${x - 21} 184z`), ...k('cream', `M${x - 21} 183L${x - 28} 193L${x - 15} 193.500`, THIN, { blunt: .5 }), ...k('cream', `M${x - 41} 203L${x - 15} 205`, THIN, { blunt: .5 }),
  ...s('cream', `M${x - 14} 194L${x - 6} 193L${x - 4} 188L${x} 189L${x} 193L${x + 12} 194L${x + 13} 198L${x + 2} 203L${x - 13} 203z`), ...ks('ink', [`M${x - 9} 196L${x - 5} 201`, `M${x - 4} 195L${x} 200`], THIN, { blunt: .6 }),
  ...at(x + 4, 197, 1, pencil, 30), ...s('ink', `M${x + 34} 178L${x + 37} 194Q${x + 35} 202 ${x + 27} 199L${x + 19} 191L${x + 23} 183L${x + 26} 184z`), ...s('cream', `M${x + 9} 179Q${x + 15} 173 ${x + 22} 178L${x + 24} 186Q${x + 19} 192 ${x + 12} 189z`), ...ks('ink', [`M${x + 10} 182L${x + 17} 182`, `M${x + 12} 186L${x + 18} 186`], THIN, { blunt: .4 }),
  // the way the biscuit went
  ...done([[64, 145, 2], [57, 158, 2.4], [30, 188, 2], [44, 191, 1.6], [41, 239, 2], [72, 250, 2.4]].flatMap(([a, b, r]) => o('straw', a, b, r, r * .8, 5)))];

/** The garden gate in March. Nobody has opened it for a long time: post in the box, bindweed round the latch. Somebody small looks over the hedge */
export function gate() {
  const post = (x) => [...s('leaf', `M${x - 8} 232L${x - 8} 84L${x} 74L${x + 8} 84L${x + 8} 232z`), ...ks('ink', [`M${x - 3} 96L${x - 3} 140`, `M${x + 3} 150L${x + 3} 210`], THIN)];
  const picket = (x, i) => [...s('leaf', `M${x - 9} 226L${x - 9} ${110 + i}L${x} ${98 + i}L${x + 9} ${110 + i}L${x + 9} 226z`), ...k('ink', `M${x + 2} ${124 + i}L${x + 2} ${160 + i * 2}`, THIN), ...k('ink', `M${x - 4} 188L${x - 4} 214`, THIN)];
  const leaf = (x, y, r) => at(x, y, 1, [...s('straw', 'M0 0Q-9 -3 -8 -12Q-3 -10 0 -13Q3 -10 8 -12Q9 -3 0 0z'), ...k('ink', 'M0 -2L0 -9', 1.6)], r);
  const twigs = (x0, x1, seed) => Array.from({ length: Math.round((x1 - x0) / 7) }, (_, i) => { const x = x0 + i * 7 + 3, h = 62 + ((i * 37 + seed) % 23), b = ((i * 53 + seed) % 19) - 9; return [`M${x} 222Q${x + b * .3} ${200 - h * .4} ${x + b} ${222 - h}`, `M${x + b * .4} ${206 - h * .4}L${x + b * .4 + (i % 2 ? 11 : -11)} ${190 - h * .55}`]; }).flat();
  return crop([
    ...wall([[300, 70, 60], [90, 60, 50]]),
    // a bare tree, a shed with a roof that holds, a crow's view of nothing
    ...s('ink', 'M53 224L55 144L46 118L54 124L57 104L60 126L70 112L67 144L71 224z'), ...ks('ink', ['M60 142Q40 106 18 76', 'M62 126Q86 90 98 50', 'M58 112Q50 66 56 24'], 9, { lean: .05 }), ...ks('ink', ['M36 101Q30 80 34 58', 'M82 90Q100 80 114 62', 'M54 72Q42 48 38 28', 'M55 56Q70 38 72 22', 'M26 88Q12 80 2 82', 'M92 68Q90 52 84 42', 'M106 72Q118 72 124 68'], 5, { lean: .1 }), ...ks('cream', ['M60 210L60 176', 'M62 160L61 132'], THIN),
    ...s('straw', 'M232 104L344 104L344 222L232 222z'), ...ks('ink', ['M250 106L250 220', 'M268 106L268 220', 'M286 106L286 220', 'M304 106L304 220', 'M324 106L324 220'], THIN, { blunt: .6 }), ...s('terra', 'M218 106L244 62L334 62L360 106z'), ...ks('ink', ['M232 92L346 92', 'M240 77L340 77'], THIN, { blunt: .6 }), ...s('cream', 'M272 124L306 124L306 156L272 156z'), ...ks('ink', ['M289 124L289 156', 'M272 140L306 140'], THIN, { blunt: .9 }),
    // who looks over the hedge
    ...crop(at(318, 117, .42, gnome()), 300, 90, 390, 217),
    // hedge, without leaves
    ...ks('ink', twigs(0, 118, 5), 4.4, { lean: .15 }), ...ks('ink', twigs(272, 328, 11), 4.4, { lean: .15 }), ...ks('ink', ['M334 222L331 196', 'M343 222L346 200', 'M352 222L349 194', 'M361 222L365 199', 'M370 222L367 195', 'M379 222L383 198', 'M387 222L386 192'], 3.6, { lean: .15 }),
    ...s('floor', `M0 216L390 216L390 ${H}L0 ${H}z`), ...k('ink', 'M0 217L390 217', THICK, { blunt: .8 }), ...s('cream', 'M150 260L166 220L228 220L250 260z'), ...ks('ink', ['M178 232L190 232', 'M204 242L222 242', 'M168 250L182 250'], THIN),
    ...ks('leaf', ['M14 236L18 224', 'M20 238L26 226', 'M118 240L120 226', 'M126 242L132 230', 'M268 238L272 226', 'M276 240L284 228', 'M352 242L356 230', 'M362 244L370 234'], 4, { lean: .2, solid: true }),
    // the gate
    ...s('leaf', 'M122 128L270 128L270 138L122 138z'), ...s('leaf', 'M122 192L270 192L270 202L122 202z'), ...[146, 170, 194, 218, 242].flatMap((x, i) => picket(x, [0, 3, -2, 2, 0][i])), ...post(122), ...post(270),
    // the latch, and what has grown there
    ...s('ink', 'M240 146L278 146L278 157L240 157z'), ...o('straw', 248, 151.5, 4.4, 4.4, 8),
    ...k('ink', 'M282 232Q258 214 272 192Q284 180 266 172Q288 160 270 138Q256 128 262 112', THIN, { blunt: .6 }), ...leaf(268, 206, 40), ...leaf(280, 186, -30), ...leaf(262, 176, 70), ...leaf(252, 130, -50), ...leaf(262, 114, 0),
    // the letterbox
    ...s('terra', 'M98 128L140 128L140 164L98 164z'), ...s('ink', 'M104 136L134 136L134 142L104 142z'), ...s('cream', 'M108 140L112 118L124 120L121 140z'), ...s('cream', 'M118 140L124 114L134 118L129 140z'), ...k('ink', 'M114 126L120 127', THIN), ...k('ink', 'M126 122L131 124', THIN), ...o('straw', 119, 154, 3, 3, 7),
    // a robin, who doesn't mind
    ...at(194, 96, 1, [...s('wood', 'M-12 -4Q-10 -18 2 -19Q12 -18 12 -8Q10 2 -2 2L-20 4z'), ...k('ink', 'M-20 4Q-12 -6 -10 -12Q-4 -20 4 -19Q12 -17 12 -8Q10 2 -2 2L-20 4', THIN, { blunt: .8 }), ...done(s('terra', 'M4 -15Q11 -14 11 -7Q9 0 2 1Q0 -8 4 -15z')), ...o('ink', 4, -14, 1.5, 1.5, 6), ...s('ink', 'M11 -14L18 -12L11 -10z'), ...ks('ink', ['M-2 2L-3 9', 'M3 1L3 9'], THIN, { blunt: .8 })]),
  ], 0, 0, W, H);
}

// The landing on the third floor. One door, seen from outside or from inside, and somebody in it
export const frame = (open) => [...s('terra', open ? 'M78 0L94 0L94 260L78 260z' : 'M78 0L94 0L94 260L78 260z'), ...s('terra', 'M296 0L312 0L312 260L296 260z'), ...ks('ink', ['M86 10L86 250', 'M304 10L304 250'], THIN, { blunt: .6 })];
export const steps = [...s('wood', 'M312 214L392 190L392 262L312 262z'), ...ks('ink', ['M312 214L392 190', 'M312 236L392 214'], THICK, { blunt: .7 }), ...ks('ink', ['M326 210L326 120', 'M348 203L348 114', 'M370 196L370 108'], THICK, { blunt: .9 }), ...k('ink', 'M312 128L392 102', 8, { blunt: .9, solid: true })];
/** Renate fills her door and looks at you. In words: third floor, no lift */
export function door() {
  return crop([...wall([[196, 120, 104]]), ...s('wall2', 'M94 0L296 0L296 260L94 260z'), ...s('ink', 'M94 0L104 0L104 260L94 260z'), ...frame(), ...steps, ...s('cream', 'M30 92L62 92L62 116L30 116z'), ...done([...ks('ink', ['M35 100L57 100', 'M35 108L50 108'], THIN)].map((x) => x)), ...o('straw', 46, 134, 7, 7, 10), ...done(o('ink', 46, 134, 2.6, 2.6, 7)), ...at(98, 20, 1.02, renate('calm'))], 0, 0, W, H);
}
/** Paul on the stairs, his cap to one side and his own opinion of where he is */
export function stairs() {
  return crop([...wall([[190, 120, 108]]), ...s('wood', 'M0 190L96 262L0 262z'), ...ks('ink', ['M0 150L110 236', 'M0 190L96 262'], THICK, { blunt: .7 }), ...ks('ink', ['M18 168L18 262', 'M44 188L44 262', 'M70 208L70 262'], THICK, { blunt: .9 }), ...k('ink', 'M0 142L112 228', 8, { blunt: .9, solid: true }), ...s('cream', 'M318 40L358 40L358 86L318 86z'), ...done(s('terra', 'M324 46L352 46L352 54L324 54z')), ...done(ks('ink', ['M325 62L351 62', 'M325 69L346 69', 'M325 76L349 76'], THIN)), ...at(92, 14, 1.03, paul('calm'))], 0, 0, W, H);
}
/** Kemal leans on the door frame, and your suitcase stands beside him with a shoebox on it */
export function doorway() {
  return crop([...wall([[180, 120, 100]]), ...s('wall2', 'M94 0L296 0L296 260L94 260z'), ...frame(), ...at(82, 18, 1.02, kemal('worried')), ...s('floor', 'M288 236L392 236L392 262L288 262z'), ...k('ink', 'M290 236L392 236', THICK, { blunt: .8 }), ...s('leaf', 'M300 176L384 172L386 244L302 246z'), ...ks('ink', ['M316 175L318 245', 'M368 173L370 244'], THIN, { blunt: .8 }), ...k('ink', 'M330 174Q332 160 344 160Q356 160 356 173', THICK, { blunt: .8 }), ...s('straw', 'M312 138L376 136L377 160L313 162z'), ...s('cream', 'M308 130L380 127L381 140L309 143z')], 0, 0, W, H);
}
/** Mila in the doorway, her chin in her collar */
export function porch(knock) { const K = [...s('ink', 'M222 262L240 204L266 172L284 186L264 218L256 262z'), ...ks('cream', ['M252 190L272 202', 'M242 208L262 220'], 5, { blunt: .6, solid: true }), ...s('cream', 'M264 172L262 152Q266 142 278 142Q292 142 294 152L292 168L284 184z'), ...ks('ink', ['M271 145L272 157', 'M279 143L279 157', 'M287 145L286 157'], THIN, { blunt: .5 })]; return crop([...wall([[196, 130, 100]]), ...s('wall2', 'M94 0L296 0L296 260L94 260z'), ...frame(), ...at(106, 40, .92, mila('calm', { crumbs: false })), ...(knock ? [...rim(K.slice(0, 1)), ...K] : [])], 0, 0, W, H); }
export const PLACES = { kitchen, gate, door, stairs, doorway, porch };
