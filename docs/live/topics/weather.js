// Weather: now, the coming day and week, and SMHI's warnings.
import * as core from '../core.js';
import * as maps from '../map.js';
import { when } from '../layers/warnings.js';
import { h, weatherIcon, levelIcon, dayCurve } from '../ui.js';

const WORD = { fog: 'fogSky', rain: 'rainSky', snow: 'snowSky' };
export const word = (c, code) => { const s = core.sky(code); return c.t(WORD[s] ?? s); };
const next = (c, w) => { const x = core.change(w.hours, c.now); return x ? c.t(x.kind, { t: x.at && c.clock(x.at, w.zone) }) : ''; };

export function hourList(c, w) {
  return core.coming(w.hours, c.now, 25).map((o) => {
    const at = c.hour(o.t, w.zone), rain = o.rain ?? 0;
    return { ...o, rain, rainText: c.n(rain, 1), tick: at % 6 === 0 ? (at === 0 ? c.day(o.t, w.zone) : String(at).padStart(2, '0')) : '', tip: `${c.clock(o.t, w.zone)}  ${c.deg(o.temp)}  ${word(c, o.code)}${rain >= 0.05 ? `  ${c.n(rain, 1)} mm` : ''}  ${c.n(o.wind)} m/s` };
  });
}

const warning = (c, w, here) => h`<li><details data-k="w${w.id}"><summary class="item">${levelIcon(w.level, core.LEVELS[w.level].color)}<span><strong>${w.name[c.lang]}</strong>
  <small>${c.t(w.level)}, ${w.area[c.lang]}${when(c, w) && h`, ${when(c, w)}`}</small></span></summary>
  <div class="more">${w.texts.map((x) => h`<h3>${x.title[c.lang]}</h3><p>${x.text[c.lang].trim()}</p>`)}${w.published && h`<p class="note">${c.t('published', { t: c.moment(w.published) })}</p>`}</div></details></li>`;

const between = (c, w, s) => c.t('fromTo', { a: c.moment(s.from), b: c.dayAt(s.to, w.zone) === c.dayAt(s.from, w.zone) ? c.clock(s.to, w.zone) : c.moment(s.to) });
/** Roads that may be slippery, said only when it starts within 18 hours. */
const slip = (c, w) => { const s = core.slippery(w.hours, c.now); return s && s.from < c.now + 18 * 3600e3 ? s : null; };

/** Pollenrapporten's own forecast for the nearest station, word for word as they ask, or '' outside the season and outside Sweden. */
function pollen(c) {
  const e = c.entry('pollen'), x = e.data && core.pollenOn(e.data, c.today); if (!x) return '';
  return h`<h2>${c.t('pollenAt', { x: core.pollenStation(c.place).name })}</h2>${x.known && h`<ul class="list plain">${x.levels.length ? x.levels.map((l) => h`<li><span>${c.t(`pollen_${l.kind}`)}</span><strong>${c.t(`level${l.level}`)}</strong></li>`) : h`<li><span>${c.t('pollen')}</span><strong>${c.t('level0')}</strong></li>`}</ul>`}
    <p class="report" lang="sv">${x.text}</p><p class="note">${c.link('https://pollenrapporten.se/', c.t('pollenBy'))}, ${c.link('https://creativecommons.org/licenses/by-nd/4.0/', 'CC BY-ND')}</p>${c.stamp('pollen')}`;
}
function air(c, w) {
  const report = pollen(c);
  const e = c.entry('air'), a = e.data && core.airToday(e.data, c.now); if (!a) return h`${report}<h2>${c.t('airTitle')}</h2>${c.stamp('air')}`;
  const uv = a.uv && core.uvLevel(a.uv.v);
  return h`${report}<h2>${c.t(report ? 'airSun' : 'airTitle')}</h2><ul class="list plain">${a.air !== null && h`<li><span>${c.t('airQuality')}</span><strong>${c.t(`air${core.airLevel(a.air)}`)}</strong></li>`}
      ${report ? '' : a.pollen.length ? a.pollen.map((p) => h`<li><span>${c.t(p.kind)}</span><strong>${c.t(`pollen${p.level}`)}</strong></li>`) : h`<li><span>${c.t('pollen')}</span><strong>${c.t('pollen0')}</strong></li>`}
      ${a.uv && h`<li><span>${c.t('uv')}</span><strong>${c.t(`uv${uv}`)}${uv > 0 && h`<small>${c.t('uvAt', { n: Math.round(a.uv.v), t: c.clock(a.uv.t, w?.zone) })}</small>`}</strong></li>`}</ul>
    <p class="note">${c.t(report ? 'airNoteShort' : 'airNote')}</p>${c.stamp('air')}`;
}
/** The water and the waves outside, for places by the sea. */
function sea(c) {
  const e = c.entry('sea'), d = e.data, s = d && core.seaNow(d, c.now); if (!s) return e.error && !d?.none ? h`<h2>${c.t('sea')}</h2>${c.stamp('sea')}` : '';
  const m = (v) => h`${c.n(v, 1)} m`;
  return h`<h2>${c.t('sea')}</h2><dl class="facts"><div><dt>${c.t('seaTemp')}</dt><dd>${c.deg(s.temp)}</dd></div>${s.wave !== null && h`<div><dt>${c.t('waves')}</dt><dd>${m(s.wave)}${s.dir !== null && s.wave >= 0.2 && h` <small>${c.t('wavesFrom', { x: c.t('compass').split(',')[core.compass(s.dir)] })}</small>`}</dd></div>`}
      ${s.top && h`<div><dt>${c.t('wavesTop')}</dt><dd>${m(s.top.wave)} <small>${c.moment(s.top.t)}</small></dd></div>`}</dl>
    <p class="note">${s.temp <= 0 && `${c.t('seaIce')} `}${c.t('seaNote', { n: c.n(Math.max(1, Math.round(core.distance(c.place, d)))) })}</p>${c.stamp('sea')}`;
}
/** The risk of fire in the woods, in the season, and any ban on fires. */
function fire(c) {
  const e = c.entry('fire'), days = (e.data ?? []).filter((x) => x.t > c.now - 14 * 3600e3), b = c.entry('ban'), ban = b.data;
  if (!days.length && !(ban && !ban.none)) return '';
  return h`<h2>${c.t('fire')}</h2>${days.length > 0 && h`<p>${c.t('fireToday', { x: c.t(`fire${days[0].level}`) })} ${days.length > 1 && c.t('fireNext', { x: c.t(`fire${Math.max(...days.slice(1).map((x) => x.level))}`) })}</p>${c.stamp('fire')}`}
    ${ban ? h`${ban.none ? c.fresh('ban') && h`<p>${c.t('noBan')}</p>` : h`<div class="alarm"><p><strong>${ban.status}</strong></p><p>${ban.text}</p><p class="note">${ban.by}${ban.url && h` ${c.link(ban.url, c.t('moreAt', { x: new URL(ban.url).hostname }))}`}</p></div>`}${c.stamp('ban')}` : c.native ? c.stamp('ban') : ''}
    <p class="note">${c.t('banNote')} ${c.link('https://www.krisinformation.se/', 'Krisinformation.se')}</p>`;
}

/** The worst warning for the place, for the first screen. */
export function worst(c) {
  const e = c.entry('warnings');
  return e.data && c.place ? core.warningsFor(e.data, c.place, c.now).here.find((w) => w.level !== 'MESSAGE') : null;
}

function warnings(c) {
  const e = c.entry('warnings'), fresh = c.fresh('warnings');
  if (!e.data) return h`<h2>${c.t('warnings')}</h2>${c.stamp('warnings')}`;
  const { here, other } = core.warningsFor(e.data, c.place, c.now), sea = other.length + here.length;
  return h`<h2>${c.t('warnings')}</h2>
    ${here.length ? h`<ul class="list">${here.map((w) => warning(c, w))}</ul>` : fresh && h`<p>${c.t(c.place.county || c.nearSweden ? 'noWarnings' : 'outside')}</p>`}
    ${sea ? h`<canvas class="sweden" data-draw="sweden" role="img" aria-label="${c.t('warnings')}"></canvas>` : fresh && h`<p class="muted">${c.t('noElsewhere')}</p>`}
    ${other.length > 0 && h`<details class="fold" data-k="elsewhere"><summary>${c.t('elsewhere', { n: other.length })}</summary><ul class="list">${other.map((w) => warning(c, w))}</ul></details>`}
    ${c.stamp('warnings')}${!fresh && sea > 0 && h`<p class="note">${c.t('staleWarnings')}</p>`}<p class="note">${c.t('smhiNote')} ${c.link('https://www.smhi.se/vader/varningar-och-brandrisk/varningar-och-meddelanden/varningar', 'smhi.se')}</p>`;
}

export default {
  id: 'weather', title: 'weather', place: true, tile: ['weather', 'warnings'], page: ['weather', 'warnings', 'sea', 'pollen', 'air', 'fire', 'ban'],

  card(c) {
    const e = c.entry('weather'), w = e.data; if (!w) return { line: c.stamp('weather') };
    const bad = worst(c);
    return {
      wide: true,
      head: h`<span class="temp">${c.deg(w.now.temp)}</span><span class="sky">${weatherIcon(core.sky(w.now.code), w.now.day)}${word(c, w.now.code)}</span>`,
      line: h`${bad && h`<span class="flag">${levelIcon(bad.level, core.LEVELS[bad.level].color)}${bad.name[c.lang]}</span>`}${bad && !c.fresh('warnings') && c.stamp('warnings')}${e.error ? h` ${c.stamp('weather')}` : !bad && `${next(c, w)} ${slip(c, w) ? c.t('slippery') : ''}`}`,
      pic: dayCurve(hourList(c, w), c.width, { H: 64, plain: true }),
    };
  },

  view(c) {
    const e = c.entry('weather'), w = e.data; if (!w) return h`${c.stamp('weather')}${sea(c)}${air(c)}${fire(c)}${warnings(c)}`;
    const hours = hourList(c, w), d = w.days[0], low = Math.min(...w.days.map((x) => x.low)), span = Math.max(1, Math.max(...w.days.map((x) => x.high)) - low);
    const ice = slip(c, w), snow = core.coming(w.hours, c.now, 1)[0]?.snow; const long = d.set - d.rise, sun = long > 0 && long < 86000e3 ? h`${c.clock(d.rise, w.zone)}–${c.clock(d.set, w.zone)}` : c.t(core.sunHeight(d.t + 12 * 3600e3, c.place) > 0 ? 'allSun' : 'noSun');
    return h`<div class="hero nowline"><span class="temp">${c.deg(w.now.temp)}</span><span class="sky">${weatherIcon(core.sky(w.now.code), w.now.day)}<span>${word(c, w.now.code)}${w.now.feels !== null && h`<small>${c.t('feels', { n: c.deg(w.now.feels) })}</small>`}</span></span></div>
      <dl class="facts"><div><dt>${c.t('wind')}</dt><dd>${c.n(w.now.wind)} m/s${w.now.gust !== null && h` <small>${c.t('gusts', { n: c.n(w.now.gust) })}</small>`}</dd></div>
        <div><dt>${c.t('sun')}</dt><dd>${sun}</dd></div>${snow >= 0.01 && h`<div><dt>${c.t('snowDepth')}</dt><dd>${c.n(Math.round(snow * 100))} cm</dd></div>`}</dl>
      ${ice && h`<div class="tipbox"><strong>${c.t('slippery')}</strong><p>${between(c, w, ice)}. ${c.t('slipperyNote')}</p>${c.place.county && h`<button class="link" data-a="roads">${c.t('roadReports')}</button>`}</div>`}
      <h2>${c.t('next24')}</h2><p class="muted">${next(c, w)}</p>
      <figure><output class="tip" aria-live="off"></output>${dayCurve(hours, c.width, { label: c.t('next24') })}${hours.some((o) => o.rain >= 0.1) && h`<figcaption>${c.t('rainPanel')}</figcaption>`}</figure>
      <details class="fold" data-k="hours"><summary>${c.t('hourly')}</summary><table><thead><tr><th>${c.t('time')}</th><th></th><th>°C</th><th>mm</th><th>m/s</th></tr></thead>
        <tbody>${hours.map((o) => h`<tr><td>${c.clock(o.t, w.zone)}</td><td>${weatherIcon(core.sky(o.code), o.day)}</td><td>${c.deg(o.temp)}</td><td>${o.rain >= 0.05 ? c.n(o.rain, 1) : ''}</td><td>${c.n(o.wind)}</td></tr>`)}</tbody></table></details>
      <h2>${c.t('days')}</h2><ul class="list days">${w.days.map((x, i) => h`<li><span>${i ? c.day(x.t + 12 * 3600e3, w.zone) : c.t('today')}</span><span title="${word(c, x.code)}">${weatherIcon(core.sky(x.code), true)}</span>
        <span class="num">${c.deg(x.low)}</span><span class="range"><i data-left="${Math.round((x.low - low) / span * 100)}" data-width="${Math.max(4, Math.round((x.high - x.low) / span * 100))}"></i></span><span class="num">${c.deg(x.high)}</span>
        <span class="num wet">${x.rain >= 0.1 ? h`${c.n(x.rain, x.rain < 10 ? 1 : 0)} mm` : ''}</span></li>`)}</ul>
      ${c.stamp('weather')}<p class="note">${c.link('https://open-meteo.com/', c.t('srcWeather'))}</p>${sea(c)}${air(c, w)}${fire(c)}${warnings(c)}`;
  },

  actions: { roads(_, c) { location.hash = '#/map'; if (!c.layers.includes('roads')) c.set({ layers: [...c.layers, 'roads'] }); } },

  draw(c, root) {
    for (const i of root.querySelectorAll('.range i')) { i.style.left = `${i.dataset.left}%`; i.style.width = `${Math.min(i.dataset.width, 100 - i.dataset.left)}%`; }
    const map = root.querySelector('[data-draw="sweden"]'), e = c.entry('warnings');
    if (map && e.data) { const { here, other } = core.warningsFor(e.data, c.place, c.now); maps.drawSweden(map, { place: c.place, warnings: [...here, ...other].sort((a, b) => core.LEVELS[b.level].rank - core.LEVELS[a.level].rank) }); }
  },
};
