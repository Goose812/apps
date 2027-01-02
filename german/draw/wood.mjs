// Draws the people and places as if cut with a knife: every curve becomes short straight cuts, every line is thin at both ends.
// A drawing is a list of [colour, points]. The colours are names; the page decides what they look like in light and dark.

const mix = (a, b, t) => a + (b - a) * t, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const one = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** A path (M L H V Q C Z, big or small letters) as points. `step` is how long a cut is */
export function flat(d, step = 9) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+/g); let i = 0, c = '', p = [0, 0], start = [0, 0]; const out = [];
  const n = () => +t[i++], put = (q) => { if (!out.length || far(out.at(-1), q) > .4) out.push(q); p = q; };
  const curve = (f, len) => { const k = Math.max(2, Math.round(len / step)); for (let s = 1; s <= k; s++) { const u = s === k ? 1 : (s + (one(len + s * 7.3) - .5) * .5) / k; out.push(f(u)); } };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) c = t[i++];
    const C = c.toUpperCase(), r = c !== C, at = () => { const x = n(), y = n(); return r ? [p[0] + x, p[1] + y] : [x, y]; };
    if (C === 'Z') { p = start; continue; }
    if (C === 'M') { put(at()); start = p; c = r ? 'l' : 'L'; }
    else if (C === 'L') put(at());
    else if (C === 'H') { const x = n(); put([r ? p[0] + x : x, p[1]]); }
    else if (C === 'V') { const y = n(); put([p[0], r ? p[1] + y : y]); }
    else if (C === 'Q') { const a = p, b = at(), e = at(); curve((u) => [0, 1].map((k) => mix(mix(a[k], b[k], u), mix(b[k], e[k], u), u)), far(a, b) + far(b, e)); p = e; }
    else if (C === 'C') { const a = p, b = at(), g = at(), e = at(); curve((u) => [0, 1].map((k) => { const x = mix(a[k], b[k], u), y = mix(b[k], g[k], u), z = mix(g[k], e[k], u); return mix(mix(x, y, u), mix(y, z, u), u); }), far(a, b) + far(b, g) + far(g, e)); p = e; }
    else throw new Error(`what is ${c} in ${d}`);
  }
  return out;
}
/** A filled shape */
export const s = (colour, d, step) => [[colour, flat(d, step)]];
/** A circle or an egg, cut in `n` */
export const o = (colour, x, y, rx, ry = rx, n = Math.max(7, Math.round((rx + ry) * .9 ** 2 / 2) + 5)) => [[colour, Array.from({ length: Math.min(n, 26) }, (_, i, k = Math.min(n, 26)) => { const a = (i + .3 + (one(i * 3.1 + rx) - .5) * .25) / k * Math.PI * 2; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; })]];
/** A cut: a line thin at its ends and `w` wide at `lean`. `blunt` leaves it wider at the ends. It keeps its width however small the drawing
 *  gets, unless it is `solid` (a lock of hair, a stripe). `fine` ones are left out when the drawing is small */
export const k = (colour, d, w = 2.2, { lean = .5, blunt = 0, solid = false, fine = false } = {}) => [[colour, flat(d, 7), { w, lean, blunt, solid, fine, z: 1 }]];
function ribbon(q, { w, lean, blunt, solid, z }) {
  if (solid) w *= z;
  if (q.length === 2) q = [q[0], [mix(q[0][0], q[1][0], lean), mix(q[0][1], q[1][1], lean)], q[1]];
  const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + far(q[i], q[i - 1]));
  const a = [], b = [], all = L.at(-1) || 1;
  q.forEach((p, i) => {
    const u = L[i] / all, t = u < lean ? u / lean : (1 - u) / (1 - lean || 1), h = w / 2 * (blunt + (1 - blunt) * Math.sqrt(Math.max(0, t)));
    const m = q[Math.max(0, i - 1)], y = q[Math.min(q.length - 1, i + 1)], l = far(m, y) || 1, nx = -(y[1] - m[1]) / l * h, ny = (y[0] - m[0]) / l * h;
    a.push([p[0] + nx, p[1] + ny]); b.unshift([p[0] - nx, p[1] - ny]);
  });
  return [...a, ...b];
}
/** The same shape, `w` larger on all sides, with its points cut off */
function wider(q, w) {
  const turn = q.reduce((n, [x, y], i) => { const [a, b] = q.at(i - 1); return n + a * y - x * b; }, 0) > 0 ? 1 : -1, off = (a, b) => { const l = far(a, b) || 1; return [(b[1] - a[1]) / l * w * turn, -(b[0] - a[0]) / l * w * turn]; };
  return q.flatMap((p, i) => { const [ax, ay] = off(q.at(i - 1), p), [bx, by] = off(p, q[(i + 1) % q.length]), c = 1 + (ax * bx + ay * by) / w / w; return c > .7 ? [[p[0] + (ax + bx) / c, p[1] + (ay + by) / c]] : [[p[0] + ax, p[1] + ay], [p[0] + bx, p[1] + by]]; });
}
const size = (q, turn) => { const n = q.reduce((n, [x, y], i) => { const [a, b] = q.at(i - 1); return n + a * y - x * b; }, 0) / 2; return turn ? n : Math.abs(n); };
/** The last step: lines get their width, and everything light gets a dark edge, so that it stands out from the wall. Ground and wall have none */
export function cutOut(list, line = 2.2) {
  return list.flatMap(([f, q, how]) => {
    if (how === 'done') return [[f, q, how]];
    if (how) return how.fine && how.z < .7 ? [] : [[f, ribbon(q, how), 'done']];
    const edge = !['ink', 'wall', 'wall2', 'wood', 'floor'].includes(f) && size(q) > 24 ? [['ink', wider(q, line), 'done']] : [];
    return [...edge, [f, q, 'done']];
  });
}
/** Many cuts at once: one path each */
export const ks = (colour, list, w, how) => list.flatMap((d, i) => k(colour, d, w * (.8 + .4 * one(i * 5.7 + w)), how));
/** Moved, turned and made larger. A minus in `sx` turns it the other way round */
export const at = (x, y, sx, list, r = 0, sy = Math.abs(sx)) => { const a = r * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); return list.map(([f, q, how]) => [f, q.map(([u, v]) => { u *= sx; v *= sy; return [x + u * c - v * n, y + u * n + v * c]; }), how?.w ? { ...how, z: how.z * Math.abs(sx) } : how].slice(0, how ? 3 : 2)); };
/** Only what is inside a box: what sticks out is cut along its edge */
export function crop(list, x0, y0, x1, y1) {
  const side = (q, inside, cross) => { const r = []; q.forEach((b, i) => { const a = q.at(i - 1), ia = inside(a), ib = inside(b); if (ia !== ib) r.push(cross(a, b)); if (ib) r.push(b); }); return r; };
  const X = (v) => (a, b) => [v, mix(a[1], b[1], (v - a[0]) / (b[0] - a[0]))], Y = (v) => (a, b) => [mix(a[0], b[0], (v - a[1]) / (b[1] - a[1])), v];
  return cutOut(list).map(([f, q, how]) => [f, [[(p) => p[0] >= x0, X(x0)], [(p) => p[0] <= x1, X(x1)], [(p) => p[1] >= y0, Y(y0)], [(p) => p[1] <= y1, Y(y1)]].reduce((r, [i, c]) => (r.length ? side(r, i, c) : r), q), how]).filter(([, q]) => q.length > 2);
}
/** A white line round something dark that lies on something dark, as a cutter leaves it */
export const rim = (list, w = 2.2) => list.filter(([, , how]) => !how).map(([, q]) => ['cream', wider(q, w), 'done']);
/** As one black shape */
export const black = (list, colour = 'ink') => cutOut(list, .01).map(([, q]) => [colour, q, 'done']);

/** As an svg. Neighbours with the same colour share a path */
export function svg(list, w, h, extra = '') {
  const num = (v) => String(Math.round(v * 10) / 10); let out = '', last = null, d = '';
  const end = () => { if (last) out += `<path class="f-${last}" d="${d}"/>`; };
  for (const [f, p0] of cutOut(list)) { const q = size(p0, true) < 0 ? p0.toReversed() : p0; /* all the same way round, or two shapes that overlap make a hole */ const one = `M${q.map((p) => `${num(p[0])} ${num(p[1])}`).join('L')}z`; if (f !== last) { end(); last = f; d = ''; } d += one; }
  end(); return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"${extra}>${out}</svg>`;
}
