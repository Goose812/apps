// The people. Each is drawn from the chest up in a box 200 wide and 240 high, and looks at you or to the right.
// The same eyes, nose cut and two line weights for everybody: THICK for what makes a face, THIN for everything else.
import { s, o, k, ks, at } from './wood.mjs';

export const THICK = 3.4, THIN = 2.2;
const turn = (list, r, x = 90, y = 172) => at(x, y, 1, at(-x, -y, 1, list), r);
/** How far the brows go down in the middle (left, right), and how low they are (left, right). `worried` is how Kemal looks when nothing is wrong */
// Renate's nose is always straight, never bent down at its tip, her hands never grasp or rub, and nothing yellow is ever pinned to her chest.
const BROW = { calm: [0, 0, 0, 0], pleased: [-1, -1, -2, -2], annoyed: [6, 6, 3, 3], puzzled: [-3, 2, -8, 2], worried: [-7, -7, 1, 1], thinking: [0, 1, -7, 1] };

/** Two eyes and brows, seen from the front. `d` is half the way between them, `look` where the eyes go */
export function eyes(x, y, d, mood, { brow = 13, up = 13, w = THICK, look = [0, 0], open = false } = {}) {
  const [l, r, hl, hr] = BROW[mood], flatter = mood === 'annoyed';
  const eye = (cx) => (mood === 'pleased' && !open ? k('ink', `M${cx - 7} ${y + 2}Q${cx} ${y - 7} ${cx + 7} ${y + 2}`, THICK, { blunt: .4 })
    : [...o('ink', cx + look[0], y + look[1], 3.7, flatter ? 3.1 : 4.5, 7), ...k('ink', flatter ? `M${cx - 7} ${y - 3}L${cx + 7} ${y - 3}` : `M${cx - 8} ${y - 3}Q${cx} ${y - 9} ${cx + 8} ${y - 3}`, THIN, { blunt: .4 })]);
  return [...eye(x - d), ...eye(x + d),
    ...k('ink', `M${x - d - brow} ${y - up + hl + 2}Q${x - d} ${y - up - 5 + hl} ${x - d + brow} ${y - up + hl + l}`, w, { blunt: .35 }),
    ...k('ink', `M${x + d - brow} ${y - up + hr + r}Q${x + d} ${y - up - 5 + hr} ${x + d + brow} ${y - up + hr + 2}`, w, { blunt: .35 })];
}
export const nose = (x, y, l = 20, w = 9) => k('ink', `M${x - 2} ${y}L${x - w * .8} ${y + l}L${x + w * .7} ${y + l + 1}`, THICK, { blunt: .3 });
export const mouth = (x, y, w, mood) => k('ink', { calm: `M${x - w} ${y}Q${x} ${y + 3} ${x + w} ${y}`, pleased: `M${x - w - 2} ${y - 4}Q${x} ${y + 12} ${x + w + 2} ${y - 4}`, annoyed: `M${x - w} ${y + 4}Q${x} ${y - 5} ${x + w} ${y + 4}`, puzzled: `M${x - w * .7} ${y + 3}Q${x} ${y - 3} ${x + w} ${y - 3}`, worried: `M${x - w} ${y + 2}Q${x} ${y - 2} ${x + w} ${y + 2}`, thinking: `M${x - w * .4} ${y + 1}Q${x + 4} ${y - 1} ${x + w} ${y - 4}` }[mood], THICK, { blunt: .25 });

/** Renate: 71, in profile, the highest head in any group. Short grey hair like a brush */
export function renate(mood = 'calm', { mouthOpen = false } = {}) {
  const lips = mouthOpen ? 'L141 131L127 135L129 144L139 146' : { calm: 'L141 131L133 136L139 141', pleased: 'L141 131L134 136L140 141', annoyed: 'L139 131L134 137L138 142', puzzled: 'L140 131L134 135L143 141' }[mood];
  const head = [
    ...s('cream', `M110 62L118 78Q122 84 120 91L157 119L155 125L136 125${lips}L135 149L137 158Q131 168 118 168Q112 176 104 172L84 160L66 132L70 74z`),
    ...k('ink', 'M157 119L155 125L136 125.500', THICK, { blunt: .5 }),
    ...s('cream', 'M78 104Q90 98 92 110Q92 124 82 128Q76 118 78 104z'), ...k('ink', 'M82 107Q89 107 86 116L83 122', THIN, { blunt: .3 }), ...o('straw', 83, 135, 4.2, 4.6, 8),
    // hair: short, grey, and it stands up
    ...s('cream', 'M113 71L121 55L112 51L117 36L104 40L107 25L94 32L91 17L82 28L74 15L67 29L56 20L55 35L42 30L45 46L32 46L39 61L28 68L38 77L30 89L41 94L36 107L48 111L48 123L57 126L59 136L66 143L72 128L78 126Q74 112 79 103Q88 96 92 102L96 84Q104 76 113 71z', 11),
    ...ks('ink', ['M108 69L112 50', 'M101 73L103 44', 'M95 78L93 48', 'M90 84L82 44', 'M85 90L70 42', 'M80 95L58 46', 'M76 100L49 58'], THIN, { lean: .3 }), ...ks('ink', ['M73 106L46 72', 'M70 111L46 88', 'M69 118L50 102', 'M69 126L54 114'], THIN, { lean: .3, fine: true }),
    ...(mood === 'pleased' ? k('ink', 'M101 97Q109 88 116 97', THICK, { blunt: .4 }) : [...o('ink', 110, 96, 3.7, mood === 'annoyed' ? 3.1 : mood === 'puzzled' ? 5.4 : 4.5, 7), ...k('ink', mood === 'annoyed' ? 'M100 92L117 94' : mood === 'puzzled' ? 'M100 91Q108 83 117 89' : 'M100 93Q108 87 117 92', THIN, { blunt: .4 })]),
    ...k('ink', { calm: 'M100 84Q109 78 122 83', pleased: 'M100 82Q110 75 122 80', annoyed: 'M99 82Q111 80 124 91', puzzled: 'M104 82Q111 72 121 77' }[mood], THICK, { blunt: .35 }),
    // what 71 years do
    ...ks('ink', ['M97 95L89 91', 'M97 99L88 100', 'M98 103L91 107'], THIN), ...k('ink', mood === 'pleased' ? 'M130 126Q118 128 114 138' : 'M130 127Q121 131 122 145', THIN), ...k('ink', 'M107 104Q112 107 117 105', THIN, { fine: true }), ...k('ink', 'M118 168Q108 170 100 160', THIN),
    ...(mouthOpen ? s('ink', 'M141 131L127 135L129 144L139 146L134 138z') : k('ink', { calm: 'M134 136L125 138', pleased: 'M137 135Q129 142 120 134', annoyed: 'M135 137Q128 137 125 142', puzzled: 'M135 135L128 137' }[mood], THICK, { blunt: .2, lean: .3 })),
  ];
  return [
    ...s('cream', 'M78 130L76 206L112 206L108 164z'), ...ks('ink', ['M84 170Q87 186 85 200', 'M99 174Q100 188 105 198'], THIN),
    // cardigan over a blouse with a round collar
    ...s('ink', 'M20 240Q24 208 64 196L80 192L94 226L112 194L126 198Q166 208 172 240z'),
    ...s('cream', 'M78 190L94 206L112 192L119 202Q112 216 98 212L94 208L88 213Q74 214 70 202z'), ...k('ink', 'M94 207L95 240', THIN, { blunt: .5 }),
    ...ks('cream', ['M36 238Q40 222 56 210', 'M54 240Q56 226 68 216', 'M72 240Q73 230 79 222', 'M154 238Q150 222 136 210', 'M137 240Q135 228 125 216', 'M120 240Q119 231 113 222'], THIN, { lean: .4 }),
    ...o('straw', 101, 226, 4, 4, 8), ...[...s('cream', 'M121 213L146 213L150 232L117 232z'), ...s('terra', 'M123 215L144 215L147 230L120 230z'), ...s('cream', 'M125 218L132.500 218L132.500 223L124 223z'), ...s('cream', 'M135 218L142.500 218L143.500 223L135 223z')].map(([f, q]) => [f, q, 'done']),
    ...turn(head, { calm: 0, pleased: -2, annoyed: 4, puzzled: -7 }[mood]),
  ];
}

/** Mila: all hair up like the leaves of a carrot, a gap in her teeth. `proud` is the grin with her eyes open */
export function mila(mood = 'calm', { crumbs = true, body = true, proud = false, look, small = false, hat = false } = {}) {
  // Each lock starts under the band, fans out and bends over, and is split near its end
  const lock = (dx, h, bend) => { const a = [100 + dx * .1, 95], c = [100 + dx * .3, 92 - h * 1.12], e = [100 + dx + bend, 92 - h + Math.abs(bend) * 1.2], f = (u) => [0, 1].map((i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * c[i] + u * u * e[i]), g = Math.sign(bend), [x, y] = f(.56), [v, w] = f(.74);
    return [...k('ink', `M${a}Q${c} ${e}`.replaceAll(',', ' '), 6, { lean: .55, solid: true }), ...k('ink', `M${x} ${y}Q${v + g * 3} ${w - 7} ${v + g * 12} ${w - 10}`, 4, { lean: .35, solid: true }), ...k('ink', `M${x} ${y}Q${v - g * 5} ${w - 2} ${v - g * 5} ${w - 13}`, 4, { lean: .35, solid: true }), ...k('ink', `M${f(.8).join(' ')}Q${f(.9).map((n, i) => n - (i ? 6 : 0)).join(' ')} ${f(.92).map((n, i) => n + (i ? -12 : g * 5)).join(' ')}`, 3, { lean: .35, solid: true })]; };
  return [
    ...[[-38, 47, -14], [-25, 65, -12], [-11, 78, -8], [3, 84, 6], [17, 75, 9], [30, 61, 13], [41, 43, 14]].flatMap((x) => lock(...x)),
    ...(body ? [...s('ink', 'M36 240Q38 208 78 200L122 200Q162 208 164 240z'), ...ks('cream', ['M46 216Q100 236 154 216', 'M40 229Q100 249 160 229'], 5, { blunt: .5, solid: true }), ...s('cream', 'M86 184L86 204Q100 214 114 204L114 184z'), ...k('ink', 'M80 203Q100 222 120 203', THICK, { blunt: .6 })] : []),
    ...o('cream', 54, 146, 9, 12, 9), ...o('cream', 146, 146, 9, 12, 9), ...k('ink', 'M50 141Q57 146 52 152', THIN, { fine: true }), ...k('ink', 'M150 141Q143 146 148 152', THIN, { fine: true }),
    ...s('cream', 'M56 130Q56 96 100 94Q144 96 144 130Q146 172 120 188Q100 200 80 188Q54 172 56 130z'),
    ...s('ink', 'M53 148Q47 98 90 92L94 84L106 84L110 92Q153 98 147 148L139 146Q139 128 128 116Q114 118 100 111Q86 118 72 116Q61 128 61 146z'),
    ...ks('cream', ['M57 134Q58 124 62 117', 'M67 109Q75 100 88 96', 'M143 134Q142 124 138 117', 'M133 109Q125 100 112 96'], THIN), ...ks('cream', ['M66 122Q74 105 93 97', 'M80 113Q87 104 96 98', 'M134 122Q126 105 107 97', 'M120 113Q113 104 104 98'], THIN, { fine: true }), ...k('cream', 'M100 110L100 98', THIN, { fine: true }),
    ...ks('ink', ['M60 140Q55 156 64 170', 'M140 140Q145 156 136 170'], 4, { lean: .2, solid: true }),
    ...s('straw', 'M89 84Q100 78 111 84L110 95Q100 90 90 95z'),
    ...eyes(100, 142, 20, mood, { brow: 10, up: mood === 'puzzled' ? 17 : 13, open: proud, look: look ?? [0, 0], w: small ? THIN : THICK }), ...k('ink', 'M99 150L95 159L102 160', THIN, { blunt: .3 }),
    ...(mood === 'pleased' ? [...s('ink', 'M82 167Q100 173 118 167Q114 185 100 186Q86 185 82 167z'), ...s('cream', 'M86 169L97 172L97 178L88 176z').map(([f, q]) => [f, q, 'done']), ...s('cream', 'M103 172L114 169L112 176L103 178z').map(([f, q]) => [f, q, 'done'])] : mood === 'puzzled' ? s('ink', 'M92 172Q100 166 109 172Q109 184 100 185Q92 183 92 172z') : mouth(100, 174, 10, mood)),
    ...ks('ink', ['M67 158L74 161', 'M67 164L72 166', 'M133 158L126 161', 'M133 164L128 166'], THIN, { fine: true }),
    ...(crumbs ? [[72, 211, 2.6], [88, 222, 1.8], [93, 226, 3], [121, 214, 2.2]].flatMap(([x, y, r]) => o('straw', x, y, r, r * .8, 5)) : []),
    // somebody else's cap, down over her eyes. Her hair doesn't fit in it
    ...(hat ? [...at(0, 62, 1, [...CAP, ...CONE], -3), ...at(8, 52, 1, PENCIL)] : []),
  ];
}
/** Mila turned away: all you get is hair, one ear and a cheek */
export function milaBack() {
  const all = mila('calm', { crumbs: false });
  return [...all.slice(0, 28), ...s('ink', 'M36 240Q38 208 78 200L122 200Q162 208 164 240z'), ...ks('cream', ['M44 216Q100 232 156 216', 'M39 229Q100 245 161 229'], 5, { blunt: .5, solid: true }), ...s('cream', 'M88 180L86 203Q102 210 118 203L118 180z'),
    ...s('cream', 'M118 104Q148 112 147 140Q151 148 147 154Q150 176 124 188L104 190z'), ...s('ink', 'M56 150Q50 98 92 92L94 84L106 84L110 92Q140 96 146 122Q134 128 130 146Q131 168 116 184Q98 196 80 186Q56 176 56 150z'),
    ...s('cream', 'M118 134Q130 128 133 142Q134 156 124 160Q114 154 118 134z'), ...k('ink', 'M122 139Q129 139 126 147L124 153', THIN, { blunt: .3 }),
    ...ks('cream', ['M64 146Q62 120 90 100', 'M74 158Q72 124 97 101', 'M88 168Q84 130 102 101', 'M104 166Q102 128 107 100', 'M128 118Q118 106 111 99'], THIN), ...k('ink', 'M143 134Q147 139 146 144', THIN, { blunt: .4 }), ...s('straw', 'M89 84Q100 78 111 84L110 95Q100 90 90 95z')];
}

/** Kemal: ears that stick out, a small rolled cap, a short beard, a pencil. He worries */
const CAP = at(4, -14, 1, [...s('ink', 'M58 88Q54 46 100 42Q146 46 142 88z'), ...s('straw', 'M50 78Q100 66 150 78L150 94Q100 82 50 94z'), ...ks('ink', ['M62 78L58 91', 'M76 75L73 87', 'M90 73L88 85', 'M104 73L104 85', 'M118 74L120 86', 'M132 76L136 89'], THIN), ...ks('cream', ['M74 64Q82 52 96 50', 'M120 52Q130 58 133 66'], THIN)], 4);
const CONE = at(50, 72, 1, [...k('ink', 'M0 -8Q-4 -18 -1 -25', THIN, { blunt: .7 }), ...s('leaf', 'M0 -14L-9 -24L-20 -22L-16 -14L-20 -8L-8 -8z'), ...[[0, 17, 5], [-5, 11, 7], [5, 11, 7], [-8, 3, 8], [8, 3, 8], [0, 5, 8], [-4, -4, 8], [4, -4, 8]].flatMap(([x, y, r]) => s('leaf', `M${x - r} ${y - r}Q${x} ${y - r - 4} ${x + r} ${y - r}Q${x + r} ${y + 3} ${x} ${y + r + 2}Q${x - r} ${y + 3} ${x - r} ${y - r}z`))], 10);
const PENCIL = [...s('terra', 'M134 100L178 75L183 83L139 108z'), ...s('cream', 'M178 75L195 70L183 83z'), ...o('ink', 194, 71, 2.2, 2.2, 5)];
export function kemal(mood = 'worried', { bare = false, look } = {}) {
  return [
    ...s('ink', 'M14 240Q18 206 70 198L130 198Q182 206 186 240z'),
    ...s('cream', 'M82 172L82 202Q100 216 118 202L118 172z'),
    ...s('straw', 'M62 240L64 222L74 222L74 205L82 201L84 222L116 222L118 201L126 205L126 222L136 222L138 240z'), ...o('ink', 79, 226, 2.4, 2.4, 6), ...o('ink', 121, 226, 2.4, 2.4, 6),
    ...ks('cream', ['M30 238Q34 222 52 212', 'M44 240Q46 228 56 218', 'M170 238Q166 222 148 212', 'M156 240Q154 228 144 218'], THIN),
    ...s('cream', 'M61 106Q42 94 41 113Q43 134 63 134z'), ...s('cream', 'M139 106Q158 94 159 113Q157 134 137 134z'),
    ...k('ink', 'M56 111Q47 106 48 116Q50 124 56 126', THIN, { blunt: .2 }), ...k('ink', 'M144 111Q153 106 152 116Q150 124 144 126', THIN, { blunt: .2 }),
    ...s('cream', 'M58 92Q58 66 100 64Q142 66 142 92L142 138Q138 174 118 182Q100 188 82 182Q62 174 58 138z'),
    // beard: short, along the jaw
    ...s('ink', 'M57 122L63 126Q66 150 78 158Q88 150 100 149Q112 150 122 158Q134 150 137 126L143 122Q146 168 120 183Q100 191 80 183Q54 168 57 122z'),
    ...s('cream', 'M86 162Q100 156 114 162Q111 169 100 169Q89 169 86 162z'),
    ...ks('cream', ['M63 142L68 155', 'M70 157L75 168', 'M79 167L83 177', 'M92 173L93 183', 'M108 173L107 183', 'M121 167L117 177', 'M130 157L125 168', 'M137 142L132 155'], THIN, { fine: true }),
    // hair in front, and a cap that has slid
    ...s('ink', 'M60 98Q62 76 84 78L96 90L98 80L110 91L112 80L124 90L128 78Q138 84 140 98L132 88L60 88z'),
    ...(bare ? [...s('ink', 'M58 94Q50 70 66 58L64 48L76 52L82 42L92 49L102 40L110 49L122 43L126 54L138 52L136 64Q148 76 142 96L134 90Q100 96 68 90L58 96z'), ...ks('cream', ['M74 72Q80 62 92 58', 'M126 72Q122 62 112 57'], THIN)] : [...CAP, ...PENCIL,
    // a hop cone in his cap: that's what he brews with
    ...CONE]),
    ...eyes(100, 114, 19, mood, { up: 13, look: look ?? [0, 0] }), ...(mood === 'worried' ? k('ink', 'M99 98L101 104', THIN, { blunt: .3 }) : []), ...nose(100, 118, 22, 9), ...mouth(100, 164, 8, mood),
  ];
}

/** Herr Pütz: wide, no neck, a moustache past his cheeks, a straw hat */
export function puetz(mood = 'calm') {
  const m = { calm: 0, pleased: -6, annoyed: 8, puzzled: 2 }[mood];
  return [
    ...s('ink', 'M0 240Q4 200 50 190L150 190Q196 200 200 240z'),
    ...s('cream', 'M66 184L100 232L134 184z'), ...s('leaf', 'M93 206L100 200L107 206L104 212L110 240L90 240L96 212z'),
    ...ks('cream', ['M20 208L20 240', 'M36 199L36 240', 'M52 196L52 240', 'M68 206L68 240', 'M180 208L180 240', 'M164 199L164 240', 'M148 196L148 240', 'M132 206L132 240'], THIN, { blunt: .6 }),
    ...ks('cream', ['M8 220L84 220', 'M2 234L90 234', 'M116 220L192 220', 'M110 234L198 234'], THIN, { blunt: .6 }),
    ...o('cream', 38, 128, 8, 13, 9), ...o('cream', 162, 128, 8, 13, 9), ...k('ink', 'M36 122Q42 128 37 135', THIN), ...k('ink', 'M164 122Q158 128 163 135', THIN),
    ...s('cream', 'M40 130Q34 100 46 84L154 84Q166 100 160 130Q166 184 132 196Q100 204 68 196Q34 184 40 130z'),
    ...ks('ink', ['M74 190Q100 200 126 190'], THIN),
    ...s('straw', 'M8 92Q100 66 192 92Q186 104 172 103Q100 84 28 103Q14 104 8 92z'), ...s('straw', 'M50 84Q50 34 72 30Q100 22 128 30Q150 34 150 84Q100 72 50 84z'),
    ...s('ink', 'M50 84Q50 72 52 66Q100 54 148 66Q150 72 150 84Q100 72 50 84z'),
    ...ks('ink', ['M62 58Q66 40 76 36', 'M78 54Q80 40 86 34', 'M94 51Q95 38 97 31', 'M110 51Q110 38 108 31', 'M126 54Q124 42 119 34', 'M139 58Q136 44 128 37', 'M22 94Q60 80 96 79', 'M178 94Q140 80 106 79'], THIN), ...ks('ink', ['M36 99Q60 90 84 87', 'M164 99Q140 90 118 87'], THIN, { fine: true }),
    ...eyes(100, 119, 22, mood, { brow: 14, up: 12 }), ...ks('ink', ['M64 128L57 131', 'M136 128L143 131'], THIN),
    ...s('cream', 'M88 130Q84 149 100 149Q116 149 112 130z').map(([f, q]) => [f, q, 'done']), ...k('ink', 'M90 132Q84 149 100 150Q116 149 110 132', THICK, { blunt: .3 }),
    ...s('ink', `M100 149Q82 143 64 153Q38 164 6 ${136 + m}Q18 ${170 + m * .5} 56 174Q86 174 100 162Q114 174 144 174Q182 ${170 + m * .5} 194 ${136 + m}Q162 164 136 153Q118 143 100 149z`),
    ...ks('cream', ['M92 155Q72 153 48 163', `M90 162Q70 166 38 ${164 + m * .3}`, 'M108 155Q128 153 152 163', `M110 162Q130 166 162 ${164 + m * .3}`], THIN),
    ...k('ink', { calm: 'M90 181Q100 183 110 181', pleased: 'M86 178Q100 190 114 178', annoyed: 'M88 185Q100 178 112 185', puzzled: 'M90 183Q100 179 112 180' }[mood], THICK, { blunt: .2 }),
  ];
}

/** Derya: a cloud of curls, wider than her face, with a screwdriver right through it */
export function derya(mood = 'pleased') {
  const curls = [[46, 86, 27], [38, 120, 25], [44, 152, 22], [62, 56, 27], [92, 40, 28], [124, 44, 28], [150, 66, 27], [163, 100, 26], [160, 134, 24], [152, 160, 18], [100, 74, 40]];
  return [
    ...s('straw', 'M2 42Q0 34 8 30L34 42L30 54L6 46Q2 45 2 42z'), ...ks('ink', ['M10 36L29 45', 'M8 42L27 50'], THIN, { blunt: .4 }), ...s('cream', 'M28 44L54 54L52 61L26 51z'), ...s('cream', 'M168 102L187 109L197 107L194 120L185 116L166 109z'),
    ...curls.flatMap(([x, y, r]) => o('ink', x, y, r, r, 13)),
    ...s('ink', 'M30 240Q34 210 74 202L126 202Q166 210 170 240z'), ...s('cream', 'M84 180L84 204Q100 218 116 204L116 180z'),
    ...s('leaf', 'M62 240L66 206L78 203L84 226L116 226L122 203L134 206L138 240z'), ...o('straw', 79, 222, 4, 4, 7), ...o('straw', 121, 222, 4, 4, 7),
    ...s('cream', 'M62 112Q62 84 100 82Q138 84 138 112Q140 160 118 180Q100 192 82 180Q60 160 62 112z'),
    ...[[60, 98, 13], [74, 86, 13], [92, 80, 13], [110, 80, 13], [127, 87, 13], [140, 100, 13]].flatMap(([x, y, r]) => o('ink', x, y, r, r, 10)),
    ...curls.slice(0, 10).flatMap(([x, y, r]) => ks('cream', [`M${x - r * .55} ${y + 2}Q${x - r * .4} ${y - r * .7} ${x + r * .2} ${y - r * .5}`, `M${x - r * .1} ${y + r * .45}Q${x + r * .6} ${y + r * .3} ${x + r * .5} ${y - r * .3}`], THIN)),
    ...eyes(100, 124, 18, mood), ...ks('ink', ['M73 128L67 126', 'M127 128L133 126'], THIN), ...nose(100, 128, 18, 8),
    ...(mood === 'pleased' ? [...s('ink', 'M80 158Q100 164 120 158Q116 177 100 178Q84 177 80 158z'), ...s('cream', 'M85 160Q100 165 115 160L113 166Q100 170 87 166z').map(([f, q]) => [f, q, 'done'])] : mouth(100, 164, 11, mood)),
  ];
}

/** Frau Nowak: hair like a bell, glasses with corners. She wants to think about it */
export function nowak(mood = 'thinking') {
  return [
    ...s('ink', 'M100 34Q46 36 44 96Q44 142 30 172Q56 184 76 172L124 172Q144 184 170 172Q156 142 156 96Q154 36 100 34z'),
    ...s('ink', 'M34 240Q36 210 76 202L124 202Q164 210 166 240z'), ...s('cream', 'M88 172L86 204L114 204L112 172z'),
    ...s('leaf', 'M70 198Q100 220 130 198L136 212Q118 226 104 226L112 240L88 240L96 226Q82 226 64 212z'), ...ks('ink', ['M78 208Q92 218 98 220', 'M122 208Q108 218 102 220'], THIN),
    ...s('cream', 'M64 88Q82 80 100 62Q118 80 136 88L136 128Q132 168 100 178Q68 168 64 128z'),
    ...ks('cream', ['M58 92Q60 62 84 48', 'M54 110Q54 134 46 160', 'M62 142Q60 158 54 170', 'M142 92Q140 62 116 48', 'M146 110Q146 134 154 160', 'M138 142Q140 158 146 170', 'M72 78Q78 62 94 52', 'M128 78Q122 62 106 52'], THIN),
    ...eyes(100, 117, 19, mood, { up: 19, brow: 10, look: mood === 'thinking' ? [4, -3] : [0, 0] }),
    ...[[81, -1], [119, 1]].flatMap(([x, d]) => k('ink', `M${x - 15 * d} 108L${x + 19 * d} 102L${x + 14 * d} 125Q${x} 135 ${x - 13 * d} 125L${x - 15 * d} 107`, THICK, { blunt: .9 })), ...k('ink', 'M95 111Q100 108 105 111', THICK, { blunt: .7 }),
    ...k('ink', 'M100 124L95 142L103 143', THICK, { blunt: .3 }), ...mouth(mood === 'thinking' ? 104 : 100, 157, 9, mood),
    ...ks('ink', ['M80 146Q82 152 87 155', 'M120 146Q118 152 113 155'], THIN, { fine: true }),
  ];
}

/** Paul: young, a smooth face with a few hairs on his chin, a peaked cap pushed back, hair stuck to his forehead, a bag across his chest */
export function paul(mood = 'puzzled', { look, open = false } = {}) {
  return [
    ...s('ink', 'M10 240Q14 210 68 202L132 202Q186 210 190 240z'), ...s('cream', 'M78 176L76 206Q100 222 124 206L122 176z'),
    ...s('straw', 'M138 203L158 208L86 240L52 240z'), ...k('ink', 'M146 207L68 240', THIN, { blunt: .5 }),
    ...ks('cream', ['M26 238Q30 224 46 214', 'M42 238Q46 226 58 218', 'M174 238Q170 224 160 216'], THIN),
    ...o('cream', 52, 130, 8, 12, 9), ...o('cream', 148, 130, 8, 12, 9), ...k('ink', 'M50 125Q56 130 51 136', THIN), ...k('ink', 'M150 125Q144 130 149 136', THIN),
    ...s('cream', 'M54 120Q54 78 100 76Q146 78 146 120Q148 152 138 170Q124 190 100 191Q76 190 62 170Q52 152 54 120z'),
    // the cap is pushed back and has turned: its peak sticks out to the side
    ...s('ink', 'M136 62Q166 64 191 57L196 67Q174 82 146 88z'), ...k('cream', 'M150 77Q170 73 186 65', THIN, { blunt: .4 }),
    ...s('ink', 'M50 112Q40 50 94 40Q142 36 152 84L149 94Q138 82 118 82Q76 84 50 112z'), ...ks('cream', ['M60 86Q64 60 86 52', 'M78 72Q86 58 104 52', 'M138 78Q134 60 120 52'], THIN), ...s('straw', 'M88 66Q100 60 112 66L110 76L90 76z'),
    ...ks('ink', ['M56 112Q54 120 58 130', 'M61 106Q59 114 62 122', 'M144 104Q147 116 143 128', 'M139 98Q141 108 138 118', 'M78 84Q74 95 80 104', 'M90 81Q86 93 93 102', 'M102 80Q99 90 104 98', 'M67 90Q63 98 66 106'], THICK, { lean: .25 }),
    ...eyes(100, 130, 19, mood, { look: look ?? [0, 0] }), ...nose(100, 134, 19, 8),
    ...(mood === 'puzzled' || open ? o('ink', 103, 169, 7, 5, 8) : mouth(100, 168, 11, mood)), ...ks('ink', ['M84 184L87 180', 'M93 187L95 183', 'M104 187L106 183', 'M114 184L115 180'], THIN, { fine: true }),
  ];
}

/** Paul from behind: cap, hair in his neck, the strap of the bag */
export function paulBack() {
  return [...s('ink', 'M10 240Q14 210 68 202L132 202Q186 210 190 240z'), ...s('straw', 'M62 203L42 208L114 240L148 240z'), ...k('ink', 'M54 207L132 240', THIN, { blunt: .5 }), ...ks('cream', ['M26 238Q30 224 42 216', 'M174 238Q170 224 154 214', 'M158 238Q154 226 142 218'], THIN),
    ...s('cream', 'M78 168L76 204Q100 212 124 204L122 168z'), ...o('cream', 52, 130, 8, 12, 9), ...o('cream', 148, 130, 8, 12, 9), ...s('cream', 'M54 108L146 108Q148 150 134 170L66 170Q52 150 54 108z'),
    ...s('ink', 'M54 104L146 104Q148 138 140 156L132 168L128 180L120 170L112 184L104 172L94 185L88 172L78 182L72 168L62 160Q52 138 54 104z'), ...ks('cream', ['M70 128L74 156', 'M86 130L88 162', 'M104 130L104 164', 'M120 130L118 160', 'M134 126L130 150'], THIN),
    ...s('ink', 'M62 62Q34 62 8 54L4 64Q24 82 54 90z'), ...k('cream', 'M50 76Q30 72 13 63', THIN, { blunt: .4 }), ...s('ink', 'M50 116Q44 44 100 40Q156 44 150 116Q100 104 50 116z'), ...s('straw', 'M49 106Q100 94 151 106L151 118Q100 106 49 118z'), ...s('cream', 'M82 108Q100 92 118 108z'), ...ks('cream', ['M62 92Q62 62 86 52', 'M138 92Q138 62 114 52', 'M100 90L100 48'], THIN)];
}

/** The gnome: nobody else has a pointed hat */
export function gnome() {
  return [
    ...s('leaf', 'M40 240Q40 196 72 186L128 186Q160 196 160 240z'), ...s('ink', 'M40 232L160 232L160 240L40 240z'),
    ...s('cream', 'M60 132Q60 108 100 108Q140 108 140 132L134 176L66 176z'),
    ...s('ink', 'M56 142Q62 158 82 150Q100 144 118 150Q138 158 144 142Q150 206 100 230Q50 206 56 142z'),
    ...ks('cream', ['M66 160Q66 182 78 200', 'M78 160Q78 186 88 210', 'M90 162Q90 190 97 218', 'M110 162Q110 190 103 218', 'M122 160Q122 186 112 210', 'M134 160Q134 182 122 200'], THIN),
    ...s('terra', 'M50 128Q62 56 112 4Q116 60 150 128Q100 104 50 128z'), ...ks('ink', ['M74 110Q82 76 102 42', 'M98 106Q104 80 108 50', 'M124 110Q120 88 114 66'], THIN),
    ...eyes(100, 134, 15, 'calm', { brow: 8, up: 10 }), ...o('cream', 100, 149, 9, 8, 9),
  ];
}
export const PEOPLE = { Renate: renate, 'Herr Pütz': puetz, Kemal: kemal, Mila: mila, Derya: derya, 'Frau Nowak': nowak, Paul: paul, 'The gnome': gnome };
