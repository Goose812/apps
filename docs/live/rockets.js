// What the page and the map say about rockets.
import { h } from './ui.js';

const DAY = 864e5, HOUR = 3600e3, MIN = 60e3;
export const coming = (c) => (c.entry('rockets').data ?? []).filter((x) => x.t > c.now - (x.near ? 3 * HOUR : 31 * DAY));
/** The next one with a time to count down to. */
export const next = (c) => coming(c).find((x) => x.near && x.t > c.now - HOUR) ?? null;
/** "2 d 5 h", or "35 min" in the last hour. */
export function left(c, t) {
  const m = Math.max(0, Math.ceil((t - c.now) / MIN)), d = Math.floor(m / 1440), hours = Math.floor(m / 60) % 24;
  return d ? c.t('leftDays', { d, h: hours }) : hours ? c.t('leftHours', { h: hours, m: m % 60 }) : c.t('leftMinutes', { m });
}
const month = (c, t) => new Date(t).toLocaleString(c.lang === 'sv' ? 'sv-SE' : 'en-GB', { month: 'long', timeZone: 'UTC' });
/** When it goes, no more exactly than what is known. */
export const when = (c, x) => (x.near ? c.moment(x.t) : x.exact === 'hour' ? c.t('aboutT', { t: c.moment(x.t) }) : x.exact === 'day' ? c.date(x.t, 'UTC') : x.exact === 'month' ? c.t('someTime', { t: month(c, x.t) }) : c.t('noDate'));
export const state = (c, x) => (x.state === 'flying' ? c.t('rocketFlying') : x.state === 'hold' ? c.t('rocketHold') : x.near && x.t < c.now ? c.t('rocketDue') : x.state === 'go' ? c.t('rocketGo') : c.t('rocketMaybe'));
export const title = (x) => (x.mission && x.mission !== x.rocket ? h`${x.rocket}<small>${x.mission}</small>` : h`${x.rocket}`);
