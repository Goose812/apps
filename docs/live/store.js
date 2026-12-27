// What this phone remembers: choices and places under `live.v1`, the latest answers under `live.saved`.
const KEY = 'live.v1', SAVED = 'live.saved';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

export function load() {
  const s = read(KEY);
  const ok = (p) => p && typeof p.name === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lon);
  const names = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string') : null);
  return { lang: s.lang === 'sv' ? 'sv' : 'en', theme: ['light', 'dark'].includes(s.theme) ? s.theme : 'auto', place: ok(s.place) ? s.place : null, recent: (Array.isArray(s.recent) ? s.recent : []).filter(ok).slice(0, 4),
    hidden: names(s.hidden) ?? [], layers: names(s.layers), area: /^SE[1-4]$/.test(s.area) ? s.area : null };
}
export function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }

export const loadAnswers = () => read(SAVED);
export function saveAnswers(all) { try { localStorage.setItem(SAVED, JSON.stringify(all)); } catch { /* full: the app still works, it just starts empty next time */ } }
