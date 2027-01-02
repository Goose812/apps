// Two other ways to print the same people, to choose between in step 2.3
import { k, ks, cutOut } from './wood.mjs';
import { renate, mila } from './people.mjs';
const area = (q) => Math.abs(q.reduce((n, [x, y], i) => { const [a, b] = q.at(i - 1); return n + a * y - x * b; }, 0)) / 2;
/** Lines instead of black: what was solid becomes paper with a line round it */
export const lined = (list) => cutOut(list.map(([f, q, how]) => (how === 'done' ? [f, q, how] : how ? [f === 'cream' ? 'ink' : f, q, { ...how, w: how.solid ? how.w / 2.5 : how.w }] : [f === 'ink' && area(q) > 420 ? 'cream' : f, q])));
/** Light from one side: the other half of the face is full of cuts that follow its form */
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const shade = {
  renate: [...ks('ink', row(8, (i) => `M${74 + i * .8} ${127 + i * 6}Q${90 + i} ${128 + i * 6.3} ${102 + (i % 2) * 7 + i} ${134 + i * 5.2}`), 4.4, { lean: .15 }), ...ks('ink', row(6, (i) => `M71 ${172 + i * 6}Q82 ${176 + i * 6} ${92 + (i % 2) * 7} ${174 + i * 6}`), 4.4, { lean: .15 }), ...ks('ink', ['M112 68L106 74', 'M116 88Q126 98 138 106', 'M113 110Q122 116 132 117'], 3, { lean: .3 })],
  mila: [...ks('ink', row(13, (i) => `M${145 - Math.max(0, i - 7) ** 1.7 * 1.4} ${116 + i * 6}Q${136 - Math.max(0, i - 7) ** 1.6} ${119 + i * 6} ${125 - (i % 2) * 5 - Math.max(0, i - 7) * 3 + (i > 2 && i < 6 ? 9 : 0)} ${117 + i * 6}`), 4.2, { lean: .15 }), ...ks('ink', ['M114 194Q106 199 94 197', 'M113 201Q106 205 97 204'], 3.4, { lean: .2 })],
};
export function hard(who, mood) {
  const list = { renate, mila }[who](mood), face = list.findLastIndex(([f, q]) => f === 'cream' && area(q) > 3000);
  return [...list.slice(0, face + 1), ...shade[who], ...list.slice(face + 1)];
}
