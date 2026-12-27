// What the app asks others for: names from iNaturalist (and GBIF), text and pictures from Wikipedia. They only get the plant's name.
// Pl@ntNet gets a photo, and only from identify().
import { fold, sameWord, shorten, plainText, tidyNames } from './core.js';

const LANGS = ['en', 'sv', 'de'];

async function get(url, signal) {
  const stop = AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined;
  const res = await fetch(url, { signal: signal ?? stop, credentials: 'omit' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res.json();
}
const query = (base, o) => `${base}?${new URLSearchParams(o)}`;

/** Plants whose name matches in any language: [{ latin, name, inat, wiki, thumb, credit }] */
export async function search(text, lang, signal) {
  const found = await get(query('https://api.inaturalist.org/v1/taxa/autocomplete', { q: text, taxon_id: 47126, locale: lang, per_page: 12, is_active: true }), signal);
  const list = (found?.results ?? []).filter((r) => ['genus', 'species', 'hybrid', 'subspecies', 'variety', 'genushybrid'].includes(r.rank)).map((r) => {
    const p = r.default_photo, open = p?.license_code && /^https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\//.test(p.square_url ?? '');
    return { latin: r.name, name: r.preferred_common_name ?? '', matched: r.matched_term ?? '', inat: r.id, wiki: r.wikipedia_url?.match(/^https?:\/\/en\.wikipedia\.org\/wiki\/(.+)$/)?.[1] ?? '',
      thumb: open ? p.square_url : '', credit: open ? p.attribution : '' };
  });
  if (list.length) return list;
  // GBIF knows more names, but in no useful order, so it only helps when nothing else does.
  const more = await get(query('https://api.gbif.org/v1/species/search', { q: text, qField: 'VERNACULAR', datasetKey: 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c', highertaxonKey: 6, status: 'ACCEPTED', limit: 8 }), signal);
  return (more?.results ?? []).filter((r) => r.canonicalName).map((r) => ({
    latin: r.canonicalName, name: r.vernacularNames?.find((v) => sameWord(v.vernacularName, text))?.vernacularName ?? '', inat: null, wiki: '', thumb: '', credit: '' }));
}

/** All names a plant goes by, for one or more numbers from iNaturalist: { number: { en, sv, de, old } }. old: earlier Latin names. */
export async function names(ids, signal) {
  const r = await get(`https://api.inaturalist.org/v1/taxa/${ids.join(',')}?all_names=true`, signal), out = {};
  for (const x of r?.results ?? []) out[x.id] = tidyNames(x.names, x.name);
  return out;
}

/** The number iNaturalist has for a Latin name, also an older one. Null when it doesn't know the plant. */
export async function numberOf(latin) {
  return (await search(latin, 'en')).find((r) => r.inat && [r.latin, r.matched].some((n) => fold(n) === fold(latin)))?.inat ?? null;
}

const summary = async (lang, title) => {
  const s = await get(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replaceAll(' ', '_'))}`);
  return s?.type === 'standard' && s.extract ? s : null;
};

/** The Wikipedia summary in every language that has one, and which picture goes with it. Throws when there is no connection. */
export async function about(latin, enTitle = '') {
  const titles = [...new Set([enTitle && decodeURIComponent(enTitle), latin].filter(Boolean))];
  let en = null;
  for (const x of titles) if ((en = await summary('en', x))) break;
  const links = {};
  if (en) {
    const r = await get(query('https://en.wikipedia.org/w/api.php', { action: 'query', prop: 'langlinks', titles: en.titles?.canonical ?? en.title, lllimit: 500, format: 'json', formatversion: 2, origin: '*' }));
    for (const l of r?.query?.pages?.[0]?.langlinks ?? []) links[l.lang] = l.title;
  }
  const pages = { en };
  await Promise.all(LANGS.slice(1).map(async (l) => {
    pages[l] = await summary(l, links[l] ?? latin);
    // Found by its name alone: make sure it's about this plant and not something else called the same.
    if (!links[l] && pages[l] && !`${pages[l].title} ${pages[l].extract}`.toLowerCase().includes(latin.split(' ')[0].toLowerCase())) pages[l] = null;
  }));
  const info = {};
  for (const l of LANGS) if (pages[l]) info[l] = { title: pages[l].title, text: shorten(pages[l].extract), url: pages[l].content_urls.desktop.page };
  const files = LANGS.map((l) => pages[l]?.originalimage?.source).filter((u) => u?.includes('/wikipedia/commons/')).map((u) => decodeURIComponent(new URL(u).pathname.split('/').pop()));
  return { info, files: [...new Set(files)] };
}

/** The first of these pictures on Wikimedia Commons that says who made it and its licence: { blob, credit } or null. */
export async function picture(files) {
  for (const f of files) { const p = await onePicture(f); if (p) return p; }
  return null;
}

async function onePicture(file) {
  if (!/\.(jpe?g|png|webp)$/i.test(file)) return null;
  const r = await get(query('https://commons.wikimedia.org/w/api.php', { action: 'query', titles: `File:${file}`, prop: 'imageinfo', iiprop: 'extmetadata|url', iiurlwidth: 960,
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl', format: 'json', formatversion: 2, origin: '*' }));
  const i = r?.query?.pages?.[0]?.imageinfo?.[0], licence = plainText(i?.extmetadata?.LicenseShortName?.value);
  const by = shorten(plainText(i?.extmetadata?.Artist?.value), 80), free = /public domain|cc0/i.test(licence);
  if (!i?.thumburl || !licence || (!by && !free)) return null; // can't be credited, so it isn't used
  const res = await fetch(i.thumburl, { credentials: 'omit', signal: AbortSignal.timeout?.(20000) });
  if (!res.ok) return null;
  const url = i.extmetadata.LicenseUrl?.value ?? '';
  return { blob: await res.blob(), credit: { by: by || 'Wikimedia Commons', licence, licenceUrl: /^https?:\/\//.test(url) ? url.replace(/^http:/, 'https:') : '', page: i.descriptionurl } };
}

const problem = (code) => Object.assign(new Error(code), { code });

/** The app's own key, the same for everyone and open for all to see. Read each time, so a new one works at once. */
async function plantnetKey(signal) {
  let res;
  try { res = await fetch('plantnet-key.txt', { cache: 'no-cache', signal }); } catch { throw problem('noAnswer'); }
  const key = res.ok ? (await res.text()).trim() : '';
  if (!key) throw problem('noKey');
  return key;
}

/** Errors have a code: noKey, badKey, limit, noAnswer or failed. */
async function plantnet(path, options, signal) {
  const stop = new AbortController(), limit = setTimeout(() => stop.abort(), 45000), end = () => stop.abort();
  signal?.addEventListener('abort', end);
  try {
    const key = await plantnetKey(stop.signal);
    let res;
    // A key that isn't allowed on this address gives no readable answer, just like no connection.
    try { res = await fetch(query(`https://my-api.plantnet.org/v2/${path}`, { 'api-key': key, ...options.query }), { method: options.method, body: options.body, credentials: 'omit', signal: stop.signal }); } catch { throw problem('noAnswer'); }
    if (res.status === 401) throw problem('badKey');
    if (res.status === 403) throw problem('noAnswer');
    if (res.status === 429) throw problem('limit');
    if (res.status === 404 && options.method === 'POST') return null;
    if (!res.ok) throw problem('failed');
    return await res.json().catch(() => { throw problem('failed'); });
  } finally { clearTimeout(limit); signal?.removeEventListener('abort', end); }
}

/** Sends one photo to Pl@ntNet: [{ latin, names (English), score 0 to 1 }], the likeliest first. Empty when it sees no plant. */
export async function identify(photo, signal) {
  const body = new FormData();
  body.append('images', photo, 'plant.jpg'); body.append('organs', 'auto');
  const r = await plantnet('identify/all', { method: 'POST', body, query: { 'nb-results': 5 } }, signal);
  return (Array.isArray(r?.results) ? r.results : []).map((x) => ({ latin: String(x.species?.scientificNameWithoutAuthor ?? '').slice(0, 120), names: (x.species?.commonNames ?? []).slice(0, 8).map((n) => String(n).slice(0, 120)), score: Number(x.score) || 0 }))
    .filter((x, i) => x.latin && (i === 0 || x.score >= 0.02));
}
