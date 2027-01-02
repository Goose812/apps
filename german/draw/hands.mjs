// One set of hands for everybody, each in a box 120 wide and 100 high. The sleeve comes from below, in the colour of whoever it belongs to.
// Never one finger by itself, never a flat hand at the end of a straight arm, and never a hand in the air without what it does.
import { s, o, k, ks } from './wood.mjs';
import { THIN } from './people.mjs';
const cuts = (list) => ks('ink', list, THIN, { blunt: .5 });
/** Holds something that stands up: draw it before the hand */
export const hold = (sleeve = 'ink', what = []) => [...s(sleeve, 'M28 104L38 80L68 78L78 104z'), ...what, ...s('cream', 'M38 84L67 81L67 73L38 76z'), ...s('cream', 'M39 76L37 58Q40 48 52 48Q66 48 67 58L67 73z'), ...cuts(['M45 49L46 62', 'M53 48L53 62', 'M60 49L60 62']), ...s('cream', 'M39 64L57 61Q62 65 58 69L41 72z')];
/** Gives you something: the palm is up, and it lies there */
export const give = (sleeve = 'ink', what = []) => [...s(sleeve, 'M-6 106L-6 76L34 66L34 88L10 106z'), ...s('cream', 'M28 68L46 62L60 64L92 62L95 68L66 76L48 86L30 88z'), ...cuts(['M70 69L90 65', 'M62 73L84 70']), ...what, ...s('cream', 'M42 66L50 50L58 51L57 66L50 72z')];
/** Lies on a table: the wrist is bent and the fingers hang over the edge. The table belongs to it */
export const rest = (sleeve = 'ink', table = 'terra') => [...s(table, 'M0 68L120 68L120 100L0 100z'), ...k('ink', 'M0 68L120 68', 3.4, { blunt: .8 }), ...s(sleeve, 'M-8 24L12 -8L50 50L40 66L20 62z'), ...s('cream', 'M36 52L48 46L66 50L80 62L80 78L75 81L72 70L70 82L64 84L63 71L60 82L54 83L54 71L50 78L45 77L44 66z'), ...cuts(['M70 56L74 68', 'M61 54L64 68', 'M52 54L55 68']), ...s('cream', 'M38 56L50 60L50 68L40 68z')];
/** Me: an open hand on your own chest, fingers a little bent. Always drawn on the chest */
export const me = (jumper = 'leaf', sleeve = jumper) => [...s(jumper, 'M8 100L12 26Q34 10 48 8L60 20L72 8Q88 10 108 26L112 100z'), ...k('ink', 'M48 8L60 20L72 8', THIN, { blunt: .8 }), ...s(sleeve, 'M10 100L16 84L44 72L56 88L46 100z'),
  ...s('cream', 'M42 74L50 58L60 50L78 44L82 48L70 56L87 52L90 57L73 62L88 61L90 66L72 69L83 71L83 76L68 76L56 88z'), ...cuts(['M70 56L62 59', 'M73 62L64 64', 'M72 69L64 69']), ...s('cream', 'M50 62L49 44L55 42L60 54L58 64z')];
const key = [...o('straw', 62, 56, 8, 7, 9), ...o('cream', 62, 56, 3, 2.6, 7), ...s('straw', 'M69 53L92 53L92 60L88 60L88 57L84 57L84 60L80 60L80 57L69 57z')];
const ladle = [...s('ink', 'M46 96L51 97L64 33L59 31z'), ...s('ink', 'M46 92L40 99L47 103L52 97z'), ...s('straw', 'M56 16L60 12L104 21L102 28Q94 42 76 39Q58 35 56 16z'), ...k('ink', 'M64 20L97 27', THIN, { blunt: .6 })];
export const HANDS = { 'holds a ladle': hold('ink', ladle), 'gives a key': give('straw', key), 'lies on the table': rest('straw'), 'me': me('leaf') };
