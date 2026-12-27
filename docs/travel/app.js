import { addDays, airportsNear, clock, flightLinks, googleMaps, km, mergeTrips, moment, readPlaces, readTrip, resrobot, sellers } from './core.js';
import { texts } from './text.js';
import { setTheme, onSystemTheme } from '../shared/theme.js';

/* ── Basics ─────────────────────────────────────────────────── */

const API = 'https://api.transitous.org/api/';
const KEY = 'travel.v1';
const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const data = { lang: 'en', theme: 'auto', saved: [], recent: [], trip: null };
try { Object.assign(data, JSON.parse(localStorage.getItem(KEY))); } catch { /* start fresh */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage is blocked: lasts until the app closes */ } };

const now = () => clock(Date.now(), HERE);
let form = { from: null, to: null, ...now(), arrive: false, text: { from: '', to: '' }, error: '' };
let look = { field: '', list: [], state: '' }; // the suggestions under a field
let found = null;                              // the trips on screen
let open = '';                                 // the trip that is unfolded
let airports = null;
let toastTimer, lookTimer, installEvent;

const $ = (sel) => document.querySelector(sel);
const lang = () => (texts[data.lang] ? data.lang : 'en');
const t = (key, v = {}) => texts[lang()][key].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const locale = () => ({ en: 'en-GB', sv: 'sv-SE' })[lang()];

// Templates: everything put into h`...` is escaped unless it is itself an h`...`.
class Html { constructor(s) { this.s = s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const val = (v) => (v == null || v === false ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v));
const h = (parts, ...vals) => new Html(parts.reduce((out, s, i) => out + val(vals[i - 1]) + s));

const icon = {
  back: h`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>`,
  next: h`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg>`,
  swap: h`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 17V4M2.5 7.5 6 4l3.5 3.5M14 3v13M10.5 12.5 14 16l3.5-3.5"/></svg>`,
};

function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 4000);
}

/* ── Asking Transitous ──────────────────────────────────────── */

async function ask(path, params) {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}
// A mild pull towards Sweden, so "Lund" isn't the one in Denmark. Berlin is still Berlin.
const findPlaces = async (text) => readPlaces(await ask('v1/geocode', { text, language: lang(), place: '59,15.5', placeBias: 2 }), text);

const position = () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(({ coords: c }) => ok({ name: t('here'), here: true, lat: +c.latitude.toFixed(3), lon: +c.longitude.toFixed(3), tz: HERE, id: '', country: '' }), no, { maximumAge: 60000, timeout: 15000 }));

const BUSES = 'BUS,COACH,TRAM,SUBWAY,FERRY';

/** Trips for data.trip. Far away, buses are asked for on their own too: otherwise faster trains hide the cheap ones. */
async function search() {
  const trip = data.trip, mine = found = { state: 'busy', trips: [], feeds: [], walk: 0 };
  open = '';
  render();
  try {
    const [from, to] = await Promise.all([trip.from, trip.to].map((p) => (p.here ? position().catch(() => { throw new Error('position'); }) : p)));
    Object.assign(mine, { from, to, far: km(from, to), ends: [from.stop, to.stop] });
    if (mine.far > 250 && !airports) airports = (await import('./airports.js')).airports;
    const at = trip.arrive ? to : from;
    const base = { fromPlace: `${from.lat},${from.lon}`, toPlace: `${to.lat},${to.lon}`, time: moment(trip.date, trip.time, at.tz ?? HERE).toISOString(), arriveBy: trip.arrive, language: lang() };
    mine.feeds = [{ ...base, numItineraries: 6 }, ...(mine.far > 80 ? [{ ...base, numItineraries: 3, transitModes: BUSES }] : [])].map((params) => ({ params }));
    const answers = await Promise.all(mine.feeds.map(async (f, i) => {
      try {
        const a = await ask('v5/plan', f.params);
        f.prev = a.previousPageCursor; f.next = a.nextPageCursor;
        return a;
      } catch (e) { if (!i) throw e; return {}; } // the extra bus search may fail without a fuss
    }));
    mine.trips = mergeTrips(...answers.map((a) => (a.itineraries ?? []).map((x) => readTrip(x, mine.ends))));
    mine.walk = Math.round((answers[0].direct?.find((d) => d.legs.every((l) => l.mode === 'WALK'))?.duration ?? 0) / 60);
    mine.state = 'done';
  } catch (e) { console.warn(e); mine.state = e.message === 'position' ? 'noPos' : 'failed'; }
  if (found === mine) render();
}

async function more(way) {
  const mine = found;
  if (mine.more) return;
  mine.more = way; render();
  try {
    const answers = await Promise.all(mine.feeds.filter((f) => f[way]).map(async (f) => {
      const a = await ask('v5/plan', { ...f.params, pageCursor: f[way] });
      f[way] = way === 'prev' ? a.previousPageCursor : a.nextPageCursor;
      return (a.itineraries ?? []).map((x) => readTrip(x, mine.ends));
    }));
    const before = mine.trips.length;
    mine.trips = mergeTrips(mine.trips, ...answers);
    if (mine.trips.length === before) toast(t('noMore'));
  } catch (e) { console.warn(e); toast(t('noNet')); }
  mine.more = '';
  if (found === mine) render();
}

/* ── Screens ────────────────────────────────────────────────── */

const top = (backHref, right) => h`<header class="top">
  ${backHref ? h`<a href="${backHref}">${icon.back}${t('back')}</a>` : h`<span class="brand">Travel</span>`}<nav>${right}</nav></header>`;
const out = (href, body, cls = 'link') => h`<a class="${cls}" href="${href}" target="_blank" rel="noopener">${body}</a>`;
const segment = (action, options, current) => h`<div class="segment" role="group">${options.map(([v, label]) =>
  h`<button type="button" data-a="${action}" data-v="${v}" aria-pressed="${String(v === current)}">${label}</button>`)}</div>`;

const nameOf = (p) => (p.here ? t('here') : p.name);
const samePlace = (a, b) => (a.here || b.here ? !!a.here === !!b.here : a.lat === b.lat && a.lon === b.lon);
const sameTrip = (a, b) => samePlace(a.from, b.from) && samePlace(a.to, b.to);
const duration = (min) => { const hrs = Math.floor(min / 60), m = min % 60; return !hrs ? t('m', { m }) : m ? t('hm', { h: hrs, m }) : t('h', { h: hrs }); };
const day = (date, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${date}T12:00Z`).toLocaleDateString(locale(), { timeZone: 'UTC', ...o });

function homeScreen() {
  const field = (id) => h`<div class="place"><label><span class="label">${t(id)}</span>
    <input id="${id}" value="${form[id] ? nameOf(form[id]) : form.text[id]}" placeholder="${t('placeEx')}" maxlength="80" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label>
    <div id="look-${id}"></div></div>`;
  return h`${top(null, h`<a href="#/settings">${t('settings')}</a>`)}<main><div class="hero"><h1>${t('where')}</h1></div>
    <form id="form"><div class="places">${field('from')}${field('to')}
      <button type="button" class="swap" data-a="swap" aria-label="${t('swap')}">${icon.swap}</button></div>
    <div class="two"><label class="field"><span>${t('date')}</span><input type="date" id="date" min="${now().date}" value="${form.date}" required></label>
      <label class="field"><span>${t('time')}</span><input type="time" id="time" value="${form.time}" required></label></div>
    <div class="gap">${segment('arrive', [['', t('depart')], ['1', t('arrive')]], form.arrive ? '1' : '')}</div>
    <p class="error" role="alert">${form.error}</p><button class="btn wide">${t('find')}</button></form>
    ${data.saved.length > 0 && h`<h2>${t('saved')}</h2><ul class="list">${data.saved.map((s, i) => h`<li class="saved"><button class="item" data-a="again" data-i="${i}"><span><strong>${nameOf(s.to)}</strong><small>${t('from')} ${nameOf(s.from)}</small></span></button>
      <button class="link" data-a="forget" data-i="${i}" aria-label="${t('remove')}: ${nameOf(s.from)}, ${nameOf(s.to)}">${t('remove')}</button></li>`)}</ul>`}
    ${!installed() && h`<div class="stack"><a class="link" href="#/install">${t('putOnPhone')}</a></div>`}</main>`;
}

function lookList() {
  const { field, list, state } = look;
  const rows = list.map((p, i) => h`<li><button type="button" class="item" data-a="choose" data-i="${i}"><span><strong>${nameOf(p)}</strong><small>${p.here ? t('hereNote') : [p.stop && t('stopKind'), p.area].filter(Boolean).join(', ')}</small></span></button></li>`);
  return h`${state && h`<p class="note" role="status">${t(state)}</p>`}${rows.length > 0 && h`<ul class="list">${rows}</ul>`}`;
}
function drawLook() {
  for (const id of ['from', 'to']) { const el = $(`#look-${id}`); if (el) el.innerHTML = look.field === id ? lookList().s : ''; }
}

function tripsScreen() {
  const trip = data.trip, f = found, today = now().date, saved = data.saved.some((s) => sameTrip(s, trip));
  const steps = h`<div class="days"><button class="step" data-a="day" data-n="-1" aria-label="${t('dayBefore')}" ${trip.date <= today ? new Html('disabled') : ''}>${icon.back}</button>
    <p><strong>${day(trip.date, { weekday: 'long', day: 'numeric', month: 'long' })}</strong><small>${t(trip.arrive ? 'arriving' : 'leaving', { t: trip.time })}</small></p>
    <button class="step" data-a="day" data-n="1" aria-label="${t('dayAfter')}">${icon.next}</button></div>`;
  const page = (way, label) => f.feeds.some((x) => x[way]) && h`<button class="link" data-a="more" data-v="${way}">${f.more === way ? t('searching') : t(label)}</button>`;
  const body = f.state === 'busy' ? h`<p class="wait" role="status">${t('finding')}</p>`
    : f.state !== 'done' ? h`<p class="wait minus" role="alert">${t(f.state === 'noPos' ? 'noPos' : 'noNet')}</p><div class="row"><button class="btn outline" data-a="retry">${t('tryAgain')}</button></div>`
      : !f.trips.length ? h`<p class="wait">${f.walk ? t('walk', { t: duration(f.walk) }) : t('noTrips')}</p>${page('next', 'later')}`
        : h`${page('prev', 'earlier')}<ul class="list trips">${f.trips.map(tripItem)}</ul>${page('next', 'later')}
          ${f.walk > 0 && f.walk <= 45 && h`<p class="note">${t('orWalk', { t: duration(f.walk) })}</p>`}
          ${!f.trips.some((x) => x.rides.some((l) => l.live)) && h`<p class="note">${t('planned')}</p>`}`;
  return h`${top('#/', h`<button data-a="save" aria-pressed="${String(saved)}">${t(saved ? 'isSaved' : 'save')}</button>`)}<main>
    <div class="hero small"><h1><small>${nameOf(trip.from)}</small>${nameOf(trip.to)}</h1></div>${steps}${body}${f.from && f.state !== 'busy' && h`${flightPart()}${elsewhere()}`}${credits()}</main>`;
}

function tripItem(x) {
  const from = clock(x.start, x.legs[0].fromTz ?? HERE), to = clock(x.end, x.legs.at(-1).toTz ?? HERE);
  const plus = Math.round((Date.parse(to.date) - Date.parse(from.date)) / 864e5), other = from.date !== data.trip.date, isOpen = open === x.key;
  const late = x.rides[0].late;
  return h`<li><button class="item" data-a="open" data-k="${x.key}" aria-expanded="${String(isOpen)}"><span>
      <strong class="num">${from.time}–${to.time}${plus > 0 && h`<sup>${t('plus', { n: plus })}</sup>`}</strong>
      <small>${other && h`${day(from.date)}. `}${x.rides.map((l) => `${l.who} ${l.line}`.trim()).join(', ')}</small>
      ${x.rides.some((l) => l.cancelled) ? h`<small class="minus">${t('cancelled')}</small>` : late > 1 && h`<small class="minus">${t('late', { n: late })}</small>`}</span>
    <span class="side"><b>${duration(x.min)}</b><small>${!x.changes ? t('direct') : x.changes === 1 ? t('change') : t('changes', { n: x.changes })}</small></span></button>
    ${isOpen && tripDetails(x)}</li>`;
}

function tripDetails(x) {
  const place = (name) => (name === 'START' ? nameOf(data.trip.from) : name === 'END' ? nameOf(data.trip.to) : name);
  const leg = (l) => (l.kind === 'walk' ? h`<li class="walk"><p>${t('walk', { t: duration(l.min) })}</p></li>`
    : h`<li><p><span class="num">${clock(l.start, l.fromTz ?? HERE).time}</span>${place(l.from)}${l.track && h`<small>${t('track', { x: l.track })}</small>`}</p>
      <p class="ride"><b>${t(l.kind)} ${l.who} ${l.line}</b> ${l.towards && t('towards', { x: l.towards })}
        ${l.cancelled ? h`<small class="minus">${t('cancelled')}</small>` : l.live && h`<small class="${l.late > 1 ? 'minus' : 'plus'}">${l.late > 1 ? t('late', { n: l.late }) : t('onTime')}</small>`}</p>
      <p><span class="num">${clock(l.end, l.toTz ?? HERE).time}</span>${place(l.to)}</p></li>`);
  return h`<div class="open"><ol class="legs">${x.legs.map(leg)}</ol><p class="label">${t('tickets')}</p>
    <ul class="list go">${sellers(x).map((s) => goItem(s.who, s.url, s.fill && t(s.fill === 'trip' ? 'fillTrip' : 'fillDate')))}</ul></div>`;
}
const goItem = (name, url, note) => h`<li>${out(url, h`<strong>${name}</strong><small>${note || new URL(url).hostname.replace(/^www\./, '')}</small>`, 'item')}</li>`;

function flightPart() {
  const f = found;
  if (!airports || f.far < 250) return '';
  f.a ??= airportsNear(f.from, airports); f.b ??= airportsNear(f.to, airports);
  if (!f.a.length || !f.b.length) return '';
  const a = f.pickA ?? f.a[0].code, b = f.pickB ?? f.b[0].code;
  if (a === b) return '';
  const pick = (id, label, list, code) => h`<label class="field"><span>${t(label)}</span><select id="${id}">${list.map((x) => h`<option value="${x.code}" ${x.code === code ? new Html('selected') : ''}>${x.code} ${x.name}</option>`)}</select></label>`;
  const links = flightLinks(a, b, data.trip.date, lang());
  return h`<h2>${t('flights')}</h2><div class="two">${pick('pickA', 'airportFrom', f.a, a)}${pick('pickB', 'airportTo', f.b, b)}</div>
    <p class="label gap">${t('compare')}</p><div class="row">${links.compare.map(([name, url]) => out(url, name, 'btn outline small'))}</div>
    <p class="label gap">${t('airlines')}</p><div class="row">${links.airlines.map(([name, url]) => out(url, name, 'btn outline small'))}</div><p class="note">${t('flightNote')}</p>`;
}

function elsewhere() {
  const { from, to } = found, { date, time, arrive } = data.trip;
  const swedish = [from, to].some((p) => p.country === 'SE' || p.here);
  return h`<h2>${t('same')}</h2><div class="row">${swedish && out(resrobot(from, to, date, time, arrive), 'ResRobot', 'btn outline small')}${out(googleMaps(from, to), 'Google Maps', 'btn outline small')}</div>`;
}

const credits = () => h`<p class="credits">${t('times')} ${out('https://transitous.org/sources/', 'Transitous', '')}. ${t('map')} ${out('https://www.openstreetmap.org/copyright', 'OpenStreetMap', '')}.</p>`;

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);

function installScreen() {
  const steps = (kind) => h`<ol class="steps">${[1, 2, 3].map((n) => h`<li>${t(kind + n)}</li>`)}</ol>`;
  const copy = h`<div class="row gap"><button class="btn outline" data-a="copyLink">${t('copyLink')}</button></div>`;
  const android = installEvent ? h`<div class="row"><button class="btn" data-a="install">${t('installDo')}</button></div>` : steps('android');
  const body = installed() ? h`<p>${t('installedText')}</p><div class="row gap"><a class="btn" href="#/">${t('start')}</a></div>`
    : isApple ? h`${steps('apple')}${copy}` : isAndroid ? h`${android}${!installEvent && copy}` : h`<h2>Android</h2>${steps('android')}<h2>iPhone</h2>${steps('apple')}${copy}`;
  return h`${top('#/')}<main><div class="hero"><h1>${t('putOnPhone')}</h1></div>${body}</main>`;
}

function settingsScreen() {
  return h`${top('#/')}<main><div class="hero"><h1>${t('settings')}</h1></div>
    <p class="label">${t('language')}</p>${segment('lang', [['en', 'English'], ['sv', 'Svenska']], lang())}
    <p class="label field">${t('appearance')}</p>${segment('theme', [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], data.theme)}
    ${!installed() && h`<div class="stack"><a class="link" href="#/install">${t('putOnPhone')}</a></div>`}
    <h2>${t('about')}</h2><p class="note">${t('aboutText')}</p><p class="note">${t('privacy')}</p>
    ${out('https://github.com/Goose812/apps/issues', t('contact'))}${credits()}</main>`;
}

/* ── Drawing the right screen ───────────────────────────────── */

function render() {
  const [, a] = location.hash.split('/');
  document.documentElement.lang = lang();
  setTheme(data.theme);
  if (a === 'trips' && data.trip) {
    if (!found) return void search();
    $('#app').innerHTML = tripsScreen().s;
  } else $('#app').innerHTML = { settings: settingsScreen, install: installScreen }[a]?.().s ?? homeScreen().s;
}

/* ── What the buttons do ────────────────────────────────────── */

function start(trip) {
  data.trip = trip;
  for (const p of [trip.from, trip.to]) if (!p.here) data.recent = [p, ...data.recent.filter((r) => !samePlace(r, p))].slice(0, 6);
  keep();
  found = null;
  if (location.hash === '#/trips') render(); else location.hash = '#/trips';
}

const showError = (text) => { form.error = text; $('.error').textContent = text; };

/** What was typed but not chosen from the list counts as its first suggestion. */
async function settle(id) {
  if (form[id] || form.text[id].trim().length < 2) return;
  try { form[id] = (await findPlaces(form.text[id].trim()))[0] ?? null; } catch { throw new Error('noNet'); }
  if (!form[id]) throw new Error('nothing');
}

const actions = {
  copyLink() { navigator.clipboard.writeText(location.href).then(() => toast(t('copied')), () => toast(location.href)); },
  lang({ v }) { data.lang = v; keep(); render(); },
  theme({ v }) { data.theme = v; keep(); render(); },
  async install() { const e = installEvent; installEvent = null; await e?.prompt(); render(); },

  choose({ i }) {
    const id = look.field;
    form[id] = look.list[i]; form.text[id] = ''; form.error = '';
    look = { field: '', list: [], state: '' };
    render();
    if (id === 'from' && !form.to) $('#to').focus();
  },
  swap() { [form.from, form.to] = [form.to, form.from]; form.text = { from: form.text.to, to: form.text.from }; look = { field: '', list: [], state: '' }; render(); },
  arrive({ v }) { form.arrive = !!v; for (const b of document.querySelectorAll('[data-a="arrive"]')) b.ariaPressed = String(b.dataset.v === v); },
  async find() {
    if (form.busy) return;
    form.busy = true; clearTimeout(lookTimer); look = { field: '', list: [], state: '' };
    try { await settle('from'); await settle('to'); } catch (e) { drawLook(); return showError(t(e.message)); } finally { form.busy = false; }
    if (!form.from) return showError(t('errFrom'));
    if (!form.to) return showError(t('errTo'));
    if (samePlace(form.from, form.to)) return showError(t('errSame'));
    form.error = '';
    start({ from: form.from, to: form.to, date: form.date, time: form.time, arrive: form.arrive });
  },
  again({ i }) { const s = data.saved[i]; Object.assign(form, { from: s.from, to: s.to, ...now(), arrive: false, error: '' }); start({ from: s.from, to: s.to, ...now(), arrive: false }); },
  forget({ i }) { data.saved.splice(i, 1); keep(); render(); toast(t('removed')); },
  save() {
    const { from, to } = data.trip, had = data.saved.length;
    data.saved = data.saved.filter((s) => !sameTrip(s, data.trip));
    if (data.saved.length === had) { data.saved.push({ from, to }); toast(t('savedToast')); }
    keep(); render();
  },
  day({ n }) { data.trip.date = form.date = addDays(data.trip.date, +n); start(data.trip); },
  retry() { search(); },
  more({ v }) { more(v); },
  open({ k }) { open = open === k ? '' : k; render(); document.querySelector('[aria-expanded="true"]')?.focus({ preventScroll: true }); },
};

/** Suggestions: recent places at once, then what Transitous finds after a short wait. */
function suggest(id, text) {
  clearTimeout(lookTimer);
  const q = text.trim(), short = q.length < 2;
  const mine = look = { field: id, list: short ? [...('geolocation' in navigator ? [{ here: true }] : []), ...data.recent] : look.field === id ? look.list.filter((p) => !p.here) : [], state: '' };
  drawLook();
  if (short) return;
  lookTimer = setTimeout(async () => {
    try { mine.list = await findPlaces(q); mine.state = mine.list.length ? '' : 'nothing'; } catch { mine.list = []; mine.state = 'noNet'; }
    if (look === mine) drawLook();
  }, 300);
}

/* ── Events ─────────────────────────────────────────────────── */

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-a]');
  if (el) return void actions[el.dataset.a](el.dataset);
  if (look.field && !ev.target.closest('.place')) { look = { field: '', list: [], state: '' }; drawLook(); }
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); actions.find(); });
document.addEventListener('focusin', ({ target: el }) => { if (el.id === 'from' || el.id === 'to') { el.select(); if (look.field !== el.id) suggest(el.id, form[el.id] ? '' : el.value); } });
document.addEventListener('input', ({ target: el }) => {
  if (el.id === 'from' || el.id === 'to') { form[el.id] = null; form.text[el.id] = el.value; if (form.error) showError(''); suggest(el.id, el.value); }
  if ((el.id === 'date' || el.id === 'time') && el.value) form[el.id] = el.value;
  if (el.id === 'pickA' || el.id === 'pickB') { found[el.id] = el.value; render(); $(`#${el.id}`).focus({ preventScroll: true }); }
});

let shown = location.hash;
addEventListener('hashchange', () => {
  look = { field: '', list: [], state: '' };
  render();
  if (location.hash !== shown) scrollTo(0, 0);
  shown = location.hash;
});
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installEvent = ev; if (location.hash === '#/install') render(); });
// Back after a while: the form shouldn't still say this morning.
let left = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { left = Date.now(); return; }
  if (Date.now() - left > 30 * 60000 && /^#?\/?$/.test(location.hash) && !look.field) { Object.assign(form, now()); render(); }
});
onSystemTheme(() => setTheme(data.theme));

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
