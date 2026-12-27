// Clicks through Live in Chrome with saved answers (tests/live/) and a clock that stands at the evening they were saved. Nothing is asked of the real sources.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { open } from './browser.mjs';

const sample = (name) => JSON.parse(readFileSync(new URL(`./live/${name}.json`, import.meta.url), 'utf8'));
const oval = sample('oval'), picture = new Map(oval.north.map(([lon, lat, v]) => [`${lon},${lat}`, v]));
const place = { name: 'Umeå', lat: 63.85, lon: 20.25 };
const vma = sample('vma-active');
// The same alert as in the sample, without the word TEST, in the county of the test place.
const real = { alerts: [JSON.parse(JSON.stringify(vma.alerts[0]).replaceAll('TEST - ', '').replaceAll('2024-08-20T02:56:09+02:00', '2026-12-27T18:40:00+01:00'))] };
const weather = sample('weather'), clear = structuredClone(weather); clear.hourly.cloud_cover = clear.hourly.cloud_cover.map((_, i) => (i % 7 ? 12 : 55));
const strong = sample('activity').map((x) => ({ ...x, kp: Math.min(9, x.kp + 2.3) }));

const answers = {
  'api.open-meteo.com': weather, 'geocoding-api.open-meteo.com': { results: [{ name: 'Umeå', latitude: 63.82842, longitude: 20.25972, country: 'Sverige', admin1: 'Västerbottens län', admin2: 'Umeå kommun' }, { name: '<b>Holmsund</b>', latitude: 63.7, longitude: 20.36, country: 'Sverige' }] },
  'opendata-download-warnings.smhi.se': sample('warnings'), 'vmaapi.sr.se': { timestamp: 'x', alerts: [] }, 'polisen.se': sample('police'), 'vrs-standing-data.adsb.lol': sample('route'),
  'services.swpc.noaa.gov/products': sample('activity'),
  'services.swpc.noaa.gov/json': { 'Forecast Time': oval['Forecast Time'], coordinates: Array.from({ length: 65160 }, (_, i) => { const lon = Math.floor(i / 181), lat = (i % 181) - 90; return [lon, lat, picture.get(`${lon},${lat}`) ?? 0]; }) },
  'api.krisinformation.se': sample('news'), 'api.adsb.lol': sample('planes'),
};
let down = [], changed = {}, asked = [];
const answerFor = (url) => { const u = new URL(url), key = [u.host, `${u.host}/${u.pathname.split('/')[1]}`].find((k) => k in answers); asked.push(url); return !key || down.includes(u.host) ? null : changed[key] ?? answers[key]; };

const b = await open();
const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n     ', e.message.split('\n').slice(0, 14).join('\n      ')); await b.shot(`live-fail-${name.replace(/\W+/g, '-')}`); process.exitCode = 1; } };
const has = async (...list) => { const s = await b.text(); for (const x of list) assert.ok(s.toLowerCase().includes(x.toLowerCase()), `missing "${x}" in:\n${s}`); };
const hasNot = async (...list) => { const s = await b.text(); for (const x of list) assert.ok(!s.toLowerCase().includes(x.toLowerCase()), `should not say "${x}":\n${s}`); };
const noSideScroll = async () => assert.equal(await b.js('document.documentElement.scrollWidth - document.documentElement.clientWidth'), 0, 'page scrolls sideways');
const drawn = (sel) => b.js(`(()=>{const c=document.querySelector('${sel}');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n/(d.length/4)})()`);
const go = async (hash, wait = 350) => { await b.js(`location.hash='${hash}'`); await b.sleep(wait); };

// Each start: a fixed clock, and in the app a stand-in for Capacitor that answers with the same samples.
let script;
async function start({ app = false, saved = { place, recent: [place] }, keep = false, later = 0 } = {}) {
  if (script) await b.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
  const now = Date.parse('2026-12-27T18:20:00Z') + later;
  script = (await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (location.protocol.startsWith('http')) { const Real = Date, off = ${now} - Real.now(); globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };
    ${keep ? '' : 'if (!sessionStorage.kept) { localStorage.clear(); sessionStorage.kept = 1; }'} ${saved && !keep ? `localStorage.setItem('live.v1', ${JSON.stringify(JSON.stringify(saved))});` : ''}
    ${app ? `globalThis.Capacitor = { isNativePlatform: () => true, addListener() {}, async nativePromise(plugin, method, o) { if (plugin !== 'CapacitorHttp') return {}; const host = new URL(o.url).host; (globalThis.askedNative ??= []).push(o.url); return ${JSON.stringify(Object.fromEntries(['api.adsb.lol', 'api.krisinformation.se', 'polisen.se'].filter((k) => !down.includes(k)).map((k) => [k, { status: 200, data: changed[k] ?? answers[k] }])))}[host] ?? { status: 503, data: '' }; } };` : ''} }` })).identifier;
  if (!keep) await b.js('sessionStorage.clear()').catch(() => {});
  asked = []; await b.goto(`live/?${Math.random()}`); await b.sleep(900);
}
b.on('Fetch.requestPaused', ({ requestId, request }) => {
  const a = request.url.includes('goose812.github.io') ? { version: '0.0.1' } : answerFor(request.url);
  const headers = [{ name: 'access-control-allow-origin', value: '*' }, { name: 'content-type', value: 'application/json' }];
  (a ? b.cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: headers, body: Buffer.from(JSON.stringify(a)).toString('base64') }) : b.cdp('Fetch.failRequest', { requestId, errorReason: 'ConnectionRefused' })).catch(() => {});
});

try {
  await b.cdp('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
  await b.size(390, 844); await b.scheme('light');

  await step('first start: alerts at once, the rest after choosing a place', async () => {
    await start({ saved: null }); await has("What's happening around you", 'No alerts in Sweden', 'Checked 19:2'); await hasNot('Planes nearby'); await noSideScroll(); await b.shot('live-1-start');
    assert.ok(!asked.some((u) => /open-meteo|polisen/.test(u)), 'asked for a place before there was one');
  });
  await step('search for a place', async () => {
    await b.click('a', 'Choose a place'); await b.type('#find', 'Umeå'); await b.sleep(900); await has('<b>Holmsund</b>', 'Use my location', 'rounded'); await b.shot('live-2-place');
    await b.click('button', 'Umeå'); await b.sleep(900); await has('Umeå', 'Weather', 'Northern lights', 'Needs the Android app');
    assert.ok(asked.some((u) => u.includes('latitude=63.85&longitude=20.25&'))); assert.ok(!asked.some((u) => /63\.8284|20\.2597/.test(u)), 'sent the exact place');
  });
  await step('the phone\'s location is rounded and named after the nearest town', async () => {
    await b.cdp('Browser.grantPermissions', { permissions: ['geolocation'] }); await b.cdp('Emulation.setGeolocationOverride', { latitude: 59.33219, longitude: 18.06493, accuracy: 20 });
    asked = []; await b.click('.where a'); await b.click('button', 'Use my location'); await b.sleep(1200); await has('Near Stockholm');
    assert.ok(asked.length && !asked.some((u) => u.includes('59.33219') || u.includes('59.332')), 'sent the exact place'); assert.equal(await b.js('JSON.parse(localStorage["live.v1"]).place.lat'), 59.35);
  });

  await step('first screen', async () => { await start(); await has('Umeå', 'Weather', 'Black ice', 'Northern lights', 'No alerts in Sweden'); assert.ok(await drawn('[href="#/aurora"] canvas') > 0.3); assert.ok(await drawn('[href="#/alerts"] canvas') > 0.1); await noSideScroll(); await b.shot('live-3-home', true); });
  await step('weather', async () => {
    await b.click('.tile', 'Weather'); await b.sleep(300); await has('Next 24 hours', 'Coming days', 'Warnings from SMHI', 'Updated 19:2', 'Weather data by Open-Meteo.com'); await noSideScroll(); await b.shot('live-4-weather', true);
    await b.click('summary', 'Hour by hour'); assert.ok((await b.js('document.querySelectorAll("tbody tr").length')) >= 24);
    await b.click('.hit:nth-of-type(8)').catch(() => {}); await b.click('summary', 'Elsewhere'); await b.click('.fold summary.item'); await noSideScroll(); await b.shot('live-4-weather-open', true);
  });
  await step('northern lights', async () => { await go('#/aurora', 900); await has('Tonight', 'Right now', 'Coming days', 'enough here'); assert.ok(await drawn('.globe') > 0.5); await noSideScroll(); await b.shot('live-5-aurora', true); });
  await step('alerts, all quiet', async () => { await go('#/alerts', 700); await has('No alerts in Sweden', 'Checked 19:2', 'Not a replacement', 'Emergency: 112', 'Police reports', 'Västerbotten County', 'shows here in the Android app'); await noSideScroll(); await b.shot('live-6-alerts', true); });
  await step('planes say plainly that they need the Android app', async () => { await go('#/flights'); await has('Needs the Android app', "don't answer web pages"); assert.ok(!asked.some((u) => u.includes('api.adsb.lol'))); await noSideScroll(); await b.shot('live-7-flights-web', true); });
  await step('settings and sources', async () => { await go('#/settings'); await has('Sources', 'CC BY 4.0', 'får inte modifieras', 'Open Database License'); await noSideScroll(); await b.shot('live-8-settings', true); });

  await step('an active alert is on top everywhere it matters', async () => {
    changed = { 'vmaapi.sr.se': real }; await start(); await has('Alert in your county', 'Dorotea'); await hasNot('No alerts'); await b.shot('live-9-alert-home');
    await b.click('.banner'); await b.sleep(300); await has('Alert in your county', 'This is an example of a real IPA', 'Sent 18:40'); await hasNot('No alerts'); await noSideScroll(); await b.shot('live-9-alert', true);
    changed = { 'vmaapi.sr.se': vma }; await start(); await go('#/alerts'); await has('Alert in your county', 'Dals-Eds kommun', 'Test of the warning system');
  });
  changed = {};
  await step('when the source of alerts is down it never says "no alerts"', async () => {
    down = ['vmaapi.sr.se']; await start(); await has("Can't check for alerts"); await hasNot('No alerts'); await b.shot('live-10-down-home');
    await go('#/alerts'); await has("Can't check for alerts", 'there may be alerts', 'Try again'); await hasNot('No alerts'); await b.shot('live-10-down');
    down = []; await b.sleep(5200); await b.click('button', 'Try again'); await b.sleep(500); await has('No alerts in Sweden');
  });
  await step('a strange answer counts as no answer', async () => { changed = { 'vmaapi.sr.se': { hello: 1 }, 'opendata-download-warnings.smhi.se': { error: 1 } }; await start(); await has("Can't check for alerts"); await go('#/weather'); await has("Couldn't reach SMHI"); await hasNot('No warnings'); changed = {}; });
  await step('saved answers show their time, and old quiet is not trusted', async () => {
    await start(); down = Object.keys(answers).map((k) => k.split('/')[0]); await start({ keep: true, later: 40 * 60e3 }); await has("Can't check for alerts", "Couldn't reach Open-Meteo just now. This is from 19:2", "Couldn't reach SMHI just now", 'Black ice'); await hasNot('No alerts'); await b.shot('live-11-offline');
    await go('#/weather'); await has("Couldn't reach SMHI just now", 'may have changed'); await hasNot('No warnings');
    changed = {}; down = [];
  });
  await step('everything down at the first start', async () => { down = Object.keys(answers).map((k) => k.split('/')[0]); await start(); await has("Couldn't reach Open-Meteo", "Couldn't reach NOAA", "Can't check for alerts"); for (const p of ['weather', 'aurora', 'alerts']) { await go(`#/${p}`); await noSideScroll(); await hasNot('No alerts', 'No warnings'); } down = []; });

  // Inside the Android app, with a clear night and more activity
  changed = { 'api.open-meteo.com': clear, 'services.swpc.noaa.gov/products': strong };
  await step('app: planes on the map, tap one', async () => {
    await start({ app: true }); await has('planes nearby', 'Nearest'); await b.shot('live-12-app-home', true);
    await go('#/flights', 900); await has('Tap a plane', 'planes within 250 km'); await noSideScroll(); await b.shot('live-13-map');
    const { x, y } = await b.js(`(async()=>{const c=document.querySelector('#planes'),r=c.getBoundingClientRect(),core=await import('./core.js'),p=core.readPlanes(${JSON.stringify(answers['api.adsb.lol'])}).map(q=>({q,d:core.distance(q,{lat:63.85,lon:20.25})})).sort((a,b)=>a.d-b.d)[0].q,s=Math.max(60,c.clientWidth/2/(110/111.2));return{x:r.x+r.width/2+(p.lon-20.25)*Math.cos(63.85*Math.PI/180)*s,y:r.y+r.height/2-(p.lat-63.85)*s}})()`);
    for (const type of ['mousePressed', 'mouseReleased']) await b.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await b.sleep(500); await has('Height', 'Speed', 'From you', 'Copenhagen'); await b.shot('live-13-plane');
    await b.click('.tools button'); await b.sleep(200); await b.shot('live-13-zoom'); await b.click('#sheet button'); await has('Tap a plane');
    const calls = await b.js('askedNative.filter((u) => u.includes("api.adsb.lol")).length'); assert.ok(calls <= 2, `asked for planes ${calls} times`);
  });
  await step('app: news from the authorities', async () => { await go('#/alerts', 700); await has('From the authorities', 'Kraftiga explosioner i Serbien'); });
  await step('app: a good night', async () => { await go('#/aurora', 900); await has('Hour by hour tonight', 'chance', 'Look '); await noSideScroll(); await b.shot('live-14-good-night', true); });

  await b.scheme('dark');
  await step('Swedish and dark', async () => {
    await start({ app: true, saved: { place, recent: [], lang: 'sv' } }); await has('Väder', 'Norrsken', 'Larm', 'flygplan i närheten'); await b.shot('live-20-home-dark', true);
    for (const [p, w] of [['weather', 'Kommande dygnet'], ['aurora', 'I natt'], ['alerts', 'Ersätter inte'], ['flights', 'Tryck på ett plan'], ['settings', 'Källor'], ['install', 'Installera']]) { await go(`#/${p}`, 800); await has(w); await noSideScroll(); await b.shot(`live-21-${p}-dark`, p !== 'flights'); }
  });
  await step('small phone', async () => { await b.size(320, 640); for (const p of ['', 'weather', 'aurora', 'alerts', 'flights', 'place', 'settings', 'install']) { await go(`#/${p}`, 500); await noSideScroll(); await b.shot(`live-30-small-${p || 'home'}`); } });
  await step('computer', async () => { await b.size(1280, 800, 1); await b.scheme('light'); await go('#/'); await noSideScroll(); await b.shot('live-31-desktop'); await go('#/flights', 700); await b.shot('live-31-desktop-map'); });
  changed = {}; await b.size(390, 844);
  await step('installable, and starts without a connection', async () => {
    await start(); await b.sleep(1200); assert.deepEqual((await b.cdp('Page.getInstallabilityErrors')).installabilityErrors, []);
    const files = await b.js("caches.open('live').then(async (c) => (await c.keys()).map((r) => new URL(r.url).pathname))"); for (const f of ['/live/map.json', '/live/topics/flights.js', '/shared/design.css']) assert.ok(files.includes(f), `${f} is not saved`);
  });
  await step('no errors', async () => assert.deepEqual(b.errors.filter((e) => !/ERR_CONNECTION_REFUSED|ERR_FAILED/.test(e)), []));
} finally { await b.close(); }
