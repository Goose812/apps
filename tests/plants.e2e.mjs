// Clicks through Plants in Chrome, with real answers from iNaturalist and Wikipedia. Makes screenshots/plants-*.png.
import assert from 'node:assert/strict';
import { open } from './browser.mjs';

let keyFile = ''; // Pl@ntNet's key, never the real one
let down = false; // the site has a problem
const b = await open({ change: { 'plants/plantnet-key.txt': () => keyFile, 'plants/care.js': (s) => { if (down) throw new Error('down'); return s; } } });
const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n     ', e.message.split('\n').slice(0, 12).join('\n      ')); await b.shot(`plants-fail-${name.replace(/\W+/g, '-')}`); process.exitCode = 1; } };
const has = async (...list) => { const s = await b.text(); for (const x of list) assert.ok(s.toLowerCase().includes(x.toLowerCase()), `missing "${x}" in:\n${s}`); };
const until = async (code, what) => { for (let i = 0; i < 60; i++) { if (await b.js(code)) return; await b.sleep(250); } throw new Error(`waited too long for ${what}\n${await b.text()}`); };
const noSideScroll = async () => assert.equal(await b.js('document.documentElement.scrollWidth - innerWidth'), 0, 'page scrolls sideways');
const offline = (yes) => b.cdp('Network.emulateNetworkConditions', { offline: yes, latency: 0, downloadThroughput: yes ? 0 : -1, uploadThroughput: yes ? 0 : -1 });
// Wikipedia answers 404 when a language has no article: that is expected.
const realErrors = () => b.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|404 .*wikipedia\.org|my-api\.plantnet\.org/.test(e));
// A drawn photo, as big as one from a phone.
const photo = (sel) => b.js(`(async()=>{const c=document.createElement('canvas');c.width=3000;c.height=4000;const x=c.getContext('2d');x.fillStyle='#87a98f';x.fillRect(0,0,3000,4000);x.fillStyle='#2f6b3c';for(let i=0;i<9;i++){x.beginPath();x.ellipse(1500+Math.cos(i*.7)*800,1700+Math.sin(i*.7)*800,700,260,i*.7,0,7);x.fill()}x.fillStyle='#b5673f';x.fillRect(1000,2900,1000,900);
  const f=new File([await new Promise(r=>c.toBlob(r,'image/jpeg'))],'p.jpg',{type:'image/jpeg'}),d=new DataTransfer();d.items.add(f);const i=document.querySelector('${sel}');i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);

try {
  await b.size(390, 844); await b.scheme('light');
  await b.goto('plants/');
  await step('start screen', async () => { await has('Your plants, all in one place', 'Add a plant'); await b.shot('plants-1-start'); });

  await step('common plants before searching', async () => { await b.click('a.btn'); await has('Common houseplants', 'Aloe vera'); await noSideScroll(); await b.shot('plants-2-add'); });

  await step('search in another language finds the card and more', async () => {
    await b.type('#q', 'svärmorstunga'); await has('Snake plant', 'Dracaena trifasciata');
    await b.type('#q', 'monstera'); await until('!!document.querySelector("#results img")', 'pictures'); await b.sleep(700);
    await has('Swiss cheese plant', 'Monstera adansonii', 'Photo credits'); await noSideScroll(); await b.shot('plants-3-search');
  });

  await step('a plant with a care card', async () => {
    await b.click('#results a.item', 'Monstera deliciosa');
    await until('!!document.querySelector(".photo img")', 'the picture');
    await has('Light', 'Bright, no direct sun', '1.8–2.4 m', 'Harmful if eaten', 'Poisonous', 'Shortened from Wikipedia', 'Photo:', 'ASPCA'); await noSideScroll(); await b.shot('plants-4-look', true);
  });

  await step('add it, with a photo', async () => {
    await b.click('.dock a'); assert.equal(await b.js('document.querySelector(\'[data-f="name"]\').value'), 'Swiss cheese plant');
    await b.type('[data-f="name"]', ''); await b.js('(()=>{const e=document.querySelector(\'[data-f="name"]\');e.value="";e.dispatchEvent(new Event("input",{bubbles:true}))})()');
    await b.click('.dock button'); await has('Give the plant a name');
    await b.type('[data-f="name"]', 'Monty <b>big</b>'); await b.type('[data-f="room"]', 'Living room'); await b.type('[data-f="notes"]', 'Repotted in August');
    await photo('#photo'); await until('!!document.querySelector(".pick img")', 'the photo'); await noSideScroll(); await b.shot('plants-5-form');
    assert.equal(await b.js('document.querySelector(\'[data-f="notes"]\').value'), 'Repotted in August');
    await b.click('.dock button'); await b.sleep(300);
    await has('Monty <b>big</b>', 'Living room', 'Repotted in August', 'When the surface is dry'); await b.shot('plants-6-plant');
    const size = await b.js('(()=>{const i=document.querySelector(".photo img");return [i.naturalWidth,i.naturalHeight]})()');
    assert.deepEqual(size, [960, 1280], 'the photo was not made smaller');
  });

  await step('a plant without a card says so', async () => {
    await b.click('.top a'); await b.click('.dock a'); await b.type('#q', 'Monstera obliqua'); await until('document.querySelectorAll("#results .item").length > 0 && !document.querySelector("#results").innerText.includes("Searching")', 'results');
    await b.click('#results a.item', 'Monstera obliqua'); await until('!document.body.innerText.includes("Getting text")', 'the text');
    await has('no care card', 'NC State Extension', "don't know if it's poisonous", 'Shortened from Wikipedia'); assert.ok(!(await b.text()).includes('Harmful')); await b.shot('plants-7-nocard', true);
  });

  await step('add without a search or a connection, and choose the kind later', async () => {
    await offline(true);
    await b.js("location.hash='#/add'"); await b.sleep(150); await b.type('#q', 'fredskalla'); await b.sleep(900); await has('No connection', 'Peace lily');
    await b.click('a', 'Add without searching'); await b.type('[data-f="name"]', 'From grandma'); await b.click('.dock button'); await b.sleep(200);
    await has('From grandma', 'Find the kind');
    await b.click('a.btn', 'Find the kind'); await b.type('#q', 'fredskalla'); await b.sleep(900); await b.click('#results a.item'); await b.sleep(300);
    await has('Peace lily', "Couldn't get the text"); await b.click('.dock button', 'This is my plant'); await b.sleep(300); await has('From grandma', 'Spathiphyllum', 'When the surface is dry');
    await offline(false);
    await b.click('button', 'Try again'); await until('!!document.querySelector(".photo img")', 'the picture afterwards'); await has('Shortened from Wikipedia');
  });

  await step('still there after a restart, and offline', async () => {
    const missing = await b.js(`(async()=>{const c=await caches.open((await caches.keys()).find((k)=>k.startsWith('plants-')));const all=['index.html','app.js','care.js','core.js','sources.js','store.js','text.js','style.css','../shared/design.css','../shared/theme.js'];const o=[];for(const f of all)if(!await c.match(f))o.push(f);return o})()`);
    assert.deepEqual(missing, []);
    await offline(true); await b.goto('plants/?again'); await has('Monty <b>big</b>', 'From grandma'); assert.equal(await b.js('[...document.querySelectorAll("img.thumb")].filter((i)=>i.naturalWidth===240).length'), 2);
    await b.click('a.item', 'From grandma'); await has('Shortened from Wikipedia'); assert.ok(await b.js('document.querySelector(".photo img").naturalWidth') > 300);
    await b.click('.top a'); await offline(false);
  });

  await step('starts from its saved copy when the site has a problem', async () => {
    down = true; await b.goto('plants/?down'); await has('My plants', 'Monty <b>big</b>'); down = false;
  });

  await step('storage that stops answering gives a message, never a black screen, and loses nothing', async () => {
    const { identifier } = await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.realOpen=IDBFactory.prototype.open;IDBFactory.prototype.open=()=>({})' });
    await b.goto('plants/?stuck'); await has('One moment'); await until('document.body.innerText.includes("open your plants right now")', 'the message'); await b.shot('plants-8-stuck');
    await b.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await b.click('button', 'Try again'); await b.sleep(700); await has('Monty <b>big</b>', 'From grandma');
    await b.click('a.item', 'Monty'); await b.click('.top a', 'Edit'); await b.type('[data-f="notes"]', 'Repotted in May');
    await b.js('window.tx=IDBDatabase.prototype.transaction;window.tries=0;IDBDatabase.prototype.transaction=function(...a){if(window.tries++)return window.tx.apply(this,a);return {objectStore:()=>({put(){},delete(){}}),abort(){}}}');
    await b.click('.dock button'); await until('location.hash.split("/").length===3', 'a second try to save'); await has('Repotted in May'); // the first try was stuck
    await b.js('IDBDatabase.prototype.transaction=window.tx'); await b.click('.top a');
  });

  await step('the phone\'s back button never leads into a finished form', async () => {
    await b.click('.dock a'); await b.type('#q', 'fredskalla'); await b.sleep(200); await b.click('#results a.item', 'Peace lily'); await b.sleep(200); await b.click('.dock a'); await b.sleep(200); await b.type('[data-f="name"]', 'Extra'); await b.click('.dock button'); await b.sleep(500);
    await has('Extra', 'Spathiphyllum'); await b.click('.top a', 'Edit'); await b.click('.dock button'); await b.sleep(400); await b.js('history.back()'); await b.sleep(300); await has('My plants', 'Extra');
    await b.click('a.item', 'Extra'); await b.sleep(200); await b.click('.top a', 'Edit'); await b.click('button', 'Remove plant'); await b.click('dialog button', 'Remove'); await b.sleep(400); await has('My plants'); assert.ok(!(await b.js('document.querySelector("#app").innerText')).includes('Extra'));
  });

  await step('edit and remove the photo', async () => {
    await b.click('a.item', 'Monty'); await b.click('.top a', 'Edit'); await b.type('[data-f="room"]', 'Kitchen'); await b.click('button', 'Remove photo'); await b.click('.dock button'); await b.sleep(200);
    await has('Kitchen', 'Photo:'); // the one from Wikipedia comes back, with its credit
    await b.click('.top a', 'Edit'); await photo('#photo'); await until('!!document.querySelector(".pick img")', 'the photo'); await b.click('.dock button'); await b.sleep(200); assert.ok(!(await b.text()).includes('Photo:'));
  });

  await step('a full phone gets a clear message and loses nothing', async () => {
    await b.click('.top a', 'Edit'); await b.type('[data-f="name"]', 'Changed');
    await b.js('window.put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException("no room","QuotaExceededError")}');
    await b.click('.dock button'); await b.sleep(150); await has('The phone is full'); assert.equal(await b.js('document.querySelector(\'[data-f="name"]\').value'), 'Changed');
    await b.js('IDBObjectStore.prototype.put=window.put'); await b.click('.top a'); await has('Monty <b>big</b>');
  });

  await step('backup, remove with a question, restore', async () => {
    await b.click('.top a'); await b.click('.top a', 'Settings');
    await b.js('window.saved=null;window.make=URL.createObjectURL;URL.createObjectURL=(f)=>{window.saved=f;return window.make.call(URL,f)};HTMLAnchorElement.prototype.click=function(){window.file=this.download}');
    await b.click('button', 'Save backup'); await until('!!window.file', 'the backup'); assert.match(await b.js('window.file'), /^plants-\d{4}-\d\d-\d\d\.json$/);
    const text = await b.js('window.saved.text()'); assert.equal(Object.keys(JSON.parse(text).photos).length, 3);
    await b.click('.top a'); await b.click('a.item', 'Monty'); await b.click('.top a', 'Edit'); await b.click('button', 'Remove plant'); await has("can't be undone");
    await b.click('dialog button', 'Cancel'); await has('Edit plant'); await b.click('button', 'Remove plant'); await b.click('dialog button', 'Remove'); await b.sleep(200); assert.ok(!(await b.text()).includes('Monty'));
    const pick = (s) => b.js(`(()=>{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(s)}],'b.json'));const i=document.querySelector('#restore');i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
    await b.click('.top a', 'Settings'); await pick('{"app":"dela"}'); await b.sleep(200); await has("isn't a backup");
    await pick(text); await b.sleep(400); await has('Plants in it: 2'); await b.click('dialog button', 'Restore'); await b.sleep(500); await b.click('.top a'); await has('Monty', 'From grandma');
    assert.equal(await b.js('document.querySelectorAll("img.thumb").length'), 2);
  });
  // Pl@ntNet needs a key, so its answers are made up here, except the first: a wrong key, sent for real.
  const asked = []; let answer = null;
  b.on('Fetch.requestPaused', async ({ requestId, request }) => {
    asked.push(`${request.method} ${request.url}`);
    if (answer === 'none') return b.cdp('Fetch.failRequest', { requestId, errorReason: 'Failed' });
    const [code, body] = answer;
    await b.cdp('Fetch.fulfillRequest', { requestId, responseCode: code, responseHeaders: [{ name: 'access-control-allow-origin', value: '*' }, { name: 'content-type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') });
  });
  const plant = (latin, score, name) => ({ score, species: { scientificNameWithoutAuthor: latin, scientificName: `${latin} L.`, commonNames: name ? [name].flat() : [] } });
  const found = { results: [plant('Sansevieria trifasciata', 0.8123, 'Snake Plant'), plant('Dracaena trifasciata', 0.1, 'Snake Plant'), plant('Monstera obliqua', 0.05), plant('Ficus lyrata', 0.001)] };

  await step('identify: no key, and a wrong key refused by Pl@ntNet itself', async () => {
    await b.js("location.hash='#/add'"); await b.sleep(100); await b.click('a.btn', 'Identify from a photo'); await has('One plant, up close'); await noSideScroll(); await b.shot('plants-13-empty');
    await photo('#shot'); await until('!!document.querySelector(".pick img")', 'the photo'); await b.click('.dock button'); await b.sleep(300); await has('no key');
    keyFile = 'wrong'; await b.click('.dock button'); await until('document.body.innerText.includes("needs a new one")', 'the refusal'); await b.shot('plants-13-refused');
  });
  await b.cdp('Fetch.enable', { patterns: [{ urlPattern: 'https://my-api.plantnet.org/*' }] });
  keyFile = ' test-key\n';

  await step('identify: the photo is sent only after a tap, and becomes the photo of the plant', async () => {
    asked.length = 0; await b.js('window.sent=[];window.add=FormData.prototype.append;FormData.prototype.append=function(...a){window.sent.push([a[0],a[1].type??a[1],a[1].size]);return window.add.apply(this,a)}');
    await b.js("location.hash='#/add'"); await b.sleep(100); await b.click('a.btn', 'Identify from a photo'); await photo('#shot'); await until('!!document.querySelector(".pick img")', 'the photo'); await b.sleep(300); assert.deepEqual(asked, []); await has('sent to Pl@ntNet'); await b.shot('plants-14-photo');
    answer = [200, found]; await b.click('.dock button', 'Identify'); await until('document.querySelectorAll(".item img.thumb").length === 2', 'pictures, also for a plant with an older name'); await b.sleep(800);
    assert.equal(asked.length, 1); assert.match(asked[0], /^POST https:\/\/my-api\.plantnet\.org\/v2\/identify\/all\?api-key=test-key&nb-results=5$/);
    const sent = await b.js('window.sent'); assert.deepEqual(sent.map((x) => x[0]), ['images', 'organs']); assert.equal(sent[0][1], 'image/jpeg'); assert.ok(sent[0][2] < 1e6);
    await has('Snake plant', 'Dracaena trifasciata', '81%', 'Monstera obliqua', '5%', 'These are guesses', 'Identified by Pl@ntNet');
    assert.equal(await b.js('document.querySelectorAll(".item").length'), 2, 'the same plant twice, or one that is hardly likely'); await noSideScroll(); await b.shot('plants-14-found', true);
    await b.click('a.item', 'Snake plant'); await b.sleep(200); await b.click('.top a'); await has('It could be'); await b.click('a.item', 'Snake plant'); await b.sleep(200);
    await b.click('.dock a'); await until('!!document.querySelector(".pick img")', 'the photo in the form'); await b.click('.dock button'); await b.sleep(400);
    await has('Snake plant', 'Dracaena trifasciata'); assert.deepEqual(await b.js('(()=>{const i=document.querySelector(".photo img");return [i.naturalWidth,i.naturalHeight]})()'), [960, 1280]);
  });

  await step('identify: a plant you have, with its own photo', async () => {
    await until('!!document.querySelector(".photo img") && !document.body.innerText.includes("Getting text")', 'the text'); await b.sleep(400); await b.click('a', 'Change the kind'); await b.click('a.btn', 'Identify from a photo'); await until('!!document.querySelector(".pick img")', 'its own photo'); asked.length = 0;
    for (const [a, want] of [[[401, {}], 'needs a new one'], [[429, {}], 'Try again tomorrow'], [[500, {}], 'had a problem'], ['none', 'No answer from Pl@ntNet']]) { answer = a; await b.click('.dock button'); await b.sleep(250); await has(want); }
    answer = [404, { message: 'Species not found' }]; await b.click('.dock button'); await b.sleep(250); await has('No plant found in the photo', 'Search by name instead');
    await photo('#shot'); await b.sleep(900); answer = [200, found]; await b.click('.dock button'); await b.sleep(400); await b.click('a.item', 'Monstera obliqua'); await until('!document.body.innerText.includes("Getting text")', 'the text');
    await b.click('.dock button', 'This is my plant'); await b.sleep(300); await has('Snake plant', 'Monstera obliqua', 'no care card');
  });

  await step('identify: every name of a plant, before and after it is added, also offline', async () => {
    await b.js("location.hash='#/add'"); await b.sleep(100); await b.click('a.btn', 'Identify from a photo'); await photo('#shot'); await until('!!document.querySelector(".pick img")', 'the photo');
    answer = [200, { results: [plant('Heptapleurum actinophyllum', 0.7, ['Queensland Umbrella-tree', 'Octopus-tree']), plant('Coffea arabica', 0.2, 'Coffee')] }]; await b.click('.dock button', 'Identify');
    await until('document.querySelectorAll(".item img.thumb").length === 2', 'pictures'); await has('Australian umbrella tree', 'Also called', 'Octopus tree', 'Coffee plant'); await noSideScroll(); await b.shot('plants-15-names', true);
    await b.click('a.item', 'Australian umbrella tree'); await until('!!document.querySelector(".photo img")', 'the picture'); const names = ['Octopus tree', 'Queensland umbrella tree', 'Australian Cabbage Tree', 'Older Latin names', 'Schefflera actinophylla', 'Not below 16', 'Poisonous']; await has(...names); await b.shot('plants-15-umbrella', true);
    const also = (await b.js('document.querySelector(".also").textContent')).replace('Also called: ', '').toLowerCase().replaceAll('-', ' ').split(', '); assert.equal(new Set(also).size, also.length, 'a name twice');
    await b.click('.dock a'); await b.click('.dock button'); await b.sleep(400); await offline(true); await b.goto('plants/?names'); await b.click('a.item', 'Australian umbrella tree'); await b.sleep(200); await has(...names); await offline(false);
    await b.click('.top a', 'Edit'); await b.click('button', 'Remove plant'); await b.click('dialog button', 'Remove'); await b.sleep(300);
    await b.js("location.hash='#/look/Coffea%20arabica'"); await until('!!document.querySelector(".photo img")', 'the picture'); await has('Coffee plant', 'Keep the soil slightly moist', '1.2–1.8 m', 'caffeine', 'Arabian coffee'); await b.shot('plants-15-coffee', true);
    await b.js("location.hash='#/add'"); await b.sleep(100); await b.type('#q', 'cafeto'); await until('document.body.innerText.includes("Cafeto,")', 'the name that matched');
  });

  await step('identify: tidy up', async () => {
    await b.js("location.hash=''"); await b.sleep(150); await b.click('a.item', 'Snake plant'); await b.click('.top a', 'Edit'); await b.click('button', 'Remove plant'); await b.click('dialog button', 'Remove'); await b.sleep(200);
  });
  await step('no errors in the console', async () => assert.deepEqual(realErrors(), []));

  // Pictures in every language and in dark, and narrow phones
  await b.shot('plants-8-home');
  for (const [l, name, card] of [['sv', 'Svenska', 'Skötsel'], ['de', 'Deutsch', 'Pflege']]) {
    await step(`in ${name}`, async () => {
      await b.js("location.hash='#/settings'"); await b.sleep(100); await b.click('button', name); await b.shot(`plants-9-${l}-settings`, true); await noSideScroll();
      await b.click('.top a'); await b.click('a.item', 'Monty'); await b.sleep(150); await has(card, 'Wikipedia'); await noSideScroll(); await b.shot(`plants-9-${l}-plant`, true);
      await b.js("location.hash='#/add'"); await b.sleep(150); await noSideScroll(); await b.shot(`plants-9-${l}-add`);
      await b.js("location.hash='#/new'"); await b.sleep(150); await noSideScroll();
    });
  }
  await b.js("location.hash='#/settings'"); await b.sleep(100); await b.click('.segment button', 'Dunkel');
  for (const l of ['Deutsch', 'Svenska', 'English']) {
    await b.size(320, 640); await b.js("location.hash='#/settings'"); await b.sleep(100); await b.click('button', l);
    for (const go of ['', '#/settings', '#/add', '#/new', '#/install', '#/identify', '#/look/Hippeastrum', '#/look/Spathiphyllum']) { await b.js(`location.hash='${go}'`); await b.sleep(150); await step(`fits a small phone: ${l} ${go}`, noSideScroll); }
  }
  await b.size(390, 844); await b.js("location.hash=''"); await b.sleep(150); await b.shot('plants-10-dark-home');
  await b.click('a.item', 'Monty'); await b.sleep(200); await b.shot('plants-10-dark-plant', true);
  await b.click('.top a', 'Edit'); await b.shot('plants-10-dark-form');
  await b.js("location.hash='#/settings'"); await b.sleep(100); await b.shot('plants-10-dark-settings');
  await b.size(1280, 800, 1); await b.js("location.hash=''"); await b.sleep(100); await b.shot('plants-11-desktop'); await b.size(390, 844);

  await step('installing, and the store page', async () => {
    const { userAgent } = await b.cdp('Browser.getVersion');
    for (const [name, ua, want] of [['android', 'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0', 'Add to Home screen'], ['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Add to Home Screen, then Add']]) {
      await b.cdp('Network.setUserAgentOverride', { userAgent: ua, acceptLanguage: 'en-GB' });
      await b.js(`import('/apps.js').then((m) => localStorage.setItem('store.key', m.lock))`); await b.goto('?s#plants'); await b.sleep(300); await has('Plants', 'Install'); await noSideScroll(); await b.shot(`plants-12-store-${name}`);
      await b.click('.btn', 'Install'); await b.sleep(500); await has('Install Plants'); if (name === 'iphone') await has(want); await noSideScroll(); await b.shot(`plants-12-install-${name}`);
    }
    await b.cdp('Network.setUserAgentOverride', { userAgent, acceptLanguage: 'en-GB' });
    await b.goto('plants/?x'); await b.sleep(300); assert.deepEqual((await b.cdp('Page.getInstallabilityErrors')).installabilityErrors, []);
  });
  await step('still no errors', async () => assert.deepEqual(realErrors(), []));
} finally { await b.close(); }
