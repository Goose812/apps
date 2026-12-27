// Ships around the place, from Fintraffic's open data. It hears the sea around Finland, which reaches the Swedish coast from Stockholm to Umeå.
import * as core from '../core.js';
import { drawShip } from '../map.js';
import { ask } from '../feed.js';
import { shipUrl } from '../sources.js';
import { h } from '../ui.js';

const list = (c) => c.entry('ships').data ?? [], known = new Map();
const nowAt = (s) => (s.still || s.track === null || !s.speed ? s : core.ahead({ ...s, age: 0 }, Math.max(0, Math.min(60e3, Date.now() - s.at))));
const KIND = { fishing: 'shipFishing', pilot: 'shipPilot', rescue: 'shipRescue', tug: 'shipTug', pleasure: 'shipPleasure', fast: 'shipFast', passenger: 'shipPassenger', cargo: 'shipCargo', tanker: 'shipTanker', ship: 'ship' };
export default {
  id: 'ships', source: 'ships', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 3c3 3 4 7 4 18H8C8 10 9 6 12 3z"/></svg>`,
  view: { km: 110 },
  draw({ ctx, p, col, c, spot, chosen, scale }) {
    for (const s of list(c)) { const q = nowAt(s), [x, y] = p.to(q.lon, q.lat); if (spot(s.id, x, y, 26)) drawShip(ctx, x, y, s, col, chosen === s.id ? col.accent : col.text, (chosen === s.id ? 1.25 : 1) * (scale > 110 ? 1 : 0.75)); }
  },
  row(c) { const e = c.entry('ships'), n = list(c).length; return h`${e.data && h`<p>${n ? c.t(n === 1 ? 'shipsN1' : 'shipsN', { n }) : c.t('noShips')}</p>`}${c.stamp('ships')}`; },
  async pick(c, id) { if (known.get(id)) return; try { known.set(id, core.readShip(await ask(shipUrl(id), false, { headers: { 'Digitraffic-User': 'LiveApp/0.1' } }))); } catch { known.set(id, null); } c.redraw(); },
  info(c, id) {
    const s = list(c).find((x) => x.id === id), d = known.get(id); if (!s) return { title: d?.name || c.t('ship'), body: h`<p>${c.t('goneShip')}</p>` };
    const q = nowAt(s), dir = c.t('dirs').split(',')[core.compass(core.bearing(c.place, q))];
    return { title: d?.name || c.t('ship'), body: h`<p class="muted">${[c.t(KIND[d?.kind] ?? 'ship'), d?.long > 0 && `${d.long} m`, d?.to && c.t('bound', { x: d.to })].filter(Boolean).join(', ')}</p>
      <dl class="facts"><div><dt>${c.t('speed')}</dt><dd>${s.still ? c.t('still') : `${c.n(Math.round(s.speed))} km/h`}</dd></div><div><dt>${c.t('away')}</dt><dd>${c.n(core.distance(c.place, q))} km <small>${dir}</small></dd></div></dl><p class="note">${c.t('shipNote')}</p>` };
  },
};
