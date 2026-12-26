# Apps

A storefront for small self-made apps, meant for GitHub Pages. Plain HTML, CSS and JavaScript, no build step.

- `docs/` is the whole site (GitHub Pages can serve this folder as it is)
  - `index.html`, `apps.js`: the storefront. A new app is one more entry in `apps.js` and a folder of its own.
  - `dela/`: the cost splitting app. `core.js` money logic, `app.js` screens, `text.js` Swedish and English, `store.js` storage (this device only for now; the file to replace when Firebase comes in).
- `native/`: turns Dela into an Android app (Capacitor). GitHub Actions builds it on every push that touches the app and puts `dela.apk` in the release `dela`. Raise the number in `docs/dela/version.json` for a new version; the app then offers it. The signing key is kept outside the repo and as an Actions secret.
- `tests/`: `npm test` checks the money logic. `node tests/dela.e2e.mjs` clicks through everything in Chrome, and makes `screenshots/` and the storefront's pictures.
- `make_icons.py`: draws the app icons.

Look at it locally: `python -m http.server 4180 --bind 127.0.0.1 --directory docs`, then open http://localhost:4180

"Dela" and "Apps" are working names. Exchange rates come from api.frankfurter.dev (European Central Bank); only the currencies and date are sent.
