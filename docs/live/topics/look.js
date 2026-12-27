// Look up: point the phone at the sky and see which plane it is. Only in the Android app. No camera: a map of the sky that follows the phone.
import * as astro from '../astro.js';
import * as core from '../core.js';
import * as maps from '../map.js';
import * as phone from '../phone.js';
import * as planes from '../layers/planes.js';
import { h } from '../ui.js';

const RAD = Math.PI / 180, FAR = 120, VIEW = 58; // km, and degrees across the screen
let frame = 0, last = 0, chosen = null, looking = false;

/** A direction in the sky as east, north and up. */
const point = (dir, up) => [Math.sin(dir * RAD) * Math.cos(up * RAD), Math.cos(dir * RAD) * Math.cos(up * RAD), Math.sin(up * RAD)];
/** How high a plane stands, with the earth's curve and the air's bending. */
export const height = (km, metres) => Math.atan2(metres / 1000 - km * km / 14600, Math.max(0.1, km)) / RAD;

function inSky(c) {
  const out = [];
  for (const p of planes.list(c)) {
    if (p.ground || p.height === null) continue;
    const q = planes.nowAt(c, p), km = core.distance(c.place, q), up = height(km, p.height); if (km > FAR || up < 3) continue;
    out.push({ p, q, km, up, dir: core.bearing(c.place, q) });
  }
  return out;
}

function paint(c, canvas) {
  const s = maps.prepare(canvas); if (!s) return;
  const { ctx, w, h: tall } = s, col = maps.colors(), m = phone.aim.m, f = w / 2 / Math.tan(VIEW / 2 * RAD), cx = w / 2, cy = tall / 2;
  if (!m) return;
  // From the sky to the phone: across, along, and towards the eye. The compass counts from its own north.
  const see = (dir, up) => { const v = point(dir - phone.aim.turn, up), d = [0, 1, 2].map((i) => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]), front = -d[2]; return { front, x: cx + f * d[0] / front, y: cy - f * d[1] / front, off: Math.acos(Math.max(-1, Math.min(1, front))) / RAD, side: [d[0], -d[1]] }; };
  const inside = (o, by = 0) => o.front > 0.05 && o.x > -by && o.x < w + by && o.y > -by && o.y < tall + by;
  const line = (points, color, width) => { ctx.beginPath(); let on = false; for (const [a, b] of points) { const o = see(a, b); if (o.front < 0.15) { on = false; continue; } if (on) ctx.lineTo(o.x, o.y); else ctx.moveTo(o.x, o.y); on = true; } ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
  const text = (words, x, y, color, font) => { ctx.font = font; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = col.bg; ctx.strokeText(words, x, y); ctx.fillStyle = color; ctx.fillText(words, x, y); };
  const round = Array.from({ length: 73 }, (_, i) => i * 5);
  for (const up of [30, 60]) line(round.map((a) => [a, up]), col.line, 1);
  for (let a = 0; a < 360; a += 45) line(Array.from({ length: 17 }, (_, i) => [a, i * 5]), col.line, 1);
  line(round.map((a) => [a, 0]), col.strong, 1.5);
  c.t('compass').split(',').forEach((name, i) => { const o = see(i * 45, 0); if (inside(o, 40)) text(name, o.x, o.y + 20, col.muted, `500 14px ${getComputedStyle(document.body).fontFamily}`); });
  const small = `13px ${getComputedStyle(document.body).fontFamily}`, now = Date.now();
  for (const [what, name] of [[astro.sun(now), 'sun'], [astro.moon(now), 'moon']]) {
    const at = astro.seen(now, what, c.place), o = at.up > 0 && see(at.dir, at.up); if (!o || !inside(o, 30)) continue;
    ctx.beginPath(); ctx.arc(o.x, o.y, 11, 0, 7); ctx.fillStyle = name === 'sun' ? col.strong : col.surface2; ctx.fill(); ctx.strokeStyle = col.strong; ctx.lineWidth = 1.5; ctx.stroke(); text(c.t(name), o.x, o.y + 28, col.muted, small);
  }
  const all = inSky(c).map((x) => ({ ...x, o: see(x.dir, x.up) })).sort((a, b) => a.o.off - b.o.off), old = all.find((x) => x.p.id === chosen), best = all[0];
  // The one in the middle, and it stays until another is clearly nearer.
  const pick = best && best.o.off < 14 ? (old && old.o.off < 18 && best.o.off > old.o.off * 0.6 ? old : best) : null;
  if (pick?.p.id !== chosen) { chosen = pick?.p.id ?? null; if (pick) planes.findRoute(c, pick.p); sheet(c); }
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.strokeStyle = col.strong; ctx.lineWidth = 1; ctx.stroke();
  for (const x of [...all].reverse()) {
    if (!inside(x.o, 20)) continue; const on = x === pick, color = on ? col.accent : col.text;
    // Which way it flies, as it looks from here: a point a little ahead of it.
    const next = core.ahead({ ...x.q, age: 0 }, 9000), to = see(core.bearing(c.place, next), height(core.distance(c.place, next), x.p.height));
    maps.drawPlane(ctx, x.o.x, x.o.y, { ...x.p, track: Math.atan2(to.x - x.o.x, x.o.y - to.y) / RAD }, color, x.km < 30 ? 1.5 : x.km < 70 ? 1.1 : 0.8);
    text(planes.name(x.p), x.o.x, x.o.y + 30, on ? col.text : col.muted, small);
  }
  if (!pick && best && !inside(best.o)) { // which way to turn for the nearest one
    const [a, b] = best.o.side, l = Math.hypot(a, b) || 1, r = Math.min(cx, cy) - 34, x = cx + a / l * r, y = cy + b / l * r;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(b, a)); ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(7, 0); ctx.lineTo(-8, 11); ctx.strokeStyle = col.accent; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  }
}

function sheet(c) {
  const el = document.querySelector('#sheet'); if (!el) return;
  const x = chosen && planes.default.info(c, chosen), title = (v) => (Array.isArray(v) ? v.join(' → ') : v), e = c.entry('planes'), count = inSky(c).length;
  const out = !phone.aim.works ? h`<p>${c.t('noCompass')}</p>` : x ? h`<div class="sheethead"><h2>${title(x.title)}</h2></div>${x.body}`
    : h`<h2>${e.data ? (count ? c.t(count === 1 ? 'inSky1' : 'inSky', { n: count }) : c.t('inSky0')) : c.t('lookUpTitle')}</h2>${count > 0 && h`<p class="muted">${c.t('pointAt')}</p>`}${c.stamp('planes')}<p class="note">${c.t('lookNote', { x: c.place.name })}</p>`;
  const all = h`${phone.aim.sure < 2 && phone.aim.works && h`<p class="note">${c.t('compassUnsure')}</p>`}${out}`; if (el.shown !== all.s) { el.innerHTML = all.s; el.shown = all.s; }
}

export default {
  id: 'look', title: 'lookUpTitle', place: true, full: true, back: '#/map', page: ['planes'],
  view(c) { return c.native ? h`<div class="flightmap"><canvas id="dome" role="img" aria-label="${c.t('lookUpTitle')}"></canvas></div><section id="sheet" aria-live="polite"></section>` : h`<p>${c.t('flightsAppText')}</p>`; },
  draw(c, root) {
    const canvas = root.querySelector('#dome'); if (!canvas) return;
    cancelAnimationFrame(frame); sheet(c);
    if (!looking) { looking = true; phone.look(true); }
    const go = (t) => {
      if (!canvas.isConnected) { if (!document.querySelector('#dome')) { looking = false; chosen = null; phone.look(false); } return; }
      if (!document.hidden && t - last > 30) { if (Math.floor(t / 1000) !== Math.floor(last / 1000)) sheet(c); last = t; paint(c, canvas); }
      frame = requestAnimationFrame(go);
    };
    frame = requestAnimationFrame(go);
  },
};
