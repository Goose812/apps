// Where the coming rockets are launched from, in the whole world. One mark for each place, with all that go from there.
import * as core from '../core.js';
import { drawRocket } from '../map.js';
import { coming, left, next, state, when } from '../rockets.js';
import { h } from '../ui.js';

/** The launch pads of one spaceport lie close together and are one mark. */
function sites(c) {
  const out = [];
  for (const x of coming(c)) { if (x.lat === null) continue; const s = out.find((o) => core.distance(o, x) < 60); if (s) s.list.push(x); else out.push({ id: x.id, lat: x.lat, lon: x.lon, where: x.where, list: [x] }); }
  return out;
}
export default {
  id: 'rockets', source: 'rockets', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 2.5c3 2.6 4 6 4 9.5V16H8v-4c0-3.5 1-6.9 4-9.5zM8 12l-3 4v3l3-2M16 12l3 4v3l-3-2M12 19v2.5"/><circle cx="12" cy="9.5" r="1.5"/></svg>`,
  view: { lat: 22, lon: 15, all: true },
  draw({ ctx, p, col, c, spot, chosen }) {
    const first = next(c);
    for (const s of sites(c).reverse()) { const [x, y] = p.to(s.lon, s.lat), on = s.list.some((r) => r.id === chosen); if (spot(s.id, x, y, 24)) drawRocket(ctx, x, y, col, on || (!chosen && s.list.includes(first)) ? col.accent : col.text, on ? 1.3 : 1); }
  },
  row(c) {
    const x = next(c), e = c.entry('rockets');
    return h`${e.data && h`<p>${x ? h`<strong>${x.t > c.now ? c.t('rocketIn', { t: left(c, x.t) }) : state(c, x)}</strong> ${x.rocket}, ${x.where}.` : c.t('rocketNone')} ${c.t('rocketTap')}</p><p><a href="#/rockets">${c.t('rocketAll')}</a></p>`}${c.stamp('rockets')}`;
  },
  info(c, id) {
    const s = sites(c).find((o) => o.list.some((r) => r.id === id)); if (!s) return null;
    return { title: s.where, body: h`<ul class="list">${s.list.map((x) => h`<li><div class="item"><span><strong>${x.rocket}</strong><small>${x.mission}</small></span><span class="num"><small>${when(c, x)}</small></span></div></li>`)}</ul><p><a href="#/rockets">${c.t('rocketAll')}</a></p>${c.stamp('rockets')}` };
  },
};
