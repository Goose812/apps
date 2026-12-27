// Pieces the screens are built from: safe templates, icons, and the small charts.
class Html { constructor(s) { this.s = s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const val = (v) => (v == null || v === false ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v));
/** Everything put into h`...` is escaped unless it is itself an h`...`. */
export const h = (parts, ...vals) => new Html(parts.reduce((out, s, i) => out + val(vals[i - 1]) + s));

const line = (body) => h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const icon = {
  back: line(h`<path d="m15 5-7 7 7 7"/>`), next: line(h`<path d="m9 5 7 7-7 7"/>`), close: line(h`<path d="m5 5 14 14M19 5 5 19"/>`), check: line(h`<path d="m4 12.5 5.5 5.5L20 7"/>`),
  plus: line(h`<path d="M12 5v14M5 12h14"/>`), minus: line(h`<path d="M5 12h14"/>`), aim: line(h`<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>`),
  pin: line(h`<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>`), alert: line(h`<path d="M12 4 2.8 20h18.4zM12 10v5M12 17.6v.1"/>`), play: line(h`<path d="M8 5.5v13l10-6.5z"/>`), pause: line(h`<path d="M8.5 5.5v13M15.5 5.5v13"/>`), question: line(h`<circle cx="12" cy="12" r="9"/><path d="M9.3 9.5a2.7 2.7 0 1 1 3.7 2.6c-.7.3-1 .8-1 1.7M12 16.9v.1"/>`),
};

/* ── Weather icons ──────────────────────────────────────────── */

const SUN = h`<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>`;
const MOON = h`<path d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8 8 0 1 0 9.8 9.8z"/>`;
const CLOUD = h`<path d="M7 18.5a4 4 0 0 1-.5-8 5.6 5.6 0 0 1 10.7-1.1A4.6 4.6 0 0 1 17 18.5z"/>`;
const HIGH = h`<path d="M7 15a3.7 3.7 0 0 1-.5-7.4 5.3 5.3 0 0 1 10.2-1A4.3 4.3 0 0 1 17 15z"/>`;
const PEEK = { day: h`<path d="M8.3 6.6a3.6 3.6 0 0 1 6.3-2.1M11 .8v.9M5.9 2.9l.7.7M16.1 2.9l-.7.7"/>`, night: h`<path d="M15.8 1.5a4.6 4.6 0 0 0 5.7 5.7 5 5 0 0 1-2.5 2.5"/>` };
const drops = (...xs) => xs.map(([x, y, l]) => h`<path d="M${x} ${y}l${-l * 0.35} ${l}"/>`);
const flakes = (...xs) => xs.map(([x, y]) => h`<path d="M${x - 1.3} ${y}h2.6M${x} ${y - 1.3}v2.6"/>`);
const WEATHER = {
  cloudy: () => CLOUD, fog: () => h`${HIGH}<path d="M4 18.5h12M8 21.5h12"/>`, drizzle: () => h`${HIGH}${drops([9, 18, 2], [15, 18, 2])}`,
  rain: () => h`${HIGH}${drops([8.5, 18, 3.6], [12.7, 18, 3.6], [16.9, 18, 3.6])}`, heavyRain: () => h`${HIGH}${drops([7.5, 17.8, 5], [11, 17.8, 5], [14.5, 17.8, 5], [18, 17.8, 5])}`,
  ice: () => h`${HIGH}${drops([8.5, 18, 3.6], [16.9, 18, 3.6])}${flakes([12.3, 20])}`, snow: () => h`${HIGH}${flakes([8, 19], [12, 21.3], [16, 19])}`, heavySnow: () => h`${HIGH}${flakes([6.5, 18.6], [10.2, 21.3], [13.8, 18.6], [17.5, 21.3])}`,
  thunder: () => h`${HIGH}<path d="m12.8 16.5-2.8 3.3h3.4l-2 3"/>`, unknown: () => CLOUD,
  clear: (d) => (d ? SUN : MOON), mostlyClear: (d) => (d ? SUN : MOON), partly: (d) => h`${PEEK[d ? 'day' : 'night']}<g transform="translate(0 2)">${CLOUD}</g>`,
  showers: (d) => h`${PEEK[d ? 'day' : 'night']}${HIGH}${drops([9.5, 18, 3.6], [15.5, 18, 3.6])}`, snowShowers: (d) => h`${PEEK[d ? 'day' : 'night']}${HIGH}${flakes([9, 19.5], [15, 19.5])}`,
};
export const weatherIcon = (kind, day = true) => line((WEATHER[kind] ?? WEATHER.unknown)(day));

/** SMHI's shapes: a yellow circle, an orange diamond, a red triangle. */
export function levelIcon(level, color) {
  const shape = { YELLOW: h`<circle cx="12" cy="12" r="10"/>`, ORANGE: h`<path d="M12 1 23 12 12 23 1 12z"/>`, RED: h`<path d="M12 2 23.5 22H.5z"/>` }[level];
  return h`<svg class="level" viewBox="0 0 24 24" aria-hidden="true">${shape ? h`<g fill="${color}">${shape}</g><path d="M12 7.5v6M12 16.7v.1" stroke="#0B0B0C" stroke-width="2.2" stroke-linecap="round"/>`
    : h`<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.4v.1" stroke-width="2" stroke-linecap="round"/></g>`}</svg>`;
}

/* ── Charts. Touching one shows the values: see the listener in app.js ── */

const f1 = (n) => Math.round(n * 10) / 10;
/** A line that bends softly without going past its points. */
function soft(pts) {
  const n = pts.length; if (n < 3) return `M${pts.map((p) => p.map(f1).join(' ')).join('L')}`;
  const slope = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => (i === 0 ? slope[0] : i === n - 1 ? slope[n - 2] : slope[i - 1] * slope[i] <= 0 ? 0 : 2 * slope[i - 1] * slope[i] / (slope[i - 1] + slope[i])));
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < n; i++) { const t = (pts[i][0] - pts[i - 1][0]) / 3; d += `C${f1(pts[i - 1][0] + t)} ${f1(pts[i - 1][1] + m[i - 1] * t)} ${f1(pts[i][0] - t)} ${f1(pts[i][1] - m[i] * t)} ${f1(pts[i][0])} ${f1(pts[i][1])}`; }
  return d;
}
const hits = (list, x, step, top, height) => list.map((o, i) => h`<rect class="hit" x="${f1(x(i) - step / 2)}" y="${top}" width="${f1(step)}" height="${height}" data-tip="${o.tip}" data-x="${f1(x(i))}"/>`);

/** The curve of the coming day. `hours`: { temp, rain, day, tip, tick }. */
export function dayCurve(hours, W, { H = 150, plain = false, label = '' } = {}) {
  const side = plain ? 5 : 16, top = plain ? 6 : 26, bottom = plain ? 6 : 14, step = (W - 2 * side) / (hours.length - 1), x = (i) => side + i * step;
  const temps = hours.map((o) => o.temp), low = Math.min(...temps), high = Math.max(...temps), span = Math.max(high - low, 4), base = (high + low) / 2 - span / 2;
  const y = (v) => H - bottom - (v - base) / span * (H - top - bottom);
  const nights = []; hours.forEach((o, i) => { if (o.day) return; const last = nights.at(-1); if (last && last[1] === i - 1) last[1] = i; else nights.push([i, i]); });
  const pts = hours.map((o, i) => [x(i), y(o.temp)]), hi = temps.indexOf(high), lo = temps.lastIndexOf(low);
  const wet = !plain && hours.some((o) => o.rain >= 0.1), RH = wet ? 46 : 0, most = Math.max(2, ...hours.map((o) => o.rain ?? 0)), peak = hours.reduce((a, o, i) => ((o.rain ?? 0) > (hours[a].rain ?? 0) ? i : a), 0);
  const axis = plain ? 0 : 24, total = H + axis + (wet ? RH + 22 : 0), at = (i) => (i < 1.5 ? 'start' : i > hours.length - 2.5 ? 'end' : 'middle');
  const mark = (i, dy) => h`<text class="value" x="${f1(x(i))}" y="${f1(pts[i][1] + dy)}" text-anchor="${at(i)}">${String(Math.round(temps[i])).replace('-', '−')}°</text>`;
  return h`<svg class="chart" width="${W}" height="${total}" viewBox="0 0 ${W} ${total}" ${plain ? h`aria-hidden="true"` : h`role="img" aria-label="${label}"`}>
    ${nights.map(([a, b]) => { const l = Math.max(0, a ? x(a) - step / 2 : 0), r = Math.min(W, b === hours.length - 1 ? W : x(b) + step / 2); return h`<rect class="night" x="${f1(l)}" y="0" width="${f1(r - l)}" height="${H}"/>`; })}
    ${!plain && base < 0 && base + span > 0 && h`<path class="zero" d="M0 ${f1(y(0))}H${W}"/>`}
    <path class="curve" d="${soft(pts)}"/><circle class="dot" cx="${f1(pts[0][0])}" cy="${f1(pts[0][1])}" r="4"/>
    ${!plain && h`${mark(hi, -10)}${high - low >= 1 && Math.abs(hi - lo) > 1 && mark(lo, lo === 0 ? -10 : pts[lo][1] > H - 22 ? -10 : 18)}
      ${hours.map((o, i) => o.tick && h`<text x="${f1(x(i))}" y="${H + 16}" text-anchor="${at(i)}">${o.tick}</text>`)}
      ${wet && h`<path class="base" d="M0 ${total - 0.5}H${W}"/>${hours.map((o, i) => o.rain >= 0.05 && h`<rect class="bar" x="${f1(x(i) - step / 2 + 1)}" y="${f1(total - 1 - Math.max(2, o.rain / most * RH))}" width="${f1(step - 2)}" height="${f1(Math.max(2, o.rain / most * RH))}" rx="1.5"/>`)}
        <text class="value" x="${f1(x(peak))}" y="${f1(total - 7 - Math.max(2, hours[peak].rain / most * RH))}" text-anchor="${at(peak)}">${hours[peak].rainText}</text>`}
      <path class="cross" d="M0 0V${total}"/>${hits(hours, x, step, 0, total)}`}</svg>`;
}

/** Tonight, hour by hour: chance as bars, clouds as shades under them. `hours`: { level, cloud, tick, tip }. */
export function nightBars(hours, W, { chance, clouds, label }) {
  const H = 72, step = Math.min(44, W / hours.length), wide = step * hours.length, x = (i) => step * (i + 0.5), top = 20, cloudY = top + H + 26;
  return h`<svg class="chart" width="${W}" height="${cloudY + 42}" viewBox="0 0 ${W} ${cloudY + 42}" role="img" aria-label="${label}">
    <text x="0" y="11">${chance}</text>
    ${[1, 2, 3].map((n) => h`<path class="grid" d="M0 ${top + H - n * H / 3}H${wide}"/>`)}
    ${hours.map((o, i) => o.level > 0 && h`<rect class="bar" x="${f1(x(i) - step / 2 + 1)}" y="${f1(top + H - o.level * H / 3)}" width="${f1(step - 2)}" height="${f1(o.level * H / 3)}" rx="2"/>`)}
    <path class="base" d="M0 ${top + H}H${wide}"/><text x="0" y="${cloudY - 6}">${clouds}</text>
    ${hours.map((o, i) => h`<rect class="cloud" x="${f1(x(i) - step / 2 + 1)}" y="${cloudY}" width="${f1(step - 2)}" height="16" rx="2"/>${o.cloud !== null && h`<rect class="cover" x="${f1(x(i) - step / 2 + 1)}" y="${cloudY}" width="${f1(step - 2)}" height="16" rx="2" fill-opacity="${f1(o.cloud / 100 * 0.9)}"/>`}`)}
    ${hours.map((o, i) => o.tick && h`<text x="${f1(x(i))}" y="${cloudY + 34}" text-anchor="middle">${o.tick}</text>`)}
    <path class="cross" d="M0 ${top}V${cloudY + 16}"/>${hits(hours, x, step, 0, cloudY + 16)}</svg>`;
}

/** The price for each hour. `bars`: { v, on, tick, tip }. Prices can be under zero. */
export function priceBars(bars, W, { H = 130, plain = false, label = '' } = {}) {
  const top = plain ? 2 : 22, high = Math.max(10, ...bars.map((o) => o.v)), low = Math.min(0, ...bars.map((o) => o.v)), step = Math.min(W / bars.length, 26), wide = step * bars.length, y = (v) => top + (high - v) / (high - low) * H, x = (i) => step * (i + 0.5), total = top + H + (plain ? 2 : 24), peak = bars.reduce((a, o, i) => (o.v > bars[a].v ? i : a), 0);
  return h`<svg class="chart" width="${W}" height="${total}" viewBox="0 0 ${W} ${total}" ${plain ? h`aria-hidden="true"` : h`role="img" aria-label="${label}"`}>
    ${bars.map((o, i) => { const a = y(Math.max(0, o.v)), b = y(Math.min(0, o.v)); return h`<rect class="${o.on ? 'bar' : 'bar dim'}" x="${f1(x(i) - step / 2 + 1)}" y="${f1(Math.min(a, b - 2))}" width="${f1(step - 2)}" height="${f1(Math.max(2, b - a))}" rx="1.5"/>`; })}
    <path class="base" d="M0 ${f1(y(0))}H${f1(wide)}"/>
    ${!plain && h`<text class="value" x="${f1(x(peak))}" y="${f1(y(bars[peak].v) - 7)}" text-anchor="${peak < 1.5 ? 'start' : peak > bars.length - 2.5 ? 'end' : 'middle'}">${String(Math.round(bars[peak].v))}</text>${bars.map((o, i) => o.tick && h`<text x="${f1(x(i) - step / 2)}" y="${top + H + 17}">${o.tick}</text>`)}<path class="cross" d="M0 ${top}V${top + H}"/>${hits(bars, x, step, 0, top + H)}`}</svg>`;
}

/** The moon as it looks now. `phase`: 0 new, 0.5 full. Seen from the south it is the other way round. */
export function moonPicture(phase, south) {
  const r = 40, growing = phase < 0.5, rx = f1(Math.abs(Math.cos(phase * 2 * Math.PI)) * r), more = phase > 0.25 && phase < 0.75;
  return h`<svg class="moon" viewBox="0 0 100 100" aria-hidden="true"><g ${south ? h`transform="matrix(-1 0 0 -1 100 100)"` : ''}><circle class="shade" cx="50" cy="50" r="${r}"/><path class="lit" d="M50 ${50 - r}A${r} ${r} 0 0 ${growing ? 1 : 0} 50 ${50 + r}A${rx} ${r} 0 0 ${growing === more ? 1 : 0} 50 ${50 - r}z"/></g></svg>`;
}

/** Activity for the coming days against what the place needs. `bars`: { kp, enough, dark, tick, tip }. */
export function activityBars(bars, needed, W, { line, label }) {
  const H = 100, top = 26, step = W / bars.length, x = (i) => step * (i + 0.5), y = (v) => top + H - v / 9 * H, ly = y(Math.max(0.15, Math.min(9, needed)));
  return h`<svg class="chart" width="${W}" height="${H + top + 24}" viewBox="0 0 ${W} ${H + top + 24}" role="img" aria-label="${label}">
    ${bars.map((o, i) => o.tick && h`<path class="grid" d="M${f1(x(i) - step / 2)} ${top}V${top + H + 6}"/>${i < bars.length - 2 && h`<text x="${f1(x(i) - step / 2 + 5)}" y="${top + H + 17}">${o.tick}</text>`}`)}
    ${bars.map((o, i) => h`<rect class="${o.enough && o.dark ? 'bar' : 'bar dim'}" x="${f1(x(i) - step / 2 + 1)}" y="${f1(y(Math.max(0.2, o.kp)))}" width="${f1(step - 2)}" height="${f1(top + H - y(Math.max(0.2, o.kp)))}" rx="1.5"/>`)}
    <path class="base" d="M0 ${top + H}H${W}"/><path class="limit" d="M0 ${f1(ly)}H${W}"/><path class="limit" d="M0 7H24"/><text x="32" y="11">${line}</text>
    <path class="cross" d="M0 ${top}V${top + H}"/>${hits(bars, x, step, 0, top + H)}</svg>`;
}
