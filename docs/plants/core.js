// The parts that need no screen: finding a care card, searching names, trimming text, and reading a backup.
export const fold = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/[’'`´]/g, '').replace(/[-_\s]+/g, ' ').trim().toLowerCase();
export const sameWord = (a, b) => fold(a).includes(fold(b));
const latinKey = (s) => fold(s).replace(/ ?[×✕] ?| x /g, ' ').trim();

/** The care card for a Latin name: the plant itself, one of its older names, or its genus when the card covers all of it. */
export function cardFor(cards, latin) {
  const key = latinKey(latin), genus = key.split(' ')[0];
  if (!key) return null;
  return cards.find((c) => [c.latin, ...c.old].some((n) => latinKey(n) === key))
    ?? cards.find((c) => c.genus && [c.latin, ...c.old].some((n) => latinKey(n) === genus)) ?? null;
}

export const cardNames = (c) => [...c.en, ...c.sv, ...c.de, c.latin, ...c.old];

/** Without doubles: "Umbrella-Tree" and "umbrella tree" are the same name. */
export const uniqueNames = (list) => { const seen = new Set(); return list.filter((n) => { const k = fold(n).replaceAll(' ', ''); return k && !seen.has(k) && seen.add(k); }); };

/** iNaturalist's list of names, kept to our languages and to earlier Latin names of the plant itself. */
export function tidyNames(list, latin) {
  const pick = (locale, ok) => uniqueNames((Array.isArray(list) ? list : []).filter((n) => n?.locale === locale && typeof n.name === 'string' && ok(n)).sort((a, b) => a.position - b.position).map((n) => n.name.trim().slice(0, 120))).slice(0, 8);
  const own = (n) => n.is_valid !== false;
  return { en: pick('en', own), sv: pick('sv', own), de: pick('de', own), old: pick('sci', (n) => !own(n) && n.name !== latin && n.name.trim().split(/\s+/).length <= 2).slice(0, 4) };
}

/** Cards with a name that starts with the text first, then those that have it somewhere. */
export function findCards(cards, text) {
  const q = fold(text), tight = q.replaceAll(' ', '');
  if (!q) return [];
  const rank = (c) => Math.min(...cardNames(c).map((n) => { const f = fold(n), g = f.replaceAll(' ', ''); return f.startsWith(q) || g.startsWith(tight) ? 0 : f.includes(` ${q}`) ? 1 : g.includes(tight) && tight.length > 2 ? 2 : 9; }));
  return cards.map((c) => [rank(c), c]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
}

/** At most `max` characters, ending after a whole sentence when there is one. */
export function shorten(text, max = 480) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max), end = cut.search(/[.!?](?=[^.!?]*$)/);
  return end > max / 3 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Commons sends names as HTML. This keeps only the words. */
export const plainText = (html) => String(html ?? '').replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, ' ')
  .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, d, x, n) => (d || x ? String.fromCodePoint(Math.min(Number(d ?? `0x${x}`), 0x10ffff)) : entities[n] ?? all)).replace(/\s+/g, ' ').trim();

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const link = (v) => (typeof v === 'string' && /^https:\/\//.test(v) ? v.slice(0, 1000) : '');

/** Only what the app knows, whatever is in the file. Links must be https. */
export function cleanPlant(p, id) {
  if (!p || typeof p !== 'object' || !text(p.name, 80).trim()) return null;
  const out = { id, name: text(p.name, 80).trim(), room: text(p.room, 60), notes: text(p.notes, 4000), created: Number(p.created) || 0, latin: text(p.latin, 120), common: text(p.common, 120),
    inat: Number.isInteger(p.inat) ? p.inat : null, wiki: text(p.wiki, 300), info: null, credit: null, names: null };
  if (p.names && typeof p.names === 'object') out.names = Object.fromEntries(['en', 'sv', 'de', 'old'].map((l) => [l, (Array.isArray(p.names[l]) ? p.names[l] : []).slice(0, 12).map((n) => text(n, 120)).filter(Boolean)]));
  if (p.info && typeof p.info === 'object') {
    out.info = {};
    for (const l of ['en', 'sv', 'de']) { const s = p.info[l]; if (s && link(s.url)) out.info[l] = { title: text(s.title, 200), text: text(s.text, 1000), url: link(s.url) }; }
  }
  if (p.credit && typeof p.credit === 'object') out.credit = { by: text(p.credit.by, 200), licence: text(p.credit.licence, 60), licenceUrl: link(p.credit.licenceUrl), page: link(p.credit.page) };
  return out;
}

const picture = (v) => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

/** A backup file's text to { plants, photos } with photos still as text. Throws when it isn't one. */
export function readBackup(json, newId) {
  const data = JSON.parse(json);
  if (data?.app !== 'plants' || !Array.isArray(data.plants)) throw new Error('not a backup');
  const plants = [], photos = {};
  for (const p of data.plants) {
    const plant = cleanPlant(p, newId());
    if (!plant) continue;
    plants.push(plant);
    for (const [from, to] of [[p.id, plant.id], [`${p.id}/w`, `${plant.id}/w`]]) {
      const f = data.photos?.[from];
      if (picture(f?.full) && picture(f?.thumb)) photos[to] = { full: f.full, thumb: f.thumb };
    }
    if (!photos[`${plant.id}/w`]) plant.credit = null;
  }
  if (!plants.length && data.plants.length) throw new Error('nothing to read');
  return { plants, photos };
}
