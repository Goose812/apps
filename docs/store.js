import { apps, words } from './apps.js';

let lang = localStorage.getItem('store.lang') || (navigator.language.toLowerCase().startsWith('sv') ? 'sv' : 'en');
const $ = (s) => document.querySelector(s);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// Only our own text from apps.js goes in here, never anything typed by a visitor.
function render() {
  const w = words[lang];
  document.documentElement.lang = lang;
  $('#lang').textContent = lang === 'sv' ? 'English' : 'Svenska';
  $('#main').innerHTML = `<h1>${w.title}</h1>` + apps.map((a) => {
    const d = new Date(`${a.date}T12:00`).toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    return `<section class="app"><div class="pic"><img src="${a.shot[lang]}" alt="${w.shot}" width="390" height="844"></div>
      <div><h2><img src="${a.icon}" alt="">${a.name}</h2><p class="line">${a[lang].line}</p><p class="muted">${a[lang].text}</p>
      <div class="row"><a class="btn" href="${a.path}">${w.open}</a><a class="btn outline" href="${a.path}#/install">${w.install}</a></div>
      <p class="news"><b>${fill(w.news, { v: a.version, d })}</b>${a[lang].news}</p></div></section>`;
  }).join('');
}

$('#lang').onclick = () => { lang = lang === 'sv' ? 'en' : 'sv'; localStorage.setItem('store.lang', lang); render(); };
render();
