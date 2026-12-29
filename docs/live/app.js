import * as core from './core.js';
import * as store from './store.js';
import * as feed from './feed.js';
import * as maps from './map.js';
import { sources } from './sources.js';
import { texts } from './text.js';
import { h, icon } from './ui.js';
import { setTheme, onSystemTheme } from '../shared/theme.js';
import * as phone from './phone.js';
import weather, { word } from './topics/weather.js';
import aurora from './topics/aurora.js';
import alerts, { status, headline } from './topics/alerts.js';
import map from './topics/map.js';
import sky from './topics/sky.js';
import power from './topics/power.js';
import rockets from './topics/rockets.js';
import look from './topics/look.js';

// What the first screen shows, in order. A new topic is one more file in topics/ and its name here.
//   title, place (needs one), tile and page (the sources each uses, or a function that says), card(c) for the first screen, view(c) for its own page,
//   draw(c, root) for its canvases, shown(c) when it isn't for every place, redraw(c) when it can paint without a new page
const topics = [weather, aurora, alerts, map, sky, rockets, power];
const pages = [...topics, look]; // has a page but no place on the first screen

/* ── Basics ─────────────────────────────────────────────────── */

const native = globalThis.Capacitor?.isNativePlatform?.() ? globalThis.Capacitor : null; // set inside the Android app
const APK = 'https://github.com/Goose812/apps/releases/download/live/live.apk';
const $ = (s) => document.querySelector(s);
const state = store.load();
let newer = '';                                              // a newer version of the Android app, when there is one
let finder = { text: '', list: null, note: '', busy: false }; // the page for choosing a place
let toastTimer, searchTimer;
const opened = new Set();                                    // folded parts that have been opened
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
const installed = () => !!native || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const t = (key, v = {}) => texts[state.lang][key].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const locale = () => (state.lang === 'sv' ? 'sv-SE' : 'en-GB');
const show = (at, options, zone) => { try { return new Date(at).toLocaleString(locale(), { ...options, timeZone: zone }); } catch { return new Date(at).toLocaleString(locale(), options); } };
const clock = (at, zone) => show(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, zone);
const day = (at, zone) => show(at, { weekday: 'short' }, zone).replace(/^./, (x) => x.toUpperCase());
const date = (at, zone) => show(at, { day: 'numeric', month: 'long' }, zone);
const dateOf = (at) => new Date(at).toDateString();
/** "18:05" today, otherwise with the day. */
const moment = (at) => (dateOf(at) === dateOf(Date.now()) ? clock(at) : `${show(at, Math.abs(at - Date.now()) < 6 * 864e5 ? { weekday: 'short' } : { day: 'numeric', month: 'short' })} ${clock(at)}`);
const n = (v, digits = 0) => (v === null || v === undefined ? '–' : v.toLocaleString(locale(), { maximumFractionDigits: digits, minimumFractionDigits: v ? digits : 0 }));
const deg = (v) => `${String(Math.round(v)).replace(/^-0$/, '0').replace('-', '−')}°`;
const link = (url, text) => h`<a class="link inline" href="${url}" target="_blank" rel="noopener">${text}</a>`;
const again = (id) => h`<button class="btn outline small" data-a="again" data-v="${id}">${t('retry')}</button>`;

/** The place, with its price area. The same object until something changes. */
let standing = {};
function spot() {
  if (!state.place) return null;
  if (standing.from !== state.place || standing.area !== state.area || standing.lang !== state.lang) standing = { from: state.place, area: state.area, lang: state.lang, place: { ...state.place, lang: state.lang, area: state.area ?? core.powerArea(state.place) } };
  return standing.place;
}
const now = () => pages.find((x) => x.id === where());
const redraw = () => { const x = now(); if (x?.redraw) x.redraw(context()); else if (where() === '') render(); };
const listOf = (v, c) => (typeof v === 'function' ? v(c) : v);
const onHome = (c) => topics.filter((x) => !state.hidden.includes(x.id) && (c.place || !x.place) && (!x.shown || x.shown(c)));

/** Everything a topic needs to know, made anew for each drawing. */
function context() {
  const root = $('#app'), side = parseFloat(getComputedStyle(root).paddingLeft) * 2, place = spot();
  return {
    lang: state.lang, now: Date.now(), today: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' }), native: !!native, apple: isApple, apk: APK, place, width: Math.max(240, Math.floor(root.clientWidth - side)),
    nearSweden: !!place && place.lat > 54.5 && place.lat < 69.5 && place.lon > 9 && place.lon < 25,
    t, clock, day, date, dayAt: (at, zone) => show(at, { dateStyle: 'short' }, zone), moment, n, deg, link, again, hour: (at, zone) => Number(clock(at, zone).slice(0, 2)),
    layers: state.layers ?? (native ? ['rain', 'planes'] : ['rain', 'ships']), set(change) { Object.assign(state, change); store.save(state); render(); refresh(); }, redraw,
    entry: (id) => feed.get(id, place), fresh: (id) => feed.fresh(id, place),
    /** When something came, or that its source can't be reached. Shown with every piece of data. */
    stamp(id) {
      const e = feed.get(id, place), x = sources[id].name;
      if (e.error) return h`<span class="stamp bad">${e.error === 'limit' ? t('limit', { x }) : e.data ? t('old', { x, t: moment(e.at) }) : t('cantReach', { x })}${!e.data && e.error !== 'limit' && location.hash.length > 2 && h`<br>${again(id)}`}</span>`;
      return h`<span class="stamp">${e.data ? t('updated', { t: moment(e.at) }) : t('getting', { x })}</span>`;
    },
  };
}

function toast(text) {
  const el = $('#toast'); el.textContent = text; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3000);
}

/* ── Screens ────────────────────────────────────────────────── */

const top = (back, right) => h`<header class="top">${back ? h`<a href="${typeof back === 'string' ? back : '#/'}">${icon.back}${t('back')}</a>` : h`<span class="brand">Live</span>`}<nav>${right}</nav></header>`;
const titleOf = (x, c) => t(typeof x.title === 'function' ? x.title(c) : x.title);
const segment = (action, options, current) => h`<div class="segment" role="group">${options.map(([v, label]) => h`<button type="button" data-a="${action}" data-v="${v}" aria-pressed="${String(v === current)}">${label}</button>`)}</div>`;

function home(c) {
  const s = status(c), list = onHome(c);
  const alarm = s.mine.length > 0 && h`<a class="banner" href="#/alerts">${icon.alert}<span><strong>${headline(c, s)}</strong>${s.mine[0].text[c.lang].slice(0, 140)}${s.mine[0].text[c.lang].length > 140 && '…'}</span></a>`;
  return h`${top(false, h`<a href="#/settings">${t('settings')}</a>`)}<main>${alarm}
    ${c.place ? h`<h1 class="where"><a href="#/place">${c.place.name}${icon.pin}</a></h1>`
    : h`<div class="hero"><h1>${t('welcome')}</h1><p>${t('welcomeText')}</p></div><div class="row start"><a class="btn" href="#/place">${t('choosePlace')}</a></div>`}
    <div class="tiles">${list.map((x) => { const k = x.card(c); return h`<a class="tile ${k.wide ? 'wide' : ''} ${k.alarm ? 'alarmed' : ''}" href="#/${x.id}"><span class="words"><span class="caps">${titleOf(x, c)}</span>${k.head && h`<strong>${k.head}</strong>`}<small>${k.line}</small></span>${k.pic && h`<span class="pic">${k.pic}</span>`}</a>`; })}</div>
    ${newer && h`<div class="stack"><a class="link" href="${APK}">${t('update', { v: newer })}</a></div>`}${!installed() && h`<div class="stack"><a class="link" href="#/install">${t('putOnPhone')}</a></div>`}</main>`;
}

function topicPage(x, c) {
  if (x.place && !c.place) return h`${top(true)}<main><div class="hero"><h1>${titleOf(x, c)}</h1></div><a class="btn" href="#/place">${t('choosePlace')}</a></main>`;
  return h`${top(x.back ?? true, h`<span class="here">${titleOf(x, c)}${c.place && x.place && h`<small>${c.place.name}</small>`}</span>`)}<main class="${x.full ? 'full' : ''}">${x.view(c)}</main>`;
}

const results = () => h`${finder.note && h`<p class="note">${finder.note}</p>`}${finder.list && h`<ul class="list">${finder.list.map((p, i) => h`<li><button class="item" data-a="found" data-v="${i}"><span><strong>${p.name}</strong><small>${p.where}</small></span></button></li>`)}</ul>`}`;
function placePage() {
  return h`${top(true)}<main><div class="hero"><h1>${t('choosePlace')}</h1></div>
    <button class="btn wide" data-a="locate">${t('usePhone')}</button><p class="note" id="geo" role="status"></p>
    <label class="field"><span>${t('search')}</span><input id="find" type="text" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="${t('searchEx')}" value="${finder.text}"></label><div id="results" aria-live="polite">${results()}</div>
    ${state.recent.length > 0 && h`<h2>${t('recent')}</h2><div class="chips">${state.recent.map((p, i) => h`<button data-a="recent" data-v="${i}" aria-pressed="${String(p.name === state.place?.name)}">${p.name}</button>`)}</div>`}
    <p class="note low">${t('placeNote')}</p></main>`;
}

function installPage() {
  const apple = h`<ol class="steps">${[1, 2, 3].map((i) => h`<li>${t('apple' + i)}</li>`)}</ol><p class="note">${t('appleNote')}</p><div class="row gap"><button class="btn outline" data-a="copyLink">${t('copyLink')}</button></div>`;
  const android = h`<a class="btn wide" href="${APK}">${t('download')}</a><p class="note">${t('androidNote')}</p>`;
  const body = installed() ? h`<p>${t('installedText')}</p><div class="row gap"><a class="btn" href="#/">${t('start')}</a></div>` : isApple ? apple : isAndroid ? android : h`<h2>Android</h2>${android}<h2>iPhone</h2>${apple}`;
  return h`${top(true)}<main><div class="hero"><h1>${t('putOnPhone')}</h1></div>${body}</main>`;
}

const CC = 'https://creativecommons.org/licenses/by/4.0/';
function settingsPage() {
  const list = [
    ['https://open-meteo.com/', 'srcWeather', h`${link(CC, 'CC BY 4.0')}. ${t('shortened')}`], ['https://www.geonames.org/', 'srcGeo', link(CC, 'CC BY 4.0')], ['https://www.smhi.se/data/om-smhis-data/villkor-for-anvandning', 'srcSmhi', h`${link(CC, 'CC BY 4.0')}. ${t('smhiRest')} ${t('smhiSource')}`],
    ['https://www.swpc.noaa.gov/', 'srcNoaa', t('noaaNote')], ['https://www.sverigesradio.se/vma', 'srcSr'], ['https://www.krisinformation.se/', 'srcKris'], ['https://polisen.se/aktuellt/polisens-nyheter/', 'srcPolice'],
    ['https://atmosphere.copernicus.eu/', 'srcAir', t('airSource')], ['https://www.elprisetjustnu.se', 'srcPower'], ['https://celestrak.org/', 'srcOrbit', t('meteorSource')], ['https://www.digitraffic.fi/en/marine-traffic/', 'srcShips', h`${link(CC, 'CC BY 4.0')}. ${t('shortened')}`],
    ['https://www.havochvatten.se/badplatser-och-badvatten.html', 'srcBathing'], ['https://earthquake.usgs.gov/', 'srcQuakes'], ['https://data.trafikverket.se/', 'srcRoads', link('https://creativecommons.org/publicdomain/zero/1.0/deed.sv', 'CC0')], ['https://www.mcf.se/', 'srcBan'],
    ['https://adsb.lol/', 'srcAdsb', h`${t('adsbNote')} ${link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL')}`], ['https://www.inaturalist.org/', 'srcNature', t('natureSource')], ['https://thespacedevs.com/', 'srcRockets'], ['https://open-meteo.com/en/docs/marine-weather-api', 'srcSea', h`${link(CC, 'CC BY 4.0')}. ${t('seaSource')}`],
    ['https://en.ilmatieteenlaitos.fi/open-data', 'srcLightning', link(CC, 'CC BY 4.0')], ['https://eonet.gsfc.nasa.gov/', 'srcVolcanoes', t('volcanoSource')], ['https://pollenrapporten.se/', 'srcPollen', link('https://creativecommons.org/licenses/by-nd/4.0/', 'CC BY-ND 4.0')],
    ['https://www.naturalearthdata.com/', 'srcMap'],
  ];
  return h`${top(true)}<main><div class="hero"><h1>${t('settings')}</h1></div>
    <p class="label">${t('language')}</p>${segment('lang', [['en', 'English'], ['sv', 'Svenska']], state.lang)}
    <p class="label field">${t('appearance')}</p>${segment('theme', [['auto', t('auto')], ['light', t('lightMode')], ['dark', t('darkMode')]], state.theme)}
    <p class="label field">${t('firstScreen')}</p><div class="chips" role="group">${topics.map((x) => h`<button data-a="tile" data-v="${x.id}" aria-pressed="${String(!state.hidden.includes(x.id))}">${titleOf(x, context())}</button>`)}</div><p class="note">${t('firstScreenNote')}</p>
    <div class="stack">${native && state.place && h`<button class="link" data-a="widget">${t('addWidget')}</button>`}<a class="link" href="#/place">${t('choosePlace')}</a>${!installed() && h`<a class="link" href="#/install">${t('putOnPhone')}</a>`}</div>
    <h2>${t('official')}</h2><p class="muted">${t(native ? 'officialApp' : 'officialText')}</p>
    <h2>${t('sources')}</h2><p class="muted">${t('sourcesText')}</p><ul class="credits">${list.map(([url, key, note]) => h`<li>${link(url, t(key))}${note && h`<small>${note}</small>`}</li>`)}</ul></main>`;
}

/* ── Drawing the right screen ───────────────────────────────── */

const where = () => { const a = location.hash.split('/')[1] || ''; return a === 'flights' ? 'map' : a; }; // its old name
let last = '';
function render() {
  const a = where(), c = context(), topic = pages.find((x) => x.id === a), root = $('#app');
  document.documentElement.lang = state.lang;
  const theme = setTheme(state.theme);
  native?.nativePromise('SystemBars', 'setStyle', { style: theme.toUpperCase() }); // clock and battery readable
  const out = (topic ? topicPage(topic, c) : a === 'place' ? placePage() : a === 'settings' ? settingsPage() : a === 'install' ? installPage() : home(c)).s;
  if (out !== last) { // unchanged pages are left alone, so nothing jumps while someone reads
    const focus = document.activeElement?.closest?.('a[href], button[data-a]'), key = focus && (focus.dataset.a ? `[data-a="${focus.dataset.a}"][data-v="${focus.dataset.v ?? ''}"]` : `a[href="${focus.getAttribute('href')}"]`);
    root.innerHTML = out; last = out;
    for (const d of root.querySelectorAll('details[data-k]')) d.open = opened.has(d.dataset.k);
    if (key) root.querySelector(key)?.focus({ preventScroll: true });
  }
  phone.tell(state, t, (code) => word({ t }, code));
  if (!maps.ready()) maps.load().then(() => { fixCounty(); render(); }, () => {});
  for (const x of topic ? [topic] : a === '' ? onHome(c) : []) x.draw(c, topic ? root : root.querySelector(`.tile[href="#/${x.id}"]`));
}

/** Asks the sources that this screen uses. Each waits until its next answer is due. */
function refresh() {
  if (document.hidden) return;
  const topic = now(), c = context();
  if (topic) for (const id of listOf(topic.page, c)) feed.want(id, c.place);
  else if (where() === '') { if (!onHome(c).includes(alerts)) feed.want('vma', c.place); for (const x of onHome(c)) for (const id of listOf(x.tile, c)) feed.want(id, c.place, { every: x.tileEvery }); } // alerts always: one near you is shown on top
}

/* ── Places ─────────────────────────────────────────────────── */

/** The county decides which alerts are yours. Known once the map is in place. */
function fixCounty() {
  if (!state.place || !maps.ready()) return;
  const county = core.countyAt(state.place, maps.ready().counties);
  if (state.place.county !== county) { state.place = { ...state.place, county }; store.save(state); refresh(); }
}
function choose(place) {
  state.place = { name: place.name, lat: place.lat, lon: place.lon };
  state.recent = [{ ...state.place }, ...state.recent.filter((p) => p.name !== place.name)].slice(0, 4);
  finder = { text: '', list: null, note: '' }; state.area = null;
  fixCounty(); store.save(state);
  if (where()) location.hash = '#/'; else { render(); refresh(); }
}
async function find(text) {
  finder.text = text;
  const set = (list, note = '') => { finder.list = list; finder.note = note; const el = $('#results'); if (el) el.innerHTML = results().s; last = ''; };
  if (text.trim().length < 2) return set(null);
  if (!finder.list) set(null, t('searching'));
  try {
    const found = core.readPlaces(await feed.ask(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(text.trim())}&count=6&language=${state.lang}`));
    if (finder.text === text) set(found, found.length ? '' : t('noPlace'));
  } catch { if (finder.text === text) set(null, t('searchFail')); }
}

const actions = {
  lang({ v }) { state.lang = v; store.save(state); render(); },
  theme({ v }) { state.theme = v; store.save(state); render(); },
  again({ v }) { feed.want(v, spot(), { force: true }).then(render); },
  found({ v }) { choose(finder.list[v]); },
  recent({ v }) { choose(state.recent[v]); },
  tile({ v }) { state.hidden = state.hidden.includes(v) ? state.hidden.filter((x) => x !== v) : [...state.hidden, v]; store.save(state); render(); },
  widget() { phone.addWidget().then((ok) => { if (!ok) toast(t('widgetByHand')); }); },
  copyLink() { navigator.clipboard.writeText(location.href).then(() => toast(t('copied')), () => toast(location.href)); },
  locate() {
    const say = (text) => { const el = $('#geo'); if (el) el.textContent = text; };
    if (!navigator.geolocation) return say(t('geoFail'));
    say(t('finding'));
    const done = async ({ coords }) => {
      const p = core.roundPlace(coords.latitude, coords.longitude), m = await maps.load().catch(() => null), town = m && core.nearestTown(p, m.places);
      choose({ ...p, name: town ? t('near', { x: town }) : t('here') });
    };
    const failed = (e) => say(t(e.code === 1 ? 'geoDenied' : 'geoFail'));
    // The quick way first, from mobile masts and wifi. Where that gives nothing, the satellites.
    navigator.geolocation.getCurrentPosition(done, (e) => (e.code === 1 ? failed(e) : navigator.geolocation.getCurrentPosition(done, failed, { enableHighAccuracy: true, timeout: 30000, maximumAge: 600000 })), { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  },
};

/* ── Start ──────────────────────────────────────────────────── */

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const topic = now();
  if (actions[el.dataset.a]) actions[el.dataset.a](el.dataset); else topic?.actions?.[el.dataset.a]?.call(topic, el.dataset, context());
});
document.addEventListener('input', (e) => { if (e.target.id === 'when') return map.slide(Number(e.target.value), context()); if (e.target.id === 'find') { clearTimeout(searchTimer); const { value } = e.target; searchTimer = setTimeout(() => find(value), 350); } });
document.addEventListener('toggle', (e) => { const k = e.target.dataset?.k; if (k) { if (e.target.open) opened.add(k); else opened.delete(k); } }, true);
// Values in the charts: follow the finger or the mouse.
for (const type of ['pointermove', 'pointerdown']) document.addEventListener(type, (e) => {
  const hit = e.target.closest?.('.hit') ?? null, fig = hit?.closest('figure');
  for (const f of document.querySelectorAll('figure.on')) if (f !== fig) { f.classList.remove('on'); }
  if (!fig) return;
  fig.classList.add('on'); fig.querySelector('.tip').textContent = hit.dataset.tip;
  fig.querySelector('.cross').setAttribute('transform', `translate(${hit.dataset.x} 0)`);
});

let shown = location.hash;
addEventListener('hashchange', () => { render(); if (location.hash !== shown) scrollTo(0, 0); shown = location.hash; refresh(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { phone.refresh(); render(); refresh(); } });
addEventListener('online', refresh);
let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width || ['map', 'look'].includes(where())) { width = innerWidth; render(); } });
onSystemTheme(render);

feed.begin({ native, changed(id) { map.news(id, context()); if (!['place', 'settings', 'install'].includes(where())) render(); } });
phone.begin({ native, changed() { if (['alerts', 'look'].includes(where())) render(); } });
fixCounty(); render(); refresh();
document.fonts?.ready.then(render);
setInterval(refresh, 5000);
setInterval(() => { if (!document.hidden && where() !== 'place') render(); }, 60000); // so nothing old is shown as new

if (native) {
  native.addListener('App', 'backButton', () => { if (where() === '') native.nativePromise('App', 'minimizeApp', {}); else location.hash = now()?.back ?? '#/'; });
  const version = async (url) => (await (await fetch(url, { cache: 'no-store' })).json()).version;
  // The old address forwards to the new one in a way fetch can't follow, so it only helps if the domain is gone.
  const latest = version('https://gooseisloo.se/apps/live/version.json').catch(() => version('https://goose812.github.io/apps/live/version.json'));
  Promise.all([latest, version('version.json')]).then(([theirs, mine]) => {
    if (theirs.localeCompare(mine, 'en', { numeric: true }) > 0) { newer = theirs; render(); }
  }).catch(() => { /* offline */ });
} else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
