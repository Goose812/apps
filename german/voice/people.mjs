// Real people saying the words, from Wikimedia Commons. Keeps only free licences and writes who each speaker is to credits.json.
// node people.mjs out/ → out/p-<name>.mp3 (needs ffmpeg)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { bare, soundName } from '../../docs/german/core.js';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const { words } = JSON.parse(readFileSync(new URL('../../docs/german/words.json', import.meta.url)));
const UA = { 'User-Agent': 'german-course-sounds/1.0' }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) { for (let i = 0; i < 6; i++) { const r = await fetch(url, { headers: UA }); if (r.ok) return r; await sleep(5000 * (i + 1)); } return null; }
const text = (h) => (h ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const want = words.map((w) => ({ word: bare(w.de), name: soundName(w.de) })).filter((w) => !w.word.includes(' ')), credits = {};
const titles = want.map((w) => `File:De-${w.word}.ogg`);
for (let i = 0; i < titles.length; i += 25) {
  const r = await get(`https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|user&format=json&formatversion=2&titles=${encodeURIComponent(titles.slice(i, i + 25).join('|'))}`);
  for (const p of (await r.json()).query.pages) {
    const info = p.imageinfo?.[0], w = want.find((x) => `File:De-${x.word}.ogg`.toLowerCase() === p.title.toLowerCase()); if (!info || !w) continue;
    const m = info.extmetadata, licence = text(m.LicenseShortName?.value);
    if (!/^(CC0|Public domain|CC BY(-SA)? [\d.]+( \w+)?)/i.test(licence)) { console.log('skipped', p.title, licence); continue; }
    const file = await get(info.url); if (!file) continue;
    writeFileSync('p.ogg', Buffer.from(await file.arrayBuffer()));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'p.ogg', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,adelay=60,apad=pad_dur=0.12,loudnorm=I=-17:TP=-2', '-ac', '1', '-ar', '24000', '-b:a', '48k', `${out}/p-${w.name}.mp3`]);
    credits[w.name] = { by: text(m.Artist?.value) || info.user, licence, licenceUrl: m.LicenseUrl?.value ?? '', page: info.descriptionurl };
    await sleep(700);
  }
}
writeFileSync(`${out}/credits.json`, JSON.stringify(credits, null, 1) + '\n');
console.log(`${Object.keys(credits).length} of ${want.length} words have a real speaker`);
