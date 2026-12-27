// What docs/live/core.js makes of a set of answers. RulesTest checks that Rules.java says the same.
import { readFileSync } from 'node:fs';
import * as core from '../../docs/live/core.js';

const text = (name) => readFileSync(new URL(`../../tests/live/${name}.json`, import.meta.url), 'utf8');
const kps = JSON.parse(text('activity'));

/** Alerts of every kind, made from the real sample. */
function vma() {
  const base = JSON.parse(text('vma-active')).alerts[0], at = (id, sent, change = {}, codes = ['2425'], area = 'Dorotea') => {
    const a = structuredClone(base); Object.assign(a, { identifier: id, incidents: id, sent, status: 'Actual', msgType: 'Alert', references: null }, change);
    for (const i of a.info ?? []) i.area = codes && [{ areaDesc: area, geocode: codes.map((value) => ({ valueName: 'x', value })) }]; return a;
  };
  const list = [at('a', '2026-12-27T18:40:00+01:00'), at('b', '2026-12-27T17:00:00+01:00', {}, ['00'], 'Sverige'), at('c', '2026-12-27T17:10:00+01:00', { status: 'Exercise' }), at('d', '2026-12-27T17:20:00+01:00', { status: 'Test' }),
    at('e', '2026-12-27T17:30:00+01:00', {}, ['01', '0380']), at('e2', '2026-12-27T18:30:00+01:00', { incidents: 'e', msgType: 'Update', references: 'e' }, ['0380']), at('f', '2026-12-27T17:40:00+01:00'), at('f2', '2026-12-27T18:45:00+01:00', { incidents: 'f', msgType: 'Cancel', info: null }),
    at('g', '2026-12-27T17:50:00+01:00', { info: [{ language: 'sv-SE', description: 'Bara svenska', area: [] }] })];
  return [text('vma-active'), '{"alerts":[]}', JSON.stringify({ alerts: list }), JSON.stringify({ alerts: [...list].reverse() })];
}
const bad = ['', '{}', '[]', 'null', '<html>', '{"alerts":null}', '{"error":true}', '{"alerts":[{}]}', '{"alerts":[{"identifier":"x","status":"Actual"}]}'];

export function expected() {
  for (const x of bad) { let ok = true; try { core.readVma(JSON.parse(x)); } catch { ok = false; } if (ok) throw new Error(`core.js accepts ${x}`); }
  const start = Date.parse(`${kps[0].time_tag}Z`), aurora = [];
  for (const [lat, lon] of [[67.85, 20.25], [63.85, 20.25], [59.35, 18.05], [55.6, 13], [64.15, -21.95], [-45.05, 168.65]]) for (const more of [0, 1.7, 4]) for (const sky of [() => 0, () => 100, (i) => (i * 37) % 101, null]) for (const h of [18, 90, 24 * 170]) {
    const now = start + h * 36e5 + 17 * 60e3, shift = h > 1000 ? now - start - 36e5 : 0;
    const list = kps.map((x) => ({ time_tag: new Date(Date.parse(`${x.time_tag}Z`) + shift).toISOString().slice(0, 19), kp: Math.min(9, Number(x.kp) + more) }));
    const hours = sky && Array.from({ length: 60 }, (_, i) => ({ t: Math.floor(now / 36e5) * 36e5 + i * 36e5, cloud: sky(i) })), n = core.auroraNight(core.readKp(list), hours ?? undefined, { lat, lon }, now);
    aurora.push({ lat, lon, now, kp: JSON.stringify(list), clouds: Object.fromEntries((hours ?? []).map((x) => [x.t, x.cloud])), level: !n.dark ? -1 : n.level === null ? -2 : n.level });
  }
  return { bad, alerts: vma().map((raw) => ({ raw, list: core.readVma(JSON.parse(raw)).map((a) => ({ id: a.id, sent: a.sent, drill: a.drill, updated: a.updated, everywhere: a.everywhere, area: a.areaName, sv: a.text.sv, en: a.text.en, mine: Object.keys(core.COUNTIES).filter((k) => core.concerns(a, k)) })) })), counties: Object.keys(core.COUNTIES), aurora, weather: text('weather') };
}
