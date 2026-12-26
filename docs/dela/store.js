// Where the data lives. Today that's this device; Firebase can replace this file later.
const KEY = 'dela.v1';

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.groups)) return { settings: { lang: 'auto', theme: 'auto', ...s.settings }, groups: s.groups };
  } catch { /* first start, or storage is blocked */ }
  return { settings: { lang: 'auto', theme: 'auto' }, groups: [] };
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

/** Another tab saved something. */
export const onOutsideChange = (fn) => addEventListener('storage', (e) => { if (e.key === KEY) fn(); });

/** Asks the browser not to clear the data when space runs low. */
export const keep = () => navigator.storage?.persist?.().catch(() => {});
