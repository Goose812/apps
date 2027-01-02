# Review of 0.1: games

*Written by a review agent, 2027-01-02, as it came. Its picture numbers are from a walk of version 0.1.*

**CHANGES.** Reviewer 6, Games. No brief, so no pass rules to go through. There are no streaks, points, lives or clocks, and that's right.

Best part: 2.10, 3.10 and 4.11, where you understand something and then smile. That's three in an hour.

## Findings

**1. Major. You mostly press Next.** 79 of the 125 lesson steps (63%) are cards, rules or texts. Lesson 4 opens with nine in a row (115-124), lesson 2 with eight (41-49). No choice, no surprise. *Fix:* guess first; the card comes afterwards, as the answer.

**2. Major. Review can be won by shape.** Pictures 173-175: *der Apfel* → "äpple · apple", *ist* → "är · is", *hallo* → "hej · hello". Every word's first review is this kind, up to 20 in a row, and a right tap counts as remembered. *Fix:* never ask related words by meaning. Hear them, write them, use them.

**3. Major. Building doesn't test the rule.** 2.1, 2.2, 2.4 and k.5 also accept *Ich trinke heute Tee* and the like. Correct German, but then you never put the verb before *ich*, which is what lesson 2 is for. 2.1 and 2.2 have no wrong tiles either. *Fix:* lock *Heute* in first place.

**4. Major. Crack the word is a spelling quiz.** The sound shift is a great toy, but:
- One letter off, and the app prints the answer, then asks you to try again: *Weche* → "Almost. Look at the spelling of *Woche*" (`judge` in `core.js`). The same happens in other writing tasks.
- *Skiff* has p → ff right, and hears only "Not quite". The rule can't give you the vowels in *Woche* or *Tür*.
- The start page (180) gives away seven of the 38 answers.
- Nothing gets harder: eight random words a round, 38 in all. Words you got right aren't remembered, so they return.
- "None of these are in the lessons" is untrue: *Schiff, machen, offen, Zunge, Tag*.

**5. Major. The hands do little.** The 46 lesson tasks: 19 single taps, 11 tile rows, 16 with the keyboard. Nothing on the screen changes because of what you said. 14 of 65 words have a picture.

**6. Major. The best scene is only for reading.** At the bar (108), Jupp asks Lina things you have just learnt to answer. You scroll. Your own turn (112) accepts anything, and nobody reacts. *Fix:* you sit on the barstool.

**7. Minor. Retries test memory of the screen.** Same question, same choices (113, 150). Use another sentence.

*Not checked:* sound, feel in the hand, real time per round.

## If we started over

### What makes ten seconds fun

Something to find out, and your answer changes the picture:

1. **Guess first.** A drawn bar. *Das Bier ist gut. Der Kaffee ist nicht gut.* What should Jupp order? Then the card for *nicht*.
2. **Do what you hear.** "Der Hund ist müde." Drag the right animal to bed.
3. **Your turn.** Jupp asks, you build the answer, he reacts. *Düsseldorf* gets you *Tschüss*.
4. **Move one thing.** *Ich trinke heute Tee.* Pull *heute* to the front and repair the rest.
5. **One is a lie.** One picture, three sentences. Find the false one, make it true.
6. **Eavesdrop.** Four lines, sound only. How many beers?
7. **Send it.** Write one line to Lina. She answers.

### Games, best first

**1. The press.** Set words in a printing press and pull the handle. A right sentence comes out as a woodcut: *Heute trinkt der Hund Bier* prints exactly that. A mistake jams it, and the stuck word shows.
- *Only with German:* the sentence makes the picture.
- *Harder:* riddles in German ("Wer ist nicht müde?"), other starts, later cases.
- *Again:* silly prints to discover and keep on a wall.
- *Cost:* medium. A table of allowed sentences, about 8 figures and 10 things in layers. Needs *er trinkt*, which unit 1 doesn't teach.

**2. Who lives where?** A Köln house cut open. *Lina wohnt oben. Jupp wohnt nicht unten. Der Hund wohnt bei Jupp.* Drag everyone home.
- *Only with German:* the clues are all you get.
- *Harder:* more floors, more *nicht*, spoken clues, later *über* and *neben*.
- *Again:* new houses every time, each with exactly one answer.
- *Cost:* low to medium. A small solver, one house, the same figures.

**3. The Köbes.** You carry the tray. Guests order aloud; give each the right glass. If it's wrong they say so, in German.
- *Only with German:* no order is shown as a picture.
- *Harder:* more guests, numbers, *auch*, people changing their minds.
- *Again:* guests with habits, and pencil marks on a beer mat.
- *Cost:* medium to high, mostly sound clips. Start with *zwei Bier*; *einen Kaffee* needs the accusative.

**4. Nine on the table.** Sort nine nouns into *der, die, das*. You're told only "two are wrong". Find them.
- *Only with German:* you weigh clues: *ett*, *-e*, memory.
- *Harder:* words that break the clues.
- *Again:* your own shaky words.
- *Cost:* low.

**5. Crack the word, rebuilt.** Wooden letters. Tap *p*, choose what it became; the vowels settle by themselves. Then backwards: what does this German sign mean?
- *Only with German:* you need the shifts, not the spelling.
- *Harder:* two shifts in a word, then words that never changed.
- *Again:* about 120 words in sets, and it remembers what you've cracked.
- *Cost:* low, plus checking the words.

Build 2 first: it needs little new, and 1 uses its drawings again. Two good games beat six thin ones.

### The planned games

- **Crack the word:** keep, as 5.
- **Three boxes:** a flash card. Make it 4.
- **Word train:** the build task with wheels. The press does it better.
- **False friend:** yes or no is half luck. Lesson task.
- **Sharp ears:** useful, but a drill. Lesson task, with real people's voices.
- **Long words:** the best one planned. Save it for A2 and draw what people build, *Hundebier* included.

### Pass rules

Lessons:
1. At most 2 steps in a row without a task, at most 30% in all.
2. At least 5 kinds of task, never one kind three times in a row.
3. Every new word is used within 3 steps.
4. At most a third of the tasks are one tap among choices.
5. No right answer looks like its question, and no hint prints the answer.
6. A task for a rule can't be solved without the rule.
7. In at least 2 tasks a picture or person reacts to your answer.
8. Mistakes come back with another sentence.

Games:

9. With the German covered, guessing wins at most 1 round in 10.
10. You play within 10 seconds, with no page of rules and no answers given away.
11. A round takes 2-4 minutes and can be left at any time.
12. At least 3 levels. Each adds German, not speed.
13. Ten rounds without the same puzzle twice.
14. Every miss says why, and the word goes into review.
15. No points, lives or streaks. A clock only if you switch it on.
16. At the end there is something to look at or laugh at, not just "6 of 8".
