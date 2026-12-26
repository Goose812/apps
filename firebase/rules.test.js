// Who can see and change what. Runs against Firebase's own test server: `npm test` in this folder (needs Java).
import test, { before, beforeEach, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails as no, assertSucceeds as yes } from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, Timestamp, collectionGroup, setLogLevel } from 'firebase/firestore';

setLogLevel('silent');
let env, anna, erik, stranger, nobody;
const CODE = 'ABCD2345', hours = (n) => Timestamp.fromMillis(Date.now() + n * 36e5);
const group = { name: 'House', currency: 'SEK', simplify: true, members: { a: { name: 'Anna', weight: 1, active: true, n: 0 } } };
const entry = { id: 'e', type: 'expense', title: 'Milk', amount: 1000, currency: 'SEK', rate: 1, date: '2026-12-26', payers: [{ id: 'a', amount: 1000 }], split: { mode: 'equal', parts: [{ id: 'a', value: 1 }] }, repeat: null, created: 1 };
const phone = (code = null) => ({ member: null, joined: Timestamp.now(), code });
const make = (db, uid, id = 'g') => { const b = writeBatch(db); b.set(doc(db, 'groups', id), group); b.set(doc(db, 'groups', id, 'phones', uid), phone()); return b.commit(); };
const raw = (fn) => env.withSecurityRulesDisabled((x) => fn(x.firestore()));

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-split-rules', firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') } });
  [anna, erik, stranger] = ['anna', 'erik', 'stranger'].map((u) => env.authenticatedContext(u).firestore());
  nobody = env.unauthenticatedContext().firestore();
});
beforeEach(async () => {
  await env.clearFirestore();
  await make(anna, 'anna'); await setDoc(doc(anna, 'groups/g/entries/e'), entry);
});
after(() => env.cleanup());

test('strangers see and change nothing, even if they know the group id', async () => {
  for (const db of [stranger, nobody]) {
    await no(getDoc(doc(db, 'groups/g'))); await no(getDocs(collection(db, 'groups')));
    await no(getDocs(collection(db, 'groups/g/entries'))); await no(getDoc(doc(db, 'groups/g/entries/e'))); await no(getDocs(collection(db, 'groups/g/phones')));
    await no(getDocs(collectionGroup(db, 'entries'))); await no(getDocs(collection(db, 'invites')));
    await no(setDoc(doc(db, 'groups/g/entries/x'), entry)); await no(deleteDoc(doc(db, 'groups/g/entries/e')));
    await no(updateDoc(doc(db, 'groups/g'), { name: 'x' })); await no(deleteDoc(doc(db, 'groups/g'))); await no(deleteDoc(doc(db, 'groups/g/phones/anna')));
    await no(setDoc(doc(db, 'anything/else'), { a: 1 }));
  }
});

test('nobody gets in without a code that works', async () => {
  const mine = doc(stranger, 'groups/g/phones/stranger');
  await no(setDoc(mine, phone())); await no(setDoc(mine, phone(CODE))); await no(make(stranger, 'stranger'));
  await no(setDoc(doc(stranger, 'invites', CODE), { group: 'g', expires: hours(1) })); // can't make a code for someone else's group
  await raw((db) => setDoc(doc(db, 'invites', CODE), { group: 'g', expires: hours(-1) }));
  await no(setDoc(mine, phone(CODE))); await no(getDoc(doc(stranger, 'invites', CODE)));
  await raw((db) => setDoc(doc(db, 'invites', CODE), { group: 'other', expires: hours(1) }));
  await no(setDoc(mine, phone(CODE)));
  await raw((db) => setDoc(doc(db, 'invites', CODE), { group: 'g', expires: hours(1) }));
  await no(setDoc(doc(stranger, 'groups/g/phones/someone'), phone(CODE))); // only for yourself
  await no(setDoc(doc(nobody, 'groups/g/phones/x'), phone(CODE)));
});

test('with a code you are in, until someone removes you', async () => {
  await yes(setDoc(doc(anna, 'invites', CODE), { group: 'g', expires: hours(24) }));
  await yes(updateDoc(doc(anna, 'groups/g'), { invite: { code: CODE, expires: hours(24) } }));
  await yes(getDoc(doc(erik, 'invites', CODE))); await yes(getDoc(doc(erik, 'invites', 'ZZZZ2222')));
  await yes(setDoc(doc(erik, 'groups/g/phones/erik'), phone(CODE)));
  await yes(getDoc(doc(erik, 'groups/g'))); await yes(getDocs(collection(erik, 'groups/g/entries'))); await yes(getDocs(collection(erik, 'groups/g/phones')));
  await yes(setDoc(doc(erik, 'groups/g/entries/f'), { ...entry, id: 'f' })); await yes(deleteDoc(doc(erik, 'groups/g/entries/f')));
  await yes(updateDoc(doc(erik, 'groups/g/phones/erik'), { member: 'a' })); await no(updateDoc(doc(erik, 'groups/g/phones/anna'), { member: null }));
  await yes(deleteDoc(doc(anna, 'invites', CODE))); await yes(deleteDoc(doc(anna, 'groups/g/phones/erik')));
  await no(getDoc(doc(erik, 'groups/g'))); await no(getDocs(collection(erik, 'groups/g/entries'))); await no(setDoc(doc(erik, 'groups/g/phones/erik'), phone(CODE)));
});

test('codes must be long, short-lived and for one own group', async () => {
  const set = (code, expires, o = {}) => setDoc(doc(anna, 'invites', code), { group: 'g', expires, ...o });
  await no(set('1234', hours(1))); await no(set(CODE, hours(72))); await no(set(CODE, hours(-1))); await no(set(CODE, hours(1), { more: 1 })); await no(set(CODE, hours(1), { group: 'x' }));
  await yes(set(CODE, hours(24))); await no(set(CODE, hours(24))); // never overwritten
});

test('broken data and a changed currency are refused', async () => {
  const at = doc(anna, 'groups/g/entries/e');
  for (const o of [{ amount: -1 }, { amount: 1.5 }, { amount: '10' }, { rate: 0 }, { type: 'x' }, { extra: 1 }, { payers: 'a' }]) await no(setDoc(at, { ...entry, ...o }));
  await no(updateDoc(doc(anna, 'groups/g'), { currency: 'EUR' })); await no(updateDoc(doc(anna, 'groups/g'), { secret: 1 }));
});

test('many expenses go up at once, and the last phone can delete everything', async () => {
  const b = writeBatch(anna); for (let i = 0; i < 400; i++) b.set(doc(anna, `groups/g/entries/n${i}`), { ...entry, id: `n${i}` });
  await yes(b.commit());
  const d = writeBatch(anna); d.delete(doc(anna, 'groups/g')); d.delete(doc(anna, 'groups/g/phones/anna')); await yes(d.commit());
  await no(getDocs(collection(anna, 'groups/g/entries')));
});
