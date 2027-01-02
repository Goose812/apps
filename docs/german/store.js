// Everything the app remembers, in one place on the phone. Small enough for localStorage: a few hundred words at most.
import { EMPTY } from './core.js';
const KEY = 'german.v1';
export function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d?.v === 1 ? { ...EMPTY(), ...d } : EMPTY(); } catch { return EMPTY(); } }
/** Returns false if the phone refused. */
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
/** Another tab saved something. */
export const onOutsideChange = (fn) => addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
/** Asks the browser not to clear the data when space runs low. */
export const keep = () => navigator.storage?.persist?.().catch(() => {});
