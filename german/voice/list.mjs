// Writes everything that should be said aloud: list.json = [{ name, text }].
// `quiet` ones are other accepted answers: the language check reads them, nobody says them.
// Used by .github/workflows/german.yml.
import { readFileSync, writeFileSync } from 'node:fs';
import { spoken, soundName, tasksOf } from '../../docs/german/core.js';
const read = (f) => JSON.parse(readFileSync(new URL(`../../docs/german/${f}`, import.meta.url)));
const words = read('words.json'), seen = new Set(), list = [];
for (const u of read('course/index.json').units) for (const text of spoken(read(u.file), words)) { const name = soundName(text); if (!seen.has(name)) { seen.add(name); list.push({ name, text }); } }
for (const u of read('course/index.json').units) for (const s of tasksOf(read(u.file))) for (const text of [...(s.ans ?? []), ...(s.also ?? []).map((a) => a[0])]) if (text.includes(' ') && !seen.has(soundName(text))) { seen.add(soundName(text)); list.push({ name: soundName(text), text, quiet: true }); }
writeFileSync(process.argv[2] ?? 'list.json', JSON.stringify(list, null, 1));
console.log(`${list.length} texts`);
