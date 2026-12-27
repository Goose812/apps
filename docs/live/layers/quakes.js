// Earthquakes in the whole world from USGS: magnitude 4.5 and up, the last week.
import * as core from '../core.js';
import { h } from '../ui.js';

const list = (c) => c.entry('quakes').data ?? [];
const radius = (size) => 3 + (size - 4) ** 2 * 1.7;
export default {
  id: 'quakes', source: 'quakes', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  view: { lat: 22, lon: 15, all: true },
  draw({ ctx, p, col, c, spot, chosen }) {
    for (const q of [...list(c)].sort((a, b) => b.size - a.size)) {
      const [x, y] = p.to(q.lon, q.lat), r = radius(q.size), color = chosen === q.id ? col.accent : col.text, age = (c.now - q.t) / 864e5;
      if (!spot(q.id, x, y, Math.max(16, r))) continue;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.globalAlpha = age < 1 ? 0.3 : 0.1; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = chosen === q.id ? 2 : 1; ctx.stroke();
    }
  },
  row(c) { const l = list(c); return h`${c.entry('quakes').data && h`<p>${c.t('quakesN', { n: l.length })} ${l.length > 0 && c.t('strongest', { n: c.n(Math.max(...l.map((q) => q.size)), 1) })}</p>`}${c.stamp('quakes')}`; },
  info(c, id) {
    const q = list(c).find((x) => x.id === id); if (!q) return null;
    return { title: c.t('magnitude', { n: c.n(q.size, 1) }), body: h`<p class="muted">${q.where}</p><dl class="facts"><div><dt>${c.t('time')}</dt><dd>${c.moment(q.t)}</dd></div><div><dt>${c.t('depth')}</dt><dd>${q.deep === null ? '–' : `${c.n(Math.round(q.deep))} km`}</dd></div>${c.place && h`<div><dt>${c.t('away')}</dt><dd>${c.n(Math.round(core.distance(c.place, q)))} km</dd></div>`}</dl><p class="note">${c.link(q.url, c.t('moreAt', { x: 'USGS' }))}</p>` };
  },
};
