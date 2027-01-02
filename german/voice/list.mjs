// Writes everything that should be said aloud: list.json = [{ name, text }]. Used by .github/workflows/german.yml.
import { readFileSync, writeFileSync } from 'node:fs';
import { spoken, soundName } from '../../docs/german/core.js';
const read = (f) => JSON.parse(readFileSync(new URL(`../../docs/german/${f}`, import.meta.url)));
const words = read('words.json'), seen = new Set(), list = [];
for (const u of read('course/index.json').units) for (const text of spoken(read(u.file), words)) { const name = soundName(text); if (!seen.has(name)) { seen.add(name); list.push({ name, text }); } }
writeFileSync(process.argv[2] ?? 'list.json', JSON.stringify(list, null, 1));
console.log(`${list.length} texts`);
