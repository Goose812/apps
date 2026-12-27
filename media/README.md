# Media

An Android app for everything you would otherwise do on a random website: gallery, file browser, photo and video editor, PDF tools, conversions, compression and a locked folder. No account, no network, no AI. The app does not ask for internet permission, so it cannot send anything anywhere.

Works on Android 11 and later. The look is inspired by volvocars.com: white surfaces, black pill buttons, thin lines, large plain headlines.

## What it does

| Area | Simple | Advanced |
|------|--------|----------|
| **Photos** | Crop, straighten, looks, light, colour, heal, draw, text, hide | Curves, colour mixer, colour wheels, LUT files, masks, layers with blend modes, clone, histogram |
| **Video** | Trim, crop, looks, speed, sound, save a frame, GIF | Projects: timeline with several tracks, transitions, titles, music, picture in picture, a grade per clip |
| **PDF** | Read, search, mark, sign, fill in forms | Merge, split, reorder, rotate, add text, redact, password, shrink, images to PDF and back |
| **Files** | Browse, search, copy, move, rename, ZIP, trash | Read Word, Excel, PowerPoint, text and code |
| **Convert** | JPG, PNG, WebP, HEIC, H.264, HEVC, AV1, GIF, M4A, WAV | Aim for a quality or a file size, many files at once |
| **Share** | Pick Discord, Messenger, WhatsApp, email... and the file is compressed to fit that app's limit | The limits can be changed in Settings |
| **Locked folder** | Password, fingerprint | AES-256, encrypted backup file |

The original is never changed unless you choose to replace it, and then it goes to Android's trash for 30 days.

## Install

Download `media.apk` from the store page or the release `media`, and open it on the phone. The app has no internet access, so it cannot tell when there is a new version: look at the store page.

The app asks for access to all files the first time. It needs it to be a file manager and to work with documents.

## Build

Needs JDK 21 and an Android SDK with platform 36. Put the path to the SDK in `local.properties` (`sdk.dir=...`).

```
./gradlew assembleRelease          # the app
./gradlew testDebugUnitTest        # tests on the computer
./gradlew assembleDebug assembleDebugAndroidTest && ./test-device.sh   # tests on a phone or emulator
```

GitHub Actions (`.github/workflows/media.yml`) tests, builds and signs on every push that touches this folder, and puts `media.apk` in the release `media`. The key is an Actions secret. A build on your own computer is signed with the debug key and cannot be installed over the released app. Uninstalling the app deletes the locked folder.

New version: raise the number and date in `../docs/media/version.json`.

## Look

The colours, fonts, corners and sizes in `ui/Theme.kt` are a copy of `../docs/shared/design.css`, with the same names, and `ui/Kit.kt` draws the buttons, fields, chips and tabs from them. When the CSS changes, change those two by hand. The fonts in `res/font/` are the ones in `../docs/shared/fonts/`, unpacked from woff2 to ttf; their licences (OFL) are in `assets/licences/`.

## How it is built

- Kotlin, Jetpack Compose, Media3 (video), PdfBox-Android (PDF), Coil (thumbnails). No server, no analytics.
- `engine/` does the work and knows nothing about the screens. `screens/` and `ui/` are the interface. `data/` finds files and stores settings.
- One shader (`engine/Develop.kt`, `DevelopGl.kt`) does all grading: photos, clips and adjustment layers. A look is the same on a photo and in a film.
- Projects are JSON files in the app's storage. They point to the clips and never copy them.

## Findings

- **Media3 1.11 cannot preview several picture tracks.** Its combined preview froze at the first change of clip with every setting tried, though a single track always played through. `engine/Preview.kt` therefore runs one player per track, stacks them as layers and makes whichever is ahead wait. They stayed within about 75 ms of each other on the emulator. Gaps are filled with a see-through picture (`Timeline.hole`), because Media3's own filler is black and hid the tracks below.
- **A Media3 player that closed its old decoder too late never recovers**, even with new content: it takes the new clip but never starts. `Preview.load` exchanges such a player for a new one.
- **Media3 only copies a trimmed video if nothing asks for encoding.** Tone mapping (even for a clip that is not HDR) and a requested bitrate both count as asking, and then the whole clip is silently encoded again. `Video.trim` leaves the first out and hides the second; the `plainTrim` test checks that the copy really happened.
- **Two HEIC pictures read or written at the same time can come out mixed up, without any error** (Android 16 emulator, not yet checked on a phone). They share the video decoder, one of them starts over halfway, and the rest of the picture is filled with its first tiles. The viewer and "Save" disturbed each other like this, and the damaged picture was saved. `Images.sure` therefore reads one at a time, compares readings and looks for a repeated first tile, and every HEIC the app writes is compared with its source.
- **Exports failed at random when a track began with a silent clip.** Two of three exports of the same project crashed inside Media3's loader. Keeping the sound in a track of its own fixed it (`Timeline.tracks`), and `projectExportsEveryMix` exports that case six times.
- Redrawing a paused frame when a slider moves needs `experimentalSetEnableReplayableCache(true)` on `CompositionPlayer`. ExoPlayer has no such switch, so the simple editor seeks 1 ms instead.

## Limits

- So far tested only on an Android 16 emulator, not on a real phone. Hardware video encoding, fingerprint and speed remain to be tried.
- No MP3 encoding, because Android has no encoder for it: sound is saved as M4A or WAV. MP3 files can be opened.
- "Edit text" in a PDF covers the old text and writes on top. The old text can still be found in the file. Use Redact to remove it.
- Old `.doc`, `.xls` and `.ppt` files are not read. Only ZIP archives can be unpacked.
- RAW files other than DNG depend on what the phone can decode. Photos are edited at up to about 50 megapixels.
- Volume above 100 % is heard in the saved video, not in the preview.
- The sharing limits were looked up in December 2026 and sources disagree on some of them, WhatsApp and Messenger in particular. Change them in Settings if a file is refused.
