# Apps: a storefront for small family apps

Read `README.md` for how the project is laid out. This repo is **public**: no names, email addresses, PC paths, keys or real family data in it.

## Where things stand (2026-12-26)

- Live: https://goose812.github.io/apps/ (GitHub Pages serves `docs/` from `main`; a push is live after about a minute).
- First app: **Dela**, cost splitting, modelled on Settle Up's features without the ads. Version 0.4. "Dela" and "Apps" are working names.
- The family has both iPhone and Android. Android: a real app, `dela.apk` in the release `dela`, built by `.github/workflows/android.yml` on every push that touches `docs/dela/` or `native/`. iPhone: Add to Home Screen from Safari (no paid Apple membership).
- Data is stored on each phone only. Groups are not shared yet.

## Next: sharing groups with Firebase

1. The owner creates a Firebase project (no Google Analytics), adds a Web app and pastes the `firebaseConfig`. That text is not secret; service account files and private keys are, and are never pasted or committed.
2. Logins: email and password was suggested (works the same on iPhone and Android). Not decided yet.
3. Firestore with rules so only a group's members can read or change it. The rules are what protects the data, since the config is public.
4. `docs/dela/store.js` is the file to replace. Repeating expenses already get the same id on every phone (`<id>@<date>`), so two phones don't create doubles. Add the Firebase addresses to the Content-Security-Policy in `docs/dela/index.html`, and keep the app working offline.

## How to work here

- Edits to the live site can be published without asking each time. New accounts, services and repos: ask first.
- Low risk, so test lightly: one quick check of what changed, then push. Keep `npm test` passing, since it covers the money logic.
- Look: clean, clear and simple, like the owner's portfolio and Volvo Cars. Large light text, thin lines, black and white, light and dark. Few choices per screen; explanations short.
- New version: raise the number and date in `docs/dela/version.json` and update the news text in `docs/apps.js`. The Android app then offers the update.
- The Android signing key is an Actions secret, with a backup on the owner's main PC. Never replace it: new versions could no longer be installed over the old one.
