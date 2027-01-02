// Looks up articles, plurals and verb forms of the whole list in German Wiktionary (only looked at, nothing copied) and says what differs.
// node german/phases/1.5/lookup.mjs   Asks only for what has changed since last time, unless you add "all". Writes lookup.json: what was asked, and whether it was found.
import { readFileSync, writeFileSync } from 'node:fs'
const ws = readFileSync(new URL('words.txt', import.meta.url), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.includes(';') && !l.startsWith('#')).map((l) => l.split(';').map((x) => x.trim()))
const ART = { m: 'der', f: 'die', n: 'das' }, sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const jobs = []
for (const [de, forms, , , m] of ws) {
  const n = /^(der|die|das) (\S+?)(?:, (?:die (\S+)|(-)))?$/.exec(de)
  if (n && /^[A-ZÄÖÜ]/.test(n[2])) jobs.push({ de, title: n[2], art: n[1], pl: n[3], only: !n[3] && !n[4] })
  else if (/, .*, /.test(forms) && !/^(war|hatte),/.test(forms)) jobs.push({ de, title: de.replace(/^sich /, ''), verb: forms.split(', ') })
}
const KEY = (j) => j.de + (j.verb ? ` (${j.verb.join(', ')})` : '')
let old = {}
try { old = JSON.parse(readFileSync(new URL('lookup.json', import.meta.url), 'utf8')).words } catch {}
const text = {}, keep = process.argv.includes('all') ? [] : jobs.filter((j) => old[KEY(j)]), ask = jobs.filter((j) => !keep.includes(j))
const titles = [...new Set(ask.map((j) => j.title))]
for (let i = 0; i < titles.length; i += 25) {
  const r = await fetch(`https://de.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(titles.slice(i, i + 25).join('|'))}`, { headers: { 'User-Agent': 'dictionary-check/1.0' } })
  if (!r.ok) { console.log(`Wiktionary says ${r.status}. Wait an hour and try again. Nothing was written.`); process.exit(1) }
  for (const p of (await r.json()).query.pages) text[p.title] = p.revisions?.[0].slots.main.content ?? ''
  await sleep(8000)
}
const bad = [], out = {}
for (const j of keep) { out[KEY(j)] = old[KEY(j)]; if (old[KEY(j)] !== 'same') bad.push(...old[KEY(j)]) }
for (const j of ask) {
  const t = text[j.title] ?? '', f = (k) => [...t.matchAll(new RegExp(`^\\|\\s*${k}[ *\\d]*=(.*)$`, 'gm'))].map((m) => m[1].replace(/<[^>]+>/g, '').trim())
  const say = (x) => bad.push(`${j.de}: ${x}`), before = bad.length
  if (!t) say('not found')
  else if (j.art) {
    const g = [...new Set(f('Genus').map((x) => ART[x]).filter(Boolean))], pl = [...new Set(f('Nominativ Plural'))]
    if (!j.only && g.length && !g.includes(j.art)) say(`article ${g}`)
    if (g.length > 1) say(`more than one article: ${g}`)
    if (!g.length && !j.only) say('no article there')
    if (j.pl && !pl.includes(j.pl)) say(`plural ${pl}`)
  } else {
    const p = [f('Präsens_ich'), f('Präsens_du'), f('Präsens_er, sie, es')]
    j.verb.forEach((v, i) => { if (!p[i].length) say(`no form ${i + 1} there`); else if (!p[i].some((x) => x === v || x.split(/, | und /).includes(v))) say(`${v}, there: ${p[i]}`) })
  }
  out[KEY(j)] = bad.length === before ? 'same' : bad.slice(before)
}
writeFileSync(new URL('lookup.json', import.meta.url), JSON.stringify({ source: 'de.wiktionary.org', words: out }, null, 1) + '\n')
console.log(`${ask.length} looked up now, ${keep.length} before, ${bad.length} to look at\n${bad.join('\n')}`)
