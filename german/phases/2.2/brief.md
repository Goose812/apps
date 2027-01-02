# 2.2 In grey, brief

**Gets made**
- [docs/german/next/](../../../docs/german/next/): every screen on [the map](../2.1/map.md) as plain grey pages. A grey box says what each picture will show
- Lesson 1 works from the first start to its end, with all its texts. So do its first review, *Listen, the kitchen without you*, *Köln, is the Dom finished?*, the practice on *bin* and *bist*, *Three sentences*, *Words and rules*, the shelf and the videos
- Everything else says that it comes later, and has *Pretend it's done*. So you can see what the app says after three lessons, after the test, or after two weeks
- In *Settings*, in a box of its own: *One day later*, *Two weeks later*, *Begin from nothing*. That box is only in the trial
- All ten kinds of task. *Find the lie* is new, with words from lesson 1

**Doesn't get made:** the look (2.3, 2.4), the voices (2.5), the finish of each kind of task (2.6), and the doorbells (2.7).

**How to try it without a phone:** `node german/review/tap.mjs robin "start over" "Begin" "Next"` opens it in a hidden browser, taps, and prints each screen. The next call with the same name goes on from there. What it can do stands at the top of [tap.mjs](../../review/tap.mjs).

**Done when**
1. A new learner finds each of these at the first try: go on with the lesson, stop halfway and continue, find a lesson you've done, find the word for thanks, and watch something in 30 minutes
2. Somebody who knows games has played each of the ten kinds, and can say what you decide in it
3. Rules 31 to 36 hold at 360×640, also with 130% text and with the keyboard open. `node german/review/next.mjs <folder> [wrong] [twice] [130] [voice]` walks through lesson 1 and measures
4. The button says what today.js says, everywhere
