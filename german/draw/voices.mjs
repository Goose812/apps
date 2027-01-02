// Writes docs/german/next/voices.html, the page to choose voices on: node german/draw/voices.mjs
import { writeFileSync } from 'node:fs';
import { at, svg, crop } from './wood.mjs';
import { PEOPLE } from './people.mjs';
import { INK } from './ink.mjs';
import { WHO as ALL, SAME } from '../phases/2.5/page.mjs';

// The first of each goes on until the owner says something else. Measured in german/phases/2.5/voices.md
const WHO = Object.values(ALL).map((w) => [w.name, w.voices, [...w.de, ...SAME]]);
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
button[aria-pressed=true]{background:#33240F;color:#FBF2DC}[data-pick]:focus-visible,[data-play]:focus-visible{outline:3px solid #B4502B;outline-offset:2px}.playing{background:#E7B75A}.now{grid-column:1/3;display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin-top:8px}.now[hidden]{display:none}.now p{margin:0}.now button{font-weight:400}output{display:block;border:2px solid currentColor;padding:12px 16px;margin:8px 0;user-select:all}
</style></head><body><main>
<h1>The voices</h1><p>A computer made all of them, and nobody has listened to them yet. You're the first. Each says two lines of their own and four that are the same for everybody.</p>
<p>Listen for two things. Would you want to hear this person every day? And can you tell them apart with your eyes shut, Paul and Kemal above all?</p>
<p>If a line sounds wrong, tap <b>Sounds wrong</b> while you hear it or right after. Breaths, a different speed and a slightly different room mean nothing.</p>
${WHO.map(([n, l, t]) => `<section>${face(n)}<h2>${n}</h2><p lang="de">${t.slice(0, 2).join(' ')}</p>${l.map((v, i) => `<div class="v"><button type="button" data-play="${v}">Hear ${'ABC'[i]}</button><button type="button" data-pick="${v}" aria-pressed="false" aria-label="Choose ${'ABC'[i]} for ${n}">This one</button></div>`).join('')}<div class="now" hidden><p lang="de"></p><button type="button" data-wrong aria-pressed="false">Sounds wrong</button></div></section>`).join('\n')}
<h2 style="margin-top:32px">What you chose</h2><output>Nothing yet. Then the course goes on with A for everybody.</output><p>Send that to Claude. If somebody German is near, let them tap too.</p>
</main><script>
const WHO=${JSON.stringify(WHO)},K='german.voices2';let pick={},bad=[],now=null,ask=0,last=null;try{({pick,bad}=JSON.parse(localStorage.getItem(K))||{pick,bad})}catch{}
const keep=()=>{try{localStorage.setItem(K,JSON.stringify({pick,bad}))}catch{}show()},letter=(v)=>{const w=WHO.find(([,l])=>l.includes(v));return w[0]+' '+'ABC'[w[1].indexOf(v)]};
const a=new Audio(),out=document.querySelector('output');
const show=()=>{for(const b of document.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(Object.values(pick).includes(b.dataset.pick)));for(const b of document.querySelectorAll('[data-wrong]'))b.setAttribute('aria-pressed',String(!!last&&bad.includes(last)));const l=Object.values(pick).map(letter),w=bad.map((x)=>{const v=x.replace(/-\\d+$/,'');return letter(v)+': '+WHO.find(([,a])=>a.includes(v))[2][+x.split('-').pop()]});out.textContent=[l.join(', ')||(w.length?'':'Nothing yet. Then the course goes on with A for everybody.'),w.length?'Sounds wrong: '+w.join(' / '):''].filter(Boolean).join('. ')};
const stop=()=>{ask++;a.pause();document.querySelector('.playing')?.classList.remove('playing');now=null};
const line=(v,n)=>new Promise((ok)=>{last=v+'-'+n;const s=document.querySelector('[data-play="'+v+'"]').closest('section'),box=s.querySelector('.now');for(const x of document.querySelectorAll('.now'))x.hidden=x!==box;box.querySelector('p').textContent=WHO.find(([,l])=>l.includes(v))[2][n];show();a.src='voices/'+v+'-'+n+'.mp3';a.onended=()=>setTimeout(ok,450);a.onerror=ok;a.play().catch(ok)});
document.addEventListener('click',async(e)=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pick){const [n]=WHO.find(([,l])=>l.includes(b.dataset.pick));if(pick[n]===b.dataset.pick)delete pick[n];else pick[n]=b.dataset.pick;return keep()}
if('wrong' in b.dataset){if(last)bad=bad.includes(last)?bad.filter((x)=>x!==last):[...bad,last];return keep()}
const v=b.dataset.play,same=now===v;stop();if(same)return;now=v;const me=ask;b.classList.add('playing');for(const n of [0,1,2,3,4,5]){await line(v,n);if(me!==ask)return}stop()});show();
</script></body></html>
`;
writeFileSync(new URL('../../docs/german/next/voices.html', import.meta.url), html);
console.log(`voices.html ${Math.round(html.length / 1024)} kB, ${WHO.reduce((n, [, l]) => n + l.length, 0)} voices`);
