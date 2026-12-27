import { cards, sourcesOf } from './care.js';
import { cardFor, findCards, fold, readBackup, uniqueNames } from './core.js';
import * as sources from './sources.js';
import * as store from './store.js';
import { texts } from './text.js';
import { setTheme, onSystemTheme } from '../shared/theme.js';

/* ── Basics ─────────────────────────────────────────────────── */

const settings = store.settings();
if ('plantnet' in settings) { delete settings.plantnet; store.saveSettings(settings); } // 0.2 kept a key on each phone
let plants = [];
let loading = true;       // the plants aren't read from the phone yet
let broken = false;       // the phone's storage couldn't be opened
let photosRead = false;   // which plants have a photo is known
let draft = null;         // the form being filled in
let search = { text: '', state: '', found: [] };
let shot = null;          // the photo being identified, and what it may be
let busy = false;
let toastTimer, searchTimer, installEvent;
const species = new Map(); // what is known about a kind of plant, by Latin name, until the app closes
const urls = new Map();    // pictures in use, by their name in store.js: { thumb, full }

const $ = (sel) => document.querySelector(sel);
const uid = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const lang = () => (texts[settings.lang] ? settings.lang : 'en');
const t = (key, v = {}) => texts[lang()][key].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const locale = () => ({ en: 'en-GB', sv: 'sv-SE', de: 'de-DE' })[lang()];
const capital = (s) => s.charAt(0).toLocaleUpperCase(locale()) + s.slice(1);

// Templates: everything put into h`...` is escaped unless it is itself an h`...`.
class Html { constructor(s) { this.s = s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const val = (v) => (v == null || v === false ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v));
const h = (parts, ...vals) => new Html(parts.reduce((out, s, i) => out + val(vals[i - 1]) + s));

const icon = {
  back: h`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>`,
  leaf: h`<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M31 9C17 9 9 15 9 24c0 4 3 7 7 7 9 0 15-8 15-22zM9 33 23 17"/></svg>`,
};

function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 4000);
}

function ask(text, yes) {
  const d = $('#ask');
  const [no, ok] = d.querySelectorAll('button');
  d.querySelector('p').textContent = text;
  no.textContent = t('cancel'); ok.textContent = yes;
  d.returnValue = '';
  d.showModal();
  return new Promise((done) => {
    no.onclick = () => d.close('no');
    ok.onclick = () => d.close('yes');
    d.onclose = () => done(d.returnValue === 'yes');
  });
}

const identifyHref = (id) => `#/identify${id ? `/${id}` : ''}`;
const findPlant = (id) => plants.find((p) => p.id === id);

/* The screens behind this one, by their place in the browser's history, so the phone's own back button never leads into a finished form. */
let at = history.state?.n ?? 0, replacing = false, onward = '';
const trail = [];
trail[at] = location.hash;
const isHome = (hash) => /^#?\/?$/.test(hash ?? '');
const go = (hash) => { if (location.hash !== hash) replacing = true; location.replace(hash); };
/** Done here: back to that screen if it is behind this one, else to the start and on from there. */
function finish(hash) {
  const same = (x) => x !== undefined && (x === hash || (isHome(x) && isHome(hash)));
  let to = at - 1;
  while (to >= 0 && !same(trail[to])) to--;
  if (to >= 0) return history.go(to - at);
  to = at - 1;
  while (to >= 0 && !(trail[to] !== undefined && isHome(trail[to]))) to--;
  if (to < 0) return go(hash);
  onward = hash; history.go(to - at);
}
function follow() {
  if (history.state?.n != null) at = history.state.n; else { if (!replacing) at++; history.replaceState({ n: at }, ''); }
  replacing = false; trail[at] = location.hash;
}

const lookHref = (latin, id) => `#/look/${encodeURIComponent(latin)}${id ? `/${id}` : ''}`;
const saveError = (e) => { console.warn(e); return t(store.isFull(e) ? 'full' : 'saveFail'); };

/* ── Pictures ───────────────────────────────────────────────── */

const canvasBlob = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/jpeg', 0.82));

/** Makes a photo small enough to keep: at most 1280 px, and a square of 240 px for the list. */
async function shrink(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await Promise.race([img.decode(), new Promise((_, no) => { setTimeout(() => no(new Error('slow picture')), 20000); })]);
    const draw = (w, hgt, sx, sy, sw, sh) => {
      const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(hgt)) });
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      return canvasBlob(c);
    };
    const { naturalWidth: w, naturalHeight: k } = img, scale = Math.min(1, 1280 / Math.max(w, k)), side = Math.min(w, k);
    return { full: await draw(w * scale, k * scale, 0, 0, w, k), thumb: await draw(240, 240, (w - side) / 2, (k - side) / 2, side, side) };
  } finally { URL.revokeObjectURL(url); }
}

function forget(key) { for (const u of Object.values(urls.get(key) ?? {})) URL.revokeObjectURL(u); urls.delete(key); }
function remember(key, pic) { forget(key); if (pic) urls.set(key, { thumb: URL.createObjectURL(pic.thumb), full: URL.createObjectURL(pic.full) }); }
const pictureOf = (p) => urls.get(p.id) ?? urls.get(`${p.id}/w`);

/** The plants first. A photo that can't be read is left out and doesn't stop the rest. */
async function loadAll() {
  photosRead = false;
  plants = await store.plants();
  loading = broken = false;
  if (!draft) render();
  for (const key of plants.flatMap((p) => [p.id, `${p.id}/w`])) try { remember(key, await store.photo(key)); } catch (e) { console.warn(e); return; }
  photosRead = true;
}
async function start() {
  try { await loadAll(); } catch (e) { console.warn(e); loading = false; broken = true; }
  if ((isHome(location.hash) || location.hash.startsWith('#/p/')) && !draft && !$('#ask').open) render();
}

/* ── What is known about a kind of plant ────────────────────── */

function kindOf(latin) {
  if (!species.has(latin)) species.set(latin, { latin, common: '', inat: null, wiki: '', info: null, credit: null, names: null, heard: [], pic: null, state: '' });
  return species.get(latin);
}

/** Text and picture from Wikipedia. Runs once per plant; a failed try can be made again. */
function learn(s) {
  if (s.state === 'busy' || s.state === 'ok') return s.work;
  s.state = 'busy';
  s.work = (async () => {
    try {
      const { info, files } = await sources.about(s.latin, s.wiki);
      const pic = await sources.picture(files).catch(() => null);
      if (pic) { s.pic = await shrink(pic.blob).catch(() => null); s.credit = s.pic && pic.credit; remember(`look/${s.latin}`, s.pic); }
      s.info = info; s.state = 'ok';
    } catch (e) { console.warn(e); s.state = 'failed'; }
  })();
  return s.work;
}

/** iNaturalist's names, with the English ones Pl@ntNet had besides. */
const withHeard = (s, n) => (n ? { ...n, en: uniqueNames([...n.en, ...s.heard]).slice(0, 12) } : null);

/** Every name the plant goes by. Asked for once until the app closes; true when something new is known. */
function learnNames(s) {
  return s.asking ??= (async () => {
    try {
      s.inat ??= await sources.numberOf(s.latin);
      if (s.inat) s.names = withHeard(s, (await sources.names([s.inat]))[s.inat]);
    } catch (e) { console.warn(e); }
    return Boolean(s.names);
  })();
}
/** The same for a plant you have, kept with it so it also works offline. */
async function addNames(p) {
  const s = kindOf(p.latin);
  s.inat ??= p.inat;
  if (!(s.names || await learnNames(s))) return;
  const now = findPlant(p.id);
  if (!now || now.names || now.latin !== s.latin) return;
  now.names = s.names;
  store.save(now, {}).catch((e) => console.warn(e));
  if (location.hash === `#/p/${p.id}`) render();
}

/** Fills in a saved plant that was added without a connection, or before its text had arrived. */
const completing = new Set();
async function complete(p) {
  const s = kindOf(p.latin);
  if (completing.has(p.id)) return;
  completing.add(p.id);
  s.wiki ||= p.wiki;
  await learn(s);
  completing.delete(p.id);
  const now = findPlant(p.id);
  if (s.state === 'ok' && now && now.latin === s.latin && !now.info) {
    now.info = s.info; now.credit = s.credit;
    try { await store.save(now, s.pic ? { [`${now.id}/w`]: s.pic } : {}); if (s.pic) remember(`${now.id}/w`, s.pic); } catch (e) { now.info = null; now.credit = null; s.state = 'failed'; toast(saveError(e)); }
  }
  if (location.hash === `#/p/${p.id}`) render();
}

const kindFields = (s) => ({ latin: s.latin, common: s.common, inat: s.inat, wiki: s.wiki, info: s.info, credit: s.credit, names: s.names });
const nameFor = (latin, common) => { const c = cardFor(cards, latin); return c && isExact(c, latin) ? c[lang()][0] : common ? capital(common) : latin; };
const isExact = (c, latin) => [c.latin, ...c.old].some((n) => fold(n) === fold(latin));
const samePlant = (a, b) => { const c = cardFor(cards, b); return fold(a) === fold(b) || Boolean(c && isExact(c, a) && isExact(c, b)); }; // also under an older name

/** What else it is called: in your language, then in English, without the name already shown. */
function otherNames(latin, names, shown) {
  const c = cardFor(cards, latin), card = c && isExact(c, latin) ? c : null, seen = uniqueNames([shown, latin]).length;
  const all = [...new Set([lang(), 'en'])].flatMap((l) => [...(card?.[l] ?? []), ...(names?.[l] ?? [])]);
  return uniqueNames([shown, latin, ...all]).slice(seen).map(capital);
}
/** Under the title of a plant */
function alsoCalled(s, shown) {
  const also = otherNames(s.latin, s.names, shown), c = cardFor(cards, s.latin);
  const old = uniqueNames([s.latin, ...(c && isExact(c, s.latin) ? [c.latin, ...c.old] : []), ...(s.names?.old ?? [])]).slice(1).filter((n) => n.includes(' ')).slice(0, 4);
  return h`${also.length > 0 && h`<p class="also">${t('also', { names: also.slice(0, 12).join(', ') })}</p>`}${old.length > 0 && h`<p class="also">${t('oldLatin')} <i lang="la">${old.join(', ')}</i></p>`}`;
}

/* ── Screens ────────────────────────────────────────────────── */

const top = (backHref, right) => h`<header class="top">
  ${backHref ? h`<a href="${backHref}">${icon.back}${t('back')}</a>` : h`<span class="brand">Plants</span>`}<nav>${right}</nav></header>`;
const thumb = (src) => (src ? h`<img class="thumb" src="${src}" alt="" loading="lazy">` : h`<span class="thumb">${icon.leaf}</span>`);
const out = (href, body, cls = 'link') => h`<a class="${cls}" href="${href}" target="_blank" rel="noopener">${body}</a>`;

function homeScreen() {
  const right = h`<a href="#/settings">${t('settings')}</a>`;
  if (loading) return h`${top(null, right)}<main><div class="hero"><h1>${t('myPlants')}</h1><p role="status">${t('working')}</p></div></main>`;
  if (broken) return h`${top(null, right)}<main><div class="hero"><h1>${t('myPlants')}</h1><p class="minus" role="alert">${t('loadFail')}</p></div><div class="row"><button class="btn" data-a="reload">${t('getInfo')}</button></div></main>`;
  if (!plants.length) {
    return h`${top(null, right)}<main><div class="hero"><h1>${t('welcome')}</h1><p>${t('welcomeText')}</p></div>
      <div class="row"><a class="btn" href="#/add">${t('addPlant')}</a></div>
      ${!installed() && h`<div class="stack"><a class="link" href="#/install">${t('putOnPhone')}</a></div>`}</main>`;
  }
  const list = [...plants].sort((a, b) => a.name.localeCompare(b.name, locale()));
  return h`${top(null, right)}<main><div class="hero"><h1>${t('myPlants')}</h1></div>
    <ul class="list plants">${list.map((p) => h`<li><a class="item" href="#/p/${p.id}">${thumb(pictureOf(p)?.thumb)}<span><strong>${p.name}</strong>
      <small>${p.room || (p.latin && h`<i lang="la">${p.latin}</i>`)}</small></span></a></li>`)}</ul></main>
    <div class="dock"><a class="btn wide" href="#/add">${t('addPlant')}</a></div>`;
}

/* Finding a plant: our own cards at once, the rest of the world after a short wait */

function searchScreen(id) {
  const p = id && findPlant(id);
  return h`${top(p ? `#/p/${id}` : '#/')}<main><div class="hero small"><h1>${t(p ? 'chooseKindTitle' : 'addPlant')}</h1></div>
    <form id="search" role="search" autocomplete="off"><label><span class="label">${t('searchLabel')}</span>
    <input id="q" type="search" maxlength="60" placeholder="${t('searchEx')}" value="${search.text}" autocapitalize="sentences" autocorrect="off" spellcheck="false" enterkeyhint="search"></label><button hidden></button></form>
    <div id="results">${results(id)}</div></main>`;
}

function results(id) {
  const row = (r) => h`<li><a class="item" href="${lookHref(r.latin, id)}">${r.thumb !== undefined && thumb(r.thumb)}<span><strong>${nameFor(r.latin, r.name)}</strong><small>${r.matched && !uniqueNames([nameFor(r.latin, r.name), r.latin]).some((n) => uniqueNames([n, r.matched]).length === 1) && `${capital(r.matched)}, `}<i lang="la">${r.latin}</i></small></span></a></li>`;
  const skip = !id && h`<div class="stack"><a class="link" href="#/new">${t('noSearch')}</a></div>`;
  const byPhoto = h`<div class="row gap"><a class="btn outline" href="${identifyHref(id)}">${t('identifyTitle')}</a></div>`;
  if (search.text.trim().length < 2) {
    const list = [...cards].sort((a, b) => a[lang()][0].localeCompare(b[lang()][0], locale()));
    return h`<p class="note">${t('searchNote')}</p>${byPhoto}<h2>${t('common')}</h2><ul class="list">${list.map((c) => row({ latin: c.latin, name: '' }))}</ul>${skip}`;
  }
  const own = findCards(cards, search.text), rows = own.map((c) => ({ latin: c.latin, name: '', thumb: '' }));
  for (const f of search.found) {
    const c = cardFor(cards, f.latin), exact = c && isExact(c, f.latin);
    const same = rows.find((r) => r.latin === (exact ? c.latin : f.latin));
    if (same) { if (!same.thumb) Object.assign(same, { thumb: f.thumb, credit: f.credit }); } else rows.push({ ...f, latin: exact ? c.latin : f.latin });
  }
  const credits = rows.filter((r) => r.thumb);
  const status = search.state === 'busy' ? t('searching') : search.state === 'failed' ? t('offline') : !rows.length ? t('nothing') : '';
  return h`<p class="note" role="status">${status}</p>${rows.length > 0 && h`<ul class="list">${rows.map(row)}</ul>`}
    ${credits.length > 0 && h`<details><summary>${t('photoCredits')}</summary>${credits.map((r) => h`<p class="note"><i lang="la">${r.latin}</i>: ${r.credit}, iNaturalist</p>`)}</details>`}
    ${search.state === 'done' && !rows.length && byPhoto}${search.state !== 'busy' && skip}`;
}

function type(text) {
  clearTimeout(searchTimer);
  search.stop?.abort();
  const mine = search = { text, state: text.trim().length < 2 ? '' : 'busy', found: [] };
  drawResults();
  if (!mine.state) return;
  searchTimer = setTimeout(async () => {
    mine.stop = new AbortController();
    const limit = setTimeout(() => mine.stop.abort(), 12000);
    try {
      mine.found = await sources.search(text.trim(), lang(), mine.stop.signal);
      for (const f of mine.found) { const c = cardFor(cards, f.latin), s = kindOf(c && isExact(c, f.latin) ? c.latin : f.latin); s.inat ??= f.inat; s.wiki ||= f.wiki; s.common ||= f.name; }
      mine.state = 'done';
    } catch { mine.state = 'failed'; }
    clearTimeout(limit);
    if (search === mine) drawResults();
  }, 450);
}
function drawResults() { const el = $('#results'); if (el) el.innerHTML = results(route().id).s; }

/* Finding a plant from a photo, with Pl@ntNet. Nothing is sent before someone taps Identify. */

function dropShot() { if (!shot) return; shot.stop?.abort(); if (shot.url) URL.revokeObjectURL(shot.url); shot = null; }
function setShot(pic) {
  shot.stop?.abort();
  if (shot.url) URL.revokeObjectURL(shot.url);
  Object.assign(shot, { pic, url: URL.createObjectURL(pic.thumb), state: '', found: [], error: '' });
}
const drawShot = (mine) => { if (shot === mine && route().view === identifyScreen) render(); };

/** The photo being identified, for a new plant or one you have. That one's own photo is suggested. */
function shotFor(id) {
  if (shot?.id === id) return shot;
  dropShot();
  const mine = shot = { id, pic: null, url: '', own: false, state: '', found: [], error: '' };
  if (id && urls.has(id)) store.photo(id).then((pic) => { if (pic && shot === mine && !mine.pic) { setShot(pic); mine.own = true; drawShot(mine); } }).catch(() => {});
  return mine;
}
const wasFound = (latin, id) => shot?.id === (id ?? '') && shot.found.some((f) => f.latin === latin);

function identifyScreen({ id }) {
  const s = shotFor(id), head = h`${top(id ? `#/add/${id}` : '#/add')}<main><div class="hero small"><h1>${t('identifyTitle')}</h1></div>`;
  const percent = (n) => n.toLocaleString(locale(), { style: 'percent' });
  const row = (f) => {
    const s = kindOf(f.latin), name = nameFor(f.latin, s.common), also = otherNames(f.latin, s.names ?? { en: s.heard }, name).slice(0, 4);
    return h`<li><a class="item" href="${lookHref(f.latin, id)}">${thumb(f.thumb)}<span><strong>${name}</strong><small><i lang="la">${f.latin}</i></small>${also.length > 0 && h`<small>${t('also', { names: also.join(', ') })}</small>`}</span><span class="score">${percent(f.score)}</span></a></li>`;
  };
  const credits = s.found.filter((f) => f.thumb);
  return h`${head}<div class="pick">${thumb(s.url)}<div>${s.pic ? h`<button class="btn outline small" data-a="pickShot">${t('changePhoto')}</button>` : h`<p class="note">${t('shotTip')}</p>`}</div>
    <input type="file" id="shot" accept="image/*" hidden></div>
    ${s.state === 'done' ? h`${s.found.length ? h`<h2>${t('maybe')}</h2><ul class="list">${s.found.map(row)}</ul><p class="notice">${t('guess')}</p>` : h`<p class="notice" role="status">${t('noPlantSeen')}</p>`}
      <p class="credit">${out('https://plantnet.org/', t('byPlantnet'), '')}</p>
      ${credits.length > 0 && h`<details><summary>${t('photoCredits')}</summary>${credits.map((f) => h`<p class="note"><i lang="la">${f.latin}</i>: ${f.credit}, iNaturalist</p>`)}</details>`}
      <div class="stack"><a class="link" href="#/add${id ? `/${id}` : ''}">${t('searchInstead')}</a></div>`
    : s.pic && h`<p class="note" role="status">${s.state === 'busy' ? t('identifying') : t('sentTo')}</p>`}</main>
    ${s.state !== 'done' && h`<div class="dock"><p class="error" role="alert">${s.error}</p>${s.pic ? h`<button class="btn wide" data-a="identify" ${s.state === 'busy' ? new Html('disabled') : ''}>${t('identify')}</button>`
      : h`<button class="btn wide" data-a="pickShot">${t('takePhoto')}</button>`}</div>`}`;
}

const shotProblem = (e) => t({ noKey: 'keyNone', badKey: 'keyBad', limit: 'keyLimit', noAnswer: 'noAnswer' }[e.code] ?? 'identifyFail');

/** Pictures and names in your language for what Pl@ntNet found. */
async function dress(mine) {
  const { found } = mine;
  await Promise.all(found.map(async (f) => {
    const hit = (await sources.search(f.latin, lang(), mine.stop.signal).catch(() => [])).find((r) => samePlant(r.latin, f.latin));
    if (!hit) return;
    const s = kindOf(f.latin);
    s.inat ??= hit.inat; s.wiki ||= hit.wiki; if (hit.name) s.common = hit.name;
    Object.assign(f, { thumb: hit.thumb, credit: hit.credit });
  }));
  const kinds = found.map((f) => kindOf(f.latin)).filter((s) => s.inat && !s.names);
  const all = kinds.length ? await sources.names(kinds.map((s) => s.inat), mine.stop.signal).catch(() => ({})) : {};
  for (const s of kinds) s.names = withHeard(s, all[s.inat]);
  if (mine.found === found) drawShot(mine);
}

/* One kind of plant, before it is added */

function lookScreen(latin, id) {
  const s = kindOf(latin);
  const again = () => { if (route().latin === latin) render(); };
  if (!s.state) learn(s).then(again);
  if (!s.names && !s.asking) learnNames(s).then((yes) => yes && again());
  const pic = urls.get(`look/${latin}`);
  return h`${top(wasFound(latin, id) ? identifyHref(id) : id ? `#/add/${id}` : '#/add')}<main>${photoBox(pic?.full, s.credit, s.state === 'busy')}
    <div class="title"><h1>${nameFor(latin, s.common)}</h1><p class="latin"><i lang="la">${latin}</i></p>${alsoCalled(s, nameFor(latin, s.common))}</div>
    ${careParts(latin)}${aboutParts(s)}${readMore(s)}</main>
    <div class="dock">${id ? h`<button class="btn wide" data-a="choose" data-id="${id}">${t('chooseThis')}</button>` : h`<a class="btn wide" href="#/new/${encodeURIComponent(latin)}">${t('addThis')}</a>`}</div>`;
}

const photoBox = (src, credit, waiting) => (src || waiting) && h`<figure class="photo">${src ? h`<img src="${src}" alt="">` : h`<span>${icon.leaf}</span>`}</figure>
  ${src && credit && h`<p class="credit">${out(credit.page, t('photoBy', { by: credit.by }), '')}, ${credit.licenceUrl ? out(credit.licenceUrl, credit.licence, '') : credit.licence}</p>`}`;

const number = (n) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
function sizeText(size) {
  if (size === 'long') return t('long');
  const [lo, hi] = size, metres = hi >= 100, one = (n) => number(metres ? n / 100 : n), unit = metres ? 'm' : 'cm';
  return lo ? `${one(lo)}–${one(hi)} ${unit}` : t('upTo', { x: `${one(hi)} ${unit}` });
}

function careParts(latin) {
  const c = cardFor(cards, latin);
  if (!c) return h`<h2>${t('care')}</h2><p>${t('noCard')}</p><p class="notice">${t('toxicUnknown')}</p>`;
  const row = (label, text, tone) => h`<div><dt>${label}</dt><dd class="${tone ?? ''}">${text}</dd></div>`;
  const people = { no: 'peopleNo', skin: 'peopleSkin', yes: 'peopleYes', bad: 'peopleBad' }[c.people] ?? 'unknown';
  const pets = { no: 'petsNo', yes: 'petsYes', bad: 'petsBad' }[c.pets] ?? 'unknown';
  const red = (v) => (v === 'yes' || v === 'bad' ? 'minus' : '');
  return h`<h2>${t('care')}</h2>${!isExact(c, latin) && h`<p class="note">${t('genusCard', { latin: c.latin.split(' ')[0] })}</p>`}
    <dl class="facts">${row(t('light'), t(c.light))}
      ${row(t('water'), `${t(c.water)}${c.winter ? `. ${t('winter')}` : ''}`)}
      ${row(t('temp'), t(`t${c.temp[0]}`, { n: c.temp.slice(1) }))}
      ${c.size && row(t('size'), sizeText(c.size))}
      ${row(t('people'), t(people), red(c.people))}${row(t('pets'), t(pets), red(c.pets))}</dl>
    <p class="tip">${c.tip[lang()]}</p>${(red(c.people) || red(c.pets)) && h`<p class="note">${t('help')}</p>`}`;
}

/** s: a kind of plant, or a saved plant with the same fields */
function aboutParts(s) {
  const live = species.get(s.latin), info = s.info, text = info?.[lang()] ?? info?.en;
  const waiting = !info && live?.state === 'busy';
  return h`<h2>${t('about')}</h2>${text ? h`<p lang="${info[lang()] ? lang() : 'en'}">${text.text}</p>
      <p class="credit">${!info[lang()] && `${t('inEnglish')} `}${t('fromWiki')} ${out('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0', '')}</p>`
    : waiting ? h`<p class="note" role="status">${t('loading')}</p>`
      : info ? h`<p class="note">${t('noText')}</p>` : h`<p class="note">${t('noInfo')}</p><button class="link" data-a="again" data-latin="${s.latin}">${t('getInfo')}</button>`}`;
}

function readMore(s) {
  const page = s.info?.[lang()] ?? s.info?.en, c = cardFor(cards, s.latin);
  const list = [page && ['Wikipedia', 'summary', page.url],
    ['iNaturalist', 'seen', s.inat ? `https://www.inaturalist.org/taxa/${s.inat}` : `https://www.inaturalist.org/taxa/search?q=${encodeURIComponent(s.latin)}`], ...(c ? sourcesOf(c) : [['NC State Extension', 'care', `https://plants.ces.ncsu.edu/find_a_plant/?q=${encodeURIComponent(s.latin)}`]])].filter(Boolean);
  return h`<h2>${t('readMore')}</h2><ul class="list">${list.map(([name, what, url]) => h`<li>${out(url, h`<strong>${name}</strong><small>${t(`source${capital(what)}`)}</small>`, 'item')}</li>`)}</ul>`;
}

/* One of your plants */

function plantScreen(p) {
  const own = urls.get(p.id), wiki = urls.get(`${p.id}/w`);
  if (p.latin && !p.info && kindOf(p.latin).state !== 'failed') complete(p);
  if (p.latin && !p.names) addNames(p);
  return h`${top('#/', h`<a href="#/p/${p.id}/edit">${t('edit')}</a>`)}<main>${photoBox((own ?? wiki)?.full, own ? null : p.credit)}
    <div class="title"><h1>${p.name}</h1>${p.latin && h`<p class="latin"><i lang="la">${p.latin}</i></p>`}${p.room && h`<p>${p.room}</p>`}${p.latin && alsoCalled(p, p.name)}</div>
    ${p.notes && h`<p class="notes">${p.notes}</p>`}
    ${p.latin ? h`${careParts(p.latin)}${aboutParts(p)}${readMore(p)}<div class="stack"><a class="link" href="#/add/${p.id}">${t('changeKind')}</a></div>`
      : h`<h2>${t('care')}</h2><p>${t('noKindText')}</p><div class="row gap"><a class="btn" href="#/add/${p.id}">${t('chooseKind')}</a></div>`}</main>`;
}

function formDraft(p, latin) {
  if (p) return { id: p.id, name: p.name, room: p.room, notes: p.notes, photo: undefined, error: '' };
  const pic = latin && wasFound(latin) ? shot.pic : undefined; // the photo it was identified from
  return { id: null, latin, name: latin ? nameFor(latin, kindOf(latin).common) : '', room: '', notes: '', photo: pic, photoUrl: pic && URL.createObjectURL(pic.thumb), error: '' };
}

function formScreen(d) {
  const p = d.id && findPlant(d.id);
  const src = d.photo ? d.photoUrl : d.photo === null ? '' : p ? urls.get(p.id)?.thumb : '';
  const rooms = [...new Set(plants.map((x) => x.room).filter(Boolean))].sort();
  return h`${top(p ? `#/p/${p.id}` : d.latin ? lookHref(d.latin) : '#/add')}<main><div class="hero small"><h1>${t(p ? 'editPlant' : 'newPlant')}</h1></div><form id="form" novalidate autocomplete="off">
    <div class="pick">${thumb(src)}<div><button type="button" class="btn outline small" data-a="pickPhoto">${t(src ? 'changePhoto' : 'takePhoto')}</button>
      ${src && h`<button type="button" class="link" data-a="removePhoto">${t('removePhoto')}</button>`}</div><input type="file" id="photo" accept="image/*" hidden></div>
    <label class="field"><span>${t('name')}</span><input data-f="name" maxlength="80" value="${d.name}" autocapitalize="sentences"></label>
    <label class="field"><span>${t('room')}</span><input data-f="room" maxlength="60" placeholder="${t('roomEx')}" value="${d.room}" list="rooms" autocapitalize="sentences"></label><datalist id="rooms">${rooms.map((r) => h`<option value="${r}"></option>`)}</datalist>
    <label class="field"><span>${t('notes')}</span><textarea data-f="notes" maxlength="4000" rows="4" placeholder="${t('notesEx')}" autocapitalize="sentences">
${d.notes}</textarea></label>
    ${p && h`<div class="stack"><button type="button" class="link danger" data-a="remove">${t('removePlant')}</button></div>`}
    <button hidden></button></form></main>
    <div class="dock"><p class="error" role="alert">${d.error}</p><button class="btn wide" data-a="save">${t('save')}</button></div>`;
}

const segment = (action, options, current) => h`<div class="segment" role="group">${options.map(([v, label]) =>
  h`<button type="button" data-a="${action}" data-v="${v}" aria-pressed="${String(v === current)}">${label}</button>`)}</div>`;

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);

function installScreen() {
  const steps = (kind) => h`<ol class="steps">${[1, 2, 3].map((n) => h`<li>${t(kind + n)}</li>`)}</ol>`;
  const copy = h`<div class="row gap"><button class="btn outline" data-a="copyLink">${t('copyLink')}</button></div>`;
  const apple = h`${steps('apple')}<p class="note">${t('appleNote')}</p>`;
  const android = installEvent ? h`<div class="row"><button class="btn" data-a="install">${t('installDo')}</button></div>` : steps('android');
  const body = installed() ? h`<p>${t('installedText')}</p><div class="row gap"><a class="btn" href="#/">${t('start')}</a></div>`
    : isApple ? h`${apple}${copy}` : isAndroid ? h`${android}${!installEvent && copy}` : h`<h2>Android</h2>${steps('android')}<h2>iPhone</h2>${apple}${copy}`;
  return h`${top('#/')}<main><div class="hero"><h1>${t('putOnPhone')}</h1></div>${body}</main>`;
}

function settingsScreen() {
  return h`${top('#/')}<main><div class="hero"><h1>${t('settings')}</h1></div>
    <p class="label">${t('language')}</p>${segment('lang', [['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch']], lang())}
    <p class="label field">${t('appearance')}</p>${segment('theme', [['auto', t('auto')], ['light', t('light_')], ['dark', t('dark')]], settings.theme)}
    ${!installed() && h`<div class="stack"><a class="link" href="#/install">${t('putOnPhone')}</a></div>`}
    <h2>${t('data')}</h2><p class="note">${t('dataText')}</p>
    <div class="row gap"><button class="btn outline" data-a="backup" ${busy ? new Html('disabled') : ''}>${busy ? t('working') : t('backup')}</button><button class="btn outline" data-a="pickRestore">${t('restore')}</button>
    <input type="file" id="restore" accept="application/json,.json" hidden></div>
    <h2>${t('sources')}</h2><p class="note">${t('sourcesText')}</p><p class="note">${t('privacy')}</p></main>`;
}

/* ── Drawing the right screen ───────────────────────────────── */

function route() {
  const [, a, x, y] = location.hash.split('/').map((s) => { try { return decodeURIComponent(s); } catch { return ''; } });
  if (a === 'settings') return { view: settingsScreen };
  if (a === 'install') return { view: installScreen };
  if (a === 'add') return { id: x, view: () => searchScreen(x) };
  if (a === 'identify') return { id: x ?? '', view: identifyScreen };
  if (a === 'look' && x) return { latin: x, id: y, view: () => lookScreen(x, y) };
  if (a === 'new') return { key: `new/${x ?? ''}`, draft: () => formDraft(null, x ?? ''), view: formScreen };
  if (a !== 'p' || loading || broken) return { view: homeScreen };
  const p = findPlant(x);
  if (!p) return { view: () => h`${top('#/')}<main><div class="hero"><h1>${t('notFound')}</h1></div></main>` };
  if (y === 'edit') return { p, key: `edit/${x}`, draft: () => formDraft(p), view: formScreen };
  return { p, view: () => plantScreen(p) };
}

function render() {
  const r = route();
  if (draft && draft.key !== r.key) { if (draft.photoUrl) URL.revokeObjectURL(draft.photoUrl); draft = null; }
  if (r.key && !draft) draft = { ...r.draft(), key: r.key };
  document.documentElement.lang = lang();
  setTheme(settings.theme);
  let page;
  try { page = r.view(draft ?? r); } catch (e) { console.warn(e); page = h`${top('#/')}<main><div class="hero"><p class="minus" role="alert">${t('screenFail')}</p></div></main>`; }
  $('#app').innerHTML = page.s;
}

function showError(message) {
  draft.error = message;
  const el = $('.dock .error');
  if (el) el.textContent = message;
}

/* ── What the buttons do ────────────────────────────────────── */

const actions = {
  reload() { location.reload(); },
  copyLink() { navigator.clipboard.writeText(location.href).then(() => toast(t('copied')), () => toast(location.href)); },
  lang({ v }) { settings.lang = v; store.saveSettings(settings); render(); },
  theme({ v }) { settings.theme = v; store.saveSettings(settings); render(); },
  async install() { const e = installEvent; installEvent = null; await e?.prompt(); render(); },

  again({ latin }) {
    const { p } = route(), s = kindOf(latin);
    s.asking = null;
    if (p) { complete(p); render(); } else { s.state = ''; render(); }
  },
  pickShot() { $('#shot').click(); },
  async identify() {
    const mine = shot;
    if (!mine?.pic || mine.state === 'busy') return;
    const { pic } = mine, stop = new AbortController();
    Object.assign(mine, { state: 'busy', error: '', found: [], stop }); render();
    const current = () => shot === mine && mine.pic === pic && mine.stop === stop && !stop.signal.aborted;
    try {
      const found = [];
      for (const f of await sources.identify(pic.full, stop.signal)) {
        const c = cardFor(cards, f.latin), latin = c && isExact(c, f.latin) ? c.latin : f.latin;
        if (found.some((x) => x.latin === latin)) continue; // the same plant under an older name
        if (lang() === 'en') kindOf(latin).common ||= f.names[0] ?? '';
        kindOf(latin).heard = f.names;
        found.push({ latin, score: f.score, thumb: '' });
      }
      if (!current()) return;
      Object.assign(mine, { state: 'done', found }); dress(mine);
    } catch (e) { if (!current()) return; Object.assign(mine, { state: '', error: shotProblem(e) }); }
    drawShot(mine);
  },

  pickPhoto() { $('#photo').click(); },
  removePhoto() { if (draft.photoUrl) URL.revokeObjectURL(draft.photoUrl); draft.photo = null; draft.photoUrl = ''; render(); },

  async save() {
    const d = draft;
    if (busy) return;
    if (!d.name.trim()) return showError(t('errName'));
    const old = d.id && findPlant(d.id);
    if (d.id && !old) return go('#/');
    const s = d.latin ? kindOf(d.latin) : null, id = old?.id ?? uid();
    const p = { ...(old ?? { id, created: Date.now(), latin: '', common: '', inat: null, wiki: '', info: null, credit: null, ...(s && kindFields(s)) }),
      name: d.name.trim(), room: d.room.trim(), notes: d.notes.trim() };
    const photos = {};
    if (d.photo !== undefined) photos[id] = d.photo;
    if (!old && s?.pic) photos[`${id}/w`] = s.pic;
    const button = $('.dock button');
    busy = true; button.disabled = true;
    try { await store.save(p, photos); } catch (e) { if (draft === d) showError(saveError(e)); return; } finally { busy = false; button.disabled = false; }
    if (old) Object.assign(old, p); else plants.push(p);
    for (const [key, pic] of Object.entries(photos)) remember(key, pic);
    store.keep();
    if (!old) search = { text: '', state: '', found: [] };
    finish(`#/p/${id}`);
  },

  /** Gives a plant you already have its kind, or another one. */
  async choose({ id }) {
    const p = findPlant(id), s = kindOf(route().latin);
    if (!p) return go('#/');
    const next = { ...p, ...kindFields(s) }, photos = { [`${id}/w`]: s.pic };
    if (wasFound(s.latin, id) && !shot.own && photosRead && !urls.has(id)) photos[id] = shot.pic; // it had no photo of its own
    try { await store.save(next, photos); } catch (e) { return toast(saveError(e)); }
    Object.assign(p, next);
    for (const [key, pic] of Object.entries(photos)) remember(key, pic);
    search = { text: '', state: '', found: [] };
    finish(`#/p/${id}`);
  },

  async remove() {
    const { p } = route();
    if (!(await ask(t('removeAsk', { name: p.name }), t('remove')))) return;
    try { await store.remove(p.id); } catch (e) { return toast(saveError(e)); }
    plants = plants.filter((x) => x.id !== p.id);
    forget(p.id); forget(`${p.id}/w`);
    finish('#/'); toast(t('removed'));
  },

  async backup() {
    if (busy) return;
    busy = true; render();
    try {
      const photos = {};
      for (const key of plants.flatMap((p) => [p.id, `${p.id}/w`])) {
        const f = await store.photo(key);
        if (f) photos[key] = { full: await asText(f.full), thumb: await asText(f.thumb) };
      }
      const name = `plants-${today()}.json`, file = new File([JSON.stringify({ app: 'plants', saved: today(), plants, photos })], name, { type: 'application/json' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(file);
      Object.assign(document.createElement('a'), { href: url, download: name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { console.warn(e); toast(t('saveFail')); } finally { busy = false; if (location.hash === '#/settings') render(); }
  },
  pickRestore() { $('#restore').click(); },
};

const asText = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const asBlob = (text) => new Blob([Uint8Array.from(atob(text.split(',')[1]), (c) => c.charCodeAt(0))], { type: text.slice(5, text.indexOf(';')) });

async function restore(file) {
  let data, photos;
  try {
    data = readBackup(await file.text(), uid);
    photos = Object.fromEntries(Object.entries(data.photos).map(([key, f]) => [key, { full: asBlob(f.full), thumb: asBlob(f.thumb) }]));
  } catch { return toast(t('restoreFail')); }
  if (!(await ask(t('restoreAsk', { n: data.plants.length }), t('restore')))) return;
  try { await store.replaceAll(data.plants, photos); } catch (e) { return toast(saveError(e)); }
  for (const key of [...urls.keys()]) if (!key.startsWith('look/')) forget(key);
  await loadAll(); store.keep(); render(); toast(t('restored'));
}

async function newPhoto(file) {
  const d = draft;
  let pic;
  try { pic = await shrink(file); } catch { return toast(t('badPhoto')); }
  if (!d || draft !== d) return;
  if (d.photoUrl) URL.revokeObjectURL(d.photoUrl);
  d.photo = pic; d.photoUrl = URL.createObjectURL(pic.thumb);
  render();
}

async function newShot(file) {
  const mine = shot;
  let pic;
  try { pic = await shrink(file); } catch { return toast(t('badPhoto')); }
  if (!mine || shot !== mine) return;
  setShot(pic); mine.own = false; drawShot(mine);
}

/* ── Events ─────────────────────────────────────────────────── */

document.addEventListener('click', (ev) => {
  const back = ev.target.closest('.top > a');
  if (back && at > 0 && trail[at - 1] !== undefined && (trail[at - 1] === back.hash || (isHome(trail[at - 1]) && isHome(back.hash)))) { ev.preventDefault(); return history.back(); }
  const el = ev.target.closest('[data-a]');
  if (el) actions[el.dataset.a](el.dataset);
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); if (ev.target.id === 'search') $('#q').blur(); else actions.save(); });
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.id === 'q') type(el.value);
  if (!draft || !el.dataset.f) return;
  draft[el.dataset.f] = el.value;
  if (draft.error) showError('');
});
document.addEventListener('change', (ev) => {
  const [file] = ev.target.files ?? [];
  if (!file) return;
  if (ev.target.id === 'photo') newPhoto(file);
  if (ev.target.id === 'shot') { newShot(file); ev.target.value = ''; }
  if (ev.target.id === 'restore') { restore(file); ev.target.value = ''; }
});

let shown = '';
addEventListener('hashchange', () => {
  follow();
  if (onward) { const next = onward; onward = ''; location.hash = next; return; }
  if (isHome(location.hash)) search = { text: '', state: '', found: [] };
  if (!/^#\/(identify|look|new)/.test(location.hash)) dropShot();
  render();
  if (location.hash !== shown) scrollTo(0, 0);
  shown = location.hash;
  if (location.hash.startsWith('#/add')) $('#q')?.focus({ preventScroll: true });
});
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installEvent = ev; if (location.hash === '#/install') render(); });
onSystemTheme(() => setTheme(settings.theme));
store.onOutsideChange(start);

history.replaceState({ n: at }, '');
render();
shown = location.hash;
start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
