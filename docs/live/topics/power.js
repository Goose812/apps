// Electricity: the spot price hour by hour, today and tomorrow, and the cheapest hours to come.
import * as core from '../core.js';
import { h, priceBars } from '../ui.js';

const HOUR = 3600e3, ZONE = 'Europe/Stockholm';
const all = (c) => [...(c.entry('power').data ?? []), ...(c.entry('powerNext').data ?? [])];
const now = (c, list) => list.find((x) => x.t <= c.now && c.now < x.t + HOUR);
const span = (c, s) => `${c.clock(s.from, ZONE).slice(0, 2)}\u2060–\u2060${c.clock(s.to, ZONE).slice(0, 2)}`;
const ore = (c, v) => c.n(Math.round(v)).replace('-', '−');
/** Is it cheap or dear just now, compared with the other hours we know of? */
const word = (list, x) => { const v = list.map((o) => o.ore).sort((a, b) => a - b), at = (x.ore - v[0]) / (v.at(-1) - v[0]), wide = v.at(-1) - v[0] > 15; return !wide ? 'evenPrice' : at < 0.3 ? 'cheapNow' : at > 0.7 ? 'dearNow' : 'middlePrice'; };

export default {
  id: 'power', title: 'power', place: true, tile: ['power', 'powerNext'], page: ['power', 'powerNext'], shown: (c) => !!c.place?.area,

  card(c) {
    const list = all(c), x = now(c, list); if (!x) return { line: c.stamp('power') };
    const best = core.cheapest(list, c.now), next = list.filter((o) => o.t > c.now - HOUR).slice(0, 14);
    return { head: h`${ore(c, x.ore)} <span class="unit">${c.t('ore')}</span>`, line: h`${c.t(word(list, x))} ${best && c.t('cheapest', { x: span(c, best) })}${c.entry('power').error && h` ${c.stamp('power')}`}`, pic: priceBars(next.map((o) => ({ v: o.ore, on: best && o.t >= best.from && o.t < best.to })), 112, { H: 84, plain: true }) };
  },

  view(c) {
    const list = all(c), x = now(c, list), areas = h`<p class="label">${c.t('priceArea')}</p><div class="segment" role="group">${['SE1', 'SE2', 'SE3', 'SE4'].map((a) => h`<button type="button" data-a="area" data-v="${a}" aria-pressed="${String(a === c.place.area)}">${a}</button>`)}</div><p class="note">${c.t('areaNote')}</p>`;
    if (!x) return h`<div class="hero"><h1>${c.t('power')}</h1></div>${c.stamp('power')}${areas}`;
    const best = core.cheapest(list, c.now), next = list.filter((o) => o.t > c.now - HOUR); let day = '';
    const bars = next.map((o) => { const d = c.day(o.t, ZONE), hour = c.hour(o.t, ZONE), tick = hour % 6 === 0 ? (hour === 0 ? d : String(hour).padStart(2, '0')) : ''; day = d; return { v: o.ore, on: best && o.t >= best.from && o.t < best.to, tick, tip: `${day} ${c.clock(o.t, ZONE)}  ${ore(c, o.ore)} ${c.t('ore')}` }; });
    return h`<div class="hero"><p class="over">${c.t('now')}</p><p class="temp price">${ore(c, x.ore)}<span class="unit">${c.t('ore')}</span></p><p>${c.t(word(list, x))}</p></div>
      ${best && h`<h2>${c.t('cheapestHours', { x: span(c, best) })}</h2><p class="muted">${c.t('cheapestText', { d: c.day(best.from, ZONE), n: ore(c, best.ore) })}</p>`}
      <figure><output class="tip"></output>${priceBars(bars, c.width, { label: c.t('power') })}</figure>
      ${!c.entry('powerNext').data && h`<p class="note">${c.t('tomorrowLater')}</p>`}
      <div class="field">${areas}</div><h2>${c.t('priceMeans')}</h2><p class="muted">${c.t('priceText')}</p>${c.stamp('power')}<p class="note">${c.link('https://www.elprisetjustnu.se', c.t('srcPower'))}</p>`;
  },
  actions: { area({ v }, c) { c.set({ area: v }); } },
  draw() { /* all pictures are part of the page */ },
};
