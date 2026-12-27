// SMHI's warnings as areas, in SMHI's own colours. Tapping one shows SMHI's own text.
import * as core from '../core.js';
import { trace } from '../map.js';
import { h, levelIcon } from '../ui.js';

const now = (c) => (c.entry('warnings').data ?? []).filter((w) => !w.to || w.to > c.now);
const at = (c, { lon, lat }) => now(c).filter((w) => w.rings.some((r) => core.inRing(lon, lat, r)) || w.lines.some((l) => l.some(([x, y]) => core.distance({ lat, lon }, { lat: y, lon: x }) < 15)));
export const when = (c, w) => [w.from && w.from > c.now && c.t('fromT', { t: c.moment(w.from) }), w.to && c.t('until', { t: c.moment(w.to) })].filter(Boolean).join(', ');

export default {
  id: 'warnings', source: 'warnings', icon: h`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7 13 3l7 7-3 10-11-2z" fill="${core.LEVELS.YELLOW.color}" fill-opacity=".6" stroke="currentColor"/></svg>`,
  view: { lat: 62.3, lon: 16.5, km: 560 },
  draw({ ctx, p, col, c }) {
    for (const x of [...now(c)].reverse()) {
      const color = core.LEVELS[x.level].color; if (!color) continue;
      trace(ctx, p, x.rings, true); ctx.globalAlpha = 0.45; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = col.text; ctx.lineWidth = 0.8; ctx.stroke();
      trace(ctx, p, x.lines); ctx.strokeStyle = col.text; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.stroke();
    }
  },
  row(c) {
    const e = c.entry('warnings'), n = now(c).filter((w) => w.level !== 'MESSAGE').length, fresh = c.fresh('warnings'); if (!e.data) return c.stamp('warnings');
    return h`<p>${n ? c.t(n === 1 ? 'warningsN1' : 'warningsN', { n }) : fresh && c.t('noElsewhere')}</p>${c.stamp('warnings')}${!fresh && n > 0 && h`<p class="note">${c.t('staleWarnings')}</p>`}`;
  },
  hit(c, point) { return at(c, point).length ? `${point.lon},${point.lat}` : null; },
  info(c, id) {
    const [lon, lat] = id.split(',').map(Number), list = at(c, { lon, lat }); if (!list.length) return null;
    return { title: c.t('warnings'), body: h`${list.map((w) => h`<article class="warned"><p class="flag">${levelIcon(w.level, core.LEVELS[w.level].color)}<strong>${w.name[c.lang]}</strong></p><p class="muted">${c.t(w.level)}, ${w.area[c.lang]}${when(c, w) && `, ${when(c, w)}`}</p>${w.texts.map((x) => h`<p>${x.text[c.lang].trim()}</p>`)}</article>`)}
      ${!c.fresh('warnings') && h`<p class="note">${c.t('staleWarnings')}</p>`}<p class="note">${c.link('https://www.smhi.se/vader/varningar-och-brandrisk/varningar-och-meddelanden/varningar', 'smhi.se')}</p>` };
  },
};
