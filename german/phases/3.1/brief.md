# 3.1 The lesson player, brief

Everything that carries you through a lesson, whatever the lesson says. It's the same for the review, practice, listening and Köln.

**What there is**
- A part has at most 10 screens. Each says where you are, "4 of 9", and never counts backwards (rules 32, 33)
- What went wrong comes back after the other tasks and before the end, as "Again: 1 of 2", and where there is one with another sentence
- Close the app on any screen, and the same screen is there when you open it: what you wrote, chose and built, and what you were told
- "4 of 9" is also a button: it shows the screens before, as you left them. You can read and listen there, and nothing counts. One tap leads back to now
- A German line says what it means when you tap it, in the words you have met. Not while you choose an answer, since it would give one away
- *Show me* in every task, *Can't listen now* and *Can't talk now* where they fit, and no answer counts by one tap (rule 36)
- Open in two places at once, in the browser and on the home screen: the one you come back to takes over from the other
- A lesson that has changed since: you keep your place, and the screen begins anew
- A damaged save costs what is damaged and nothing else. If the browser can't save at all, the first page says so
- *Save a copy* and *Open a saved copy*. A file that isn't a copy changes nothing

**Done when** rules 32, 33 and 36, and closing on every screen of the lesson brings the same one back. Tests for all of it.

**How to try it**
- `node german/review/next.mjs <folder> close voice`, and with `wrong`, `twice`, `deaf`, `look`, `130`. `look` looks back from every screen
- `node german/review/places.mjs`: damaged saves, the phone's back button, two places, a browser that doesn't save
- `node german/review/tap.mjs <your name> …` by hand
- `tests/german-state.test.js`, `tests/german-next.test.js`

**Not here:** whether answers are judged right (3.2), what the review asks when (3.3), installing and no network (3.4), sound (3.5).
