// A page for someone who speaks German: every German line of a unit, "fine" or "sounds odd", and a text to send back at the end.
// Made from the same files as the lessons. Answers stay in this browser until the reader sends them.
import { setTheme, onSystemTheme } from '../shared/theme.js';
import { art } from './art.js';
const $ = (s) => document.querySelector(s), esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const get = async (f) => (await fetch(f)).json();
setTheme(); onSystemTheme(() => setTheme());
const index = await get('course/index.json'), id = new URLSearchParams(location.search).get('unit'), u = await get((index.units.find((x) => x.id === id) ?? index.units[0]).file), { words, crack } = await get('words.json');
const KEY = `german.read.${u.id}`; let A = {}; try { A = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* starts empty */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch { /* lasts until the page closes */ } };

const parts = [], seen = new Set(), add = (list, de, other, extra = '') => { if (!seen.has(de)) { seen.add(de); list.push({ de, other, extra }); } };
const others = (s) => [...s.ans.slice(1), ...(s.also ?? []).map((a) => a[0])];
for (const part of [...u.lessons, u.check]) {
  const list = [];
  for (const s of part.steps) {
    if (s.t === 'look') s.lines.forEach((l) => add(list, l[0], l[2]));
    if (s.t === 'talk') s.lines.forEach((l) => add(list, `${l[0]}: ${l[1]}`, l[2]));
    if (s.t === 'word') { const w = words.find((x) => x.id === s.id); add(list, w.de, `${w.en} / ${w.sv}`, [w.pl, w.forms].filter(Boolean).join(', ')); if (w.ex) add(list, w.ex[0], w.ex[2]); }
    if (s.hear) add(list, s.hear, s.q);
    if (s.full) add(list, s.full, s.q.replaceAll('*', ''));
    if (['build', 'type', 'fix', 'hear'].includes(s.t)) add(list, s.ans[0], s.en ?? s.src ?? '', others(s).length ? `Auch richtig: ${others(s).join(' / ')}` : '');
    if (s.t === 'free') s.model.forEach((m) => add(list, m, s.q.replaceAll('*', '')));
  }
  parts.push([part.title, list]);
}
parts.push(['Kölsch', u.story.parts.flatMap((p) => p.table ?? []).slice(1).map((r) => ({ de: `${r[1]} = ${r[2]}`, other: 'Nur, wenn du Kölsch kannst' }))]);
parts.push(['Wörter im Ratespiel', crack.map((w) => ({ de: w.de, other: [w.en, w.sv].filter(Boolean).join(' / '), extra: w.pl ?? '' }))]);
const all = parts.flatMap(([, l]) => l), total = all.length;

$('#app').innerHTML = `<main class="step"><div class="garland">${art.garland}</div><h1>Klingt das richtig?</h1>
  <p>Hallo! Hier lernt jemand Deutsch, und zwar mit Sätzen, die ein Computer geschrieben hat. Du kannst Deutsch. Das trifft sich gut.</p>
  <p>Lies die Sätze durch. Wenn einer falsch ist oder so, wie niemand redet, tipp auf <b>Klingt komisch</b> und schreib dazu, was du sagen würdest. Den Rest kannst du einfach stehen lassen. Grammatik erklären musst du nicht.</p>
  <p>Das dauert ungefähr 20 Minuten. Du kannst zwischendurch aufhören, deine Antworten bleiben in diesem Browser.</p>
  ${parts.map(([title, list]) => `<h2>${esc(title)}</h2><ul class="list">${list.map((x) => { const i = all.indexOf(x), a = A[x.de]; return `<li><div class="item"><span><strong lang="de">${esc(x.de)}</strong><small>${esc(x.other)}</small>${x.extra ? `<small lang="de">${esc(x.extra)}</small>` : ''}</span><button class="link" data-i="${i}" aria-expanded="${a != null}">Klingt komisch</button></div><div class="odd" ${a != null ? '' : 'hidden'}><textarea data-i="${i}" aria-label="Was würdest du sagen?" placeholder="Was würdest du sagen?">${esc(a)}</textarea></div></li>`; }).join('')}</ul>`).join('')}
  <h2>Fertig?</h2><p>Hier noch Platz für alles andere. Sind die Witze zum Beispiel lustig?</p><textarea id="rest" aria-label="Alles andere">${esc(A._)}</textarea>
  <button class="btn wide" id="send">Antwort schicken</button><p class="note">Geschickt wird nichts von allein. Du bekommst einen Text, den du weitergeben kannst.</p></main>`;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 3500); }
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-i]');
  if (b) { const box = b.closest('li').querySelector('.odd'), x = all[b.dataset.i]; box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); if (box.hidden) delete A[x.de]; else { A[x.de] = box.firstChild.value; box.firstChild.focus(); } keep(); }
  if (e.target.id === 'send') {
    const odd = all.filter((x) => A[x.de] != null), text = `Deutsch gegenlesen, ${u.id} (${total} Zeilen)\n\n${odd.length ? odd.map((x) => `✗ ${x.de}\n   ${A[x.de] || '(klingt komisch)'}`).join('\n') : 'Alles klingt gut.'}${A._ ? `\n\n${A._}` : ''}`;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (err) { if (err.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Kopiert. Jetzt in eine Nachricht einfügen.'); } catch { $('#rest').value = text; $('#rest').select(); toast('Bitte den Text kopieren.'); }
  }
});
document.addEventListener('input', (e) => { if (e.target.id === 'rest') A._ = e.target.value; else if (e.target.dataset.i) A[all[e.target.dataset.i].de] = e.target.value; keep(); });
