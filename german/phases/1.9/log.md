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
