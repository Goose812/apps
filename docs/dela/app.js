import * as core from './core.js';
import { texts } from './text.js';
import * as store from './store.js';
import * as sharing from './share.js';
import { setTheme, onSystemTheme } from '../shared/theme.js';

/* ── Basics ─────────────────────────────────────────────────── */

let state = store.load();
let tab = 'expenses';
let draft = null;       // the form being filled in: { kind: 'entry' | 'group' | 'join', key, ... }
let toastTimer;
let newer = '';           // a newer version of the Android app, when there is one
let busy = false;         // waiting for an answer from the shared groups
let phoneList = null;     // { id: group, list } on the share screen

const native = globalThis.Capacitor?.isNativePlatform?.() ? globalThis.Capacitor : null; // set inside the Android app
const APK = 'https://github.com/Goose812/apps/releases/download/dela/split.apk';
const $ = (sel) => document.querySelector(sel);
const uid = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const lang = () => (state.settings.lang === 'sv' ? 'sv' : 'en');
const t = (key, v = {}) => texts[lang()][key].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const locale = () => (lang() === 'sv' ? 'sv-SE' : 'en-GB');
const money = core.formatMoney;
const signed = (v, cur) => (v > 0 ? '+' : '') + money(v, cur);
const tone = (v) => (v > 0 ? 'plus' : v < 0 ? 'minus' : '');

// Templates: everything put into h`...` is escaped unless it is itself an h`...`.
class Html { constructor(s) { this.s = s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const val = (v) => (v == null || v === false ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v));
const h = (parts, ...vals) => new Html(parts.reduce((out, s, i) => out + val(vals[i - 1]) + s));

const icon = {
  back: h`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>`,
  close: h`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16"/></svg>`,
};

function save() { if (!store.save(state)) toast(t('saveFail')); }

function toast(text, undo) {
  const el = $('#toast');
  el.innerHTML = h`<span>${text}</span>${undo && h`<button data-a="undo">${t('undo')}</button>`}`.s;
  el.undo = undo;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), undo ? 7000 : 3000);
}

function ask(text, yes) {
  const d = $('#ask');
  const [no, ok] = d.querySelectorAll('button');
  d.querySelector('p').textContent = text;
  no.textContent = t('cancel'); ok.textContent = yes;
  d.returnValue = '';
  d.showModal();
  return new Promise((done) => {
    no.onclick = () => d.close('no');
    ok.onclick = () => d.close('yes');
    d.onclose = () => done(d.returnValue === 'yes');
  });
}

const findGroup = (id) => state.groups.find((g) => g.id === id);
const nameOf = (g, id) => g.members.find((m) => m.id === id)?.name ?? '?';
const go = (hash) => location.replace(hash);

/* ── Screens ────────────────────────────────────────────────── */

const update = () => newer && h`<div class="stack"><a class="link" href="${APK}">${t('update', { v: newer })}</a></div>`;

const top = (backHref, right) => h`<header class="top">
  ${backHref ? h`<a href="${backHref}">${icon.back}${t('back')}</a>` : h`<span class="brand">Split</span>`}<nav>${right}</nav></header>`;

function myStatus(g) {
  const v = g.me ? core.balances(g).get(g.me) : 0;
  if (!g.me) return { label: t('totalSpent'), text: money(core.totals(g).total, g.currency) };
  if (!v) return { label: '', text: t('settled') };
  return { label: v > 0 ? t('youGetBack') : t('youOwe'), text: money(Math.abs(v), g.currency) };
}

function homeScreen() {
  const row = (g) => {
    const s = myStatus(g);
    return h`<li><a class="item" href="#/g/${g.id}"><span><strong>${g.name}</strong>
      <small>${s.label} ${s.text}</small></span><small>${g.members.length === 1 ? t('person') : t('people', { n: g.members.length })}</small></a></li>`;
  };
  const live = state.groups.filter((g) => !g.archived), old = state.groups.filter((g) => g.archived);
  const right = h`<a href="#/settings">${t('settings')}</a>`;
  if (!state.groups.length) {
    return h`${top(null, right)}<main><div class="hero"><h1>${t('welcome')}</h1><p>${t('welcomeText')}</p></div>
      <div class="row"><a class="btn" href="#/new">${t('newGroup')}</a>${sharing.available && h`<a class="btn outline" href="#/join">${t('join')}</a>`}</div>
      <div class="stack"><button class="link" data-a="example">${t('tryExample')}</button>
      ${!installed() && h`<a class="link" href="#/install">${t('putOnPhone')}</a>`}</div>${update()}</main>`;
  }
  return h`${top(null, right)}<main><div class="hero"><h1>${t('groups')}</h1></div>
    <ul class="list groups">${live.map(row)}</ul>
    ${old.length > 0 && h`<h2>${t('archived')}</h2><ul class="list">${old.map(row)}</ul>`}
    ${sharing.available && h`<div class="stack"><a class="link" href="#/join">${t('join')}</a></div>`}${update()}</main>
    <div class="dock"><a class="btn wide" href="#/new">${t('newGroup')}</a></div>`;
}

function groupScreen(g) {
  const s = myStatus(g);
  const right = !g.lost && h`${sharing.available && h`<a href="#/g/${g.id}/share">${t('shareGroup')}</a>`}<a href="#/g/${g.id}/edit">${t('edit')}</a>`;
  return h`${top('#/', right)}<main>
    <div class="hero"><h1>${g.name}</h1><p class="over">${s.label}</p><p class="big">${s.text}</p>
    ${sharing.waiting(g) && !g.lost && h`<p>${t('waiting')}</p>`}${g.unread > 0 && h`<p class="minus" role="alert">${t('unread', { n: g.unread })}</p>`}</div>
    ${g.lost && h`<div class="notice"><p>${t('lost')}</p><div class="row gap"><a class="btn" href="#/join">${t('join')}</a><button class="btn outline" data-a="leave">${t('removeHere')}</button></div></div>`}
    <div class="tabs" role="tablist">${['expenses', 'balances'].map((k) => h`<button role="tab" aria-selected="${String(tab === k)}" data-a="tab" data-v="${k}">${t(k)}</button>`)}</div>
    ${tab === 'expenses' ? expenseList(g) : balanceList(g)}</main>
    ${!g.lost && h`<div class="dock"><a class="btn wide" href="#/g/${g.id}/new">${t('addExpense')}</a></div>`}`;
}

/* ── Sharing ────────────────────────────────────────────────── */

const showCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;

function shareScreen(g) {
  const wide = (action, label) => h`<div class="dock"><button class="btn wide" data-a="${action}" ${busy ? new Html('disabled') : ''}>${busy ? t('busy') : label}</button></div>`;
  if (!g.shared) return h`${top(`#/g/${g.id}`)}<main><div class="hero"><h1>${t('shareTitle', { name: g.name })}</h1><p>${t('shareText')}</p></div></main>${wide('shareGroup', t('getCode'))}`;
  const works = g.invite?.expires > Date.now();
  if (phoneList?.id !== g.id) { phoneList = { id: g.id, list: null }; loadPhones(g); }
  const phone = (p) => h`<li class="item"><span><strong>${p.member && g.members.some((m) => m.id === p.member) ? nameOf(g, p.member) : t('nobody')}</strong>
    ${p.mine && h`<small>${t('thisPhone')}</small>`}</span>${!p.mine && h`<button class="btn outline small" data-a="removePhone" data-id="${p.id}">${t('remove')}</button>`}</li>`;
  return h`${top(`#/g/${g.id}`)}<main><div class="hero">${works ? h`<p>${t('groupCode', { name: g.name })}</p><h1 class="code">${showCode(g.invite.code)}</h1>
      <p>${t('codeText', { time: new Date(g.invite.expires).toLocaleString(locale(), { weekday: 'long', hour: '2-digit', minute: '2-digit' }) })}</p>` : h`<h1>${t('shareTitle', { name: g.name })}</h1><p>${t('shareText')}</p>`}</div>
    <h2>${t('phones')}</h2>${phoneList.list ? h`<ul class="list">${phoneList.list.map(phone)}</ul>` : h`<p class="note">${t(phoneList.failed ? 'needNet' : 'busy')}</p>`}
    <p class="note">${t('phonesText')}</p>
    <div class="stack"><button class="link danger" data-a="leave">${t('leave')}</button></div></main>
    ${works ? wide('sendCode', t('sendCode')) : wide('shareGroup', t('getCode'))}`;
}

async function loadPhones(g) {
  const mine = phoneList;
  try { mine.list = await sharing.phones(g); } catch { mine.failed = true; }
  if (phoneList === mine && location.hash.endsWith('/share')) render();
}

const joinScreen = (d) => h`${top('#/')}<main><div class="hero"><h1>${t('join')}</h1><p>${t('joinText')}</p></div><form id="form" novalidate autocomplete="off">
    <label class="field"><span>${t('code')}</span><input class="codebox" data-f="code" maxlength="12" placeholder="ABCD-2345" value="${d.code}" autocapitalize="characters" autocorrect="off" spellcheck="false"></label>
    <button hidden></button></form></main>
    <div class="dock"><p class="error" role="alert">${d.error}</p><button class="btn wide" data-a="joinGroup" ${busy ? new Html('disabled') : ''}>${busy ? t('busy') : t('joinDo')}</button></div>`;

const whoScreen = (g) => h`${top(`#/g/${g.id}`)}<main><div class="hero"><p>${g.name}</p><h1>${t('who')}</h1></div>
    <ul class="list">${g.members.filter((m) => m.active).map((m) => h`<li><button class="item" data-a="iAm" data-id="${m.id}"><strong>${m.name}</strong></button></li>`)}
    <li><button class="item" data-a="iAm" data-id=""><strong>${t('notListed')}</strong><small>${t('notListedText')}</small></button></li></ul></main>`;

/** Runs something that needs the internet, with the button showing that it's working. */
async function online(work) {
  if (busy) return false;
  busy = true; render();
  try { await work(); return true; } catch (e) { console.warn(e); toast(t('needNet')); return false; } finally { busy = false; render(); }
}

function expenseList(g) {
  if (!g.entries.length) return h`<h2>${t('noExpenses')}</h2><p class="note">${t('noExpensesText')}</p>`;
  const sorted = [...g.entries].sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  const months = Map.groupBy ? Map.groupBy(sorted, (e) => e.date.slice(0, 7))
    : sorted.reduce((m, e) => m.set(e.date.slice(0, 7), [...(m.get(e.date.slice(0, 7)) || []), e]), new Map());
  const monthName = (m) => {
    const s = new Date(`${m}-15T12:00`).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
    return s[0].toUpperCase() + s.slice(1);
  };
  return [...months].map(([m, list]) => h`<p class="monthname">${monthName(m)}</p><ul class="list">${list.map((e) => expenseRow(g, e))}</ul>`);
}

function expenseRow(g, e) {
  const day = new Date(`${e.date}T12:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  const s = core.shares(e, g.currency);
  const mine = s.owed.find((p) => p.id === g.me)?.amount;
  let title = e.title, who;
  if (e.type === 'transfer') {
    title ||= t('transferTitle');
    who = t('transferRow', { from: nameOf(g, e.payers[0].id), to: nameOf(g, e.split.parts[0].id) });
  } else {
    title ||= t(e.type);
    const income = e.type === 'income';
    who = e.payers.length > 1 ? t(income ? 'severalReceived' : 'severalPaid', { n: e.payers.length })
      : t(income ? 'received' : 'paidBy', { name: nameOf(g, e.payers[0].id) });
  }
  return h`<li><a class="item" href="#/g/${g.id}/e/${encodeURIComponent(e.id)}"><span><strong>${title}</strong>
    <small>${who}, ${day}${e.repeat && h`, ${t('repeats').toLowerCase()}`}</small></span>
    <span class="num"><strong>${e.type === 'income' ? '+' : ''}${money(e.amount, e.currency)}</strong>
    ${e.type !== 'transfer' && mine > 0 && h`<small>${t('yourShare', { x: money(mine, g.currency) })}</small>`}</span></a></li>`;
}

function balanceList(g) {
  const net = core.balances(g), pay = core.payments(g), tot = core.totals(g);
  return h`<h2>${t('settleUp')}</h2>
    ${pay.length ? h`<ul class="list">${pay.map((p) => h`<li class="item"><span><strong>${t('pays', { from: nameOf(g, p.from), to: nameOf(g, p.to) })}</strong>
        <small>${money(p.amount, g.currency)}</small></span>
        <button class="btn outline small" data-a="record" data-from="${p.from}" data-to="${p.to}" data-amount="${p.amount}">${t('record')}</button></li>`)}</ul>`
      : h`<p class="note">${t('noDebts')}</p>`}
    <h2>${t('balances')}</h2>
    <ul class="list">${g.members.map((m) => { const v = net.get(m.id); return h`<li class="item"><span><strong>${m.name}</strong>
      <small>${v > 0 ? t('getsBack') : v < 0 ? t('owes') : t('even')}</small></span><span class="num"><strong class="${tone(v)}">${signed(v, g.currency)}</strong></span></li>`; })}</ul>
    <h2>${t('spending')}</h2>
    <ul class="list"><li class="item"><span><strong>${t('totalSpent')}</strong></span><span class="num"><strong>${money(tot.total, g.currency)}</strong></span></li>
    ${g.members.map((m) => { const p = tot.per.get(m.id); return h`<li class="item"><span><strong>${m.name}</strong>
      <small>${t('paidShare', { paid: money(p.paid, g.currency), share: money(p.share, g.currency) })}</small></span></li>`; })}</ul>
    <div class="stack"><button class="btn outline" data-a="share">${t('shareSummary')}</button></div>`;
}

const segment = (action, options, current) => h`<div class="segment" role="group">${options.map(([v, label]) =>
  h`<button type="button" data-a="${action}" data-v="${v}" aria-pressed="${String(v === current)}">${label}</button>`)}</div>`;

const options = (list, current) => list.map(([v, label]) => (v === current
  ? h`<option value="${v}" selected>${label}</option>` : h`<option value="${v}">${label}</option>`));

/* ── Putting it on the phone ────────────────────────────────── */

const installed = () => !!native || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);

function installScreen() {
  const apple = h`<ol class="steps">${[1, 2, 3].map((n) => h`<li>${t('apple' + n)}</li>`)}</ol><p class="note">${t('appleNote')}</p>
    <div class="row gap"><button class="btn outline" data-a="copyLink">${t('copyLink')}</button></div>`;
  const android = h`<a class="btn wide" href="${APK}">${t('download')}</a><p class="note">${t('androidNote')}</p>`;
  const body = installed() ? h`<p>${t('installedText')}</p><div class="row gap"><a class="btn" href="#/">${t('start')}</a></div>`
    : isApple ? apple : isAndroid ? android : h`<h2>Android</h2>${android}<h2>iPhone</h2>${apple}`;
  return h`${top('#/')}<main><div class="hero"><h1>${t('putOnPhone')}</h1></div>${body}</main>`;
}

function settingsScreen() {
  return h`${top('#/')}<main class="settings"><div class="hero"><h1>${t('settings')}</h1></div>
    <p class="label">${t('language')}</p>${segment('lang', [['en', 'English'], ['sv', 'Svenska']], lang())}
   <p class="label field">${t('appearance')}</p>${segment('theme', [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], state.settings.theme)}
    ${!installed() && h`<div class="stack"><a class="link" href="#/install">${t('putOnPhone')}</a></div>`}
    <h2>${t('data')}</h2><p class="note">${t('dataText')}</p>${sharing.available && h`<p class="note">${t('dataShared')}</p>`}
    <div class="row gap"><button class="btn outline" data-a="backup">${t('backup')}</button><button class="btn outline" data-a="pickRestore">${t('restore')}</button>
    <input type="file" id="restore" accept="application/json,.json" hidden></div></main>`;
}

/* ── Expense form ───────────────────────────────────────────── */

function entryDraft(g, e, from) {
  const src = e ?? from;
  const cur = src?.currency ?? g.currency;
  const usual = g.members.some((m) => m.active && m.weight !== 1);
  const mode = src ? src.split.mode : usual ? 'shares' : 'equal';
  const people = g.members.filter((m) => m.active || src?.payers.some((p) => p.id === m.id) || src?.split.parts.some((p) => p.id === m.id));
  const isTransfer = src?.type === 'transfer';
  const parts = {};
  for (const m of people) {
    const p = src && !isTransfer && src.split.parts.find((x) => x.id === m.id);
    parts[m.id] = {
      on: src && !isTransfer ? !!p : m.active,
      shares: String(p && mode === 'shares' ? p.value : m.weight).replace('.', ','),
      exact: p && mode === 'exact' ? core.toInput(p.value, cur) : '',
    };
  }
  const me = people.some((m) => m.id === g.me) ? g.me : people[0]?.id;
  const paid = {};
  for (const m of people) { const p = src?.payers.find((x) => x.id === m.id); paid[m.id] = p && src.payers.length > 1 ? core.toInput(p.amount, cur) : ''; }
  return {
    kind: 'entry', id: e?.id ?? null, created: e?.created, type: src?.type ?? 'expense', title: src?.title ?? '',
    amount: src ? core.toInput(src.amount, cur) : '', currency: cur, rate: src && cur !== g.currency ? String(src.rate).replace('.', ',') : '', rateNote: '',
    date: e?.date ?? today(), repeat: e?.repeat?.every ?? 'never', oldRepeat: e?.repeat ?? null, oldDate: e?.date,
    people: people.map((m) => m.id), several: (src?.payers.length ?? 1) > 1, payer: src?.payers[0].id ?? me, paid,
    to: isTransfer ? src.split.parts[0].id : people.find((m) => m.id !== (src?.payers[0].id ?? me))?.id,
    mode: isTransfer ? (usual ? 'shares' : 'equal') : mode, parts, error: '',
  };
}

function entryScreen(g, d) {
  const names = d.people.map((id) => [id, nameOf(g, id)]);
  const chips = (action, current) => h`<div class="chips">${names.map(([id, n]) => h`<button type="button" data-a="${action}" data-v="${id}" aria-pressed="${String(id === current)}">${n}</button>`)}</div>`;
  const transfer = d.type === 'transfer';
  return h`${top(`#/g/${g.id}`)}<main><form id="form" novalidate autocomplete="off">
    ${segment('type', [['expense', t('expense')], ['transfer', t('transfer')], ['income', t('income')]], d.type)}
    <div class="amount"><label><span class="label">${t('amount')}</span><input data-f="amount" inputmode="decimal" placeholder="0" value="${d.amount}"></label>
      <label class="cur"><span class="label">${t('currency')}</span><select data-f="currency">${options(core.CURRENCIES.map((c) => [c, c]), d.currency)}</select></label></div>
    ${d.currency !== g.currency && h`<div class="rate"><label class="field"><span>${t('rate', { a: d.currency, b: g.currency })}</span><input data-f="rate" inputmode="decimal" value="${d.rate}"></label>
      <button type="button" class="btn outline small" data-a="rate">${t('rateFetch')}</button></div><p class="note" data-calc="rate"></p>`}
    ${transfer ? h`<p class="field label">${t('from')}</p>${chips('payer', d.payer)}<p class="field label">${t('to')}</p>${chips('to', d.to)}`
      : h`<label class="field"><span>${t('title')}</span><input data-f="title" maxlength="80" placeholder="${t('titleEx')}" value="${d.title}" autocapitalize="sentences"></label>
      <div class="labelrow"><span class="label">${t(d.type === 'income' ? 'whoReceived' : 'whoPaid')}</span><button type="button" class="link" data-a="several">${t(d.several ? 'onePerson' : 'several')}</button></div>
      ${d.several ? h`<ul class="parts">${names.map(([id, n]) => h`<li><label class="who">${n}</label><input data-f="paid" data-id="${id}" aria-label="${n}" inputmode="decimal" placeholder="0" value="${d.paid[id]}"></li>`)}</ul><p class="note" data-calc="paid"></p>`
        : chips('payer', d.payer)}
      <p class="field label">${t('splitBetween')}</p>${segment('mode', [['equal', t('equal')], ['shares', t('shares')], ['exact', t('exact')]], d.mode)}
      <ul class="parts">${names.map(([id, n]) => h`<li><label class="who"><input type="checkbox" data-f="on" data-id="${id}" ${d.parts[id].on ? new Html('checked') : ''}>${n}</label>
        ${d.mode === 'shares' && h`<input class="sharebox" data-f="shares" data-id="${id}" aria-label="${t('share')} ${n}" inputmode="decimal" value="${d.parts[id].shares}">`}
        ${d.mode === 'exact' ? h`<input data-f="exact" data-id="${id}" aria-label="${n}" inputmode="decimal" placeholder="0" value="${d.parts[id].exact}">` : h`<output data-calc="part" data-id="${id}"></output>`}</li>`)}</ul>
      ${d.mode === 'exact' && h`<p class="note" data-calc="exact"></p>`}`}
    <div class="two"><label class="field"><span>${t('date')}</span><input type="date" data-f="date" value="${d.date}"></label>
      ${!transfer && h`<label class="field"><span>${t('repeat')}</span><select data-f="repeat">${options(['never', 'week', 'month', 'year'].map((k) => [k, t(k)]), d.repeat)}</select></label>`}</div>
    ${d.id && h`<div class="stack"><button type="button" class="link" data-a="duplicate">${t('duplicate')}</button><button type="button" class="link danger" data-a="deleteEntry">${t('delete')}</button></div>`}
    <button hidden></button></form></main>
    <div class="dock"><p class="error" role="alert">${d.error}</p><button class="btn wide" data-a="saveEntry">${t('save')}</button></div>`;
}

const sumOf = (list, cur) => list.reduce((a, s) => a + (core.parseAmount(s || '0', cur) ?? 0), 0);

/** Fills in the worked-out numbers without redrawing the form, so typing is never interrupted. */
function calc() {
  if (draft?.kind !== 'entry') return;
  const d = draft, total = core.parseAmount(d.amount, d.currency) ?? 0;
  const put = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  const compare = (sum) => { const left = total - sum; return !total ? '' : left === 0 ? t('adds') : t(left > 0 ? 'left' : 'over', { x: money(Math.abs(left), d.currency) }); };
  put('[data-calc="rate"]', d.rateNote);
  put('[data-calc="paid"]', compare(sumOf(Object.values(d.paid), d.currency)));
  put('[data-calc="exact"]', compare(sumOf(d.people.filter((id) => d.parts[id].on).map((id) => d.parts[id].exact), d.currency)));
  const weights = d.people.map((id) => (!d.parts[id].on ? 0 : d.mode === 'equal' ? 1 : core.parseDecimal(d.parts[id].shares) ?? 0));
  const amounts = core.allocate(total, weights);
  document.querySelectorAll('[data-calc="part"]').forEach((el) => {
    const i = d.people.indexOf(el.dataset.id);
    el.textContent = weights[i] && total ? money(amounts[i], d.currency) : '';
  });
}

function buildEntry(g, d) {
  const fail = (key) => { throw new Error(t(key)); };
  const amount = core.parseAmount(d.amount, d.currency);
  if (!amount) fail('errAmount');
  const rate = d.currency === g.currency ? 1 : core.parseDecimal(d.rate);
  if (!rate) fail('errRate');
  if (!d.date) fail('errDate');
  const transfer = d.type === 'transfer';
  let payers = [{ id: d.payer, amount }];
  let split;
  if (transfer) {
    if (!d.to || d.payer === d.to) fail('errSame');
    split = { mode: 'exact', parts: [{ id: d.to, value: amount }] };
  } else {
    if (d.several) {
      payers = d.people.map((id) => ({ id, amount: core.parseAmount(d.paid[id] || '0', d.currency) }));
      if (payers.some((p) => p.amount === null) || payers.reduce((a, p) => a + p.amount, 0) !== amount) fail('errPayers');
      payers = payers.filter((p) => p.amount);
    }
    let parts = d.people.filter((id) => d.parts[id].on).map((id) => ({
      id, value: d.mode === 'equal' ? 1 : d.mode === 'shares' ? core.parseDecimal(d.parts[id].shares) : core.parseAmount(d.parts[id].exact || '0', d.currency),
    }));
    if (parts.some((p) => p.value === null)) fail(d.mode === 'shares' ? 'errShare' : 'errExact');
    parts = parts.filter((p) => p.value);
    if (!parts.length) fail('errParts');
    if (d.mode === 'exact' && parts.reduce((a, p) => a + p.value, 0) !== amount) fail('errExact');
    split = { mode: d.mode, parts };
  }
  let repeat = null;
  if (!transfer && d.repeat !== 'never') {
    const same = d.oldRepeat?.every === d.repeat && d.oldDate === d.date;
    const last = g.entries.find((e) => e.id === d.id)?.repeat?.last ?? d.oldRepeat?.last; // may have moved on while the form was open
    // A changed schedule only counts from today, so it can't fill in the past a second time.
    repeat = { every: d.repeat, last: same ? last ?? null : d.oldRepeat ? today() : null };
  }
  return { id: d.id ?? uid(), type: d.type, title: transfer ? '' : d.title.trim(), amount, currency: d.currency, rate, date: d.date, payers, split, repeat, created: d.created ?? Date.now() };
}

/* ── Group form ─────────────────────────────────────────────── */

function groupDraft(g) {
  return {
    kind: 'group', id: g?.id ?? null, name: g?.name ?? '', currency: g?.currency ?? state.groups.at(-1)?.currency ?? 'SEK', simplify: g?.simplify ?? true, error: '',
    members: g ? g.members.map((m) => ({ ...m, weight: String(m.weight).replace('.', ',') })) : [0, 1].map(() => ({ id: uid(), name: '', weight: '1', active: true })),
    me: g ? g.me : 0,
    before: g && structuredClone({ name: g.name, currency: g.currency, simplify: g.simplify, me: g.me, members: g.members }),
  };
}

function groupForm(g, d) {
  const used = g ? core.usedMembers(g) : new Set();
  if (d.me === 0) d.me = d.members[0].id;
  return h`${top(g ? `#/g/${g.id}` : '#/')}<main><div class="hero"><h1>${t(g ? 'editGroup' : 'newGroup')}</h1></div><form id="form" novalidate autocomplete="off">
    <label class="field"><span>${t('groupName')}</span><input data-f="name" maxlength="60" placeholder="${t('groupNameEx')}" value="${d.name}" autocapitalize="sentences"></label>
    <label class="field"><span>${t('currency')}</span><select data-f="currency" ${g?.entries.length || g?.shared ? new Html('disabled') : ''}>${options(core.CURRENCIES.map((c) => [c, c]), d.currency)}</select></label>
    ${g?.shared ? h`<p class="note">${t('currencyShared')}</p>` : g?.entries.length > 0 && h`<p class="note">${t('currencyLocked')}</p>`}
    <h2>${t('members')}</h2>
    <ul class="members">${d.members.map((m, i) => h`<li><label><span class="label">${t('name')}</span><input data-f="mname" data-i="${i}" maxlength="40" value="${m.name}" autocapitalize="words"></label>
      <label><span class="label">${t('share')}</span><input data-f="mweight" data-i="${i}" inputmode="decimal" value="${m.weight}"></label>
      ${used.has(m.id) ? h`<span></span><label class="check out" ><input type="checkbox" data-f="mactive" data-i="${i}" ${m.active ? new Html('checked') : ''}><span><small>${t('active')}</small></span></label>`
        : h`<button type="button" class="icon" data-a="removeMember" data-i="${i}" aria-label="${t('remove')} ${m.name}">${icon.close}</button>`}</li>`)}</ul>
    <button type="button" class="link" data-a="addMember">${t('addMember')}</button>
    <p class="note">${t('shareHelp')}</p>
    <label class="field"><span>${t('me')}</span><select data-f="me">${options([['', t('nobody')], ...d.members.map((m, i) => [m.id, m.name || `${t('name')} ${i + 1}`])], d.me ?? '')}</select></label>
    <label class="check"><input type="checkbox" data-f="simplify" ${d.simplify ? new Html('checked') : ''}><span>${t('simplify')}<small>${t('simplifyText')}</small></span></label>
    ${g && h`<div class="stack"><button type="button" class="link" data-a="archive">${t(g.archived ? 'unarchive' : 'archive')}</button>${g.shared ? h`<button type="button" class="link danger" data-a="leave">${t('leave')}</button>` : h`<button type="button" class="link danger" data-a="deleteGroup">${t('deleteGroup')}</button>`}</div>`}
    <button hidden></button></form></main>
    <div class="dock"><p class="error" role="alert">${d.error}</p><button class="btn wide" data-a="saveGroup">${t(g ? 'save' : 'create')}</button></div>`;
}

function buildGroup(g, d) {
  const fail = (key) => { throw new Error(t(key)); };
  if (!d.name.trim()) fail('errGroupName');
  if (d.members.length < 2) fail('errMembers');
  const members = d.members.map((m) => ({ id: m.id, name: m.name.trim(), weight: core.parseDecimal(m.weight), active: m.active }));
  if (members.some((m) => !m.name)) fail('errMemberName');
  if (new Set(members.map((m) => m.name.toLowerCase())).size < members.length) fail('errDouble');
  if (members.some((m) => !m.weight)) fail('errShare');
  if (!members.some((m) => m.active)) fail('errParts');
  return {
    id: g?.id ?? uid(), entries: [], archived: false, name: d.name.trim(), currency: d.currency, simplify: d.simplify,
    members, me: members.some((m) => m.id === d.me) ? d.me : null,
  };
}

/* ── Drawing the right screen ───────────────────────────────── */

function route() {
  const [, a, id, sub, eid] = location.hash.split('/');
  if (a === 'settings') return { view: settingsScreen };
  if (a === 'install') return { view: installScreen };
  if (a === 'new') return { key: 'new', draft: () => groupDraft(null), view: (d) => groupForm(null, d) };
  if (a === 'join' && sharing.available) return { key: 'join', draft: () => ({ kind: 'join', code: '', error: '' }), view: joinScreen };
  if (a !== 'g') return { view: homeScreen };
  const g = findGroup(id);
  if (!g) return { view: () => h`${top('#/')}<main><div class="hero"><h1>${t('notFound')}</h1></div></main>` };
  if (g.lost) return { g, view: () => groupScreen(g) };
  if (sub === 'share' && sharing.available) return { g, view: () => shareScreen(g) };
  if (sub === 'who') return { g, view: () => whoScreen(g) };
  if (sub === 'edit') return { g, key: `edit${id}`, draft: () => groupDraft(g), view: (d) => groupForm(g, d) };
  if (sub === 'new') return { g, key: `add${id}`, draft: () => entryDraft(g), view: (d) => entryScreen(g, d) };
  const e = sub === 'e' && g.entries.find((x) => x.id === decodeURIComponent(eid));
  if (e) return { g, e, key: `e${e.id}`, draft: () => entryDraft(g, e), view: (d) => entryScreen(g, d) };
  return { g, view: () => groupScreen(g) };
}

function render() {
  const r = route();
  if (!r.key) draft = null;
  else if (draft?.key !== r.key) draft = { ...r.draft(), key: r.key };
  document.documentElement.lang = lang();
  const theme = setTheme(state.settings.theme);
  native?.nativePromise('SystemBars', 'setStyle', { style: theme.toUpperCase() }); // clock and battery readable
  $('#app').innerHTML = r.view(draft).s;
  calc();
}

function showError(message) {
  draft.error = message;
  const el = $('.dock .error');
  if (el) el.textContent = message;
}

/* ── What the buttons do ────────────────────────────────────── */

const actions = {
  undo() { const el = $('#toast'); el.classList.remove('on'); el.undo?.(); el.undo = null; },
  tab({ v }) { tab = v; render(); },
  copyLink() { navigator.clipboard.writeText(location.href).then(() => toast(t('copied')), () => toast(location.href)); },
  lang({ v }) { state.settings.lang = v; save(); render(); },
  theme({ v }) { state.settings.theme = v; save(); render(); },
  type({ v }) { draft.type = v; draft.error = ''; render(); },
  mode({ v }) { draft.mode = v; draft.error = ''; render(); },
  payer({ v }) { draft.payer = v; if (draft.type === 'transfer' && draft.to === v) draft.to = draft.people.find((id) => id !== v); render(); },
  to({ v }) { draft.to = v; if (draft.payer === v) draft.payer = draft.people.find((id) => id !== v); render(); },
  several() { draft.several = !draft.several; if (draft.several && !Object.values(draft.paid).some(Boolean)) draft.paid[draft.payer] = draft.amount; render(); },

  async rate() {
    const d = draft, g = route().g, a = d.currency;
    try {
      const date = d.date && d.date < today() ? d.date : 'latest';
      const res = await fetch(`https://api.frankfurter.dev/v1/${date}?base=${a}&symbols=${g.currency}`);
      const data = await res.json();
      const rate = data.rates[g.currency];
      if (!(rate > 0)) throw new Error('no rate');
      if (draft !== d || d.currency !== a) return;
      d.rate = String(rate).replace('.', ',');
      d.rateNote = t('rateFrom', { date: data.date });
    } catch { d.rateNote = t('rateFail'); }
    if (draft === d) render();
  },

  saveEntry() {
    const { g } = route();
    if (!g || g.lost) return go(g ? `#/g/${g.id}` : '#/');
    let e;
    try { e = buildEntry(g, draft); } catch (err) { return showError(err.message); }
    const i = g.entries.findIndex((x) => x.id === e.id);
    if (i >= 0) g.entries[i] = e; else g.entries.push(e);
    if (!g.shared) core.addDueRepeats(g, today()); // for shared groups share.js does it
    sharing.touch(g, `e/${e.id}`);
    save(); store.keep();
    tab = e.type === 'transfer' ? 'balances' : 'expenses';
    go(`#/g/${g.id}`);
  },
  deleteEntry() {
    const { g, e } = route();
    if (!e) return go(g ? `#/g/${g.id}` : '#/'); // someone else just deleted it
    g.entries = g.entries.filter((x) => x !== e);
    sharing.touch(g, `e/${e.id}`);
    save(); go(`#/g/${g.id}`);
    toast(t('deleted'), () => {
      const now = findGroup(g.id);
      if (!now || now.entries.some((x) => x.id === e.id)) return;
      now.entries.push(e); sharing.touch(now, `e/${e.id}`); save(); render();
    });
  },
  duplicate() {
    const { g, e } = route();
    draft = { ...entryDraft(g, null, e), key: `add${g.id}` };
    go(`#/g/${g.id}/new`);
    scrollTo(0, 0);
  },
  record({ from, to, amount }) {
    const { g } = route();
    draft = { ...entryDraft(g), key: `add${g.id}`, type: 'transfer', payer: from, to, amount: core.toInput(Number(amount), g.currency) };
    for (const id of [from, to]) if (!draft.people.includes(id)) { draft.people.push(id); draft.parts[id] = { on: false, shares: '1', exact: '' }; draft.paid[id] = ''; }
    location.hash = `#/g/${g.id}/new`;
  },

  addMember() {
    draft.members.push({ id: uid(), name: '', weight: '1', active: true });
    render();
    $(`[data-f="mname"][data-i="${draft.members.length - 1}"]`).focus();
  },
  removeMember({ i }) { const [m] = draft.members.splice(Number(i), 1); if (draft.me === m.id) draft.me = null; render(); },
  saveGroup() {
    const { g } = route();
    let next;
    try { next = buildGroup(g, draft); } catch (err) { return showError(err.message); }
    if (g) {
      const me = g.me;
      sharing.touch(g, ...core.applyEdit(g, draft.before, next));
      if (g.me !== me) sharing.setMe(g);
    } else { state.groups.push(next); tab = 'expenses'; }
    save(); store.keep(); go(`#/g/${next.id}`);
  },
  archive() { const { g } = route(); g.archived = !g.archived; save(); go('#/'); },
  async deleteGroup() {
    const { g } = route();
    if (!(await ask(t('deleteGroupAsk', { name: g.name }), t('delete')))) return;
    state.groups = state.groups.filter((x) => x !== g);
    save(); go('#/');
  },

  async shareGroup() {
    const { g } = route();
    const ok = await online(async () => {
      if (!g.shared) { await sharing.share(g, uid()); save(); }
      history.replaceState(null, '', `#/g/${g.id}/share`);
      await sharing.invite(g); save();
    });
    if (ok) store.keep();
  },
  async sendCode() {
    const { g } = route(), code = showCode(g.invite.code);
    const text = t('codeMessage', { name: g.name, code, url: 'https://gooseisloo.se/apps/dela/#/install' });
    try {
      if (native) await native.nativePromise('Share', 'share', { text });
      else if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast(t('copied')); }
    } catch { /* closed the share sheet */ }
  },
  async joinGroup() {
    const d = draft;
    if (d.code.replace(/[^a-z0-9]/gi, '').length !== 8) return showError(t('errCode'));
    let g;
    if (!(await online(async () => { g = await sharing.join(d.code); }))) return;
    if (!g) return showError(t('errCodeWrong'));
    if (!findGroup(g.id)) state.groups.push(g);
    save(); store.keep(); sharing.sync();
    go(`#/g/${g.id}${g.me ? '' : '/who'}`);
  },
  iAm({ id }) {
    const { g } = route();
    g.me = id || null;
    save(); sharing.setMe(g); go(`#/g/${g.id}`);
  },
  async removePhone({ id }) {
    const { g } = route();
    if (!(await ask(t('removePhoneAsk'), t('remove')))) return;
    await online(async () => { await sharing.removePhone(g, id); save(); });
    phoneList = null; render();
  },
  async leave() {
    const { g } = route();
    let alone = false;
    if (!g.lost && !(await online(async () => { alone = (await sharing.phones(g)).every((p) => p.mine); }))) return;
    if (!(await ask(t(alone ? 'leaveLastAsk' : g.lost ? 'removeHereAsk' : 'leaveAsk', { name: g.name }), t(g.lost ? 'removeHere' : 'leave')))) return;
    await online(async () => {
      await sharing.leave(g);
      state.groups = state.groups.filter((x) => x.id !== g.id);
      save(); sharing.sync(); go('#/');
    });
  },

  async share() {
    const { g } = route();
    const pay = core.payments(g);
    const text = [g.name, `${t('totalSpent')}: ${money(core.totals(g).total, g.currency)}`, '',
      ...(pay.length ? pay.map((p) => `${t('pays', { from: nameOf(g, p.from), to: nameOf(g, p.to) })} ${money(p.amount, g.currency)}`) : [t('noDebts')])].join('\n');
    try {
      if (native) await native.nativePromise('Share', 'share', { text });
      else if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast(t('copied')); }
    } catch { /* closed the share sheet */ }
  },
  async backup() {
    const data = JSON.stringify({ app: 'dela', saved: today(), groups: state.groups.map(core.plain) }, null, 1), file = `split-${today()}.json`;
    if (native) {
      try {
        const { uri } = await native.nativePromise('Filesystem', 'writeFile', { path: file, data, directory: 'CACHE', encoding: 'utf8' });
        await native.nativePromise('Share', 'share', { files: [uri] });
      } catch { /* closed the share sheet */ }
      return;
    }
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: file });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  pickRestore() { $('#restore').click(); },
  example() { state.groups.push(example()); save(); render(); },
};

async function restore(file) {
  let groups;
  try { groups = core.readBackup(await file.text()); } catch { return toast(t('restoreFail')); }
  const shared = state.groups.filter((g) => g.shared); // these live on, whatever is in the backup
  if (!(await ask(t(shared.length ? 'restoreAskShared' : 'restoreAsk', { n: groups.length }), t('restore')))) return;
  state.groups = [...shared, ...groups.filter((g) => !shared.some((s) => s.id === g.id))];
  save(); render(); toast(t('restored'));
}

function example() {
  const sv = lang() === 'sv';
  const people = ['Alex', 'Kim', 'Robin', 'Sam'].map((name) => ({ id: uid(), name, weight: 1, active: true }));
  const [a, k, r, s] = people.map((p) => p.id);
  const ago = (n) => { const d = new Date(`${today()}T12:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const e = (title, amount, payer, days, o = {}) => ({ id: uid(), type: 'expense', title, amount, currency: 'SEK', rate: 1, date: ago(days), payers: [{ id: payer, amount }],
    split: { mode: 'equal', parts: people.map((p) => ({ id: p.id, value: 1 })) }, repeat: null, created: Date.now() - days, ...o });
  return { id: uid(), name: sv ? 'Fjällresan' : 'Mountain trip', currency: 'SEK', simplify: true, archived: false, me: a, members: people, entries: [
    e(sv ? 'Stuga' : 'Cabin', 480000, a, 34),
    e(sv ? 'Bensin' : 'Petrol', 89650, k, 33),
    e(sv ? 'Matvaror' : 'Groceries', 124300, r, 5),
    e(sv ? 'Liftkort' : 'Ski passes', 156000, s, 4, { split: { mode: 'shares', parts: [{ id: k, value: 1 }, { id: r, value: 1 }, { id: s, value: 2 }] } }),
    e(sv ? 'Middag i Norge' : 'Dinner in Norway', 98000, a, 3, { currency: 'NOK', rate: 0.95, payers: [{ id: a, amount: 98000 }] }),
    e('', 100000, k, 1, { type: 'transfer', split: { mode: 'exact', parts: [{ id: a, value: 100000 }] } }),
  ] };
}

/* ── Events ─────────────────────────────────────────────────── */

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-a]');
  if (el) actions[el.dataset.a](el.dataset);
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); actions[{ entry: 'saveEntry', group: 'saveGroup', join: 'joinGroup' }[draft.kind]](); });

document.addEventListener('input', (ev) => {
  const el = ev.target, { f, id, i } = el.dataset;
  if (!f || !draft) return;
  const v = el.type === 'checkbox' ? el.checked : el.value;
  if (f === 'on' || f === 'shares' || f === 'exact') {
    draft.parts[id][f] = v;
    if (f === 'exact' && v && !draft.parts[id].on) { draft.parts[id].on = true; $(`[data-f="on"][data-id="${id}"]`).checked = true; }
  } else if (f === 'paid') draft.paid[id] = v;
  else if (f === 'mname') draft.members[i].name = v;
  else if (f === 'mweight') draft.members[i].weight = v;
  else if (f === 'mactive') draft.members[i].active = v;
  else if (f === 'me') draft.me = v || null;
  else draft[f] = v;
  if (f === 'rate') draft.rateNote = '';
  if (draft.error) showError('');
  if (f === 'mname') { // keep the names in "You are" up to date
    const opt = $(`[data-f="me"] option[value="${draft.members[i].id}"]`);
    if (opt) opt.textContent = v || `${t('name')} ${Number(i) + 1}`;
  }
  if (f === 'currency' && draft.kind === 'entry') {
    const { g } = route();
    draft.rateNote = '';
    // Start from the rate used last time for this currency.
    const last = [...g.entries].reverse().find((e) => e.currency === v);
    draft.rate = last && v !== g.currency ? String(last.rate).replace('.', ',') : '';
    render();
    if (v !== g.currency && !draft.rate) actions.rate();
    return;
  }
  calc();
});
document.addEventListener('change', (ev) => { if (ev.target.id === 'restore' && ev.target.files[0]) restore(ev.target.files[0]); });

function catchUp() {
  const n = state.groups.filter((g) => !g.archived && !g.shared).reduce((a, g) => a + core.addDueRepeats(g, today()), 0);
  if (n) { save(); toast(t('repeatsAdded', { n })); }
  return n;
}

let shown = '';
addEventListener('hashchange', () => {
  render();
  if (location.hash !== shown) scrollTo(0, 0);
  if (!location.hash.startsWith('#/g/')) tab = 'expenses';
  shown = location.hash;
  if (!location.hash.endsWith('/share')) phoneList = null;
  if (location.hash.endsWith('/new') && location.hash.includes('/g/')) $('[data-f="amount"]')?.focus();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && catchUp() && !draft) render(); });
onSystemTheme(render);
store.onOutsideChange(() => { state = store.load(); render(); });

catchUp();
render();
shown = location.hash;
sharing.begin({
  groups: () => state.groups, today,
  changed() { save(); if (!draft && !$('#ask').open) render(); },
  refused() { toast(t('refused')); },
});
if (native) {
  native.addListener('App', 'backButton', () => {
    if ($('#ask').open) $('#ask').close();
    else if (/^#?\/?$/.test(location.hash)) native.nativePromise('App', 'minimizeApp', {});
    else $('.top a').click();
  });
  const version = async (url) => (await (await fetch(url, { cache: 'no-store' })).json()).version;
  // The old address forwards to the new one in a way fetch can't follow, so it only helps if the domain is gone.
  const latest = version('https://gooseisloo.se/apps/dela/version.json').catch(() => version('https://goose812.github.io/apps/dela/version.json'));
  Promise.all([latest, version('version.json')]).then(([theirs, mine]) => {
    if (theirs.localeCompare(mine, 'en', { numeric: true }) > 0) { newer = theirs; if (!draft) render(); }
  }).catch(() => { /* offline */ });
} else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
