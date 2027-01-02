# Review of 0.1: teaching

*Written by a review agent, 2027-01-02, as it came. Its picture numbers are from a walk of version 0.1.*

**CHANGES.** There was no brief, so there are no pass rules to go through. Unit 1 has correct bridges and some good explanations. It is built as a word list with quiz questions in between, and not as lessons.

"L3" means lesson 3. Research marked (m) is from memory and was not looked up for this review.

## Findings

**Major 1. More than half of every lesson is showing cards.**
- Where: 65 of 125 lesson steps are word cards. L1 and L3 have seven in a row (pictures 24–30 and 92–98). L4 opens with nine steps before the first question.
- Why: reading "ja, yes, ja" and tapping Next is not learning. Each card also enters review as if it had been answered "Good" (`newCard` in core.js).
- Do: show a word inside a sentence in a scene, then ask for it within a few steps.

**Major 2. Many words are shown and dropped.**
- Where: 11 of 65 never return in the unit: *Apfel, Pfeffer, zehn, guten Tag, er, sie, Deutschland, ja, nein, Mann, Frau*. Eight more return once. *Er/sie ist* gets a rule, and no task asks for it.
- Do: cut the word or use it.

**Major 3. Review will collapse, and the app hides it.**
- Where: I ran the app's own scheduler with one lesson a day, 12% wrong and the limit of 20. At 16 new cards a day, about what unit 1 averages, 371 are overdue after 30 days. Without the limit it is about 48 reviews a day, roughly 14 minutes, so no time is left for lessons.
- Doing the unit in one evening makes 76 cards due at once. Each lesson still ends with "Tomorrow's review is about 6 min", because the number stops at 20 (pictures 40, 74, 114, 151).
- Do: fewer new words, lessons without new words, and an honest number.

**Major 4. The wrong things get the time.**
- The plan says new things get the most. Verb second, which the learner has from Swedish, gets a whole lesson.
- The *-e/-st* endings are labelled New. They get one table, one three-way choice (3.4), and tiles with the wrong ending next to the right one. No *du* form is typed before the check.
- Do: verb second in two minutes, then only mixed in. Endings in every lesson.

**Major 5. Little listening, and never to a conversation.**
- Where: 11 of 46 lesson tasks need the ear (24%), and 1 of 13 in the check. The longest is three short sentences. The only dialogue (picture 108) is printed in full, so nobody has to listen. It is step 92 of the unit.
- Why: in family talk, listening comes first.
- Do: open each lesson with a scene you hear before you read it.

**Major 6. Hardly any sentences of your own.**
- Where: L1 has no typed sentence. The whole unit has five, two of which repair a given sentence. There is one free task per lesson, always last, and nothing checks or returns it. Nearly everything else is Swedish turned into German word by word.
- Do: a question from a person that needs a true answer about you, at least twice per lesson.

**Major 7. The check proves little.**
- "Say hello, goodbye, please and thank you" is ticked by two choices of three. Guessing passes 1 time in 9, and nothing is said. *Der/die/das* is two boxes and one tile sentence.
- It comes minutes after L4, and the ticks are then permanent unless you redo it.
- Do: see (c), rule 12.

**Major 8. The words don't fit the goal.**
- The learner can say *Der Brief ist nicht hier* and has *Pfeffer*. They can't say *Wie geht's? Ich lerne Deutsch. Noch mal, bitte. Ich verstehe nicht.*
- "Das Haus ist gut" and "Das Bett ist gut" are filler.

**Major 9. The plan (part 3) has the grammar of a textbook.**
- Unit 2 is family, but *mein/dein* appears nowhere in the plan.
- "How are you" waits for unit 10, the past for unit 9, and *war/hatte* for unit 14 (A2). Yet "what did you do at the weekend" is what families ask.
- Gender as one unit (3) is wrong. It should be collected with every noun from day one.
- Right: cases in small steps, adjective endings after cases, *du* first, perfect before preterite.

**Minor**
- The first review of every word is multiple choice, and the Swedish often gives it away (*der Apfel*: brev, bord, äpple, sol).
- The pronunciation table (picture 22) has twelve rows and no sound.
- L3 introduces *wie, wo, woher* in a row. Similar words learnt together tend to get mixed up (Tinkham, Waring (m); later results vary).
- Picture 110: a wrong answer gives "He isn't going anywhere" and never the real reason. The question tests Köln gossip, not German.

**Not checked:** the sound, speaking, and how it feels over weeks.

## If we started over

### (a) Keep and drop

**Keep:** the three-language comparison and its labels, reasons for likely mistakes, accepting other right answers, guessing before being told (*Crack the word*, as a game), wrong tasks returning at the end, *der* as part of the noun, Lina and Jupp, the Köln story.

**Drop:** rows of word cards, lessons named after grammar, the twelve-row sound table, percentages about *en/ett* as a lesson (one line is enough), filler sentences, ticks from multiple choice.

### (b) How a lesson is built

**12–14 minutes, one goal you could use tonight**

| Min | Step |
|---|---|
| 0–2 | Warm up: 6–8 due items, as sentences from earlier scenes |
| 2–4 | Scene, 4–8 lines, **sound only**. One question: what do they want? |
| 4–6 | Again with text. Tap what you don't know. 6–8 new words or phrases, each asked within 3 steps |
| 6–7 | Notice, then the rule: one, at most 40 words, with the bridge |
| 7–10 | 8–10 tasks, from choosing to typing, mixed with last lesson's rule |
| 10–12 | Your turn: someone in the scene asks you, and you answer truthfully, twice. Then say it aloud |
| 12–13 | Hear the scene again without text. What you can say now, and tomorrow's real review time |

**An hour**

| Min | |
|---|---|
| 0–13 | Lesson |
| 13–20 | Köln story or long listening, no new words to learn |
| 20–33 | Lesson |
| 33–39 | Game with both lessons' words |
| 39–50 | Lesson **without** new words: the same words in a new situation |
| 50–57 | Video with one task to listen for |
| 57–60 | Say or write five sentences about yourself |

That gives about 16 new words, and the story never stands still.

### (c) Pass rules a script can count

| # | Rule | Rests on |
|---|---|---|
| 1 | At most 8 new words or phrases to produce per lesson, plus at most 4 near-identical ones only to recognise | Judgement, and the simulation |
| 2 | In each unit at least 1 lesson in 4 has no new words. Average at most 6 a day | Simulation: 6 a day stays at about 17 reviews for a month. 8 passes 20 by day 30 |
| 3 | At most 2 steps in a row without an answer, and never 2 word cards in a row | Retrieval beats rereading (strong, plan part 1). The number is judgement |
| 4 | A new word is asked for within 3 steps, and again 5 or more steps later | Spacing and retrieval. The distances are judgement |
| 5 | Each new word is met at least 5 times in its lesson, at least 3 of them by recalling it | Nakata 2017 (m): 5–7 recalls beat 1–3 for remembering, though they cost time |
| 6 | It returns in at least 2 of the next 3 lessons and once in the next unit, outside review | Spacing: strong. The numbers are judgement |
| 7 | By the end of the unit, each word is heard without text, read, and produced, in at least 3 different sentences | Plan part 1, judgement |
| 8 | At least 35% of tasks can only be solved by ear, and every lesson has a scene of 4 or more lines heard before it is read | Judgement, near Nation's balance of four strands (a framework, not an experiment (m)) |
| 9 | At least 30% of tasks type or say a whole sentence, at least 2 of them about yourself. Choosing at most 30% | Same |
| 10 | At most 1 new rule per lesson, 40 words. At least 6 tasks on it there, at least 2 in each of the next 3 lessons. Rules labelled New get twice what Follow Swedish gets | Explaining openly and mixing: plan part 1. Numbers are judgement |
| 11 | At most 1 unknown word in 20 in any scene or text, apart from the lesson's own new words | 95–98% coverage studies (Hu and Nation (m)) |
| 12 | The check opens the day after the last lesson. Each ability needs 3 tasks, at least 2 produced and 1 heard, in sentences not seen before. Guessing passes at most 1 in 50 | Judgement |
| 13 | Simulated learner, one lesson a day, 12% wrong: never more than 25 due on day 30 or 60, and the time shown is the true one | Simulation. Can be a test |
| 14 | No identical task type more than twice in a row | Judgement |

If 13 fails, fix it by letting one sentence in review count for all the words in it. Don't raise the limit.

### (d) The first five units

Each has 6 lessons with new words and 2 without. Every noun comes with its article from the start. The order is judgement.

| Unit | Afterwards you can | Grammar | Words |
|---|---|---|---|
| **1 At the door** | Greet, say who you are, where you're from, how you are, ask it back, and rescue yourself: *Ich lerne Deutsch. Noch mal, bitte. Was heißt das?* | *ich/du* endings, *bin/bist*, questions. Verb second only noticed | 45 |
| **2 Who is who** | Introduce your family, say ages, ask about theirs | *er/sie/wir*, *haben*, *ein/eine*, *mein/dein*, numbers to 100. *der/die* through people | 48 |
| **3 At the table** | Accept, decline, praise, ask for more. Order in a café with *Sie* | *möchte*, *gern*, *kein*. *den/einen* first as phrases, then the rule | 48 |
| **4 When do we meet?** | Arrange a time by message and phone, say no nicely | Clock and days, verb second with time first, *kann/muss* with the verb last, *ich rufe an, kommst du mit?* | 48 |
| **5 How was your weekend?** | Tell what you did and follow when others tell | Perfect of 12 common verbs, *haben* first, then *bin gegangen/gefahren*. *war, hatte* | 48 |

Then: 6 home and things (gender patterns, plurals), 7 may, want and must, 8 out in town (*wo/wohin*), 9 my day, 10 *mir* and *dir*. Ten units give about 480 words to produce plus roughly 100 to recognise. That is fewer than the planned 650, but words that stay. Köln, sound shifts and gender clues become small side pieces in each unit instead of lesson 1.

**Fix first:** 1, 3 and 5. They are in the lesson format, so every new unit would inherit them.


