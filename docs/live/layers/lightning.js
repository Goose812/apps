// Lightning in the last hour over Sweden and its neighbours, from the Finnish Meteorological Institute. The newest in colour.
import * as core from '../core.js';
import { h } from '../ui.js';

const MIN = 60e3, list = (c) => (c.entry('lightning').data ?? []).filter((x) => x.t > c.now - 62 * MIN);
const idOf = (x) => `${x.t}/${x.lat}/${x.lon}`, inside = (p) => p.lat > 54 && p.lat < 71 && p.lon > 4 && p.lon < 31;
const dir = (c, x) => c.t('dirs').split(',')[core.compass(core.bearing(c.place, x))];
export default {
  id: 'lightning', source: 'lightning', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 2.5 5 13.5h6L9.5 21.5 19 10h-6.5z"/></svg>`,
  view: { km: 300 },
  draw({ ctx, p, w, h: tall, col, c, chosen }) {
    const all = list(c), now = c.now, step = [[60, col.strong, 1], [30, col.text, 1.2], [10, col.accent, 1.8]];
    step.forEach(([from, color, wide], i) => {
      const to = step[i + 1]?.[0] ?? -5; ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = wide;
      for (const x of all) { const age = (now - x.t) / MIN; if (age > from + 2 || age <= to) continue; const [a, b] = p.to(x.lon, x.lat); if (a < -5 || b < -5 || a > w + 5 || b > tall + 5) continue; ctx.moveTo(a - 3.5, b); ctx.lineTo(a + 3.5, b); ctx.moveTo(a, b - 3.5); ctx.lineTo(a, b + 3.5); }
      ctx.stroke();
    });
    const on = chosen && all.find((x) => idOf(x) === chosen); if (on) { ctx.beginPath(); ctx.arc(...p.to(on.lon, on.lat), 10, 0, 7); ctx.strokeStyle = col.accent; ctx.lineWidth = 2; ctx.stroke(); }
  },
  hit(c, point, km) { const near = list(c).map((x) => ({ x, km: core.distance(point, x) })).sort((a, b) => a.km - b.km)[0]; return near && near.km < Math.max(km, 1) ? idOf(near.x) : null; },
  row(c) {
    const e = c.entry('lightning'), l = list(c), near = l.map((x) => ({ x, km: core.distance(c.place, x) })).sort((a, b) => a.km - b.km)[0];
    return h`${!inside(c.place) ? h`<p>${c.t('lightningArea')}</p>` : e.data && (l.length ? h`<p><strong>${c.t('lightningNear', { n: c.n(Math.round(near.km)), x: dir(c, near.x), t: c.clock(near.x.t) })}</strong> ${c.t(l.length === 1 ? 'lightningN1' : 'lightningN', { n: c.n(l.length) })}</p><p class="note">${c.t('lightningKey')}</p>`
      : c.fresh('lightning') && h`<p>${c.t('lightning0')}</p>`)}<p class="note">${c.t('lightningNote')}</p>${c.stamp('lightning')}`;
  },
  info(c, id) {
    const x = list(c).find((o) => idOf(o) === id); if (!x) return null;
    return { title: c.t('lightningOne'), body: h`<dl class="facts"><div><dt>${c.t('time')}</dt><dd>${c.clock(x.t)}</dd></div><div><dt>${c.t('away')}</dt><dd>${c.n(Math.round(core.distance(c.place, x)))} km <small>${dir(c, x)}</small></dd></div></dl><p class="note">${c.t('lightningNote')}</p>${c.stamp('lightning')}` };
  },
};
