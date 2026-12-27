# Apps

A storefront for small self-made apps, meant for GitHub Pages. Plain HTML, CSS and JavaScript, no build step.

- `docs/` is the whole site (GitHub Pages can serve this folder as it is)
  - `index.html`, `apps.js`: the storefront. A new app is one more entry in `apps.js` and a folder of its own.
  - `shared/`: the look of every app, in one place: colours, type, buttons, fields, lists and light or dark. Change `design.css` and all of them follow. The fonts are free to use (OFL, licences beside them).
  - `dela/`: Split, the cost splitting app. `core.js` money logic and merging, `app.js` screens, `text.js` English and Swedish, `store.js` the phone's own copy, `share.js` shared groups, `config.js` which Firebase project, `firebase.js` Firebase's own code (packed, don't edit).
  - `plants/`: Plants, a plant book, in English, Swedish and German. `care.js` the care cards and their sources, `core.js` searching and backups, `sources.js` what is fetched from iNaturalist, GBIF and Wikipedia, and photos identified by Pl@ntNet (`plantnet-key.txt` is its key, public on purpose), `store.js` plants and photos on the phone, `app.js` screens, `text.js` the words. Installed from the browser, so it has no Android build.
  - `media/`: only the version number and icon of Media, which has no web version.
  - `remote/`: the same for Remote.
  - `live/`: Live, weather, northern lights, alerts, a live map, tonight's sky and electricity prices. `sources.js` lists where everything comes from, `core.js` reads the answers and does the sums, `topics/` has one file for each part of the first screen, `feed.js` fetches and remembers, `map.js` draws the maps from `map.json`. A new source is an entry in `sources.js` and its host in `index.html`; a new part is a file in `topics/` and its name in `app.js`. What the big map can show is one file each in `layers/`, listed in `topics/map.js`. `astro.js` works out the moon, the space station and meteor showers.
  - `travel/`: Travel, buses, trains and boats from Transitous, and links onward for tickets and flights. `core.js` reads the answers and makes the links, `airports.js` the airports (from OurAirports, public domain), `app.js` screens, `text.js` English and Swedish. A web app only. It has no prices: no company gives them out for free. This folder is open source (MIT, see its `LICENSE`), which Transitous asks for.
- `media/`: Media, a gallery and editor for photos, videos and PDFs. An ordinary Android app in Kotlin with its own `README.md`. GitHub Actions builds it on every push that touches it and puts `media.apk` in the release `media`. Raise the number in `docs/media/version.json` for a new version.
- `remote/`: Remote, what the phone can do, an infrared remote and NFC tags. An Android app in Kotlin like Media, with its own `README.md`, workflow (`remote.yml`) and release `remote`. Raise the number in `docs/remote/version.json` for a new version.
- `firebase/`: who can see what (`firestore.rules`) and its tests. `npm install`, then `npm test` (needs Java 21) tries the rules and two phones sharing a group. `npm run sdk` packs a new `docs/dela/firebase.js`.
- `native/`: turns Split into an Android app (Capacitor). GitHub Actions builds it on every push that touches the app and puts `split.apk` in the release `dela`. Raise the number in `docs/dela/version.json` for a new version; the app then offers it. The signing key is kept outside the repo and as an Actions secret.
- `native/` also makes Live's Android app, from `live.config.json` with its own workflow (`live.yml`), into the release `live`. It uses the same signing key. `native/live/` holds what only that app has: notifications about alerts, the widget and the compass (`docs/live/phone.js` is the page's side). `Rules.java` repeats some rules from `docs/live/core.js`, and the build fails if the two disagree. To try a change without publishing it, push another branch and run `gh workflow run live.yml --ref <branch> -f try=true`.
- `tests/`: `npm test` checks the money logic and Plants' care cards. `node tests/dela.e2e.mjs` clicks through everything in Chrome, and makes `screenshots/`. `node tests/plants.e2e.mjs` does the same for Plants.
  `node tests/live.e2e.mjs` does the same for Live, with the saved answers in `tests/live/`.
- `make_icons.py`: draws the app icons. `make_map.py`: makes Live's map from Natural Earth's files. `make_bathing.py`: makes its list of bathing places; run it before each summer.

Look at it locally: `python -m http.server 4180 --bind 127.0.0.1 --directory docs`, then open http://localhost:4180

Split was called Dela before version 0.5, and some folders and files keep that name so installed apps go on working. Exchange rates come from api.frankfurter.dev (European Central Bank); only the currencies and date are sent.
