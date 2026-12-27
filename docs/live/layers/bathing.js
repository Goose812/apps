// Bathing places. The list lies in the app (bathing.json); what is known about one is asked for when it is tapped.
import * as core from '../core.js';
import { ask } from '../feed.js';
import { bathingUrl } from '../sources.js';
import { h, icon } from '../ui.js';

let places = null, loading = null; const known = new Map();
const NEAR = 55; // pixels for a degree: closer in than this they are shown
export default {
  id: 'bathing', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 9.5c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0M3 15c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0"/></svg>`,
  view: { km: 40 },
  load(c) { loading ??= fetch('bathing.json').then((r) => r.json()).then((d) => { places = d.places.map(([id, name, x, y]) => ({ id, name, lon: x / 1000, lat: y / 1000 })); c.redraw(); }).catch(() => { loading = null; }); },
  draw({ ctx, p, col, spot, chosen, view }) {
    if (!places || view.z < NEAR) return;
    const r = view.z > 200 ? 4.5 : 3;
    for (const b of places) {
      const [x, y] = p.to(b.lon, b.lat); if (!spot(b.id, x, y, 24)) continue;
      const on = chosen === b.id; ctx.beginPath(); ctx.arc(x, y, on ? 7 : r, 0, 7); ctx.lineWidth = 1; ctx.strokeStyle = col.bg; ctx.fillStyle = on ? col.accent : col.text; ctx.fill(); ctx.stroke();
    }
  },
  row(c, view) { return h`<p>${!c.nearSweden ? c.t('bathingSweden') : view.z < NEAR ? c.t('zoomBathing') : c.t('tapBathing')}</p>`; },
  async pick(c, id) {
    if (known.has(id) && !known.get(id).error) return;
    known.set(id, { busy: true });
    try { known.set(id, { data: core.readBathing(await ask(bathingUrl(id)), c.hour(Date.now(), 'Europe/Stockholm')), at: Date.now() }); } catch { known.set(id, { error: true }); }
    c.redraw();
  },
  info(c, id) {
    const b = places?.find((x) => x.id === id), e = known.get(id); if (!b) return null;
    const d = e?.data, s = d?.sample;
    return { title: b.name, body: e?.error ? h`<span class="stamp bad">${c.t('cantReach', { x: 'Havs- och vattenmyndigheten' })}<br><button class="btn outline small" data-a="pick" data-v="${id}">${c.t('retry')}</button></span>` : !d ? h`<p class="muted">${c.t('getting', { x: 'Havs- och vattenmyndigheten' })}</p>` : h`
      <p class="muted">${d.town}</p>${d.advice.map((a) => h`<div class="alarm"><p class="flag">${icon.alert}<strong>${c.t('adviceAgainst')}</strong></p><p>${[a.why, a.text.trim()].filter(Boolean).join('. ')}</p>${a.from && h`<p class="note">${c.t('fromT', { t: c.date(a.from) })}</p>`}</div>`)}
      <dl class="facts">${d.water !== null && h`<div><dt>${c.t('water')}</dt><dd>${c.deg(d.water)} <small>${c.t('forecastWord')}</small></dd></div>`}
      ${s && h`<div><dt>${c.t('lastSample')}</dt><dd>${c.date(s.t)}</dd></div>`}${s?.temp && h`<div><dt>${c.t('waterThen')}</dt><dd>${c.deg(s.temp)}</dd></div>`}</dl>
      ${s ? h`<p>${c.t('sampleSaid', { x: s.text })} ${s.bloom && h`<strong>${c.t('algae', { x: s.algae })}</strong>`}</p>` : h`<p>${c.t('noSample')}</p>`}${d.quality && h`<p class="muted">${d.quality.text} ${d.quality.year}</p>`}
      <p class="note">${c.t('bathingNote')} ${c.link('https://www.havochvatten.se/badplatser-och-badvatten.html', 'Havs- och vattenmyndigheten')}</p>` };
  },
};
