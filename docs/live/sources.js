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
//   post(place)  { headers, body } for sources that are asked with a text of their own
import * as core from './core.js';
import { readOrbit } from './astro.js';

const DAY = 864e5;
// Trafikverket's key for open data. The owner chose that it may be public, like in Trafikverket's own example for web pages. If it stops working, make a new one at data.trafikverket.se.
const ROADS = 'https://api.trafikinfo.trafikverket.se/v2/data.json', KEY = '431fe1998173477792898aa81e820253';
/** One or more questions to Trafikverket. Only the named fields come back. Sent as plain text, else the browser asks for leave first each time. */
const roads = (...questions) => ({ headers: { 'Content-Type': 'text/plain' }, body: `<REQUEST><LOGIN authenticationkey="${KEY}"/>${questions.map(([type, version, filter, fields, group]) => `<QUERY objecttype="${type}"${group ? ` namespace="${group}"` : ''} schemaversion="${version}"><FILTER>${filter}</FILTER>${fields.split(' ').map((x) => `<INCLUDE>${x}</INCLUDE>`).join('')}</QUERY>`).join('')}</REQUEST>` });
const within = (field, p) => `<WITHIN name="${field}" shape="center" value="${p.lon} ${p.lat}" radius="100000m"/>`;
const road = { name: 'Trafikverket', needs: 'county', key: (p) => `${p.lat},${p.lon}`, save: false, url: () => ROADS };
const JOURNEY = 'ActivityType Deleted LocationSignature AdvertisedTimeAtLocation EstimatedTimeAtLocation PlannedEstimatedTimeAtLocation TimeAtLocation TimeAtLocationWithSeconds Canceled TrackAtLocation Deviation.Description FromLocation.LocationName ToLocation.LocationName ProductInformation.Description InformationOwner DepartureDateOTN';
export const journeyQuestion = (id) => [ROADS, roads(['TrainAnnouncement', '1.9', `<EQ name="OperationalTrainNumber" value="${id}"/><EQ name="Advertised" value="true"/><GT name="AdvertisedTimeAtLocation" value="$dateadd(-1.06:00:00)"/><LT name="AdvertisedTimeAtLocation" value="$dateadd(1.06:00:00)"/>`, JOURNEY])];
export const cameraQuestion = (id, station) => [ROADS, roads(...[['Camera', '1', `<EQ name="Id" value="${id}"/>`, 'Active Description PhotoUrl PhotoTime HasFullSizePhoto'], station && ['WeatherMeasurepoint', '2.1', `<EQ name="Id" value="${station}"/>`, 'Observation.Sample Observation.Surface.Temperature.Value Observation.Air.Temperature.Value Observation.Wind.Speed.Value', 'Road.WeatherInfo']].filter(Boolean))];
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
  traffic: { ...road, every: 3, keep: 60, fresh: 15, read: core.readTraffic, post: (p) => roads(['Situation', '1.6', within('Deviation.Geometry.Point.WGS84', p),
    `Id Deleted ${'MessageCode MessageCodeValue MessageTypeValue IconId SeverityCode Suspended StartTime EndTime Message LocationDescriptor RoadNumber TemporaryLimit Geometry.Point.WGS84'.split(' ').map((x) => `Deviation.${x}`).join(' ')}`, 'Road.TrafficInfo']) },
  surface: { ...road, every: 15, keep: 180, fresh: 60, read: core.readSurface, post: (p) => roads(['RoadCondition', '1.2', within('Geometry.WGS84', p), 'Id Deleted ConditionCode ConditionInfo Warning LocationText RoadNumber ModifiedTime Geometry.WGS84']) },
  cameras: { ...road, every: 360, retry: 5, keep: 1440, read: core.readCameras, post: (p) => roads(['Camera', '1', `<EQ name="Active" value="true"/>${within('Geometry.WGS84', p)}`, 'Id Deleted Name Type CameraGroup Geometry.WGS84']) },
  // Each train tells where it is about every twelve seconds. One that hasn't been heard for ten minutes is left out.
  trains: { name: 'Trafikverket', every: 1 / 4, keep: 5, save: false, url: () => ROADS, read: core.readTrains, post: () => roads(['TrainPosition', '1.1', '<GT name="TimeStamp" value="$dateadd(-0.00:10:00)"/><EQ name="Status.Active" value="true"/>', 'Train.OperationalTrainNumber Train.OperationalTrainDepartureDate Train.AdvertisedTrainNumber Position.WGS84 TimeStamp Status.Active Bearing Speed Deleted', 'järnväg.trafikinfo']) },
  stations: { name: 'Trafikverket', every: 1440, retry: 5, keep: 43200, url: () => ROADS, read: core.readStations, post: () => roads(['TrainStation', '1.5', '<EQ name="Advertised" value="true"/>', 'LocationSignature AdvertisedLocationName Geometry.WGS84 Deleted', 'rail.infrastructure']) },
  // Finland's weather service hears lightning in all of Sweden, some minutes later. An hour in the worst thunder is about 300 kB, 50 packed.
  lightning: { name: 'Ilmatieteen laitos', every: 5, keep: 60, fresh: 15, save: false, text: true, read: core.readLightning, url: () => `https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::observations::lightning::multipointcoverage&parameters=cloud_indicator&bbox=4,54,31,71&starttime=${new Date(Date.now() - 36e5).toISOString().slice(0, 19)}Z` },
  volcanoes: { name: 'NASA', every: 360, retry: 10, keep: 4320, read: core.readVolcanoes, url: () => 'https://eonet.gsfc.nasa.gov/api/v3/events?category=volcanoes&status=open' },
  pollen: { name: 'Pollenrapporten', needs: 'county', every: 180, retry: 10, keep: 1440, key: (p) => core.pollenStation(p).name, read: core.readPollen, url: (p) => `https://api.pollenrapporten.se/v1/forecasts?region_id=${core.pollenStation(p).id}&current=true` },
  quakes: { name: 'USGS', every: 15, keep: 1440, save: false, read: core.readQuakes, url: () => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson' },
  // The newest finds within 50 km from the last 30 days, with a picture that may be shown. Not pets or garden plants (captive), and not people (43584). `fields` makes the answer 50 times smaller.
  nature: { name: 'iNaturalist', needs: 'place', every: 30, retry: 3, keep: 1440, save: false, key: (p) => `${p.lat},${p.lon},${p.lang}`, read: core.readNature,
    url: (p) => `https://api.inaturalist.org/v2/observations?photos=true&geoprivacy=open&taxon_geoprivacy=open&captive=false&without_taxon_id=43584&license=cc0,cc-by,cc-by-nc&photo_license=cc0,cc-by,cc-by-nc&order_by=observed_on&order=desc&per_page=150&lat=${p.lat}&lng=${p.lon}&radius=50&d1=${date(-30)}&locale=${p.lang}&fields=${encodeURIComponent('(id:!t,observed_on:!t,time_observed_at:!t,location:!t,obscured:!t,quality_grade:!t,user:(login:!t,name:!t),taxon:(id:!t,name:!t,iconic_taxon_name:!t,preferred_common_name:!t),photos:(url:!t,license_code:!t))')}` },
  // 15 free requests an hour for each internet connection, and they ask apps to be sparing: a few times a day, more often only on the page about rockets.
  rockets: { name: 'The Space Devs', every: 45, retry: 10, keep: 1440, read: core.readRockets, url: () => 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=20&mode=normal&hide_recent_previous=true' },
  sea: { name: 'Open-Meteo', needs: 'place', every: 60, keep: 360, read: core.readSea, url: (p) => `https://marine-api.open-meteo.com/v1/marine?latitude=${p.lat}&longitude=${p.lon}&hourly=sea_surface_temperature,wave_height,wave_direction&timeformat=unixtime&timezone=auto&forecast_days=3&cell_selection=sea` },
  // SMHI asks that nothing older than ten minutes is shown as the current warnings.
  warnings: { name: 'SMHI', every: 5, keep: 360, fresh: 10, read: core.readWarnings, url: () => 'https://opendata-download-warnings.smhi.se/ibww/api/version/1/warning.json' },
  activity: { name: 'NOAA', every: 30, keep: 720, read: core.readKp, url: () => 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json' },
  oval: { name: 'NOAA', every: 10, keep: 60, save: false, read: core.readOval, url: () => 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json' },
  // They have two servers, and one of them only answers inside Sweden (tested December 2026). `stubborn` finds the other, see feed.js.
  vma: { name: 'Sveriges Radio', stubborn: true, every: 1, retry: 1 / 4, keep: 1440, fresh: 5, read: core.readVma, url: () => 'https://vmaapi.sr.se/api/v3/alerts' },
  news: { name: 'Krisinformation.se', every: 10, keep: 1440, fresh: 60, native: true, appOnly: true, read: core.readNews, url: () => 'https://api.krisinformation.se/v3/news?days=7' },
  police: { name: 'Polisen', needs: 'county', every: 10, keep: 720, native: true, read: (d) => core.readPolice(d).slice(0, 12), url: (p) => `https://polisen.se/api/events?locationname=${encodeURIComponent(core.COUNTIES[p.county][0])}` },
  // 500 free requests a day for each internet connection: one every 20 seconds lasts almost three hours. The planes are moved along in between.
  planes: { name: 'adsb.lol', needs: 'place', every: 1 / 3, keep: 5, save: false, native: true, appOnly: true, read: core.readPlanes, url: (p) => `https://api.adsb.lol/v2/point/${p.lat}/${p.lon}/135` },
};

export const routeUrl = (call) => `https://vrs-standing-data.adsb.lol/routes/${call.slice(0, 2)}/${call}.json`;
export const shipUrl = (id) => `https://meri.digitraffic.fi/api/ais/v1/vessels/${id}`;
export const bathingUrl = (id) => `https://gw.havochvatten.se/external-public/bathing-waters/v2/bathing-waters/${id}`;
