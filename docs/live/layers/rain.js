// Rain and snow from SMHI's radars: the last hour and a half, a picture every ten minutes.
import * as core from '../core.js';
import * as maps from '../map.js';
import { h, icon } from '../ui.js';

const STEP = 10 * 60e3, COUNT = 10, AREA = { west: 4.5, east: 32, south: 53.5, north: 70.2 }, W = 700;
const SHADE = [0, 0.3, 0.5, 0.7, 0.88, 1]; // how strongly each level is painted
const BLIND = 0.13; // and what the radars don't reach, in grey
let frames = [], shown = 0, playing = null, table = null, H = 0, failed = false;

/** For each dot of our picture, where to look in SMHI's. Worked out once: every 20th dot exactly, the rest in between. */
function lookup() {
  const box = maps.mercator({ lat: 0, lon: 0, z: W / (AREA.east - AREA.west) }, 0, 0), [x0, y0] = box.to(AREA.west, AREA.north), k = 20; H = Math.round(box.to(AREA.west, AREA.south)[1] - y0);
  const nx = Math.ceil(W / k) + 1, ny = Math.ceil(H / k) + 1, gx = new Float32Array(nx * ny), gy = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = box.from(x0 + i * k, y0 + j * k), [e, n] = core.sweref(q.lat, q.lon); gx[j * nx + i] = (e - core.RADAR.x) / core.RADAR.step; gy[j * nx + i] = (core.RADAR.y - n) / core.RADAR.step; }
  table = new Int32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = Math.floor(x / k), j = Math.floor(y / k), a = x / k - i, b = y / k - j, o = j * nx + i, mix = (g) => (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + nx] * (1 - a) + g[o + nx + 1] * a) * b;
    const u = Math.floor(mix(gx)), v = Math.floor(mix(gy)); table[y * W + x] = u >= 0 && v >= 0 && u < core.RADAR.w && v < core.RADAR.h ? v * core.RADAR.w + u : -1;
  }
}
async function fetchFrame(f) {
  const r = await fetch(core.radarUrl(f.t), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(String(r.status));
  const img = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), { w, h: tall } = core.RADAR; if (img.width !== w || img.height !== tall) throw new Error('unexpected answer: radar size');
  const ctx = new OffscreenCanvas(w, tall).getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, w, tall).data; f.levels = new Int8Array(w * tall);
  for (let i = 0; i < f.levels.length; i++) f.levels[i] = core.radarLevel(px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]);
  for (let y = 0; y < 58; y++) f.levels.fill(-1, y * w, y * w + 114); // SMHI's logo, in a corner without radar
}
/** Gets the pictures that are missing, newest first. */
async function load(c, count) {
  const newest = c.entry('radar').data; if (!newest) return;
  const want = Array.from({ length: count }, (_, i) => newest - (count - 1 - i) * STEP), atEnd = shown >= frames.length - 1;
  if (frames.at(-1)?.t !== newest || frames.length < count) { frames = want.map((t) => frames.find((f) => f.t === t) ?? { t }); if (atEnd || shown >= frames.length) shown = frames.length - 1; }
  for (const f of [...frames].reverse()) {
    if (f.levels || f.busy || Date.now() - (f.tried ?? 0) < 60e3) continue;
    f.busy = true; f.tried = Date.now();
    try { await fetchFrame(f); failed = false; } catch { if (f === frames.at(-1)) failed = true; } finally { f.busy = false; }
    c.redraw();
  }
}
const rgb = (x) => /^#(..)(..)(..)$/.exec(x).slice(1).map((v) => parseInt(v, 16));
function picture(f, color, none) {
  if (f.color === color + none) return f.canvas;
  if (!table) lookup();
  const [r, g, b] = rgb(color), [r0, g0, b0] = rgb(none), blind = ((Math.round(BLIND * 255) << 24) | (b0 << 16) | (g0 << 8) | r0) >>> 0, img = new ImageData(W, H), out = new Uint32Array(img.data.buffer), ink = SHADE.map((a) => ((Math.round(a * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0); ink[0] = 0;
  for (let i = 0; i < table.length; i++) { const l = table[i] < 0 ? -1 : f.levels[table[i]]; if (l) out[i] = l < 0 ? blind : ink[l]; }
  f.canvas ??= new OffscreenCanvas(W, H); f.canvas.getContext('2d').putImageData(img, 0, 0); f.color = color + none; return f.canvas;
}
/** The one that is shown, or the nearest earlier one that has come. */
const current = () => frames.slice(0, shown + 1).findLast((f) => f.levels) ?? null;

export default {
  id: 'rain', source: 'radar', icon: h`<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="var(--accent)"><rect x="3" y="9" width="9" height="9" opacity=".35"/><rect x="8" y="5" width="13" height="10" opacity=".55"/><rect x="11" y="8" width="6" height="5"/></g></svg>`,
  view: { km: 260 },
  /** `small`: only the newest, for the first screen. */
  load: (c, small) => load(c, small && frames.length < 2 ? 1 : COUNT),
  draw(g, small) {
    const f = small ? frames.findLast((x) => x.levels) : current(); if (!f) return;
    const [x0, y0] = g.p.to(AREA.west, AREA.north), [x1, y1] = g.p.to(AREA.east, AREA.south);
    g.ctx.save(); g.ctx.imageSmoothingEnabled = true; g.ctx.drawImage(picture(f, g.col.accent, g.col.muted), x0, y0, x1 - x0, y1 - y0);
    if (g.view?.z < 9) { g.ctx.restore(); return; } // the whole world: only where SMHI has a picture
    g.ctx.beginPath(); g.ctx.rect(0, 0, g.w, g.h); g.ctx.rect(x0, y0, x1 - x0, y1 - y0); g.ctx.globalAlpha = BLIND; g.ctx.fillStyle = g.col.muted; g.ctx.fill('evenodd'); g.ctx.restore();
  },
  row(c) {
    const f = current(), place = c.place && f && (() => { const [e, n] = core.sweref(c.place.lat, c.place.lon), x = Math.floor((e - core.RADAR.x) / core.RADAR.step), y = Math.floor((core.RADAR.y - n) / core.RADAR.step); return x < 0 || y < 0 || x >= core.RADAR.w || y >= core.RADAR.h || f.levels[y * core.RADAR.w + x] < 0; })();
    if (!f) return failed ? h`<span class="stamp bad">${c.t('cantReach', { x: 'SMHI' })}</span>` : c.stamp('radar');
    return h`<div class="player"><button data-a="play" aria-label="${c.t(playing ? 'pause' : 'play')}">${playing ? icon.pause : icon.play}</button><input id="when" type="range" min="0" max="${frames.length - 1}" aria-label="${c.t('time')}"><output id="whenText"></output></div>
      <p class="scale" aria-hidden="true">${c.t('lightRain')}${[1, 2, 3, 4, 5].map((l) => h`<i data-l="${l}"></i>`)}${c.t('heavyRainShort')}<span>${c.t('noRadarHere')}</span></p>
      ${place && h`<p class="note">${c.t('noRadar')}</p>`}${(c.entry('radar').error || failed || c.now - frames.at(-1).t > 30 * 60e3) && h`<span class="stamp bad">${c.t('old', { x: 'SMHI', t: c.moment(frames.findLast((x) => x.levels).t) })}</span>`}`;
  },
  /** The slider and its time change often, so they are set by hand and not drawn anew. */
  after(c, el) {
    const range = el.querySelector('#when'), f = current(); if (!range || !f) return;
    range.value = shown; el.querySelector('#whenText').textContent = c.clock(f.t);
    for (const i of el.querySelectorAll('.scale i')) i.style.opacity = SHADE[i.dataset.l];
  },
  seek(i, c) { shown = i; c.redraw(); },
  play(c) {
    if (playing) { clearInterval(playing); playing = null; } else {
      if (shown >= frames.length - 1) shown = 0;
      playing = setInterval(() => { if (!document.querySelector('#when') || document.hidden) return this.stop(); if (shown >= frames.length - 1) { this.stop(); c.redraw(); } else { shown++; c.redraw(); } }, 420);
    }
    c.redraw();
  },
  stop() { clearInterval(playing); playing = null; shown = Math.max(0, frames.length - 1); },
};
