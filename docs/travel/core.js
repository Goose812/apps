// Reads the answers from Transitous and makes the links to other sites. No screens and no fetching, so it can be tested.

/** Date and time in a place's own time zone, as a moment: ('2027-01-14', '08:00', 'Europe/Stockholm'). */
export function moment(date, time, tz) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const offset = (at) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(at).map((x) => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - Math.floor(at / 60000) * 60000;
  };
  const first = wall - offset(wall);
  return new Date(wall - offset(first)); // twice: the clocks may change in between
}
/** The other way: { date, time } as the clock shows it there. */
export function clock(at, tz) {
  const s = new Date(at).toLocaleString('sv-SE', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00Z`) + n * 864e5).toISOString().slice(0, 10);

export function km(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2), y = Math.sin((b.lon - a.lon) * r / 2);
  return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a.lat * r) * Math.cos(b.lat * r) * y * y));
}

/* ── Places ─────────────────────────────────────────────────── */

const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const RAIL = /RAIL|LONG_DISTANCE|COACH/;

/** Search answers as { name, area, stop, id, lat, lon, tz, country }. A town's big station comes before the town itself, because its centre can mean one more local bus. */
export function readPlaces(list, text) {
  const seen = new Set(), q = fold(text.trim()), out = [];
  for (const x of list) {
    const areas = x.areas ?? [], area = [areas.find((a) => a.default)?.name, areas.find((a) => a.adminLevel === 2)?.name].filter((a) => a && a !== x.name);
    const p = { name: x.name, area: [...new Set(area)].join(', '), stop: x.type === 'STOP', id: x.id ?? '', lat: x.lat, lon: x.lon, tz: x.tz, country: x.country ?? '' };
    const key = `${p.name}|${p.area}|${p.stop}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ p, big: p.stop && fold(p.name).startsWith(q) && (x.modes ?? []).some((m) => RAIL.test(m)) && (x.importance ?? 0) > 0.001 });
  }
  const town = out[0] && !out[0].p.stop ? out[0].p : null; // only the station in the town that was found first
  return [...out.filter((o) => o.big && (!town || km(town, o.p) < 15)), ...out.filter((o) => !(o.big && (!town || km(town, o.p) < 15)))].map((o) => o.p).slice(0, 7);
}

/* ── Trips ──────────────────────────────────────────────────── */

const SHORT = { 'Storstockholms Lokaltrafik': 'SL', 'FlixBus-eu': 'FlixBus', 'FlixTrain-eu': 'FlixTrain', 'Berliner Verkehrsbetriebe': 'BVG' };
const kindOf = (mode) => (mode === 'WALK' ? 'walk' : /COACH|BUS/.test(mode) ? 'bus' : /TRAM/.test(mode) ? 'tram' : /SUBWAY/.test(mode) ? 'metro' : /FERRY/.test(mode) ? 'boat' : /AIRPLANE/.test(mode) ? 'plane' : /RAIL|LONG_DISTANCE|SUBURBAN/.test(mode) ? 'train' : 'other');
const minutes = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 60000);
const web = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };

/** ends: is the start, and the goal, a stop? Then a minute's walk inside the station isn't part of the trip. */
export function readTrip(it, ends = []) {
  const legs = it.legs.map((l) => ({
    kind: kindOf(l.mode), who: SHORT[l.agencyName] ?? l.agencyName ?? '', line: (l.displayName || l.routeShortName || '').replace(/^Flix(Bus|Train) /, ''), url: web(l.agencyUrl), towards: l.headsign ?? '',
    from: l.from.name, to: l.to.name, fromTz: l.from.tz, toTz: l.to.tz, start: l.startTime, end: l.endTime, track: l.from.track ?? '',
    live: !!l.realTime, late: l.realTime ? minutes(l.scheduledStartTime, l.startTime) : 0, cancelled: !!l.cancelled, min: minutes(l.startTime, l.endTime),
  })).filter((l) => l.kind !== 'walk' || l.min > 0);
  const short = (l) => l?.kind === 'walk' && l.min <= 5 && legs.length > 1;
  if (ends[0] && short(legs[0])) legs.shift();
  if (ends[1] && short(legs.at(-1))) legs.pop();
  const rides = legs.filter((l) => l.kind !== 'walk');
  const start = legs[0]?.start ?? it.startTime, end = legs.at(-1)?.end ?? it.endTime;
  return { start, end, min: minutes(start, end), changes: Math.max(0, rides.length - 1), legs, rides,
    key: rides.map((l) => `${l.kind}${l.start}${l.end}`).join('|') };
}

/** Several answers as one list in time order. The same train can come from two countries' timetables. */
export function mergeTrips(...lists) {
  const seen = new Map();
  for (const t of lists.flat()) if (t.rides.length && !seen.has(t.key)) seen.set(t.key, t);
  // The same long rides with many ways to reach them are one trip: the quickest, where a change counts as 15 minutes.
  const main = new Map(), cost = (t) => t.min + 15 * t.changes;
  for (const t of seen.values()) {
    const long = t.rides.filter((l) => l.min > 90), key = long.reduce((n, l) => n + l.min, 0) > 0.6 * t.min ? long.map((l) => `${l.who}${l.line}${l.end}`).join('|') : t.key, had = main.get(key);
    if (!had || cost(t) < cost(had)) main.set(key, t);
  }
  return [...main.values()].sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.min - b.min);
}

/* ── Links onward ───────────────────────────────────────────── */

const enc = encodeURIComponent;
/** SJ writes "Lund Central" where the timetable has "Lund Centralstation". Other names are the same: "Alvesta station". */
export const sjName = (s) => s.replace(/ Centralstation$/, ' Central');

/** Where to buy each part: one link per company. fill: what is filled in on the page that opens. */
export function sellers(trip) {
  const out = new Map();
  for (const l of trip.rides) {
    const had = out.get(l.who);
    if (had) had.last = l; else out.set(l.who, { who: l.who, first: l, last: l });
  }
  return [...out.values()].map(({ who, first, last }) => {
    const { date } = clock(first.start, first.fromTz);
    if (who === 'SJ') return { who, fill: 'trip', url: `https://www.sj.se/sok-resa/valj-resa/${enc(sjName(first.from))}/${enc(sjName(last.to))}/${date}` };
    if (who === 'FlixBus') return { who, fill: 'date', url: `https://shop.flixbus.se/search?rideDate=${date.split('-').reverse().join('.')}&adult=1` };
    return { who, fill: '', url: first.url };
  }).filter((s) => s.url);
}

const robotStop = (p, id, xy) => {
  const stop = /^se-Trafiklab_(74\d{7})$/.exec(p.id ?? '');
  return stop ? `${id}=${stop[1]}` : `${xy}=${enc(`A=16@X=${Math.round(p.lon * 1e6)}@Y=${Math.round(p.lat * 1e6)}@O=${p.name.replace(/@/g, ' ')}`)}`;
};
export const resrobot = (from, to, date, time, arrive) => `https://reseplanerare.resrobot.se/bin/query.exe/sn?&${robotStop(from, 'S', 'SID')}&${robotStop(to, 'Z', 'ZID')}&date=${date}&time=${time}${arrive ? '&timesel=arrive' : ''}&start=1`;
export const googleMaps = (from, to) => `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lon}&destination=${to.lat},${to.lon}&travelmode=transit`;

/** Airports to choose from: the nearest large one first, then others close by. */
export function airportsNear(p, airports) {
  const all = airports.map((a) => ({ ...a, km: km(p, a) })).filter((a) => a.km < 150).sort((a, b) => a.km - b.km);
  const near = all.filter((a) => a.km < 100), first = near.find((a) => a.big) ?? all[0];
  return first ? [first, ...near.filter((a) => a !== first)].slice(0, 5) : [];
}

export function flightLinks(a, b, date, lang) {
  const sv = lang === 'sv', day = date.replaceAll('-', '');
  return {
    compare: [
      ['Google Flights', `https://www.google.com/travel/flights?q=${enc(`Flights from ${a} to ${b} on ${date} oneway`)}&curr=SEK&hl=${sv ? 'sv' : 'en'}`],
      ['Skyscanner', `https://www.skyscanner.se/transport/flights/${a.toLowerCase()}/${b.toLowerCase()}/${day.slice(2)}/?locale=${sv ? 'sv-SE' : 'en-GB'}&currency=SEK&market=SE`],
    ],
    airlines: [
      ['Ryanair', `https://www.ryanair.com/${sv ? 'se/sv' : 'gb/en'}/trip/flights/select?adults=1&teens=0&children=0&infants=0&dateOut=${date}&dateIn=&isReturn=false&originIata=${a}&destinationIata=${b}`],
      ['SAS', `https://www.sas.se/book/flights?search=OW_${a}-${b}-${day}_a1c0i0y0&view=upsell&bookingFlow=revenue`],
      ['Norwegian', `https://www.norwegian.com/se/lagpriskalender/?D_City=${a}&A_City=${b}&TripType=1&D_Day=${day.slice(6)}&D_Month=${day.slice(0, 6)}&D_SelectedDay=${day.slice(6)}&AdultCount=1&CurrencyCode=SEK`],
      ['Wizz Air', `https://www.wizzair.com/${sv ? 'sv-se' : 'en-gb'}/booking/select-flight/${a}/${b}/${date}/null/1/0/0/null`],
    ],
  };
}
