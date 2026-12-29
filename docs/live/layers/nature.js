// Animals, plants and mushrooms that people have photographed around the place in the last month, from iNaturalist. The newest of each kind.
import * as core from '../core.js';
import { h } from '../ui.js';

const list = (c) => c.entry('nature').data ?? [], pictures = new Map();
const KIND = { Aves: 'bird', Mammalia: 'mammal', Plantae: 'plant', Fungi: 'fungus', Insecta: 'insect', Arachnida: 'spider', Amphibia: 'amphibian', Reptilia: 'reptile', Actinopterygii: 'fish', Mollusca: 'mollusc' };
const kind = (c, x) => c.t(`kind_${KIND[x.kind] ?? 'other'}`);
const name = (c, x) => { const s = x.name || x.latin; return s[0].toUpperCase() + s.slice(1); };
const when = (c, x) => (x.exact ? c.moment(x.t) : c.date(x.t, 'UTC'));
/** A small round picture for the map. Comes when it has been fetched. */
function picture(c, x) {
  let p = pictures.get(x.id);
  if (!p) { p = new Image(); p.onload = () => { p.ok = true; c.redraw(); }; p.src = core.naturePhoto(x.photo, 'square'); pictures.set(x.id, p); if (pictures.size > 200) pictures.delete(pictures.keys().next().value); }
  return p.ok ? p : null;
}

export default {
  id: 'nature', source: 'nature', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20C5 9 10 4 20 4c0 10-5 15-13 14M5 20c1-5 4-8 8-10"/></svg>`,
  view: { km: 50 },
  draw({ ctx, p, col, c, w, h: tall, spot, chosen }) {
    const all = list(c), first = all.filter((x) => x.id === chosen), shown = [], dots = [];
    // As pictures as far as they have room, the newest first. The others are dots until someone zooms in.
    for (const x of [...first, ...all.filter((x) => x.id !== chosen)]) {
      const [a, b] = p.to(x.lon, x.lat); if (a < -20 || b < -20 || a > w + 20 || b > tall + 20) continue;
      const r = x.id === chosen ? 26 : 17; if (shown.some((o) => Math.hypot(o.a - a, o.b - b) < o.r + r + 1)) dots.push([a, b]); else shown.push({ x, a, b, r });
    }
    ctx.fillStyle = col.muted; for (const [a, b] of dots) { ctx.beginPath(); ctx.arc(a, b, 2.5, 0, 7); ctx.fill(); }
    for (const { x, a, b, r } of shown.reverse()) {
      if (!spot(x.id, a, b, r + 5)) continue;
      const img = picture(c, x); ctx.save(); ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fillStyle = col.surface2; ctx.fill();
      if (img) { ctx.clip(); ctx.drawImage(img, a - r, b - r, r * 2, r * 2); } ctx.restore();
      ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.lineWidth = x.id === chosen ? 3 : 1.5; ctx.strokeStyle = x.id === chosen ? col.accent : col.bg; ctx.stroke();
    }
  },
  at: (c, id) => list(c).find((x) => String(x.id) === id),
  row(c) {
    const e = c.entry('nature'), l = list(c), named = l.filter((x) => x.name), best = named.length > 5 ? named : l; // many of the others can only be seen in a microscope
    return h`${e.data && h`<p>${l.length ? c.t(l.length === 1 ? 'natureN1' : 'natureN', { n: l.length }) : c.t('nature0')}</p>`}
      ${l.length > 0 && h`<div class="strip">${best.slice(0, 12).map((x) => h`<button data-a="see" data-v="nature/${x.id}"><img src="${core.naturePhoto(x.photo, 'small')}" alt="" loading="lazy" width="84" height="84"><span>${name(c, x)}</span></button>`)}</div>`}${c.stamp('nature')}`;
  },
  info(c, id) {
    const l = list(c), i = l.findIndex((x) => x.id === id), x = l[i]; if (!x) return null;
    return { title: name(c, x), body: h`<p class="muted">${[kind(c, x), x.name && x.latin].filter(Boolean).join(', ')}</p>
      <img class="found" src="${core.naturePhoto(x.photo, 'medium')}" alt="${c.t('natureAlt', { x: name(c, x) })}"><p class="note">${c.t('photoBy', { x: x.by })} ${c.link(x.license.url, x.license.name)}</p>
      <dl class="facts"><div><dt>${c.t('seen')}</dt><dd>${when(c, x)}</dd></div><div><dt>${c.t('away')}</dt><dd>${c.n(Math.round(core.distance(c.place, x)))} km</dd></div></dl>
      <p class="note">${c.t(x.sure ? 'natureSure' : 'natureUnsure')} ${c.link(x.url, c.t('moreAt', { x: 'iNaturalist' }))}</p>
      ${l.length > 1 && h`<button class="link" data-a="see" data-v="nature/${l[(i + 1) % l.length].id}">${c.t('nextFound')}</button>`}` };
  },
};
