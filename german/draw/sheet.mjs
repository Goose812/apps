// Writes docs/german/next/drawings.html, the page to choose on, and pictures of the same for the reviewers: node german/draw/sheet.mjs [folder for the pictures]
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { at, black, svg, crop, cutOut } from './wood.mjs';
import { PEOPLE, renate, mila } from './people.mjs';
import { kitchen } from './places.mjs';
import { lined, hard } from './styles.mjs';
import { INK } from './ink.mjs';

const MOODS = ['calm', 'pleased', 'annoyed', 'puzzled'], who = { renate, mila };
// People stand on a piece of wall, so that they look the same on paper and on wood
const card = (list, w = 200, h = 244) => [['wall', [[0, 0], [w, 0], [w, h], [0, h]]], ...crop(at(0, 4, 1, list), 0, 0, w, h)];
const STYLES = { A: ['Black and paper', (w, m) => who[w](m)], B: ['With a shadow', (w, m) => hard(w, m)], C: ['Lines', (w, m) => lined(who[w](m))] };
const box = (list, w, h, label) => `<figure>${svg(list, w, h)}${label ? `<figcaption>${label}</figcaption>` : ''}</figure>`;
const css = Object.entries(INK).map(([m, c]) => `:root[data-theme="${m}"]{${Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';')}}`).join('') + Object.keys(INK.light).map((k) => `.f-${k}{fill:var(--${k})}`).join('');
const html = `<!DOCTYPE html>
<html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>German: the drawings</title>
<style>${css}
@font-face{font-family:Vollkorn;src:url(../fonts/vollkorn-400-700-latin.woff2) format("woff2");font-weight:400 700}
body{margin:0;background:var(--bg) url(../paper.webp) 50% 0/300px;color:#33240F;font:18px/1.45 Vollkorn,Georgia,serif}[data-theme="dark"] body{background:var(--bg) url(../wood.webp) 50% 0/392px;color:#F2E4C6}
main{max-width:480px;margin:auto;padding:16px 16px 48px}h1{font-size:28px;line-height:1.15;margin:8px 0}h2{font-size:22px;margin:32px 0 8px}p{margin:8px 0}figure{margin:0}figcaption{font-size:16px}svg{display:block;width:100%}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.four{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.place{margin:0 -16px 12px}button{font:600 18px Vollkorn,Georgia,serif;min-height:48px;padding:0 16px;color:inherit;background:none;border:2px solid currentColor;border-radius:3px}
.black .f-ink{fill:currentColor}</style></head><body><main>
<h1>The drawings</h1><p>The words and the story have nothing to do here. This is only about how it looks.</p><p><button type="button">See it on wood</button></p>
<h2>One kitchen, three moments</h2>${[1, 2, 3].map((n) => `<div class="place">${svg(kitchen(n), 390, 260)}</div>`).join('')}
<h2>Which way of drawing?</h2>${Object.entries(STYLES).map(([k, [name, f]]) => `<p><b>${k}. ${name}</b></p><div class="two">${['renate', 'mila'].map((w) => box(card(f(w, 'calm')), 200, 244)).join('')}</div>`).join('')}<p>A is what the kitchen above is drawn in, and what the course uses until you say something else.</p>
<h2>Four faces each</h2><div class="two">${Object.keys(who).map((w) => MOODS.map((m) => box(card(who[w](m)), 200, 244, m)).join('')).join('')}</div>
<h2>Everybody</h2><div class="two">${Object.entries(PEOPLE).map(([n, f]) => box(card(f()), 200, 244, n)).join('')}</div>
<h2>As black shapes</h2><div class="four black">${Object.values(PEOPLE).map((f) => box(at(0, 4, 1, black(f())), 200, 244)).join('')}</div>
</main><script>const b=document.querySelector('button'),r=document.documentElement;b.onclick=()=>{const d=r.dataset.theme==='light';r.dataset.theme=d?'dark':'light';b.textContent=d?'See it on paper':'See it on wood'}</script></body></html>
`;
writeFileSync(new URL('../../docs/german/next/drawings.html', import.meta.url), html);
console.log(`drawings.html ${Math.round(html.length / 1024)} kB, one kitchen ${Math.round(svg(kitchen(1), 390, 260).length / 1024)} kB`);

if (process.argv[2]) {
  const dir = process.argv[2]; mkdirSync(dir, { recursive: true });
  const names = Object.values(PEOPLE), shot = (name, list, w, h, zoom, mode = 'light') => { writeFileSync(`${dir}/${name}.json`, JSON.stringify({ w, h, zoom, colours: INK[mode], list: cutOut(list) })); execFileSync('python', [fileURLToPath(new URL('see.py', import.meta.url)), `${dir}/${name}.json`, `${dir}/${name}.png`]); };
  for (const mode of ['light', 'dark']) {
    for (const n of [1, 2, 3]) shot(`kitchen-${n}-${mode}`, kitchen(n), 390, 260, 2, mode);
    shot(`everybody-${mode}`, names.flatMap((f, i) => at(i % 4 * 210, Math.floor(i / 4) * 254, 1, card(f()))), 830, 498, 1.4, mode);
  }
  // Everybody, in three sizes, on everything they can stand in front of
  for (const mode of ['light', 'dark']) shot(`grounds-${mode}`, ['wall', 'floor', 'terra', 'leaf', 'straw'].flatMap((g, y) => [...at(0, y * 130, 1, [[g, [[0, 0], [1100, 0], [1100, 126], [0, 126]]]]), ...names.flatMap((f, i) => [.5, .28].flatMap((z, k) => at(i * 136 + k * 84 + 4, y * 130 + 124 - 240 * z, z, crop(f(), 0, 0, 200, 240))))]), 1100, 650, 1, mode);
  shot('kitchen-1-phone', kitchen(1), 390, 260, 1);
  shot('black', names.flatMap((f, i) => at(i * 110 + 5, 5, .5, black(f()))), 880, 130, 1.4);
  shot('black-48px', names.flatMap((f, i) => at(i * 56 + 4, 4, .2, black(f()))), 450, 56, 1);
  shot('faces', Object.values(who).flatMap((f, y) => MOODS.flatMap((m, x) => at(x * 210, y * 254, 1, card(f(m))))), 830, 498, 1.4);
  shot('styles', Object.values(STYLES).flatMap(([, f], x) => ['renate', 'mila'].flatMap((w, i) => at(x * 430 + i * 205, 0, 1, card(f(w, 'calm'))))), 1265, 244, 1.2);
  // What is left above the keyboard: the face of whoever speaks, 78 high, as wide as the phone
  shot('strips', [[1, 114], [2, 130], [3, 102]].flatMap(([n, y], i) => at(0, i * 84 - y, 1, crop(kitchen(n, { strip: true }), 0, y, 390, y + 78))), 390, 246, 1);
}
