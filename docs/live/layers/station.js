// The space station, worked out on the phone from its orbit (astro.js): where it is, where it goes next, from where it can be seen, and where it is night.
import * as core from '../core.js';
import * as astro from '../astro.js';
import { drawStation, onLand } from '../map.js';
import { nextPass } from '../topics/sky.js';
import { h } from '../ui.js';

const MIN = 60e3;
let orbit = null, at = null, way = null;
/** Where it is at a time, or null without an orbit. */
function where(c, t) { const o = c.entry('orbit').data; if (!o) return null; if (o !== orbit) { orbit = o; at = astro.follow(o); way = null; } return astro.below(t, at(t)); }
/** Its way over the ground, half a turn back and one turn ahead. */
function path(c, now) {
  const round = 1440 / orbit.n * MIN, key = Math.floor(now / 20e3);
  if (way?.key !== key) { const line = (a, b) => { const l = []; for (let t = a; t < b; t += MIN) l.push(where(c, t)); l.push(where(c, b)); return l; }; way = { key, was: line(now - round / 2, now), next: line(now, now + round) }; }
  return way;
}
const speed = (t) => { const a = at(t), b = at(t + 1000); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 3600; };
const dir = (c, d) => c.t('compass').split(',')[core.compass(d)];

function news(c, now) {
  const see = c.place && astro.toSatellite(now, at(now), c.place), dark = see && astro.seen(now, astro.sun(now), c.place).up < -5;
  if (see?.up >= 10 && dark && astro.lit(now, at(now))) return h`<p><strong>${c.t('stationSee', { x: dir(c, see.dir), n: Math.round(see.up) })}</strong></p>`;
  const { pass, zone } = nextPass(c);
  return h`${see?.up > 0 && h`<p>${c.t('stationUp')}</p>`}${pass ? pass.from > now && h`<p><a href="#/sky">${c.t('stationNext', { t: `${c.day(pass.from, zone)} ${c.clock(pass.from, zone)}` })}</a></p>` : c.place && h`<p>${c.t(Math.abs(c.place.lat) > 67 ? 'stationNever' : 'stationNone')}</p>`}`;
}

export default {
  id: 'station', source: ['orbit', 'weather'], live: true, icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6h4v12h-4zM17.5 6h4v12h-4zM6.5 12H9M15 12h2.5M9 8.5h6v7H9z"/></svg>`,
  view: { lat: 22, lon: 15, all: true },
  draw({ ctx, p, h: tall, col, c, view, spot, chosen }) {
    const now = Date.now(), { line, darkPole } = astro.dayLine(now), light = col.text < '#8'; // black text: shade the night. White text: brighten the day.
    if (view.z < 40) { // closer in it would only make everything grey
      ctx.beginPath(); for (const [lon, lat] of line) ctx.lineTo(...p.to(lon, Math.max(-89, Math.min(89, lat)))); const edge = (light ? darkPole : -darkPole) > 0 ? -10 : tall + 10; ctx.lineTo(p.to(210, 0)[0], edge); ctx.lineTo(p.to(-210, 0)[0], edge); ctx.closePath();
      ctx.fillStyle = col.text; ctx.globalAlpha = light ? 0.1 : 0.08; ctx.fill(); ctx.globalAlpha = 1;
    }
    const s = where(c, now); if (!s) return;
    const { was, next } = path(c, now), trail = (l) => { ctx.beginPath(); let old = null; for (const q of l) { const a = p.to(q.lon, q.lat); if (old === null || Math.abs(q.lon - old) > 180) ctx.moveTo(...a); else ctx.lineTo(...a); old = q.lon; } ctx.stroke(); };
    ctx.strokeStyle = col.accent; ctx.lineWidth = 1; trail(was); ctx.lineWidth = 2.5; trail(next);
    ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; for (const off of [-360, 0, 360]) { ctx.beginPath(); for (const [lon, lat] of astro.sightRing(s)) ctx.lineTo(...p.to(lon + off, lat)); ctx.strokeStyle = col.accent; ctx.stroke(); } ctx.setLineDash([]);
    const [x, y] = p.to(s.lon, s.lat); if (spot('iss', x, y, 28)) drawStation(ctx, x, y, col, chosen ? col.accent : col.text, 1);
  },
  row(c, view) {
    const now = Date.now(), s = where(c, now);
    return h`${s && h`<p>${c.t('stationNow', { x: c.t(`over_${astro.region(s, onLand(s))}`), n: c.n(Math.round(s.high)), v: c.n(Math.round(speed(now) / 100) * 100), m: Math.round(1440 / orbit.n) })}</p>${news(c, now)}${view.z > 3 ? h`<p><button class="link" data-a="find" data-v="station">${c.t('stationFind')}</button></p>` : h`<p class="note">${c.t('stationKey')}</p>`}`}${c.stamp('orbit')}`;
  },
  info(c) {
    const now = Date.now(), s = where(c, now); if (!s) return null;
    return { title: c.t('stationTitle'), body: h`<p class="muted">${c.t(`over_${astro.region(s, onLand(s))}`)}</p>
      <dl class="facts"><div><dt>${c.t('height')}</dt><dd>${c.n(Math.round(s.high))} km</dd></div><div><dt>${c.t('speed')}</dt><dd>${c.n(Math.round(speed(now) / 100) * 100)} km/h</dd></div>${c.place && h`<div><dt>${c.t('away')}</dt><dd>${c.n(Math.round(astro.toSatellite(now, at(now), c.place).km))} km</dd></div>`}</dl>${news(c, now)}<p class="note">${c.t('stationGuess')}</p>${c.stamp('orbit')}` };
  },
};
