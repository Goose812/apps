# Review of 0.1: ease of use

*Written by a review agent, 2027-01-02, as it came. Its picture numbers are from a walk of version 0.1.*

**Verdict: CHANGES**

There was no brief, so I judged against my role's questions.

| Question | |
|---|---|
| First screen says what to do | Not met: 16 tap targets |
| One obvious next step | Not met (pictures 40, 171, 185) |
| One name, one place | Not met |
| Where am I, how much is left | Partly: bar only |
| Wrong tap, leaving, two weeks away | Partly: lesson position is saved, the rest isn't |
| One hand | Not met |
| Every task says what it wants | Mostly |

## Findings

**Blockers**

1. **iPhone progress can vanish, and the warning is hidden.** The text "Do this before you start… Safari forgets yours if you stay away for a week" exists only under More → Put it on your phone. On day 1 nothing points there. *Fix:* show installing once, before lesson 1, on uninstalled phones.
2. **The 10 button never gives a lesson.** Lessons are 13–15 min. I ran the session function: day 1 with 10 minutes gives the Köln story plus a video that only plays in Sweden. Later days give review plus a video. This learner has 10–15 minutes on most days. *Fix:* lessons in parts of about 5 minutes.

**Major**

3. **"All done" when it isn't** (185). 20 words wait, but the big button says "All done" and opens a list. Review never gets the big button on any day. *Fix:* the big button does today's work, review included.
4. **The hour is a list, not a session** (182). "60" gives 31 minutes of links. Each one ends at the start page or the next lesson, never back in the plan.
5. **You can't say "I don't know"** in typed tasks. Check on an empty field does nothing and says nothing. *Fix:* a "Show me" button.
6. **No way back inside a lesson.** Tap Next too early on a word card and it's gone. The phone's back button leaves the lesson.
7. **The main button moves and disappears.** It isn't fixed, so it's below the screen on 22, 49 and 108 and cut off on 124. Elsewhere it jumps about 40 px when a link sits under it (35). With the keyboard open it's probably covered (not tested). Typing fields don't get focus by themselves.
8. **One slip counts as wrong.** A choice is final on the first tap, and in review it reschedules the word. No undo.
9. **"Look again at lesson 1" breaks its promise** (170). It says five minutes, restarts all 33 steps, and the red cross stays until you redo the whole check.
10. **Leaving the check or the game loses your place.** Leaving review drops the "once more" tasks. Lessons resume, but the button still says "14 min", and you land mid-topic without a reminder.
11. **Listening tasks can't be skipped** on a bus. Nothing says a second tap plays slower.

**Minor**

12. The progress bar goes *backwards* after a mistake (126→127), never fills, and shows no number or title.
13. Names: "Check" is a button and "The check" a test. Next, Continue and Done do the same thing. "Lessons" opens "Unit 1: Hallo". "Say it in German" means tap tiles or type. "Look" is a theme and "Look at it" a link.
14. Hops look like decoration but open lessons, unlabelled.
15. Translations hide behind tapping the sentence. Only the first screen says so.
16. "Something wrong here?" under every answer sounds as if *you* were wrong, and copies text for "whoever runs this".
17. Five exits after a lesson (40), with leaving smallest and last.
18. "They come back tomorrow" is false after an hour: more than 20 words come due, and only 20 are shown.
19. Answers sit at the top and the button at the bottom, with half an empty screen between.

**For the next walk:** sentence-building marked "after a WRONG answer" shows right answers (52, 86, 145), because `walk.mjs` always builds correctly. Nobody has seen that screen.

**Not checked:** real phones, sound, keyboard, screen reader. I read all the text but looked at 11 of 24 sheets.

---

# If we started over

**One button does today. Everything else is for looking things up.**

## Map

| Screen | For | Reached from |
|---|---|---|
| **Set up** (once) | Install, try the sound | First start |
| **Today** | Start or continue | Opening the app, tab 1 |
| **Player** | Every task: review, lesson, game, test | Today, Course |
| **Part done** | What you can do now; go on or stop | Player |
| **Course** | Units and lessons, done and coming; replay any part; each lesson's story and video | Tab 2 |
| **Words** → **Word** | Search, hear | Tab 3; tapping a word in the player |
| **Settings** | Look, backup, send to a German speaker, about | Gear on Course |

Three tabs at the bottom, hidden in the player. Nothing else has its own screen.

## First screen

- **Day 1:** picture, one line on who and where, "Start", "about 5 min". No review, no empty counters.
- **Day 20:** today's part and the next thing that happens. Review is its first minutes, not a separate choice.
- **After two weeks:** same layout. "Last time: Lina met Jupp." The button starts a 5-minute warm-up with at most 15 old things, then the lesson continues at the *start* of its part. No mention of days missed or words waiting.

```
+---------------------------+
|     [ today's scene ]     |
|                           |
| Lina orders at the bar    |
| Unit 2, lesson 3          |
| part 1 of 3    *  o  o    |
|                           |
| First 3 min of old words, |
| then 5 min of new.        |
|                           |
| +-----------------------+ |
| |       Continue        | |
| +-----------------------+ |
|                           |
|  Today   Course   Words   |
+---------------------------+
```

## A lesson

Three parts of about 5 minutes, 8–10 screens each. Each part ends with something you can say, and is a good place to stop.

```
+---------------------------+
| X   At the bar     4 of 9 |  always
| ====-----                 |
| Build the sentence        |  the task
|                           |
| Tonight I'm drinking beer |  the material
|        [picture]          |
|                           |
| _______________________   |
| [trinke] [ich] [Bier]     |  answers, lower half
| [heute Abend]             |
|                           |
| < Back          Show me   |  always
| +-----------------------+ |
| |         Check         | |  fixed
| +-----------------------+ |
+---------------------------+
```

- **Top:** close, lesson name, "4 of 9". Mistakes don't change the count; they come at the end as "2 to try again".
- **Instruction:** one line, same place, starting with Listen, Read, Choose, Build, Write or Say.
- **Answers:** lower half. A choice only marks it; Check decides.
- **Feedback:** slides up over the answers, just above the button. The button turns into Continue and doesn't move.
- **Show me:** gives the answer, which comes back later. Listening tasks get "Can't listen now" here.
- **Back:** shows earlier screens read-only.
- **Close:** always safe. Says once: "Saved. You'll continue here."
- **Keyboard open:** picture hides; task, field and Check stay visible.

## An hour

No clock to choose. The learner keeps saying yes. **Part done** has two buttons, same places every time:

- **Go on**, naming the next thing and its length: "Next: Jupp gets the bill, 5 min".
- **Stop here**, equally easy to see.

The app picks the order and never gives the same kind twice running:

old words 5 → new part 6 → new part 6 → game with those words 5 → story 6 → new part 6 → listening 5 → new part 6 → retell it in your own words 5 → video or last part 10

After four new parts it stops adding words and uses the ones you have, so tomorrow's review stays under 8 minutes. Videos come last, since they lead out of the app.

An hour needs about four new parts plus game, story and listening. Unit 1 alone can't fill many such evenings, so content has to be planned against this.

## Remove

- 10/20/30/60 and the Anything/Watch/Listen screen
- Review, Köln stories and Crack the word as start page entries (they become things in Today)
- The hop row as buttons. Keep it as a picture of progress.
- "All done", "Nothing today" and every link to an empty page
- "Something wrong here?" under each answer: into a small menu in the player
- Sources under rules: to the lesson's page in Course
- "The check": call it "Unit test", resumable, each miss opening one 3-minute part that clears it

## Pass rules

1. Today has one main button and at most five tap targets, tabs included.
2. From opening the app to the first task: two taps (day 1: four).
3. No button or link leads to an empty page.
4. No session stops before an hour for lack of a next step, if the phase claims an hour of material.
5. No part is over 7 minutes or 10 screens.
6. The main button has the same position on every player screen, fully visible without scrolling at 360×640, also with 130% text.
7. With the keyboard open, task, field and Check are all visible.
8. Every player screen shows lesson name and "n of m"; neither m nor the bar ever goes backwards.
9. Every task has one instruction line, in the same place, starting with one of the six verbs.
10. Every task can be passed without knowing the answer, and every listening task without sound.
11. No single tap on an answer is final.
12. Close and reopen on any screen, also in tests and games: at most one screen is lost.
13. After 14 days away: the first screen names what happened last, and asks for at most 15 old things before something new.
14. Each thing has one name on buttons, titles and lists. Check with a word list.
15. Tap targets are at least 48×48, 8 apart. In the player, all except Close, sound and tappable words sit in the lower 60%.
16. On an uninstalled iPhone, the install advice appears before the first lesson.
17. The walk includes: a wrong answer in every task type, keyboard open, leaving and returning, 14 days later, and a 360×640 screen.
