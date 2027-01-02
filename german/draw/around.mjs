// The pictures around lesson 1: the kitchen without you, the first review, and the Dom. What each must show is in phases/2.2/more.mjs
import { s, o, k, ks, at, crop, rim } from './wood.mjs';
import { mila, milaBack, kemal, THICK, THIN } from './people.mjs';
import { kitchen, wall, biscuit } from './places.mjs';
import { case_, bust, grip } from './lesson1.mjs';
const W = 390, H = 260, done = (list) => list.map(([f, q]) => [f, q, 'done']), pic = (...l) => crop(l.flat(), 0, 0, W, H);
const at1 = (x, y, list) => at(x, y, 1, list);

/** Mila's back, and nobody else. She talks to something that she hides */
const quiet = () => pic(kitchen(0), at(96, 26, 1, [...s('ink', 'M36 226L164 226L172 300L28 300z'), ...milaBack()]));
/** The same kitchen from the other side */
const quiet2 = () => pic(wall([[120, 110, 100], [290, 150, 90]]), s('floor', 'M0 222L390 222L390 262L0 262z'), k('ink', 'M0 223L390 223', THICK, { blunt: .8 }),
  // the way out, and the frame of it
  s('ink', 'M20 30L26 30L26 222L20 222z'), ks('ink', ['M0 28L26 28'], THICK, { blunt: .8 }),
  at(56, 26, 1, bust(mila('thinking', { crumbs: false, look: [4, 2] }), 30, 168), 16),
  s('ink', 'M120 262L128 236L176 176L194 190L166 262z'), ks('cream', ['M168 194L182 206', 'M152 214L170 228'], 5, { blunt: .5, solid: true }), at(266, 256, 1.9, case_(0, 0)), grip(190, 172, 1.05, 60));

/** A dog gets a biscuit */
const wuff = () => pic(kitchen(2, { gone: true }), at(112, 244, 1.15, biscuit(0, 0)));

/** Your own door at home. It rains, and somebody you know stands under an umbrella */
function friend() {
  const rain = Array.from({ length: 34 }, (_, i) => { const x = 104 + (i * 61) % 186, y = 6 + (i * 43) % 214; return `M${x} ${y}L${x - 5} ${y + 17}`; });
  return pic(wall([[60, 120, 60], [340, 110, 60]]), s('ink', 'M96 0L294 0L294 234L96 234z'), done(ks('cream', rain, 2.2, { blunt: .5 })),
    s('floor', 'M0 226L390 226L390 262L0 262z'), k('ink', 'M0 227L390 227', THICK, { blunt: .8 }),
    // legs, coat, and two arms: one holds the umbrella, one holds a bag with something good in it
    rim(s('leaf', 'M152 128Q195 108 238 128L250 208L140 208z')), s('ink', 'M170 204L190 204L189 238L168 238z'), s('ink', 'M200 204L220 204L222 238L201 238z'), s('terra', 'M160 226L191 226L191 244L150 244Q150 234 160 232z'), s('terra', 'M199 226L230 226L230 232Q240 234 240 244L199 244z'),
    s('leaf', 'M152 120Q195 104 238 120L250 210L140 210z'), ks('ink', ['M195 112L195 208', 'M164 150L160 206', 'M226 150L230 206'], THIN, { blunt: .6 }), [134, 158, 182].flatMap((y) => o('straw', 203, y, 3.2, 3.2, 7)),
    // a chin, and the rest is under there
    s('cream', 'M178 84L212 84L212 106Q195 120 178 106z'), k('ink', 'M186 104Q195 111 204 104', THIN, { blunt: .4 }), s('straw', 'M168 110Q195 126 222 110L224 122Q195 138 166 122z'),
    k('ink', 'M228 156L232 92', 6, { blunt: 1, solid: true }), s('terra', 'M96 92Q100 22 198 14Q292 22 296 92Q280 80 262 92Q246 80 230 92Q214 80 196 92Q180 80 162 92Q146 80 130 92Q112 80 96 92z'), ks('cream', ['M130 90Q138 46 188 20', 'M162 90Q168 50 194 20', 'M230 90Q224 50 202 20', 'M262 90Q254 46 208 20'], THIN, { blunt: .5 }), k('ink', 'M197 14L197 4', 5, { blunt: .8, solid: true }),
    grip(229, 158, 1.05, 8), s('straw', 'M122 176L160 176L157 222L126 222z'), k('ink', 'M130 176Q141 158 152 176', THIN, { blunt: .8 }), s('ink', 'M136 166L134 152L143 152L143 166z'), s('leaf', 'M132 176L136 164L144 164L148 176z'), grip(146, 164, .9, 6),
    // the frame, the door to the side, and the mat
    s('terra', 'M82 0L97 0L97 234L82 234z'), s('terra', 'M293 0L308 0L308 234L293 234z'), ks('ink', ['M89 8L89 226', 'M301 8L301 226'], THIN, { blunt: .6 }), s('leaf', 'M308 6L366 -10L366 262L308 236z'), ks('ink', ['M322 26L354 18L354 108L322 104L322 24', 'M322 126L354 132L354 226L322 212L322 124'], THIN, { blunt: .8 }), o('straw', 317, 118, 4, 5, 8),
    s('wood', 'M128 240L262 240L278 258L112 258z'), ks('cream', ['M134 246L256 246', 'M126 252L264 252'], THIN, { blunt: .7 }));
}

/** You can hear the hall, and that's all. The receiver is off, so somebody is on the phone */
function ajar() {
  return pic(wall([[40, 110, 50], [350, 110, 50]]), s('wall2', 'M178 0L286 0L286 230L178 230z'), s('floor', 'M0 226L390 226L390 262L0 262z'), k('ink', 'M0 227L390 227', THICK, { blunt: .8 }),
    // through the gap: the telephone on the wall, and the cord that goes round the door
    s('ink', 'M222 56L276 56L272 126L226 126z'), done([...o('cream', 249, 92, 18, 18, 16), ...o('ink', 249, 92, 5.5, 5.5, 8), ...Array.from({ length: 9 }, (_, i) => o('ink', 249 + 12 * Math.cos(i * .6 - .6), 92 + 12 * Math.sin(i * .6 - .6), 2.1, 2.1, 6)).flat()]), ks('ink', ['M235 54L235 46', 'M263 54L263 46'], 6, { blunt: 1, solid: true }),
    k('ink', 'M240 126Q246 176 214 170Q196 164 176 132', THIN, { blunt: .9 }),
    // the door, a little open, and a light under it
    s('terra', 'M284 0L300 0L300 240L284 240z'), s('terra', 'M70 0L84 0L84 240L70 240z'), ks('ink', ['M292 8L292 232', 'M77 8L77 232'], THIN, { blunt: .6 }),
    s('leaf', 'M84 0L200 14L200 250L84 236z'), ks('ink', ['M102 26L182 34L182 118L102 114L102 24', 'M102 138L182 142L182 228L102 216L102 136'], THIN, { blunt: .8 }), k('ink', 'M199 14L199 250', THICK, { blunt: .9 }), s('straw', 'M172 120L190 121L190 129L172 128z'), o('ink', 188, 125, 2.5, 2.5, 6),
    // two doormats' worth of light on the floor
    s('straw', 'M200 250L286 236L330 262L206 262z'));
}

/** Kemal has polished them all. Nobody knows any more which one goes where */
function plates() {
  const plate = (x, y, r) => at(x, y, 1, [...s('straw', 'M-21 -8L21 -8L21 8L-21 8z'), ...ks('ink', ['M-14 -1L13 -1'], 3, { blunt: .8 })], r), letter = (x, y, r, z = 1) => at(x, y, z, [...s('cream', 'M-20 -12L20 -12L20 12L-20 12z'), ...ks('ink', ['M-19 -11L0 3L19 -11'], THIN, { blunt: .8 }), ...done(s('terra', 'M11 2L17 2L17 9L11 9z'))], r);
  return pic(wall([[120, 120, 100], [300, 120, 60]]), s('wall2', 'M26 0L214 0L214 236L26 236z'), s('terra', 'M10 0L26 0L26 236L10 236z'), s('terra', 'M214 0L230 0L230 236L214 236z'), ks('ink', ['M18 8L18 228', 'M222 8L222 228'], THIN, { blunt: .6 }),
    // where the plates were
    s('cream', 'M252 40L344 40L344 138L252 138z'), [56, 80, 104, 128].flatMap((y) => [...done(s('wall', `M262 ${y - 8}L312 ${y - 8}L312 ${y + 6}L262 ${y + 6}z`)), ...done([...o('ink', 266, y - 1, 1.5, 1.5, 5), ...o('ink', 308, y - 1, 1.5, 1.5, 5)]), ...o('straw', 329, y - 1, 6, 6, 9)]),
    at(20, 26, 1, bust(kemal('worried', { look: [4, 3] }), 24, 176)), s('floor', 'M0 232L390 232L390 262L0 262z'), k('ink', 'M0 233L390 233', THICK, { blunt: .8 }),
    // a rag in his hand, and the bucket
    s('cream', 'M196 212L226 200L240 216L232 244L216 230L202 246z'), ks('ink', ['M206 216L214 232', 'M222 208L228 228'], THIN, { blunt: .4 }), grip(206, 208, 1.1, 30),
    plate(284, 172, -64), plate(306, 168, -100), plate(326, 174, -58), plate(298, 180, -28), plate(322, 184, 24), k('ink', 'M264 192Q304 130 346 192', THICK, { blunt: .9 }), s('leaf', 'M260 190L350 190L340 250L270 250z'), ks('ink', ['M263 202L347 202', 'M268 240L342 240'], THIN, { blunt: .8 }),
    letter(40, 246, -8, .9), letter(72, 250, 6, .9), letter(370, 248, -12, .8));
}

// ── The Dom ──
const window_ = (x, y, w, h, c = 'cream') => s(c, `M${x - w} ${y}L${x - w} ${y - h}Q${x - w} ${y - h - w * 1.3} ${x} ${y - h - w * 2.1}Q${x + w} ${y - h - w * 1.3} ${x + w} ${y - h}L${x + w} ${y}z`);
const pin = (x, y, h, w = 3.4) => s('ink', `M${x - w} ${y}L${x - w} ${y - h * .45}L${x} ${y - h}L${x + w} ${y - h * .45}L${x + w} ${y}z`);
/** A tower with its spire: three storeys, and a point with holes in it */
const tower = (x, foot, z = 1) => at(x, foot, z, [...s('ink', 'M-30 0L-30 -108L30 -108L30 0z'), ...s('ink', 'M-25 -106L-25 -142L-3 -226L3 -226L25 -142L25 -106z'), ...[-29, -15, 15, 29].flatMap((a) => pin(a, -106, 30)), ...[-22, 22].flatMap((a) => pin(a, -138, 24)), ...done([...window_(-13, -62, 6, 24), ...window_(13, -62, 6, 24), ...window_(-11, -110, 5, 18), ...window_(11, -110, 5, 18), ...window_(-14, -8, 7, 26)]), ...ks('cream', ['M-27 -54L27 -54', 'M-27 -102L27 -102', 'M-22 -140L22 -140', 'M0 -148L0 -206', 'M-11 -150L-3 -200', 'M11 -150L3 -200', 'M-15 -158L15 -158', 'M-11 -172L11 -172'], 2.2, { blunt: .7 }), ...ks('ink', ['M-4 -226L4 -226', 'M0 -222L0 -236'], 4, { blunt: 1 })]);
const houses = (y) => [[0, 46, 40, 'terra'], [44, 40, 52, 'straw'], [84, 52, 36, 'terra'], [262, 46, 42, 'straw'], [306, 42, 56, 'terra'], [346, 50, 40, 'straw']].flatMap(([x, w, h, c], i) => [...s('cream', `M${x} ${y}L${x} ${y - h * .6}L${x + w} ${y - h * .6}L${x + w} ${y}z`), ...s(c, `M${x - 4} ${y - h * .58}L${x + w / 2} ${y - h * 1.25}L${x + w + 4} ${y - h * .58}z`), ...done([...s('ink', `M${x + w * .2} ${y - h * .2}h8v-9h-8z`), ...s('ink', `M${x + w * .6} ${y - h * .2}h8v-9h-8z`)]), ...(i % 2 ? k('ink', `M${x + w * .7} ${y - h * 1.02}L${x + w * .7} ${y - h * 1.35}`, 7, { blunt: 1, solid: true }) : [])]);
const birds = (list) => list.flatMap(([x, y]) => ks('ink', [`M${x - 9} ${y - 3}Q${x - 4} ${y - 7} ${x} ${y}`, `M${x} ${y}Q${x + 4} ${y - 7} ${x + 9} ${y - 3}`], THIN, { blunt: .4 }));
/** For three hundred years it looked like this: one end done, a stump of a tower, and a crane that nobody used */
const dom1 = () => pic(wall([[120, 110, 80], [280, 100, 60]]), birds([[320, 44], [346, 60], [40, 52]]),
  // the east end, finished
  s('ink', 'M214 214L214 112L236 74L318 74L330 112L330 214z'), [220, 242, 264, 286, 308, 326].flatMap((x, i) => pin(x, 116 - (i % 5 ? 30 : 0), 34)), done([232, 256, 280, 304].flatMap((x) => [...window_(x, 196, 7, 46), ...window_(x, 124, 6, 16)])), ks('cream', ['M218 132L328 132', 'M218 202L328 202'], THIN, { blunt: .8 }),
  // a gap with a low roof, then the stump
  s('straw', 'M132 214L132 176L216 176L216 214z'), s('terra', 'M126 178L138 156L212 156L216 178z'),
  s('ink', 'M66 214L66 92L140 92L140 86L132 86L132 92L118 92L118 84L104 84L104 92L92 92L92 82L78 82L78 92L66 92L140 92L140 214z'), done([...window_(86, 196, 9, 42), ...window_(118, 196, 9, 42), ...window_(86, 126, 7, 18), ...window_(118, 126, 7, 18)]), ks('cream', ['M70 138L136 138', 'M70 202L136 202'], THIN, { blunt: .8 }),
  // the crane
  ks('wood', ['M92 90L104 40', 'M116 90L104 40'], 7, { blunt: 1, solid: true }), ks('wood', ['M104 44L104 90', 'M80 50L176 20', 'M104 26L104 44'], 7, { blunt: 1, solid: true }), ks('ink', ['M104 26L172 21', 'M104 26L82 49', 'M172 22L172 74'], THIN, { blunt: .8 }), s('cream', 'M163 74L181 74L181 88L163 88z'),
  houses(246), s('floor', 'M0 240L390 240L390 262L0 262z'), k('ink', 'M0 241L390 241', THICK, { blunt: .8 }));
/** Two towers, and the scaffolding */
const dom2 = () => pic(wall([[195, 110, 110]]), birds([[52, 60], [78, 44], [340, 70]]), s('ink', 'M150 236L150 128L195 84L240 128L240 236z'), done([...window_(195, 168, 15, 22), ...window_(176, 232, 7, 26), ...window_(195, 232, 9, 32), ...window_(214, 232, 7, 26)]), ks('cream', ['M195 166L195 118', 'M186 166L186 130', 'M204 166L204 130', 'M166 178L224 178'], THIN, { blunt: .8 }),
  at1(0, 0, [...tower(136, 240, 1), ...tower(254, 240, 1)]),
  // somebody is always at it
  ks('straw', ['M216 240L216 98', 'M292 240L292 98', 'M254 98L254 240', 'M208 226L300 226', 'M208 196L300 196', 'M208 166L300 166', 'M208 136L300 136', 'M208 106L300 106'], 5, { blunt: 1, solid: true }), ks('ink', ['M216 226L254 196', 'M254 196L292 166', 'M292 166L254 136', 'M254 136L216 106'], THIN, { blunt: .8 }),
  [[232, 194], [276, 134]].flatMap(([x, y]) => [...s('terra', `M${x - 5} ${y}L${x - 4} ${y - 14}L${x + 4} ${y - 14}L${x + 5} ${y}z`), ...o('cream', x, y - 19, 4.5, 4.5, 8), ...s('straw', `M${x - 6} ${y - 20}Q${x} ${y - 28} ${x + 6} ${y - 20}z`)]),
  s('floor', 'M0 238L390 238L390 262L0 262z'), k('ink', 'M0 239L390 239', THICK, { blunt: .8 }), [[40, 'terra'], [60, 'leaf'], [330, 'straw'], [352, 'terra']].flatMap(([x, c]) => [...s(c, `M${x - 5} 252L${x - 4} 238L${x + 4} 238L${x + 5} 252z`), ...o('cream', x, 233, 4, 4.5, 8)]));
/** From the square you have to lean back. The door is at the bottom */
function dom3() {
  const arch = (x, y, w, h, c, in_) => [...s(c, `M${x - w} ${y}L${x - w} ${y - h}Q${x - w * .9} ${y - h - w * .9} ${x} ${y - h - w * 1.7}Q${x + w * .9} ${y - h - w * .9} ${x + w} ${y - h}L${x + w} ${y}z`), ...(in_ ?? [])];
  const one = (x, y, z, c, r = 0) => at(x, y, z, [...s('ink', 'M-5 0L-5 -14L-1 -14L-1 0z'), ...s('ink', 'M1 0L1 -14L5 -14L5 0z'), ...s(c, 'M-8 -12L-7 -32Q0 -37 7 -32L8 -12z'), ...at(0, -40, 1, [...o('cream', 0, 0, 6, 6.5, 9), ...s('ink', 'M-6.500 -1Q-6 -9 0 -8.500Q6 -9 6.500 -1Q0 -5 -6.500 -1z')], r)]);
  return pic(s('ink', 'M0 0L390 0L390 226L0 226z'),
    done([...arch(195, 226, 66, 84, 'wall'), ...arch(195, 226, 52, 76, 'ink'), ...arch(195, 226, 40, 66, 'wall2'), ...arch(195, 226, 27, 52, 'ink')]),
    done([...arch(195, 226, 17, 30, 'terra')]), ks('ink', ['M195 226L195 170'], THIN, { blunt: .9 }), done(o('straw', 190, 204, 2, 2, 6)),
    done([...arch(58, 226, 40, 62, 'wall'), ...arch(58, 226, 28, 50, 'ink'), ...arch(332, 226, 40, 62, 'wall'), ...arch(332, 226, 28, 50, 'ink')]), ks('cream', ['M118 222L118 10', 'M272 222L272 10', 'M8 222L8 10', 'M382 222L382 10', 'M126 222L126 30', 'M264 222L264 30'], THIN, { blunt: .8 }),
    done([...window_(58, 90, 12, 50), ...window_(332, 90, 12, 50), ...window_(164, 62, 9, 40), ...window_(195, 50, 10, 46), ...window_(226, 62, 9, 40)]), ks('ink', ['M58 88L58 20', 'M332 88L332 20', 'M195 48L195 4'], THIN, { blunt: .9 }), ks('cream', ['M14 106L112 106', 'M278 106L376 106'], THIN, { blunt: .8 }),
    s('floor', 'M0 222L390 222L390 262L0 262z'), k('ink', 'M0 223L390 223', THICK, { blunt: .8 }), ks('ink', ['M40 240L120 238', 'M220 248L330 246'], THIN), one(186, 234, .6, 'leaf', -30), one(150, 246, .95, 'straw', -35), one(262, 250, 1, 'terra', -35), one(282, 252, .7, 'leaf', -30), one(70, 248, .85, 'terra', 0));
}
export const AROUND = { quiet, quiet2, friend, ajar, dom1, dom2, dom3, wuff, plates };
/** Where the strip is cut when there's little room */
export const AT = { quiet: .6, quiet2: .72, friend: .3, ajar: .3, dom1: .3, dom2: .35, dom3: .95, plates: .4 };
