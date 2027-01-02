// Reads every German text in the course through LanguageTool, our own copy (the public service forbids automatic use).
// Starts nothing itself: the workflow does. Writes language.json; npm test wants every text to be in it, with nothing to complain about.
import { readFileSync, writeFileSync } from 'node:fs';
const list = JSON.parse(readFileSync(process.argv[2])), texts = {}; let version = '';
for (const { text } of list) {
  const r = await (await fetch('http://localhost:8081/v2/check', { method: 'POST', body: new URLSearchParams({ language: 'de-DE', text, level: 'picky' }) })).json();
  version = r.software.version;
  texts[text] = r.matches.filter((m) => m.rule.id !== 'UPPERCASE_SENTENCE_START').map((m) => `${m.rule.id}: ${m.message}`);
}
writeFileSync(process.argv[3], JSON.stringify({ when: new Date().toISOString().slice(0, 10), version, texts }, null, 1) + '\n');
console.log(Object.entries(texts).filter(([, m]) => m.length).map(([t, m]) => `${t}\n   ${m.join('\n   ')}`).join('\n') || 'nothing to complain about');
