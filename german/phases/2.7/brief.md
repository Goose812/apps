# 2.7 One game: the doorbells, brief

The design is [games.md](../1.4/games.md), part A. Three levels can be played in the trial.

**Gets made**
- [bells.js](../../../docs/german/next/bells.js): makes the houses, knows who lives where, and answers questions. It has no screens in it, so a script can play it
- [game.js](../../../docs/german/next/game.js): the screens. [bells.mjs](../../draw/bells.mjs): eight neighbours, windows, shutters, roof and street
- Level 1, *They tell you*: three houses. They say where they live, or where they don't
- Level 2, *You ask*: one house in the evening. Four shutters, notes in English, five questions that you write in German yourself
- Level 3, *You only hear them*: two houses, sound only, and they talk about each other

**Decided, with the reason**
- **Level 1 comes after lesson 3, level 2 after lesson 6, level 3 after lesson 8.** *Oben* comes in lesson 4 and *unten* in lesson 7, so both are explained before the first house. The first game used to come after lesson 2, before *nicht*. Köln comes there now
- The floors are painted on the wall in German in the very first house of level 1, and in level 2. After that you have to know the words
- The notes in level 2 are in English. In German you could copy the answer into a question
- A question that is true of all four costs nothing
- You can ring twice in the first house, after moving a plate. In the evening you can ring once from the second house on, and one of the four won't answer a sentence you have used before
- The evenings are dealt from 96, chosen so that asking in the same order every time wins 75 to 83 of 100
- With four floors, one of them always says it straight out. Without that there is never only one answer
- What is missed goes into review. Nothing is counted in points, and there is no clock. A clock that you turn on yourself can come in 4.4

**Doesn't get made:** real voices (3.4), levels 4 and on (from unit 3), review of the words in other lessons than the first.

**Done when**
1. Rules 25 to 29
2. `node german/check/bells.mjs` finds nothing: every house has one answer, no line can be left out, and each of about 140 questions gets the answer it should. It also counts what blind play wins
3. `node german/review/game.mjs <folder> <width> <height> level=1|2|3 [lose] [silent] [dark] [130]` plays each level without errors
4. The same house doesn't come back within ten rounds

**One question each**
- Games: what do you decide, and which trick wins without German?
- Teaching: what has somebody practised after ten minutes? Is the help right after a mistake?
- German: would four Germans in a house answer like that? Which right question is refused?
- Learner: did you want one more house?
