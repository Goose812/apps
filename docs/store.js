import { apps, words } from './apps.js';
import { setTheme, onSystemTheme } from './shared/theme.js';

setTheme();
onSystemTheme(() => setTheme());

let lang = localStorage.getItem('store.lang') === 'sv' ? 'sv' : 'en';
const isAndroid = /android/i.test(navigator.userAgent);
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const $ = (s) => document.querySelector(s);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// One clear button for the phone you are on; a computer shows both. An app without `android` is installed from the browser.
const install = (a) => isApple || (isAndroid && !a.android);
const buttons = (a, w) => (a.androidOnly ? (isApple ? `<p class="muted">${w.androidOnly}</p>` : `<a class="btn" href="${a.android}">${w.android}</a>`)
  : install(a) ? `<a class="btn" href="${a.path}#/install">${w.install}</a><a class="btn outline" href="${a.path}">${w.open}</a>`
  : isAndroid ? `<a class="btn" href="${a.android}">${w.android}</a><a class="btn outline" href="${a.path}">${w.open}</a>`
  : !a.android ? `<a class="btn" href="${a.path}">${w.open}</a>`
  : `<a class="btn" href="${a.path}">${w.open}</a><a class="btn outline" href="${a.android}">${w.android}</a><a class="btn outline" href="${a.path}#/install">${w.iphone}</a>`);

const id = (a) => a.name.toLowerCase();

// The one button in the list. The app's own page has all of them.
const quick = (a, w) => (isApple && a.androidOnly ? `<span class="caps">${w.androidShort}</span>`
  : (isAndroid && a.android) || a.androidOnly ? `<a class="btn small" href="${a.android}" aria-label="${w.android}: ${a.name}">${w.get}</a>`
  : `<a class="btn small" href="${a.path}${install(a) ? '#/install' : ''}" aria-label="${install(a) ? w.install : w.open} ${a.name}">${install(a) ? w.install : w.open}</a>`);

const list = (w) => `<h1>${w.title}</h1><ul class="list">${apps.map((a) => `<li data-app="${id(a)}"><a class="item" href="#${id(a)}"><img src="${a.icon}" alt="">
  <span><strong>${a.name}</strong><small>${a[lang].line}${a.androidOnly && !isAndroid && !isApple ? ` ${w.androidOnly}` : ''}</small></span></a>${quick(a, w)}</li>`).join('')}</ul>
  ${!isAndroid ? '' : `<p class="note">${w.androidNote}</p>`}`;

const page = (a, w) => {
  const d = new Date(`${a.date}T12:00`).toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<h1><img src="${a.icon}" alt="">${a.name}</h1><p class="line">${a[lang].line}</p><p class="muted">${a[lang].text}</p>
    <div class="row">${buttons(a, w)}</div>${isApple || !a.android ? '' : `<p class="note">${w.androidNote}</p>`}
    <p class="news"><b>${fill(w.news, { v: a.version, d })}</b>${a[lang].news}</p>`;
};

// Only our own text from apps.js goes in here, never anything typed by a visitor.
function render() {
  const w = words[lang], a = apps.find((x) => `#${id(x)}` === location.hash);
  document.documentElement.lang = lang;
  document.documentElement.dataset.app = a ? id(a) : '';
  document.title = a ? a.name : 'Apps';
  $('#lang').textContent = lang === 'sv' ? 'English' : 'Svenska';
  $('#menu').ariaLabel = w.menu;
  $('#menu').innerHTML = [['#', w.all, !a], ...apps.map((x) => [`#${id(x)}`, x.name, x === a])]
    .map(([href, name, here]) => `<a href="${href}"${here ? ' aria-current="page"' : ''}>${name}</a>`).join('');
  $('#menu [aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('#main').innerHTML = a ? page(a, w) : list(w);
}

$('#lang').onclick = () => { lang = lang === 'sv' ? 'en' : 'sv'; localStorage.setItem('store.lang', lang); render(); };
await Promise.all(apps.map(async (a) => Object.assign(a, await (await fetch(`${a.path}version.json`)).json())));
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
render();
