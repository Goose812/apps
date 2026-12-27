// Where everything comes from. A new source is one more entry here, plus its host in the Content-Security-Policy in index.html
// (not needed for sources with `native`, which the Android app fetches itself).
//   url(place)   where to ask. `place` is always the rounded one, and has `county`.
//   read         turns the answer into what the app uses, or throws (core.js)
//   every, keep  ask again after, and don't show anything older than, this many minutes
//   retry        after a failure, ask again after this many minutes (1 when nothing is said)
//   native       these refuse web pages or want the app's name: fetched by the Android app. `appOnly`: there is no other way
//   needs        what must be known first: 'place' or 'county'
//   save: false  too big, or useless later
//   key(place)   when the answer is about something else than the place itself
//   text         the answer is text and not JSON
import * as core from './core.js';
import { readOrbit } from './astro.js';

const DAY = 864e5;
/** Today's date in Sweden, or the day after: 2026-12-27. */
const date = (days = 0) => new Date(Date.now() + days * DAY).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
const price = (days) => ({
  name: 'Elpriset just nu.se', needs: 'area', every: 360, retry: 15, keep: 1440, read: core.readPower, key: (p) => `${p.area}/${date(days)}`,
  url: (p) => { const [y, m, d] = date(days).split('-'); return `https://www.elprisetjustnu.se/api/v1/prices/${y}/${m}-${d}_${p.area}.json`; },
});

export const sources = {
  weather: {
    name: 'Open-Meteo', needs: 'place', every: 15, keep: 360, read: core.readWeather,
    url: (p) => `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,wind_gusts_10m,wind_direction_10m`
      + '&hourly=temperature_2m,precipitation,weather_code,is_day,cloud_cover,wind_speed_10m,dew_point_2m,soil_temperature_0cm,snow_depth&past_hours=6&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset'
      + '&wind_speed_unit=ms&timeformat=unixtime&timezone=auto&forecast_days=8',
  },
  air: {
    name: 'Copernicus', needs: 'place', every: 60, keep: 720, read: core.readAir,
    url: (p) => `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&hourly=european_aqi,uv_index,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen&timeformat=unixtime&timezone=auto&forecast_days=3`,
  },
  fire: { name: 'SMHI', needs: 'county', every: 180, keep: 1440, key: (p) => `${p.lat},${p.lon}`, read: core.readFire, url: (p) => `https://opendata-download-metfcst.smhi.se/api/category/fwif1g/version/1/daily/geotype/point/lon/${p.lon}/lat/${p.lat}/data.json` },
  ban: { name: 'MCF', needs: 'county', every: 60, keep: 1440, fresh: 180, key: (p) => `${p.lat},${p.lon}`, native: true, appOnly: true, read: core.readBan, url: (p) => `https://api.msb.se/brandrisk/v2/FireProhibition/sv/${p.lat}/${p.lon}` },
  // The prices for tomorrow come around one o'clock. Until then nothing is asked.
  power: price(0),
  powerNext: { ...price(1), when: () => new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Stockholm' }) > '13:02' },
  // CelesTrak has a new orbit every other hour at most, and asks everyone to fetch seldom. This is plenty for the coming days.
  orbit: { name: 'CelesTrak', every: 720, retry: 180, keep: 4320, text: true, read: readOrbit, url: () => 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=csv' },
  radar: { name: 'SMHI', every: 5, keep: 60, save: false, read: core.readRadar, url: () => core.RADAR.url },
  ships: { name: 'Fintraffic', needs: 'place', every: 1, keep: 15, save: false, headers: { 'Digitraffic-User': 'LiveApp/0.1' }, read: core.readShips, url: (p) => `https://meri.digitraffic.fi/api/ais/v1/locations?latitude=${p.lat}&longitude=${p.lon}&radius=200` },
  quakes: { name: 'USGS', every: 15, keep: 1440, save: false, read: core.readQuakes, url: () => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson' },
  // SMHI asks that nothing older than ten minutes is shown as the current warnings.
  warnings: { name: 'SMHI', every: 5, keep: 360, fresh: 10, read: core.readWarnings, url: () => 'https://opendata-download-warnings.smhi.se/ibww/api/version/1/warning.json' },
  activity: { name: 'NOAA', every: 30, keep: 720, read: core.readKp, url: () => 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json' },
  oval: { name: 'NOAA', every: 10, keep: 60, save: false, read: core.readOval, url: () => 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json' },
  vma: { name: 'Sveriges Radio', every: 1, retry: 1 / 4, keep: 1440, fresh: 5, read: core.readVma, url: () => 'https://vmaapi.sr.se/api/v3/alerts' },
  news: { name: 'Krisinformation.se', every: 10, keep: 1440, fresh: 60, native: true, appOnly: true, read: core.readNews, url: () => 'https://api.krisinformation.se/v3/news?days=7' },
  police: { name: 'Polisen', needs: 'county', every: 10, keep: 720, native: true, read: (d) => core.readPolice(d).slice(0, 12), url: (p) => `https://polisen.se/api/events?locationname=${encodeURIComponent(core.COUNTIES[p.county][0])}` },
  // 500 free requests a day for each internet connection: one every 20 seconds lasts almost three hours. The planes are moved along in between.
  planes: { name: 'adsb.lol', needs: 'place', every: 1 / 3, keep: 5, save: false, native: true, appOnly: true, read: core.readPlanes, url: (p) => `https://api.adsb.lol/v2/point/${p.lat}/${p.lon}/135` },
};

export const routeUrl = (call) => `https://vrs-standing-data.adsb.lol/routes/${call.slice(0, 2)}/${call}.json`;
export const shipUrl = (id) => `https://meri.digitraffic.fi/api/ais/v1/vessels/${id}`;
export const bathingUrl = (id) => `https://gw.havochvatten.se/external-public/bathing-waters/v2/bathing-waters/${id}`;
