// Two phones sharing a group, against Firebase's test server. Run with `npm test` in firebase/.
// `REAL=1 node tests/share.e2e.mjs` uses the real project instead: run it after publishing new rules. It deletes its group at the end.
import assert from 'node:assert/strict';
import { open } from './browser.mjs';
import { config } from '../docs/dela/config.js';

const real = !!process.env.REAL;
const change = real ? {} : {
  'dela/config.js': (s) => s.replace(/projectId: '[^']*'/, "projectId: 'demo-split', emulator: true").replace(/apiKey: '[^']*'/, "apiKey: 'test'"),
  'dela/index.html': (s) => s.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:8080 http://127.0.0.1:9099"),
};
const a = await open({ change }), b = await open({ change });
let failed = false;
const step = async (name, fn) => {
  if (failed) return;
  try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n     ', e.message.split('\n').slice(0, 40).join('\n      ')); await a.shot('share-fail-a'); await b.shot('share-fail-b'); console.log(a.errors, b.errors); failed = true; process.exitCode = 1; }
};
const until = async (p, ...list) => { let s; for (let i = 0; i < 60; i++) { s = await p.text(); if (list.every((x) => (x[0] === '!' ? !s.includes(x.slice(1)) : s.includes(x)))) return; await p.sleep(150); } assert.fail(`waited for ${list} in:\n${s}`); };
const state = async (p) => JSON.parse(await p.js('localStorage.getItem("dela.v1")')).groups;
const net = (p, on) => p.cdp('Network.emulateNetworkConditions', { offline: !on, latency: 0, downloadThroughput: on ? -1 : 0, uploadThroughput: on ? -1 : 0 });
const add = async (p, title, amount) => { await p.click('.dock a'); await p.type('[data-f="amount"]', amount); await p.type('[data-f="title"]', title); await p.click('.dock button'); };
const noSideScroll = async (p) => assert.equal(await p.js('document.documentElement.scrollWidth - innerWidth'), 0, 'page scrolls sideways');
let code, outsider;
/** Someone who isn't in the group but knows its id and the app's settings. Returns the status of each attempt. */
const tryAsOutsider = async (id) => {
  outsider ??= await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${config.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' })).json();
  const at = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents/`, headers = { authorization: `Bearer ${outsider.idToken}`, 'content-type': 'application/json' };
  const body = JSON.stringify({ fields: { name: { stringValue: 'x' } } });
  return Promise.all([
    ...['groups', 'invites', `groups/${id}`, `groups/${id}/entries`, `groups/${id}/phones`].flatMap((p) => [fetch(at + p, { headers }), fetch(at + p)]),
    fetch(`${at}groups/${id}`, { method: 'PATCH', headers, body }), fetch(`${at}groups/${id}/entries/x`, { method: 'PATCH', headers, body }),
    fetch(`${at}groups/${id}/phones/${outsider.localId}`, { method: 'PATCH', headers, body: JSON.stringify({ fields: { member: { nullValue: null }, code: { nullValue: null } } }) }),
    fetch(`${at}groups/${id}`, { method: 'DELETE', headers }),
  ].map(async (r) => (await r).status));
};

try {
  for (const p of [a, b]) { await p.size(390, 844); await p.scheme('light'); await p.goto('dela/'); }
  await step('nothing is loaded from Firebase before sharing', async () => {
    await a.shot('s1-start'); await noSideScroll(a);
    await a.click('button', 'Try an example'); await a.click('a.item'); await until(a, 'Ski passes');
    assert.equal(await a.js('performance.getEntriesByType("resource").some((r) => r.name.includes("firebase.js"))'), false);
  });

  await step('share a group and get a code', async () => {
    await a.click('.top a', 'Share'); await until(a, 'Share Mountain trip'); await a.shot('s2-share');
    await a.click('.dock button'); await until(a, 'Code for Mountain trip', 'This phone', 'Alex');
    code = await a.js('document.querySelector(".code").textContent'); assert.match(code, /^[2-9A-Z]{4}-[2-9A-Z]{4}$/);
    await a.shot('s3-code'); await noSideScroll(a);
  });

  if (real) await step('an outsider is refused everything', async () => {
    const got = await tryAsOutsider((await state(a))[0].id); assert.deepEqual([...new Set(got)], [403], String(got));
  });

  await step('a wrong code gets nothing', async () => {
    await b.click('a', 'Join a group'); await b.shot('s4-join');
    await b.type('[data-f="code"]', 'abc'); await b.click('.dock button'); await until(b, 'The code has 8');
    await b.type('[data-f="code"]', 'ZZZZ-2222'); await b.click('.dock button'); await until(b, "That code doesn't work");
  });

  await step('join with the code and choose who you are', async () => {
    await b.type('[data-f="code"]', code.toLowerCase()); await b.click('.dock button'); await until(b, 'Who are you?', 'Kim'); await b.shot('s5-who');
    await b.click('button', 'Kim'); await until(b, 'Ski passes', 'Cabin');
    const [ga] = await state(a), [gb] = await state(b);
    assert.deepEqual(gb.entries.map((e) => e.id).sort(), ga.entries.map((e) => e.id).sort());
    assert.notEqual(ga.me, gb.me);
  });

  await step('changes show up on the other phone by themselves', async () => {
    await a.click('.top a'); await add(a, 'Firewood', '200'); await until(b, 'Firewood');
    await b.click('a.item', 'Firewood'); await b.type('[data-f="amount"]', '240'); await b.click('.dock button'); await until(a, '240 kr');
    await b.click('a.item', 'Firewood'); await b.click('button', 'Delete'); await until(a, '!Firewood');
    await b.click('button', 'Undo'); await until(a, 'Firewood');
  });

  await step('offline: both add, nothing is lost, also after a restart', async () => {
    await net(b, false); await add(b, 'Offline B', '50'); await until(b, 'Offline B');
    await add(a, 'Online A', '70');
    await b.goto('dela/?again'); await b.sleep(600); await until(b, 'Mountain trip'); await b.click('a.item'); await until(b, 'Offline B', "Changes are sent when you're online", '!Online A'); await b.shot('s6-offline');
    await net(b, true); await b.js('dispatchEvent(new Event("online"))');
    await until(b, 'Online A', 'Offline B', '!Changes are sent'); await until(a, 'Offline B');
    assert.deepEqual((await state(b))[0].out, {});
  });

  await step('a repeating expense is added once, and a deleted one stays away', async () => {
    await a.click('.dock a'); await a.type('[data-f="amount"]', '30'); await a.type('[data-f="title"]', 'Weekly');
    await a.pick('[data-f="date"]', await a.js('new Date(Date.now()-15*864e5).toISOString().slice(0,10)')); await a.pick('[data-f="repeat"]', 'week'); await a.click('.dock button');
    const count = async (p) => (await p.text()).split('Weekly').length - 1;
    for (const p of [a, b]) { for (let i = 0; i < 60 && await count(p) !== 3; i++) await p.sleep(150); assert.equal(await count(p), 3); }
    await b.click('a.item', 'Weekly'); await b.click('button', 'Delete'); await b.sleep(1500);
    for (const p of [a, b]) assert.equal(await count(p), 2);
    await a.goto('dela/?r'); await a.sleep(1200); await a.click('a.item'); await a.sleep(500); assert.equal(await count(a), 2);
  });

  await step('a new person and a new name reach the other phone, also with the form open there', async () => {
    await b.click('.top a', 'Edit'); await until(b, 'Edit group');
    await a.click('.top a', 'Edit'); await a.click('button', 'Add person'); await a.type('[data-f="mname"][data-i="4"]', 'Charlie'); await a.click('.dock button'); await a.sleep(1000);
    await b.type('[data-f="name"]', 'Ski trip'); await b.click('.dock button');
    await until(a, 'Ski trip'); await b.sleep(500);
    for (const p of [a, b]) assert.deepEqual((await state(p))[0].members.map((m) => m.name), ['Alex', 'Kim', 'Robin', 'Sam', 'Charlie']);
  });

  await step('both phones agree on every balance', async () => {
    const sum = (p) => p.js(`import('./core.js').then((c) => JSON.stringify([...c.balances(JSON.parse(localStorage.getItem('dela.v1')).groups[0])].sort()))`);
    const [x, y] = [await sum(a), await sum(b)]; assert.equal(x, y);
    assert.equal(JSON.parse(x).reduce((s, [, v]) => s + v, 0), 0);
  });

  await step('a removed phone is out, and the old code no longer works', async () => {
    await a.click('.top a', 'Share'); await until(a, 'Kim'); await a.shot('s7-phones', true);
    await a.click('button', 'Remove'); await a.click('dialog button', 'Remove'); await until(b, 'no longer in the group'); await b.shot('s8-removed'); assert.ok((await b.text()).includes('Ski passes'));
    await a.click(".top a"); await add(a, "Secret", "10"); await a.sleep(800);
    await b.click('.notice a'); await b.type('[data-f="code"]', code); await b.click('.dock button'); await until(b, "That code doesn't work");
    assert.ok(!(await b.js('localStorage.getItem("dela.v1")')).includes('Secret'));
  });

  await step('back in with a new code, as the same person', async () => {
    await a.goto('dela/?s'); await a.sleep(800); await a.click('a.item'); await a.click('.top a', 'Share'); await a.click('.dock button'); await until(a, 'Code for');
    const next = await a.js('document.querySelector(".code").textContent'); assert.notEqual(next, code);
    await b.type('[data-f="code"]', next); await b.click('.dock button'); await until(b, 'Ski trip', '!no longer'); await until(b, 'Expenses');
    assert.equal((await state(b)).length, 1);
  });

  await step('leave: the others keep the group, the last one deletes it', async () => {
    await b.click('.top a', 'Edit'); await b.click('button', 'Leave group'); await until(b, 'The others keep it'); await b.click('dialog button', 'Leave group'); await until(b, 'Share costs, keep it simple');
    assert.equal((await state(b)).length, 0);
    await a.goto('dela/?t'); await a.sleep(800); await until(a, 'Ski trip'); await a.click('a.item'); await a.click('.top a', 'Edit'); await a.click('button', 'Leave group'); await until(a, 'only phone in the group'); await a.click('dialog button', 'Leave group');
    await until(a, 'Share costs, keep it simple');
    if (!real) assert.deepEqual(await (await fetch('http://127.0.0.1:8080/v1/projects/demo-split/databases/(default)/documents/groups', { headers: { authorization: 'Bearer owner' } })).json(), {});
  });

  await step('no errors in the console', async () => assert.deepEqual([...a.errors, ...b.errors].filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|status of 40[03]|status of 409|ERR_ABORTED|cleardot\.gif/.test(e)), []));
} finally { await a.close(); await b.close(); }
