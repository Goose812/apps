// Writes docs/german/next/voices.html, the page to choose voices on: node german/draw/voices.mjs
import { writeFileSync } from 'node:fs';
import { at, svg, crop } from './wood.mjs';
import { PEOPLE } from './people.mjs';
import { INK } from './ink.mjs';

// The first of each goes on until the owner says something else. Measured in german/phases/2.5/voices.md
const WHO = [
  ['Renate', ['renate-d', 'renate-c', 'renate-a'], 'Nächster Halt: Küche. Bitte alle aussteigen! Ich sage nichts. Ich sage nur: Nimm eine Jacke mit.'],
  ['Herr Pütz', ['puetz-b', 'puetz-a'], 'Guten Tag. Nummer siebzehn? Nein. Nein, nein, nein. Sehen Sie die Farbe? Das ist kein Orange. Das ist Gold.'],
  ['Kemal', ['kemal-b', 'kemal-a'], 'Genau genommen darfst du das nicht. Aber ich habe meine Brille nicht auf. Vielleicht. Also nein. Also vielleicht.'],
  ['Mila', ['mila-c', 'mila-a', 'mila-b'], 'Warum redest du so langsam? Bist du müde? Was ist in dem Glas? Machen wir es auf? Nur ein bisschen?'],
  ['Paul', ['paul-a', 'paul-b'], 'Guten Tag. Ich bin Paul! Äh, ich habe ein Paket. Nein, warte, ich habe zwei.'],
  ['Frau Nowak', ['nowak-a', 'nowak-b'], 'Das stimmt leider nicht. Es waren zwölf. Ich habe das aufgeschrieben. Mit dem Datum.'],
  ['The course', ['course-c', 'course-a', 'course-b'], 'Die Tür ist schon zu. Das Tor ist schön. Ich möchte zwei Brötchen, bitte.'],
];
const face = (n) => { const f = PEOPLE[n]; return f ? svg([['wall', [[0, 0], [200, 0], [200, 200], [0, 200]]], ...crop(at(0, 4, 1, f()), 0, 0, 200, 200)], 200, 200) : ''; };
const css = Object.entries(INK).map(([m, c]) => `:root[data-theme="${m}"]{${Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';')}}`).join('') + Object.keys(INK.light).map((k) => `.f-${k}{fill:var(--${k})}`).join('');
const html = `<!DOCTYPE html>
<html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>German: the voices</title>
<style>${css}
@font-face{font-family:Vollkorn;src:url(../fonts/vollkorn-400-700-latin.woff2) format("woff2");font-weight:400 700}
body{margin:0;background:var(--bg) url(../paper.webp) 50% 0/300px;color:#33240F;font:18px/1.45 Vollkorn,Georgia,serif}
main{max-width:480px;margin:auto;padding:16px 16px 48px}h1{font-size:28px;line-height:1.15;margin:8px 0}h2{font-size:22px;margin:0}p{margin:8px 0}
section{display:grid;grid-template-columns:88px 1fr;gap:4px 16px;margin:32px 0 0;align-items:start}section>svg{width:88px;display:block;grid-row:1/3}section:not(:has(svg)){display:block}
.v{grid-column:1/3;display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:8px}button{font:600 18px Vollkorn,Georgia,serif;min-height:48px;padding:0 16px;color:inherit;background:none;border:2px solid currentColor;border-radius:3px;text-align:left}
button[aria-pressed=true]{background:#33240F;color:#FBF2DC}[data-pick]:focus-visible,[data-play]:focus-visible{outline:3px solid #B4502B;outline-offset:2px}.playing{background:#E7B75A}output{display:block;border:2px solid currentColor;padding:12px 16px;margin:8px 0;user-select:all}
</style></head><body><main>
<h1>The voices</h1><p>All of them are made by a computer, and nobody has listened to them yet. You're the first. Tap a letter to hear two lines of their own and three short ones.</p>
<p>Listen for two things: would you want to hear this person every day, and can you tell them apart with your eyes shut?</p>
${WHO.map(([n, l, t]) => `<section>${face(n)}<h2>${n}</h2><p lang="de">${t}</p>${l.map((v, i) => `<div class="v"><button type="button" data-play="${v}">Hear ${'ABC'[i]}</button><button type="button" data-pick="${v}" aria-pressed="false" aria-label="Choose ${'ABC'[i]} for ${n}">This one</button></div>`).join('')}</section>`).join('\n')}
<h2 style="margin-top:32px">What you chose</h2><output>Nothing yet. Then the course goes on with A for everybody.</output><p>Send that line to Claude. If a voice sounds wrong to somebody German, say which one and where.</p>
</main><script>
const WHO=${JSON.stringify(WHO.map(([n, l]) => [n, l]))},K='german.voices';let pick={},now=null,ask=0;try{pick=JSON.parse(localStorage.getItem(K))||{}}catch{}
const a=new Audio(),out=document.querySelector('output');
const show=()=>{for(const b of document.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(Object.values(pick).includes(b.dataset.pick)));const l=WHO.filter(([n])=>pick[n]).map(([n,v])=>n+' '+'ABC'[v.indexOf(pick[n])]);if(l.length)out.textContent=l.join(', ');else out.textContent='Nothing yet. Then the course goes on with A for everybody.'};
const stop=()=>{ask++;a.pause();document.querySelector('.playing')?.classList.remove('playing');now=null};
const line=(v,n)=>new Promise((ok)=>{a.src='voices/'+v+'-'+n+'.mp3';a.onended=()=>setTimeout(ok,450);a.onerror=ok;a.play().catch(ok)});
document.addEventListener('click',async(e)=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pick){const [n]=WHO.find(([,l])=>l.includes(b.dataset.pick));if(pick[n]===b.dataset.pick)delete pick[n];else pick[n]=b.dataset.pick;try{localStorage.setItem(K,JSON.stringify(pick))}catch{}return show()}
const v=b.dataset.play,same=now===v;stop();if(same)return;now=v;const me=ask;b.classList.add('playing');for(const n of [0,1,2,3]){await line(v,n);if(me!==ask)return}stop()});show();
</script></body></html>
`;
writeFileSync(new URL('../../docs/german/next/voices.html', import.meta.url), html);
console.log(`voices.html ${Math.round(html.length / 1024)} kB, ${WHO.reduce((n, [, l]) => n + l.length, 0)} voices`);
