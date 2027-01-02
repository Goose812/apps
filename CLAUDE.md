# Apps: a storefront for small family apps

Read `README.md` for how the project is laid out. This repo is **public**: no names, email addresses, PC paths, keys or real family data in it.

## Where things stand (2026-12-27)

- Live: https://gooseisloo.se/apps/ (GitHub Pages serves `docs/` from `main`; a push is live after about a minute).
- The domain is set in the repo `Goose812/Goose812.github.io`, the home page. Every repo of the account with Pages on gets `gooseisloo.se/<repo>/` by itself: no custom domain or `CNAME` file here. DNS is at STRATO.
- `https://goose812.github.io/apps/` forwards to the new address. Pages follow that, but `fetch` doesn't (the forwarding has no CORS header), so the Android apps ask gooseisloo.se for updates first and the old address only if that fails. `connect-src` needs both.
- First app: **Split** (called Dela before 0.5), cost splitting, modelled on Settle Up's features without the ads. English is the default language, Swedish a choice.
- The old name stays on purpose in the folder `docs/dela/`, the Android app id, the storage key `dela.v1`, the release `dela` and the file `dela.apk`: installed apps look there for updates and data.
- The family has both iPhone and Android. Android: a real app, `split.apk` in the release `dela`, built by `.github/workflows/android.yml` on every push that touches `docs/dela/` or `native/`. iPhone: Add to Home Screen from Safari (no paid Apple membership).
- Second app: **Media**, a gallery and editor for photos, videos and PDFs. Native Kotlin in `media/`, Android only, no internet access. `media.apk` in the release `media`, built by `.github/workflows/media.yml` on every push that touches it. Read `media/README.md` first.
- Third app: **Live**, weather, northern lights, alerts (VMA), a map with layers (rain, lightning, planes, trains, roads, ships, finds in nature, the space station and more), tonight's sky, rocket launches and electricity prices, in `docs/live/`. Web and Android; `live.apk` in the release `live`, built by `.github/workflows/live.yml`. The sources of planes and Krisinformation refuse web pages, so those only work in the Android app. No relay server without asking the owner.
- Live's roads and trains come from Trafikverket. The key in `docs/live/sources.js` is for open data only, and the owner chose that it may be public (their terms don't forbid it, and their own example page shows it). This goes for no other key.
- Live must never mislead: "no alerts" and "no warnings" only right after the source answered, always with the time. Terms, limits and credits of the sources are in `docs/live/sources.js` and on its settings page.
- Live's sources with rules of their own: Pollenrapporten's forecast may only be shown word for word (CC BY-ND), The Space Devs ask apps to be sparing (15 requests an hour), and iNaturalist's photos only with an open licence and the photographer's name.
- To start Live once in an emulator and click through its Android parts: `gh workflow run live.yml -f try=true`. From another branch than `main` nothing is published.
- One of the two servers behind Live's alerts (`vmaapi.sr.se`, 192.165.8.92) only answers inside Sweden (tested 2026-12-29: 15 of 15 places there, 0 of 15 abroad). It is not dead. So `stubborn` sources in `docs/live/feed.js` are asked twice. Don't simplify that away: without it alerts fail now and then for anyone abroad.
- Live's notifications look for alerts about every 15 minutes, when Android lets them. Always call them an extra, never a replacement for the official alarm.
- Fourth app: **Plants** in `docs/plants/`, a plant book in English, Swedish and German. A web app only, installed from the browser on both kinds of phone. Everything stays on the phone (photos in IndexedDB).
- Plants' care cards (`care.js`): own words, and a linked source for every fact. Say a plant is poisonous or safe only with a source, else leave it `null` (shown as unknown). When sources disagree, the careful one counts. A new file in the app also goes in its `sw.js`. Raise the version there and in `version.json` together, also after a change in `docs/shared/`: Plants starts from its saved copy, so without that nobody gets the change.
- Plants identifies photos with Pl@ntNet. Everyone shares the key in `docs/plants/plantnet-key.txt`, which holds only the key. The owner chose that it may be public (free account, 500 photos a day, tied to the site's address at Pl@ntNet); this goes for no other key. A photo is sent only when someone taps Identify.
- Fifth app: **Travel** in `docs/travel/`, trips by bus, train and boat from Transitous, with links onward for tickets and flights. A web app only, and no prices: nobody gives them out for free. Transitous asks for open source code, no business use and few searches, and its credits must stay on the page.
- **German** in `docs/german/`, a German course for someone who knows Swedish and English. A web app only. 0.1 was not good enough, so it is being redone in phases: read `german/PHASES.md`, `german/REVIEW.md` and `german/RULES.md` first. No phase starts before every reviewer has approved the one before, and the owner where it says so. `german/WRITING.md` before writing any text. It has its own look on the owner's request (woodcut on paper, the same on wood in the dark), so it sets its own colours and fonts in its `style.css`.
- German's biggest risk is wrong German. After changing words: `node german/check/words.mjs`. After changing any German: push a branch other than `main`, and `.github/workflows/german.yml` makes the sound and runs LanguageTool; its first lines say where the files go. `npm test` refuses anything unchecked. Raise the version in its `sw.js` and `version.json` together.
- **Remote**, what the phone can do, an infrared remote and NFC tags. Native Kotlin in `remote/`, Android only, no internet access. `remote.apk` in the release `remote`. Read `remote/README.md` first: it says what the app may claim, and which code collections may be used.
- To start the Android app once in an emulator: `gh workflow run "Android app" -f try=true`. The picture is the artifact `start`.

## Sharing groups

- No logins: each phone signs in silently (Firebase anonymous), and an 8 character code that works for a day lets it into a group. The owner prefers this for shared apps in general.
- Groups stay on the phone until someone taps Share. Firebase isn't loaded before that.
- Every phone keeps a full copy. `g.out` marks what hasn't been sent yet; `core.merge` brings in the rest. The last change to an expense wins.
- `firebase/firestore.rules` is what protects the data. After changing it: run the tests, paste it in the Firebase console (Firestore, Rules, Publish), then run `REAL=1 node tests/share.e2e.mjs`. It is not published by a push.
- Keep the project on the free Spark plan, and don't turn on automatic clean-up of anonymous accounts: phones would lose their groups.
- The `firebaseConfig` is not secret. Service account files and private keys are, and are never pasted or committed.

## How to work here

- Edits to the live site can be published without asking each time. New accounts, services and repos: ask first.
- Low risk, so test lightly: one quick check of what changed, then push. Keep `npm test` passing, since it covers the money logic.
- Look: calm and technical, light and dark. Thin lines, nearly square corners, no shadows. Black and white with one accent per app, only for what is chosen, active or the main thing to press: Split orange, Plants green, Live blue, Media pink, Remote violet. A web app picks its own with `<html data-app="plants">`; the colours are at the top of `design.css`. Space Grotesk for headings, Inter for text, DM Mono for numbers. Few choices per screen; explanations short.
- That look lives in one place, `docs/shared/` (`design.css`, `theme.js`, fonts). The store page and every web app load it; an app's own stylesheet only places things and never sets its own colours. Change the look there. New apps start from it. Media is native Kotlin and keeps its own copy of the colours, so change that by hand.
- Installed Android apps carry a copy of `docs/shared/`: after changing it, raise each app's version too. An app's `sw.js` lists the shared files, so they work offline.
- Several Claude sessions work in this repo, each on its own app. Stay in your app's folder. In shared files (`docs/apps.js`, `docs/shared/`, `README.md`, `CLAUDE.md`) change only your own lines, commit files by name, and rebase on `origin/main` before pushing.
- The store page asks for a simple password once per browser (its SHA-256 is `lock` in `docs/apps.js`). It only keeps passers-by out; the apps, downloads and updates don't need it, so never put anything private behind it.
- New version: raise the number and date in `docs/dela/version.json` and update the news text in `docs/apps.js`. The Android app then offers the update.
- The Android signing key is an Actions secret, with a backup on the owner's main PC. Never replace it: new versions could no longer be installed over the old one.
