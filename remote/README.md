# Remote

An Android app that answers "what can my phone actually do?" and then lets you do it. No account, no ads, no internet permission.

| Part | What it does |
|------|--------------|
| **Remotes** | A remote for TVs, amplifiers, soundbars, projectors and LED lamps, for phones with an infrared transmitter. Pick a brand, try codes one at a time, save the one that works. |
| **NFC tags** | Shows in plain words what a tag or card is. Writes a link, a text or Wi-Fi details, asks before replacing anything, and reads the tag again before it says "done". |
| **My phone** | What is built in, what it is good for, and a test where one is possible. |

## What the app may claim

The reason for this app is that others don't say whether anything works. So:

- "The phone reports it", "Tested and works", "Unknown until you try" and "Can't be checked" are kept apart (`phone/Features.kt`, `Sure`). Only a sign counts as tested: a value that changed, a tag that was read, or a person who said yes.
- The drawings in the tests (`screens/Draw.kt`) show what the sensor says, evened out a little, with the plain value below. Their sums are in `phone/Sums.kt` and have tests. The compass says so when it is unsure or when something magnetic is near, and heights are "about".
- Infrared only goes one way. The remote says "Sent", never "Done", and asks "Did the TV react?" when looking for a code.
- No copying of bank cards, door tags or keys, and nothing that gets around a lock. The app asks a card if it is a bank card or passport and reads nothing else from it.
- Air conditioners are left out: they send their whole state with every press, and half done would be worse than nothing.

## Codes

`app/src/main/assets/codes.txt` has 116 remotes from about 70 brands, and 12 for LED lamps. `tools/pack.py` makes it, and says at the top how to run it again.

| Source | Licence | Used |
|--------|---------|------|
| [Flipper-IRDB](https://github.com/Lucaslhm/Flipper-IRDB) | CC0 1.0 | Only the files added after the licence came (August 2025). Its README says that older ones are not covered. |
| [SmartIR](https://github.com/smartHomeHub/SmartIR) and [a fork of it](https://github.com/litinoveweedle/SmartIR) | MIT | Its media players |
| [infrared-protocols](https://github.com/home-assistant-libs/infrared-protocols) | MIT | Sony, LG, Samsung, Philips, Sharp, Vizio, Croma, BenQ, NAD, and all the lamps |

Not used, on purpose: `flipperdevices/IRDB` says MIT, but most of it was taken out of Xiaomi's own remote app. Because of this Hisense TVs are missing. "Try every code" helps with brands that aren't in the list, since many share codes.

LED lamps and strips have no brand worth asking for, so their remotes go by the number of buttons (`LAMPS` in `pack.py`, `screens/Lamps.kt`). Good to know:

- Several switch off with the same signal, so after "try every code" the app asks how many buttons the remote had.
- The 24, 44, 40 and 21 button codes were compared with WLED's list and are the same. WLED also knows a black 40 button remote, whose effect buttons mean other things.
- Four buttons of an underwater lamp are left out: the source says they can lock the lamp until its battery is turned around.
- Smart lamps (Hue, IKEA) and remotes with a touch ring mostly use radio, which a phone can't send.

A code is stored as protocol and number (`sony12:95`), and `ir/Signal.kt` builds the pulses. The few remotes that follow no known protocol are stored as pulses. A saved remote keeps its own copy of the codes.

`SignalTest.kt` builds every kind of signal and compares it with recordings of real remotes (`captures.txt`), and with codes that are the same in every published list.

## Install and build

Download `remote.apk` from the store page or the release `remote`. The app can't look for new versions itself.

Built like Media: see `../media/README.md`. `.github/workflows/remote.yml` tests, builds and signs on every push to `main` that touches this folder. New version: raise the number and date in `../docs/remote/version.json`.

To see the screens, push to the branch `remote-try`, or run `gh workflow run remote.yml -f try=true`. The pictures are the artifact `screens`. An emulator has no infrared or NFC, so the debug build pretends to (`Demo.kt`): the pictures show how it looks, not that it works.

Colours, fonts and sizes in `ui/Theme.kt` are a copy of `../docs/shared/design.css`. Change them there first, then here.

## Not tried yet

The infrared remote works with a real TV (an old Sony). Not tried on a real phone: lamps, NFC and the sensor drawings.
