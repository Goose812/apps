// This phone's own copy of everything: plants and photos in IndexedDB, choices in localStorage. Nothing here is sent anywhere.
const SETTINGS = 'plants.v1';
const other = 'BroadcastChannel' in globalThis ? new BroadcastChannel('plants') : null;
let db;

const open = () => (db ??= new Promise((ok, no) => {
  const r = indexedDB.open('plants', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('plants', { keyPath: 'id' }); r.result.createObjectStore('photos'); };
  r.onsuccess = () => { r.result.onclose = () => { db = null; }; ok(r.result); };
  r.onerror = () => { db = null; no(r.error); };
}));

/** All or nothing: when the phone is full, nothing is half saved. */
async function run(mode, work) {
  const tx = (await open()).transaction(['plants', 'photos'], mode);
  let result;
  const done = new Promise((ok, no) => {
    tx.oncomplete = () => ok(result?.result);
    tx.onabort = () => no(tx.error ?? new Error('stopped'));
  });
  try { result = work(tx.objectStore('plants'), tx.objectStore('photos')); } catch (e) { tx.abort(); done.catch(() => {}); throw e; }
  const value = await done;
  if (mode === 'readwrite') other?.postMessage('changed');
  return value;
}

export const plants = () => run('readonly', (p) => p.getAll());

/** A photo is { full, thumb }, both pictures. `${id}` is the user's own, `${id}/w` the one from Wikipedia. */
export const photo = (key) => run('readonly', (_, f) => f.get(key));

/** photos: { key: { full, thumb } or null to remove it } */
export const save = (plant, photos = {}) => run('readwrite', (p, f) => {
  p.put(plant);
  for (const [key, value] of Object.entries(photos)) if (value) f.put(value, key); else f.delete(key);
});

export const remove = (id) => run('readwrite', (p, f) => { p.delete(id); f.delete(id); f.delete(`${id}/w`); });

export const replaceAll = (list, photos) => run('readwrite', (p, f) => {
  p.clear(); f.clear();
  for (const x of list) p.put(x);
  for (const [key, value] of Object.entries(photos)) f.put(value, key);
});

export const isFull = (e) => e?.name === 'QuotaExceededError' || /quota/i.test(e?.message ?? '');

export function settings() {
  try { return { lang: 'en', theme: 'auto', ...JSON.parse(localStorage.getItem(SETTINGS)) }; } catch { return { lang: 'en', theme: 'auto' }; }
}
export function saveSettings(s) { try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* storage is blocked: lasts until the app closes */ } }

/** Another tab saved something. */
export const onOutsideChange = (fn) => { if (other) other.onmessage = fn; };

/** Asks the browser not to clear the data when space runs low. */
export const keep = () => navigator.storage?.persist?.().catch(() => {});
