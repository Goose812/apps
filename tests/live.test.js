import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as core from '../docs/live/core.js';
import { texts } from '../docs/live/text.js';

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

test('both languages have the same words', () => {
  assert.deepEqual(Object.keys(texts.sv).sort(), Object.keys(texts.en).sort());
  const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort(); for (const k of Object.keys(texts.en)) assert.deepEqual(holes(texts.sv[k]), holes(texts.en[k]), k);
});
