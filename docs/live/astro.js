// The night sky, worked out on the phone: the moon, the meteor showers and when the space station can be seen.
// The station's orbit comes from CelesTrak. Everything else needs no source at all. Checked by tests/live.test.js.
const RAD = Math.PI / 180, HOUR = 3600e3, DAY = 24 * HOUR;
const turn = (deg) => ((deg % 360) + 360) % 360;
const days = (t) => t / DAY - 10957.5;                     // since noon on 1 January 2000
const sidereal = (t) => turn(280.46061837 + 360.98564736629 * days(t)); // how far the earth has turned, in degrees

/* ── Sun and moon, good to a few tenths of a degree ─────────── */

/** Direction to the sun: { lon } along the ecliptic, { ra, dec } on the sky. */
export function sun(t) {
  const d = days(t), g = (357.529 + 0.98560028 * d) * RAD;
  return onSky(turn(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)), 0);
}
export function moon(t) {
  const c = days(t) / 36525, s = (a, b) => Math.sin((a + b * c) * RAD), co = (a, b) => Math.cos((a + b * c) * RAD);
  const lon = 218.32 + 481267.881 * c + 6.29 * s(135, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03);
  const lat = 5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21);
  const parallax = 0.9508 + 0.0518 * co(135, 477198.87) + 0.0095 * co(259.3, -413335.36) + 0.0078 * co(235.7, 890534.22) + 0.0028 * co(269.9, 954397.74);
  return { ...onSky(turn(lon), lat), parallax };
}
function onSky(lon, lat) {
  const e = 23.439 * RAD, l = lon * RAD, b = lat * RAD;
  return { lon, ra: turn(Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / RAD), dec: Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / RAD };
}
/** Where a star or planet stands: { up } above the horizon, { dir } from north. */
export function seen(t, { ra, dec, parallax = 0 }, { lat, lon }) {
  const h = (sidereal(t) + lon - ra) * RAD, f = lat * RAD, d = dec * RAD;
  const up = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h));
  return { up: up / RAD - parallax * Math.cos(up), dir: turn(Math.atan2(-Math.sin(h) * Math.cos(d), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(h)) / RAD) };
}

/** `lit`: 0 to 1. `phase`: 0 new, 0.25 first quarter, 0.5 full, 0.75 last. `name`: 0 to 7, new to waning crescent. */
export function moonPhase(t) {
  const phase = turn(moon(t).lon - sun(t).lon) / 360;
  return { phase, lit: (1 - Math.cos(phase * 2 * Math.PI)) / 2, name: Math.round(phase * 8) % 8 };
}
/** The next time something passes a height, from `from` on: { rise, set, up } within `span`. */
function crossings(height, from, span, limit) {
  let was = height(from) > limit, rise = null, set = null; const up = was;
  for (let t = from + 5 * 60e3; t <= from + span && !(rise && set); t += 5 * 60e3) { const is = height(t) > limit; if (is && !was) rise ??= t; if (!is && was) set ??= t; was = is; }
  return { up, rise, set };
}
export const moonTimes = (from, place) => crossings((t) => seen(t, moon(t), place).up, from, DAY, -0.8);
/** The coming (or this) night: from sunset to sunrise, and from when it is dark enough for stars (12 degrees under) until it isn't.
    `start` and `end` are null when the sun doesn't come up at all. Null when it doesn't go down. */
export function night(from, place) {
  const height = (t) => seen(t, sun(t), place).up;
  const stretch = (limit) => { // the coming one, or the one we are in
    const start = height(from) < limit ? back(height, from, limit) : crossings(height, from, DAY, limit).set;
    return start === null && !(height(from) < limit) ? null : { start, end: crossings(height, Math.max(from, start ?? from) + 6 * 60e3, DAY, limit).rise };
  };
  const down = stretch(-0.8), stars = stretch(-12);
  return down && { start: down.start, end: down.end, dark: stars && (stars.start ?? from), light: stars?.end ?? null };
}
function back(height, t, limit) { for (let i = 0; i < 288; i++, t -= 5 * 60e3) if (height(t) > limit) return t; return null; }

/* ── Meteor showers ─────────────────────────────────────────── */

// The large yearly ones: the sun's place at the peak, how many an hour at best under a perfect sky, and where they seem to come from.
// Rounded from the International Meteor Organization's calendar.
export const SHOWERS = [
  { id: 'quadrantids', at: 283.15, most: 80, ra: 230, dec: 49 }, { id: 'lyrids', at: 32.32, most: 18, ra: 271, dec: 34 }, { id: 'etaAquariids', at: 45.5, most: 50, ra: 338, dec: -1 },
  { id: 'perseids', at: 140, most: 100, ra: 48, dec: 58 }, { id: 'orionids', at: 208, most: 20, ra: 95, dec: 16 }, { id: 'leonids', at: 235.27, most: 15, ra: 152, dec: 22 },
  { id: 'geminids', at: 262.2, most: 150, ra: 112, dec: 33 }, { id: 'ursids', at: 270.7, most: 10, ra: 217, dec: 76 },
];
/** The coming ones, soonest first. `night` is the evening before the best morning. Ones that hardly rise here are left out. */
export function showers(now, place) {
  return SHOWERS.map((s) => {
    const goal = turn(s.at + 0.013972 * (days(now) / 365.25)); // the calendar uses the sky of the year 2000
    let t = now - 1.5 * DAY; t += turn(goal - sun(t).lon) / 360 * 365.2422 * DAY;
    for (let i = 0; i < 4; i++) { const off = ((goal - sun(t).lon + 540) % 360) - 180; t += off / 360 * 365.2422 * DAY; }
    let best = null; // the darkest hour with the point they come from highest, in the night around the peak
    for (let x = t - 14 * HOUR; x <= t + 14 * HOUR; x += HOUR / 2) { if (seen(x, sun(x), place).up > -9) continue; const up = seen(x, s, place).up, score = up - Math.abs(x - t) / HOUR; if (up > 15 && (!best || score > best.score)) best = { t: x, up, score }; }
    return best && { ...s, peak: t, best: best.t, up: best.up, rate: Math.round(s.most * Math.sin(best.up * RAD)), moon: seen(best.t, moon(best.t), place).up > 0 ? moonPhase(best.t).lit : 0 };
  }).filter(Boolean).sort((a, b) => a.best - b.best);
}

/* ── The space station ──────────────────────────────────────── */

/** CelesTrak's line for one satellite, as CSV. */
export function readOrbit(text) {
  const [head, line] = String(text).trim().split(/\r?\n/).map((l) => l.split(','));
  const o = Object.fromEntries((line ? head : []).map((k, i) => [k, line[i]])), v = (k) => { const n = Number(o[k]); if (!o[k] || !Number.isFinite(n)) throw new Error(`unexpected answer: orbit ${k}`); return n; };
  const epoch = Date.parse(`${o.EPOCH}Z`); if (!Number.isFinite(epoch)) throw new Error('unexpected answer: orbit time');
  return { epoch, n: v('MEAN_MOTION'), e: v('ECCENTRICITY'), i: v('INCLINATION'), node: v('RA_OF_ASC_NODE'), peri: v('ARG_OF_PERICENTER'), m: v('MEAN_ANOMALY'), drag: v('BSTAR') };
}

/** SGP4, the standard way to follow such an orbit, for satellites that go round in under 225 minutes. Gives a function: time to [x, y, z] in km. */
export function follow(o) {
  const J2 = 1.082616e-3, J3 = -2.53881e-6, J4 = -1.65597e-6, KE = 0.0743669161331734, ER = 6378.135, k2 = J2 / 2, k4 = -3 / 8 * J4, a30 = -J3;
  const n0 = o.n * 2 * Math.PI / 1440, e0 = o.e, i0 = o.i * RAD, w0 = o.peri * RAD, M0 = o.m * RAD, O0 = o.node * RAD, co = Math.cos(i0), si = Math.sin(i0), t2 = co * co, x3 = 3 * t2 - 1, b2 = 1 - e0 * e0, b = Math.sqrt(b2);
  const a1 = (KE / n0) ** (2 / 3), d1 = 1.5 * k2 * x3 / (a1 * a1 * b * b2), a00 = a1 * (1 - d1 / 3 - d1 * d1 - 134 / 81 * d1 ** 3), d0 = 1.5 * k2 * x3 / (a00 * a00 * b * b2), n = n0 / (1 + d0), a = a00 / (1 - d0);
  const low = (a * (1 - e0) - 1) * ER, s4 = low < 156 ? (low < 98 ? 20 : low - 78) : 78, s = 1 + s4 / ER, q = ((120 - s4) / ER) ** 4;
  const xi = 1 / (a - s), eta = a * e0 * xi, eta2 = eta * eta, ee = e0 * eta, psi = Math.abs(1 - eta2), cf = q * xi ** 4, cf1 = cf / psi ** 3.5;
  const C2 = cf1 * n * (a * (1 + 1.5 * eta2 + ee * (4 + eta2)) + 0.75 * k2 * xi / psi * x3 * (8 + 3 * eta2 * (8 + eta2))), C1 = o.drag * C2, C3 = e0 > 1e-4 ? cf * xi * a30 / k2 * n * si / e0 : 0;
  const C4 = 2 * n * cf1 * a * b2 * (eta * (2 + 0.5 * eta2) + e0 * (0.5 + 2 * eta2) - 2 * k2 * xi / (a * psi) * (-3 * x3 * (1 - 2 * ee + eta2 * (1.5 - 0.5 * ee)) + 0.75 * (1 - t2) * (2 * eta2 - ee * (1 + eta2)) * Math.cos(2 * w0)));
  const C5 = 2 * cf1 * a * b2 * (1 + 2.75 * (eta2 + ee) + ee * eta2), p2 = 1 / (a * a * b2 * b2), r1 = 3 * k2 * p2 * n, r2 = r1 * k2 * p2, r3 = 1.25 * k4 * p2 * p2 * n, t4 = t2 * t2;
  const Md = n + 0.5 * r1 * b * x3 + 0.0625 * r2 * b * (13 - 78 * t2 + 137 * t4), wd = -0.5 * r1 * (1 - 5 * t2) + 0.0625 * r2 * (7 - 114 * t2 + 395 * t4) + r3 * (3 - 36 * t2 + 49 * t4), h1 = -r1 * co, Od = h1 + (0.5 * r2 * (4 - 19 * t2) + 2 * r3 * (3 - 7 * t2)) * co;
  const wC = o.drag * C3 * Math.cos(w0), MC = e0 > 1e-4 ? -2 / 3 * cf * o.drag / ee : 0, OC = 3.5 * b2 * h1 * C1, T2 = 1.5 * C1, lc = 0.125 * a30 / k2 * si * (3 + 5 * co) / (1 + co), ay = 0.25 * a30 / k2 * si, dM0 = (1 + eta * Math.cos(M0)) ** 3, sM = Math.sin(M0), x7 = 7 * t2 - 1;
  const simple = low < 220, c2 = C1 * C1, D2 = 4 * a * xi * c2, q4 = D2 * xi * C1 / 3, D3 = (17 * a + s) * q4, D4 = 0.5 * q4 * a * xi * (221 * a + 31 * s) * C1, T3 = D2 + 2 * c2, T4 = 0.25 * (3 * D3 + C1 * (12 * D2 + 10 * c2)), T5 = 0.2 * (3 * D4 + 12 * C1 * D3 + 6 * D2 * D2 + 15 * c2 * (2 * D2 + c2));
  return (time) => {
    const t = (time - o.epoch) / 60e3, tt = t * t, Md0 = M0 + Md * t, wd0 = w0 + wd * t, node = O0 + Od * t + OC * tt; let w = wd0, M = Md0, A = 1 - C1 * t, E = o.drag * C4 * t, L = T2 * tt;
    if (!simple) { const x = wC * t + MC * ((1 + eta * Math.cos(Md0)) ** 3 - dM0); M += x; w -= x; A -= D2 * tt + D3 * tt * t + D4 * tt * tt; E += o.drag * C5 * (Math.sin(M) - sM); L += T3 * tt * t + tt * tt * (T4 + t * T5); }
    const am = a * A * A, e = Math.max(1e-6, e0 - E), l = M + w + node + n * L, axn = e * Math.cos(w), tmp = 1 / (am * (1 - e * e)), ayn = e * Math.sin(w) + tmp * ay, U = (l + tmp * lc * axn - node) % (2 * Math.PI);
    let ep = U; for (let i = 0; i < 10; i++) { const se = Math.sin(ep), ce = Math.cos(ep), step = (U - ayn * ce + axn * se - ep) / (1 - ce * axn - se * ayn); ep += Math.max(-0.95, Math.min(0.95, step)); if (Math.abs(step) < 1e-12) break; }
    const se = Math.sin(ep), ce = Math.cos(ep), ec = axn * ce + ayn * se, es = axn * se - ayn * ce, el2 = axn * axn + ayn * ayn, pl = am * (1 - el2), r = am * (1 - ec), bl = Math.sqrt(1 - el2), x = es / (1 + bl), su = am / r * (se - ayn - axn * x), cu = am / r * (ce - axn + ayn * x);
    const u = Math.atan2(su, cu), s2 = 2 * su * cu, cc = 1 - 2 * su * su, p1 = k2 / pl, pp = p1 / pl, rk = r * (1 - 1.5 * pp * bl * x3) + 0.5 * p1 * (1 - t2) * cc, uk = u - 0.25 * pp * x7 * s2, nk = node + 1.5 * pp * co * s2, ik = i0 + 1.5 * pp * co * si * cc;
    const sk = Math.sin(uk), ck = Math.cos(uk), mx = -Math.sin(nk) * Math.cos(ik), my = Math.cos(nk) * Math.cos(ik), R = rk * ER;
    return [R * (mx * sk + Math.cos(nk) * ck), R * (my * sk + Math.sin(nk) * ck), R * Math.sin(ik) * sk];
  };
}

/** From a place on the ground to a point in space: { up, dir, km }. */
export function toSatellite(t, [x, y, z], { lat, lon }) {
  const f = lat * RAD, l = (sidereal(t) + lon) * RAD, C = 1 / Math.sqrt(1 - 0.00669437999 * Math.sin(f) ** 2), R = 6378.137 * C;
  const dx = x - R * Math.cos(f) * Math.cos(l), dy = y - R * Math.cos(f) * Math.sin(l), dz = z - R * 0.99330562 * Math.sin(f), km = Math.hypot(dx, dy, dz);
  const south = Math.sin(f) * Math.cos(l) * dx + Math.sin(f) * Math.sin(l) * dy - Math.cos(f) * dz, east = -Math.sin(l) * dx + Math.cos(l) * dy, high = Math.cos(f) * Math.cos(l) * dx + Math.cos(f) * Math.sin(l) * dy + Math.sin(f) * dz;
  return { up: Math.asin(Math.min(1, Math.max(-1, high / km))) / RAD, dir: turn(Math.atan2(east, -south) / RAD), km };
}
/** The spot on the ground right under a point in space: { lat, lon, high } with the height in km. */
export function below(t, [x, y, z]) {
  const r = Math.hypot(x, y), e2 = 0.00669437999; let f = Math.atan2(z, r), C = 1;
  for (let i = 0; i < 6; i++) { C = 1 / Math.sqrt(1 - e2 * Math.sin(f) ** 2); f = Math.atan2(z + 6378.137 * C * e2 * Math.sin(f), r); }
  return { lat: f / RAD, lon: turn(Math.atan2(y, x) / RAD - sidereal(t) + 180) - 180, high: r / Math.cos(f) - 6378.137 * C };
}
/** Everywhere it is just at the horizon, as a ring of [lon, lat]. The longitudes go on past 180, so the ring stays whole. */
export function sightRing({ lat, lon, high }) {
  const d = Math.acos(6371 / (6371 + high)), f = lat * RAD;
  return Array.from({ length: 73 }, (_, i) => { const b = i * 5 * RAD, g = Math.asin(Math.sin(f) * Math.cos(d) + Math.cos(f) * Math.sin(d) * Math.cos(b)); return [lon + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(f), Math.cos(d) - Math.sin(f) * Math.sin(g)) / RAD, g / RAD]; });
}
/** The line between day and night, as [lon, lat] from west to east and a bit past the edges of the map, and at which pole it is night. */
export function dayLine(t) {
  const s = sun(t), dec = Math.abs(s.dec) < 0.1 ? 0.1 : s.dec, noon = s.ra - sidereal(t);
  return { darkPole: dec > 0 ? -90 : 90, line: Array.from({ length: 211 }, (_, i) => { const lon = -210 + i * 2; return [lon, Math.atan(-Math.cos((lon - noon) * RAD) / Math.tan(dec * RAD)) / RAD]; }) };
}
/** What part of the world a spot is in, for as far north and south as the station goes. Only where it is plain to see from the numbers: near the edges it just says land or sea. */
export function region({ lat, lon }, land) {
  const is = (a, b, c, d) => lat >= a && lat <= b && lon >= c && lon <= d;
  if (land) {
    if (is(-45, -10.9, 112, 155)) return 'australia';
    if (is(-36, 34.9, -18, 32) || is(-36, 11.5, 32, 51.5)) return 'africa';
    if (is(-56, 7, -82, -34)) return 'southAmerica';
    if (is(12.6, 53, -118, -52) || is(25, 53, -130, -118)) return 'northAmerica';
    if (is(37.4, 53, -11, 26) || is(46, 53, 26, 38)) return 'europe';
    if (is(-8, 53, 60, 130) || is(30, 53, 130, 146)) return 'asia';
    return 'land';
  }
  if (is(-53, 40, 155, 180) || is(-53, 50, -180, -125) || is(-53, 5, -125, -82) || is(5, 20, -125, -106) || is(5, 30, 130, 180) || is(30, 43, 146, 180)) return 'pacific';
  if (is(8, 50, -58, -11) || is(22, 38, -74, -58) || is(-35, 8, -33, 8) || is(-53, -35, -50, 18)) return 'atlantic';
  if (is(-53, -12, 52, 112) || is(-53, -36, 22, 128) || is(-12, 5, 52, 92) || is(5, 18, 60, 72)) return 'indian';
  return 'sea';
}
/** Does the sun shine on it, or is it in the earth's shadow? */
export function lit(t, p) {
  const s = sun(t), v = [Math.cos(s.dec * RAD) * Math.cos(s.ra * RAD), Math.cos(s.dec * RAD) * Math.sin(s.ra * RAD), Math.sin(s.dec * RAD)], along = p[0] * v[0] + p[1] * v[1] + p[2] * v[2];
  return along > 0 || Math.hypot(p[0] - along * v[0], p[1] - along * v[1], p[2] - along * v[2]) > 6378;
}
/** When it can be seen: over 10 degrees up, in sunlight, while it is dusk or night here. `from` and `to` are when it comes into view and goes. */
export function passes(orbit, place, now, span = 3 * DAY) {
  const at = follow(orbit), out = []; let run = null;
  for (let t = Math.floor(now / 10e3) * 10e3 - 10 * 60e3; t < now + span; t += 10e3) {
    const p = at(t), s = toSatellite(t, p, place), ok = s.up >= 10 && seen(t, sun(t), place).up < -5 && lit(t, p);
    if (ok) { run ??= { from: t, fromDir: s.dir, up: 0 }; run.to = t; run.toDir = s.dir; if (s.up > run.up) { run.up = s.up; run.top = t; run.dir = s.dir; } } else { if (run && run.to > now && run.to - run.from >= 60e3) out.push(run); run = null; if (s.up < -25) t += 5 * 60e3; }
  }
  return out;
}
