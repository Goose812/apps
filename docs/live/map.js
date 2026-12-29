// The maps, drawn by the app itself from map.json (Natural Earth): no map service sees where you look.
import { unpack, magneticLatitude, ovalEdge, LEVELS } from './core.js';

const RAD = Math.PI / 180;
let map = null, loading = null;
const box = (pts) => { let a = 999, b = 999, c = -999, d = -999; for (const [x, y] of pts) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return Object.assign(pts, { box: [a, b, c, d] }); };

export const ready = () => map;
export const load = () => (loading ??= fetch('map.json').then((r) => r.json()).then((d) => {
  const open = (list, unit = 100) => list.map((l) => box(unpack(l, unit)));
  map = {
    land: open(d.land), coast: open(d.coast), lakes: open(d.lakes), borders: open(d.borders), world: open(d.world, 10),
    counties: Object.fromEntries(Object.entries(d.counties).map(([code, c]) => [code, open(c.area)])),
    places: d.places.map(([name, x, y, rank]) => [name, x / 100, y / 100, rank]),
  };
  return map;
}).catch((e) => { loading = null; throw e; }));

/* ── Canvas and colours ─────────────────────────────────────── */

export function colors() {
  const s = getComputedStyle(document.documentElement), v = (n) => s.getPropertyValue(n).trim();
  return { bg: v('--bg'), surface: v('--surface'), surface2: v('--surface-2'), line: v('--line'), strong: v('--line-strong'), text: v('--text'), muted: v('--muted'), accent: getComputedStyle(document.body).getPropertyValue('--accent').trim(), minus: v('--minus') };
}
const hex = (c) => { const m = /^#(..)(..)(..)$/.exec(c); return m ? m.slice(1).map((x) => parseInt(x, 16)) : [28, 143, 224]; };

/** Makes the canvas as sharp as the screen. Returns null while it isn't shown. */
export function prepare(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(3, devicePixelRatio || 1);
  if (!w || !h) return null;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h); ctx.lineJoin = 'round';
  return { ctx, w, h };
}

/** A flat map around a point. `scale`: pixels for one degree north. */
export function flat(center, scale, w, h) {
  const k = Math.cos(center.lat * RAD);
  return {
    to: (lon, lat) => [w / 2 + (lon - center.lon) * k * scale, h / 2 - (lat - center.lat) * scale],
    from: (x, y) => ({ lon: center.lon + (x - w / 2) / scale / k, lat: center.lat - (y - h / 2) / scale }),
    sees: ([a, b, c, d]) => c > center.lon - w / 2 / scale / k && a < center.lon + w / 2 / scale / k && d > center.lat - h / 2 / scale && b < center.lat + h / 2 / scale,
  };
}
const up = (lat) => Math.log(Math.tan((45 + lat / 2) * RAD)) / RAD;
/** The big map: Mercator, so it can go from a town to the whole world. `z`: pixels for one degree east. */
export function mercator({ lat, lon, z }, w, h) {
  const mid = up(lat), from = (x, y) => ({ lon: lon + (x - w / 2) / z, lat: (Math.atan(Math.exp((mid - (y - h / 2) / z) * RAD)) / RAD - 45) * 2 }), a = from(0, 0), b = from(w, h);
  return { to: (x, y) => [w / 2 + (x - lon) * z, h / 2 - (up(y) - mid) * z], from, sees: ([west, south, east, north]) => east > a.lon && west < b.lon && north > b.lat && south < a.lat };
}
export function trace(ctx, p, lines, close) {
  ctx.beginPath();
  for (const l of lines) {
    if (l.box && !p.sees(l.box)) continue;
    l.forEach(([x, y], i) => { const q = p.to(x, y); if (i) ctx.lineTo(...q); else ctx.moveTo(...q); });
    if (close) ctx.closePath();
  }
}

/** Land, coast, lakes and borders. */
export function drawLand(ctx, p, c, { borders = true } = {}) {
  if (!map) return;
  trace(ctx, p, map.land, true); ctx.fillStyle = c.surface; ctx.fill();
  trace(ctx, p, map.lakes, true); ctx.fillStyle = c.bg; ctx.fill(); ctx.strokeStyle = c.line; ctx.lineWidth = 0.8; ctx.stroke();
  if (borders) { trace(ctx, p, map.borders); ctx.setLineDash([3, 3]); ctx.strokeStyle = c.strong; ctx.lineWidth = 0.7; ctx.stroke(); ctx.setLineDash([]); }
  trace(ctx, p, map.coast); ctx.strokeStyle = c.strong; ctx.lineWidth = 0.9; ctx.stroke();
}

const EUROPE = [-25, 34, 45, 72]; // where the fine lines are, see make_map.py
/** The same, with the rest of the world around it. */
export function drawWorld(ctx, p, c, w, h, fine) {
  if (!map) return;
  const [a, b] = p.to(EUROPE[0], EUROPE[3]), [x, y] = p.to(EUROPE[2], EUROPE[1]), inside = fine && a <= 0 && b <= 0 && x >= w && y >= h;
  if (!inside) {
    ctx.save();
    if (fine) { ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(a, b, x - a, y - b); ctx.clip('evenodd'); }
    trace(ctx, p, map.world, true); ctx.fillStyle = c.surface; ctx.fill(); ctx.strokeStyle = c.strong; ctx.lineWidth = 0.7; ctx.stroke(); ctx.restore();
  }
  if (fine) drawLand(ctx, p, c);
}

/** Town names that don't run into each other. `taken`: boxes to stay clear of. */
export function drawTowns(ctx, p, c, w, h, { max = 9, taken = [] } = {}) {
  if (!map) return;
  ctx.font = '500 11px Inter, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  for (const [name, lon, lat, rank] of map.places) {
    if (rank > max) continue;
    const [x, y] = p.to(lon, lat), wide = ctx.measureText(name).width;
    if (x < 4 || y < 10 || x + wide + 8 > w || y > h - 10) continue;
    const b = [x - 4, y - 9, x + wide + 10, y + 9];
    if (taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
    taken.push(b);
    ctx.fillStyle = c.muted; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); ctx.strokeStyle = c.bg; ctx.lineWidth = 3; ctx.strokeText(name, x + 6, y); ctx.fillText(name, x + 6, y);
  }
}

/** You are here. */
export function drawMe(ctx, x, y, c, r = 5) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c.bg; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = c.accent; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, Math.max(1.4, r * 0.35), 0, 7); ctx.fillStyle = c.accent; ctx.fill();
}

/* ── Sweden, with alerts and warnings ───────────────────────── */

export function drawSweden(canvas, { place, alerts = [], warnings = [], small = false }) {
  const s = prepare(canvas); if (!s || !map) return;
  const { ctx, w, h } = s, c = colors(), sea = warnings.length > 0;
  const [west, east, south, north] = sea ? [9.6, 24.6, 54.9, 69.2] : [10.6, 24.4, 55.1, 69.2], mid = { lon: (west + east) / 2, lat: (south + north) / 2 };
  const p = flat(mid, Math.min(h / (north - south), w / ((east - west) * Math.cos(mid.lat * RAD))) * 0.98, w, h);
  const every = Object.values(map.counties).flat();
  if (!small) { trace(ctx, p, map.land, true); ctx.fillStyle = c.surface; ctx.fill(); }
  trace(ctx, p, every, true); ctx.fillStyle = small ? c.surface : c.surface2; ctx.fill();
  const hit = alerts.some((a) => a.everywhere) ? every : [...new Set(alerts.flatMap((a) => a.counties))].flatMap((code) => map.counties[code] ?? []);
  if (hit.length) { trace(ctx, p, hit, true); ctx.fillStyle = c.minus; ctx.fill(); }
  trace(ctx, p, every, true); ctx.strokeStyle = small ? c.strong : c.line; ctx.lineWidth = small ? 0.5 : 0.8; ctx.stroke();
  if (!small) { trace(ctx, p, map.coast); ctx.strokeStyle = c.strong; ctx.lineWidth = 0.8; ctx.stroke(); }
  for (const x of [...warnings].reverse()) {
    const color = LEVELS[x.level].color; if (!color) continue;
    trace(ctx, p, x.rings, true); ctx.globalAlpha = 0.6; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c.text; ctx.lineWidth = 0.7; ctx.stroke();
    trace(ctx, p, x.lines); ctx.strokeStyle = c.text; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  }
  if (place) { const [x, y] = p.to(place.lon, place.lat); if (x > 0 && y > 0 && x < w && y < h) drawMe(ctx, x, y, c, small ? 4 : 5); }
}

/* ── The globe, with the northern lights ────────────────────── */

/** `grid`: NOAA's picture of the lights right now. `kp`: without the picture, a simple ring for that activity. */
export function drawGlobe(canvas, { place, grid, kp = 2, zoom = 1, tilt }) {
  const s = prepare(canvas); if (!s || !map) return;
  const { ctx, w, h } = s, c = colors(), side = place.lat < 0 ? -1 : 1;
  const lat0 = (tilt ?? 62) * side * RAD, lon0 = place.lon * RAD, R = Math.min(w, h) / 2 * zoom - 1, cx = w / 2, cy = h / 2;
  const sin0 = Math.sin(lat0), cos0 = Math.cos(lat0);
  const to = (lon, lat) => {
    const f = lat * RAD, l = lon * RAD - lon0, x = Math.cos(f) * Math.sin(l), y = cos0 * Math.sin(f) - sin0 * Math.cos(f) * Math.cos(l), z = sin0 * Math.sin(f) + cos0 * Math.cos(f) * Math.cos(l);
    const out = z < 0 ? 1 / (Math.hypot(x, y) || 1) : 1; // behind the edge: moved to the edge
    return [cx + x * out * R, cy - y * out * R, z];
  };
  const path = (line, open) => { let down = false; line.forEach(([x, y]) => { const q = to(x, y); if (open && q[2] < 0) { down = false; return; } if (down) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); down = true; }); };
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, w, h);
  ctx.beginPath(); for (const l of map.world) path(l); ctx.fillStyle = c.surface2; ctx.fill();
  ctx.beginPath();
  for (let lat = -60; lat <= 80; lat += 20) path(Array.from({ length: 73 }, (_, i) => [i * 5, lat]), true);
  for (let lon = 0; lon < 360; lon += 30) path(Array.from({ length: 33 }, (_, i) => [lon, -80 + i * 5]), true);
  ctx.strokeStyle = c.line; ctx.lineWidth = 0.7; ctx.stroke();

  // The light itself, one small square at a time.
  const step = 2, gw = Math.ceil(w / step), gh = Math.ceil(h / step), img = new ImageData(gw, gh), [r, g, b] = hex(c.accent);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = ((i + 0.5) * step - cx) / R, y = (cy - (j + 0.5) * step) / R, q = x * x + y * y;
    if (q > 1) continue;
    const z = Math.sqrt(1 - q), lat = Math.asin(y * cos0 + z * sin0) / RAD, lon = (lon0 + Math.atan2(x, z * cos0 - y * sin0)) / RAD;
    let v;
    if (grid) { // between the four nearest values
      const a = ((lon % 360) + 360) % 360, a0 = Math.floor(a), l0 = Math.min(179, Math.floor(lat + 90)), fa = a - a0, fl = lat + 90 - l0, at = (m, n) => grid[n * 360 + (m % 360)];
      v = (at(a0, l0) * (1 - fa) + at(a0 + 1, l0) * fa) * (1 - fl) + (at(a0, l0 + 1) * (1 - fa) + at(a0 + 1, l0 + 1) * fa) * fl;
      v = v < 2 ? 0 : Math.min(1, ((v - 2) / 45) ** 0.75);
    } else { const m = Math.abs(magneticLatitude({ lat, lon })) - ovalEdge(kp) - 2.5; v = 0.85 * Math.exp(-((m / (m > 0 ? 3.4 : 2.2)) ** 2)); if (v < 0.03) v = 0; }
    const o = (j * gw + i) * 4; img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = v * 235;
  }
  const small = new OffscreenCanvas(gw, gh); small.getContext('2d').putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(small, 0, 0, gw * step, gh * step);
  ctx.beginPath(); for (const l of map.world) path(l, true); ctx.strokeStyle = c.strong; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.strokeStyle = c.strong; ctx.lineWidth = 1; ctx.stroke();
  const me = to(place.lon, place.lat); drawMe(ctx, me[0], me[1], c, zoom > 1 ? 6 : 4);
}

/* ── Planes ─────────────────────────────────────────────────── */

const SHAPE = [[0, -10], [1.6, -6], [1.6, -2.4], [10, 3], [10, 5], [1.6, 2.6], [1.1, 7.4], [3.6, 9.4], [3.6, 10.8], [0, 9.8]];
export function drawPlane(ctx, x, y, plane, color, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
  if (plane.heli) { ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke(); }
  else {
    ctx.rotate((plane.track ?? 0) * RAD); ctx.beginPath();
    for (const [a, b] of SHAPE) ctx.lineTo(a, b);
    for (const [a, b] of [...SHAPE].reverse()) ctx.lineTo(-a, b);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  ctx.restore();
}
/** A hull that points where the ship is heading, or a small square for one that lies still. */
export function drawShip(ctx, x, y, ship, c, color, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.beginPath();
  if (ship.still) ctx.rect(-2.5, -2.5, 5, 5); else { ctx.rotate((ship.track ?? 0) * RAD); ctx.moveTo(0, -9); ctx.quadraticCurveTo(4, -4, 3.6, 7); ctx.lineTo(-3.6, 7); ctx.quadraticCurveTo(-4, -4, 0, -9); ctx.closePath(); }
  ctx.fillStyle = c.bg; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}
/** The space station: a beam with four pairs of solar panels. */
export function drawStation(ctx, x, y, c, color, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(size, size); const part = (grow) => { for (const a of [-14, -9, 6, 11]) ctx.rect(a - grow, -8 - grow, 3 + grow * 2, 16 + grow * 2); ctx.rect(-14 - grow, -1 - grow, 28 + grow * 2, 2 + grow * 2); ctx.rect(-2.5 - grow, -5 - grow, 5 + grow * 2, 10 + grow * 2); };
  ctx.beginPath(); part(1.6); ctx.fillStyle = c.bg; ctx.fill(); ctx.beginPath(); part(0); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
/** A small rocket that stands on its place. */
export function drawRocket(ctx, x, y, c, color, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(4.5, -6, 4, 3); ctx.lineTo(7, 8); ctx.lineTo(3, 7); ctx.lineTo(-3, 7); ctx.lineTo(-7, 8); ctx.lineTo(-4, 3); ctx.quadraticCurveTo(-4.5, -6, 0, -11); ctx.closePath();
  ctx.lineWidth = 3; ctx.strokeStyle = c.bg; ctx.stroke(); ctx.fillStyle = color; ctx.fill(); ctx.beginPath(); ctx.arc(0, -3.5, 1.5, 0, 7); ctx.fillStyle = c.bg; ctx.fill(); ctx.restore();
}
/** Is this spot on land? */
export const onLand = ({ lat, lon }) => !!map?.world.some((l) => { const [a, b, c, d] = l.box; if (lon < a || lon > c || lat < b || lat > d) return false; let is = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > lat) !== (l[j][1] > lat) && lon < (l[j][0] - l[i][0]) * (lat - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) is = !is; return is; });
/** A train seen from above, with its nose forward. One that stands still or has no direction is a small bar. */
export function drawTrain(ctx, x, y, track, c, color, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((track ?? 90) * RAD); ctx.scale(size, size); ctx.beginPath();
  ctx.moveTo(-3.4, 9); ctx.lineTo(-3.4, -4); ctx.quadraticCurveTo(-3, -10, 0, -10); ctx.quadraticCurveTo(3, -10, 3.4, -4); ctx.lineTo(3.4, 9); ctx.closePath();
  ctx.lineWidth = 2.4; ctx.strokeStyle = c.bg; ctx.stroke(); ctx.fillStyle = color; ctx.fill(); ctx.fillStyle = c.bg; ctx.fillRect(-1.8, -6, 3.6, 1.8); ctx.fillRect(-3.4, 1.6, 6.8, 1); ctx.restore();
}
/** Thin circles that show how far away things are. */
export function drawRings(ctx, p, me, c, list, label) {
  const [x, y] = p.to(me.lon, me.lat);
  ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.font = '400 10px "DM Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const km of list) {
    const r = y - p.to(me.lon, me.lat + km / 111.2)[1];
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    if (label) { const text = `${km} km`, wide = ctx.measureText(text).width + 8; ctx.fillStyle = c.bg; ctx.fillRect(x - wide / 2, y + r - 7, wide, 14); ctx.fillStyle = c.muted; ctx.fillText(text, x, y + r); }
  }
}
