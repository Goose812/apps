// Planes around the place. Positions come every 20 seconds and are moved along in between. Only in the Android app: the source refuses web pages.
import * as core from '../core.js';
import * as maps from '../map.js';
import { h } from '../ui.js';
import { ask } from '../feed.js';
import { routeUrl } from '../sources.js';

// Names for the most common type codes over northern Europe. Others are shown as the code.
const MODELS = {
  A19N: 'Airbus A319neo', A20N: 'Airbus A320neo', A21N: 'Airbus A321neo', A318: 'Airbus A318', A319: 'Airbus A319', A320: 'Airbus A320', A321: 'Airbus A321', A332: 'Airbus A330-200', A333: 'Airbus A330-300', A339: 'Airbus A330neo', A359: 'Airbus A350-900', A35K: 'Airbus A350-1000', A388: 'Airbus A380',
  B733: 'Boeing 737-300', B734: 'Boeing 737-400', B737: 'Boeing 737-700', B738: 'Boeing 737-800', B739: 'Boeing 737-900', B38M: 'Boeing 737 MAX 8', B39M: 'Boeing 737 MAX 9', B744: 'Boeing 747-400', B748: 'Boeing 747-8', B752: 'Boeing 757', B763: 'Boeing 767', B772: 'Boeing 777-200', B77L: 'Boeing 777F', B77W: 'Boeing 777-300', B788: 'Boeing 787-8', B789: 'Boeing 787-9', B78X: 'Boeing 787-10',
  BCS1: 'Airbus A220-100', BCS3: 'Airbus A220-300', AT43: 'ATR 42', AT45: 'ATR 42', AT46: 'ATR 42', AT72: 'ATR 72', AT75: 'ATR 72', AT76: 'ATR 72', DH8D: 'Dash 8', SF34: 'Saab 340', SB20: 'Saab 2000', CRJ9: 'Bombardier CRJ900', CRJX: 'Bombardier CRJ1000', E170: 'Embraer 170', E75L: 'Embraer 175', E190: 'Embraer 190', E195: 'Embraer 195', E290: 'Embraer E190-E2', E295: 'Embraer E195-E2', J328: 'Dornier 328',
  B350: 'Beechcraft King Air', BE20: 'Beechcraft King Air', PC12: 'Pilatus PC-12', PC24: 'Pilatus PC-24', C172: 'Cessna 172', C208: 'Cessna Caravan', EC35: 'Airbus H135', EC45: 'Airbus H145', A139: 'AW139', S92: 'Sikorsky S-92',
};
const FAR = 250;                 // km: how far out planes are fetched
const trails = new Map(), routes = new Map();

export const list = (c) => c.entry('planes').data ?? [];
export const nowAt = (c, p) => core.ahead(p, Date.now() - c.entry('planes').at);
export const name = (p) => p.call || p.reg || p.id.toUpperCase();
export const inside = (c, km) => list(c).filter((p) => !p.ground).map((p) => ({ p, km: core.distance(c.place, nowAt(c, p)) })).filter((x) => x.km <= km).sort((a, b) => a.km - b.km);
export const model = (c, p) => core.niceModel(p.model) || MODELS[p.type] || p.type || c.t(p.heli ? 'heli' : 'plane');
/** The route, if it has been looked up and is known. */
export const routeOf = (p) => { const r = routes.get(p.call); return r && r !== 'busy' ? r : null; };
/** Asked for once for each flight number. Not knowing the route is no error. */
export async function findRoute(c, p) {
  if (!/^[A-Z]{3}\d/.test(p.call) || routes.has(p.call)) return;
  routes.set(p.call, 'busy');
  try { routes.set(p.call, core.readRoute(await ask(routeUrl(p.call)))); } catch { routes.set(p.call, null); }
  c.redraw();
}

export default {
  id: 'planes', source: 'planes', live: true, icon: h`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l1.8 4v3.6L22 15v2l-8.2-2.4-.5 4.4 2.5 2v1.2L12 21l-3.8 1.2V21l2.5-2-.5-4.4L2 17v-2l8.2-5.4V6z"/></svg>`,
  view: { km: 110 },
  draw({ ctx, p, col, c, spot, chosen, scale }) {
    const planes = list(c).map((x) => nowAt(c, x)), sel = planes.find((x) => x.id === chosen), size = scale > 330 ? 1.05 : scale > 110 ? 0.85 : scale > 40 ? 0.7 : 0.45;
    if (sel) { // where it has been
      const line = [...(trails.get(sel.id) ?? []), [sel.lon, sel.lat]].map(([a, b]) => p.to(a, b));
      ctx.beginPath(); line.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.stroke();
    }
    for (const x of planes) { const [a, b] = p.to(x.lon, x.lat); if (spot(x.id, a, b, 30) && x !== sel) maps.drawPlane(ctx, a, b, x, x.ground ? col.strong : col.text, x.ground ? size * 0.7 : size); }
    if (sel) { const [a, b] = p.to(sel.lon, sel.lat); ctx.beginPath(); ctx.arc(a, b, 17, 0, 7); ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.stroke(); maps.drawPlane(ctx, a, b, sel, col.accent, 1.15); }
  },
  row(c) {
    if (!c.native) return h`<p>${c.t('flightsAppText')}</p><p class="note">${!c.apple && h`<a class="link inline" href="${c.apk}">${c.t('download')}</a>. `}${c.link('https://adsb.lol/', c.t('openAdsb'))}</p>`;
    const e = c.entry('planes'); return h`${e.data && h`<p>${c.t('planesN', { n: inside(c, FAR).length, km: FAR })}</p>`}${c.stamp('planes')}<p><a class="link inline" href="#/look">${c.t('lookUpTitle')}</a></p>`;
  },
  pick(c, id) { const p = list(c).find((x) => x.id === id); if (p) findRoute(c, p); },
  info(c, id) {
    const p = list(c).find((x) => x.id === id); if (!p) return { title: c.t('plane'), body: h`<p>${c.t('gone')}</p>` };
    const q = nowAt(c, p), r = routeOf(p), dir = c.t('dirs').split(',')[core.compass(core.bearing(c.place, q))], climb = c.t(p.climb > 250 ? 'climbing' : p.climb < -250 ? 'sinking' : 'level');
    return { title: r ? [r.from.town, r.to.town] : name(p), body: h`<p class="muted">${[r && name(p), model(c, p), routes.get(p.call) === 'busy' ? c.t('findingRoute') : !r && c.t('noRoute')].filter(Boolean).join(', ')}</p>
      <dl class="facts"><div><dt>${c.t('height')}</dt><dd>${p.ground ? c.t('onGround') : p.height === null ? '–' : h`${c.n(Math.round(p.height / 50) * 50)} m <small>${climb}</small>`}</dd></div>
      <div><dt>${c.t('speed')}</dt><dd>${p.speed === null ? '–' : `${c.n(Math.round(p.speed / 5) * 5)} km/h`}</dd></div><div><dt>${c.t('away')}</dt><dd>${c.n(core.distance(c.place, q))} km <small>${dir}</small></dd></div></dl>
      ${r && h`<p class="note">${c.t('routeNote')}</p>`}` };
  },
  /** A new answer: remember where each plane was. */
  news(c) { for (const p of list(c)) { const t = trails.get(p.id) ?? []; t.push([p.lon, p.lat]); if (t.length > 90) t.shift(); trails.set(p.id, t); } if (trails.size > 1500) trails.clear(); },
};
