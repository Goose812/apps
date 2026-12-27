// Trains in Sweden, from Trafikverket: where they are, and for the one that is tapped its stops and how late it is.
import * as core from '../core.js';
import { drawTrain } from '../map.js';
import { ask } from '../feed.js';
import { journeyQuestion } from '../sources.js';
import { h } from '../ui.js';

const last = new Map(), known = new Map(); // the two latest positions of each train, and the journeys of those that were tapped
const list = (c) => c.entry('trains').data ?? [];
const nowAt = (x) => core.trainAt(x, last.get(x.id)?.before, Date.now());
const station = (c, id) => c.entry('stations').data?.[id];
const name = (c, id) => station(c, id)?.[0] ?? id;
const FRESH = 45e3;

export default {
  id: 'trains', source: ['trains', 'stations'], icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="14" rx="2.5"/><path d="M6 10.5h12M9 14h.1M15 14h.1M8.5 17 6 21M15.5 17l2.5 4"/></svg>`,
  view: { km: 110 },
  /** New positions: remember the ones before, which tell the speed. */
  news(c) { for (const x of list(c)) { const o = last.get(x.id); if (!o || o.now.day !== x.day) last.set(x.id, { now: x }); else if (o.now.t < x.t) last.set(x.id, { before: o.now, now: x }); } },
  draw({ ctx, p, col, c, spot, chosen, scale }) {
    const mine = known.get(chosen)?.data;
    if (scale > 150) for (const [, lon, lat] of Object.values(c.entry('stations').data ?? {})) { const [x, y] = p.to(lon, lat); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fillStyle = col.bg; ctx.fill(); ctx.strokeStyle = col.muted; ctx.lineWidth = 1; ctx.stroke(); }
    if (mine) { // straight from stop to stop: the way it has gone is thin
      const { passed } = core.journeyNow(mine), way = mine.stops.map((s) => station(c, s.id)).map((s) => s && p.to(s[1], s[2]));
      const path = (part) => { ctx.beginPath(); let down = false; for (const q of part) if (q) { if (down) ctx.lineTo(...q); else ctx.moveTo(...q); down = true; } ctx.stroke(); };
      ctx.strokeStyle = col.accent; ctx.lineWidth = 1; path(way.slice(0, passed + 2)); ctx.lineWidth = 2.5; path(way.slice(Math.max(0, passed + 1)));
      way.forEach((q, i) => { if (!q) return; ctx.beginPath(); ctx.arc(...q, i > passed ? 3.5 : 2, 0, 7); ctx.fillStyle = col.bg; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); });
    }
    for (const x of list(c)) { const q = nowAt(x), [a, b] = p.to(q.lon, q.lat), on = chosen === x.id; if (spot(x.id, a, b, 24)) drawTrain(ctx, a, b, q.track, col, on ? col.accent : col.text, on ? 1.15 : scale > 330 ? 1 : scale > 60 ? 0.72 : 0.5); }
  },
  row(c) {
    const e = c.entry('trains'), all = list(c), m = all.filter((x) => core.distance(c.place, x) <= 100).length;
    return h`${e.data && h`<p>${all.length ? c.t('trainsN', { n: all.length, m }) : c.t('trainsN0')}</p>`}${c.stamp('trains')}${all.length > 0 && h`<p class="note">${c.t('trainsNote')}</p>`}`;
  },
  async pick(c, id) {
    const x = list(c).find((o) => o.id === id), old = known.get(id); if (!x || old?.busy || (old?.data && Date.now() - old.got < FRESH)) return;
    known.set(id, { ...old, error: false, busy: true });
    try { const [url, options] = journeyQuestion(id); known.set(id, { data: core.readJourney(await ask(url, false, options), x.day), got: Date.now() }); } catch { known.set(id, { data: old?.data, got: Date.now(), error: true }); }
    c.redraw();
  },
  info(c, id) {
    const x = list(c).find((o) => o.id === id), e = known.get(id), d = e?.data;
    if (x && e && !e.busy && Date.now() - e.got > FRESH) this.pick(c, id); // still open: keep the times new
    const ends = (l) => l.map((o) => name(c, o)).join(' / '), title = d?.to.length ? (d.from.length ? [ends(d.from), ends(d.to)] : ends(d.to)) : c.t('trainNo', { n: x?.number ?? id });
    if (!x) return { title, body: h`<p>${c.t('goneTrain')}</p>` };
    const q = nowAt(x), j = d && core.journeyNow(d), left = j?.left ?? [], first = left.find((s) => !s.off), time = (o) => h`<time>${c.clock(o.now ?? o.due, 'Europe/Stockholm')}</time>`, moved = (o) => o.now && Math.abs(o.now - o.due) >= 60e3;
    const row = (s) => { const o = (s === left[0] && j.here ? s.leave : s.arrive) ?? s.leave ?? s.arrive; return h`<li>${s === first && h`<small class="wide">${c.t(j.here ? 'atStop' : 'nextStop')}</small>`}<span class="${s.off ? 'off' : ''}">${name(c, s.id)}</span>${time(o)}<small>${[s.off && c.t('cancelled'), s.track && !s.off && c.t('trackNo', { n: s.track }), ...s.notes].filter(Boolean).join(', ')}</small><small>${moved(o) && c.t('wasDue', { t: c.clock(o.due, 'Europe/Stockholm') })}</small></li>`; };
    const some = left.length > 6 ? left.slice(0, 5) : left, late = j?.late ?? null;
    return { title, body: h`<p class="muted">${d?.name ? `${d.name}, ${c.t('trainNo', { n: x.number }).toLowerCase()}` : c.t('trainNo', { n: x.number })}</p>
      <dl class="facts">${late !== null && first && h`<div><dt>${c.t('time')}</dt><dd>${late > 0 ? c.t('minLate', { n: late }) : late < -1 ? c.t('minEarly', { n: -late }) : c.t('onTime')}</dd></div>`}
      <div><dt>${c.t('speed')}</dt><dd>${q.speed === null ? '–' : q.speed < 3 ? c.t('standing') : `${c.n(q.speed)} km/h`}</dd></div></dl>
      ${!d ? (e?.error ? h`<span class="stamp bad">${c.t('cantReach', { x: 'Trafikverket' })}<br><button class="btn outline small" data-a="pick" data-v="${id}">${c.t('retry')}</button></span>` : h`<p class="muted">${c.t('getting', { x: 'Trafikverket' })}</p>`)
    : !d.stops.length ? h`<p>${c.t('noJourney')}</p>` : !left.length ? h`<p>${c.t('arrivedAll')}</p>`
      : h`<ul class="stops">${some.map(row)}${left.length > some.length && h`<li><small>${c.t('thenTo', { n: left.length - some.length, x: name(c, left.at(-1).id) })}</small>${time(left.at(-1).arrive ?? left.at(-1).leave)}</li>`}</ul>`}
      ${d && h`<p class="stamp ${e.error ? 'bad' : ''}">${e.error ? c.t('cantReach', { x: 'Trafikverket' }) : c.t('updated', { t: c.moment(e.got) })}</p>`}` };
  },
};
