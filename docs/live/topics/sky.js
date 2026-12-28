// Tonight's sky: the moon, when the space station passes, meteor showers, and how dark it gets. Worked out on the phone (astro.js).
import * as astro from '../astro.js';
import * as core from '../core.js';
import { h, moonPicture } from '../ui.js';

const HOUR = 3600e3; let memo = {};
function look(c) {
  const orbit = c.entry('orbit').data, w = c.entry('weather').data, key = [c.place.lat, c.place.lon, Math.floor(c.now / 6e5), orbit?.epoch].join();
  if (memo.key !== key) memo = { key, phase: astro.moonPhase(c.now), moon: astro.moonTimes(c.now, c.place), night: astro.night(c.now, c.place), showers: astro.showers(c.now, c.place), passes: orbit ? astro.passes(orbit, c.place, c.now) : null };
  const passes = memo.passes?.filter((p) => p.to > c.now) ?? null, dark = memo.night && w ? w.hours.filter((x) => x.t > c.now - HOUR && x.t >= (memo.night.start ?? c.now) - HOUR && x.t < (memo.night.end ?? c.now + 12 * HOUR) && x.cloud !== null) : [];
  return { ...memo, passes, zone: w?.zone, clouds: dark.length ? Math.round(dark.reduce((a, x) => a + x.cloud, 0) / dark.length) : null, cloudAt: (t) => w?.hours.find((x) => x.t <= t && x.t + HOUR > t)?.cloud ?? null };
}
const cloudWord = (c, v) => (v === null ? '' : c.t(v < 30 ? 'skyClear' : v < 60 ? 'skySome' : v < 90 ? 'skyMostly' : 'skyGrey'));
const tonightPass = (c, s) => s.passes?.find((p) => p.from < c.now + 14 * HOUR && (s.cloudAt(p.from) ?? 0) < 90);
const tonightShower = (c, s) => s.showers.find((x) => Math.abs(x.best - c.now) < 20 * HOUR && x.rate >= 10);
const head = (c, s) => { const p = tonightPass(c, s), m = tonightShower(c, s); return p ? c.t('stationAt', { t: c.clock(p.from, s.zone) }) : m ? c.t('showerTonight', { x: c.t(m.id) }) : c.t(`moon${s.phase.name}`); };
const dirs = (c, d) => c.t('compass').split(',')[core.compass(d)];
/** The next time the moon is full (0.5) or new (0). */
function nextMoon(now, goal) { let was = null; for (let t = now; t < now + 31 * 24 * HOUR; t += HOUR) { const d = ((astro.moonPhase(t).phase - goal + 1.5) % 1) - 0.5; if (was !== null && was < 0 && d >= 0 && d < 0.2) return t; was = d; } return null; }

/** The next time the station can be seen from here, or null, and the clock of the place. Also for the map. */
export const nextPass = (c) => { const s = look(c); return { pass: s.passes?.[0] ?? null, zone: s.zone }; };

export default {
  id: 'sky', title: 'sky', place: true, tile: ['orbit', 'weather'], page: ['orbit', 'weather'],
  card(c) { const s = look(c); return { head: head(c, s), line: !s.night ? c.t('noNight') : [cloudWord(c, s.clouds), tonightPass(c, s) || tonightShower(c, s) ? '' : c.t('lit', { n: Math.round(s.phase.lit * 100) })].filter(Boolean).join(' '), pic: moonPicture(s.phase.phase, c.place.lat < 0) }; },

  view(c) {
    const s = look(c), at = (t) => c.clock(t, s.zone), full = nextMoon(c.now, 0.5), fresh = nextMoon(c.now, 0), n = s.night;
    return h`<div class="hero"><p class="over">${c.t('tonight')}</p><h1>${head(c, s)}</h1><p>${cloudWord(c, s.clouds)} ${!n ? c.t('noNight') : n.dark === null ? c.t('neverDark') : n.light ? c.t('darkFrom', { a: at(n.dark), b: at(n.light) }) : ''}</p></div>
      <h2>${c.t('moon')}</h2><div class="moonrow">${moonPicture(s.phase.phase, c.place.lat < 0)}<div><strong>${c.t(`moon${s.phase.name}`)}</strong><p class="muted">${c.t('lit', { n: Math.round(s.phase.lit * 100) })}</p></div></div>
      <dl class="facts">${[['rises', s.moon.rise], ['sets', s.moon.set]].filter(([, t]) => t).sort((a, b) => a[1] - b[1]).map(([k, t]) => h`<div><dt>${c.t(k)}</dt><dd>${at(t)}</dd></div>`)}${!s.moon.rise && !s.moon.set && h`<div><dt>${c.t('today')}</dt><dd>${c.t(s.moon.up ? 'upAllDay' : 'downAllDay')}</dd></div>`}
        ${[['fullMoon', full], ['newMoon', fresh]].filter(([, t]) => t).sort((a, b) => a[1] - b[1]).map(([k, t]) => h`<div><dt>${c.t(k)}</dt><dd>${c.date(t)}</dd></div>`)}</dl>
      <h2>${c.t('station')}</h2>${s.passes && (s.passes.length ? h`<p class="muted">${c.t('stationText')}</p><ul class="list">${s.passes.slice(0, 6).map((p) => { const cloud = s.cloudAt(p.from); return h`<li><div class="item"><span><strong>${c.day(p.from, s.zone)} ${at(p.from)}</strong><small>${c.t('stationWay', { a: dirs(c, p.fromDir), b: dirs(c, p.toDir) })}${cloud !== null && `. ${cloudWord(c, cloud)}`}</small></span><span class="num"><strong>${Math.round(p.up)}°</strong><small>${c.t('minutes', { n: Math.max(1, Math.round((p.to - p.from) / 60e3)) })}</small></span></div></li>`; })}</ul><p class="note">${c.t('stationHigh')}</p>` : h`<p>${c.t(Math.abs(c.place.lat) > 67 ? 'stationNever' : 'stationNone')}</p>`)}<button class="link" data-a="where">${c.t('stationWhere')}</button>${c.stamp('orbit')}
      <h2>${c.t('meteors')}</h2><ul class="list">${s.showers.slice(0, 3).map((x) => h`<li><div class="item"><span><strong>${c.t(x.id)}</strong><small>${c.t('bestAround', { d: c.date(x.best), t: at(Math.round(x.best / HOUR) * HOUR) })}${x.moon > 0.4 && `. ${c.t('moonBothers')}`}</small></span><span class="num"><strong>${x.rate}</strong><small>${c.t('perHour')}</small></span></div></li>`)}</ul><p class="note">${c.t('meteorNote')}</p>
      ${c.entry('weather').error && c.stamp('weather')}<p class="note">${c.t('skyNote')}</p>`;
  },
  actions: { where(_, c) { location.hash = '#/map'; if (!c.layers.includes('station')) c.set({ layers: [...c.layers, 'station'] }); } },
  draw() { /* all pictures are part of the page */ },
};
