// Northern lights: the chance tonight in plain words, the picture right now, and the coming days.
import * as core from '../core.js';
import * as maps from '../map.js';
import { h, nightBars, activityBars } from '../ui.js';

const HOUR = 3600e3;
function tonight(c) {
  const kp = c.entry('activity').data; if (!kp) return null;
  const w = c.entry('weather').data;
  return { ...core.auroraNight(kp, w?.hours, c.place, c.now), zone: w?.zone, kps: kp };
}
const head = (c, n) => c.t(!n.dark ? 'tooLight' : n.level === null ? 'unknownChance' : `chance${n.level}`);

function why(c, n) {
  if (!n.dark) return [c.t('tooLightText')];
  if (n.level === null) return [c.t('unknownText')];
  if (!n.activity) return [c.t('tooFar')];
  if (!n.level) return [c.t('overcast')];
  const clouds = n.clouds === null ? 'skyUnknown' : n.cloudy ? 'cloudsSome' : n.clouds < 30 ? 'skyClear' : n.clouds < 60 ? 'skySome' : 'skyMostly';
  return [c.t(clouds), n.allNight ? c.t('anyTime') : c.t('best', { a: c.clock(n.best.from, n.zone).slice(0, 2), b: c.clock(n.best.to, n.zone).slice(0, 2) }).replace('–', '\u2060–\u2060')];
}
const look = (c, n) => c.t(n.activity === 3 ? 'lookUp' : c.place.lat < 0 ? 'lookSouth' : 'lookNorth');
const peak = (n) => Math.max(0, ...n.hours.map((x) => x.kp ?? 0));
const meter = (c, n) => h`<span class="meter" aria-hidden="true">${[1, 2, 3].map((i) => h`<i class="${(n.level ?? 0) >= i ? 'on' : ''}"></i>`)}</span>`;

export default {
  id: 'aurora', title: (c) => (c.place?.lat < 0 ? 'southern' : 'aurora'), place: true, tile: ['activity', 'weather'], page: ['activity', 'weather', 'oval'],

  card(c) {
    const n = tonight(c); if (!n) return { line: c.stamp('activity') };
    return { head: head(c, n), line: c.entry('activity').error ? c.stamp('activity') : why(c, n).join(' '), pic: h`<canvas data-draw="globe"></canvas>` };
  },

  view(c) {
    const n = tonight(c); if (!n) return c.stamp('activity');
    const oval = c.entry('oval'), needed = core.neededKp(c.place), start = n.kps.findLastIndex((x) => x.t <= c.now), bars = n.kps.slice(Math.max(0, start), Math.max(0, start) + 24);
    let day = '';
    const three = bars.map((x) => {
      const d = c.day(x.t, n.zone), dark = [0.5, 1.5, 2.5].some((k) => core.sunHeight(x.t + k * HOUR, c.place) < -8), tick = d !== day ? d : ''; day = d;
      return { kp: x.kp, dark, enough: core.reach(x.kp, c.place) >= 2, tick, tip: `${d} ${c.clock(x.t, n.zone)}–${c.clock(x.t + 3 * HOUR, n.zone)}  Kp ${c.n(x.kp, 1)}  ${c.t(dark ? 'dark' : 'light')}` };
    });
    if (three[1]?.tick) three[0].tick = '';
    const every = n.hours.length > 12 ? 3 : 2;
    const hours = n.hours.map((x) => { const at = c.hour(x.t, n.zone); return { ...x, tick: at % every === 0 ? String(at).padStart(2, '0') : '', tip: `${c.clock(x.t, n.zone)}  ${x.level === null ? c.t('unknownChance') : c.t(`chance${x.level}`)}${x.cloud === null ? '' : `  ${c.t('clouds')} ${x.cloud}%`}` }; });
    return h`<div class="hero"><p class="over">${c.t('tonight')}</p><h1>${head(c, n)}</h1>${n.dark && n.level !== null && meter(c, n)}
        <p>${why(c, n).join(' ')} ${n.level > 0 && look(c, n)} ${n.level > 0 && n.activity === 1 && c.t('faint')}</p></div>
      ${hours.length > 1 && n.level !== null && n.activity > 0 && h`<h2>${c.t('nightHours')}</h2><figure><output class="tip"></output>${nightBars(hours, c.width, { chance: c.t('chance'), clouds: c.t('clouds'), label: c.t('nightHours') })}</figure>`}
      <h2>${c.t('ovalNow')}</h2>${oval.data ? h`<canvas class="globe" data-draw="oval" role="img" aria-label="${c.t('ovalNow')}"></canvas><p class="note">${c.t('ovalText', { t: c.clock(oval.data.for, n.zone) })}</p>` : c.stamp('oval')}
      <h2>${c.t('threeDays')}</h2><figure><output class="tip"></output>${activityBars(three, needed, c.width, { line: c.t('line'), label: c.t('threeDays') })}</figure><p class="note">${c.t('activityText')}</p>
      ${c.stamp('activity')}${c.entry('weather').error && c.stamp('weather')}<p class="note">${c.t('noaaNote')} ${c.link('https://www.swpc.noaa.gov/products/aurora-30-minute-forecast', 'NOAA')}</p>`;
  },

  draw(c, root) {
    const small = root.querySelector('[data-draw="globe"]'), big = root.querySelector('[data-draw="oval"]');
    if (small) { const n = tonight(c); if (n) maps.drawGlobe(small, { place: c.place, kp: n.dark ? peak(n) : 2 }); }
    if (big) maps.drawGlobe(big, { place: c.place, grid: c.entry('oval').data.grid, zoom: 1.75, tilt: Math.min(72, Math.max(50, Math.abs(c.place.lat) + 4)) });
  },
};
