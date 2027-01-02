# 2.1 The map, brief

**Gets made**
- [map.mjs](map.mjs): every screen once, with its name, what it's for, what is on it, and where each button leads
- [map.md](map.md): the same to read, written by a script
- [today.js](../../../docs/german/next/today.js): what the main button says. It is the app's own code, and the only place that decides it
- [days.md](days.md): twenty-four made-up people who press that button for months, written by `node german/check/today.mjs`

**Doesn't get made:** how anything looks (2.3, 2.4), or what happens inside a task ([lesson.md](../1.4/lesson.md)). The grey screens come in 2.2.

**Done when**
1. `node german/check/map.mjs german/phases/2.1/map.mjs` finds nothing. It checks that Start has one main button and at most six things to tap, that the first task is two taps away (four the very first time), that every button leads somewhere, that you can get back from everywhere, and that every name and every button is in [WRITING.md](../../WRITING.md)
2. Each screen has a reason not to be part of another
3. Everything the owner asked for has a place
4. `node german/check/today.mjs` finds no day that goes wrong: no empty button, nothing twice in a row, review first, at most two lessons with new words (three in an hour you asked for), nothing new when more than twenty wait (but one lesson in a long evening, up to thirty or forty waiting), nothing between two parts of a lesson or a test, every length you can ask for, at most two rounds of the game, no test on the day of the last lesson, the game, something to listen to and Köln in every unit, everything from the test practised, and an hour that is an hour (half of one when a lot came back: then it says how much is left, for a video)
5. The errands in the map read well when you follow the buttons

**Decided here**
- **One button for what's next.** It always says what and how long. You never have to choose to get going, and everything else is there if you want to
- **It offers a part, not a lesson:** *part 1 of 3, 5 min*. The time is true also on a day when that is all you have, and after it comes the same button for part 2
- **The end of something isn't a page.** It takes the place of the last task
- **The time is a question you can ask,** on a page of its own, and not something the app asks each day
- **Nothing is locked** except what would spoil the story: a lesson you haven't got to shows only its name. The first lesson in the next unit can be opened at any time, with a warning about what you'd miss
- **Two lessons with new words a day,** then the button suggests something without, once, and after that *Stop here*. You can go on all the same
- **The fun parts come by themselves.** Between two lessons the button offers something to hear, a round of the game or the piece about Köln, each once, with the lesson beside it. Also when you've said how long you have
- **Five minutes a day is a course too.** After three short days review takes at most five things, so that there is time for a part. It takes about a year
- **A long evening always has something new in it,** unless more than forty things wait, and also when the unit ends in the middle of it: then the next one begins, and the test waits until tomorrow
- **The test has three parts of three minutes,** as a lesson has, and they needn't be done on one day
- **What you open yourself never moves the button.** Except when you jump to another unit, and then *Go back to lesson …* takes you back
- **What has begun is finished first.** No game between two parts of a lesson on the same evening
- **The plan is kept.** Once you've said how long you have, the button follows that until the time is used or it's four in the morning

**Questions**
- Ease of use: follow the errands, tap by tap. Where do you hesitate? What could go away? Is there anything you'd look for and not find?
- Teaching: read days.md. Does the button suggest the right thing each time?
- Words: are the names and buttons plain, and does each thing have only one name?
