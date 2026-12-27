import assert from 'node:assert/strict';
import { open } from './browser.mjs';

const testLock = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'; // the password "test", only here
const b = await open({ change: { 'apps.js': (s) => s.replace(/lock = '\w+'/, `lock = '${testLock}'`) } });
const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n     ', e.message.split('\n').slice(0, 12).join('\n      ')); await b.shot(`fail-${name.replace(/\W+/g, '-')}`); process.exitCode = 1; } };
const has = async (...list) => { const s = await b.text(); for (const x of list) assert.ok(s.toLowerCase().includes(x.toLowerCase()), `missing "${x}" in:\n${s}`); };
const noSideScroll = async () => assert.equal(await b.js('document.documentElement.scrollWidth - innerWidth'), 0, 'page scrolls sideways');

try {
  await b.size(390, 844); await b.scheme('light');
  await b.goto('dela/');
  await step('start screen', async () => { await has('Share costs, keep it simple', 'New group'); await b.shot('1-start'); });

  await step('make a group, with errors on the way', async () => {
    await b.click('a', 'New group');
    await b.click('.dock button'); await has('Give the group a name');
    await b.type('[data-f="name"]', 'Summer <b>house</b>');
    await b.type('[data-f="mname"][data-i="0"]', 'Anna');
    await b.type('[data-f="mname"][data-i="1"]', 'anna');
    await b.click('.dock button'); await has('Two people have the same name');
    await b.type('[data-f="mname"][data-i="1"]', 'Erik');
    await b.click('button', 'Add person'); await b.type('[data-f="mname"][data-i="2"]', 'Maja');
    await noSideScroll(); await b.shot('2-new-group', true);
    await b.click('.dock button');
    await has('Summer <b>house</b>', 'No expenses yet');
  });

  await step('equal split with live amounts', async () => {
    await b.click('.dock a');
    assert.equal(await b.js('document.activeElement.dataset.f'), 'amount');
    await b.type('[data-f="amount"]', '100'); await b.type('[data-f="title"]', 'Paint');
    await has('33,34 kr', '33,33 kr');
    await b.click('.dock button');
    await has('Paint', 'Anna paid', 'You get back', '66,66 kr');
  });

  await step('exact amounts must add up', async () => {
    await b.click('.dock a');
    await b.type('[data-f="amount"]', '300'); await b.click('button', 'Amounts');
    const ids = await b.js('[...document.querySelectorAll(\'[data-f="exact"]\')].map(e=>e.dataset.id)');
    await b.type(`[data-f="exact"][data-id="${ids[1]}"]`, '200'); await has('100 kr left to assign');
    await b.click('.dock button'); await has("The amounts don't add up to the total");
    await b.type(`[data-f="exact"][data-id="${ids[2]}"]`, '100'); await has('Adds up');
    await b.click('.dock button'); await has('366,66 kr');
  });

  await step('several people paid', async () => {
    await b.click('.dock a');
    await b.type('[data-f="amount"]', '90'); await b.click('button', 'Several people');
    const ids = await b.js('[...document.querySelectorAll(\'[data-f="paid"]\')].map(e=>e.dataset.id)');
    await b.type(`[data-f="paid"][data-id="${ids[0]}"]`, '30'); await b.type(`[data-f="paid"][data-id="${ids[1]}"]`, '60');
    await b.click('.dock button'); await has('2 people paid', '366,66 kr');
  });

  await step('balances, and recording a payment', async () => {
    await b.click('[role="tab"]', 'Balances'); await has('Erik pays Anna', '203,33 kr', 'Maja pays Anna');
    await b.click('button', 'Record');
    assert.equal(await b.js('document.querySelector(\'[data-f="amount"]\').value'), '203,33');
    await b.click('.dock button');
    assert.ok(!(await b.text()).includes('Erik pays Anna'));
  });

  await step('delete and undo', async () => {
    await b.click('[role="tab"]', 'Expenses'); await b.click('a.item', 'Paint'); await b.click('button', 'Delete');
    assert.ok(!(await b.text()).includes('Paint')); await b.click('button', 'Undo'); await has('Paint');
  });

  await step('foreign currency gets a rate', async () => {
    await b.click('.dock a'); await b.pick('[data-f="currency"]', 'EUR'); await b.sleep(2500);
    await has('European Central Bank');
    assert.ok(Number((await b.js('document.querySelector(\'[data-f="rate"]\').value')).replace(',', '.')) > 5);
    await b.type('[data-f="amount"]', '10'); await b.click('.dock button'); await has('10 €');
  });

  await step('repeating expense fills in what is due', async () => {
    await b.click('.dock a'); await b.type('[data-f="amount"]', '50'); await b.type('[data-f="title"]', 'Streaming');
    await b.pick('[data-f="date"]', await b.js('new Date(Date.now()-15*864e5).toISOString().slice(0,10)'));
    await b.pick('[data-f="repeat"]', 'week'); await b.click('.dock button');
    assert.equal((await b.text()).split('Streaming').length - 1, 3);
  });

  await step('edit and duplicate an expense', async () => {
    await b.click('a.item', 'Paint'); await b.type('[data-f="amount"]', '150'); await b.click('.dock button'); await has('150 kr', 'Your share 50 kr');
    await b.click('a.item', 'Paint'); await b.click('button', 'Duplicate'); await b.click('.dock button');
    assert.equal((await b.text()).split('Paint').length - 1, 2);
  });

  await step('edit the group: someone with expenses can only be paused', async () => {
    await b.click('.top a', 'Edit'); await has("The currency can't change once there are expenses.");
    assert.equal(await b.js('document.querySelectorAll(\'[data-a="removeMember"]\').length'), 0);
    await b.click('[data-f="mactive"][data-i="2"]'); await b.type('[data-f="mweight"][data-i="0"]', '1,5'); await b.click('.dock button');
    await b.click('.dock a'); const s = await b.text(); assert.ok(!s.includes('Maja')); await has('Anna', 'Erik');
    await b.type('[data-f="amount"]', '250'); await has('150 kr', '100 kr'); await b.click('.top a');
  });

  await step('archive, delete with a question, and restore a backup', async () => {
    const file = JSON.stringify({ app: 'dela', groups: JSON.parse(await b.js('localStorage.getItem("dela.v1")')).groups });
    await b.click('.top a', 'Edit'); await b.click('button', 'Archive group'); await has('Archived');
    await b.click('a.item'); await b.click('.top a', 'Edit'); await b.click('button', 'Delete group'); await has("can't be undone");
    await b.click('dialog button', 'Cancel'); await has('Edit group');
    await b.click('button', 'Delete group'); await b.click('dialog button', 'Delete'); await has('Share costs, keep it simple');
    const pick = (text) => b.js(`(()=>{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(text)}],'b.json'));const i=document.querySelector('#restore');i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
    await b.click('.top a', 'Settings'); await pick('{"nope":1}'); await b.sleep(150); await has("isn't a backup");
    await pick(file); await b.sleep(150); await b.click('dialog button', 'Restore'); await b.sleep(150);
    await b.click('.top a'); await has('Summer <b>house</b>');
  });

  await step('data is still there after a restart, and offline', async () => {
    const missing = await b.js(`(async () => { const c = await caches.open('dela'); const out = []; for (const e of performance.getEntriesByType('resource')) if (e.name.includes('/shared/') && !await c.match(e.name)) out.push(e.name); return [performance.getEntriesByType('resource').filter((e) => e.name.includes('/shared/')).length, out]; })()`);
    assert.ok(missing[0] >= 4, 'shared design was not loaded'); assert.deepEqual(missing[1], [], 'not saved for offline');
    await b.goto('dela/'); await b.sleep(500); await has('Summer <b>house</b>');
    await b.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await b.goto('dela/'); await has('Summer <b>house</b>');
    await b.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  });
  const realErrors = b.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e));
  await step('no errors in the console', async () => assert.deepEqual(realErrors, []));

  // Pictures, from the example group
  await b.js('localStorage.clear()'); await b.goto('dela/?x'); await b.click('button', 'Try an example'); await b.shot('3-groups');
  await b.click('a.item'); await b.shot('4-group'); await step('example fits the screen', noSideScroll);
  await b.click('a.item', 'Ski passes'); await b.shot('5-expense', true); await step('form fits the screen', noSideScroll);
  await b.click('.top a'); await b.click('[role="tab"]', 'Balances'); await b.shot('6-balances', true);
  await b.size(320, 640); for (const h of ['', '#/settings', '#/new']) { await b.js(`location.hash='${h}'`); await b.sleep(150); await step(`fits a small phone ${h}`, noSideScroll); }
  await b.size(390, 844); await b.js("location.hash='#/settings'"); await b.sleep(100);
  await b.click('button', 'Dark'); await b.click('button', 'Svenska'); await b.shot('7-settings-dark');
  await b.click('.top a'); await b.click('a.item'); await b.shot('8-group-dark');
  await b.click('.dock a'); await b.shot('9-new-dark');
  await b.size(1280, 800, 1); await b.click('.top a'); await b.shot('10-desktop');

  // The storefront
  await b.size(390, 844);
  await b.js('localStorage.clear()'); await b.goto('#media');
  await step('the store asks for its password once', async () => {
    await has('Password'); assert.ok(!(await b.text()).includes('Media')); await noSideScroll(); await b.shot('11-store-password');
    await b.type('#gate input', 'wrong'); await b.click('.btn'); await b.sleep(200); await has('not the password');
    await b.type('#gate input', ' Test '); await b.click('.btn'); await b.sleep(200); await has('Photos, videos and PDFs');
  });
  await b.goto(''); await b.shot('11-store-phone', true); await step('storefront fits a phone', noSideScroll);
  await step('storefront menu goes to each app and back', async () => {
    await b.click('#menu a', 'Media'); await has('Photos, videos and PDFs', 'Version'); await noSideScroll(); await b.shot('11-store-media');
    await b.click('#menu a', 'All apps'); await b.click('a.item', 'Split'); await has('Share costs, keep it simple', 'Version'); await noSideScroll(); await b.shot('11-store-split');
    await b.size(320, 640); await noSideScroll(); await b.click('#menu a', 'All apps'); await noSideScroll(); await b.shot('11-store-small'); await b.size(390, 844);
  });
  await step('one install button for the phone you are on', async () => {
    const { userAgent } = await b.cdp('Browser.getVersion');
    for (const [name, ua, want] of [['android', 'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0', 'Download for Android'], ['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Add to Home Screen']]) {
      await b.cdp('Network.setUserAgentOverride', { userAgent: ua, acceptLanguage: 'en-GB' });
      await b.goto(''); await b.sleep(300); await noSideScroll(); await b.shot(`12-store-${name}`, true);
      await b.goto('dela/?i#/install'); await b.sleep(300); await has(want); await noSideScroll(); await b.shot(`12-install-${name}`); 
    }
    await b.cdp('Network.setUserAgentOverride', { userAgent, acceptLanguage: 'en-GB' });
  });
  await b.goto('dela/'); await b.sleep(300);
  await step('Chrome accepts the app as installable', async () => assert.deepEqual((await b.cdp('Page.getInstallabilityErrors')).installabilityErrors, []));
  await b.goto(''); await b.click('#lang'); await has('Appar', 'Alla appar');
  await b.size(1440, 900, 1); await b.shot('13-store-desktop', true); await b.click('.btn', 'Öppna'); await b.sleep(400);
  await step('storefront opens the app', async () => assert.ok((await b.js('location.pathname')).endsWith('/dela/')));
  await step('still no errors', async () => assert.deepEqual(b.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)), []));
} finally { await b.close(); }
