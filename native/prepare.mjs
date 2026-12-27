// Turns the freshly made Android project into the app that capacitor.config.json names: version, icon, start screen and signing.
import { readFileSync, writeFileSync, rmSync, readdirSync, cpSync } from 'node:fs';

const app = 'android/app/', res = `${app}src/main/res/`;
const { appName, webDir } = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
const { version } = JSON.parse(readFileSync(`${webDir}/version.json`, 'utf8'));
// The icon's shapes, on a 108 by 108 area where only the middle 66 is sure to show.
const icons = {
  Split: `<path android:fillColor="#FFFFFF" android:pathData="M52.3,36.6 A17.4,17.4 0 0 0 52.3,71.4 Z" />
    <path android:fillColor="#FF961F" android:pathData="M55.7,36.6 A17.4,17.4 0 0 1 55.7,71.4 Z" />`,
  Live: `<path android:fillColor="#4DB1FA" android:pathData="M54,49.5 A4.5,4.5 0 1 1 54,58.5 A4.5,4.5 0 1 1 54,49.5 Z" />
    <path android:strokeColor="#FFFFFF" android:strokeWidth="2.8" android:strokeLineCap="round" android:pathData="M61.9,46.1 A11.2,11.2 0 0 1 61.9,61.9 M46.1,61.9 A11.2,11.2 0 0 1 46.1,46.1" />
    <path android:strokeColor="#7B7B7B" android:strokeWidth="2.8" android:strokeLineCap="round" android:pathData="M67.4,40.6 A19,19 0 0 1 67.4,67.4 M40.6,67.4 A19,19 0 0 1 40.6,40.6" />`,
};
if (!icons[appName]) throw new Error(`no icon for ${appName}`);
const [major, minor, patch = 0] = version.split('.').map(Number);
const change = (file, pairs) => {
  let s = readFileSync(file, 'utf8');
  for (const [from, to] of pairs) { if (!from.test(s)) throw new Error(`${file}: ${from} not found`); s = s.replace(from, to); }
  writeFileSync(file, s);
};

change(`${app}build.gradle`, [
  [/versionCode 1\b/, `versionCode ${major * 10000 + minor * 100 + patch}`],
  [/versionName "1.0"/, `versionName "${version}"`],
  [/minifyEnabled true/, `minifyEnabled false\n            signingConfig signingConfigs.release`],
  [/ {4}buildTypes \{/, `    signingConfigs {
        release {
            storeFile file(System.getenv('KEYSTORE_FILE'))
            storeType 'pkcs12'
            storePassword System.getenv('KEYSTORE_PASSWORD')
            keyAlias 'dela'
            keyPassword System.getenv('KEYSTORE_PASSWORD')
        }
    }
    buildTypes {`],
]);

for (const d of readdirSync(res)) if (/^drawable-(land|port)|^drawable-v24$|^mipmap-.*dpi$/.test(d)) rmSync(res + d, { recursive: true });
rmSync(`${res}drawable/splash.png`, { force: true });
writeFileSync(`${res}drawable/ic_launcher_foreground.xml`, `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    ${icons[appName]}
</vector>
`);
for (const f of ['ic_launcher', 'ic_launcher_round']) change(`${res}mipmap-anydpi-v26/${f}.xml`, [[/@mipmap\/ic_launcher_foreground/, '@drawable/ic_launcher_foreground']]);
change(`${res}values/ic_launcher_background.xml`, [[/#FFFFFF/i, '#111111']]);
change(`${res}values/styles.xml`, [[/<item name="android:background">@drawable\/splash<\/item>/, `<item name="windowSplashScreenBackground">#111111</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>`]]);
// The app sits at the top of its own address inside Android, so ../shared/ means /shared/ there.
cpSync('../docs/shared', `${app}src/main/assets/public/shared`, { recursive: true });
// Live may ask roughly where the phone is, and only after a tap in the app. Never the exact place.
if (appName === 'Live') change(`${app}src/main/AndroidManifest.xml`, [[/<uses-permission android:name="android.permission.INTERNET" \/>/, `$&
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-feature android:name="android.hardware.location" android:required="false" />`]]);
console.log(`${appName} ${version}`);
