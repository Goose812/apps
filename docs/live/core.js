// All sums and all reading of answers. Nothing here touches the screen or the network, so tests/live.test.js can check it.
// Every read... function throws when an answer doesn't look as expected: a strange answer must never pass for "nothing is happening".
const RAD = Math.PI / 180;
const HOUR = 3600e3;
const need = (ok, what) => { if (!ok) throw new Error(`unexpected answer: ${what}`); };
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const time = (v, what) => { const t = typeof v === 'number' ? v * 1000 : Date.parse(v); need(Number.isFinite(t), what); return t; };

/* ── Places ─────────────────────────────────────────────────── */

/** To the nearest 0.05 degrees, a few kilometres. Only this is saved and sent. */
export const roundPlace = (lat, lon) => ({ lat: Math.round(lat * 20) / 20, lon: Math.round(lon * 20) / 20 });

export function distance(a, b) { // km
  const s = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
export function bearing(a, b) { // degrees, 0 is north
  const d = (b.lon - a.lon) * RAD, y = Math.sin(d) * Math.cos(b.lat * RAD);
  return (Math.atan2(y, Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(d)) / RAD + 360) % 360;
}
/** 0 to 7: north, northeast, east ... */
export const compass = (deg) => Math.round(deg / 45) % 8;

export function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j];
    if ((y1 > lat) !== (y2 > lat) && lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

/** The map file's lines: first point, then steps. */
export function unpack(line, unit) {
  const out = []; let x = 0, y = 0;
  for (let i = 0; i < line.length; i += 2) { x += line[i]; y += line[i + 1]; out.push([x / unit, y / unit]); }
  return out;
}

export const COUNTIES = {
  '01': ['Stockholms län', 'Stockholm County'], '03': ['Uppsala län', 'Uppsala County'], '04': ['Södermanlands län', 'Södermanland County'],
  '05': ['Östergötlands län', 'Östergötland County'], '06': ['Jönköpings län', 'Jönköping County'], '07': ['Kronobergs län', 'Kronoberg County'],
  '08': ['Kalmar län', 'Kalmar County'], '09': ['Gotlands län', 'Gotland County'], 10: ['Blekinge län', 'Blekinge County'], 12: ['Skåne län', 'Skåne County'],
  13: ['Hallands län', 'Halland County'], 14: ['Västra Götalands län', 'Västra Götaland County'], 17: ['Värmlands län', 'Värmland County'],
  18: ['Örebro län', 'Örebro County'], 19: ['Västmanlands län', 'Västmanland County'], 20: ['Dalarnas län', 'Dalarna County'],
  21: ['Gävleborgs län', 'Gävleborg County'], 22: ['Västernorrlands län', 'Västernorrland County'], 23: ['Jämtlands län', 'Jämtland County'],
  24: ['Västerbottens län', 'Västerbotten County'], 25: ['Norrbottens län', 'Norrbotten County'],
};

/** Which Swedish county a place is in, or null. The coast is drawn roughly, so just outside counts too. */
export function countyAt({ lat, lon }, counties) {
  let near = null, best = 12;
  for (const [code, rings] of Object.entries(counties)) for (const ring of rings) {
    if (inRing(lon, lat, ring)) return code;
    for (const [x, y] of ring) { if (Math.abs(y - lat) > 0.2) continue; const d = distance({ lat, lon }, { lat: y, lon: x }); if (d < best) { best = d; near = code; } }
  }
  return near;
}

/** Name for a position from the phone: the nearest town on the map. */
export function nearestTown({ lat, lon }, towns) {
  let best = null, km = 80;
  for (const [name, x, y] of towns) { const d = distance({ lat, lon }, { lat: y, lon: x }); if (d < km) { km = d; best = name; } }
  return best;
}

export function readPlaces(d) {
  need(d && typeof d === 'object' && !d.error, 'places');
  return (d.results ?? []).filter((r) => r.name && num(r.latitude) !== null && num(r.longitude) !== null)
    .map((r) => ({ name: r.name, where: [...new Set([r.admin2, r.admin1, r.country])].filter((x) => x && x !== r.name).slice(-2).join(', '), ...roundPlace(r.latitude, r.longitude) }))
    .filter((r, i, all) => all.findIndex((o) => o.name === r.name && o.where === r.where) === i);
}

/* ── Weather ────────────────────────────────────────────────── */

/** WMO's weather code to one of our icons and words. */
export function sky(code) {
  if (code === 0) return 'clear';
  if (code === 1) return 'mostlyClear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ([56, 57, 66, 67].includes(code)) return 'ice';
  if (code >= 51 && code <= 55) return 'drizzle';
  if (code >= 61 && code <= 65) return code === 65 ? 'heavyRain' : 'rain';
  if (code >= 80 && code <= 82) return code === 82 ? 'heavyRain' : 'showers';
  if (code >= 71 && code <= 77) return code === 75 ? 'heavySnow' : 'snow';
  if (code === 85 || code === 86) return 'snowShowers';
  if (code >= 95 && code <= 99) return 'thunder';
  return 'unknown';
}

export function readWeather(d) {
  need(d?.current && Array.isArray(d.hourly?.time) && Array.isArray(d.daily?.time), 'weather');
  need(num(d.current.temperature_2m) !== null && d.hourly.time.length > 23 && d.daily.time.length, 'weather is empty');
  const c = d.current, H = d.hourly, D = d.daily;
  return {
    zone: d.timezone,
    now: { t: time(c.time, 'time'), temp: c.temperature_2m, feels: num(c.apparent_temperature), code: c.weather_code, day: c.is_day === 1, wind: num(c.wind_speed_10m), gust: num(c.wind_gusts_10m), from: num(c.wind_direction_10m) },
    hours: H.time.map((t, i) => ({ t: t * 1000, temp: num(H.temperature_2m[i]), rain: num(H.precipitation[i]), code: H.weather_code[i], day: H.is_day[i] === 1, cloud: num(H.cloud_cover[i]), wind: num(H.wind_speed_10m[i]) })).filter((x) => x.temp !== null),
    days: D.time.map((t, i) => ({ t: t * 1000, code: D.weather_code[i], low: num(D.temperature_2m_min[i]), high: num(D.temperature_2m_max[i]), rain: num(D.precipitation_sum[i]), rise: D.sunrise[i] * 1000, set: D.sunset[i] * 1000 })).filter((x) => x.low !== null && x.high !== null),
  };
}

/** The hours from now on. */
export const coming = (hours, now, n = 24) => hours.filter((x) => x.t > now - HOUR).slice(0, n);

/** What happens next, in short: rain or snow that starts or stops within `n` hours. */
export function change(hours, now) {
  const list = coming(hours, now, 24), wet = (x) => (x.rain ?? 0) >= 0.1;
  if (!list.length) return null;
  const first = list.findIndex((x) => wet(x) !== wet(list[0]));
  const snowy = (x) => ['snow', 'heavySnow', 'snowShowers'].includes(sky(x.code));
  if (first < 0) return { kind: wet(list[0]) ? 'wetAll' : 'dryAll' };
  return wet(list[0]) ? { kind: 'stops', at: list[first].t } : { kind: snowy(list[first]) ? 'snow' : 'rain', at: list[first].t };
}

/* ── Warnings (SMHI) ────────────────────────────────────────── */

// SMHI's own levels, worst first. The colours are the official ones, so they belong to the warning and not to our look.
export const LEVELS = { RED: { rank: 3, color: '#E0262B' }, ORANGE: { rank: 2, color: '#FF8A1F' }, YELLOW: { rank: 1, color: '#FFD21F' }, MESSAGE: { rank: 0, color: null } };

export function readWarnings(list) {
  need(Array.isArray(list), 'warnings');
  const out = [];
  for (const w of list) {
    need(Array.isArray(w.warningAreas), 'warning without areas');
    for (const a of w.warningAreas) {
      const level = a.warningLevel?.code;
      need(typeof level === 'string', 'warning without a level');
      const shapes = a.area?.type === 'FeatureCollection' ? a.area.features.map((f) => f.geometry) : [a.area?.geometry];
      const rings = [], lines = [];
      for (const g of shapes) {
        if (g?.type === 'Polygon') rings.push(...g.coordinates.slice(0, 1));
        else if (g?.type === 'MultiPolygon') rings.push(...g.coordinates.map((p) => p[0]));
        else if (g?.type === 'LineString') lines.push(g.coordinates);
        else if (g?.type === 'MultiLineString') lines.push(...g.coordinates);
      }
      const slim = (l) => l.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]).filter((p, i, all) => !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
      out.push({
        id: a.id, level: LEVELS[level] ? level : 'YELLOW', // a level we don't know is shown rather than hidden
        name: both(a.eventDescription ?? w.event), area: both(a.areaName), published: Date.parse(a.published) || null,
        from: Date.parse(a.approximateStart) || null, to: Date.parse(a.approximateEnd) || null,
        texts: (a.descriptions ?? []).filter((x) => ['HAPPENS', 'INCIDENT', 'AFFECT'].includes(x.title?.code)).map((x) => ({ title: both(x.title), text: both(x.text) })),
        rings: rings.map(slim), lines: lines.map(slim),
      });
    }
  }
  return out.sort((a, b) => LEVELS[b.level].rank - LEVELS[a.level].rank || a.from - b.from);
}
const both = (x) => ({ sv: x?.sv ?? x?.en ?? '', en: x?.en ?? x?.sv ?? '' });

/** Splits into the ones that touch the place (or lie within 15 km of it) and the rest. Ended ones are left out. */
export function warningsFor(list, place, now) {
  const here = [], other = [];
  for (const w of list) {
    if (w.to && w.to < now) continue;
    const close = (l) => l.some(([x, y]) => Math.abs(y - place.lat) < 0.2 && distance(place, { lat: y, lon: x }) < 15);
    (place && (w.rings.some((r) => inRing(place.lon, place.lat, r) || close(r)) || w.lines.some(close)) ? here : other).push(w);
  }
  return { here, other };
}

/* ── Alerts (VMA) ───────────────────────────────────────────── */

/** The alerts in force. Sveriges Radio's own rules: "Test" is never shown, "Exercise" is a planned test of the sirens,
    "Cancel" ends an alert and has no text, and messages about the same thing share `incidents`. */
export function readVma(d) {
  need(Array.isArray(d?.alerts), 'alerts');
  const newest = new Map();
  for (const a of d.alerts) {
    need(a?.identifier, 'alert without an id');
    if (a.status === 'Test') continue;
    const id = a.incidents || a.identifier, sent = time(a.sent, 'alert time'), info = Array.isArray(a.info) ? a.info : [], old = newest.get(id);
    if (old && old.sent > sent) continue;
    const say = (l) => (info.find((i) => i.language?.toLowerCase().startsWith(l)) ?? info[0])?.description ?? '';
    const areas = info[0]?.area ?? [], codes = areas.flatMap((x) => x.geocode ?? []).map((g) => String(g.value));
    // Municipalities are four digits and counties two; the first two always say which county. Anything else, like 00 for Sweden, counts as everywhere.
    const counties = [...new Set(codes.map((v) => v.slice(0, 2)))];
    newest.set(id, {
      id, sent, over: a.msgType === 'Cancel', updated: a.msgType === 'Update' || !!a.references, drill: a.status === 'Exercise',
      text: { sv: say('sv'), en: say('en') }, english: info.some((i) => i.language?.toLowerCase().startsWith('en')),
      areaName: areas.map((x) => x.areaDesc).filter(Boolean).join(', '),
      counties, everywhere: !codes.length || codes.some((v) => !/^\d{2}(\d{2})?$/.test(v) || !COUNTIES[v.slice(0, 2)]),
    });
  }
  return [...newest.values()].filter((a) => !a.over).sort((a, b) => a.drill - b.drill || b.sent - a.sent);
}
export const concerns = (alert, county) => alert.everywhere || alert.counties.includes(county);

/** Can "no alerts" be said? Only right after the source has answered. */
export const isFresh = (entry, now, max) => !!entry?.data && !entry.error && now - entry.at < max;

export function readNews(list) {
  need(Array.isArray(list), 'news');
  return list.filter((x) => x.headline).map((x) => ({ id: x.identifier, title: x.headline, text: x.preamble ?? '', at: Date.parse(x.updated || x.published) || null, url: safeLink(x.web, 'krisinformation.se') }));
}

const NOISE = /^(sammanfattning|övrigt|trafikkontroll|kontroll|information)/i;
export function readPolice(list) {
  need(Array.isArray(list), 'police');
  return list.filter((x) => !NOISE.test(x.type ?? '')).map((x) => ({
    id: x.id, type: x.type, town: String(x.name ?? '').split(', ').at(-1),
    at: Date.parse(String(x.datetime).replace(/^(\S+) (\d):/, '$1 0$2:').replace(/ ([+-]\d\d:\d\d)$/, '$1').replace(' ', 'T')) || null,
    url: safeLink(`https://polisen.se${x.url}`, 'polisen.se'),
  }));
}
/** Only links to the source itself. */
function safeLink(url, host) {
  try { const u = new URL(url); return u.protocol === 'https:' && (u.hostname === host || u.hostname.endsWith(`.${host}`)) ? u.href : `https://${host}`; } catch { return `https://${host}`; }
}

/* ── Northern lights ────────────────────────────────────────── */

/** How high the sun stands, in degrees. Good to a few tenths. */
export function sunHeight(t, { lat, lon }) {
  const d = t / 864e5 - 10957.5;                                    // days since noon on 1 January 2000
  const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const hour = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD - ra;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(hour)) / RAD;
}

/** Distance to the magnetic equator, which decides how often the lights are seen. Dipole of 2025, adjusted for Europe. */
export function magneticLatitude({ lat, lon }) {
  const m = Math.asin(Math.sin(lat * RAD) * Math.sin(80.8 * RAD) + Math.cos(lat * RAD) * Math.cos(80.8 * RAD) * Math.cos((lon + 72.8) * RAD)) / RAD;
  return lon > -15 && lon < 45 && m > 40 ? m - Math.max(0, 1.7 - Math.max(0, m - 58) * 0.1) : m;
}
/** Where the oval's edge lies for an activity (NOAA's table, as a line). */
export const ovalEdge = (kp) => 66.5 - 2.05 * kp;
/** The activity where a place starts to have a fair chance. */
export const neededKp = (place) => Math.max(0, (66.5 - Math.abs(magneticLatitude(place)) - 1.2) / 2.05);

export function readKp(list) {
  need(Array.isArray(list) && list.length > 8, 'activity');
  const out = list.map((x) => ({ t: time(`${x.time_tag}Z`, 'activity time'), kp: Number(x.kp) }));
  need(out.every((x) => x.kp >= 0 && x.kp <= 9), 'activity values');
  return out;
}
export function kpAt(list, t) {
  const x = list.findLast((k) => k.t <= t);
  return x && t - x.t < 6.5 * HOUR ? x.kp : null;
}

/** 0 none, 1 small, 2 fair, 3 good: how well the activity reaches the place. */
export function reach(kp, place) {
  const m = Math.abs(magneticLatitude(place)) - ovalEdge(kp);
  return m >= 2.5 ? 3 : m >= -1.2 ? 2 : m >= -3.5 ? 1 : 0;
}

/** Tonight, hour by hour: the first dark stretch from now on. */
export function auroraNight(kps, hours, place, now) {
  const start = Math.floor(now / HOUR) * HOUR, dark = (t) => sunHeight(t + HOUR / 2, place) < -8;
  let night = [];
  for (let i = 0; i < 48; i++) {
    const t = start + i * HOUR;
    if (dark(t)) { night.push(t); if (night.length >= 24) break; } else if (night.length > 1) break; else night = [];
  }
  if (!night.length || night[0] > now + 24 * HOUR) return { dark: false, hours: [], level: 0, activity: 0 };
  const list = night.map((t) => {
    const kp = kpAt(kps, t), cloud = hours?.find((x) => x.t === t)?.cloud ?? null, activity = kp === null ? null : reach(kp, place);
    const cap = cloud === null ? 3 : cloud >= 90 ? 0 : cloud >= 70 ? 1 : cloud >= 40 ? 2 : 3;
    return { t, kp, cloud, activity, level: activity === null ? null : Math.min(activity, cap) };
  });
  const known = list.filter((x) => x.level !== null);
  if (!known.length) return { dark: true, hours: list, level: null, activity: null };
  const activity = Math.max(...known.map((x) => x.activity)), top = Math.max(...known.map((x) => x.level));
  // The longest stretch at this level or better.
  const stretch = (level) => {
    let best = null, run = null;
    for (const x of list) { if (x.level >= level) { run = { from: run?.from ?? x.t, to: x.t + HOUR }; if (!best || run.to - run.from > best.to - best.from) best = run; } else run = null; }
    return best;
  };
  // A chance counts when it lasts two hours. A single good hour is a small chance.
  let level = top; while (level > 1 && list.length > 1 && stretch(level).to - stretch(level).from < 2 * HOUR) level--;
  const best = stretch(level);
  const clouds = known.some((x) => x.cloud !== null) ? Math.round(known.reduce((a, x) => a + (x.cloud ?? 0), 0) / known.length) : null;
  return { dark: true, hours: list, level, activity, best: level ? best : null, allNight: !!best && best.to - best.from >= list.length * HOUR - 1, clouds, cloudy: activity > level };
}

/** NOAA's picture of the oval: a value for each whole degree, kept for latitudes 40 and up on both sides. */
export function readOval(d) {
  need(Array.isArray(d?.coordinates) && d.coordinates.length > 60000, 'oval');
  const grid = new Uint8Array(360 * 181);
  for (const [lon, lat, v] of d.coordinates) grid[(lat + 90) * 360 + (lon % 360)] = Math.max(0, Math.min(100, v));
  return { grid, for: time(d['Forecast Time'], 'oval time') };
}

/* ── Planes ─────────────────────────────────────────────────── */

export function readPlanes(d) {
  const list = d?.ac ?? d?.aircraft;
  need(Array.isArray(list), 'planes');
  return list.filter((p) => p.hex && num(p.lat) !== null && num(p.lon) !== null && (p.seen_pos ?? 0) < 60).map((p) => ({
    id: p.hex, call: String(p.flight ?? '').trim(), reg: p.r ?? '', type: p.t ?? '', model: p.desc ?? '', lat: p.lat, lon: p.lon, age: num(p.seen_pos) ?? 0,
    ground: p.alt_baro === 'ground', height: num(p.alt_baro) !== null ? p.alt_baro * 0.3048 : num(p.alt_geom) !== null ? p.alt_geom * 0.3048 : null,
    speed: num(p.gs) !== null ? p.gs * 1.852 : null, track: num(p.track) ?? num(p.true_heading), climb: num(p.baro_rate) ?? num(p.geom_rate) ?? 0, heli: p.category === 'A7',
  }));
}
/** Where a plane has got to after `ms`, if it goes on as before. At most a minute ahead. */
export function ahead(p, ms) {
  if (p.ground || p.track === null || !p.speed) return p;
  const km = p.speed * Math.min(60e3, Math.max(0, ms) + p.age * 1000) / HOUR;
  return { ...p, lat: p.lat + km * Math.cos(p.track * RAD) / 111.2, lon: p.lon + km * Math.sin(p.track * RAD) / (111.2 * Math.cos(p.lat * RAD)) };
}
export function readRoute(d) {
  need(Array.isArray(d?._airports), 'route');
  const a = d._airports.map((x) => ({ code: x.iata || x.icao, town: x.location || x.name }));
  return a.length > 1 ? { from: a[0], to: a.at(-1), via: a.slice(1, -1) } : null;
}
/** "AIRBUS A-320neo" to "Airbus A-320neo". */
export const niceModel = (s) => s.replace(/\b[A-ZÅÄÖ]{4,}\b/g, (w) => w[0] + w.slice(1).toLowerCase());
