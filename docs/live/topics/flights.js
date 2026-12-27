// Planes: a live map around the place. Positions come every 20 seconds and are moved along in between.
import * as core from '../core.js';
import * as maps from '../map.js';
import { h, icon } from '../ui.js';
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
let view = null;                 // { place, lat, lon, scale } of the big map
let chosen = null, frame = 0, spots = [], last = 0;
const trails = new Map(), routes = new Map();

const list = (c) => c.entry('planes').data ?? [];
const nowAt = (c, p) => core.ahead(p, Date.now() - c.entry('planes').at);
const name = (p) => p.call || p.reg || p.id.toUpperCase();
const inside = (c, km) => list(c).filter((p) => !p.ground).map((p) => ({ p, km: core.distance(c.place, nowAt(c, p)) })).filter((x) => x.km <= km).sort((a, b) => a.km - b.km);

/** Asked for once for each flight number. Not knowing the route is no error. */
async function route(c, p) {
  if (!/^[A-Z]{3}\d/.test(p.call) || routes.has(p.call)) return;
  routes.set(p.call, 'busy');
  try { routes.set(p.call, core.readRoute(await ask(routeUrl(p.call)))); } catch { routes.set(p.call, null); }
  sheet(c);
}

function sheet(c) {
  const el = document.querySelector('#sheet'); if (!el) return;
  const e = c.entry('planes'), p = chosen && list(c).find((x) => x.id === chosen);
  let out;
  if (chosen && p) {
    const q = nowAt(c, p), km = core.distance(c.place, q), r = routes.get(p.call), dir = c.t('dirs').split(',')[core.compass(core.bearing(c.place, q))];
    const title = r && r !== 'busy' ? h`${r.from.town}<span class="arrow">${icon.next}</span>${r.to.town}` : name(p);
    const climb = c.t(p.climb > 250 ? 'climbing' : p.climb < -250 ? 'sinking' : 'level');
    out = h`<div class="sheethead"><h2>${title}</h2><button data-a="unpick" aria-label="${c.t('close')}">${icon.close}</button></div>
      <p class="muted">${[r && r !== 'busy' && name(p), core.niceModel(p.model) || MODELS[p.type] || p.type || c.t(p.heli ? 'heli' : 'plane'), r === 'busy' ? c.t('findingRoute') : !r && c.t('noRoute')].filter(Boolean).join(', ')}</p>
      <dl class="facts"><div><dt>${c.t('height')}</dt><dd>${p.ground ? c.t('onGround') : p.height === null ? '–' : h`${c.n(Math.round(p.height / 50) * 50)} m <small>${climb}</small>`}</dd></div>
      <div><dt>${c.t('speed')}</dt><dd>${p.speed === null ? '–' : `${c.n(Math.round(p.speed / 5) * 5)} km/h`}</dd></div><div><dt>${c.t('away')}</dt><dd>${c.n(km)} km <small>${dir}</small></dd></div></dl>
      ${r && r !== 'busy' && h`<p class="note">${c.t('routeNote')}</p>`}`;
  } else out = h`<p>${chosen ? c.t('gone') : c.t('tapPlane')}</p>${e.data && h`<p class="muted">${c.t('planesN', { n: inside(c, FAR).length, km: FAR })}</p>`}${c.stamp('planes')}`;
  if (el.shown !== out.s) { el.innerHTML = out.s; el.shown = out.s; }
}

function paint(c, canvas) {
  const s = maps.prepare(canvas); if (!s) return;
  const { ctx, w, h: tall } = s, col = maps.colors(), me = c.place, p = maps.flat(view, view.scale, w, tall);
  maps.drawLand(ctx, p, col);
  maps.drawRings(ctx, p, me, col, view.scale > 330 ? [10, 25, 50, 100, FAR] : view.scale > 110 ? [50, 100, FAR] : [100, FAR], true);
  const planes = list(c).map((x) => nowAt(c, x)), sel = planes.find((x) => x.id === chosen), size = view.scale > 330 ? 1.05 : view.scale > 110 ? 0.85 : 0.7;
  spots = []; const taken = [];
  const [mx, my] = p.to(me.lon, me.lat); taken.push([mx - 10, my - 10, mx + 10, my + 10]);
  if (sel) { // where it has been
    const line = [...(trails.get(sel.id) ?? []), [sel.lon, sel.lat]].map(([a, b]) => p.to(a, b));
    ctx.beginPath(); line.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const x of planes) {
    const [a, b] = p.to(x.lon, x.lat); if (a < -20 || b < -20 || a > w + 20 || b > tall + 20) continue;
    spots.push({ id: x.id, x: a, y: b }); taken.push([a - 10, b - 10, a + 10, b + 10]);
  }
  for (const km of [10, 25, 50, 100, FAR]) { const y = p.to(me.lon, me.lat - km / 111.2)[1]; taken.push([mx - 26, y - 8, mx + 26, y + 8]); }
  maps.drawTowns(ctx, p, col, w, tall, { max: view.scale > 330 ? 9 : view.scale > 110 ? 7 : 6, taken });
  maps.drawMe(ctx, mx, my, col);
  for (const x of planes) { const q = spots.find((o) => o.id === x.id); if (q && x !== sel) maps.drawPlane(ctx, q.x, q.y, x, x.ground ? col.strong : col.text, x.ground ? size * 0.7 : size); }
  if (sel) { const [a, b] = p.to(sel.lon, sel.lat); ctx.beginPath(); ctx.arc(a, b, 17, 0, 7); ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.stroke(); maps.drawPlane(ctx, a, b, sel, col.accent, 1.15); }
}

/** Drag, pinch, wheel and tap. */
function touch(c, canvas) {
  const fingers = new Map(); let moved = 0, gap = 0;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hold = () => { // never far from what is fetched
    const far = FAR / 111.2, k = Math.cos(c.place.lat * Math.PI / 180);
    view.lat = Math.max(c.place.lat - far, Math.min(c.place.lat + far, view.lat)); view.lon = Math.max(c.place.lon - far / k, Math.min(c.place.lon + far / k, view.lon));
  };
  const zoom = (by, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) => {
    const w = canvas.clientWidth, t = canvas.clientHeight, a = maps.flat(view, view.scale, w, t).from(x, y);
    view.scale = Math.max(45, Math.min(2500, view.scale * by));
    const b = maps.flat(view, view.scale, w, t).from(x, y); view.lon += a.lon - b.lon; view.lat += a.lat - b.lat; hold(); paint(c, canvas);
  };
  canvas.zoom = zoom;
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, at(e)); if (fingers.size === 1) moved = 0; gap = 0; };
  canvas.onpointermove = (e) => {
    const old = fingers.get(e.pointerId); if (!old) return;
    const q = at(e); fingers.set(e.pointerId, q);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99;
      if (gap) zoom(now / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = now; return;
    }
    moved += Math.hypot(q[0] - old[0], q[1] - old[1]); if (moved < 6) return;
    const p = maps.flat(view, view.scale, canvas.clientWidth, canvas.clientHeight), a = p.from(...old), b = p.from(...q);
    view.lon += a.lon - b.lon; view.lat += a.lat - b.lat; hold(); paint(c, canvas);
  };
  canvas.onpointercancel = (e) => { fingers.delete(e.pointerId); gap = 0; };
  canvas.onpointerup = (e) => {
    fingers.delete(e.pointerId); gap = 0; if (moved >= 6) return;
    const [x, y] = at(e), near = spots.map((o) => ({ id: o.id, d: Math.hypot(o.x - x, o.y - y) })).sort((a, b) => a.d - b.d)[0];
    chosen = near && near.d < 30 ? near.id : null;
    const p = list(c).find((o) => o.id === chosen); if (p) route(c, p);
    paint(c, canvas); sheet(c);
  };
  canvas.onwheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...at(e)); };
}

export default {
  id: 'flights', title: 'flights', place: true, tile: ['planes'], page: ['planes'], full: true, tileEvery: 5,

  card(c) {
    const pic = h`<canvas data-draw="radar"></canvas>`;
    if (!c.native) return { head: c.t('flights'), line: `${c.t('flightsApp')}.`, pic };
    const e = c.entry('planes'); if (!e.data) return { line: c.stamp('planes'), pic };
    const near = inside(c, 100);
    return { head: near.length ? c.t(near.length === 1 ? 'nearby1' : 'nearby', { n: near.length }) : c.t('nearby0'), line: near.length ? c.t('within', { x: name(near[0].p), n: c.n(near[0].km) }) : c.t('within0'), pic };
  },

  view(c) {
    if (!c.native) return h`<div class="hero"><h1>${c.t('flightsApp')}</h1><p>${c.t('flightsAppText')}</p></div><canvas class="still" data-draw="still"></canvas>
      ${!c.apple && h`<p><a class="btn" href="${c.apk}">${c.t('download')}</a></p><p class="note">${c.t('androidNote')}</p>`}<p class="note">${c.t('flightsApple')} ${c.link('https://adsb.lol/', c.t('openAdsb'))}</p>`;
    return h`<div class="flightmap"><canvas id="planes" role="img" aria-label="${c.t('mapLabel')}"></canvas>
      <div class="tools"><button data-a="zoom" data-v="1.6" aria-label="${c.t('zoomIn')}">${icon.plus}</button><button data-a="zoom" data-v="0.625" aria-label="${c.t('zoomOut')}">${icon.minus}</button><button data-a="center" aria-label="${c.t('center')}">${icon.aim}</button></div></div>
      <section id="sheet" aria-live="polite"></section>`;
  },

  actions: {
    zoom({ v }) { document.querySelector('#planes')?.zoom(Number(v)); },
    center(_, c) { view = null; this.draw(c, document); },
    unpick(_, c) { chosen = null; this.draw(c, document); },
  },

  /** A new answer: remember where each plane was. */
  news(c) { for (const p of list(c)) { const t = trails.get(p.id) ?? []; t.push([p.lon, p.lat]); if (t.length > 90) t.shift(); trails.set(p.id, t); } if (trails.size > 1500) trails.clear(); },

  draw(c, root) {
    cancelAnimationFrame(frame);
    const still = root.querySelector('[data-draw="radar"], [data-draw="still"]');
    if (still) {
      const s = maps.prepare(still);
      if (s) {
        const col = maps.colors(), p = maps.flat(c.place, Math.min(s.w, s.h) / 2 / (110 / 111.2), s.w, s.h);
        maps.drawLand(s.ctx, p, col, { borders: false }); maps.drawRings(s.ctx, p, c.place, col, [50, 100]);
        for (const x of list(c)) { if (x.ground) continue; const q = nowAt(c, x), [a, b] = p.to(q.lon, q.lat); maps.drawPlane(s.ctx, a, b, q, col.text, 0.62); }
        maps.drawMe(s.ctx, s.w / 2, s.h / 2, col, 4);
      }
      return;
    }
    const canvas = root.querySelector('#planes'); if (!canvas) return;
    if (!view || view.place !== c.place) { chosen = view ? null : chosen; view = { place: c.place, lat: c.place.lat, lon: c.place.lon, scale: Math.max(60, canvas.clientWidth / 2 / (110 / 111.2)) }; }
    touch(c, canvas); sheet(c);
    const go = (t) => { if (!canvas.isConnected) return; if (t - last > 120 && !document.hidden) { last = t; paint(c, canvas); if (Math.floor(t / 2000) !== Math.floor((t - 120) / 2000)) sheet(c); } frame = requestAnimationFrame(go); };
    paint(c, canvas); frame = requestAnimationFrame(go);
  },
};
