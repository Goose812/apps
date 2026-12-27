// What only the Android app can do: notifications while it is closed, the widget, and knowing where the phone points.
// The other side is native/live/java/LivePlugin.java.
import * as core from './core.js';

let native = null, changed = () => {}, sent = '';
/** Notifications: switched on here, allowed by the phone, and when the last check was. Null until the phone has answered. */
export let notices = null;
/** Where the phone points: `m` turns the phone's directions into east, north and up. `turn` is how far the compass's north lies from true north. */
export const aim = { m: null, sure: 3, turn: 0, works: true };

const ask = (method, options = {}) => native.nativePromise('Live', method, options);
const take = (x) => { if (typeof x?.notify === 'boolean') notices = x; changed(); };

export function begin(options) {
  ({ native, changed } = options); if (!native) return;
  const go = (x) => { if (x?.to) location.hash = `#/${x.to}`; };
  native.addListener('Live', 'open', go); ask('opened').then(go, () => {});
  native.addListener('Live', 'aim', (x) => { aim.m = x.m; aim.sure = x.sure; });
  refresh();
}
export const refresh = () => { if (native) ask('status').then(take, () => {}); };
export const switchNotices = (on) => ask('alerts', { on }).then((x) => { take(x); if (on) setTimeout(refresh, 4000); }, () => {}); // the first check takes a moment
export const sample = () => ask('sample').then(take, () => {});
export const settings = () => ask('settings').catch(() => {});
/** Asks the home screen to take the widget. The phone shows its own question. */
export const addWidget = () => ask('widget').then((x) => x?.works !== false, () => false);
export const look = (on) => { aim.m = null; return ask('look', { on }).then((x) => { aim.works = !!x?.works; aim.turn = x?.turn ?? 0; changed(); }, () => { aim.works = false; changed(); }); };

const WORDS = ['alertHere', 'alertCounty', 'alertOther', 'noAlerts', 'cantCheck', 'checking', 'drill', 'noText', 'aurora', 'southern', 'chance0', 'chance1', 'chance2', 'chance3', 'tooLight', 'unknownChance',
  'channel', 'channelQuiet', 'over', 'overText', 'sample', 'sampleText', 'last', 'noWeather'];
/** Tells the phone which place and language count, whenever they change. */
export function tell(state, t, word) {
  if (!native || (state.place && state.place.county === undefined)) return; // the county comes with the map, a moment later
  const words = Object.fromEntries(WORDS.map((k) => [k, t(k)])); for (let i = 0; i < 100; i++) if (core.sky(i) !== 'unknown') words[`sky${i}`] = word(i);
  const place = state.place && { name: state.place.name, lat: state.place.lat, lon: state.place.lon, county: state.place.county ?? '' }, all = { lang: state.lang, words, ...(place && { place }) }, key = JSON.stringify(all);
  if (key === sent) return; sent = key;
  ask('save', all).then(refresh, () => { sent = ''; });
}
