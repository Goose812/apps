// Fetches the sources, remembers the answers and when they came.
import { isFresh } from './core.js';
import { sources } from './sources.js';
import { loadAnswers, saveAnswers } from './store.js';

const MIN = 60e3;
const entries = new Map();   // key: { data, at, error, tried, busy }
let native = null, changed = () => {};

export function begin(options) {
  ({ native, changed } = options);
  for (const [key, e] of Object.entries(loadAnswers())) if (sources[key.split('@')[0]] && e?.data && Date.now() - e.at >= 0) entries.set(key, { data: e.data, at: e.at });
}

const keyOf = (id, place) => { const { needs: n, key } = sources[id]; return key ? `${id}@${key(place)}` : n === 'place' ? `${id}@${place.lat},${place.lon}` : n === 'county' ? `${id}@${place.county}` : id; };
/** Can this source be used here and now? */
export const usable = (id, place) => { const s = sources[id]; return (!s.appOnly || !!native) && (!s.when || s.when()) && (!s.needs || (s.needs === 'place' ? !!place : !!place?.[s.needs])); };

/** { data, at, error, busy }. Data that is too old to show is left out. */
export function get(id, place) {
  if (!usable(id, place)) return {};
  const e = entries.get(keyOf(id, place)) ?? {};
  return e.data && Date.now() - e.at > sources[id].keep * MIN ? { ...e, data: undefined } : e;
}
/** The source answered so recently that "nothing" can be trusted to mean nothing. */
export const fresh = (id, place) => { return isFresh(get(id, place), Date.now(), (sources[id].fresh ?? sources[id].keep) * MIN); };

/** Asks if it is time to. `force`: someone tapped Try again. */
export async function want(id, place, { force = false, every } = {}) {
  if (!usable(id, place)) return;
  const s = sources[id], key = keyOf(id, place), e = entries.get(key) ?? {}, now = Date.now();
  if (e.busy || (e.data && !e.error && now - e.at < (every ?? s.every) * MIN)) return;
  if (e.error && now - e.tried < (force ? 5e3 : e.error === 'limit' ? 15 * MIN : (s.retry ?? 1) * MIN)) return;
  entries.set(key, { ...e, busy: true });
  let next;
  try { next = { data: s.read(await (s.stubborn ? askTwice(s.url(place)) : ask(s.url(place), s.native, s.post ? s.post(place) : s))), at: Date.now() }; }
  catch (err) { console.info(`${id}: ${err.message}`); next = { data: e.data, at: e.at, error: err.message === '429' ? 'limit' : 'down', tried: Date.now() }; }
  entries.set(key, next);
  if (!next.error && s.save !== false) keep();
  changed(id);
}

/** For a source where one of its servers may not answer (one of Sveriges Radio's only does in Sweden): whoever happens to get that one waits in vain. In the app the phone asks first, since it goes on to the
    next server after four seconds. A second try starts when the first has been quiet for a while or failed, and the first answer counts. */
const askTwice = (url) => (native ? firstOf([() => ask(url, true, { patience: 4000 }), () => ask(url)], 9000) : firstOf([() => ask(url, false, { again: true }), () => ask(url, false, { again: true })], 12000));
export function firstOf(tries, wait) {
  return new Promise((yes, no) => {
    let i = 0, open = 0, timer = 0, over = false;
    const next = () => {
      clearTimeout(timer); if (over || i >= tries.length) return;
      const go = tries[i++]; open++; if (i < tries.length) timer = setTimeout(next, wait);
      go().then((r) => { over = true; clearTimeout(timer); yes(r); }, (e) => { open--; if (over) return; if (i < tries.length) next(); else if (!open) { over = true; no(e); } });
    };
    next();
  });
}

/** `patience`: how long the phone waits for each server. `again`: more than one of these may be asked at once, each waiting longer. */
export async function ask(url, viaApp, { headers, text, body, patience = 10000, again } = {}) {
  if (viaApp && native) {
    // Waits at most this long, also if the phone's own request never comes back.
    const r = await Promise.race([
      native.nativePromise('CapacitorHttp', 'request', { url, method: 'GET', headers: { 'User-Agent': 'LiveApp/0.1', Accept: 'application/json' }, connectTimeout: patience, readTimeout: 15000 }),
      new Promise((_, no) => { setTimeout(() => no(new Error('timeout')), 26000); }),
    ]);
    if (r.status !== 200) throw new Error(String(r.status));
    return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
  }
  const r = await fetch(url, { cache: again ? 'no-store' : 'no-cache', headers, body, method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(again ? 40000 : 25000) });
  if (!r.ok) throw new Error(String(r.status));
  return text ? r.text() : r.json();
}

/** Saves the newest answer of each source and forgets the rest. */
function keep() {
  const newest = {};
  for (const [key, e] of entries) {
    const id = key.split('@')[0];
    if (!e.data || sources[id].save === false || Date.now() - e.at > sources[id].keep * MIN) continue;
    if (!newest[id] || e.at > newest[id][1].at) newest[id] = [key, e];
  }
  saveAnswers(Object.fromEntries(Object.values(newest).map(([key, { data, at }]) => [key, { data, at }])));
}
