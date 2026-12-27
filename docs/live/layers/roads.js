// Roads, from Trafikverket: what is going on, how the main roads are, and cameras. Only for places in Sweden.
import * as core from '../core.js';
import { trace } from '../map.js';
import { ask } from '../feed.js';
import { cameraQuestion } from '../sources.js';
import { h, icon } from '../ui.js';

const CLOSE = 300;  // pixels for a degree north: closer in than this, small roadworks and cameras are shown too
const SIGN = { 5: 11, 4: 8, 3: 9, 2: 5.5, 1: 3 };
const seen = new Map(); // cameras that were tapped
const trouble = (c) => core.troubleNow(c.entry('traffic').data ?? [], c.now);
const surface = (c) => core.surfaceNow(c.entry('surface').data ?? [], c.now);
/** Trafikverket's own few words for the road's surface, in the chosen language. A new word is shown as it is. */
const STATE = { våt: 'wet', torrt: 'dry', is: 'icy', 'packad snö': 'packed', lössnö: 'loose', 'is med bart i hjulspår': 'tracks', moddsträngar: 'slush', 'moddig vägbana': 'slush' };
const RISK = { 'risk för halka': 'mayBeSlippery', 'hal vägbana': 'isSlippery', snörök: 'drifting' };
const state = (c, text) => { const patchy = /^fläckvis /i.test(text), key = STATE[text.replace(/^fläckvis /i, '').toLowerCase()]; return key ? (patchy ? c.t('patches', { x: c.t(`road_${key}`) }) : c.t(`road_${key}`)) : text; };
const list = (words) => { const s = [...new Set(words)].join(', '); return s && s[0].toUpperCase() + s.slice(1); };
export const title = (c, x) => (x.road ? c.t('troubleOn', { x: c.t(`trouble_${x.kind}`), road: x.road.replace(/^Väg (.+)/, (_, n) => c.t('roadNo', { n })) }) : c.t(`trouble_${x.kind}`));

/** Normal roads are thin, a risk is dashed, difficult is thick, and winter roads are hollow. */
function drawRoad(ctx, col, level, chosen) {
  const color = chosen ? col.accent : level === 1 ? col.strong : col.text;
  ctx.lineCap = 'butt'; ctx.strokeStyle = color; ctx.lineWidth = level === 1 ? (chosen ? 3 : 1.3) : level === 2 ? 3 : 4.5; ctx.setLineDash(level === 2 ? [7, 4] : []); ctx.stroke(); ctx.setLineDash([]);
  if (level === 4) { ctx.strokeStyle = col.bg; ctx.lineWidth = 2; ctx.stroke(); }
}
function drawTrouble(ctx, x, y, one, col, on) {
  const r = SIGN[one.rank], color = on ? col.accent : one.kind === 'accident' ? col.minus : col.text;
  ctx.beginPath(); ctx.lineWidth = 1.5; ctx.strokeStyle = col.bg; ctx.fillStyle = color;
  if (one.rank === 5 || one.rank === 3) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); } else if (one.rank === 4) ctx.arc(x, y, r, 0, 7); else ctx.rect(x - r / 1.3, y - r / 1.3, r * 2 / 1.3, r * 2 / 1.3);
  ctx.fill(); ctx.stroke(); ctx.fillStyle = col.bg;
  if (one.rank === 4) ctx.fillRect(x - 4.5, y - 1.3, 9, 2.6);
  if (one.rank === 5 || one.rank === 3) { ctx.fillRect(x - 0.9, y - r * 0.35, 1.8, r * 0.6); ctx.fillRect(x - 0.9, y + r * 0.42, 1.8, 1.8); }
}
function drawCamera(ctx, x, y, col, on) {
  ctx.beginPath(); ctx.rect(x - 7, y - 4.5, 10, 9); ctx.moveTo(x + 3, y - 1); ctx.lineTo(x + 7.5, y - 4); ctx.lineTo(x + 7.5, y + 4); ctx.lineTo(x + 3, y + 1);
  ctx.fillStyle = col.bg; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = on ? col.accent : col.text; ctx.stroke();
}
const sample = (level) => h`<svg viewBox="0 0 26 8" aria-hidden="true">${level === 4 ? h`<path d="M0 4h26" stroke="currentColor" stroke-width="4.5"/><path class="hollow" d="M0 4h26" stroke-width="2"/>` : h`<path d="M0 4h26" stroke="currentColor" ${level === 2 ? h`stroke-width="3" stroke-dasharray="7 4"` : level === 3 ? h`stroke-width="4.5"` : h`stroke-width="1.3" opacity=".6"`}/>`}</svg>`;

export default {
  id: 'roads', source: ['traffic', 'surface', 'cameras'], icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3 4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3"/></svg>`,
  view: { km: 45 },
  draw({ ctx, p, col, c, spot, chosen, scale }) {
    const roads = surface(c), marks = [];
    for (const r of [...roads].sort((a, b) => a.level - b.level)) if (chosen !== `s:${r.id}`) { trace(ctx, p, r.lines); drawRoad(ctx, col, r.level); }
    const mine = roads.find((r) => chosen === `s:${r.id}`); if (mine) { trace(ctx, p, mine.lines); drawRoad(ctx, col, mine.level, true); }
    // The heaviest is drawn first and keeps its room. What doesn't fit shows when the map is closer in.
    const free = (x, y, room) => marks.every(([a, b]) => Math.abs(a - x) > room || Math.abs(b - y) > room);
    for (const one of trouble(c)) {
      const id = `t:${one.id}`, on = chosen === id, [x, y] = p.to(one.at.lon, one.at.lat);
      if (!on && ((one.rank === 1 && scale < CLOSE) || !free(x, y, one.rank >= 4 ? 9 : 15)) || !spot(id, x, y, 24)) continue;
      marks.push([x, y]); drawTrouble(ctx, x, y, one, col, on);
    }
    if (scale >= CLOSE) for (const k of c.entry('cameras').data ?? []) { const id = `c:${k.id}`, on = chosen === id, [x, y] = p.to(k.lon, k.lat); if ((on || free(x, y, 24)) && spot(id, x, y, 24)) { marks.push([x, y]); drawCamera(ctx, x, y, col, on); } }
  },
  row(c, view) {
    if (!c.place.county) return h`<p>${c.t('roadsSweden')}</p>`;
    const all = trouble(c), many = (kinds) => all.filter((x) => kinds.includes(x.kind)).length, known = !!c.entry('traffic').data, bad = surface(c), n = (l) => bad.filter((x) => x.level === l).length;
    const parts = [['accidentsN', many(['accident'])], ['closedN', many(['closed'])], ['hindersN', many(['obstacle', 'animals', 'ferry', 'frost'])], ['worksN', many(['works', 'traffic'])]].filter(([, x]) => x).map(([k, x]) => c.t(x === 1 ? `${k}1` : k, { n: x }));
    const closeUp = view.z / Math.cos((view.lat ?? 60) * Math.PI / 180) >= CLOSE, levels = [1, 2, 3, 4].filter(n);
    return h`${known && h`<p>${parts.length ? c.t('roadsWithin', { x: parts.join(', ') }) : c.fresh('traffic') && c.t('roadsQuiet')}</p>`}
      ${levels.length > 0 && h`<div class="roadkey">${levels.map((l) => h`<span>${sample(l)}${c.t(`road${l}`)}</span>`)}</div>`}${!levels.length && !core.roadSeason(c.now) && h`<p class="note">${c.t('roadsSeason')}</p>`}
      <p class="note">${c.t(closeUp ? 'tapRoad' : 'zoomRoad')}</p>${c.stamp('traffic')}${c.entry('surface').error && c.stamp('surface')}${c.entry('cameras').error && !c.entry('cameras').data && c.stamp('cameras')}`;
  },
  /** A road, when no sign was nearer. */
  hit(c, point, km) { const r = surface(c).map((x) => [Math.min(...x.lines.map((l) => core.awayFrom(point, l))), x]).filter(([d]) => d < km).sort((a, b) => a[0] - b[0] || b[1].level - a[1].level)[0]; return r ? `s:${r[1].id}` : null; },
  async pick(c, id) {
    if (!id.startsWith('c:')) return;
    const k = (c.entry('cameras').data ?? []).find((x) => `c:${x.id}` === id), old = seen.get(id); if (!k || old?.busy || (old?.data && Date.now() - old.got < 60e3)) return;
    seen.set(id, { ...old, error: false, busy: true });
    try { const [url, options] = cameraQuestion(k.id, k.station); seen.set(id, { data: core.readCamera(await ask(url, false, options), !!k.station), got: Date.now() }); } catch { seen.set(id, { error: true }); }
    c.redraw();
  },
  info(c, id) {
    const key = id.slice(2);
    if (id[0] === 's') {
      const r = surface(c).find((x) => x.id === key); if (!r) return null;
      return { title: r.road || c.t('road'), body: h`<p class="muted">${r.where}</p><p><strong>${c.t(`road${r.level}`)}</strong></p><p>${list([...r.risks.map((x) => (RISK[x.toLowerCase()] ? c.t(RISK[x.toLowerCase()]) : x)), ...r.state.map((x) => state(c, x))])}</p>
        ${r.at && h`<p class="note">${c.t('reported', { t: c.moment(r.at) })}</p>`}${c.entry('surface').error && c.stamp('surface')}` };
    }
    if (id[0] === 't') {
      const x = trouble(c).find((o) => o.id === key); if (!x) return { title: c.t('road'), body: h`<p>${c.t('troubleOver')}</p>` };
      const texts = [...new Set(x.parts.map((o) => o.text).filter(Boolean))], limits = [...new Set(x.parts.map((o) => o.limit).filter(Boolean))], also = [...new Set(x.parts.map((o) => o.what))].filter(Boolean);
      return { title: title(c, x), body: h`<p class="muted">${x.where}</p>${texts.map((s) => h`<p class="said">${s}</p>`)}${!texts.length && h`<p>${also.join(', ')}</p>`}${limits.map((s) => h`<p>${s}</p>`)}
        <dl class="facts"><div><dt>${c.t('since')}</dt><dd>${c.moment(x.from)}</dd></div><div><dt>${c.t('untilWord')}</dt><dd>${x.to ? c.moment(x.to) : c.t('notKnown')}</dd></div><div><dt>${c.t('away')}</dt><dd>${c.n(core.distance(c.place, x.at))} km</dd></div></dl>
        ${c.stamp('traffic')}<p class="note">${c.t('roadsNote')}</p>` };
    }
    const k = (c.entry('cameras').data ?? []).find((x) => x.id === key), e = seen.get(id), d = e?.data; if (!k) return null;
    if (e?.error) return { title: k.name, body: h`<span class="stamp bad">${c.t('cantReach', { x: 'Trafikverket' })}<br><button class="btn outline small" data-a="pick" data-v="${id}">${c.t('retry')}</button></span>` };
    if (!d) return { title: k.name, body: h`<p class="muted">${c.t('getting', { x: 'Trafikverket' })}</p>` };
    const s = d.station, late = d.at && Date.now() - d.at > 3600e3;
    return { title: k.name, body: h`${d.picture ? h`<img class="camera" src="${d.picture}" alt="${c.t('cameraAlt', { x: k.name })}">${d.at && h`<p class="stamp ${late ? 'bad' : ''}">${c.t(late ? 'oldPicture' : 'pictureFrom', { t: c.moment(d.at) })}</p>`}` : h`<p>${c.t('noPicture')}</p>`}
      ${s && h`<dl class="facts">${s.road !== null && h`<div><dt>${c.t('roadTemp')}</dt><dd>${c.deg(s.road)}</dd></div>`}${s.air !== null && h`<div><dt>${c.t('airTemp')}</dt><dd>${c.deg(s.air)}</dd></div>`}${s.wind !== null && h`<div><dt>${c.t('wind')}</dt><dd>${c.n(Math.round(s.wind))} m/s</dd></div>`}</dl>${s.at && h`<p class="note">${c.t('measured', { t: c.moment(s.at) })}</p>`}`}${d.text && h`<p class="note">${d.text}</p>`}` };
  },
};
