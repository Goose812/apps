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
    hours: H.time.map((t, i) => ({ t: t * 1000, temp: num(H.temperature_2m[i]), rain: num(H.precipitation[i]), code: H.weather_code[i], day: H.is_day[i] === 1, cloud: num(H.cloud_cover[i]), wind: num(H.wind_speed_10m[i]), dew: num(H.dew_point_2m?.[i]), ground: num(H.soil_temperature_0cm?.[i]), snow: num(H.snow_depth?.[i]) })).filter((x) => x.temp !== null),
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

/** The first stretch of the coming day when roads may be slippery: freezing rain, wet or snow around zero, water that freezes, or frost.
    Our own estimate, and a cautious one. Null when nothing points to it. */
export function slippery(hours, now) {
  const all = hours.filter((x) => x.t > now - 7 * HOUR).slice(0, 31), wet = (x) => (x.rain ?? 0) >= 0.1; let run = null;
  for (const [i, x] of all.entries()) {
    if (x.t <= now - HOUR) continue;
    const cold = x.temp <= 0.5 || (x.ground !== null && x.ground <= 0), before = all.slice(Math.max(0, i - 6), i);
    const bad = sky(x.code) === 'ice' || (wet(x) && x.temp <= 1) || (cold && before.some((o) => wet(o) && o.temp > -1)) || (x.ground !== null && x.dew !== null && x.ground < -0.5 && x.dew > x.ground && x.temp < 2);
    if (bad) { run ??= { from: x.t }; run.to = x.t + HOUR; } else if (run) break;
  }
  return run;
}

/* ── Air, pollen and sun ────────────────────────────────────── */

const POLLEN = ['alder', 'birch', 'grass', 'mugwort', 'ragweed'];
export function readAir(d) {
  need(Array.isArray(d?.hourly?.time) && d.hourly.time.length > 23, 'air');
  const H = d.hourly;
  return H.time.map((t, i) => ({ t: t * 1000, air: num(H.european_aqi?.[i]), uv: num(H.uv_index?.[i]), pollen: Object.fromEntries(POLLEN.map((k) => [k, num(H[`${k}_pollen`]?.[i])])) }));
}
/** The European air quality index in its own steps: 0 good, fair, moderate, poor, very poor, 5 extremely poor. */
export const airLevel = (v) => [20, 40, 60, 80, 100].filter((x) => v > x).length;
/** 0 none, 1 low, 2 moderate, 3 high, 4 very high: the limits Swedish pollen reports use, for a day's mean. */
export const pollenLevel = (kind, v) => (v < 1 ? 0 : v <= 10 ? 1 : v <= (kind === 'grass' || kind === 'mugwort' || kind === 'ragweed' ? 30 : 100) ? 2 : v <= (kind === 'grass' || kind === 'mugwort' || kind === 'ragweed' ? 100 : 1000) ? 3 : 4);
/** 0 low (nothing needed), 1 moderate, 2 high, 3 very high: WHO's steps. */
export const uvLevel = (v) => [3, 6, 8].filter((x) => Math.round(v) >= x).length;
/** The coming day: the air now, the strongest sun and each pollen's mean. */
export function airToday(list, now) {
  const next = coming(list, now, 24); if (!next.length) return null;
  const mean = (k) => { const v = next.map((x) => x.pollen[k]).filter((x) => x !== null); return v.length > 11 ? v.reduce((a, b) => a + b) / v.length : null; };
  const uv = next.reduce((a, x) => (x.uv !== null && (!a || x.uv > a.uv) ? x : a), null);
  return { air: next[0].air, uv: uv && { v: uv.uv, t: uv.t }, pollen: POLLEN.map((k) => ({ kind: k, v: mean(k) })).filter((x) => x.v !== null).map((x) => ({ ...x, level: pollenLevel(x.kind, x.v) })).filter((x) => x.level > 0).sort((a, b) => b.level - a.level || b.v - a.v) };
}

/* ── Fire in the woods ──────────────────────────────────────── */

/** SMHI's forecast, day by day: 1 very small to 5 very large, 6 extremely large (5E). Outside the season there is none. */
export function readFire(d) {
  need(Array.isArray(d?.timeSeries), 'fire risk');
  return d.timeSeries.map((x) => ({ t: time(x.validTime, 'fire time'), level: x.parameters?.find((p) => p.name === 'fwiindex')?.values?.[0] })).filter((x) => { need(typeof x.level === 'number', 'fire level'); return x.level >= 1 && x.level <= 6; });
}
/** Is there a ban on fires? `none` only when the answer plainly says so; anything else is shown with the authority's own words. */
export function readBan(d) {
  const b = d?.fireProhibition; need(typeof b?.status === 'string' && b.status, 'fire ban');
  return { none: b.statusCode === 2 && /^inget/i.test(b.status), status: b.status, text: b.statusMessage ?? '', by: b.authority ?? '', url: /^https:\/\/([\w-]+\.)+se\//.test(b.url ?? '') ? b.url : null };
}

/* ── Electricity ────────────────────────────────────────────── */

/** Which of Sweden's four price areas a place is probably in. The borders follow the grid and not the counties, so this is a guess that can be changed. */
export function powerArea({ county, lat }) {
  if (!county) return null;
  if (county === '25' || (county === '24' && lat > 64.6)) return 'SE1';
  if (['24', '23', '22'].includes(county) || (county === '21' && lat > 61.05)) return 'SE2';
  if (['12', '10', '07'].includes(county) || (county === '08' && lat < 57) || (county === '13' && lat < 56.8)) return 'SE4';
  return 'SE3';
}
/** Öre for a kilowatt hour, hour by hour (the source has quarters). */
export function readPower(list) {
  need(Array.isArray(list) && list.length > 20, 'prices');
  const hours = new Map();
  for (const x of list) { need(num(x.SEK_per_kWh) !== null, 'price'); const t = Math.floor(time(x.time_start, 'price time') / HOUR) * HOUR; hours.set(t, [...(hours.get(t) ?? []), x.SEK_per_kWh * 100]); }
  return [...hours].map(([t, v]) => ({ t, ore: v.reduce((a, b) => a + b) / v.length }));
}
/** The cheapest stretch of `n` hours from now on. */
export function cheapest(hours, now, n = 3) {
  const list = hours.filter((x) => x.t > now - HOUR); let best = null;
  for (let i = 0; i + n <= list.length; i++) { if (list[i + n - 1].t - list[i].t !== (n - 1) * HOUR) continue; const ore = list.slice(i, i + n).reduce((a, x) => a + x.ore, 0) / n; if (!best || ore < best.ore) best = { from: list[i].t, to: list[i].t + n * HOUR, ore }; }
  return best;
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

/* ── Rain radar (SMHI) ──────────────────────────────────────── */

export const RADAR = { url: 'https://opendata-download-radar.smhi.se/api/version/latest/area/sweden/product/comp', w: 471, h: 887, x: 126648, y: 7771253, step: 2014.958 };
/** When the newest picture was taken. */
export function readRadar(d) {
  const f = d?.lastFiles?.find((x) => x.formats?.some((o) => o.key === 'png')); need(/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(f?.valid ?? ''), 'radar');
  return time(`${f.valid.replace(' ', 'T')}Z`, 'radar time');
}
export function radarUrl(t) { const [y, m, d, h, i] = new Date(t).toISOString().split(/[-T:]/); return `${RADAR.url}/${y}/${m}/${d}/radar_${y.slice(2)}${m}${d}${h}${i}.png`; }
/** One dot of the picture: 0 nothing, 1 very light rain to 5 very heavy, -1 no radar there. The colours were compared with SMHI's own values. */
export function radarLevel(r, g, b, a) {
  if (a > 0 && a < 30 && r === 0) return -1;      // SMHI darkens what the radars don't reach
  if (a < 255 || (r === g && g === b)) return 0;  // dry, the logo, or echoes too weak to be rain
  if (b === 255 && r === 0) return 1;
  if (r === 0 && b === 0) return 2;
  if ((r === 10 && b === 10) || (r === 255 && b === 15 && g > 200)) return 3;
  return r === 255 && b === 0 && g >= 120 ? 4 : 5;
}
/** A place in SWEREF 99 TM, the flat map the picture is drawn on: [east, north] in metres. */
export function sweref(lat, lon) {
  const e2 = 0.00669438002290, n = 0.00167922039463, A = 6367449.14577, f = lat * RAD, s = Math.sin(f), e = Math.sqrt(e2);
  const q = Math.asinh(Math.tan(f)) - e * Math.atanh(e * s), l = (lon - 15) * RAD, x = Math.atan2(Math.sinh(q), Math.cos(l)), y = Math.atanh(Math.sin(l) / Math.cosh(q));
  const b = [n / 2 - 2 / 3 * n * n, 13 / 48 * n * n]; let N = x, E = y;
  b.forEach((v, i) => { const k = 2 * (i + 1); N += v * Math.sin(k * x) * Math.cosh(k * y); E += v * Math.cos(k * x) * Math.sinh(k * y); });
  return [500000 + 0.9996 * A * E, 0.9996 * A * N];
}

/* ── Ships, earthquakes and bathing places ──────────────────── */

export function readShips(d) {
  need(Array.isArray(d?.features), 'ships');
  const now = time(d.dataUpdatedTime, 'ship time');
  return d.features.filter((x) => num(x.geometry?.coordinates?.[1]) !== null && now - (x.properties.timestampExternal ?? 0) < 20 * 60e3).map(({ mmsi, geometry: { coordinates: [lon, lat] }, properties: p }) => ({
    id: String(mmsi), lat, lon, at: p.timestampExternal, speed: p.sog < 102 ? p.sog * 1.852 : null, track: p.heading < 360 ? p.heading : p.cog < 360 ? p.cog : null, still: p.navStat === 1 || p.navStat === 5 || !(p.sog >= 0.5),
  }));
}
const shipKind = (t) => (t === 30 ? 'fishing' : t === 50 ? 'pilot' : t === 51 ? 'rescue' : [31, 32, 52].includes(t) ? 'tug' : t === 36 || t === 37 ? 'pleasure' : t >= 40 && t < 50 ? 'fast' : t >= 60 && t < 70 ? 'passenger' : t >= 70 && t < 80 ? 'cargo' : t >= 80 && t < 90 ? 'tanker' : 'ship');
export function readShip(d) {
  need(d?.mmsi, 'ship');
  return { name: niceModel(String(d.name ?? '').trim()), kind: shipKind(d.shipType), to: String(d.destination ?? '').replace(/[^\p{L}\p{N} .>/-]/gu, '').trim(), long: (d.referencePointA ?? 0) + (d.referencePointB ?? 0) };
}
export function readQuakes(d) {
  need(Array.isArray(d?.features), 'earthquakes');
  return d.features.filter((x) => x.properties?.type === 'earthquake' && num(x.properties.mag) !== null && num(x.geometry?.coordinates?.[1]) !== null)
    .map(({ id, properties: p, geometry: { coordinates: [lon, lat, deep] } }) => ({ id, lat, lon, deep: num(deep), size: p.mag, where: String(p.place ?? ''), t: p.time, url: safeLink(p.url, 'earthquake.usgs.gov') }));
}
/** One bathing place: advice against bathing, the last sample, and the water's temperature now when there is a forecast. */
/* ── Nature, rockets and the sea ────────────────────────────── */

const PHOTOS = 'inaturalist-open-data.s3.amazonaws.com', LICENSES = { cc0: ['CC0', 'publicdomain/zero/1.0'], 'cc-by': ['CC BY', 'licenses/by/4.0'], 'cc-by-nc': ['CC BY-NC', 'licenses/by-nc/4.0'] };
/** What people have found, the newest of each kind. Without people, unknown finds, hidden places and pictures that may not be shown. */
export function readNature(d) {
  need(Array.isArray(d?.results), 'finds');
  const seen = new Set(), out = [];
  for (const x of d.results) {
    const [lat, lon] = String(x.location ?? '').split(',').map(Number), photo = x.photos?.find((p) => LICENSES[p.license_code] && String(p.url).startsWith(`https://${PHOTOS}/`)), t = Date.parse(x.time_observed_at ?? x.observed_on);
    if (!photo || !x.taxon?.name || x.taxon.name === 'Homo sapiens' || x.obscured || !x.location || !Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(t) || seen.has(x.taxon.id)) continue;
    seen.add(x.taxon.id); const [name, path] = LICENSES[photo.license_code];
    out.push({ id: x.id, lat, lon, t, exact: !!x.time_observed_at, kind: x.taxon.iconic_taxon_name ?? '', name: x.taxon.preferred_common_name ?? '', latin: x.taxon.name, sure: x.quality_grade === 'research', by: x.user?.name || x.user?.login || '', photo: photo.url, license: { name, url: `https://creativecommons.org/${path}/` }, url: safeLink(`https://www.inaturalist.org/observations/${x.id}`, 'www.inaturalist.org') });
  }
  return out;
}
/** The same picture in another size: square 75, small 240, medium 500. */
export const naturePhoto = (url, size) => url.replace(/\/square\./, `/${size}.`);

const GOAL = { Communications: 'communications', 'Earth Science': 'earth', Navigation: 'navigation', 'Government/Top Secret': 'secret', 'Human Exploration': 'people', Resupply: 'supplies', 'Robotic Exploration': 'explore', 'Lunar Exploration': 'moon', 'Planetary Science': 'explore', Astrophysics: 'science', Heliophysics: 'science', 'Test Flight': 'test' };
/** Coming launches, soonest first. `exact`: how well the time is known. `near`: well enough for a countdown. */
export function readRockets(d) {
  need(Array.isArray(d?.results), 'rockets');
  return d.results.filter((x) => Number.isFinite(Date.parse(x.net)) && x.status?.id !== 3 && x.status?.id !== 4 && x.status?.id !== 7).map((x) => {
    const p = x.net_precision?.id, exact = p === 0 || p === 1 ? 'minute' : p === 2 ? 'hour' : p === 5 ? 'day' : p === 7 ? 'month' : 'unknown', lat = num(Number(x.pad?.latitude ?? NaN)), lon = num(Number(x.pad?.longitude ?? NaN)), [rocket, mission] = String(x.name ?? '').split(' | ');
    return { id: String(x.id), t: Date.parse(x.net), exact, near: exact === 'minute', state: { 1: 'go', 5: 'hold', 6: 'flying', 9: 'flying' }[x.status?.id] ?? 'maybe', rocket: x.rocket?.configuration?.name || rocket, mission: x.mission?.name || mission || '', kind: GOAL[x.mission?.type] ?? '', by: x.launch_service_provider?.name ?? '', where: x.pad?.location?.name ?? '', lat: lon === null ? null : lat, lon };
  }).sort((a, b) => a.t - b.t);
}

/** Water and waves in the nearest sea, or { none: true } where there isn't any. */
export function readSea(d) {
  need(Array.isArray(d?.hourly?.time) && Array.isArray(d.hourly.sea_surface_temperature) && num(d.latitude) !== null, 'sea');
  const H = d.hourly, hours = H.time.map((t, i) => ({ t: t * 1000, temp: num(H.sea_surface_temperature[i]), wave: num(H.wave_height?.[i]), dir: num(H.wave_direction?.[i]) }));
  return hours.some((x) => x.temp !== null) ? { lat: d.latitude, lon: d.longitude, hours } : { none: true };
}
export function seaNow(sea, now) {
  const next = sea.none ? [] : coming(sea.hours, now, 24), first = next[0]; if (!first || first.temp === null) return null;
  const waves = next.filter((x) => x.wave !== null), top = waves.length ? waves.reduce((a, b) => (b.wave > a.wave ? b : a)) : null;
  return { temp: first.temp, wave: first.wave, dir: first.dir, top: top && first.wave !== null && top.wave >= first.wave + 0.3 ? top : null };
}

/* ── Lightning, volcanoes and pollen ────────────────────────── */

/** Every flash is a line: lat lon seconds. An answer without any says so itself. */
export function readLightning(xml) {
  need(typeof xml === 'string' && xml.includes('<wfs:FeatureCollection') && xml.includes('numberReturned="'), 'lightning');
  if (xml.includes('numberReturned="0"')) return [];
  const list = /<gmlcov:positions>([\s\S]*?)<\/gmlcov:positions>/.exec(xml); need(list, 'lightning');
  return list[1].trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number)).filter((x) => x.length === 3 && x.every(Number.isFinite)).map(([lat, lon, t]) => ({ lat, lon, t: t * 1000 }));
}
export function readVolcanoes(d) {
  need(Array.isArray(d?.events), 'volcanoes');
  return d.events.filter((x) => !x.closed && x.geometry?.length).map((x) => {
    const g = x.geometry.at(-1), [lon, lat] = g.coordinates ?? [], [name, ...where] = String(x.title ?? '').split(', '), own = x.sources?.find((s) => s.id === 'SIVolcano')?.url;
    return { id: x.id, lat: num(lat), lon: num(lon), t: Date.parse(g.date), name: name.replace(/ Volcano$/, ''), where: where.join(', '), url: own ? safeLink(own.replace(/^http:/, 'https:'), 'volcano.si.edu') : 'https://eonet.gsfc.nasa.gov/' };
  }).filter((x) => x.lat !== null && x.lon !== null && Number.isFinite(x.t));
}

// Pollenrapporten's stations and kinds: the last part of their ids. Their forecasts may only be shown as they are (CC BY-ND).
const STATIONS = [['2a2a2a303a32', 'Stockholm', 59.366, 18.06], ['2a2a2a303a33', 'Borlänge', 60.487, 15.407], ['2a2a2a303a34', 'Forshaga', 59.534, 13.482], ['2a2a2a303a35', 'Gävle', 60.667, 17.113], ['2a2a2a303a36', 'Jönköping', 57.766, 14.194], ['2a2a2a303a37', 'Visby', 57.614, 18.282], ['2a2a2a303a30', 'Malmö', 55.585, 13.004], ['2a2a303a3130', 'Hässleholm', 56.16, 13.776], ['2a2a303a3131', 'Bräkne-Hoby', 56.225, 15.123], ['2a2a303a3132', 'Kristianstad', 56.03, 14.174], ['2a2a303a3133', 'Nässjö', 57.656, 14.698], ['2a2a303a3134', 'Eskilstuna', 59.363, 16.535],
  ['2a2a303a3135', 'Norrköping', 58.563, 16.178], ['2a2a303a3136', 'Skövde', 58.425, 13.85], ['2a2a303a3137', 'Sundsvall', 62.523, 17.44], ['2a2a303a3138', 'Umeå', 63.822, 20.305], ['2a2a303a3139', 'Västervik', 57.756, 16.635], ['2a2a303a3230', 'Östersund', 63.184, 14.633], ['2a2a303a3231', 'Piteå', 65.319, 21.477], ['2a2a303a3232', 'Kiruna', 67.849, 20.302], ['2a2a303a3233', 'Ljusdal', 61.826, 16.104], ['2a2a2a303a38', 'Göteborg', 57.721, 12.052], ['2a303a313234', 'Storuman', 65.096, 17.117]];
const KINDS = { '2a313a323233': 'hazel', '2a313a323236': 'alder', '2a313a323239': 'pine', '2a313a323330': 'willow', '2a313a323331': 'elm', '2a313a323332': 'birch', '2a313a323335': 'beech', '2a313a323337': 'oak', '2a313a323338': 'spruce', '2a313a323433': 'grass', '2a313a323530': 'mugwort', '2a313a323533': 'ragweed' };
/** The nearest station: { id, name }. */
export function pollenStation(place) { const [id, name] = STATIONS.reduce((a, s) => (distance(place, { lat: s[2], lon: s[3] }) < distance(place, { lat: a[2], lon: a[3] }) ? s : a)); return { id: `2a2a2a2a-2a2a-4a2a-aa2a-${id}`, name }; }
export function readPollen(d) {
  need(Array.isArray(d?.items), 'pollen');
  return d.items.map((x) => ({ from: String(x.startDate).slice(0, 10), to: String(x.endDate).slice(0, 10), text: x.text ?? '', over: !!x.isEndOfSeason, levels: (x.levelSeries ?? []).map((l) => ({ day: String(l.time).slice(0, 10), kind: KINDS[String(l.pollenId).slice(-12)], level: num(l.level) })).filter((l) => l.kind && l.level !== null) }));
}
/** The forecast for a day in Sweden (2026-05-11), or null when there isn't one: that never means that there is no pollen. */
export function pollenOn(list, day) {
  const x = list.find((f) => !f.over && f.from <= day && day <= f.to); if (!x) return null;
  const levels = x.levels.filter((l) => l.day === day); return { text: x.text, known: levels.length > 0, levels: levels.filter((l) => l.level > 0).sort((a, b) => b.level - a.level) };
}

export function readBathing(d, hour) {
  need(d?.bathingWater?.id && Array.isArray(d.adviceAgainstBathing) && Array.isArray(d.results), 'bathing place');
  const last = [...d.results].filter((x) => x.takenAt).sort((a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt))[0], temps = (d.waterTemperature ?? []).map((x) => [Number(x.measHour), Number(x.waterTemp)]).filter(([h, v]) => Number.isFinite(h) && Number.isFinite(v));
  const classed = d.profile?.lastFourClassifications?.filter((x) => x.qualityClassId >= 1 && x.qualityClassId <= 4).sort((a, b) => b.year - a.year)[0], away = ([h]) => Math.min(Math.abs(h - hour), 24 - Math.abs(h - hour));
  return {
    name: d.bathingWater.name, town: d.bathingWater.municipality?.name ?? '', advice: [...d.adviceAgainstBathing, ...(d.abnormalSituations ?? [])].map((x) => ({ why: x.typeIdText ?? '', text: x.description ?? '', from: Date.parse(x.startsAt) || null })),
    water: temps.length ? temps.sort((a, b) => away(a) - away(b))[0][1] : null, quality: classed ? { text: classed.qualityClassIdText, year: classed.year } : null,
    sample: last ? { t: Date.parse(last.takenAt), text: last.sampleAssessIdText ?? '', temp: Number(last.waterTemp) || null, algae: last.algalIdText ?? '', bloom: !!last.algalIdText && !/^ingen/i.test(last.algalIdText) } : null,
  };
}

/* ── Roads, from Trafikverket ───────────────────────────────── */

const pairs = (wkt) => [...String(wkt ?? '').matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const pointOf = (wkt) => { const [p] = pairs(wkt); return p ? { lon: p[0], lat: p[1] } : null; };
/** The lines of a road, without the points that lie closer together than about 100 metres. */
const linesOf = (wkt) => (String(wkt ?? '').match(/\([^()]+\)/g) ?? []).map((part) => { const all = pairs(part), out = []; all.forEach((q, i) => { const o = out.at(-1); if (!o || i === all.length - 1 || Math.hypot((q[0] - o[0]) / 2, q[1] - o[1]) > 0.001) out.push(q); }); return out; }).filter((l) => l.length > 1);
/** The answers to a request, one list for each question. An error inside an answer with status 200 or 206 counts as no answer. */
function results(d, ...names) {
  const r = d?.RESPONSE?.RESULT; need(Array.isArray(r) && r.length === names.length, 'roads');
  return names.map((name, i) => { need(!r[i].ERROR && Array.isArray(r[i][name]), name); return r[i][name].filter((x) => !x.Deleted); });
}
function troubleKind(x) {
  const type = x.MessageTypeValue ?? '', code = x.MessageCodeValue ?? '';
  if (type === 'Accident') return 'accident';
  if (code === 'roadClosed') return 'closed';
  if (type === 'AnimalPresenceObstruction') return 'animals';
  if (/frost/i.test(code)) return 'frost';
  if (/Obstruction$/.test(type)) return 'obstacle';
  if (type === 'TransitInformation') return x.IconId === 'ferryDepartureOnSchedule' ? null : 'ferry';
  return type === 'MaintenanceWorks' || type === 'ConstructionWorks' ? 'works' : 'traffic';
}
const TROUBLE = { accident: 5, closed: 4, obstacle: 3, animals: 3, ferry: 3 };
/** What is going on along the roads: one entry for each event, led by its most serious part. Parts that are suspended are left out. */
export function readTraffic(d) {
  const [list] = results(d, 'Situation');
  return list.flatMap((s) => {
    const parts = (s.Deviation ?? []).filter((x) => x.Suspended !== true).map((x) => ({
      kind: troubleKind(x), at: pointOf(x.Geometry?.Point?.WGS84), from: Date.parse(x.StartTime) || 0, to: Date.parse(x.EndTime) || null, heavy: num(x.SeverityCode) ?? 0,
      what: x.MessageCode ?? '', road: x.RoadNumber ?? '', where: x.LocationDescriptor ?? '', text: String(x.Message ?? '').trim(), limit: x.TemporaryLimit ?? '',
    })).filter((x) => x.kind && x.at).map((x) => ({ ...x, rank: TROUBLE[x.kind] ?? (x.heavy >= 4 ? 2 : 1) }));
    return parts.length ? [{ id: String(s.Id), parts }] : [];
  });
}
/** The events that are going on now, with the most serious part that is. The heaviest come first. */
export const troubleNow = (list, now) => list.flatMap(({ id, parts }) => {
  const on = parts.filter((x) => x.from <= now && (!x.to || x.to > now)).sort((a, b) => b.rank - a.rank || b.heavy - a.heavy);
  return on.length ? [{ id, ...on[0], parts: on }] : [];
}).sort((a, b) => b.rank - a.rank || b.heavy - a.heavy);
/** Something new and serious close by, worth a line on the first screen. */
export const troubleNear = (list, place, now, km = 50) => troubleNow(list, now).filter((x) => x.rank >= 3 && (x.kind === 'accident' || now - x.from < 12 * HOUR)).map((x) => ({ ...x, km: distance(place, x.at) })).filter((x) => x.km <= km)
  .sort((a, b) => b.rank - a.rank || a.km - b.km)[0] ?? null;

/** How the roads are. `level`: 1 normal, 2 risk, 3 difficult, 4 kept as a winter road with ice and snow. */
export function readSurface(d) {
  const [list] = results(d, 'RoadCondition');
  return list.filter((x) => x.ConditionCode >= 1 && x.ConditionCode <= 4).map((x) => ({
    id: String(x.Id), level: x.ConditionCode, road: x.RoadNumber ?? '', where: x.LocationText ?? '', state: x.ConditionInfo ?? [], risks: x.Warning ?? [], at: Date.parse(x.ModifiedTime) || null, lines: linesOf(x.Geometry?.WGS84),
  })).filter((x) => x.lines.length);
}
/** Only the reports that still mean something. Trafikverket keeps them up to date from November to April; after that the last ones lie there all summer. */
export const roadSeason = (now) => { const m = new Date(now).getMonth(); return m >= 10 || m <= 3; };
export const surfaceNow = (list, now) => list.filter((x) => x.at && now - x.at < (roadSeason(now) ? 30 : 2) * 24 * HOUR);
/** Kilometres from a point to a line on the map. */
export function awayFrom({ lat, lon }, line) {
  const k = Math.cos(lat * RAD), at = ([x, y]) => [(x - lon) * k * 111.2, (y - lat) * 111.2]; let best = Infinity;
  for (let i = 1; i < line.length; i++) { const [ax, ay] = at(line[i - 1]), [bx, by] = at(line[i]), dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(ax + u * dx, ay + u * dy)); }
  return best;
}
export function readCameras(d) {
  const [list] = results(d, 'Camera');
  return list.flatMap((x) => { const at = pointOf(x.Geometry?.WGS84); return at ? [{ id: String(x.Id), name: x.Name ?? '', winter: x.Type === 'Väglagskamera', station: /^SE_STA_VVIS(\d+)$/.exec(x.CameraGroup ?? '')?.[1] ?? '', ...at }] : []; }).sort((a, b) => b.winter - a.winter);
}
/** One camera now, and what the weather station beside it measures. */
export function readCamera(d, withStation) {
  const [[c], [s]] = withStation ? results(d, 'Camera', 'WeatherMeasurepoint') : [...results(d, 'Camera'), []]; need(c, 'camera');
  const o = s?.Observation, url = safeLink(c.PhotoUrl, 'api.trafikinfo.trafikverket.se');
  return {
    text: c.Description ?? '', at: Date.parse(c.PhotoTime) || null, picture: c.Active && url ? `${url}${c.HasFullSizePhoto ? '?type=fullsize&' : '?'}t=${Date.parse(c.PhotoTime) || 0}` : null,
    station: o ? { at: Date.parse(o.Sample) || null, road: num(o.Surface?.Temperature?.Value), air: num(o.Air?.Temperature?.Value), wind: num(o.Wind?.[0]?.Speed?.Value) } : null,
  };
}

/* ── Trains, from Trafikverket ──────────────────────────────── */

export function readTrains(d) {
  const [list] = results(d, 'TrainPosition');
  return list.flatMap((x) => {
    const at = pointOf(x.Position?.WGS84), t = Date.parse(x.TimeStamp), id = x.Train?.OperationalTrainNumber; if (!at || !t || !id || x.Status?.Active === false) return [];
    return [{ id: String(id), day: String(x.Train.OperationalTrainDepartureDate ?? '').slice(0, 10), number: String(x.Train.AdvertisedTrainNumber || id), ...at, t, track: num(x.Bearing), speed: num(x.Speed) }];
  });
}
/** Where a train is by now: carried on for at most 40 seconds. `before`: its last position but one, for trains that don't tell their speed. */
export function trainAt(x, before, now) {
  const passed = before && x.t > before.t ? (x.t - before.t) / HOUR : 0, speed = x.speed ?? (passed && passed < 0.05 ? Math.min(250, distance(before, x) / passed) : 0);
  return { ...x, speed: x.speed ?? (passed ? Math.round(speed) : null), ...(speed > 3 && x.track !== null ? ahead({ ...x, speed, age: 0 }, Math.max(0, Math.min(40e3, now - x.t))) : {}) };
}
export function readStations(d) {
  const [list] = results(d, 'TrainStation');
  return Object.fromEntries(list.flatMap((x) => { const p = pointOf(x.Geometry?.WGS84); return p && x.LocationSignature ? [[x.LocationSignature, [x.AdvertisedLocationName ?? x.LocationSignature, Math.round(p.lon * 1e4) / 1e4, Math.round(p.lat * 1e4) / 1e4]]] : []; }));
}
/** A train's whole journey: { from, to, name, stops }. Each stop: `due` by the timetable, `now` as expected, `done` when it happened, for the arrival and the departure. */
export function readJourney(d, day) {
  const [all] = results(d, 'TrainAnnouncement'), list = all.filter((x) => !day || String(x.DepartureDateOTN ?? '').slice(0, 10) === day).sort((a, b) => Date.parse(a.AdvertisedTimeAtLocation) - Date.parse(b.AdvertisedTimeAtLocation) || (a.ActivityType === 'Ankomst' ? -1 : 1));
  const stops = [], ends = (l) => (l ?? []).map((x) => x.LocationName).filter(Boolean);
  for (const x of list) {
    const arrival = x.ActivityType === 'Ankomst', t = { due: Date.parse(x.AdvertisedTimeAtLocation), now: Date.parse(x.EstimatedTimeAtLocation || x.PlannedEstimatedTimeAtLocation) || null, done: Date.parse(x.TimeAtLocationWithSeconds || x.TimeAtLocation) || null };
    let s = stops.at(-1); if (!s || s.id !== x.LocationSignature) stops.push(s = { id: x.LocationSignature, arrive: null, leave: null, off: false, track: '', notes: [] });
    s[arrival ? 'arrive' : 'leave'] = t; s.off ||= !!x.Canceled; s.track = x.TrackAtLocation ?? s.track; s.notes = [...new Set([...s.notes, ...(x.Deviation ?? []).map((o) => o.Description).filter(Boolean)])];
  }
  const last = list.at(-1);
  return { stops, from: ends(last?.FromLocation), to: ends(last?.ToLocation), name: (last?.ProductInformation ?? []).map((x) => x.Description).filter(Boolean).join(' ') || last?.InformationOwner || '' };
}
/** How a journey stands: the stops left, whether the train stands at the first of them, and how many minutes late it is (null when nothing is known). */
export function journeyNow({ stops }) {
  let last = -1; stops.forEach((s, i) => { if (s.arrive?.done || s.leave?.done) last = i; });
  const here = last >= 0 && !stops[last].leave?.done && last < stops.length - 1, left = stops.slice(here ? last : last + 1), next = left.find((s) => !s.off), seen = last >= 0 ? (stops[last].leave?.done ? stops[last].leave : stops[last].arrive) : null;
  const e = here ? next?.leave : next?.arrive ?? next?.leave, late = e?.now ? e.now - e.due : seen?.done ? seen.done - seen.due : null;
  return { here, left, passed: last, late: late === null ? null : Math.floor(late / 60e3) };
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
