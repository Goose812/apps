# 3.4 Starting, installing, no network, brief

What happens around the lessons: the first start, putting the app on the home screen, no network, and a new version.

**How it works now**
- **The first start.** One page, one button: *Begin: The third floor*. On an iPhone in Safari the advice to put the app on the home screen comes first (rule 39), since what you do in Safari doesn't move along. *Begin in the browser* is there for whoever would rather
- **Android.** When the phone offers the home screen, the app says so once after a part, and *Put it on your home screen* stands in Settings. It makes no difference where you begin, since the app and the browser share what's saved
- **No network.** The first time the app is opened it saves itself on the phone, all of it or nothing, and only files that belong together. After that it starts from there, and Settings says so. Videos need the network, and their list says that when there is none
- **A new version.** Fetched quietly while you use the old one, and used the next time you start. The place in a lesson is kept. If the lesson itself has changed, the screen begins again, and the place stays
- **Not thrown away.** After the first part of a lesson, the browser is asked to keep what's saved even when the phone is full
- **The first version of the course (0.1).** Its progress isn't carried over: it counted words in another way, and this course begins elsewhere. The first page says so, and touches nothing of the old one

**Where**
- `german/check/offline.mjs` writes `docs/german/next/sw.js`. Its version is made from the files, so nobody has to remember to raise a number, and `npm test` refuses an old one
- `node german/review/offline.mjs` goes through it in a browser: the first version used before, saved, network off, a lesson begun, an update in the middle of a lesson

**Done when**
1. Rule 39
2. It works with the network off after the first lesson has been opened
3. The app says what it does with old progress

**Can't be checked here:** a real iPhone. It's number 11 on [TO-TEST](../../TO-TEST.md).
