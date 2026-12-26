import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../docs/dela/core.js';

const members = ['a', 'b', 'c'].map((id) => ({ id, name: id, weight: 1, active: true }));
const expense = (o = {}) => ({
  id: 'e', type: 'expense', title: 't', amount: 30000, currency: 'SEK', rate: 1, date: '2026-01-31',
  payers: [{ id: 'a', amount: 30000 }],
  split: { mode: 'equal', parts: members.map((m) => ({ id: m.id, value: 1 })) }, repeat: null, created: 0, ...o,
});
const group = (entries, o = {}) => ({ id: 'g', name: 'g', currency: 'SEK', simplify: true, archived: false, me: 'a', members, entries, ...o });
const obj = (m) => Object.fromEntries(m);

test('reads amounts the way people type them', () => {
  for (const [s, want] of [['12', 1200], ['12,5', 1250], ['12.50', 1250], ['1 234,50', 123450], ['1,234.50', 123450],
    ['1.234,50', 123450], ['1.234', 123400], [',5', 50], ['12,', 1200], ['0', 0]]) assert.equal(c.parseAmount(s, 'SEK'), want, s);
  for (const s of ['', 'abc', '-5', '1.2.3', '0.125', '12,34,56', '1e5', '9'.repeat(20)]) assert.equal(c.parseAmount(s, 'SEK'), null, s);
  assert.equal(c.parseAmount('1234', 'JPY'), 1234);
  assert.equal(c.parseAmount('12,5', 'JPY'), null);
});

test('amounts survive a round trip through the input field', () => {
  for (const v of [0, 5, 50, 1200, 1250, 123456]) assert.equal(c.parseAmount(c.toInput(v, 'SEK'), 'SEK'), v);
});

test('splits never lose or invent money', () => {
  assert.deepEqual(c.allocate(10000, [1, 1, 1]), [3334, 3333, 3333]);
  assert.deepEqual(c.allocate(100, [0, 1, 0]), [0, 100, 0]);
  for (let i = 0; i < 3000; i++) {
    const w = Array.from({ length: 1 + (i % 7) }, () => Math.round(Math.random() * 40) / 10);
    const total = Math.floor(Math.random() * 1e9);
    const sum = c.allocate(total, w).reduce((a, b) => a + b, 0);
    assert.equal(sum, w.some((x) => x > 0) ? total : 0);
  }
});

test('equal, shares, exact, several payers, income and transfer', () => {
  assert.deepEqual(obj(c.balances(group([expense()]))), { a: 20000, b: -10000, c: -10000 });
  const sh = { mode: 'shares', parts: [{ id: 'a', value: 2 }, { id: 'b', value: 1 }] };
  assert.deepEqual(obj(c.balances(group([expense({ split: sh })]))), { a: 10000, b: -10000, c: 0 });
  const ex = { mode: 'exact', parts: [{ id: 'b', value: 25000 }, { id: 'c', value: 5000 }] };
  assert.deepEqual(obj(c.balances(group([expense({ split: ex })]))), { a: 30000, b: -25000, c: -5000 });
  assert.deepEqual(obj(c.balances(group([expense({ payers: [{ id: 'a', amount: 10000 }, { id: 'b', amount: 20000 }] })]))), { a: 0, b: 10000, c: -10000 });
  assert.deepEqual(obj(c.balances(group([expense({ type: 'income' })]))), { a: -20000, b: 10000, c: 10000 });
  const back = expense({ id: 't', type: 'transfer', amount: 10000, payers: [{ id: 'b', amount: 10000 }], split: { mode: 'exact', parts: [{ id: 'a', value: 10000 }] } });
  assert.deepEqual(obj(c.balances(group([expense(), back]))), { a: 10000, b: 0, c: -10000 });
  assert.equal(c.totals(group([expense(), back])).total, 30000);
});

test('kronor from different countries never look the same', () => {
  const f = (cur) => c.formatMoney(98000, cur).replace(/\s/g, ' ');
  assert.equal(f('SEK'), '980 kr'); assert.equal(f('NOK'), '980 NOK'); assert.equal(f('DKK'), '980 DKK');
});

test('other currencies', () => {
  assert.equal(c.converted(expense({ currency: 'EUR', amount: 1000, rate: 11.238 }), 'SEK'), 11238);
  assert.equal(c.converted(expense({ currency: 'JPY', amount: 1000, rate: 0.07 }), 'SEK'), 7000);
  assert.equal(c.converted(expense({ currency: 'SEK', amount: 7000, rate: 14.2857 }), 'JPY'), 1000);
});

test('random groups: balances are zero-sum and both ways of paying back clear every debt', () => {
  for (let i = 0; i < 500; i++) {
    const entries = Array.from({ length: 12 }, (_, k) => {
      const amount = 1 + Math.floor(Math.random() * 100000);
      const parts = members.filter(() => Math.random() < 0.7).map((m) => ({ id: m.id, value: 1 + Math.floor(Math.random() * 3) }));
      return expense({ id: String(k), amount, type: Math.random() < 0.2 ? 'income' : 'expense',
        payers: [{ id: members[k % 3].id, amount }], split: { mode: 'shares', parts: parts.length ? parts : [{ id: 'a', value: 1 }] } });
    });
    for (const simplify of [true, false]) {
      const g = group(entries, { simplify });
      const net = c.balances(g);
      assert.equal([...net.values()].reduce((a, b) => a + b, 0), 0);
      const pays = c.payments(g);
      if (simplify) assert.ok(pays.length <= members.length - 1);
      for (const p of pays) { assert.ok(p.amount > 0); net.set(p.from, net.get(p.from) + p.amount); net.set(p.to, net.get(p.to) - p.amount); }
      assert.deepEqual([...net.values()], [0, 0, 0]);
    }
  }
});

test('repeats: month ends, no doubles, deleted ones stay deleted', () => {
  assert.equal(c.repeatDate('2026-01-31', 'month', 1), '2026-02-28');
  assert.equal(c.repeatDate('2026-01-31', 'month', 2), '2026-03-31');
  assert.equal(c.repeatDate('2024-02-29', 'year', 1), '2025-02-28');
  assert.equal(c.repeatDate('2026-12-28', 'week', 1), '2027-01-04');
  const g = group([expense({ repeat: { every: 'month', last: null } })]);
  assert.equal(c.addDueRepeats(g, '2026-04-15'), 2);
  assert.equal(c.addDueRepeats(g, '2026-04-15'), 0);
  g.entries = g.entries.filter((e) => e.date !== '2026-02-28');
  assert.equal(c.addDueRepeats(g, '2026-04-30'), 1);
  assert.deepEqual(g.entries.map((e) => e.date), ['2026-01-31', '2026-03-31', '2026-04-30']);
  assert.ok(g.entries.slice(1).every((e) => e.repeat === null));
});

test('backups: good ones come back the same, broken ones are refused', () => {
  const groups = [group([expense({ repeat: { every: 'week', last: null } })])];
  assert.deepEqual(c.readBackup(JSON.stringify({ app: 'dela', groups })), groups);
  const broken = structuredClone(groups); broken[0].entries[0].payers[0].id = 'nobody';
  assert.throws(() => c.readBackup(JSON.stringify({ app: 'dela', groups: broken })));
  assert.throws(() => c.readBackup('{}'));
  assert.throws(() => c.readBackup('not json'));
});

/* Shared groups. `cloud` is what Firebase holds, and each phone has its own copy with its own marks. */
const cloudOf = (g) => ({ doc: { name: g.name, currency: g.currency, simplify: g.simplify, members: Object.fromEntries(g.members.map((m, n) => [m.id, { name: m.name, weight: m.weight, active: m.active, n }])) }, docs: structuredClone(g.entries) });
const phoneWith = (cloud) => c.merge({ id: 'g', me: null, archived: false, shared: true, members: [], entries: [], out: {} }, cloud.doc, cloud.docs);
const sendAll = (g, cloud) => {
  for (const k of Object.keys(g.out)) {
    const id = k.slice(2);
    if (k.startsWith('e/')) { cloud.docs = cloud.docs.filter((e) => e.id !== id); const e = g.entries.find((x) => x.id === id); if (e) cloud.docs.push(structuredClone(e)); }
    else if (k.startsWith('m/')) { const m = g.members.find((x) => x.id === id); if (m) cloud.doc.members[id] = c.memberDoc(m); else delete cloud.doc.members[id]; }
    else cloud.doc[k] = g[k];
  }
  g.out = {};
};
const get = (g, cloud) => c.merge(g, structuredClone(cloud.doc), structuredClone(cloud.docs));

test('shared: a group arrives with the same balances', () => {
  const g = group([expense(), expense({ id: 'f', amount: 10001, payers: [{ id: 'b', amount: 10001 }] })]);
  const other = phoneWith(cloudOf(g));
  assert.deepEqual(obj(c.balances(other)), obj(c.balances(g)));
  assert.deepEqual(c.payments(other), c.payments(g));
  assert.equal(other.unread, 0);
});

test('shared: two phones add, change and delete offline, and end up the same', () => {
  const cloud = cloudOf(group([expense(), expense({ id: 'old', created: 1 })]));
  const a = phoneWith(cloud), b = phoneWith(cloud);
  a.entries.push(expense({ id: 'x', created: 2, amount: 500, payers: [{ id: 'a', amount: 500 }] })); a.out['e/x'] = 1;
  b.entries.push(expense({ id: 'y', created: 3, amount: 700, payers: [{ id: 'b', amount: 700 }] })); b.out['e/y'] = 1;
  b.entries = b.entries.filter((e) => e.id !== 'old'); b.out['e/old'] = 2;
  sendAll(a, cloud);
  get(b, cloud);
  assert.deepEqual(b.entries.map((e) => e.id), ['e', 'x', 'y']); // its own changes are kept while they wait
  sendAll(b, cloud); get(a, cloud); get(b, cloud);
  assert.deepEqual(a.entries, b.entries);
  assert.deepEqual(a.entries.map((e) => e.id), ['e', 'x', 'y']);
  assert.equal([...c.balances(a).values()].reduce((x, y) => x + y, 0), 0);
});

test('shared: editing a group keeps what others changed in the meantime', () => {
  const cloud = cloudOf(group([]));
  const a = phoneWith(cloud), b = phoneWith(cloud);
  const form = structuredClone(a); // a has the form open
  b.members.push({ id: 'd', name: 'd', weight: 1, active: true, n: 3 }); b.out['m/d'] = 1; sendAll(b, cloud); get(a, cloud);
  const next = { ...structuredClone(form), name: 'new', members: [...structuredClone(form.members), { id: 'z', name: 'z', weight: 2, active: true }] };
  assert.deepEqual(c.applyEdit(a, form, next), ['name', 'm/z']);
  assert.deepEqual(a.members.map((m) => m.id), ['a', 'b', 'c', 'd', 'z']);
  assert.equal(a.members[4].n, 4);
});

test('shared: nobody with money in the group disappears', () => {
  const cloud = cloudOf(group([]));
  const a = phoneWith(cloud), b = phoneWith(cloud);
  // a removes c while b adds something c shares
  assert.deepEqual(c.applyEdit(a, structuredClone(a), { ...a, members: a.members.slice(0, 2) }), ['m/c']); a.out['m/c'] = 1;
  b.entries.push(expense()); b.out['e/e'] = 1; sendAll(b, cloud);
  get(a, cloud);
  assert.ok(a.members.some((m) => m.id === 'c' && m.active)); assert.deepEqual(a.out, {});
  // and if the removal got there first, the amounts still count
  delete cloud.doc.members.c; get(a, cloud); get(b, cloud); const late = phoneWith(cloud);
  for (const g of [a, b, late]) assert.deepEqual(obj(c.balances(g)), { a: 20000, b: -10000, c: -10000 });
  assert.equal(c.totals(late).total, 30000);
});

test('shared: something unreadable is counted, not hidden', () => {
  const cloud = cloudOf(group([expense()])); cloud.docs.push({ id: 'q', type: 'new kind' });
  assert.equal(phoneWith(cloud).unread, 1);
  assert.throws(() => phoneWith({ doc: { ...cloud.doc, currency: 'XXX' }, docs: [] }));
});
