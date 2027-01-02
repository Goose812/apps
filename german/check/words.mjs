// Looks up every word of the course in Wikidata (CC0) and German Wiktionary (only looked at, nothing is copied) and writes what they say
// to words.json next to this file. npm test compares the course with that, so a word nobody has checked can't be published.
// Run after changing docs/german/words.json: node german/check/words.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const { words, crack } = JSON.parse(readFileSync(new URL('../../docs/german/words.json', import.meta.url)));
const UA = { 'User-Agent': 'dictionary-check/1.0' }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, opt) { for (let i = 0; i < 6; i++) { const r = await fetch(url, { ...opt, headers: { ...UA, ...opt?.headers } }); if (r.ok) return r.json(); await sleep(4000 * (i + 1)); } throw new Error(url.slice(0, 90)); }
const ART = { m: 'der', f: 'die', n: 'das' }, Q = { Q499327: 'der', Q1775415: 'die', Q1775461: 'das' };
const bare = (s) => s.replace(/^(der|die|das) /, '');
const list = [...words, ...crack].filter((w) => !/ /.test(bare(w.de)));
const isNoun = (w) => /^(der|die|das) /.test(w.de);
const lemma = (w) => bare(w.de);

const wiki = {};
for (let i = 0; i < list.length; i += 25) {
  const t = list.slice(i, i + 25).map(lemma).join('|');
  const d = await get(`https://de.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(t)}`);
  for (const p of d.query.pages) wiki[p.title] = p.revisions?.[0].slots.main.content ?? '';
  await sleep(1500);
}
const q = `SELECT ?lemma ?l ?cat ?g ?form ?f WHERE { VALUES ?lemma { ${[...new Set(list.map(lemma))].map((x) => `"${x}"@de`).join(' ')} } ?l wikibase:lemma ?lemma; dct:language wd:Q188; wikibase:lexicalCategory ?cat. OPTIONAL { ?l wdt:P5185 ?g } OPTIONAL { ?l ontolex:lexicalForm ?x. ?x ontolex:representation ?form. OPTIONAL { ?x wikibase:grammaticalFeature ?f } } }`;
const rows = (await get('https://query.wikidata.org/sparql', { method: 'POST', body: new URLSearchParams({ query: q, format: 'json' }) })).results.bindings;
const id = (x) => x?.value.split('/').pop();
const out = {}, bad = [];
// Looked at by hand 2027-01-02: das Kaffee (a café), das Tee and das Tag (a label) and der Ding are other or rare words. "ist" is a form of sein, which was found.
const SETTLED = ['kaffee', 'tee', 'c-tag', 'c-ding', 'ist'];
for (const w of list) {
  const before = bad.length, name = lemma(w), text = wiki[name] ?? '', r = rows.filter((x) => x.lemma.value === name), o = {};
  const field = (k) => [...text.matchAll(new RegExp(`^\\|${k}[ *\\d]*=(.*)$`, 'gm'))].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  if (isNoun(w)) {
    o.wiktionary = { article: [...new Set(field('Genus').map((g) => ART[g]))], plural: [...new Set(field('Nominativ Plural'))] };
    const n = r.filter((x) => id(x.cat) === 'Q1084'), forms = {};
    for (const x of n) if (x.form) (forms[x.form.value] ??= new Set()).add(id(x.f));
    o.wikidata = { article: [...new Set(n.map((x) => Q[id(x.g)]).filter(Boolean))], plural: Object.keys(forms).filter((f) => forms[f].has('Q146786') && forms[f].has('Q131105')) };
    const art = w.de.slice(0, 3), pl = w.pl?.slice(4);
    for (const s of ['wiktionary', 'wikidata']) {
      if (!o[s].article.includes(art)) bad.push(`${w.de}: ${s} says ${o[s].article}`);
      if (pl && !o[s].plural.includes(pl)) bad.push(`${w.pl}: ${s} says ${o[s].plural}`);
      if (o[s].article.length > 1) bad.push(`${w.de}: ${s} has more than one: ${o[s].article}`);
    }
  } else {
    o.wiktionary = { found: /Sprache\|Deutsch/.test(text) }; o.wikidata = { found: r.length > 0 };
    if (/^ich |^ich/.test(w.forms ?? '')) {
      o.wiktionary.forms = [...new Set([...field('Präsens_ich'), ...field('Präsens_du'), ...field('Präsens_er, sie, es')])];
      o.wikidata.forms = [...new Set(r.map((x) => x.form?.value).filter(Boolean))];
      for (const f of w.forms.split(', ').map((x) => x.split(' ')[1])) for (const s of ['wiktionary', 'wikidata']) if (!o[s].forms.includes(f)) bad.push(`${w.de}, ${f}: not in ${s}`);
      o.wikidata.forms = o.wikidata.forms.filter((f) => w.forms.includes(f));
    }
    for (const s of ['wiktionary', 'wikidata']) if (!o[s].found) bad.push(`${w.de}: not in ${s}`);
  }
  if (SETTLED.includes(w.id)) bad.length = before;
  out[w.id] = { de: w.de, ...o };
}
writeFileSync(new URL('words.json', import.meta.url), JSON.stringify({ when: new Date().toISOString().slice(0, 10), words: out }, null, 1) + '\n');
console.log(`${list.length} looked up. To settle by hand:\n${bad.join('\n') || 'nothing'}`);
