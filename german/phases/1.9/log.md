# 1.9 The whole phase read together, log

## Round 1. Everybody: CHANGES

Six reviewers read the files in one go. The plan holds, they say. What they found is places that disagree, and right German that lesson 1 still turned down.

| | Who | What | Done |
|---|---|---|---|
| 1 | Story | The page about the people, which the owner is sent to, told a turn of unit 5 and a detail of unit 9 | Taken out at once. They stand in story.md |
| 2 | Learner | The two pages told who is under the table, and then sent you to lesson 1 | Lesson 1 comes first on the page, and says why |
| 3 | All but German | *An ordinary day, 15 minutes* was 18 by our own scripts, and review up to 7 minutes, not 5 | 15 to 20 minutes, three to five of them review, seven at worst. With less time: the old things and one part. Five to six months then |
| 4 | German | 3.5 refused *Komm rein, bitte!*, *Ja, gern!*, *Ich bin Renate. Komm rein!*. 3.4 refused *hier* and *auch* with *Hallo* | Changed in the judge, not in the list: *bitte* nearly anywhere, *ja*, *nein* and *danke* twice, *hier* and *auch* beside *neu*, *und* between two sentences, and every phrase from the lesson before or after a right answer |
| 5 | German, words | Reasons after a second mistake that weren't true: *You wrote Und. With du it's bist* | That reason only after a form of *bin*. Words are compared only if most of the answer was right. If another phrase stands there, the app says what that one is for. Otherwise it gives the sentence and no reason |
| 6 | German, teaching, story | Moment 3, being offered *du*, was promised in unit 1 and came in unit 10 | Lesson 7. Frau Nowak offers it, you say *Gern!*, and she takes it back. In unit 10 it comes again |
| 7 | German, teaching | Phrases for a guest were "said" in unit 1 in one file and only heard in the other | Heard in 1, said from 2, in all of them. *Soll ich die Schuhe ausziehen?* is now to use in 2 |
| 8 | German | *Wie heißt du?* had no meaning on the list, and English *how* leads wrong | It stands on the card for *heißen* |
| 9 | German | *Ein Hund? Nein, danke.* was explained as an offer, which would rather be *Einen Hund?* | There is a dog at the tram depot, and would she like it? |
| 10 | Teaching | A misspelled *Danke* got "I can't judge this one" | One letter wrong is said, as everywhere else |
| 11 | Teaching | *Ich bin Robin från Sverige* and *Ich bin trött* became names on the doorbell | *Ich bin* is right. This time only your name after it |
| 12 | Teaching | The first long day was 46 minutes | 50, with two more houses. The script asks for 48 |
| 13 | Teaching | Three test tasks wanted three sentences at once | Two |
| 14 | Teaching, story | Whose parcel is it? | Frau Nowak's. She thought about it for so long that Renate takes it for her |
| 15 | Story | Unit 2 began with April, and with your first night | You come at the end of March. Unit 2 starts the same night, and the picture of a new month comes from unit 3 |
| 16 | Story | What unit 1 starts (saucer, card, book, notes) stood only in briefs and logs | A table in story.md: *Started in unit 1, and comes back* |
| 17 | Facts | Numbers that disagreed: words to recognise, minutes, lessons in an hour | The same everywhere |
| 18 | Facts | Mila drew you in lesson 6, and you are never drawn | She draws your suitcase, with a hand that waves |
| 19 | Facts | The scaffolding on the Dom | About a hundred people work on it, and there is nearly always some |
| 20 | Words | *Right German with one word more* was a mistake | *Right. This time without nicht.* |
| 21 | Words | *You know these words* was said about words that had never come up | *I can't make that fit here* |
| 22 | Words | Buttons that weren't on the list. Sound that never came back | On the list. *Sound on again* beside every line while it's off |
| 23 | Words, learner | The two pages line by line | Rewritten |

**Not changed**
- Hedge or fence (facts, story): both are true. The hedge is along the path, where you stand when you first meet Herr Pütz. The fence is between the gardens. The two pages say fence

**Wishes**
- The script builds right answers from parts, and tries them in first and second tries: **yes**, in `check/judge.mjs`
- It puts every two phrases in a row, twice, and reads the reasons: **yes**, `--pairs`, 10,000 answers in two minutes
- Frau Nowak's notebook on the shelf after the vote: **yes**, in story.md
- On a short day *Go on* offers *Part 1 of 3, 5 min* after review: **yes**, 2.1 and 4.1
- Each ability in the unit test names its moment from 1.1: **yes**, 4.2
- The last screen says what the next lesson starts with: **yes**, 2.3
- A lesson's conversations as sound only: already granted in 1.8, *Hear it all again, 2 min*

## Round 2. Learner, story, words: APPROVE. German, teaching: CHANGES

| | Who | What | Done |
|---|---|---|---|
| 24 | Teaching | *Ich bist Robin. Bist du neu?* got *Right. This time …*. So the one mistake the lesson is about was let through when something right stood beside it. It was so before round 1 too | *ich* and *du* are looked at first, sentence by sentence, in every task, and nothing kind is said before that. The script puts six such mistakes before and after every answer that gets a kind reply |
| 25 | Teaching | The reply blamed the wrong sentence when there were two | The word beside the wrong one decides: *Ich is right. Look at the word beside it.* The second time: *You wrote ich bist. With ich it's bin.* |
| 26 | Teaching | *Und du bist?* was called wrong, with an untrue reason | Right. People ask like that too |
| 27 | German | The app asked for what was already there, when *klar, gut, Entschuldigung* or a name stood beside it | Fixed, and the script tries six such words before and after every answer |
| 28 | German | *Ich bin neu hier* beside a right answer. *Gern!*, *Herein!*, *Bitte nicht!* in 3.5. *Komm rein!* in 3.4. *Ich heiße Renate* | All right |
| 29 | German | The generous judge took *Ich bin bitte Robin* and *Ich nein bin Robin* | *Bitte* counts at both ends and beside *komm, rein, ja, nein, danke*. Nothing stands between *ich* and *bin* |
| 30 | Words | *Right* was said about *Danke nicht* | *The rest is right. This time without nicht.* |
| 31 | Learner, words | *Robin bin ich*, *Hallo Mila* before you know, *Hallo, Hund!*, *Vie bitter*, *Guden Tak* | A reply each |
| 32 | Learner, words | The owner couldn't count what they remembered | The trial opens with an empty box the day after, and then shows the eight things. The same measure in all three files |
| 33 | Learner | With ten minutes a day it's eight months, not five or six | Said so |
| 34 | Learner | The page didn't say that you need sound, or that the app sometimes can't judge | It does |
| 35 | Story | Where the parcel ends up, Kemal's hall, the order of lessons 6 and 7, Mila's four weeks, moment 3 in unit 10, a clue on the page about the people | All in |
| 36 | Words | *Go on: part 2* says a number | *Go on: in the kitchen, 5 min* |

**Not changed:** you know that the man is Kemal before you ask him (learner, a matter of taste). Everybody asks that at a door, and he isn't sure himself.

**Wishes**
- A day 2 in the trial, with an empty box: **yes**, done
- The eight new things, to open the day after: **yes**, the same place
- When a free answer has the wrong *bin* but does what was asked, the person reacts first, and then the app points at the verb: **yes**, in 2.6. It needs the pictures
- The script tries German words nobody listed: **yes**, done

## Round 3. German: APPROVE. Teaching: CHANGES, two things

| | Who | What | Done |
|---|---|---|---|
| 37 | Teaching | *Und du bist?* was still a mistake in 3.3 | Right there too, and the script tries it wherever an answer ends in *Und du?* |
| 38 | Teaching | Whoever closed the trial on its last screen saw the German again the day after, before the empty box | On another day it always opens with the box |
| 39 | Teaching | *Bis du neu?* and *ich ben* in a sentence of their own got "I can't judge this one" | Looked at with *bin* and *bist* |
| 40 | Teaching | *Ja, du bin neu* twice gave no reason | *You wrote du bin. About yourself it's ich bin.* |
| 41 | German | *Hallo Kemal* with one more sentence. *Ich bin Renate* in 3.7. *Und du, Hund?* *Robin. Ich bin Robin.* | All right |
| 42 | Teaching | An hour on the page and in lesson.md | In the same order |

**Approved 2027-01-02.** Teaching's two points were put in word for word as asked, and tried. The same reviewer reads the next step, and can take it up there.

**What this step taught us:** lists of right answers never get done. Three rounds found new right German each time, until the judge took an answer apart instead. Rules for what is never a mistake, tried by a script in thousands of combinations, found more in a minute than a panel did in an hour. Every later lesson gets the same script from its first day.
