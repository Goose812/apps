# The roadmap

How things get approved: [REVIEW.md](REVIEW.md). What lessons and screens must meet: [RULES.md](RULES.md), numbers like "rule 8" point there.

A phase is a row of **steps**. Each step makes one thing that can be read or tried by itself, with its own pass rules and its own few reviewers. The next step starts when they have all approved. At the end of a phase the whole panel looks at everything together, since good parts can make a bad whole.

Where a step says the owner picks, tries or says yes, it goes on [TO-TEST.md](TO-TEST.md) and the work goes on. Nothing waits.

What everything else rests on comes first, while it is cheap to change: words on paper, a trial of the screens, one lesson, one unit, then many.

| Phase | What comes out | Steps | The owner |
|---|---|---|---|
| 0 Look at what we have | [The review of 0.1](phases/0/README.md) | | Done |
| 1 The course on paper | Needs, story, ten units, lesson form, words, lesson 1 as a script | 1.1–1.10 | Picks the story (1.2). **Says yes** (1.9) |
| 2 The app as a trial | Screens to tap, people, one scene, voices, a game | 2.1–2.8 | Tries it in grey (2.2), picks people (2.3), letters (2.4) and voices (2.5). **Says yes on a phone** (2.8) |
| 3 One lesson | Lesson 1, finished in every way | 3.1–3.6 | **Does it on the phone, says yes** |
| 4 One unit | Unit 1, by the recipe | U1–U9, 4.1–4.5 | **Uses it for a week, says yes** |
| 5 An hour | Units 2–3, second game, long evenings | 5.1–5.4, recipe ×2 | Tries one long evening |
| 6 More | Units 4–5 | Recipe ×2 | Gets a report |
| 7 More | Units 6–8 | Recipe ×3 | Gets a report |
| 8 A1 done | Units 9–10, a test of the level | Recipe ×2, 8.1–8.2 | **Says yes before A2** |

0.1 stays on the site until phase 4 replaces it. Don't learn from it meanwhile.

**For every step:** the result is in `phases/<step>/`, for example `phases/1.2/story.md`. Next to it `log.md` has every finding with a number, who said it, and what came of it: fixed, for later, or no and why.

---

## Phase 1. The course on paper

Nothing here is code for the app. Drawings and sound come later.

### 1.1 What you need to be able to say
*Approved 2027-01-02: [the moments](phases/1.1/moments.md).*
**Makes:** a list of 40 to 45 moments in real life, each with who is there and the four or five sentences that get you through it. Ranked by how soon and how often this learner meets them. Family and friends first, living in Germany last.
**Done when**
- Each moment is one a guest, friend or newcomer really ends up in, and the sentences are what people say there.
- The first group is enough for a first visit: hello, who you are, how are you, yes please, no thank you, I don't understand, say it again, I'm learning, thank you for having me, goodbye.
- Each has what the *other* person says, since you have to understand that too.
- Each says *du* or *Sie*, and the list says when *Sie* is taught.

**Reviewers:** German (would people say it?), teaching (right order, possible for a beginner?), learner (would I use it?).

### 1.2 The story
*Approved 2027-01-02: [the people](phases/1.2/people.md) and [the story](phases/1.2/story.md) (spoilers). The garden, out of [three](phases/1.2/directions.md): everyone who read them picked it, and the owner left the choice open.*
**Makes:** three directions of half a page each. The owner picks. The owner is also the learner, so endings and secrets go in a file of their own and stay out of what the owner reads. Then the chosen one in full: the people and what they want, who the learner is, what happens in each of the ten units, the ending, and anything in it that can be read (a letter, notes, signs) in full.
**Done when**
- The ending is written. A table shows where everything it needs is planted.
- Each unit asks a question. Units 2–10 also answer an older one.
- Moments from 1.1 happen in it by themselves. At least three quarters of them have a place.
- At most four regulars. Ten lines each, and with the names hidden a new reader gets 8 in 10 right.
- A list shows at least one usable voice with its licence for each regular. Step 2.5 chooses.
- Every main scene can be drawn with people from the chest up or behind something, in at most three places per unit. The regulars differ in outline.
- No dialect. What is said about Köln has two sources.

**Reviewers:** story, learner (do I want to know what happens?), German (do they talk like people?), look (can it be drawn?), facts.

### 1.3 The ten units
*Approved 2027-01-02: [the units](phases/1.3/units.md) (spoilers) and [the grammar](phases/1.3/grammar.md), with a script that checks the order.*

**Makes:** one page per unit: what you can do afterwards, the moments from 1.1, what happens in the story, the grammar with its label (*like Swedish, like English, like both, new*), what it needs from earlier units.
**Done when**
- Nothing is needed before it has been taught, except in set phrases, which are learned whole and marked as such. A table shows it for each piece of grammar, and in which later units the piece comes back.
- At most one piece of grammar labelled *new* per unit, or two with a reason. Unit 5 has three, since the note is made of them. No lesson has more than one.
- Each unit names one real Köln place, thing or piece of history that matters in a scene.
- All the grammar A1 needs is there, or is moved to A2 with a reason.
- After unit 1 you can get through two minutes at a door. After unit 5 you can take part a little at a table.
- The story needs the grammar where it comes.

**Reviewers:** teaching, German, story.

### 1.4 How a lesson works
*Approved 2027-01-02: [a lesson](phases/1.4/lesson.md), [ten kinds of task](phases/1.4/tasks.md), [two games](phases/1.4/games.md) and [lesson 1 as an example](phases/1.4/example.mjs), with a script that counts.*

**Makes**
- The lesson minute by minute, in parts of about 5 minutes, with one worked example. Also review, a lesson without new words, and how an hour is put together.
- The kinds of task, 8 to 10 of them. For each: what you see, what you do, what it trains, when it is used, what counts as right, nearly right and wrong, what you get to hear then. What happens with capitals, *ss* for *ß*, missing umlauts and another word order.
- One kind that trains answering aloud before you hear how it should sound.
- For true answers about yourself: what the app can judge, what it can't, and how the person in the scene reacts to both.
- Two games on half a page each, with the words, grammar and drawings they need. One round at each level is written out with words from unit 1. One is chosen, and 1.3 is changed to fit.

**Done when**
- The worked lesson has an opening, a scene and a change, the learner's lines get a reaction, and it passes rules 2, 3, 5, 6, 7, 9 and 30 by script.
- Ten examples of each kind of task with the German made unreadable: guessing gets at most 1 in 3 when picking, and 1 in 10 otherwise.
- Each task has an answer to: what if I don't know, can't listen, or make a typing mistake?
- Each does something the others don't.

**Reviewers:** teaching, games, ease of use, learner, German, story. If it gets stuck, the lesson, the tasks and the games are approved one at a time. If 8 new words turn out to feel forced, go down to 6 and keep the practice.

### 1.5 The words
*Approved 2027-01-02: [the words](phases/1.5/words.md), where each is taught and comes back, every form looked up.*

**Makes:** every word and phrase for ten units, 400 to 480 to use and about 180 to recognise: where it is taught, where it comes back, article, plural, Swedish and English, related or not. Verbs with *ich*, *du* and *er/sie*, irregular forms marked. And the script that counts.
**Done when**
- Rules 1 and 8 pass by script. Rule 4 by lesson for unit 1 and by unit for the rest; U1 does it by lesson later.
- Each word is used by a moment or the story. No fillers.
- Everything that can be read in the story can be understood in full by the unit where it must be, by script.
- Every article, plural and form has been looked up by `check/words.mjs`.
- Words that get mixed up (*wie, wo, wer*) don't come in the same lesson.

**Reviewers:** teaching, German, story.

### 1.6 How the app talks
*Approved 2027-01-02: [the rules](WRITING.md) and [49 samples](phases/1.6/samples.txt), with a script that counts.*
**Makes:** WRITING.md brought up to date: one name for each thing in the app, the grammar words we use and how each is explained, a pattern for what it says after a mistake, length limits, where jokes go. With 20 sample texts of all kinds.
**Done when**
- The samples pass rules 46–48.
- The learner understands each without having studied grammar.
- None of them sounds like a machine to a reader who is looking for it.

**Reviewers:** words, learner, teaching, German.

### 1.7 Unit 1, lesson by lesson
*Approved 2027-01-02: [the plan](phases/1.7/unit1.md) (spoilers for unit 1), with a script that counts.*
**Makes:** for each of about 8 lessons: the one thing you can say tonight, before and now in the story, the new words, the rule, what comes back from earlier, the main tasks. Two lessons have no new words. And what the unit test asks.
**Done when**
- Every row of the plan is filled in, and rules 1, 4, 7, 11 and 18 pass.
- Nothing in lesson 3 would be easier if it came in lesson 2, by the teaching reviewer's own try at a better order.
- An hour can go on through the lessons in order, and the story still makes sense.

**Reviewers:** teaching, story, long evening, German.

### 1.8 Lesson 1, every line
*Let through 2027-01-02 after four rounds: [the lesson](phases/1.8/lesson1.md). Learner, story, games and look approve. German, teaching and words wanted more right answers to count; all of it is put in and tried, and they read it again in 1.9. [Both sides](phases/1.8/log.md).*

**Makes:** a script of the whole lesson: what is heard, seen and asked, right answers, likely mistakes and the reply to each, what the pictures show, described so that they can be drawn. And which words get a picture.
**Done when**
- Rules 1–3, 5–7, 9, 11–24, 30 and 46–48. Rule 22 without drawing and voice.
- A new learner, who gets it one screen at a time and nothing else, can answer every task from what was on the screens, and afterwards say what they can say tonight and what they think happens next.

**Reviewers:** German, teaching, learner, story, games, words, look.

### 1.10 The order beside real courses
*Added and approved 2027-01-02, after the owner asked whether the order rests on real course books: [the comparison](phases/1.3/courses.md).*

**Makes:** [a comparison](phases/1.3/courses.md) with six courses and the official exam, and the changes it leads to, in the units, the grammar, the moments and the words.
**Done when:** every difference from most of the courses is either gone or has a reason. The scripts of 1.3 and 1.5 find nothing. No unit got fuller than its limit.
**Reviewers:** teaching, German, story.

### 1.9 The whole phase together
*Approved 2027-01-02 after three rounds: [two pages for the owner](phases/1.9/for-the-owner.md), and the files of phase 1 brought in line. The owner's own trial of lesson 1 stands on [TO-TEST.md](TO-TEST.md), and nothing waits for it.*

**Makes:** two pages for the owner: the story without its secrets, the ten units, a day in the course, and lesson 1 to read.
**Done when:** everyone from 1.1–1.8 has read all of it in one go and approves. Changes in later steps have been carried back to the earlier ones. The German speaker has been asked to read the sentences from 1.1 and lesson 1; if nobody has, the report says so.
**Reviewers:** German, teaching, learner, story, words, facts.
**The owner says yes**, and does lesson 1 as a plain page to read and write in. The day after, they write down what they remember. Half or less of what was new to them, and it's back to 1.4.

---

## Phase 2. The app as a trial

Something to tap, at an address of its own that nothing links to, with storage of its own. It doesn't touch 0.1. The same goes for phase 3.

### 2.1 The map
**Approved.** What was found and fixed: [log](phases/2.1/log.md)
**Makes:** a list of every screen: its name, what it is for, what leads to it, what it leads to. The first screen on day 1, on day 20, after an hour, after two weeks away. What happens when you leave in the middle.
**Done when:** rules 31–33 and 37–39 on paper. Every wish from the owner has a place, including *I have 30 minutes* and video tips. Each screen answers "why isn't this part of another one?".
**Reviewers:** ease of use, words, teaching.

### 2.2 In grey
**Makes:** the map as plain grey screens you can tap through, with the real texts of lesson 1. A grey box where each picture goes, also with the keyboard open. Every kind of task from 1.4 works once.
**Done when:** a new learner, given five errands (go on with the lesson; stop halfway and continue; find a lesson you've done; find the word for thanks; you have 30 minutes and want to watch something), finds each at the first try. The games reviewer has played each kind of task and can name what you decide in it. Rules 31–36.
**Reviewers:** ease of use, learner, games. **The owner taps through it on a phone.**

*Let through 2027-01-02, and read again in 2.6 and 2.8.*

### 2.3 The people and one scene
**Approved.** What was found and fixed: [log](phases/2.3/log.md)

**Makes:** all the regulars as black shapes side by side. Two of them in three versions, and the owner picks. Then those two with four faces each, and one finished scene with three states, in light and dark.
**Done when:** rules 41, 42 and 45. Each person is recognised as a black shape, at 48 px, and in the scene. From the picture alone, a new viewer picks the right description for each. Asked what the people remind them of, the viewer names no other app or brand.
**Reviewers:** look, story (are these the people I wrote?). **The owner picks.**

### 2.4 All the parts
**Makes:** one sheet with every part in every state, light and dark: buttons, answer plates, letter tiles, the field, feedback, word card, progress, gender signs, titles and text. The word card both in the old letters and without. And the first screen and one piece of the map, finished, light and dark.
**Done when:** rules 43 and 44 by script. Right, wrong, chosen and off can be told apart without colour. A new learner says what each part does, without labels: nine in ten right.
**Reviewers:** look, ease of use, learner. **The owner picks the letters for German words.**

*Approved 2027-01-02: [every part](https://gooseisloo.se/apps/german/next/parts.html), on paper and on wood, with a script that counts the contrast.*

### 2.5 The voices
**Makes:** the same ten lines from lesson 1 in every voice we may use, with licence, size and how many lines a speech recogniser got right. Two or three candidates per person.
**Done when:** each person has a voice you can tell apart, the recogniser gets at least nine of the ten lines, and the licences allow it. If the free ones aren't good enough: a choice for the owner with the cost.
**Reviewers:** German (stress and sounds, from the written-out pronunciation), facts (licences). Agents can't hear, so **the owner decides**, if possible with the German speaker.

### 2.6 Each kind of task, working
**Makes:** every task from 1.4, one by one, in its final look, with right, nearly right, wrong, "show me" and "can't listen".
**Done when:** rules 9, 15, 16 and 34–36, each tried in all its states at 390×844 and 360×640, keyboard open.
**Reviewers:** ease of use, games, teaching, German (what it accepts), look.

*Let through 2027-01-02 after four rounds. The last answers are read in 3.2: [log](phases/2.6/log.md).*

### 2.7 One game
**Makes:** the game chosen in 1.4, playable with the words of unit 1.
**Done when:** rules 25–29. The games reviewer plays ten rounds in a browser. No single trick wins them all, and rounds 8–10 need German that 1–3 didn't.
**Reviewers:** games, teaching, learner, German.

*Approved 2027-01-02: [log](phases/2.7/log.md).*

### 2.8 The whole phase together
**Makes:** lesson 1 from the first start to its end, with everything above put in, and the game.
**Done when:** rules 25–48 that can be seen in a trial. At least 80% of the screens have a drawing or a labelled box for one. Those that use the scene from 2.3 are finished.
**Reviewers:** ease of use, look, games, words, learner, teaching, story. **The owner taps through it on a phone.**

---

*Let through 2027-01-02 after four rounds. Look, words, games, story and the learner approve. Teaching reads the review again in 3.3: [log](phases/2.8/log.md).*

## Phase 3. One lesson

Now for real. The other lessons will be measured against this one.

### 3.1 The lesson player
**Makes:** parts, order, going back, leaving and coming back, mistakes at the end with new sentences, saving, backup.
**Done when:** rules 32–33 and 36. Closed on every single screen and opened again: the same screen is back. Tests for all of it.
**Reviewers:** engine, ease of use.

### 3.2 Judging answers
**Makes:** the part that says right, nearly right or wrong, and why. A table of at least 15 answers per writing task with the expected reply.
**Done when:** rules 15 and 16, the whole table by script. The German reviewer tries 30 more, half right and half wrong: no right one is called wrong, no wrong one is called right. "I can't judge this one" comes at most 1 time in 10.
**Reviewers:** German, engine, teaching.

### 3.3 Review
**Makes:** the next day, the next week, after two weeks. A sentence counts for all the words in it.
**Done when:** rules 8 and 37, by the made-up learner over 60 days. No word is asked in a way its shape gives away.
**Reviewers:** teaching, engine, ease of use.

### 3.4 Starting, installing, no network
**Makes:** the first start, the advice to install, working without network, updates, old progress from 0.1.
**Done when:** rule 39. Works with the network off after the first lesson has been opened. The app says what it does with old progress.
**Reviewers:** engine, ease of use, words.

### 3.5 Sound and drawings for lesson 1
**Makes:** every line in the right voice, every drawing.
**Done when:** the recogniser hears every line right or a person has; rules 40–45 on the real screens. With the text covered, you can see what changed in the scene.
**Reviewers:** look, story, German (the list of misheard lines). **The owner sees each new face.**

### 3.6 The whole lesson
**Done when:** every rule except 4, 10, 23 and 49, which need more lessons, by everyone. Nothing but taste is put off.
**Reviewers:** all except the long evening. **The owner does it on a phone, and the review the day after.**

---

## The recipe: how a unit gets made

Used for every unit from phase 4 on. About 8 lessons.

| Step | Makes | Done when | Reviewers |
|---|---|---|---|
| **U1 Plan** | The unit as in 1.7, with which words get a picture | As 1.7, rule 4 by lesson, and the word plan for all units still passes | Teaching, story, German |
| **U2 Scenes** | Every conversation in every lesson, with who wants what, and a list of what each person knows so far | Rules 12, 18–24, 49. A new reader says for each scene who wanted what and what changed. Nothing contradicts earlier units | Story, German, learner |
| **U3 Tasks** | All tasks with right answers, mistakes and replies | Rules 1–9, 11, 13–16, 30. All by script that can be | Teaching, German, games |
| **U4 Texts** | Rules, notes, replies, titles | Rules 7, 13, 14, 16, 17, 46–48 | German, words, learner |
| **U5 Drawings** | Scenes, people, things | Rules 40–45. With the text covered, you can see what changed in each scene | Look, story |
| **U6 Sound** | All lines, each in its voice | Recogniser, LanguageTool, and a list for human ears | German |
| **U7 Extras** | More about the unit's Köln thing, new words in the games, video tips | Rules 25–29 for the games. Two sources for facts. Links work | Facts, games, story, German |
| **U8 Unit test** | The test and what it opens when you miss | Rule 10. Someone who guesses fails | Teaching, German |
| **U9 The whole unit** | Played from beginning to end on a small and a normal screen | Every rule. A new learner goes through all of it with a diary | All whose work is in it, plus engine |

Afterwards the German speaker reads the unit: every line, explanations and wrong answers too. If nobody has, the report says so.

---

## Phase 4. One unit

**Goal:** after a week you can meet someone at a door in Köln and get through the first two minutes in German.

- **The recipe** for unit 1. Lesson 1 exists; it is the measure for the others.
### 4.1 The way through the course, and the pages around it
**Makes:** the map of units and lessons, the word list and word page, settings.
**Done when:** done, current and coming can be told apart without colour. Any finished part opens in two taps from the first screen. Rules 31, 33, 38.
**Reviewers:** ease of use, look, words.

### 4.2 Unit test and "what you can do"
**Done when:** rules 10, 32, 36. "Show me" counts as a miss. Two misses in one ability open 5 minutes of practice, which then asks for the same thing in new sentences, and that clears it.
**Reviewers:** teaching, engine, ease of use.

### 4.3 I have 30 minutes
**Done when:** every length has something new when there is something new, 10 minutes too. The plan fills 80–110% of the time. After each thing, videos too, you come back to the plan with the next one ready. Videos say length, language and where they play. Without network, the plan has none.
**Reviewers:** ease of use, teaching, long evening.

### 4.4 The first game, for real
**Makes:** the game from 2.7 with sound, saving and review.
**Done when:** rules 25–29, 32 and 36 over ten rounds.
**Reviewers:** games, engine, ease of use.

### 4.5 Out with 0.1
**Makes:** the new one goes on the site.
**Done when:** every rule, and what happened to old progress is said once.
**Reviewers:** engine first, then all eleven on everything.

**The owner uses it for a week** and answers: what stuck, what was boring, what was unclear, did you use any of it, do you want unit 2? Those answers count for more than the panel. What they change goes into RULES.md before phase 5.

## Phase 5. An hour

**Goal:** an evening of an hour always brings something new, and tomorrow's review stays short.

- **The recipe** for units 2 and 3.
### 5.1 The long evening
**Makes:** what comes after what when you go on.
**Done when:** never the same kind twice in a row. Every ending offers *Go on*, with the next thing and its minutes, and *Stop here*. An hour never runs out. After two lessons with new words the app suggests something without, and rule 8 still holds after three such evenings, the morning after each too.
**Reviewers:** long evening, teaching, ease of use.

### 5.2 The second game
As 2.7, then as 4.4.

### 5.3 Listening pieces
**Makes:** pieces of 2 to 4 minutes, from the story.
**Done when:** rule 21. Three questions that can't be answered without listening. Each adds something about the people, and skipping one never loses the plot.
**Reviewers:** German, story, teaching.

### 5.4 Three evenings
**Done when:** an hour each on three different days, and nothing but review came twice.
**Reviewers:** all eleven. **The owner tries one.**

## Phases 6–8. The rest of A1

The recipe, two or three units at a time. The app itself hardly changes, so these run on without waiting for the owner, with a report after each phase. They stop if the panel can't agree.

### 8.1 The level test
**Makes:** listening, reading, writing, and a talk with everyone in the story.
**Done when:** rule 10 for every ability in A1, at least a week after unit 10. In the talk, the others answer what you said.
**Reviewers:** teaching, German, games.

### 8.2 All of A1 in one go
**Done when:** a new learner per three units, and then the story reviewer on all ten, find nothing worse than minor.
**Reviewers:** all eleven. **The owner says yes before A2 is planned.**

## After A1

A2 gets planned in the same way, when A1 is done and has been used. The old lists for A2 and B1 in [PLAN.md](PLAN.md) say what has to be covered, in no fixed order.
