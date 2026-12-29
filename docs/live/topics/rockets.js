// Rockets: a countdown to the next one, and those that come after it.
import { coming, left, next, state, title, when } from '../rockets.js';
import { h } from '../ui.js';

const goal = (c, x) => (x.kind ? c.t(`goal_${x.kind}`) : '');
export default {
  id: 'rockets', title: 'rockets', tile: ['rockets'], tileEvery: 240, page: ['rockets'],
  card(c) {
    const e = c.entry('rockets'), x = next(c); if (!e.data) return { line: c.stamp('rockets') };
    if (!x) return { head: c.t('rocketNone'), line: e.error ? c.stamp('rockets') : '' };
    return { head: x.t > c.now ? c.t('rocketIn', { t: left(c, x.t) }) : state(c, x), line: e.error ? c.stamp('rockets') : `${x.rocket}, ${x.where}` };
  },
  view(c) {
    const e = c.entry('rockets'), x = next(c), rest = coming(c).filter((r) => r !== x);
    if (!e.data) return h`<div class="hero"><h1>${c.t('rockets')}</h1></div>${c.stamp('rockets')}`;
    return h`${x ? h`<div class="hero"><p class="over">${c.t('rocketNext')}</p><h1>${x.t > c.now ? left(c, x.t) : state(c, x)}</h1><p>${title(x)}</p></div>
      <dl class="facts"><div><dt>${c.t('rocketPlanned')}</dt><dd>${when(c, x)}</dd></div>${goal(c, x) && h`<div><dt>${c.t('rocketGoal')}</dt><dd class="words">${goal(c, x)}</dd></div>`}${x.by && h`<div><dt>${c.t('rocketBy')}</dt><dd class="words">${x.by}</dd></div>`}</dl>
      <p>${x.where}. ${x.t > c.now && state(c, x)}</p>` : h`<div class="hero"><h1>${c.t('rocketNone')}</h1></div>`}
      <button class="link" data-a="launchSites">${c.t('rocketMap')}</button>
      ${rest.length > 0 && h`<h2>${c.t('rocketLater')}</h2><ul class="list">${rest.slice(0, 10).map((r) => h`<li><div class="item"><span><strong>${r.rocket}</strong><small>${[r.mission, goal(c, r)].filter(Boolean).join('. ')}</small><small>${r.where}</small></span><span class="num"><small>${when(c, r)}</small></span></div></li>`)}</ul>`}
      ${c.stamp('rockets')}<p class="note">${c.t('rocketNote')} ${c.link('https://thespacedevs.com/', 'The Space Devs')}</p>`;
  },
  actions: { launchSites(_, c) { location.hash = '#/map'; if (!c.layers.includes('rockets')) c.set({ layers: [...c.layers, 'rockets'] }); } },
  draw() { /* no pictures */ },
};
