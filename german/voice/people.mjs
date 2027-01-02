// Real people saying the words, from Wikimedia Commons. Keeps only free licences and writes who each speaker is to credits.json.
// Run it on your own computer: node german/voice/people.mjs docs/german/sound → out/p-<name>.mp3 (needs ffmpeg)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { bare, soundName } from '../../docs/german/core.js';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const { words } = JSON.parse(readFileSync(new URL('../../docs/german/words.json', import.meta.url)));
const UA = { 'User-Agent': 'german-course-sounds/1.0' }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// One every ten seconds, and it waits longer when asked to. Gives up after five refusals in a row. Wikimedia turns away shared servers such as
// GitHub's, so run this at home. What is already there is kept, so it can be run again.
let refused = 0;
async function get(url) {
  while (refused < 5) { const r = await fetch(url, { headers: UA }); if (r.ok) { refused = 0; return r; } if (r.status === 404) return null; refused++; const wait = Math.max(+r.headers.get('retry-after') || 0, 30 * refused); console.log(r.status, `waiting ${wait} s`); await sleep(wait * 1000); }
  return null;
}
const text = (h) => (h ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const want = words.map((w) => ({ word: bare(w.de), name: soundName(w.de) })).filter((w) => !w.word.includes(' '));
const credits = existsSync(`${out}/credits.json`) ? JSON.parse(readFileSync(`${out}/credits.json`)) : {};
/** Raises or lowers the whole recording so the loudest point is just under full. */
const gain = (f) => (-2 - (+/max_volume: (-?[\d.]+)/.exec(spawnSync('ffmpeg', ['-i', f, '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString())?.[1] || 0)).toFixed(1);
const titles = want.map((w) => `File:De-${w.word}.ogg`);
for (let i = 0; i < titles.length; i += 25) {
  const r = await get(`https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|user&format=json&formatversion=2&titles=${encodeURIComponent(titles.slice(i, i + 25).join('|'))}`);
  if (!r) break;
  for (const p of (await r.json()).query.pages) {
    const info = p.imageinfo?.[0], w = want.find((x) => `File:De-${x.word}.ogg`.toLowerCase() === p.title.toLowerCase()); if (!info || !w || credits[w.name]) continue;
    const m = info.extmetadata, licence = text(m.LicenseShortName?.value);
    if (!/^(CC0|Public domain|CC BY(-SA)? [\d.]+( \w+)?)/i.test(licence)) { console.log('skipped', p.title, licence); continue; }
    const note = () => { credits[w.name] = { by: (/^(myself|own work)?$/i.test(text(m.Artist?.value)) ? info.user : text(m.Artist.value)).replace(/^User:/, '').replace(/^joni(~commonswiki)?$/i, 'Joni'), licence, licenceUrl: m.LicenseUrl?.value || info.descriptionurl, page: info.descriptionurl }; writeFileSync(`${out}/credits.json`, JSON.stringify(credits, null, 1) + '\n'); };
    if (existsSync(`${out}/p-${w.name}.mp3`)) { note(); continue; }
    const file = await get(info.url); if (!file) continue;
    writeFileSync(`${out}/p.ogg`, Buffer.from(await file.arrayBuffer()));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/p.ogg`, '-af', 'silenceremove=start_periods=1:start_threshold=-60dB,volume=' + gain(`${out}/p.ogg`) + 'dB,adelay=60,apad=pad_dur=0.12', '-ac', '1', '-ar', '24000', '-b:a', '48k', `${out}/p-${w.name}.mp3`]);
    note();
    await sleep(10000);
  }
}
rmSync(`${out}/p.ogg`, { force: true });
writeFileSync(`${out}/credits.json`, JSON.stringify(credits, null, 1) + '\n');
console.log(`${Object.keys(credits).length} of ${want.length} words have a real speaker`);
