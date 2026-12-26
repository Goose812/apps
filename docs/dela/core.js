// Money logic. No screens, no storage: everything here is pure and tested in tests/core.test.js.
// Amounts are whole numbers in the currency's smallest unit (öre, cents), so nothing is lost to rounding.

export const CURRENCIES = ['SEK', 'EUR', 'USD', 'GBP', 'NOK', 'DKK', 'ISK', 'CHF', 'PLN', 'CZK', 'HUF', 'TRY', 'THB', 'JPY', 'AUD', 'CAD'];
const NO_DECIMALS = new Set(['ISK', 'JPY']);
// "kr" and "$" mean several currencies. Only SEK and USD get the bare symbol; these show their code.
const SHOW_CODE = new Set(['NOK', 'DKK', 'ISK', 'AUD', 'CAD']);
const MAX_MINOR = 1e12;

export const digits = (currency) => (NO_DECIMALS.has(currency) ? 0 : 2);

/** "1 234,50", "1,234.50" and "12.5" -> minor units. Returns null when it isn't a clear amount. */
export function parseAmount(text, currency) {
  const s = String(text).replace(/[\s\u00a0\u202f'’]/g, '').replace(/[.,]$/, '');
  const m = s.match(/^(.*?)(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  const [, whole, dec = ''] = m;
  const plain = /^\d+$/.test(whole);
  const grouped = /^[1-9]\d{0,2}(,\d{3})+$|^[1-9]\d{0,2}(\.\d{3})+$/.test(whole);
  if (!plain && !grouped && !(whole === '' && dec)) return null;
  const d = digits(currency);
  if (d === 0 && Number(dec) > 0) return null;
  const minor = Number(whole.replace(/[.,]/g, '') || 0) * 10 ** d + (d ? Number(dec.padEnd(d, '0')) : 0);
  return minor <= MAX_MINOR ? minor : null;
}

/** Plain decimal (exchange rates, shares). "0,125" -> 0.125 */
export function parseDecimal(text) {
  const s = String(text).trim().replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n <= 1e9 ? n : null;
}

export function toInput(minor, currency) {
  const d = digits(currency);
  const v = minor / 10 ** d;
  return (Number.isInteger(v) ? String(v) : v.toFixed(d)).replace('.', ',');
}

export function formatMoney(minor, currency) {
  return new Intl.NumberFormat('sv-SE', {
    style: 'currency', currency, currencyDisplay: SHOW_CODE.has(currency) ? 'code' : 'narrowSymbol',
    minimumFractionDigits: minor % 10 ** digits(currency) ? digits(currency) : 0,
    maximumFractionDigits: digits(currency),
  }).format(minor / 10 ** digits(currency));
}

/** Split a whole amount by weights. The parts always add up to exactly the total. */
export function allocate(total, weights) {
  const w = weights.map((x) => BigInt(Math.max(0, Math.round(x * 1000))));
  const sum = w.reduce((a, b) => a + b, 0n);
  if (sum === 0n) return weights.map(() => 0);
  const t = BigInt(total);
  const out = w.map((x) => (t * x) / sum);
  let left = Number(t - out.reduce((a, b) => a + b, 0n));
  const order = w.map((x, i) => ({ i, rest: (t * x) % sum }))
    .sort((a, b) => (a.rest === b.rest ? a.i - b.i : a.rest > b.rest ? -1 : 1));
  for (let k = 0; left > 0; k++, left--) out[order[k].i] += 1n;
  return out.map(Number);
}

/** The entry's total in the group's currency. */
export function converted(entry, groupCurrency) {
  if (entry.currency === groupCurrency) return entry.amount;
  return Math.round(entry.amount * entry.rate * 10 ** (digits(groupCurrency) - digits(entry.currency)));
}

/** Who paid and who it was for, in the group's currency. */
export function shares(entry, groupCurrency) {
  const total = converted(entry, groupCurrency);
  const paid = allocate(total, entry.payers.map((p) => p.amount));
  const owed = allocate(total, entry.split.parts.map((p) => (entry.split.mode === 'equal' ? 1 : p.value)));
  return {
    total,
    paid: entry.payers.map((p, i) => ({ id: p.id, amount: paid[i] })),
    owed: entry.split.parts.map((p, i) => ({ id: p.id, amount: owed[i] })),
  };
}

function entryNet(entry, groupCurrency) {
  const s = shares(entry, groupCurrency);
  const sign = entry.type === 'income' ? -1 : 1;
  const net = new Map();
  for (const p of s.paid) net.set(p.id, (net.get(p.id) || 0) + sign * p.amount);
  for (const p of s.owed) net.set(p.id, (net.get(p.id) || 0) - sign * p.amount);
  return net;
}

/** Positive: gets money back. Negative: owes. Always adds up to zero. */
export function balances(group) {
  const net = new Map(group.members.map((m) => [m.id, 0]));
  for (const e of group.entries) {
    for (const [id, v] of entryNet(e, group.currency)) net.set(id, (net.get(id) || 0) + v);
  }
  return net;
}

/** Few payments that bring everyone to zero: equal pairs first, then largest against largest. */
export function settle(net) {
  const plus = [], minus = [], out = [];
  for (const [id, v] of net) if (v > 0) plus.push({ id, v }); else if (v < 0) minus.push({ id, v: -v });
  for (const m of minus) {
    const p = plus.find((x) => x.v === m.v);
    if (p) { out.push({ from: m.id, to: p.id, amount: m.v }); p.v = 0; m.v = 0; }
  }
  const big = (list) => list.reduce((a, b) => (b.v > a.v ? b : a), { v: 0 });
  for (;;) {
    const p = big(plus), m = big(minus);
    if (!p.v || !m.v) return out;
    const amount = Math.min(p.v, m.v);
    out.push({ from: m.id, to: p.id, amount });
    p.v -= amount; m.v -= amount;
  }
}

/** Without simplifying: each person pays back exactly those who paid for them. */
export function directDebts(group) {
  const ledger = new Map();
  for (const e of group.entries) {
    for (const { from, to, amount } of settle(entryNet(e, group.currency))) {
      const [a, b, v] = from < to ? [from, to, amount] : [to, from, -amount];
      const key = JSON.stringify([a, b]);
      ledger.set(key, (ledger.get(key) || 0) + v);
    }
  }
  const out = [];
  for (const [key, v] of ledger) {
    const [a, b] = JSON.parse(key);
    if (v > 0) out.push({ from: a, to: b, amount: v });
    if (v < 0) out.push({ from: b, to: a, amount: -v });
  }
  return out.sort((x, y) => y.amount - x.amount);
}

export const payments = (group) => (group.simplify ? settle(balances(group)) : directDebts(group));

/** What the group spent, and per member what they paid and what was for them. Transfers don't count. */
export function totals(group) {
  const per = new Map(group.members.map((m) => [m.id, { paid: 0, share: 0 }]));
  let total = 0;
  for (const e of group.entries) {
    if (e.type === 'transfer') continue;
    const sign = e.type === 'income' ? -1 : 1;
    const s = shares(e, group.currency);
    total += sign * s.total;
    for (const p of s.paid) per.get(p.id).paid += sign * p.amount;
    for (const p of s.owed) per.get(p.id).share += sign * p.amount;
  }
  return { total, per };
}

/** The nth repeat after a start date. The 31st becomes the last day of shorter months. */
export function repeatDate(start, every, n) {
  const [y, m, d] = start.split('-').map(Number);
  if (every === 'week') return new Date(Date.UTC(y, m - 1, d + 7 * n)).toISOString().slice(0, 10);
  const months = m - 1 + n * (every === 'year' ? 12 : 1);
  const last = new Date(Date.UTC(y, months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, months, Math.min(d, last))).toISOString().slice(0, 10);
}

/**
 * Adds the repeats that are due. Ids come from the original's id and the date, so two phones
 * that do this at the same time make the same entry, and a repeat that was deleted stays deleted.
 */
export function addDueRepeats(group, today) {
  const added = [];
  const have = new Set(group.entries.map((e) => e.id));
  for (const e of [...group.entries]) {
    if (!e.repeat) continue;
    for (let n = 1; n <= 1000; n++) {
      const date = repeatDate(e.date, e.repeat.every, n);
      if (date > today) break;
      if (e.repeat.last && date <= e.repeat.last) continue;
      e.repeat.last = date;
      const id = `${e.id}@${date}`;
      if (have.has(id)) continue;
      added.push({ ...structuredClone(e), id, date, repeat: null });
    }
  }
  group.entries.push(...added);
  return added.length;
}

/** Checks a backup file before it replaces anything. Returns clean data or throws. */
export function readBackup(text) {
  const bad = () => { throw new Error('bad backup'); };
  const data = JSON.parse(text);
  if (data?.app !== 'dela' || !Array.isArray(data.groups)) bad();
  const str = (v) => (typeof v === 'string' ? v : bad());
  const int = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : bad());
  const num = (v) => (Number.isFinite(v) && v >= 0 ? v : bad());
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) && !Number.isNaN(Date.parse(v)) ? v : bad());
  const cur = (v) => (CURRENCIES.includes(v) ? v : bad());
  const one = (v, list) => (list.includes(v) ? v : bad());
  return data.groups.map((g) => {
    const members = g.members.map((m) => ({ id: str(m.id), name: str(m.name), weight: num(m.weight), active: m.active !== false }));
    const ids = members.map((m) => m.id);
    const who = (v) => one(v, ids);
    return {
      id: str(g.id), name: str(g.name), currency: cur(g.currency), simplify: g.simplify !== false,
      archived: g.archived === true, me: ids.includes(g.me) ? g.me : null, members,
      entries: g.entries.map((e) => ({
        id: str(e.id), type: one(e.type, ['expense', 'income', 'transfer']), title: str(e.title),
        amount: int(e.amount), currency: cur(e.currency), rate: num(e.rate), date: date(e.date),
        payers: e.payers.map((p) => ({ id: who(p.id), amount: int(p.amount) })),
        split: {
          mode: one(e.split.mode, ['equal', 'shares', 'exact']),
          parts: e.split.parts.map((p) => ({ id: who(p.id), value: num(p.value) })),
        },
        repeat: e.repeat ? { every: one(e.repeat.every, ['week', 'month', 'year']), last: e.repeat.last ? date(e.repeat.last) : null } : null,
        created: num(e.created ?? 0),
      })),
    };
  });
}
