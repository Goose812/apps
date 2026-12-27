import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { cards, sourcesOf } from '../docs/plants/care.js';
import { cardFor, findCards, readBackup, shorten, plainText, tidyNames } from '../docs/plants/core.js';
import { texts } from '../docs/plants/text.js';

test('every care card is whole, and every claim about poison has a source', () => {
  const seen = new Set();
  for (const c of cards) {
    for (const n of [c.latin, ...c.old]) { assert.ok(!seen.has(n.toLowerCase()), `${n} is on two cards`); seen.add(n.toLowerCase()); }
    for (const l of ['en', 'sv', 'de']) { assert.ok(c[l].length, `${c.latin}: no ${l} name`); assert.ok(c.tip[l]?.length > 10, `${c.latin}: no ${l} tip`); }
    assert.ok(['sun', 'bright', 'less'].includes(c.light), c.latin);
    assert.ok(['moist', 'top', 'dry', 'rare'].includes(c.water), c.latin);
    assert.match(c.temp, /^([bnca]\d+|r)$/, c.latin);
    assert.ok(c.size === null || c.size === 'long' || (c.size.length === 2 && c.size[0] < c.size[1]), c.latin);
    assert.ok([null, 'no', 'skin', 'yes', 'bad'].includes(c.people) && [null, 'no', 'yes', 'bad'].includes(c.pets), c.latin);
    if (c.people) assert.ok(c.from.nc || c.from.alberta, c.latin);
    if (c.people === 'no') assert.ok(c.from.alberta, `${c.latin}: safe for people needs the poison service`);
    if (c.pets) assert.ok(c.from.aspca || c.from.nc || c.from.food, c.latin);
    for (const [, what, url] of sourcesOf(c)) { assert.ok(url.startsWith('https://')); assert.ok(texts.en[`source${what[0].toUpperCase()}${what.slice(1)}`], what); }
  }
});

test('the same words in all three languages, with the same blanks', () => {
  const blanks = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  for (const l of ['sv', 'de']) {
    assert.deepEqual(Object.keys(texts[l]).sort(), Object.keys(texts.en).sort());
    for (const k in texts.en) assert.equal(blanks(texts[l][k]), blanks(texts.en[k]), `${l} ${k}`);
  }
});

test('the saved copy of the app has every file and the right version', () => {
  const read = (f) => readFileSync(new URL(`../docs/plants/${f}`, import.meta.url), 'utf8'), sw = read('sw.js');
  assert.equal(sw.match(/VERSION = '(.+?)'/)[1], JSON.parse(read('version.json')).version, 'raise the version in sw.js too');
  const files = [...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'(.+?)'/g)].map((m) => m[1]);
  for (const f of files) assert.ok(existsSync(new URL(`../docs/plants/${f}`, import.meta.url)), f);
  for (const f of readdirSync(new URL('../docs/plants/', import.meta.url))) if (/\.(js|css|html)$/.test(f) && f !== 'sw.js') assert.ok(files.includes(f), `${f} is missing in sw.js`);
});

test('finds a card by any name', () => {
  for (const [text, latin] of [['snake plant', 'Dracaena trifasciata'], ['svarmorstunga', 'Dracaena trifasciata'], ['Svärmors tunga', 'Dracaena trifasciata'], ['Bogenhanf', 'Dracaena trifasciata'],
    ['sansevieria', 'Dracaena trifasciata'], ['gröna', 'Hedera helix'], ['weihnachtsst', 'Euphorbia pulcherrima'], ["mother in laws", 'Dracaena trifasciata'], ['elefantenfuss', 'Beaucarnea recurvata']]) assert.equal(findCards(cards, text)[0]?.latin, latin, text);
  assert.deepEqual(findCards(cards, 'xyzzy'), []); assert.deepEqual(findCards(cards, ' '), []);
});

test('a card only covers other species when it says so', () => {
  assert.equal(cardFor(cards, 'Sansevieria trifasciata').latin, 'Dracaena trifasciata');
  assert.equal(cardFor(cards, 'Phalaenopsis amabilis').latin, 'Phalaenopsis');
  assert.equal(cardFor(cards, 'Alocasia x amazonica').latin, 'Alocasia × amazonica');
  assert.equal(cardFor(cards, 'Euphorbia tirucalli'), null);
  assert.equal(cardFor(cards, 'Monstera obliqua'), null);
  assert.equal(cardFor(cards, 'Schefflera actinophylla').latin, 'Heptapleurum actinophyllum');
  assert.equal(cardFor(cards, 'Citrus × limon').latin, 'Citrus');
  assert.equal(cardFor(cards, ''), null);
});

test('names from iNaturalist: our languages, no doubles, and only earlier names of the plant itself', () => {
  const n = (name, locale, position, is_valid = true) => ({ name, locale, position, is_valid });
  assert.deepEqual(tidyNames([n('Umbrella-Tree', 'en', 3), n('umbrella tree', 'en', 1), n('Octopus Tree', 'en', 0), n('Wrong', 'en', 2, false), n('Palmaralia', 'sv', 0), n('傘樹', 'zh', 0), n('Coffea arabica', 'sci', 0), n('Coffea moka', 'sci', 2, false), n('Coffea arabica mokka', 'sci', 1, false)], 'Coffea arabica'),
    { en: ['Octopus Tree', 'umbrella tree'], sv: ['Palmaralia'], de: [], old: ['Coffea moka'] });
  assert.deepEqual(tidyNames(undefined, 'x'), { en: [], sv: [], de: [], old: [] });
});

test('text from others is trimmed and has no markup', () => {
  assert.equal(shorten('One. Two three. Four five six seven', 20), 'One. Two three.');
  assert.ok(shorten('word '.repeat(200), 50).endsWith('…'));
  assert.equal(plainText('<a href="x">Ann &amp; B&#246;rje</a><script>x</script>'), 'Ann & Börje');
});

test('a backup keeps what the app knows and nothing else', () => {
  const pic = 'data:image/jpeg;base64,AAAA';
  const file = { app: 'plants', plants: [{ id: 'a', name: ' Monty ', room: 'Hall', latin: 'Monstera deliciosa', evil: 1, names: { en: ['Monstera', 5], old: 'x', zz: ['y'] }, info: { en: { title: 'M', text: 'x', url: 'javascript:alert(1)' }, sv: { title: 'M', text: 'y', url: 'https://sv.wikipedia.org/wiki/M' } } }, { name: '' }],
    photos: { a: { full: pic, thumb: pic }, 'a/w': { full: 'data:text/html;base64,AAAA', thumb: pic } } };
  const { plants, photos } = readBackup(JSON.stringify(file), () => 'new');
  assert.equal(plants.length, 1); assert.equal(plants[0].name, 'Monty'); assert.equal(plants[0].id, 'new'); assert.ok(!('evil' in plants[0]));
  assert.deepEqual(plants[0].names, { en: ['Monstera'], sv: [], de: [], old: [] });
  assert.deepEqual(Object.keys(plants[0].info), ['sv']); assert.deepEqual(Object.keys(photos), ['new']);
  assert.throws(() => readBackup('{"app":"dela","groups":[]}', () => 'x')); assert.throws(() => readBackup('nope', () => 'x'));
});
