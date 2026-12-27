import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, airportsNear, clock, flightLinks, mergeTrips, moment, readPlaces, readTrip, resrobot, sellers, sjName } from '../docs/travel/core.js';
import { airports } from '../docs/travel/airports.js';
import { texts } from '../docs/travel/text.js';

test('times are in the clock of the place, also when the clocks change', () => {
  assert.equal(moment('2027-01-14', '08:00', 'Europe/Stockholm').toISOString(), '2027-01-14T07:00:00.000Z');
  assert.equal(moment('2027-07-14', '08:00', 'Europe/London').toISOString(), '2027-07-14T07:00:00.000Z');
  assert.equal(moment('2027-03-28', '08:00', 'Europe/Stockholm').toISOString(), '2027-03-28T06:00:00.000Z');
  assert.deepEqual(clock('2027-01-14T23:30:00Z', 'Europe/Stockholm'), { date: '2027-01-15', time: '00:30' });
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

const leg = (o) => ({ mode: 'LONG_DISTANCE', agencyName: 'SJ', displayName: '525', agencyUrl: 'https://www.sj.se/', startTime: '2027-01-14T07:21:00Z', endTime: '2027-01-14T11:54:00Z', scheduledStartTime: '2027-01-14T07:21:00Z',
  from: { name: 'Stockholm Centralstation', tz: 'Europe/Stockholm' }, to: { name: 'Lund Centralstation', tz: 'Europe/Stockholm' }, ...o });
const trip = (...legs) => readTrip({ startTime: legs[0].startTime, endTime: legs.at(-1).endTime, legs });

test('a trip: changes, companies and the same train from two timetables', () => {
  const bus = leg({ mode: 'BUS', agencyName: 'Skånetrafiken', displayName: '2', agencyUrl: 'javascript:alert(1)', startTime: '2027-01-14T12:00:00Z', endTime: '2027-01-14T12:06:00Z' });
  const x = trip(leg(), leg({ mode: 'WALK', agencyName: undefined, startTime: '2027-01-14T11:54:00Z', endTime: '2027-01-14T11:54:00Z' }), bus);
  assert.equal(x.changes, 1); assert.equal(x.min, 285); assert.equal(x.legs.length, 2);
  assert.deepEqual(sellers(x).map((s) => s.who), ['SJ'], 'only web addresses become links');
  assert.equal(sellers(x)[0].url, 'https://www.sj.se/sok-resa/valj-resa/Stockholm%20Central/Lund%20Central/2027-01-14');
  assert.equal(mergeTrips([trip(leg())], [trip(leg({ mode: 'HIGHSPEED_RAIL' }))]).length, 1);
  assert.equal(sjName('Alvesta station'), 'Alvesta station');
});

test('a walk inside the station is not part of the trip, and one long bus is one trip', () => {
  const walk = leg({ mode: 'WALK', startTime: '2027-01-14T07:19:00Z', endTime: '2027-01-14T07:21:00Z' }), it = { startTime: walk.startTime, endTime: leg().endTime, legs: [walk, leg()] };
  assert.equal(readTrip(it, [true, true]).start, '2027-01-14T07:21:00Z');
  assert.equal(readTrip(it).start, '2027-01-14T07:19:00Z');
  const metro = leg({ mode: 'SUBWAY', agencyName: 'SL', startTime: '2027-01-14T07:00:00Z', endTime: '2027-01-14T07:05:00Z' });
  assert.deepEqual(mergeTrips([trip(metro, leg())], [trip(leg())]).map((t) => t.changes), [0]);
});

test('a delay is told from the planned time', () => {
  assert.equal(trip(leg({ realTime: true, startTime: '2027-01-14T07:33:00Z' })).rides[0].late, 12);
});

test('the big station comes before the town, but not one in another town', () => {
  const at = (name, type, lat, lon, more = {}) => ({ name, type, lat, lon, country: 'SE', areas: [{ name: 'Sverige', adminLevel: 2 }], ...more });
  const list = readPlaces([at('Lund', 'PLACE', 55.70, 13.19), at('Lund', 'STOP', 55.8, 9.8, { modes: ['REGIONAL_RAIL'], importance: 0.01 }), at('Lund Centralstation', 'STOP', 55.705, 13.187, { modes: ['LONG_DISTANCE'], importance: 0.02 })], 'lund');
  assert.deepEqual(list.map((p) => [p.name, p.stop]), [['Lund Centralstation', true], ['Lund', false], ['Lund', true]]);
});

test('airports: the large one first', () => {
  const near = (lat, lon) => airportsNear({ lat, lon }, airports).map((a) => a.code);
  assert.equal(near(59.33, 18.06)[0], 'ARN'); assert.ok(near(59.33, 18.06).includes('BMA'));
  assert.equal(near(57.71, 11.97)[0], 'GOT'); assert.ok(near(55.6, 13.0).includes('CPH'));
  assert.ok(airports.every((a) => /^[A-Z]{3}$/.test(a.code) && a.name && Math.abs(a.lat) <= 90 && Math.abs(a.lon) <= 180));
});

test('links are safe and filled in', () => {
  const a = { name: 'A&B @ "x"', lat: 59.1, lon: 18.2, id: '' }, b = { name: 'Malmö C', lat: 55.6, lon: 13, id: 'se-Trafiklab_740000003' };
  const u = new URL(resrobot(a, b, '2027-01-14', '08:00', true));
  assert.equal(u.searchParams.get('Z'), '740000003'); assert.equal(u.searchParams.get('SID'), 'A=16@X=18200000@Y=59100000@O=A&B   "x"');
  for (const [, url] of Object.values(flightLinks('ARN', 'CPH', '2027-01-14', 'sv')).flat()) assert.equal(new URL(url).protocol, 'https:');
});

test('both languages have the same words', () => assert.deepEqual(Object.keys(texts.en).sort(), Object.keys(texts.sv).sort()));
