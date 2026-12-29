import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as core from '../docs/live/core.js';
import * as astro from '../docs/live/astro.js';
import { texts } from '../docs/live/text.js';
import { firstOf } from '../docs/live/feed.js';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const sample = (name) => read(`./live/${name}.json`);
const map = read('../docs/live/map.json');
const counties = Object.fromEntries(Object.entries(map.counties).map(([k, c]) => [k, c.area.map((l) => core.unpack(l, 100))]));
const NOW = Date.parse('2026-12-27T18:05:00Z');
const place = (lat, lon) => ({ lat, lon });
const [kiruna, umea, stockholm, malmo] = [place(67.85, 20.25), place(63.85, 20.25), place(59.35, 18.05), place(55.6, 13)];

test('a strange answer never passes for "nothing is happening"', () => {
  for (const bad of [null, undefined, {}, '', '<html>', { alerts: null }, { error: true }]) {
    assert.throws(() => core.readVma(bad)); assert.throws(() => core.readWarnings(bad)); assert.throws(() => core.readWeather(bad));
    assert.throws(() => core.readKp(bad)); assert.throws(() => core.readPlanes(bad)); assert.throws(() => core.readNews(bad)); assert.throws(() => core.readOval(bad));
  }
  assert.throws(() => core.readWarnings([{ event: {} }])); assert.deepEqual(core.readVma({ alerts: [] }), []);
});

test('alerts: real ones, planned tests and ended ones are told apart', () => {
  const list = core.readVma(sample('vma-active'));
  assert.deepEqual(list.map((a) => [a.counties[0], a.drill, a.everywhere]), [['14', false, false], ['24', false, false], ['00', true, true]]);
  assert.match(list[1].text.en, /real IPA/); assert.equal(list[0].english, false); assert.match(list[0].text.en, /^TEST - Detta/);
  assert.ok(core.concerns(list[1], '24')); assert.ok(!core.concerns(list[1], '14')); assert.ok(core.concerns(list[2], '01')); assert.ok(core.concerns(list[2], undefined));
});

test('alerts: the newest message counts, and an alert without text or place is still shown', () => {
  const base = { sent: '2026-12-27T18:00:00+01:00', status: 'Actual', msgType: 'Alert', incidents: 'A', info: null };
  const later = (x) => ({ ...base, identifier: '2', sent: '2026-12-27T18:30:00+01:00', ...x });
  const [bare] = core.readVma({ alerts: [{ ...base, identifier: '1' }] }); assert.ok(bare.everywhere); assert.equal(bare.text.sv, '');
  assert.equal(core.readVma({ alerts: [{ ...base, identifier: '1' }, later({ msgType: 'Cancel' })] }).length, 0);
  assert.equal(core.readVma({ alerts: [later({ msgType: 'Cancel' }), { ...base, identifier: '1' }] }).length, 0);
  assert.equal(core.readVma({ alerts: [{ ...base, identifier: '1' }, later({ msgType: 'Update' })] })[0].updated, true);
  assert.equal(core.readVma({ alerts: [{ ...base, identifier: '1', status: 'Something new' }] }).length, 1);
});

test('"no alerts" can only be said right after an answer', () => {
  assert.ok(core.isFresh({ data: [], at: NOW - 6e4 }, NOW, 3e5));
  assert.ok(!core.isFresh({ data: [], at: NOW - 4e5 }, NOW, 3e5)); assert.ok(!core.isFresh({ data: [], at: NOW - 1e3, error: 'down' }, NOW, 3e5)); assert.ok(!core.isFresh(undefined, NOW, 3e5));
});

test('counties', () => {
  assert.equal(core.countyAt(kiruna, counties), '25'); assert.equal(core.countyAt(umea, counties), '24'); assert.equal(core.countyAt(stockholm, counties), '01'); assert.equal(core.countyAt(malmo, counties), '12');
  assert.equal(core.countyAt(place(59.9, 10.75), counties), null); assert.equal(core.countyAt(place(60.15, 24.95), counties), null);
  assert.deepEqual(Object.keys(core.COUNTIES).sort(), Object.keys(map.counties).sort());
});

test('warnings: here, elsewhere, and ended ones gone', () => {
  const list = core.readWarnings(sample('warnings'));
  const square = (id, level, to) => ({ id, level, to, from: 0, rings: [[[20, 63], [22, 63], [22, 65.5], [20, 65.5]]], lines: [] });
  const { here, other } = core.warningsFor([square(1, 'RED', NOW + 1), square(2, 'YELLOW', NOW - 1), square(3, 'MESSAGE', null)], umea, NOW);
  assert.deepEqual(here.map((w) => w.id), [1, 3]); assert.equal(other.length, 0);
  assert.equal(core.warningsFor([square(1, 'RED', null)], malmo, NOW).other.length, 1);
  assert.ok(list.length > 5); assert.ok(list.every((w) => w.name.en && w.area.sv && w.area.en && (w.rings.length || w.lines.length)));
  assert.equal(core.readWarnings([{ event: { sv: 'x' }, warningAreas: [{ id: 1, warningLevel: { code: 'PURPLE' } }] }])[0].level, 'YELLOW', 'an unknown level is still shown');
});

test('sun and magnetic latitude', () => {
  const near = (a, b, d) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
  near(core.sunHeight(Date.parse('2026-06-21T10:50:00Z'), stockholm), 54.1, 0.4); near(core.sunHeight(Date.parse('2026-12-21T10:46:00Z'), stockholm), 7.2, 0.4);
  near(core.sunHeight(Date.parse('2026-06-21T22:40:00Z'), kiruna), 1.3, 0.6); near(core.magneticLatitude(kiruna), 64.7, 0.6); near(core.magneticLatitude(stockholm), 56.2, 0.6);
});

test('northern lights: activity, clouds and light nights', () => {
  const kps = (kp) => Array.from({ length: 30 }, (_, i) => ({ t: NOW - 36e5 * 6 + i * 108e5, kp }));
  const hours = (cloud) => Array.from({ length: 60 }, (_, i) => ({ t: Math.floor(NOW / 36e5) * 36e5 + i * 36e5, cloud }));
  assert.equal(core.auroraNight(kps(5), hours(0), umea, NOW).level, 3);
  assert.equal(core.auroraNight(kps(1), hours(0), malmo, NOW).level, 0);
  const grey = core.auroraNight(kps(5), hours(100), umea, NOW); assert.equal(grey.level, 0); assert.equal(grey.activity, 3);
  assert.equal(core.auroraNight(kps(5), undefined, umea, NOW).clouds, null);
  assert.equal(core.auroraNight(kps(9), hours(0), kiruna, Date.parse('2026-06-21T12:00:00Z')).dark, false);
  assert.equal(core.auroraNight([{ t: NOW - 864e6, kp: 3 }], hours(0), umea, NOW).level, null, 'no forecast is not the same as no chance');
  const hour = (h) => hours(100).map((x, i) => ({ ...x, cloud: i >= h && i < h + 3 ? 0 : 100 }));
  const gap = core.auroraNight(kps(5), hour(3), umea, NOW); assert.equal(gap.level, 3); assert.equal((gap.best.to - gap.best.from) / 36e5, 3);
  const blink = hours(100).map((x, i) => ({ ...x, cloud: i === 3 ? 0 : 100 })); assert.equal(core.auroraNight(kps(5), blink, umea, NOW).level, 1, 'one clear hour is a small chance');
  core.readKp(sample('activity'));
});

test('weather, planes, routes and places', () => {
  const w = core.readWeather(sample('weather')); assert.ok(w.hours.length > 100); assert.equal(w.days.length, 8);
  assert.deepEqual(core.change([{ t: NOW, rain: 0 }, { t: NOW + 36e5, rain: 1, code: 61 }], NOW), { kind: 'rain', at: NOW + 36e5 });
  const p = core.readPlanes({ ac: [{ hex: 'a', lat: 60, lon: 18, gs: 432, track: 90, alt_baro: 36000 }, { hex: 'b' }, { hex: 'c', lat: 1, lon: 1, alt_baro: 'ground' }] });
  assert.equal(p.length, 2); assert.ok(p[1].ground); assert.ok(Math.abs(core.distance(p[0], core.ahead(p[0], 30e3)) - 6.67) < 0.05); assert.equal(core.ahead(p[1], 30e3), p[1]);
  assert.equal(core.distance(p[0], core.ahead(p[0], 9e9)) < 14, true, 'a plane is never moved far without a new position');
  assert.equal(core.readRoute(sample('route')).to.code, 'ARN'); assert.deepEqual(core.readPlaces({}), []);
  assert.deepEqual(core.roundPlace(63.8512, 20.2527), { lat: 63.85, lon: 20.25 }); assert.equal(core.compass(core.bearing(stockholm, kiruna)), 0);
  assert.equal(core.readNews([{ headline: 'x', web: 'javascript:alert(1)' }])[0].url, 'https://krisinformation.se');
});

test('air, pollen, sun and slippery roads', () => {
  const air = core.readAir(sample('air')), a = core.airToday(air, NOW); assert.equal(typeof a.air, 'number'); assert.deepEqual(a.pollen, []); assert.throws(() => core.readAir({ error: true }));
  assert.deepEqual([10, 20, 21, 55, 101].map(core.airLevel), [0, 0, 1, 2, 5]); assert.deepEqual([0, 5, 50, 500, 5000].map((v) => core.pollenLevel('birch', v)), [0, 1, 2, 3, 4]); assert.equal(core.pollenLevel('grass', 50), 3);
  assert.deepEqual([2.4, 2.5, 6, 8].map(core.uvLevel), [0, 1, 2, 3]);
  const hours = (f) => Array.from({ length: 30 }, (_, i) => ({ t: NOW + i * 36e5, temp: 5, rain: 0, code: 3, dew: 0, ground: 4, ...f(i) }));
  assert.equal(core.slippery(hours(() => ({})), NOW), null);
  assert.deepEqual(core.slippery(hours((i) => (i === 4 ? { code: 66, rain: 0.4 } : {})), NOW), { from: NOW + 4 * 36e5, to: NOW + 5 * 36e5 }, 'freezing rain');
  assert.equal(core.slippery(hours((i) => (i < 3 ? { rain: 1 } : i > 4 ? { temp: -2, ground: -1, dew: -5 } : {})), NOW).from, NOW + 5 * 36e5, 'wet, and then it freezes');
  assert.equal(core.slippery(hours(() => ({ temp: -12, ground: -10, dew: -20 })), NOW), null, 'dry cold is not slippery');
});

test('fire risk and bans on fires', () => {
  assert.deepEqual(core.readFire(sample('fire')), [], 'no forecast outside the season'); assert.throws(() => core.readFire({}));
  const day = (v) => ({ timeSeries: [{ validTime: '2026-07-01T12:00:00Z', parameters: [{ name: 'fwiindex', values: [v] }] }] }); assert.equal(core.readFire(day(5))[0].level, 5); assert.throws(() => core.readFire(day('x')));
  assert.equal(core.readBan(sample('ban')).none, true);
  for (const status of [{ status: 'Eldningsförbud', statusCode: 1 }, { status: 'Skärpt eldningsförbud', statusCode: 2 }, { status: 'Inget eldningsförbud', statusCode: 1 }]) assert.equal(core.readBan({ fireProhibition: status }).none, false, 'only a plain no counts as no');
  assert.throws(() => core.readBan({})); assert.equal(core.readBan({ fireProhibition: { status: 'x', url: 'javascript:alert(1)' } }).url, null);
});

test('electricity: hours, areas and the cheapest stretch', () => {
  const list = [...core.readPower(sample('power')), ...core.readPower(sample('power-next'))]; assert.equal(list.length, 48);
  const best = core.cheapest(list, NOW); assert.equal(best.to - best.from, 3 * 36e5); assert.ok(best.from > NOW - 36e5);
  const flat = [5, 4, 1, 1, 1, 9].map((ore, i) => ({ t: NOW + i * 36e5, ore })); assert.equal(core.cheapest(flat, NOW).from, NOW + 2 * 36e5); assert.equal(core.cheapest(flat.filter((_, i) => i !== 3), NOW)?.from, NOW, 'a missing hour is not passed over');
  assert.throws(() => core.readPower({})); assert.deepEqual([['25', 67.8], ['24', 63.8], ['01', 59.3], ['12', 55.6]].map(([county, lat]) => core.powerArea({ county, lat })), ['SE1', 'SE2', 'SE3', 'SE4']); assert.equal(core.powerArea({ lat: 60 }), null);
});

test('radar: where it is, what the colours mean, and where it does not reach', () => {
  const [e, n] = core.sweref(59.329323, 18.068581); assert.ok(Math.hypot(e - 674571, n - 6580743) < 100);
  assert.equal(new Date(core.readRadar(sample('radar'))).getUTCMinutes() % 5, 0); assert.throws(() => core.readRadar({})); assert.match(core.radarUrl(Date.parse('2026-12-27T19:05:00Z')), /2026\/12\/27\/radar_2612271905\.png$/);
  assert.deepEqual([[0, 0, 0, 0], [0, 0, 0, 15], [181, 181, 181, 255], [0, 100, 255, 255], [0, 150, 0, 255], [10, 200, 10, 255], [255, 150, 0, 255], [255, 0, 0, 255]].map((x) => core.radarLevel(...x)), [0, -1, 0, 1, 2, 3, 4, 5]);
});

test('ships, earthquakes and bathing places', () => {
  const s = core.readShips(sample('ships')); assert.ok(s.length > 20 && s.every((x) => x.lat > 55 && x.id)); assert.throws(() => core.readShips({}));
  assert.equal(core.readShip(sample('ship')).kind, 'cargo'); assert.equal(core.readShip({ mmsi: 1, destination: '<img>' }).to, 'img>');
  const q = core.readQuakes(sample('quakes')); assert.ok(q[0].size >= 4.5 && q[0].url.startsWith('https://earthquake.usgs.gov/'));
  const b = core.readBathing(sample('bathing'), 12); assert.ok(b.name); assert.throws(() => core.readBathing({}, 12));
  const places = read('../docs/live/bathing.json').places; assert.ok(places.length > 2000 && places.every(([id, name, x, y]) => /^SE\w+$/.test(id) && name && x > 9000 && x < 26000 && y > 54000 && y < 70000));
});

test('roads: what is going on, how they are, and cameras', () => {
  const d = sample('roads'), all = core.readTraffic(d.Situation), now = core.troubleNow(all, NOW), umea = { lat: 63.85, lon: 20.25 };
  assert.equal(now[0].kind, 'accident'); assert.equal(now[0].road, 'Väg 363'); assert.ok(now.every((x) => x.parts.every((o) => o.from <= NOW && (!o.to || o.to > NOW)))); assert.equal(core.troubleNow(all, now[0].to + 1).some((x) => x.kind === 'accident' && x.id === now[0].id), false);
  assert.equal(core.troubleNear(all, umea, NOW), null, 'the accident is too far away'); assert.equal(core.troubleNear(all, umea, NOW, 100).kind, 'accident');
  const one = (o) => ({ RESPONSE: { RESULT: [{ Situation: [{ Id: 'a', Deviation: [{ MessageTypeValue: 'Accident', StartTime: '2026-01-01T00:00:00Z', Geometry: { Point: { WGS84: 'POINT (20.1 63.8)' } }, ...o }] }] }] } });
  assert.equal(core.troubleNow(core.readTraffic(one({})), NOW).length, 1); assert.equal(core.readTraffic(one({ Suspended: true })).length, 0, 'suspended'); assert.equal(core.troubleNow(core.readTraffic(one({ EndTime: '2026-05-18T10:20:00+02:00' })), NOW).length, 0, 'over'); assert.equal(core.troubleNow(core.readTraffic(one({ StartTime: '2027-02-01T00:00:00Z' })), NOW).length, 0, 'not yet');
  assert.equal(core.readTraffic(one({ MessageTypeValue: 'TransitInformation', IconId: 'ferryDepartureOnSchedule' })).length, 0, 'a ferry on time is no trouble');
  // An answer with an error in it must never pass for "no problems"
  for (const bad of [{}, { RESPONSE: { RESULT: [{ ERROR: { SOURCE: 'Security', MESSAGE: 'x' } }] } }, { RESPONSE: { RESULT: [{ Situation: [], ERROR: {} }] } }, { RESPONSE: { RESULT: [{}] } }]) assert.throws(() => core.readTraffic(bad));
  const s = core.readSurface(d.RoadCondition); assert.ok(s.length > 5 && s.every((x) => x.level >= 1 && x.level <= 4 && x.lines.every((l) => l.length > 1 && l[0][0] > 10 && l[0][1] > 55)));
  assert.ok(Math.abs(core.awayFrom({ lat: 60.01, lon: 18 }, [[17, 60], [19, 60]]) - 1.11) < 0.02);
  const c = core.readCameras(d.Camera); assert.ok(c.length > 10 && c.some((x) => x.station)); const k = core.readCamera(d.one, true); assert.match(k.picture, /^https:\/\/api\.trafikinfo\.trafikverket\.se\//); assert.equal(k.station.road, -1.8);
});

test('trains: where they are, and how late', () => {
  const d = sample('trains'), all = core.readTrains(d.TrainPosition), night = all.find((x) => x.id === '92'); assert.ok(all.length > 40 && night.speed === 21);
  const moved = core.trainAt({ ...night, speed: 180 }, undefined, night.t + 20e3); assert.ok(Math.abs(core.distance(night, moved) - 1) < 0.02, '20 s at 180 km/h is 1 km');
  assert.ok(Math.abs(core.distance(night, core.trainAt({ ...night, speed: 180 }, undefined, night.t + 600e3)) - 2) < 0.02, 'never carried on for more than 40 seconds');
  const quiet = { ...night, speed: null }, before = { ...quiet, t: night.t - 60e3, lat: night.lat - 2 / 111.2 }; assert.ok(Math.abs(core.trainAt(quiet, before, night.t).speed - 120) < 1); assert.equal(core.trainAt(quiet, undefined, night.t + 9e3).lat, night.lat, 'speed unknown: stays');
  assert.ok(core.trainAt(quiet, { ...before, lat: 55 }, night.t + 9e3).speed <= 250);
  const s = core.readStations(d.TrainStation); assert.equal(s.Cst[0], 'Stockholm C');
  const j = core.readJourney(d.TrainAnnouncement, '2026-12-27'), n = core.journeyNow(j); assert.deepEqual([j.name, j.from, j.to], ['SJ Nattåg', ['Cst'], ['Uå']]); assert.deepEqual([n.here, n.late, n.left[0].id, n.left.at(-1).id], [true, 2, 'Shv', 'Uå']);
  const old = core.readJourney(d.TrainAnnouncement, '2026-12-26'); assert.ok(old.stops.length > 5 && core.journeyNow(old).left.length === 0, 'the same number the night before is another train, and has arrived');
  const stop = (id, a, l, o) => ({ id, arrive: a, leave: l, off: false, ...o }), T = (due, now, done) => ({ due: due * 60e3, now: now && now * 60e3, done: done && done * 60e3 });
  assert.deepEqual([core.journeyNow({ stops: [stop('a', null, T(10)), stop('b', T(20), null)] }).late, core.journeyNow({ stops: [] }).late], [null, null], 'nothing known is not on time');
  assert.equal(core.journeyNow({ stops: [stop('a', null, T(10, null, 11)), stop('b', T(20, 29), null)] }).late, 9, 'the forecast counts more than the last stop');
  assert.equal(core.journeyNow({ stops: [stop('a', null, T(10, null, 10)), stop('b', T(20, null, 20), null)] }).left.length, 0);
  for (const bad of [{}, { RESPONSE: { RESULT: [{ ERROR: {} }] } }]) { assert.throws(() => core.readTrains(bad)); assert.throws(() => core.readJourney(bad)); }
  assert.deepEqual([core.roadSeason(NOW), core.roadSeason(Date.parse('2026-07-01T12:00Z'))], [true, false]); assert.equal(core.surfaceNow([{ at: Date.parse('2026-04-20T00:00Z') }], Date.parse('2026-07-01T12:00Z')).length, 0, 'old ice is not shown in summer');
});

test('a source with a silent server is asked twice', async () => {
  const quiet = () => new Promise(() => {}), good = async () => 'answer', bad = async () => { throw new Error('no'); }; let asked = 0; const count = async () => { asked++; return 'second'; };
  assert.equal(await firstOf([quiet, good], 5), 'answer'); assert.equal(await firstOf([bad, good], 1e6), 'answer', 'after a failure at once'); await assert.rejects(firstOf([bad, bad], 1e6));
  assert.equal(await firstOf([good, count], 5), 'answer'); await new Promise((r) => { setTimeout(r, 20); }); assert.equal(asked, 0, 'no second question after an answer');
  assert.equal(await firstOf([() => new Promise((r) => { setTimeout(r, 30, 'late'); }), bad], 5), 'late', 'the first may still answer after the second failed');
});

test('the sky: the space station, moon, dark hours and meteor showers', () => {
  const orbit = astro.readOrbit(readFileSync(new URL('./live/orbit.csv', import.meta.url), 'utf8')), at = astro.follow(orbit);
  for (const [t, r] of sample('orbit-check')) assert.ok(Math.hypot(...at(t).map((v, i) => v - r[i])) < 0.05, 'the same path as the reference (python sgp4)');
  assert.throws(() => astro.readOrbit('Invalid query'));
  // New moon 7 January 2027 at 20:24 and full moon 22 January at 12:17 (UTC)
  const near = (t, goal) => Math.abs(((astro.moonPhase(Date.parse(t)).phase - goal + 1.5) % 1) - 0.5) < 0.004; assert.ok(near('2027-01-07T20:24:00Z', 0)); assert.ok(near('2027-01-22T12:17:00Z', 0.5));
  assert.equal(astro.night(Date.parse('2026-06-21T20:00:00Z'), kiruna), null, 'midnight sun'); assert.ok(astro.night(NOW, stockholm).dark);
  assert.equal(astro.showers(NOW, stockholm)[0].id, 'quadrantids');
  for (const p of astro.passes(orbit, stockholm, NOW, 10 * 864e5)) assert.ok(p.up >= 10 && p.to > p.from);
});

test('the space station over the ground', () => {
  // Checked against wheretheiss.at with a fresh orbit: 200 m apart. Here: that it agrees with the way passes are worked out.
  const at = astro.follow(astro.readOrbit(readFileSync(new URL('./live/orbit.csv', import.meta.url), 'utf8')));
  for (let i = 0; i < 40; i++) { const t = NOW + i * 7 * 60e3, s = astro.below(t, at(t)); assert.ok(Math.abs(s.lat) < 52 && Math.abs(s.lon) <= 180 && s.high > 370 && s.high < 460); const o = astro.toSatellite(t, at(t), s); assert.ok(o.up > 89.9 && Math.abs(o.km - s.high) < 0.5);
    const [lon, lat] = astro.sightRing(s)[17]; assert.ok(Math.abs(astro.toSatellite(t, at(t), { lat, lon }).up) < 0.5, 'at the horizon on the ring'); }
  const { line, darkPole } = astro.dayLine(NOW); assert.equal(darkPole, 90); for (const [lon, lat] of line.filter((_, i) => i % 9 === 0)) assert.ok(Math.abs(astro.seen(NOW, astro.sun(NOW), { lat, lon }).up) < 0.2);
  assert.equal(astro.dayLine(Date.parse('2026-07-01T12:00Z')).darkPole, -90);
  const over = (lat, lon, land = true) => astro.region({ lat, lon }, land);
  for (const [lat, lon, x] of [[48.9, 2.3, 'europe'], [50.4, 30.5, 'europe'], [35.7, 139.7, 'asia'], [28.6, 77.2, 'asia'], [1.3, 103.8, 'asia'], [-1.3, 36.8, 'africa'], [30, 31.2, 'africa'], [-33.9, 151.2, 'australia'], [40.7, -74, 'northAmerica'], [19.4, -99.1, 'northAmerica'], [-23.5, -46.6, 'southAmerica'], [4.7, -74, 'southAmerica'], [24.7, 46.7, 'land'], [35.2, 25, 'land'], [21.3, -157.8, 'land'], [-41.3, 174.8, 'land'], [36.7, -4.4, 'land'], [39.9, 32.8, 'land']]) assert.equal(over(lat, lon), x, `${lat}, ${lon}`);
  for (const [lat, lon, x] of [[0, -150, 'pacific'], [20, 150, 'pacific'], [30, -40, 'atlantic'], [-30, 0, 'atlantic'], [-30, 80, 'indian'], [35, 18, 'sea'], [43, 34, 'sea'], [25, -90, 'sea'], [15, 115, 'sea'], [20, 38, 'sea']]) assert.equal(over(lat, lon, false), x, `${lat}, ${lon}`);
});

test('finds in nature: one of each kind, and nobody\'s secrets', () => {
  const l = core.readNature(sample('nature')); assert.ok(l.length > 15); assert.equal(new Set(l.map((x) => x.latin)).size, l.length);
  assert.ok(!l.some((x) => ['Homo sapiens', 'Secretus rarus', 'Photo reservata'].includes(x.latin)), 'no people, hidden places or pictures that may not be shown');
  assert.ok(l.every((x) => x.by && x.license.url.startsWith('https://creativecommons.org/') && x.url.startsWith('https://www.inaturalist.org/observations/') && x.lat > 60));
  assert.equal(core.naturePhoto('https://inaturalist-open-data.s3.amazonaws.com/photos/1/square.jpg', 'medium'), 'https://inaturalist-open-data.s3.amazonaws.com/photos/1/medium.jpg');
  assert.equal(core.readNature({ results: [{ ...sample('nature').results[0], photos: [{ url: 'https://example.org/square.jpg', license_code: 'cc0' }] }] }).length, 0, 'pictures from nowhere else');
  assert.deepEqual(core.readNature({ results: [] }), []); for (const bad of [null, {}, { error: 1 }]) { assert.throws(() => core.readNature(bad)); assert.throws(() => core.readRockets(bad)); assert.throws(() => core.readSea(bad)); }
});

test('rockets: soonest first, and only a countdown when the time is known', () => {
  const l = core.readRockets(sample('rockets')), [first] = l; assert.equal(first.rocket, 'Falcon 9'); assert.equal(first.mission, 'USSF-494'); assert.ok(first.near && first.state === 'go' && first.lat > 34 && first.kind === 'secret');
  assert.ok(l.every((x, i) => !i || x.t >= l[i - 1].t)); assert.ok(l.filter((x) => x.exact === 'month').every((x) => !x.near)); assert.ok(l.some((x) => x.exact === 'hour' && !x.near) && l.some((x) => x.exact === 'unknown'));
  const one = (status, more) => core.readRockets({ results: [{ ...sample('rockets').results[0], status: { id: status }, ...more }] })[0]; for (const over of [3, 4, 7]) assert.equal(one(over), undefined, 'already gone');
  assert.equal(one(5).state, 'hold'); assert.equal(one(6).state, 'flying'); assert.equal(one(8).state, 'maybe'); assert.equal(one(1, { pad: null }).lat, null);
});

test('lightning, volcanoes and pollen', () => {
  const xml = readFileSync(new URL('./live/lightning.xml', import.meta.url), 'utf8'), l = core.readLightning(xml); assert.ok(l.length > 100 && l.every((x) => x.lat > 53 && x.lat < 72 && x.lon > 3 && x.lon < 32 && x.t > NOW - 2 * 36e5 && x.t < NOW + 36e5));
  assert.deepEqual(core.readLightning('<wfs:FeatureCollection numberMatched="0" numberReturned="0">'), []); for (const bad of [null, '', '<html>', '<ExceptionReport>', '<wfs:FeatureCollection numberReturned="1">']) assert.throws(() => core.readLightning(bad), 'a strange answer is never "no lightning"');
  const v = core.readVolcanoes(sample('volcanoes')), etna = v.find((x) => x.name === 'Etna'); assert.equal(etna.where, 'Italy'); assert.ok(etna.url.startsWith('https://volcano.si.edu/')); assert.ok(v.length > 20 && v.every((x) => x.name && !x.name.endsWith('Volcano'))); assert.throws(() => core.readVolcanoes({}));
  assert.equal(core.pollenStation(umea).name, 'Umeå'); assert.equal(core.pollenStation(kiruna).name, 'Kiruna'); assert.equal(core.pollenStation(stockholm).id, sample('pollen').may.items[0].regionId);
  const { over, may } = sample('pollen'); assert.equal(core.pollenOn(core.readPollen(over), '2026-11-23'), null, 'the season is over, and that is not "none"');
  const f = core.readPollen(may), day = core.pollenOn(f, '2026-05-11'); assert.equal(day.text, may.items[0].text, 'word for word'); assert.deepEqual(day.levels[0], { day: '2026-05-11', kind: 'oak', level: 4 }); assert.equal(core.pollenOn(f, '2026-05-20'), null, 'nothing from an old forecast'); assert.throws(() => core.readPollen({}));
});

test('the sea: only where there is one', () => {
  const d = sample('sea'), s = core.readSea(d), now = core.seaNow(s, NOW); assert.ok(now.temp > -1 && now.temp < 5 && now.wave !== null);
  const dry = structuredClone(d); for (const k of ['sea_surface_temperature', 'wave_height', 'wave_direction']) dry.hourly[k] = dry.hourly[k].map(() => null); assert.deepEqual(core.readSea(dry), { none: true }); assert.equal(core.seaNow({ none: true }, NOW), null);
  const calm = structuredClone(d); calm.hourly.wave_height = calm.hourly.wave_height.map(() => null); assert.equal(core.seaNow(core.readSea(calm), NOW).wave, null, 'an archipelago without waves in the model');
  const storm = structuredClone(d); storm.hourly.wave_height[25] = 4.2; assert.equal(core.seaNow(core.readSea(storm), NOW).top.wave, 4.2); assert.equal(core.seaNow(s, NOW + 9 * 864e5), null, 'nothing from an old forecast');
});

test('both languages have the same words', () => {
  assert.deepEqual(Object.keys(texts.sv).sort(), Object.keys(texts.en).sort());
  const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort(); for (const k of Object.keys(texts.en)) assert.deepEqual(holes(texts.sv[k]), holes(texts.en[k]), k);
});
