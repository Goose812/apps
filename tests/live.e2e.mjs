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

const file = (name) => readFileSync(new URL(`./live/${name}`, import.meta.url));
const answers = {
  'air-quality-api.open-meteo.com': sample('air'), 'www.elprisetjustnu.se': (u) => sample(u.includes('12-28') ? 'power-next' : 'power'), 'celestrak.org': file('orbit.csv'),
  'opendata-download-radar.smhi.se': (u) => (u.endsWith('.png') ? file('radar.png') : { lastFiles: [{ valid: '2026-12-27 18:15', formats: [{ key: 'png' }] }] }), 'opendata-download-metfcst.smhi.se': sample('fire'),
  'meri.digitraffic.fi': (u) => sample(u.includes('/vessels/') ? 'ship' : 'ships'), 'earthquake.usgs.gov': sample('quakes'), 'gw.havochvatten.se': sample('bathing'), 'api.msb.se': sample('ban'),
  'api.open-meteo.com': weather, 'geocoding-api.open-meteo.com': { results: [{ name: 'Umeå', latitude: 63.82842, longitude: 20.25972, country: 'Sverige', admin1: 'Västerbottens län', admin2: 'Umeå kommun' }, { name: '<b>Holmsund</b>', latitude: 63.7, longitude: 20.36, country: 'Sverige' }] },
  'opendata-download-warnings.smhi.se': sample('warnings'), 'vmaapi.sr.se': { timestamp: 'x', alerts: [] }, 'polisen.se': sample('police'), 'vrs-standing-data.adsb.lol': sample('route'),
  'services.swpc.noaa.gov/products': sample('activity'),
  'services.swpc.noaa.gov/json': { 'Forecast Time': oval['Forecast Time'], coordinates: Array.from({ length: 65160 }, (_, i) => { const lon = Math.floor(i / 181), lat = (i % 181) - 90; return [lon, lat, picture.get(`${lon},${lat}`) ?? 0]; }) },
  'api.trafikinfo.trafikverket.se': (u, body) => (u.includes('/Images/') ? file('radar.png') : body.includes('PhotoUrl') ? sample('roads').one : body.includes('Train') ? trainAnswer(body) : sample('roads')[/objecttype="(\w+)"/.exec(body)[1]]),
  'opendata.fmi.fi': file('lightning.xml'), 'eonet.gsfc.nasa.gov': sample('volcanoes'), 'api.pollenrapporten.se': sample('pollen').over,
  'api.inaturalist.org': sample('nature'), 'inaturalist-open-data.s3.amazonaws.com': file('radar.png'), 'll.thespacedevs.com': sample('rockets'), 'marine-api.open-meteo.com': sample('sea'),
  'api.krisinformation.se': sample('news'), 'api.adsb.lol': sample('planes'),
};
let down = [], hang = [], changed = {}, asked = [];
// The night train is moved close to Umeå, where the map looks.
const trainAnswer = (body) => { const d = sample('trains'); for (const x of d.TrainPosition.RESPONSE.RESULT[0].TrainPosition) if (x.Train.OperationalTrainNumber === '92') x.Position.WGS84 = 'POINT (19.6 63.65)'; return d[/objecttype="(\w+)"/.exec(body)[1]]; };
const answerFor = (url, body) => { const u = new URL(url), key = [u.host, `${u.host}/${u.pathname.split('/')[1]}`].find((k) => k in answers); asked.push(url); return !key || down.includes(u.host) ? null : ((a) => (typeof a === 'function' ? a(url, body) : a))(changed[key] ?? answers[key]); };

const b = await open();
const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n     ', e.message.split('\n').slice(0, 14).join('\n      ')); await b.shot(`live-fail-${name.replace(/\W+/g, '-')}`); process.exitCode = 1; } };
const has = async (...list) => { const s = await b.text(); for (const x of list) assert.ok(s.toLowerCase().includes(x.toLowerCase()), `missing "${x}" in:\n${s}`); };
const hasNot = async (...list) => { const s = await b.text(); for (const x of list) assert.ok(!s.toLowerCase().includes(x.toLowerCase()), `should not say "${x}":\n${s}`); };
const noSideScroll = async () => assert.equal(await b.js('document.documentElement.scrollWidth - document.documentElement.clientWidth'), 0, 'page scrolls sideways');
const drawn = (sel) => b.js(`(()=>{const c=document.querySelector('${sel}');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n/(d.length/4)})()`);
const go = async (hash, wait = 350) => { await b.js(`location.hash='${hash}'`); await b.sleep(wait); };

/** Taps the first thing of a layer that can be seen, found the way a finger would: by trying around the middle of the map until the sheet opens. */
async function tap(layer) {
  const m = await b.js("(()=>{const r=document.querySelector('#map').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})()"), points = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) points.push([m.x + (i + 0.5) * m.w / 26, m.y + (j + 0.5) * m.h / 26]);
  const mid = [m.x + m.w / 2, m.y + m.h / 2]; points.sort((p, q) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) - Math.hypot(q[0] - mid[0], q[1] - mid[1]));
  for (const [x, y] of points) {
    if (x > m.x + m.w - 60 && y > m.y + m.h - 160) continue; // the buttons
    for (const type of ['mousePressed', 'mouseReleased']) await b.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    if (await b.js("!!document.querySelector('#sheet [data-a=unpick]')")) { await b.sleep(500); return; }
  }
  throw new Error(`nothing to tap in ${layer}`);
}

// Each start: a fixed clock, and in the app a stand-in for Capacitor that answers with the same samples.
let script;
async function start({ app = false, saved = { place, recent: [place] }, keep = false, later = 0 } = {}) {
  if (script) await b.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
  const now = Date.parse('2026-12-27T18:20:00Z') + later;
  script = (await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (location.protocol.startsWith('http')) { const Real = Date, off = ${now} - Real.now(); globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };
    ${keep ? '' : 'if (!sessionStorage.kept) { localStorage.clear(); sessionStorage.kept = 1; }'} ${saved && !keep ? `localStorage.setItem('live.v1', ${JSON.stringify(JSON.stringify(saved))});` : ''}
    ${app ? `globalThis.Capacitor = { isNativePlatform: () => true, addListener(p, name, f) { (globalThis.heard ??= {})[p + name] = f; }, async nativePromise(plugin, method, o) { if (plugin === 'Live') { const n = globalThis.pretend ??= { notify: false, allowed: true, at: 0, failed: false }; (globalThis.toPhone ??= []).push([method, o]); if (method === 'alerts') { n.notify = o.on; n.at = Date.now(); } return method === 'look' ? { works: true, turn: 8 } : method === 'opened' ? { to: '' } : method === 'save' ? {} : { ...n }; } if (plugin !== 'CapacitorHttp') return {}; const host = new URL(o.url).host; (globalThis.askedNative ??= []).push(o.url); return ${JSON.stringify(Object.fromEntries(['api.adsb.lol', 'api.krisinformation.se', 'polisen.se', 'api.msb.se', 'vmaapi.sr.se'].filter((k) => !down.includes(k)).map((k) => [k, { status: 200, data: changed[k] ?? answers[k] }])))}[host] ?? { status: 503, data: '' }; } };` : ''} }` })).identifier;
  if (!keep) await b.js('sessionStorage.clear()').catch(() => {});
  asked = []; await b.goto(`live/?${Math.random()}`); await b.sleep(900);
}
b.on('Fetch.requestPaused', ({ requestId, request }) => {
  if (hang.some((k) => request.url.includes(k))) return; // never answers
  const a = request.method === 'OPTIONS' ? {} : /gooseisloo\.se|goose812\.github\.io/.test(request.url) ? { version: '0.0.1' } : answerFor(request.url, request.postData);
  const headers = [{ name: 'access-control-allow-origin', value: '*' }, { name: 'access-control-allow-headers', value: '*' }, { name: 'content-type', value: Buffer.isBuffer(a) ? 'image/png' : 'application/json' }];
  (a ? b.cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: headers, body: (Buffer.isBuffer(a) ? a : Buffer.from(JSON.stringify(a))).toString('base64') }) : b.cdp('Fetch.failRequest', { requestId, errorReason: 'ConnectionRefused' })).catch(() => {});
});

try {
  await b.cdp('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
  await b.size(390, 844); await b.scheme('light');

  await step('first start: alerts at once, the rest after choosing a place', async () => {
    await start({ saved: null }); await has("What's happening around you", 'No alerts in Sweden', 'Checked 19:2'); await hasNot('Electricity', 'Rain and ships'); await noSideScroll(); await b.shot('live-1-start');
    assert.ok(!asked.some((u) => /open-meteo|polisen/.test(u)), 'asked for a place before there was one');
  });
  await step('search for a place', async () => {
    await b.click('a', 'Choose a place'); await b.type('#find', 'Umeå'); await b.sleep(900); await has('<b>Holmsund</b>', 'Use my location', 'rounded'); await b.shot('live-2-place');
    await b.click('button', 'Umeå'); await b.sleep(900); await has('Umeå', 'Weather', 'Northern lights', 'Rain and ships', "Tonight's sky", 'Electricity');
    assert.ok(asked.some((u) => u.includes('latitude=63.85&longitude=20.25&'))); assert.ok(!asked.some((u) => /63\.8284|20\.2597/.test(u)), 'sent the exact place');
  });
  await step('the phone\'s location is rounded and named after the nearest town', async () => {
    await b.cdp('Browser.grantPermissions', { permissions: ['geolocation'] }); await b.cdp('Emulation.setGeolocationOverride', { latitude: 59.33219, longitude: 18.06493, accuracy: 20 });
    asked = []; await b.click('.where a'); await b.click('button', 'Use my location'); await b.sleep(1200); await has('Near Stockholm');
    assert.ok(asked.length && !asked.some((u) => u.includes('59.33219') || u.includes('59.332')), 'sent the exact place'); assert.equal(await b.js('JSON.parse(localStorage["live.v1"]).place.lat'), 59.35);
  });

  await step('first screen', async () => { await start(); await has('Umeå', 'Weather', 'Black ice', 'Northern lights', 'No alerts in Sweden'); assert.ok(await drawn('[href="#/aurora"] canvas') > 0.3); assert.ok(await drawn('[href="#/alerts"] canvas') > 0.1); await noSideScroll(); await b.shot('live-3-home', true); });
  await step('weather', async () => {
    await b.click('.tile', 'Weather'); await b.sleep(300); await has('Next 24 hours', 'Coming days', 'Warnings from SMHI', 'Updated 19:2', 'Weather data by Open-Meteo.com', 'Air, pollen and sun', 'Air quality', 'Snow depth'); await hasNot('Fire in the woods'); await noSideScroll(); await b.shot('live-4-weather', true);
    await b.click('summary', 'Hour by hour'); assert.ok((await b.js('document.querySelectorAll("tbody tr").length')) >= 24);
    await b.click('.hit:nth-of-type(8)').catch(() => {}); await b.click('summary', 'Elsewhere'); await b.click('.fold summary.item'); await noSideScroll(); await b.shot('live-4-weather-open', true);
  });
  await step('northern lights', async () => { await go('#/aurora', 900); await has('Tonight', 'Right now', 'Coming days', 'enough here'); assert.ok(await drawn('.globe') > 0.5); await noSideScroll(); await b.shot('live-5-aurora', true); });
  await step('alerts, all quiet', async () => { await go('#/alerts', 700); await has('No alerts in Sweden', 'Checked 19:2', 'Not a replacement', 'Emergency: 112', 'Police reports', 'Västerbotten County', 'shows here in the Android app'); await noSideScroll(); await b.shot('live-6-alerts', true); });
  await step('map: rain and ships, and planes say plainly that they need the Android app', async () => {
    await go('#/map', 1500); await has('Rain', 'Grey: no radar', '19:15', 'ships within 200 km', 'Updated 19:2'); await hasNot("don't answer web pages"); assert.ok(await drawn('#map') > 0.3); await noSideScroll(); await b.shot('live-7-map');
    await b.click('button[data-a="play"]'); await b.sleep(700); assert.notEqual(await b.js('document.querySelector("#whenText").textContent'), '19:15'); await b.sleep(4500); assert.equal(await b.js('document.querySelector("#whenText").textContent'), '19:15');
    await b.click('[data-v="planes"]'); await has("don't answer web pages"); assert.ok(!asked.some((u) => u.includes('api.adsb.lol')));
    await tap('ships'); await has('GOOTEBORG', 'Cargo ship', 'bound for SEROR'); await b.shot('live-7-ship'); await b.click('#sheet button'); await b.click('[data-v="planes"]');
  });
  await step('map: warnings, earthquakes and bathing', async () => {
    await b.click('[data-v="ships"]'); await b.click('[data-v="warnings"]'); await b.sleep(400); await has('warnings in Sweden'); await b.shot('live-7-warnings');
    down = ['eonet.gsfc.nasa.gov']; await b.click('[data-v="warnings"]'); await b.click('[data-v="quakes"]'); await b.sleep(600); await has('earthquakes of magnitude 4.5', 'The strongest was'); await tap('quakes'); await has('Magnitude', 'Depth', 'More at USGS'); await b.shot('live-7-quakes'); down = []; await b.click('#sheet button');
    await b.click('[data-v="quakes"]'); await b.click('[data-v="rain"]'); await b.click('[data-v="bathing"]'); await b.sleep(700); await tap('bathing'); await has('Last sample', 'The sample said'); await noSideScroll(); await b.shot('live-7-bathing');
    await b.click('#sheet button'); await b.click('[data-v="bathing"]'); await has('Nothing is switched on'); await b.click('[data-v="rain"]'); await b.click('[data-v="ships"]');
  });
  await step('map: roads, a sign and a camera', async () => {
    await b.click('[data-v="rain"]'); await b.click('[data-v="ships"]'); await b.click('[data-v="roads"]'); await b.sleep(700); await has('1 accident', 'closed roads', 'roadworks', 'within 100 km', 'Zoom in for cameras', 'Updated 19:2'); await noSideScroll(); await b.shot('live-7-roads');
    await tap('roads'); await b.sleep(300); await b.shot('live-7-road-tapped'); await b.click('#sheet button');
    for (let i = 0; i < 3; i++) await b.click('.tools button'); await b.sleep(300); await has('Tap a sign, a camera'); await b.shot('live-7-roads-near');
    await go('#/'); await hasNot('Accident'); // more than 50 km away
    const near = sample('roads'); for (const s of near.Situation.RESPONSE.RESULT[0].Situation) for (const x of s.Deviation) if (x.MessageTypeValue === 'Accident') x.Geometry.Point.WGS84 = 'POINT (20.05 63.80)';
    changed = { 'api.trafikinfo.trafikverket.se': (u, body) => near[/objecttype="(\w+)"/.exec(body)[1]] }; await start({ saved: { place, recent: [], layers: ['roads'] } }); await has('Accident, road 363, 11 km away'); await b.shot('live-7-roads-home', true);
    down = ['api.trafikinfo.trafikverket.se']; await start({ saved: { place, recent: [], layers: ['roads'] } }); await hasNot('Accident'); await go('#/map', 700); await has("Couldn't reach Trafikverket"); await hasNot('No problems'); down = [];
    changed = { 'api.trafikinfo.trafikverket.se': { RESPONSE: { RESULT: [{ ERROR: { MESSAGE: 'x' } }] } } }; await start({ saved: { place, recent: [], layers: ['roads'] } }); await go('#/map', 700); await has("Couldn't reach Trafikverket"); await hasNot('No problems'); changed = {}; await start();
  });
  await step('map: trains', async () => {
    await start({ saved: { place, recent: [], layers: ['trains'] } }); await go('#/map', 900); await has('trains on the rails in Sweden, 1 within 100 km', 'Updated 19:2', "Some trains don't tell"); await noSideScroll(); await b.shot('live-7-trains');
    await tap('trains'); await b.sleep(500); await has('Stockholm C', 'Umeå', 'SJ Nattåg, train 92', 'Now at', 'Söderhamn', '2 min late', 'km/h', 'more stops to'); await noSideScroll(); await b.shot('live-7-train'); await b.scheme('dark'); await b.size(320, 700, 2); await b.sleep(400); await noSideScroll(); await b.shot('live-7-train-dark'); await b.size(390, 844, 2); await b.scheme('light');
    changed = { 'api.trafikinfo.trafikverket.se': (u, body) => (body.includes('TrainAnnouncement') ? { RESPONSE: { RESULT: [{ ERROR: {} }] } } : trainAnswer(body)) }; await start({ saved: { place, recent: [], layers: ['trains'] } }); await go('#/map', 900); await tap('trains'); await b.sleep(400); await has("Couldn't reach Trafikverket", 'Try again'); await hasNot('On time', 'min late');
    changed = {}; down = ['api.trafikinfo.trafikverket.se']; await start({ saved: { place, recent: [], layers: ['trains'] } }); await go('#/map', 900); await has("Couldn't reach Trafikverket"); await hasNot('No trains'); down = []; await start();
  });
  await step('map: the space station', async () => {
    await go('#/map', 700); await b.click('[data-v="station"]'); await b.sleep(700); await has('Space station', 'km up, at 27,', 'Once around the Earth takes 9', "It can't be seen from here", 'Inside the ring', 'Updated 19:2'); await hasNot('Show it on the map'); await noSideScroll(); await b.shot('live-7-station');
    await tap('station'); await has('International Space Station', 'Height', '27,', 'Worked out from its orbit'); await b.shot('live-7-station-tapped'); await b.click('#sheet button'); await b.scheme('dark'); await b.sleep(300); await b.shot('live-7-station-dark'); await b.scheme('light');
    await b.click('[data-a="center"]'); await has('Show it on the map'); await b.click('[data-a="find"]'); await b.sleep(200); await hasNot('Show it on the map');
    await go('#/sky', 500); await b.click('[data-a="where"]'); await b.sleep(400); await has('Inside the ring');
    down = ['celestrak.org']; await start({ saved: { place, recent: [], layers: ['station'] } }); await go('#/map', 700); await has("Couldn't reach CelesTrak"); await hasNot('km up'); down = []; await start();
  });
  await step('map: nature', async () => {
    await start({ saved: { place, recent: [], layers: ['nature'] } }); await go('#/map', 900); await has('The latest', 'kinds of animals', 'Updated 19:2'); assert.ok(await b.js('document.querySelector(".layers").scrollLeft > 100'), 'the chosen layer is in sight'); await noSideScroll(); await b.shot('live-7-nature');
    await b.click('.strip button'); await b.sleep(300); await has('Photo: finder', 'CC BY', 'Seen', 'From you', 'More at iNaturalist'); const first = await b.js('document.querySelector("#sheet h2").textContent'); await b.click('button', 'Next find'); await b.sleep(200); assert.notEqual(await b.js('document.querySelector("#sheet h2").textContent'), first); await noSideScroll(); await b.shot('live-7-find', true);
    await b.click('.sheethead button'); await tap('nature'); await has('Photo: finder'); assert.ok(asked.some((u) => u.includes('locale=en') && u.includes('lat=63.85&lng=20.25&')));
    down = ['api.inaturalist.org']; await start({ saved: { place, recent: [], layers: ['nature'] } }); await go('#/map', 700); await has("Couldn't reach iNaturalist"); await hasNot('Nobody has shared'); down = [];
    changed = { 'api.inaturalist.org': { results: [] } }; await start({ saved: { place, recent: [], layers: ['nature'] } }); await go('#/map', 700); await has('Nobody has shared a find'); changed = {}; await start();
  });
  await step('map: lightning and volcanoes', async () => {
    await start({ saved: { place, recent: [], layers: ['lightning'] } }); await go('#/map', 900); await has('Nearest', 'flashes in Sweden and around it', 'If you hear thunder', 'Updated 19:2'); await noSideScroll(); await b.shot('live-7-lightning');
    await b.js('for (let i = 0; i < 2; i++) document.querySelector(\'[data-v="0.625"]\').click()'); await b.sleep(200); await tap('lightning'); await has('From you', 'Time'); await b.shot('live-7-lightning-tapped');
    changed = { 'opendata.fmi.fi': Buffer.from('<wfs:FeatureCollection numberMatched="0" numberReturned="0">') }; await start({ saved: { place, recent: [], layers: ['lightning'] } }); await go('#/map', 700); await has('No lightning in Sweden');
    changed = { 'opendata.fmi.fi': Buffer.from('<ExceptionReport>') }; await start({ saved: { place, recent: [], layers: ['lightning'] } }); await go('#/map', 700); await has("Couldn't reach Ilmatieteen laitos"); await hasNot('No lightning'); changed = {};
    await start({ saved: { place, recent: [], layers: ['quakes'] } }); await go('#/map', 700); await has('NASA lists', 'volcanoes as active'); down = ['earthquake.usgs.gov']; await start({ saved: { place, recent: [], layers: ['quakes'] } }); await go('#/map', 700); await has("Couldn't reach USGS", 'NASA lists'); await b.click('.layers [data-v="quakes"]'); await b.click('.layers [data-v="quakes"]'); await b.sleep(300); await tap('volcano'); await has('Volcano,', 'Listed since', "doesn't say when it last erupted"); await noSideScroll(); await b.shot('live-7-volcano'); down = []; await start();
  });
  await step('pollen: the Swedish forecast in the season, else the general one', async () => {
    await go('#/weather', 500); await hasNot('Palynological'); await has('Air, pollen and sun');
    const now = structuredClone(sample('pollen').may); for (const x of now.items) { x.startDate = '2026-12-27'; x.endDate = '2026-12-28'; for (const l of x.levelSeries) l.time = l.time.replace('05-11', '12-27'); }
    changed = { 'api.pollenrapporten.se': now }; await start(); await go('#/weather', 500); await has('Pollen, Umeå', 'Oak', 'Moderate to high', 'Vi väntar idag måttliga till höga halter av ekpollen', 'Palynological Laboratory', 'CC BY-ND', 'Air and sun'); await hasNot('Air, pollen and sun'); await noSideScroll(); await b.shot('live-7-pollen', true); changed = {}; await start();
  });
  await step('rockets: countdown, list and map', async () => {
    await has('Launch in 2 d'); await go('#/rockets', 500); await has('Next launch in', '2 d 7 h', 'Falcon 9', 'The time is confirmed', 'After that', 'in January', 'often moved', 'Updated 19:2'); await noSideScroll(); await b.shot('live-7-rockets', true);
    await b.click('button', 'See the launch sites'); await b.sleep(500); await has('Launch in 2 d', 'Tap a rocket'); await b.click('[data-v="rockets"]'); await b.click('[data-v="rockets"]'); await b.sleep(300); await tap('rockets'); await noSideScroll(); await b.shot('live-7-rocketmap');
    down = ['ll.thespacedevs.com']; await start(); await go('#/rockets', 500); await has("Couldn't reach The Space Devs"); await hasNot('No launch'); down = []; await start();
  });
  await step('the sea, where there is one', async () => { await go('#/weather', 500); await has('The sea', 'Waves', 'Not for navigation'); const dry = sample('sea'); for (const k of ['sea_surface_temperature', 'wave_height']) dry.hourly[k] = dry.hourly[k].map(() => null); changed = { 'marine-api.open-meteo.com': dry }; await start(); await go('#/weather', 500); await hasNot('Not for navigation'); changed = {}; await start(); });
  await step('tonight\'s sky', async () => { await go('#/sky'); await has('The moon', 'gibbous', 'New moon', 'Space station', 'Quadrantids', 'Dark from'); await noSideScroll(); await b.shot('live-7-sky', true); });
  await step('electricity', async () => { await go('#/power'); await has('öre/kWh', 'Cheapest', 'SE2', 'before tax'); assert.equal(await b.js('document.querySelector("[data-v=SE2]").ariaPressed'), 'true'); asked = []; await b.click('button', 'SE3'); await b.sleep(400); assert.ok(asked.some((u) => u.endsWith('12-27_SE3.json')) && asked.some((u) => u.endsWith('12-28_SE3.json'))); await noSideScroll(); await b.shot('live-7-power', true); await b.click('button', 'SE2'); });
  await step('choose what is on the first screen', async () => {
    await go('#/settings'); await b.click('button', 'Electricity'); await b.click('button', 'Alerts'); await go('#/'); await has('Weather', "Tonight's sky"); await hasNot('Electricity', 'No alerts');
    changed = { 'vmaapi.sr.se': real }; await b.js("sessionStorage.kept = 1"); await start({ keep: true, later: 10 * 60e3 }); await has('Alert in your county'); changed = {};
    await go('#/settings'); await b.click('button', 'Electricity'); await b.click('button', 'Alerts'); await start();
  });
  await step('settings and sources', async () => { await go('#/settings'); await has('Sources', 'CC BY 4.0', 'får inte modifieras', 'Open Database License'); await noSideScroll(); await b.shot('live-8-settings', true); });

  await step('a warm and dry summer: fire risk, a ban, pollen and sun', async () => {
    const air = sample('air'), n = air.hourly.time.length; air.hourly.birch_pollen = Array(n).fill(240); air.hourly.uv_index = Array(n).fill(6.4);
    const fire = { timeSeries: [0, 1, 2].map((i) => ({ validTime: `2026-12-${27 + i}T12:00:00Z`, parameters: [{ name: 'fwiindex', values: [4 + (i > 0)] }] })) }, ban = sample('ban'); Object.assign(ban.fireProhibition, { status: 'Eldningsförbud', statusCode: 1, statusMessage: 'Det är förbjudet att elda.' });
    changed = { 'air-quality-api.open-meteo.com': air, 'opendata-download-metfcst.smhi.se': fire, 'api.msb.se': ban }; await start({ app: true }); await go('#/weather', 700);
    await has('Birch pollen', 'High', 'protect your skin', 'The risk is large today', 'At most very large', 'Det är förbjudet att elda'); await hasNot('No fire ban'); await noSideScroll(); await b.shot('live-9-summer', true); changed = {};
  });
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
  await step('alerts when one of their servers never answers', async () => {
    hang = ['vmaapi.sr.se']; await start({ saved: { place, recent: [place] } }); await has('Checking for alerts'); await hasNot('No alerts'); hang = []; await b.sleep(12500); await has('No alerts in Sweden'); // the second try gets the other server
    hang = ['vmaapi.sr.se']; asked = []; await start({ app: true }); await has('No alerts in Sweden'); assert.ok(!asked.some((u) => u.includes('vmaapi'))); hang = []; await start();
  });
  await step('a strange answer counts as no answer', async () => { changed = { 'vmaapi.sr.se': { hello: 1 }, 'opendata-download-warnings.smhi.se': { error: 1 } }; await start(); await has("Can't check for alerts"); await go('#/weather'); await has("Couldn't reach SMHI"); await hasNot('No warnings'); changed = {}; });
  await step('saved answers show their time, and old quiet is not trusted', async () => {
    await start(); down = Object.keys(answers).map((k) => k.split('/')[0]); await start({ keep: true, later: 40 * 60e3 }); await has("Can't check for alerts", "Couldn't reach Open-Meteo just now. This is from 19:2", "Couldn't reach SMHI just now", 'Black ice'); await hasNot('No alerts'); await b.shot('live-11-offline');
    await go('#/weather'); await has("Couldn't reach SMHI just now", 'may have changed'); await hasNot('No warnings');
    changed = {}; down = [];
  });
  await step('everything down at the first start', async () => { down = Object.keys(answers).map((k) => k.split('/')[0]); await start(); await has("Couldn't reach Open-Meteo", "Couldn't reach NOAA", "Can't check for alerts", "Couldn't reach Elpriset just nu.se"); for (const p of ['weather', 'aurora', 'alerts', 'map', 'sky', 'power']) { await go(`#/${p}`); await noSideScroll(); await hasNot('No alerts', 'No warnings', 'No ships', 'No problems'); if (p === 'map') { await has("Couldn't reach SMHI", "Couldn't reach Fintraffic"); await b.shot('live-11-map-down'); } } down = []; });

  // Inside the Android app, with a clear night and more activity
  changed = { 'api.open-meteo.com': clear, 'services.swpc.noaa.gov/products': strong };
  await step('app: planes on the map, tap one', async () => {
    await start({ app: true }); await has('planes nearby', 'Nearest'); await b.shot('live-12-app-home', true);
    await go('#/flights', 1200); await has('planes within 250 km', 'Rain'); await noSideScroll(); await b.shot('live-13-map');
    await tap('planes');
    await b.sleep(500); await has('Height', 'Speed', 'From you', 'Copenhagen'); await b.shot('live-13-plane');
    await b.click('.tools button'); await b.sleep(200); await b.shot('live-13-zoom'); await b.click('#sheet button'); await has('planes within 250 km');
    const calls = await b.js('askedNative.filter((u) => u.includes("api.adsb.lol")).length'); assert.ok(calls <= 2, `asked for planes ${calls} times`);
  });
  await step('app: news from the authorities', async () => { await go('#/alerts', 700); await has('From the authorities', 'Kraftiga explosioner i Serbien'); });
  await step('app: notifications', async () => {
    await has('Get a notification', 'waits longer', 'Alerts can come late'); await b.click('button', 'Turn on'); await b.sleep(200); await has('On for Västerbotten County', 'Last checked 19:2'); await b.click('button', 'Show an example');
    const saved = await b.js("toPhone.filter((x) => x[0] === 'save').at(-1)[1]"); assert.deepEqual(saved.place, { name: 'Umeå', lat: 63.85, lon: 20.25, county: '24' }); assert.equal(saved.words.sky0, 'Clear'); assert.ok(Object.values(saved.words).every((x) => x && !x.includes('{'))); assert.ok(await b.js("toPhone.some((x) => x[0] === 'sample')")); await noSideScroll(); await b.shot('live-14-notices', true);
    await b.js('pretend.at = 0; document.dispatchEvent(new Event("visibilitychange"))'); await b.sleep(200); await hasNot('Last checked', '\n0\n'); await b.js('pretend.at = Date.now()');
    await b.js('pretend.at -= 5 * 3600e3; document.dispatchEvent(new Event("visibilitychange"))'); await b.sleep(200); await has("The phone hasn't let Live check since"); await b.js('pretend.allowed = false; document.dispatchEvent(new Event("visibilitychange"))'); await b.sleep(200); await has('switched off on this phone'); await b.click('button', 'Turn off'); await b.sleep(200); await has('Turn on');
  });
  await step('app: look up, and aim at a plane', async () => {
    await go('#/look', 900); await has('planes in the sky around you', 'As seen from Umeå');
    // The phone's back towards a compass direction and a height: its own axes (right, up, towards the eye) as east, north, up. The compass is 8 degrees off here.
    const aim = (dir, up) => b.js(`(()=>{const R=Math.PI/180,a=(${dir}-8)*R,u=${up}*R,x=[Math.cos(a),-Math.sin(a),0],z=[-Math.sin(a)*Math.cos(u),-Math.cos(a)*Math.cos(u),-Math.sin(u)],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];heard.Liveaim({m:[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]],sure:3})})()`);
    const t = await b.js(`(async()=>{const core=await import('./core.js'),me={lat:63.85,lon:20.25},l=core.readPlanes(${JSON.stringify(answers['api.adsb.lol'])}).filter(p=>!p.ground&&p.height).map(p=>({km:core.distance(me,p),dir:core.bearing(me,p),p})).sort((a,b)=>a.km-b.km);return{...l[0],far:l.length}})()`), up = Math.atan2(t.p.height / 1000, t.km) * 180 / Math.PI;
    await aim(t.dir, up); await b.sleep(1500); await has('Height', 'From you', t.p.call); await b.shot('live-14-look');
    await aim(t.dir + 180, -60); await b.sleep(600); await has('Point the back of the phone'); await b.shot('live-14-look-away');
    await go('#/map', 700); assert.deepEqual(await b.js("toPhone.filter((x) => x[0] === 'look').map((x) => x[1].on)"), [true, false]);
  });
  await step('app: a good night', async () => { await go('#/aurora', 900); await has('Hour by hour tonight', 'chance', 'Look '); await noSideScroll(); await b.shot('live-14-good-night', true); });

  await b.scheme('dark');
  await step('Swedish and dark', async () => {
    await start({ app: true, saved: { place, recent: [], lang: 'sv' } }); await has('Väder', 'Norrsken', 'Larm', 'flygplan i närheten'); await b.shot('live-20-home-dark', true);
    for (const [p, w] of [['weather', 'Kommande dygnet'], ['aurora', 'I natt'], ['alerts', 'Ersätter inte'], ['map', 'Regn'], ['sky', 'Månen'], ['power', 'Elområde'], ['look', 'på himlen'], ['settings', 'Källor'], ['install', 'Installera']]) { await go(`#/${p}`, 800); await has(w); await noSideScroll(); await b.shot(`live-21-${p}-dark`, p !== 'map'); }
  });
  await step('small phone', async () => { await b.size(320, 640); for (const p of ['', 'weather', 'aurora', 'alerts', 'map', 'sky', 'power', 'place', 'settings', 'install']) { await go(`#/${p}`, 500); await noSideScroll(); await b.shot(`live-30-small-${p || 'home'}`); } });
  await step('computer', async () => { await b.size(1280, 800, 1); await b.scheme('light'); await go('#/'); await noSideScroll(); await b.shot('live-31-desktop'); await go('#/map', 900); await b.shot('live-31-desktop-map'); });
  changed = {}; await b.size(390, 844);
  await step('installable, and starts without a connection', async () => {
    await start(); await b.sleep(1200); assert.deepEqual((await b.cdp('Page.getInstallabilityErrors')).installabilityErrors, []);
    const files = await b.js("caches.open('live').then(async (c) => (await c.keys()).map((r) => new URL(r.url).pathname))"); for (const f of ['/live/map.json', '/live/topics/map.js', '/live/layers/rain.js', '/live/layers/roads.js', '/live/layers/trains.js', '/live/layers/station.js', '/live/bathing.json', '/shared/design.css']) assert.ok(files.includes(f), `${f} is not saved`);
  });
  await step('no errors', async () => assert.deepEqual(b.errors.filter((e) => !/ERR_CONNECTION_REFUSED|ERR_FAILED/.test(e)), []));
} finally { await b.close(); }
