// Alerts: VMA for all of Sweden, news from the authorities and the police's reports.
// "No alerts" is only ever said right after Sveriges Radio has answered.
import * as core from '../core.js';
import * as maps from '../map.js';
import * as phone from '../phone.js';
import { h, icon } from '../ui.js';

/** What can be said right now: active alerts, none, still asking, or unknown. */
export function status(c) {
  const e = c.entry('vma'), list = e.data ?? [], fresh = c.fresh('vma');
  const real = list.filter((a) => !a.drill), mine = real.filter((a) => core.concerns(a, c.place?.county));
  return { list, real, mine, fresh, error: !!e.error, kind: real.length ? 'active' : fresh ? 'none' : e.error ? 'unknown' : 'checking' };
}
/** The headline for an active alert. Only the county is known, so it never claims to be exactly where you are. */
export const headline = (c, s) => (s.mine.some((a) => a.everywhere) ? c.t('alertHere') : s.mine.length ? c.t('alertCounty') : s.real.length > 1 ? c.t('alertsN', { n: s.real.length }) : c.t('alertOther'));

const area = (c, a) => a.areaName || c.t('everywhere');
const links = (c) => h`<div class="row gap"><a class="btn outline small" href="tel:112">${c.t('call112')}</a><a class="btn outline small" href="tel:11313">${c.t('call113')}</a></div>
  <p>${c.link('https://www.krisinformation.se/', c.t('krisPage'))}<br>${c.link('https://www.sverigesradio.se/vma', c.t('vmaPage'))}</p>`;

const alertBox = (c, a) => h`<article class="alarm ${a.drill ? 'drill' : ''}"><p class="caps">${a.drill ? c.t('drill') : area(c, a)}</p><p>${a.text[c.lang] || c.t('noText')}</p>
  <p class="note">${c.t(a.updated ? 'changedAt' : 'sent', { t: c.moment(a.sent) })}${c.lang === 'en' && !a.english && a.text.en && h`. ${c.t('onlySwedish')}`}</p></article>`;

/** Notifications, in the Android app and for places in Sweden. */
function notices(c) {
  const n = phone.notices; if (!c.native || !n || !c.place?.county) return '';
  const button = (a, key, look = 'outline') => h`<button class="btn ${look} small" data-a="${a}">${c.t(key)}</button>`;
  if (!n.notify) return h`<h2>${c.t('notices')}</h2><p>${c.t('noticesText')}</p><div class="row gap">${button('noticesOn', 'noticesOn', '')}</div><p class="note">${c.t('noticesNote')}</p>`;
  const late = n.at > 0 && c.now - n.at > 3 * 3600e3;
  return h`<h2>${c.t('notices')}</h2>${!n.allowed ? h`<p class="stamp bad">${c.t('noticesBlocked')}</p><div class="row gap">${button('noticesSettings', 'openSettings')}${button('noticesOff', 'turnOff')}</div>`
    : h`<p>${c.t('noticesAreOn', { x: core.COUNTIES[c.place.county][c.lang === 'sv' ? 0 : 1] })} ${n.at > 0 && !late && c.t('lastCheck', { t: c.moment(n.at) })}</p>${late && h`<p class="stamp bad">${c.t('checkLate', { t: c.moment(n.at) })}</p>`}<div class="row gap">${button('noticesTry', 'noticesTry')}${button('noticesOff', 'turnOff')}</div>`}<p class="note">${c.t('noticesNote')}</p>`;
}

export default {
  id: 'alerts', title: 'alerts', tile: ['vma'], page: ['vma', 'news', 'police'],

  card(c) {
    const s = status(c);
    const text = { active: () => [headline(c, s), h`${area(c, (s.mine[0] ?? s.real[0]))}. ${!s.fresh && c.t('mayBeOver')}`], none: () => [c.t('noAlerts'), c.t('checked', { t: c.clock(c.entry('vma').at) })], unknown: () => [c.t('cantCheck'), c.t('cantReach', { x: 'Sveriges Radio' })], checking: () => [c.t('checking'), ''] }[s.kind]();
    return { head: text[0], line: text[1], alarm: s.kind === 'active', pic: h`<canvas data-draw="sweden"></canvas>` };
  },

  view(c) {
    const s = status(c), at = c.entry('vma').at, drills = s.list.filter((a) => a.drill), order = [...s.mine, ...s.real.filter((a) => !s.mine.includes(a))];
    const news = c.entry('news'), police = c.entry('police'), county = c.place?.county && core.COUNTIES[c.place.county][c.lang === 'sv' ? 0 : 1];
    const top = {
      active: () => h`<div class="hero"><p class="state bad">${icon.alert}</p><h1>${headline(c, s)}</h1>${s.fresh ? h`<p>${c.t('checked', { t: c.clock(at) })}</p>` : h`<p>${c.t('mayBeOver')}</p>${c.stamp('vma')}`}</div>${order.map((a) => alertBox(c, a))}`,
      none: () => h`<div class="hero"><p class="state">${icon.check}</p><h1>${c.t('noAlerts')}</h1><p>${c.t('noAlertsText')} ${c.t('checked', { t: c.clock(at) })}.</p></div>`,
      unknown: () => h`<div class="hero"><p class="state bad">${icon.question}</p><h1>${c.t('cantCheck')}</h1><p>${c.t('cantCheckText')}</p>${c.again('vma')}</div>`,
      checking: () => h`<div class="hero"><h1>${c.t('checking')}</h1></div>`,
    }[s.kind]();
    const row = (url, title, small) => h`<li><a class="item" href="${url}" target="_blank" rel="noopener"><span><strong>${title}</strong><small>${small}</small></span></a></li>`;
    return h`${top}${drills.map((a) => alertBox(c, a))}
      ${s.real.length > 0 && h`<canvas class="sweden" data-draw="sweden" role="img" aria-label="${c.t('alerts')}"></canvas>`}
      <section class="notice"><h3>${c.t('official')}</h3><p>${c.t(c.native ? 'officialApp' : 'officialText')}</p>${links(c)}</section>
      ${notices(c)}
      <h2>${c.t('news')}</h2>${!c.native ? h`<p class="muted">${c.t('newsApp')}</p>` : h`${news.data && h`<p class="muted">${c.t('newsNote')}</p>${news.data.length ? h`<ul class="list">${news.data.slice(0, 8).map((x) => row(x.url, x.title, x.at && c.moment(x.at)))}</ul>` : c.fresh('news') && h`<p>${c.t('noNews')}</p>`}`}${c.stamp('news')}`}
      ${county && h`<h2>${c.t('police')}</h2>${police.data && h`<p class="muted">${c.t('policeNote', { x: county })}</p>${police.data.length ? h`<ul class="list">${police.data.slice(0, 5).map((x) => row(x.url, `${x.type}, ${x.town}`, x.at && c.moment(x.at)))}</ul>` : c.fresh('police') && h`<p>${c.t('noPolice')}</p>`}`}${c.stamp('police')}`}`;
  },

  actions: {
    noticesOn() { phone.switchNotices(true); }, noticesOff() { phone.switchNotices(false); }, noticesTry() { phone.sample(); }, noticesSettings() { phone.settings(); },
  },

  draw(c, root) {
    const el = root.querySelector('[data-draw="sweden"]');
    if (el) maps.drawSweden(el, { place: c.place, alerts: status(c).real, small: !el.classList.contains('sweden') });
  },
};
