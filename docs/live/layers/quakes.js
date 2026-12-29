// Earthquakes in the whole world from USGS (magnitude 4.5 and up, the last week), and the volcanoes NASA lists as active.
import * as core from '../core.js';
import { h } from '../ui.js';

const list = (c) => c.entry('quakes').data ?? [], fires = (c) => c.entry('volcanoes').data ?? [];
const radius = (size) => 3 + (size - 4) ** 2 * 1.7;
const away = (c, x) => c.place && h`<div><dt>${c.t('away')}</dt><dd>${c.n(Math.round(core.distance(c.place, x)))} km</dd></div>`;
export default {
  id: 'quakes', source: ['quakes', 'volcanoes'], icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  view: { lat: 22, lon: 15, all: true },
  draw({ ctx, p, col, c, spot, chosen }) {
    for (const q of [...list(c)].sort((a, b) => b.size - a.size)) {
      const [x, y] = p.to(q.lon, q.lat), r = radius(q.size), color = chosen === q.id ? col.accent : col.text, age = (c.now - q.t) / 864e5;
      if (!spot(q.id, x, y, Math.max(16, r))) continue;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.globalAlpha = age < 1 ? 0.3 : 0.1; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = chosen === q.id ? 2 : 1; ctx.stroke();
    }
    for (const v of [...fires(c)].sort((a, b) => (a.id === chosen) - (b.id === chosen))) {
      const [x, y] = p.to(v.lon, v.lat), on = chosen === v.id, r = on ? 8 : 5.5; if (!spot(v.id, x, y, 16)) continue;
      ctx.beginPath(); ctx.moveTo(x - r * 0.3, y - r * 0.8); ctx.lineTo(x + r * 0.3, y - r * 0.8); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); ctx.lineWidth = 2; ctx.strokeStyle = col.bg; ctx.stroke(); ctx.fillStyle = on ? col.accent : col.text; ctx.fill();
    }
  },
  row(c) {
    const l = list(c), v = fires(c);
    return h`${c.entry('quakes').data && h`<p>${c.t('quakesN', { n: l.length })} ${l.length > 0 && c.t('strongest', { n: c.n(Math.max(...l.map((q) => q.size)), 1) })}</p>`}${c.stamp('quakes')}
      ${c.entry('volcanoes').data && h`<p class="next">${c.t('volcanoesN', { n: v.length })}</p>`}${c.stamp('volcanoes')}`;
  },
  info(c, id) {
    const v = fires(c).find((x) => x.id === id);
    if (v) return { title: v.name, body: h`<p class="muted">${[c.t('volcano'), v.where].filter(Boolean).join(', ')}</p><dl class="facts"><div><dt>${c.t('listedSince')}</dt><dd>${c.date(v.t, 'UTC')} ${new Date(v.t).getUTCFullYear()}</dd></div>${away(c, v)}</dl><p class="note">${c.t('volcanoNote')} ${c.link(v.url, c.t('moreAt', { x: v.url.includes('si.edu') ? 'Smithsonian' : 'NASA' }))}</p>${c.stamp('volcanoes')}` };
    const q = list(c).find((x) => x.id === id); if (!q) return null;
    return { title: c.t('magnitude', { n: c.n(q.size, 1) }), body: h`<p class="muted">${q.where}</p><dl class="facts"><div><dt>${c.t('time')}</dt><dd>${c.moment(q.t)}</dd></div><div><dt>${c.t('depth')}</dt><dd>${q.deep === null ? '–' : `${c.n(Math.round(q.deep))} km`}</dd></div>${away(c, q)}</dl><p class="note">${c.link(q.url, c.t('moreAt', { x: 'USGS' }))}</p>` };
  },
};
