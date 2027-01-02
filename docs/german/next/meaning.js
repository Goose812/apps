// What a German line means, in the words you have met. Longest first, so that *Wie bitte?* is one thing and not two
import { plain } from './judge.js'
/** words: [{ de, en, also }]. Gives [[what stands there, what it means], …], without the words that aren't known */
export function meaning(line, words) {
  const ws = line.match(/[\p{L}'’-]+/gu) ?? [], keys = words.flatMap((w) => [[plain(w.de), w.en], ...Object.entries(w.also ?? {})]).map(([k, en]) => [k.split(' ').filter(Boolean), en]).sort((a, b) => b[0].length - a[0].length), out = []
  for (let i = 0; i < ws.length;) { const hit = keys.find(([k]) => k.length && k.every((x, n) => plain(ws[i + n] ?? '') === x)); if (!hit) { i++; continue } const de = ws.slice(i, i + hit[0].length).join(' '); if (!out.some(([x]) => plain(x) === plain(de))) out.push([de, hit[1].replace(/ ?…/g, '')]); i += hit[0].length }
  return out
}
