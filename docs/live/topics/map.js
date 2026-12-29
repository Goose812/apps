// The big map. What it shows is up to the layers: one file each in layers/, listed here in the order they are drawn.
//   id, icon, source (from sources.js, or a list of them), live (moves by itself), view (where to look when it is switched on: km out from the place, or a point)
//   load(c) fetches more, draw(g) paints and names what can be tapped with g.spot, hit(c, point, km) for areas and lines, where km is a finger's width
//   row(c, view) says how things stand, pick(c, id) and info(c, id) are for what was tapped: { title, body }
import * as core from '../core.js';
import * as maps from '../map.js';
import { h, icon } from '../ui.js';
import rain from '../layers/rain.js';
import warnings from '../layers/warnings.js';
import quakes from '../layers/quakes.js';
import bathing from '../layers/bathing.js';
import ships from '../layers/ships.js';
import trains from '../layers/trains.js';
import station from '../layers/station.js';
import roads, { title as roadTitle } from '../layers/roads.js';
import lightning from '../layers/lightning.js';
import nature from '../layers/nature.js';
import rockets from '../layers/rockets.js';
import planes, * as sky from '../layers/planes.js';

const LAYERS = [rain, warnings, lightning, quakes, rockets, station, roads, bathing, nature, ships, trains, planes], ORDER = [rain, lightning, planes, trains, roads, ships, nature, warnings, bathing, quakes, station, rockets]; // drawn, and listed
const FINE = 9;                  // pixels for a degree: closer in than this the detailed map is drawn
let view = null;                 // { place, lat, lon, z }
let chosen = null, spots = [], frame = 0, last = 0, along = null, base = null, dirty = true;

const isOn = (c, l) => c.layers.includes(l.id);
const active = (c) => LAYERS.filter((l) => isOn(c, l) && (l !== planes || c.native));
const k = (lat) => Math.cos(lat * Math.PI / 180);
/** So that `km` from the middle to the nearest edge fits. */
const zoomFor = (km, lat, w, t) => Math.min(w, t) / 2 / (km / 111.2) * k(lat);
const home = (c, w, t, km = 110) => ({ place: c.place, lat: c.place.lat, lon: c.place.lon, z: zoomFor(km, c.place.lat, w, t) });

function paint(c, canvas) {
  const s = maps.prepare(canvas); if (!s) return;
  const { ctx, w, h: tall } = s, col = maps.colors(), p = maps.mercator(view, w, tall), scale = view.z / k(view.lat), fine = view.z >= FINE, me = c.place;
  // Land and borders only change when the map is moved, so they are kept as a picture.
  const key = [view.lat, view.lon, view.z, canvas.width, canvas.height, col.bg, !!maps.ready()].join();
  if (base?.key !== key) { base = { key, img: new OffscreenCanvas(canvas.width, canvas.height) }; const o = base.img.getContext('2d'), d = canvas.width / w; o.scale(d, d); o.lineJoin = 'round'; maps.drawWorld(o, p, col, w, tall, fine); }
  ctx.drawImage(base.img, 0, 0, w, tall);
  spots = []; const taken = [], [mx, my] = p.to(me.lon, me.lat), on = active(c);
  taken.push([mx - 10, my - 10, mx + 10, my + 10]);
  const paintLayer = (l) => { ctx.save(); l.draw({ ctx, p, w, h: tall, col, c, view, scale, chosen: chosen?.layer === l.id ? chosen.id : null, spot(id, x, y, r) { if (x < -20 || y < -20 || x > w + 20 || y > tall + 20) return false; spots.push({ layer: l.id, id, x, y, r }); taken.push([x - 9, y - 9, x + 9, y + 9]); return true; } }); ctx.restore(); };
  for (const l of on.filter((l) => l === rain || l === warnings || l === lightning || l === quakes || l === rockets || l === station)) paintLayer(l);
  if (scale > 34) maps.drawRings(ctx, p, me, col, scale > 330 ? [10, 25, 50, 100, 250] : scale > 110 ? [50, 100, 250] : [100, 250], true);
  if (scale > 34) for (const km of [10, 25, 50, 100, 250]) { const y = p.to(me.lon, me.lat - km / 111.2)[1]; taken.push([mx - 26, y - 8, mx + 26, y + 8]); }
  for (const l of on.filter((l) => l === roads || l === bathing || l === ships || l === trains)) paintLayer(l);
  const mine = on.includes(planes) ? sky.list(c).map((x) => p.to(...(({ lon, lat }) => [lon, lat])(sky.nowAt(c, x)))) : []; for (const [x, y] of mine) taken.push([x - 10, y - 10, x + 10, y + 10]);
  maps.drawTowns(ctx, p, col, w, tall, { max: scale > 330 ? 9 : scale > 110 ? 7 : scale > 40 ? 6 : scale > 14 ? 3 : -1, taken });
  maps.drawMe(ctx, mx, my, col);
  if (on.includes(nature)) paintLayer(nature);
  if (on.includes(planes)) paintLayer(planes);
  dirty = false;
}

function sheet(c) {
  const el = document.querySelector('#sheet'); if (!el) return;
  const layer = chosen && LAYERS.find((l) => l.id === chosen.layer), x = layer && layer.info(c, chosen.id);
  const title = (v) => (Array.isArray(v) ? h`${v[0]}<span class="arrow">${icon.next}</span>${v[1]}` : v);
  const out = x ? h`<div class="sheethead"><h2>${title(x.title)}</h2><button data-a="unpick" aria-label="${c.t('close')}">${icon.close}</button></div>${x.body}`
    : c.layers.length ? h`<ul class="rows">${ORDER.filter((l) => isOn(c, l)).map((l) => h`<li><span class="mark">${l.icon}</span><div><h3>${c.t(`${l.id}Layer`)}</h3>${l.row(c, view ?? {})}</div></li>`)}</ul>` : h`<p class="muted">${c.t('noLayers')}</p>`;
  if (el.shown !== out.s) { el.innerHTML = out.s; el.shown = out.s; }
  if (!x && isOn(c, rain)) rain.after(c, el);
}

/** Drag, pinch, wheel and tap. */
function touch(c, canvas) {
  const fingers = new Map(); let moved = 0, gap = 0;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, size = () => [canvas.clientWidth, canvas.clientHeight], hold = () => { view.lat = Math.max(-72, Math.min(80, view.lat)); view.lon = Math.max(-180, Math.min(180, view.lon)); };
  const shift = (a, b) => { view.lon += a.lon - b.lon; view.lat += a.lat - b.lat; hold(); paint(c, canvas); };
  const zoom = (by, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) => { const a = maps.mercator(view, ...size()).from(x, y); view.z = Math.max(canvas.clientWidth / 370, Math.min(1600, view.z * by)); shift(a, maps.mercator(view, ...size()).from(x, y)); };
  canvas.zoom = (by) => { zoom(by); sheet(c); };
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, at(e)); if (fingers.size === 1) moved = 0; gap = 0; };
  canvas.onpointermove = (e) => {
    const old = fingers.get(e.pointerId); if (!old) return;
    const q = at(e); fingers.set(e.pointerId, q);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99;
      if (gap) zoom(now / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = now; return;
    }
    moved += Math.hypot(q[0] - old[0], q[1] - old[1]); if (moved < 6) return;
    const p = maps.mercator(view, ...size()); shift(p.from(...old), p.from(...q));
  };
  canvas.onpointercancel = (e) => { fingers.delete(e.pointerId); gap = 0; };
  canvas.onpointerup = (e) => {
    fingers.delete(e.pointerId); gap = 0; if (moved >= 6) { sheet(c); return; }
    const [x, y] = at(e), near = spots.map((o) => ({ ...o, d: Math.hypot(o.x - x, o.y - y) })).filter((o) => o.d < o.r).sort((a, b) => a.d - b.d)[0], point = maps.mercator(view, ...size()).from(x, y);
    chosen = near ? { layer: near.layer, id: near.id } : null;
    if (!chosen) for (const l of active(c)) { const id = l.hit?.(c, point, 14 / view.z * k(view.lat) * 111.2); if (id) chosen = { layer: l.id, id }; }
    if (chosen) LAYERS.find((l) => l.id === chosen.layer).pick?.(c, chosen.id);
    paint(c, canvas); sheet(c);
  };
  canvas.onwheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...at(e)); clearTimeout(canvas.wait); canvas.wait = setTimeout(() => sheet(c), 200); };
}

const words = (c, list) => { const l = list.map((x, i) => (i ? c.t(`${x.id}Layer`).toLowerCase() : c.t(`${x.id}Layer`))); return l.length > 1 ? `${l.slice(0, -1).join(', ')} ${c.t('and')} ${l.at(-1)}` : l[0] ?? c.t('noLayers'); };

export default {
  id: 'map', title: 'map', place: true, full: true, tileEvery: 5,
  tile: (c) => [...active(c).filter((l) => l === rain || l === planes).map((l) => l.source), ...(isOn(c, roads) ? ['traffic'] : [])],
  page: (c) => active(c).flatMap((l) => l.source ?? []),

  card(c) {
    const pic = h`<canvas data-draw="radar"></canvas>`, on = ORDER.filter((l) => isOn(c, l) && (l !== planes || c.native)), air = isOn(c, planes) && c.native && c.entry('planes');
    const jam = isOn(c, roads) && c.place.county && c.fresh('traffic') ? core.troubleNear(c.entry('traffic').data, c.place, c.now) : null, news = jam && c.t('troubleAway', { x: roadTitle(c, jam), n: c.n(jam.km) });
    if (news) return { head: words(c, on), line: news, pic };
    if (!air || !air.data) return { head: words(c, on), line: air?.error ? c.stamp('planes') : c.t('mapLine'), pic };
    const near = sky.inside(c, 100);
    return { head: near.length ? c.t(near.length === 1 ? 'nearby1' : 'nearby', { n: near.length }) : c.t('nearby0'), line: near.length ? c.t('within', { x: sky.name(near[0].p), n: c.n(near[0].km) }) : c.t('within0'), pic };
  },

  view(c) {
    return h`<div class="layers chips" role="group" aria-label="${c.t('layers')}">${ORDER.map((l) => h`<button data-a="layer" data-v="${l.id}" aria-pressed="${String(isOn(c, l))}">${c.t(`${l.id}Layer`)}</button>`)}</div>
      <div class="flightmap"><canvas id="map" role="img" aria-label="${c.t('mapLabel')}"></canvas>
      <div class="tools"><button data-a="zoom" data-v="1.6" aria-label="${c.t('zoomIn')}">${icon.plus}</button><button data-a="zoom" data-v="0.625" aria-label="${c.t('zoomOut')}">${icon.minus}</button><button data-a="center" aria-label="${c.t('center')}">${icon.aim}</button></div></div>
      <section id="sheet" aria-live="polite"></section>`;
  },

  actions: {
    zoom({ v }) { document.querySelector('#map')?.zoom(Number(v)); },
    find({ v }, c) { const { lat, lon } = LAYERS.find((l) => l.id === v).view, el = document.querySelector('#map'); view = { place: c.place, lat, lon, z: el.clientWidth / 345 }; this.draw(c, document); },
    center(_, c) { view = null; this.draw(c, document); },
    unpick(_, c) { chosen = null; this.draw(c, document); },
    /** Chosen in the list under the map: "layer/id". Shown on the map as well. */
    see({ v }, c) { const [layer, id] = v.split('/'), l = LAYERS.find((x) => x.id === layer), at = l.at(c, id); if (!at) return; chosen = { layer, id: at.id }; view = { ...view, lat: at.lat, lon: at.lon }; this.draw(c, document); document.querySelector('#sheet')?.scrollTo?.(0, 0); },
    pick({ v }, c) { LAYERS.find((l) => l.id === chosen?.layer)?.pick?.(c, v); sheet(c); },
    play(_, c) { rain.play(c); },
    layer({ v }, c) {
      const l = LAYERS.find((x) => x.id === v), on = !isOn(c, l), el = document.querySelector('#map');
      if (chosen?.layer === v) chosen = null;
      if (on && el && (l !== planes || c.native)) { // look where the new layer has something to show, but never closer in than now unless it needs it
        const { km, all, lat, lon } = l.view, w = el.clientWidth, t = el.clientHeight, wide = view.z < FINE;
        if (all) view = { place: c.place, lat, lon, z: w / 345 };
        else if (wide || (l === bathing && view.z < zoomFor(km, c.place.lat, w, t)) || (km > 200 && view.z > zoomFor(km, c.place.lat, w, t))) view = lat ? { place: c.place, lat, lon, z: zoomFor(km, lat, w, t) } : home(c, w, t, km);
      }
      if (l === rain && !on) rain.stop();
      c.set({ layers: on ? [...c.layers, v] : c.layers.filter((x) => x !== v) });
    },
  },
  slide(i, c) { rain.stop(); rain.seek(i, c); },
  news(id, c) { if (id === 'planes') planes.news(c); if (id === 'trains') trains.news(c); },
  /** Something moved or came: paint again without building the page anew. */
  redraw(c) { dirty = true; sheet(c); },

  draw(c, root) {
    cancelAnimationFrame(frame);
    const small = root.querySelector('[data-draw="radar"]');
    if (small) {
      const s = maps.prepare(small); if (!s) return;
      if (isOn(c, rain)) rain.load(c, true);
      const col = maps.colors(), v = home(c, s.w, s.h), p = maps.mercator(v, s.w, s.h);
      maps.drawLand(s.ctx, p, col, { borders: false }); if (isOn(c, rain)) rain.draw({ ctx: s.ctx, p, col, w: s.w, h: s.h }, true); maps.drawRings(s.ctx, p, c.place, col, [50, 100]);
      if (isOn(c, planes)) for (const x of sky.list(c)) { if (x.ground) continue; const q = sky.nowAt(c, x), [a, b] = p.to(q.lon, q.lat); maps.drawPlane(s.ctx, a, b, q, col.text, 0.62); }
      maps.drawMe(s.ctx, s.w / 2, s.h / 2, col, 4); return;
    }
    const canvas = root.querySelector('#map'), row = root.querySelector('.layers'); if (!canvas) return;
    // The row of layers stays where it was. The first time it shows the first one that is on.
    if (!row.onscroll) { const first = row.querySelector('[aria-pressed="true"]'); row.scrollLeft = along ?? (first && first.offsetLeft + first.offsetWidth > row.clientWidth ? first.offsetLeft - 60 : 0); row.onscroll = () => { along = row.scrollLeft; }; }
    if (!view || view.place !== c.place) { if (view) chosen = null; view = home(c, canvas.clientWidth, canvas.clientHeight); }
    for (const l of active(c)) l.load?.(c);
    touch(c, canvas); sheet(c); paint(c, canvas);
    const moving = active(c).some((l) => l.live || l === ships || l === trains);
    const go = (t) => { if (!canvas.isConnected) return; if (!document.hidden && (dirty || (moving && t - last > 120))) { last = t; paint(c, canvas); } if (moving && Math.floor(t / 2000) !== Math.floor((t - 17) / 2000)) sheet(c); frame = requestAnimationFrame(go); };
    frame = requestAnimationFrame(go);
  },
};
