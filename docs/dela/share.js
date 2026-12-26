// Sharing groups between phones, through Firebase. Nothing here runs until a group is shared or joined.
// The phone's own copy (store.js) is what the screens show. Changes are marked in g.out, sent when there is a connection,
// and what the others did is merged in by core.merge.
import * as core from './core.js';
import { config } from './config.js';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I
const DAY = 864e5;

let app = { groups: () => [], changed() {}, refused() {}, today: () => '' }; // filled in by begin()
let connecting;            // Promise of { f: the Firebase functions, db, uid }
const live = new Map();    // group id -> { doc, docs, fresh, stop, sending }

export const available = !!config;

function connect() {
  connecting ??= (async () => {
    const f = await import('./firebase.js');
    const fb = f.initializeApp(config);
    const auth = f.initializeAuth(fb, { persistence: [f.indexedDBLocalPersistence, f.browserLocalPersistence] });
    const db = f.getFirestore(fb);
    if (config.emulator) { f.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); f.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
    return { f, db, auth };
  })().catch((e) => { connecting = null; throw e; });
  return connecting.then(async (c) => {
    await c.auth.authStateReady();
    if (!c.auth.currentUser) c.signing ??= c.f.signInAnonymously(c.auth).finally(() => { c.signing = null; });
    await c.signing;
    return { ...c, uid: c.auth.currentUser.uid };
  });
}

const slow = () => Object.assign(new Error('offline'), { code: 'unavailable' });
/** Firebase waits forever for a connection. The buttons shouldn't. */
const soon = (promise) => {
  let timer;
  return Promise.race([promise, new Promise((_, no) => { timer = setTimeout(() => no(slow()), 20000); })]).finally(() => clearTimeout(timer));
};
const denied = (e) => e?.code === 'permission-denied';
const find = (id) => app.groups().find((g) => g.id === id && g.shared);
const at = ({ f, db }, ...path) => f.doc(db, 'groups', ...path);
const entryAt = (c, gid, id) => at(c, gid, 'entries', encodeURIComponent(id));

/* ── Keeping up to date ─────────────────────────────────────── */

export function begin(hooks) {
  app = hooks;
  const again = () => { if (!document.hidden) sync(); };
  addEventListener('online', again);
  document.addEventListener('visibilitychange', again);
  sync();
}

/** Listens to every shared group and sends what is waiting. Safe to call at any time. */
export async function sync() {
  const shared = app.groups().filter((g) => g.shared);
  for (const [id, l] of live) if (!shared.some((g) => g.id === id)) { l.stop(); live.delete(id); }
  if (!available || !shared.length) return;
  let c;
  try { c = await connect(); } catch { return; } // offline: tries again when there's a connection
  for (const { id } of shared) if (find(id)) { if (!live.has(id)) listen(c, id); send(c, id); }
}

function listen(c, id) {
  const l = { sending: {}, fresh: { doc: false, docs: false } };
  const got = (what, value, snap) => {
    const was = waiting(find(id) ?? {});
    l[what] = value;
    if (what === 'doc') l.sure = !snap.metadata.hasPendingWrites;
    l.fresh[what] = !snap.metadata.fromCache; // only the server's answer counts, this phone already has its own copy
    if (!apply(id) && was !== waiting(find(id) ?? {})) app.changed();
  };
  const failed = (e) => {
    if (live.get(id) !== l) return;
    l.stop(); live.delete(id);
    const g = find(id);
    if (denied(e) && g && !g.lost) { g.lost = true; app.changed(); }
  };
  const all = { includeMetadataChanges: true };
  const out = (s) => { if (!s.exists() && !s.metadata.fromCache) failed({ code: 'permission-denied' }); };
  const stops = [
    c.f.onSnapshot(at(c, id), all, (s) => got('doc', s.data(), s), failed),
    c.f.onSnapshot(c.f.collection(c.db, 'groups', id, 'entries'), all, (s) => got('docs', s.docs.map((d) => d.data()), s), failed),
    c.f.onSnapshot(at(c, id, 'phones', c.uid), all, out, failed), // someone removed this phone: Firebase itself only checks when connecting
  ];
  l.stop = () => stops.forEach((s) => s());
  live.set(id, l);
}

const isFresh = (l) => !!l && l.fresh.doc && l.fresh.docs;

/** Merges the latest from the others into this phone's copy. */
function apply(id) {
  const g = find(id), l = live.get(id);
  if (!g || !isFresh(l) || !l.doc) return false;
  const before = JSON.stringify(g);
  try { core.merge(g, l.doc, l.docs); } catch { g.unread = Math.max(1, g.unread ?? 0); }
  const back = g.lost;
  if (l.sure) g.invite = l.doc.invite ? { code: l.doc.invite.code, expires: l.doc.invite.expires.toMillis() } : null;
  delete g.lost;
  if (back) sync();
  repeats(id);
  if (JSON.stringify(g) === before) return false;
  app.changed();
  return true;
}

/** Changes that haven't reached the others, because there is no connection right now. */
export const waiting = (g) => !!g.shared && Object.keys(g.out ?? {}).length > 0 && !isFresh(live.get(g.id));

/** Call after changing something in a group. Keys are described in core.js. */
export function touch(g, ...keys) {
  if (!g.shared) return;
  let n = Math.max(0, ...Object.values(g.out));
  for (const k of keys) g.out[k] = ++n;
  sync();
}

function send(c, id) {
  const g = find(id), l = live.get(id), { f } = c;
  if (!g || !l || g.lost) return;
  const todo = Object.keys(g.out).filter((k) => l.sending[k] !== g.out[k]);
  const deliver = async (keys, write) => {
    const sent = keys.map((k) => [k, g.out[k]]);
    for (const [k, n] of sent) l.sending[k] = n;
    const settle = (gone) => {
      const now = find(id);
      for (const [k, n] of sent) { if (l.sending[k] === n) delete l.sending[k]; if (gone && now?.out[k] === n) delete now.out[k]; }
      if (gone && !apply(id)) app.changed();
    };
    try { await write; settle(true); } catch (e) {
      if (!denied(e)) return settle(false); // stays marked and is sent again later
      // Refused: either this phone is no longer in the group (keep the change), or the change itself was not allowed (drop it).
      const inside = await f.getDoc(at(c, id)).then(() => true, () => false);
      settle(inside);
      if (inside) app.refused();
    }
  };
  for (const key of todo.filter((k) => k.startsWith('e/'))) {
    const e = g.entries.find((x) => x.id === key.slice(2));
    deliver([key], e ? f.setDoc(entryAt(c, id, e.id), e) : f.deleteDoc(entryAt(c, id, key.slice(2))));
  }
  const rest = todo.filter((k) => !k.startsWith('e/'));
  if (rest.length) {
    const fields = rest.flatMap((k) => {
      if (!k.startsWith('m/')) return [new f.FieldPath(k), g[k]];
      const m = g.members.find((x) => x.id === k.slice(2));
      return [new f.FieldPath('members', k.slice(2)), m ? core.memberDoc(m) : f.deleteField()];
    });
    deliver(rest, f.updateDoc(at(c, id), ...fields));
  }
}

const adding = new Set();
/** Repeating expenses are added in one step that looks at the shared version first, so two phones can't add
 *  the same one twice, or bring back one that was changed or deleted. */
async function repeats(id) {
  const g = find(id);
  if (!g || g.archived || adding.has(id)) return;
  const due = g.entries.filter((e) => e.repeat && !g.out[`e/${e.id}`] && core.addDueRepeats({ entries: [structuredClone(e)] }, app.today()));
  if (!due.length) return;
  adding.add(id);
  try {
    const c = await connect(), { f } = c;
    for (const e of due) {
      await f.runTransaction(c.db, async (tx) => {
        const now = await tx.get(entryAt(c, id, e.id));
        if (!now.exists()) return;
        const copy = { entries: [now.data()] };
        if (!core.addDueRepeats(copy, app.today())) return;
        const [original, ...added] = copy.entries;
        const there = await Promise.all(added.map((x) => tx.get(entryAt(c, id, x.id))));
        added.forEach((x, i) => { if (!there[i].exists()) tx.set(entryAt(c, id, x.id), x); });
        tx.update(entryAt(c, id, e.id), { repeat: original.repeat });
      });
    }
  } catch { /* offline: next time */ } finally { adding.delete(id); }
}

/* ── Sharing, joining and leaving ───────────────────────────── */

const phoneDoc = (f, member, code = null) => ({ member: member ?? null, joined: f.serverTimestamp(), code });

/** Uploads a group that so far was only on this phone. It counts as shared once everything is up. */
export async function share(g, newId) {
  const c = await soon(connect()), { f } = c;
  const members = g.members.map((m, n) => ({ ...m, n }));
  const first = f.writeBatch(c.db);
  first.set(at(c, newId), { name: g.name, currency: g.currency, simplify: g.simplify, members: Object.fromEntries(members.map((m) => [m.id, core.memberDoc(m)])) });
  first.set(at(c, newId, 'phones', c.uid), phoneDoc(f, g.me));
  await soon(first.commit());
  const { entries } = core.plain(g);
  for (let i = 0; i < entries.length; i += 400) {
    const batch = f.writeBatch(c.db);
    for (const e of entries.slice(i, i + 400)) batch.set(entryAt(c, newId, e.id), e);
    await soon(batch.commit());
  }
  // Anything changed on this phone while it was uploading still has to be sent.
  const sent = new Map(entries.map((e) => [e.id, JSON.stringify(e)])), out = {};
  for (const e of core.plain(g).entries) { if (sent.get(e.id) !== JSON.stringify(e)) out[`e/${e.id}`] = 1; sent.delete(e.id); }
  for (const id of sent.keys()) out[`e/${id}`] = 1;
  Object.assign(g, { id: newId, members, shared: true, out });
  sync();
}

/** The group's code. A new one is made when the old one has less than an hour left. */
export async function invite(g) {
  if (g.invite?.expires > Date.now() + DAY / 24) return;
  const c = await soon(connect()), { f } = c;
  const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => ALPHABET[x % 32]).join('');
  const expires = f.Timestamp.fromMillis(Date.now() + DAY), old = g.invite?.code;
  const batch = f.writeBatch(c.db);
  batch.set(f.doc(c.db, 'invites', code), { group: g.id, expires });
  batch.update(at(c, g.id), { invite: { code, expires } });
  await soon(batch.commit());
  g.invite = { code, expires: expires.toMillis() };
  if (old) f.deleteDoc(f.doc(c.db, 'invites', old)).catch(() => {});
}

const cleanCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Returns the group behind a code, or null when the code doesn't work. */
export async function join(text) {
  const code = cleanCode(text);
  if (code.length !== 8) return null;
  const c = await soon(connect()), { f } = c;
  const found = await soon(f.getDoc(f.doc(c.db, 'invites', code))).catch((e) => { if (denied(e)) return null; throw e; });
  if (!found?.exists()) return null;
  const id = found.data().group;
  const read = () => soon(f.getDoc(at(c, id)));
  const doc = await read().catch(async (e) => {
    if (!denied(e)) throw e;
    await soon(f.setDoc(at(c, id, 'phones', c.uid), phoneDoc(f, null, code)));
    return read();
  });
  const docs = await soon(f.getDocsFromServer(f.collection(c.db, 'groups', id, 'entries')));
  const g = find(id) ?? { id, me: null, archived: false, shared: true, members: [], entries: [], out: {} };
  delete g.lost;
  return core.merge(g, doc.data(), docs.docs.map((d) => d.data()));
}

/** The phones that can see the group. */
export async function phones(g) {
  const c = await soon(connect());
  const list = await soon(c.f.getDocsFromServer(c.f.collection(c.db, 'groups', g.id, 'phones')));
  return list.docs.map((d) => ({ id: d.id, member: d.data().member, mine: d.id === c.uid })).sort((a, b) => b.mine - a.mine);
}

/** Tells the others who uses this phone. Only shown in the list of phones, so it isn't important if it fails. */
export async function setMe(g) {
  if (!g.shared) return;
  try { const c = await connect(); await c.f.updateDoc(at(c, g.id, 'phones', c.uid), { member: g.me ?? null }); } catch { /* fine */ }
}

/** Takes a phone out of the group. The code stops working too, so it can't be used to get back in. */
export async function removePhone(g, phone) {
  const c = await soon(connect()), { f } = c;
  const code = g.invite?.code;
  if (code) {
    await soon(f.deleteDoc(f.doc(c.db, 'invites', code))).catch((e) => { if (!denied(e)) throw e; }); // denied: already gone
    await soon(f.updateDoc(at(c, g.id), { invite: f.deleteField() }));
    g.invite = null;
  }
  await soon(f.deleteDoc(at(c, g.id, 'phones', phone)));
}

/** Leaves the group. The last phone out deletes everything in it. */
export async function leave(g) {
  if (g.lost) return;
  const c = await soon(connect()), { f } = c;
  const others = (await phones(g)).some((p) => !p.mine);
  if (others) return void await soon(f.deleteDoc(at(c, g.id, 'phones', c.uid)));
  if (g.invite) await soon(f.deleteDoc(f.doc(c.db, 'invites', g.invite.code))).catch((e) => { if (!denied(e)) throw e; });
  const all = (await soon(f.getDocsFromServer(f.collection(c.db, 'groups', g.id, 'entries')))).docs;
  for (let i = 0; i < all.length; i += 400) {
    const batch = f.writeBatch(c.db);
    all.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await soon(batch.commit());
  }
  const last = f.writeBatch(c.db);
  last.delete(at(c, g.id)); last.delete(at(c, g.id, 'phones', c.uid));
  await soon(last.commit());
}
