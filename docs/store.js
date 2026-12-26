import { apps, words } from './apps.js';

let lang = localStorage.getItem('store.lang') || (navigator.language.toLowerCase().startsWith('sv') ? 'sv' : 'en');
let phone = /android/i.test(navigator.userAgent) ? 'android' : 'iphone';
const $ = (s) => document.querySelector(s);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// Only our own text from apps.js goes in here, never anything typed by a visitor.
function render() {
  const w = words[lang];
  document.documentElement.lang = lang;
  $('#lang').textContent = lang === 'sv' ? 'English' : 'Svenska';
  $('#main').innerHTML = `<h1>${w.title}</h1>` + apps.map((a, i) => {
    const d = new Date(`${a.date}T12:00`).toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    return `<section class="app"><div class="pic"><img src="${a.shot[lang]}" alt="${w.shot}" width="390" height="844"></div>
      <div><h2><img src="${a.icon}" alt="">${a.name}</h2><p class="line">${a[lang].line}</p><p class="muted">${a[lang].text}</p>
      <div class="row"><a class="btn" href="${a.path}">${w.open}</a><button class="btn outline" data-help="${i}">${w.install}</button></div>
      <p class="news"><b>${fill(w.news, { v: a.version, d })}</b>${a[lang].news}</p></div></section>`;
  }).join('');
}

function help(app) {
  const w = words[lang], el = $('#help');
  el.innerHTML = `<h2>${fill(w.installTitle, { app: app.name })}</h2>
    <div class="segment">${[['iphone', 'iPhone'], ['android', 'Android']].map(([k, n]) => `<button data-phone="${k}" aria-pressed="${k === phone}">${n}</button>`).join('')}</div>
    <ol>${w[phone].map((s) => `<li>${s}</li>`).join('')}</ol><p class="muted">${w.before}</p><button class="btn" data-close>${w.close}</button>`;
  el.onclick = (e) => {
    if (e.target.dataset.phone) { phone = e.target.dataset.phone; help(app); }
    if ('close' in e.target.dataset || e.target === el) el.close();
  };
  if (!el.open) el.showModal();
}

$('#lang').onclick = () => { lang = lang === 'sv' ? 'en' : 'sv'; localStorage.setItem('store.lang', lang); render(); };
$('#main').onclick = (e) => { if (e.target.dataset.help) help(apps[e.target.dataset.help]); };
render();
