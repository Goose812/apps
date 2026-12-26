import { apps, words } from './apps.js';

let lang = localStorage.getItem('store.lang') === 'sv' ? 'sv' : 'en';
const isAndroid = /android/i.test(navigator.userAgent);
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const $ = (s) => document.querySelector(s);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// One clear button for the phone you are on; a computer shows both.
const buttons = (a, w) => (a.androidOnly ? (isApple ? `<p class="muted">${w.androidOnly}</p>` : `<a class="btn" href="${a.android}">${w.android}</a>`)
  : isAndroid ? `<a class="btn" href="${a.android}">${w.android}</a><a class="btn outline" href="${a.path}">${w.open}</a>`
  : isApple ? `<a class="btn" href="${a.path}#/install">${w.install}</a><a class="btn outline" href="${a.path}">${w.open}</a>`
  : `<a class="btn" href="${a.path}">${w.open}</a><a class="btn outline" href="${a.android}">${w.android}</a><a class="btn outline" href="${a.path}#/install">${w.iphone}</a>`);

// Only our own text from apps.js goes in here, never anything typed by a visitor.
function render() {
  const w = words[lang];
  document.documentElement.lang = lang;
  $('#lang').textContent = lang === 'sv' ? 'English' : 'Svenska';
  $('#main').innerHTML = `<h1>${w.title}</h1>` + apps.map((a) => {
    const d = new Date(`${a.date}T12:00`).toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    return `<section class="app"><div class="pic"><img src="${a.shot[lang]}" alt="${w.shot}" width="390" height="844"></div>
      <div><h2><img src="${a.icon}" alt="">${a.name}</h2><p class="line">${a[lang].line}</p><p class="muted">${a[lang].text}</p>
      <div class="row">${buttons(a, w)}</div>${isApple ? '' : `<p class="muted small">${w.androidNote}</p>`}
      <p class="news"><b>${fill(w.news, { v: a.version, d })}</b>${a[lang].news}</p></div></section>`;
  }).join('');
}

$('#lang').onclick = () => { lang = lang === 'sv' ? 'en' : 'sv'; localStorage.setItem('store.lang', lang); render(); };
await Promise.all(apps.map(async (a) => Object.assign(a, await (await fetch(`${a.path}version.json`)).json())));
render();
