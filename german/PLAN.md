# German: the plan

Status, 2027-01-02: 0.1 is built, on the owner's yes. What it left out is at the end of part 9. Nothing after 0.1 gets built before the owner has tried it and says go on.

**The idea.** A German course for someone who already knows Swedish and English. Every rule starts from those two and says which one to follow: *follow Swedish*, *follow English*, or *new* when neither helps. The new things get the most time. The dialogues take place in Köln, and there are stories about the city, German history and the language. There are no streaks, points or reminders, and it's free.

| | |
|---|---|
| Name | **German** (plain, like the other apps). Site in `docs/german/`, tools and this plan in `german/` |
| Look | Woodcut prints with hops and folk flowers: on paper in light mode, on dark wood in dark mode. See [the look](#the-look) and [the samples](look.png) |
| Words | Plain, with dry humour. Rules in [WRITING.md](WRITING.md) |
| Kind | Web app, installed from the browser, works offline, no login. Built like Plants |
| Language | English menus and explanations at first. Swedish is in every lesson as teaching material. A Swedish version of the explanations comes once the teaching style has settled (see 8) |

Contents: [1 Teaching](#1-how-it-teaches) · [2 The bridge](#2-the-swedish-and-english-bridge) · [3 The course](#3-the-course) · [4 A session](#4-lessons-practice-games-tests-words) · [Example lesson](#example-lesson-the-verb-comes-second) · [5 Correctness](#5-content-and-correctness) · [6 Sound](#6-sound-and-speech) · [7 Videos](#7-videos-and-podcasts) · [8 Technology](#8-technology-and-data) · [9 Roadmap](#9-roadmap) · [10 Decisions](#10-decisions-for-the-owner)

---

## 1. How it teaches

Nearly all the research is on learners of English, French or Spanish, not German. It is used as a guide, not as proof that this app works.

| What is known | How sure | What the app does |
|---|---|---|
| Coming back to things with gaps between beats doing it all at once. Growing gaps and equal gaps do about as well ([48 experiments](https://doi.org/10.1111/lang.12479)) | Strong | Everything learnt comes back in review, days and weeks later |
| Trying to remember beats reading again ([meta-analysis](https://doi.org/10.3102/0034654316689306)) | Strong | You answer before you see. Typing and building sentences, not only picking |
| Explaining grammar openly beats hoping it gets picked up, also in free use ([41 studies](https://doi.org/10.1111/j.1467-9922.2010.00562.x)) | Fairly strong | Short rule first, then practice |
| Correcting mistakes helps, and it lasts ([33 studies](https://doi.org/10.1111/j.1467-9922.2010.00561.x)) | Fairly strong | Every wrong answer gets a reason, not just a red mark |
| Comparing with a language you know helps ([10 words and 10 phrases](https://doi.org/10.1093/applin/amn018), [50 learners of French](https://eprints.whiterose.ac.uk/id/eprint/99267/)) | Promising, small studies | The bridge, in every lesson |
| Mixing grammar topics gives more mistakes now and better results later, if they are explained first ([115 learners](https://doi.org/10.1111/modl.12581), [Spanish tenses](https://sc-pan.github.io/pdf/PLPR_2019.pdf)) | Moderate | One topic at a time in the lesson, mixed in review |
| Reading a lot, at a level you follow, helps ([34 studies](https://doi.org/10.1002/tesq.157)) | Fairly strong | A short text in every unit, longer ones from A2 |
| Hearing several voices trains the ear ([79 studies](https://doi.org/10.1017/S0272263125100879)). Teaching pronunciation works, most of all with feedback ([86 reports](https://doi.org/10.1093/applin/amu040)) | Fairly strong | Different voices for the same word, listening pairs, record and compare |

**What is not known.** No study was found that tests a Swedish and English course in German against an ordinary one. None was found on leaving out streaks either. What exists: streaks make people open the app more, and [keeping the streak becomes a goal of its own](https://doi.org/10.1093/jcr/ucac029). Leaving them out is a choice about what kind of app this is.

**How progress shows**
- **What you can do**: a list of plain abilities, such as "order food" or "say what you did yesterday". Each is ticked after a check, not after a number of taps.
- **Your grammar**: each topic is *new*, *shaky* or *steady*, from your latest answers. Tap a shaky one to practise it.
- **Your words**: how many you still knew after three weeks or more. This number can't be raised by tapping fast.

**After a break** nothing is lost and nothing scolds. Review asks for at most 20 at a time; the most useful come first, and more is your choice.

**How long it takes.** Goethe-Institut's figures, as quoted in search results (their pages couldn't be opened): about 60–150 lesson hours to A1, 150–260 to A2, 260–490 to B1, all counted from zero. 15 minutes a day is about 90 hours a year. Swedish and English should shorten this, but nobody has measured by how much, so the app promises nothing. It also can't replace talking to people.

---

## 2. The Swedish and English bridge

Every rule in the app carries one of three labels:

- **Follow Swedish**: German does it the Swedish way. English would lead you wrong.
- **Follow English**: the other way round.
- **New**: neither helps. These get the most lessons and the most review.

### Which language to trust

| Topic | Label | Example | Watch out |
|---|---|---|---|
| Verb second | Follow Swedish | *Idag dricker jag* = *Heute trinke ich*. Not *Today I drink* | See the research below |
| Questions and "not" without "do" | Follow Swedish | *Dricker du kaffe?* = *Trinkst du Kaffee?* | |
| No "-ing" form | Follow Swedish | *Jag läser* = *Ich lese* = I read, I am reading | |
| Half hours | Follow Swedish | *halv tre* = *halb drei* = 2:30 | British "half three" is 3:30 |
| *man*, *sig* | Follow Swedish | *man* = *man*, *sig* = *sich* | |
| Kan, vill, ska, måste | Follow Swedish | *Jag vill* = *Ich will*. English "I will" is the future | *får* = *darf*. *muss nicht* = *behöver inte*, not "must not" |
| Long words in one piece; the last part decides the gender | Follow Swedish | *tandborste* = *Zahnbürste* | |
| Loose verb parts | Follow Swedish, then new | *Jag går **upp*** = *Ich stehe **auf***. Joined in *uppstigen* = *aufgestanden* | In German the loose part goes last: *Ich stehe um sieben **auf*** |
| Where you are and where you go | Follow Swedish | *inne/in, hemma/hem, var/vart* = *wo/wohin*. The same split decides *im Haus* or *ins Haus* | Swedish marks it in the small word, German in the article |
| "Become" and the passive | Follow Swedish | *blir målad* = *wird gemalt*, *bli* = *werden* | *bekommen* = *få*, never "become" |
| *ett stort hus* | Follow Swedish | The *-t* does the job of *-es* in *ein großes Haus*. *det stora* = *das große* | Only the start of the adjective system |
| "The" in front of the word | Follow English | *the house* = *das Haus*. Swedish *huset* glues it on | |
| Verbs change with the person | New, a little English | *he drinks* = *er trinkt*. Swedish has one form | *du* and *ihr* have their own endings |
| Changed vowels in plurals | Both | *hand, händer* = *Hand, Hände*; *mouse, mice* = *Maus, Mäuse* | You still learn each plural |
| Strong verbs | Both | *drink, drank, drunk* = *dricka, drack, druckit* = *trinken, trank, getrunken* | |
| Three genders | Swedish helps, partly | Measured below | |
| Order at the end of the sentence | New | *Jag har läst boken* = *Ich habe das Buch **gelesen*** | |
| Verb last after *weil, dass, wenn* | New | *eftersom jag inte har tid* = *weil ich keine Zeit **habe*** | Swedish does change the order in such clauses, just not this way |
| *haben* or *sein* in the perfect | New | *Ich **bin** gegangen*, *jag **har** gått* | |
| "Yesterday" with the perfect | New | *Ich habe gestern gegessen*. Wrong as *jag har ätit igår* and as *I have eaten yesterday* | |
| Cases | New, with a few leftovers in English | *him, whom* were datives once: the *-m* in *ihm, wem, dem* is the same. *honom* works like *ihm* too | Takes the longest. Spread from A1 to B1 |
| Adjective endings | New | | After cases, never before |

### What research says about word order

An [early study](https://lup.lub.lu.se/record/134727) of 20 Swedish pupils found that they do *not* bring verb second to German. A [later one](https://hal.science/hal-00572106v1/file/PEER_stage2_10.1191%252F0267658306sr275oa.pdf) followed six Swedish adults. Three knew no English and almost never got it wrong (1 of 833 main clauses). Three knew English and made the English mistake in 105 of 741. It also notes that the pupils in the first study had all learnt English first. Small groups and a real disagreement, but it fits the idea here: the learner has the right habit, and English gets in the way. So the app names the mistake ("that is the English order") instead of teaching the rule from nothing.

### Words: the sound shifts

German changed some sounds that Swedish and English kept. A few patterns open up hundreds of words.

| Pattern | English, Swedish → German |
|---|---|
| p → pf, f | apple, äpple → Apfel · pepper, peppar → Pfeffer · ship, skepp → Schiff |
| t → z, ss, ß | ten, tio → zehn · water, vatten → Wasser · foot, fot → Fuß |
| k → ch | book, bok → Buch · milk, mjölk → Milch · week, vecka → Woche |
| d → t | drink, dricka → trinken · dead, död → tot · bed, bädd → Bett |
| th, t → d | three, tre → drei · thorn, torn → Dorn |
| v → b | live, leva → leben · seven, sju → sieben · silver, silver → Silber |
| s → sch before l, m, n, w | snow, snö → Schnee · small, smal → schmal · swim, simma → schwimmen |
| Swedish lost w or j, English kept it | word, ord → Wort · worm, orm → Wurm · young, ung → jung |
| English lost n, Swedish sometimes too | goose, gås → Gans · mouth, mun → Mund |

Swedish also borrowed a great many words from Low German, so these come almost free: *betala* = *bezahlen*, *förstå* = *verstehen*, *arbeta* = *arbeiten*. Endings match too: *frihet* = *Freiheit*, *vänskap* = *Freundschaft*, *tidning* = *Zeitung*. Nouns made with *-heit, -keit, -schaft* or *-ung* are *die*.

**Tested.** Of 87 such groups, 64 could be confirmed by machine as having the same old root, from Wiktionary's word histories. The rest need a look by hand; most seem to be gaps in how the entries are written. The check also caught two that look right and aren't: *Zeit* belongs with *tid*, not "time", and *Dach* with *tak*, not "roof". The app calls words related only after this check.

### Gender: what Swedish gives you

Tested on 165 nouns that are related in Swedish and German, with the genders from both Wiktionaries:

| Swedish | der | die | das |
|---|---|---|---|
| *en* (97 words) | 42 | 44 | **11** |
| *ett* (68 words) | 19 | 6 | **43** |

So the shortcut "*ett* means *das*" is wrong more than a third of the time (*ett brev* = *der Brief*, *ett språk* = *die Sprache*). The useful rule is the other one: **a Swedish *en* word with a German relative is hardly ever *das*.** Exceptions are few enough to learn: *Buch, Huhn, Eis, Tal, Boot, Bild, Recht, Theater, Telefon, Restaurant, Teil*. For words that aren't related, Swedish says little (9 of 37 *en* words were *das*).

The list was put together by hand from everyday words, so this is a guide and not a full count. It gets redone on the course's own words before the lesson is written.

### False friends

Meanings looked up in German and Swedish Wiktionary.

| German | Means | Not |
|---|---|---|
| bekommen | få, get | become |
| Öl | olja, oil | öl |
| Gift | gift, poison | English gift; Swedish *gift* (married) |
| Semester | termin | semester (holiday) |
| Rock | kjol, skirt | rock (coat) |
| springen | hoppa, jump | springa (run) |
| Anleitung | instructions | anledning (reason) |
| fast | nästan, almost | fast; English fast |
| wer / wo | vem / var | English where / who |
| also | alltså, so | English also |
| Chef, Fabrik, Gymnasium, Billion, aktuell, eventuell | the same as in Swedish | chef, fabric, gymnasium, billion, actually, eventually |
| hell | ljus, bright | hel; English hell |
| Kind | barn | kind (cheek); English kind |

The row with *Chef* is typical: where English misleads, Swedish often has it right.

### Sounds

| German | Use | |
|---|---|---|
| ü, ö, ä | Swedish y, ö, ä | Close enough from day one. English speakers struggle here |
| long u | Swedish o in *sol* | Not the Swedish u |
| ch after i, e | close to Swedish *tj*, or the h in "huge" | |
| s before a vowel | English z in "zoo" | Swedish doesn't have it |
| z, v, w, st-, sp- | ts, f, v, sht-, shp- | |
| b, d, g at the end | sound like p, t, k | *Tag* ends in k. New in both |

---

## 3. The course

Levels follow the European scale (CEFR). Each unit has 4–6 lessons of 10–15 minutes, one reading text, one listening piece and one check. Words per unit: about 65 at A1 and A2, about 110 at B1. That adds up to roughly 650, 1,300 and 2,400, the same size as Goethe-Institut's lists ([A1](https://www.goethe.de/pro/relaunch/prf/ca/A1_SD1_Wortliste_02.pdf), [A2](https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_A2_Wortliste.pdf), [B1](https://www.goethe.de/pro/relaunch/prf/da/Goethe-Zertifikat_B1_Wortliste.pdf)). The word choice is our own.

The order differs from ordinary courses. What Swedish gives for free comes early and goes fast. Cases come in small steps over a long time.

**What it aims for:** talking with German friends and family first, living in Germany later. So:
- **A1** is home, family, meals, plans and small talk. *du* comes first, since that is what you say to people you know. *Sie* comes in the same unit, for everyone else.
- **A2** adds feelings, health, telling stories at the table, neighbours and work.
- **B1** adds what a move needs: finding a flat, a rental contract, registering your address (*Anmeldung*), the bank, the doctor, a job interview. Facts about rules and offices change, so those texts teach the words and link to the official page.

### A1: get by

| Unit | Grammar | Bridge | Words | Listen and read | Write and speak |
|---|---|---|---|---|---|
| 1 Hallo | Verb second, *ich/du*, *sein* | Swedish order; sound shifts | Greetings, drinks, days | Two people meet | Introduce yourself |
| 2 People | Verb endings, questions, *du/Sie*, *haben* | No "do"; English *-s* = *-t* | Family, countries, jobs | Small talk; a profile | Ask five questions |
| 3 Things | *der/die/das*, *ein*, *kein*, plurals | The gender table above; *hand/händer* | Home, things | A flat described | Describe your room |
| 4 Time | Numbers, clock, dates | *halb drei*; 21 is "one and twenty" | Numbers, weekdays, months | Opening hours; a plan by phone | Arrange to meet |
| 5 Food | Accusative: *den, einen*; *möchte*, *es gibt* | *he/him* | Food, shopping | A menu; ordering | Order a meal |
| 6 Can and must | Modal verbs, second verb last | *vill, kan, ska, måste, får* | Free time, rules | Signs; house rules | Say what you can, want and must |
| 7 My day | Loose verb parts | *gå upp, ringa upp* | Daily life | Someone's day | Tell about your day |
| 8 Out | Requests, *wo/wohin*, set phrases with dative (*mit dem Zug*) | *var/vart, hemma/hem* | Town, travel | Announcements; a route | Ask the way |
| 9 Yesterday | Perfect with *haben* and *sein* | *druckit* = *getrunken*; the *sein* group is new | Travel, weekend | A postcard | Tell what you did |
| 10 To me, to you | *mir, dir, ihm, ihr*; *gefallen, helfen* | The *-m* in *him, whom* | Feelings, body, doctor | At the doctor's | Say what you like and what hurts |

### A2: manage everyday life

| Unit | Grammar | Bridge |
|---|---|---|
| 11 The dative | *dem, der, den*; *mit, bei, von, zu, aus, nach* | New; the *-m* again |
| 12 In and into | *in, an, auf* with two cases | *inne i* and *in i* |
| 13 Because, that, if | Verb last | Swedish *att jag inte har* as halfway |
| 14 Back then | *war, hatte, konnte* in stories | Strong verbs |
| 15 Bigger, biggest | Comparing, *als* and *wie* | *större än* = *größer als*; *als* isn't "as" |
| 16 The big house | Adjective endings after *der* and *ein* | *ett stort*, *det stora* |
| 17 Myself | *sich*, *mich, dir* | *sig, mig, dig* |
| 18 Would and could | *würde, könnte, hätte gern* | *skulle, kunde* |
| 19 In order to | *zu*, *um … zu*, *ohne … zu* | *att*, *för att* |
| 20 The one who | First relative clauses; *Peters Auto* | *som* never changes, *der/die/das* does |

### B1: take part

| Unit | Grammar | Bridge |
|---|---|---|
| 21 Stories | Preterite, *als/wenn/wann* | Swedish *när* covers all three: new |
| 22 More relatives | *dem, denen, mit dem* | |
| 23 It is being done | Passive with *werden* | *bli*-passive |
| 24 If I had | Unreal *wenn* | *om jag hade* |
| 25 Although, therefore | *obwohl, trotzdem, deshalb, weder … noch* | *därför* turns the order too |
| 26 Of the | Genitive, *wegen, während*; *der Junge, den Jungen* | New |
| 27 Wait for | Verbs with fixed prepositions, *darauf, damit* | *därmed, däröver* |
| 28 Will and may | *werden*, guesses with *wohl, müsste* | *bli*, *torde* |
| 29 Build words | *be-, ver-, ent-*, noun endings | *be-, för-, -het, -skap* |
| 30 Who said what | Reported speech, opinions | |

**B2** is less about new rules and more about reading, listening and nuance. It gets planned when B1 exists.

### Köln: the course's home city

The people in the dialogues live in Köln, and the places are real: the Dom, the Rhine, the Brauhaus, the tram. About every third unit also has a **story**, on German history or the history of the language, mostly seen from Köln. A story is a reading text at the unit's own level, so it is practice too. It can be skipped.

Köln suits this course for a special reason. The sound shifts in part 2 came from the south and faded out around here, so the local dialect, Kölsch, kept some old sounds. Some of those are the same as in Swedish:

| Swedish | Kölsch | Standard German | |
|---|---|---|---|
| äpple | Appel | Apfel | p kept |
| upp | op | auf | p kept |
| vad | wat | was | t kept, as in "what" |
| det | dat | das | t kept, as in "that" |
| hus | Huus | Haus | the old long u |
| mus | Muus | Maus | the same |
| – (make) | maache | machen | here Kölsch *did* shift |

So one city shows how German became German. Kölsch is there to be recognised and enjoyed. It is always marked as dialect, never asked for in a check, and never mixed up with the standard German that is taught. Word forms are from Wiktionary; a Kölsch speaker should look at them too.

| Unit | Story | Practises |
|---|---|---|
| 1 | *Appel, Huus, dat*: why Köln sounds a little Swedish | Sound shifts |
| 4 | Köln in five dates: 50, 1248, 1880, 1945, today | Numbers and years |
| 5 | In the Brauhaus. *Kölsch* is both the beer and the language | Ordering |
| 9 | Karneval. The first Rosenmontag parade was in 1823 | Telling what happened |
| 12 | Inside the Dom, up the tower | *in dem* and *in den* |
| 14 | The Hanseatic League, and why Swedish has *betala* and *förstå* | Past tense |
| 16 | From Roman *Colonia* to *Köln*: what place names tell | Describing |
| 21 | 1942 and after: a destroyed city and its Dom | Stories in the past |
| 23 | 632 years of building: the Dom, 1248 to 1880 | The passive: *wurde gebaut* |
| 26 | How so many dialects got one written German | Genitive |
| 30 | Two Germanies. Köln's former mayor becomes the first chancellor in the west | Reported speech |

The Hanse story has to be careful: Köln was a leading member, but the words came into Swedish from Low German in the north, not from Köln. Facts here are from Wikipedia so far ([history](https://de.wikipedia.org/wiki/Geschichte_der_Stadt_K%C3%B6ln), [Dom](https://de.wikipedia.org/wiki/K%C3%B6lner_Dom), [Kölsch](https://de.wikipedia.org/wiki/K%C3%B6lsch_(Sprache)), [Karneval](https://de.wikipedia.org/wiki/K%C3%B6lner_Karneval)). Each story gets a second source when it is written, and the war is told plainly, never as a game.

**Placement check.** About 20 questions, 5–7 minutes, adapting as it goes: it starts in the middle of A1 and moves up or down. It tests the things Swedish does *not* give (cases, endings, verb last), since a Swedish speaker can guess the rest. It suggests a unit, and you may start anywhere. Each unit can also be skipped by passing its check.

---

## 4. Lessons, practice, games, tests, words

### One session, 10–15 minutes

1. **Warm up** (3 min). Up to 20 words and sentences that are due.
2. **Look** (1 min). Two or three German sentences with sound. What do you notice?
3. **The bridge** (1–2 min). Swedish, German and English under each other, the label, the rule in a few lines.
4. **Practise** (5 min). From recognising to writing your own, 10–12 tasks.
5. **Use it** (2 min). One small real thing: answer a message, understand an announcement, say something aloud.

Stop whenever you like; it goes on from there. Review can be done alone on a busy day. The first screen has *Continue*, *Review*, *Köln stories* and *How long do you have?*. Words, games, checks and grammar are one tap further.

### When you have an hour

Some days there is time for much more, and then it has to lead somewhere new.

- **Nothing is locked.** The next lesson is always open. No daily limit, no waiting, and you never have to review before you go on.
- **What you have just got right doesn't come back the same day.** When review is done, it is done. The app never fills time with repeats.
- **A long session changes pace.** After each lesson it suggests the next thing, and not the same kind twice in a row: a lesson, then a Köln story, a listening piece, a game with the new words, the next lesson. You can pick something else.
- **It says what it costs.** New words today mean review tomorrow: "34 new words today. Tomorrow's review is about 8 minutes." After a lot of new words it suggests a story or listening, which is new without adding to the pile. Only a suggestion.

One unit is about an hour, a bit more with its story and games. So each version must hold enough units that a few long evenings don't empty it.

### Tasks

Pick what you heard · build the sentence from words · fill in the ending · write it in German · write what you hear · find the mistake · answer freely and compare · listen, record, compare.

To translate *into* German you get the sentence in Swedish or English. Where one of them leads you wrong, that one is used more as you improve, so you learn to resist it.

**Mistakes get a reason.** Each task knows the likely wrong answers:
- *Heute ich trinke Kaffee* → "The verb goes second: *Heute trinke ich*. Same as *Idag dricker jag*."
- *das Brief* → "It's *der Brief*. *ett brev* fooled you. It works about 6 times in 10."
- *Ich werde Lehrer* for "I want to be a teacher" → "That says you are going to be one. *Jag vill bli* = *Ich will Lehrer werden*."

Other right answers are listed for each task and accepted. *ae, oe, ue, ss* for *ä, ö, ü, ß* counts as right, with a note. If the app is unsure, it shows the model answer and lets you judge, rather than calling a right answer wrong.

### Games

Short, with no points, lives or clock unless you switch the clock on.

| Game | Trains |
|---|---|
| **Crack the word**: *pepper, peppar → ?* | Sound shifts, by guessing words you never learnt |
| **Three boxes**: drop nouns in *der, die, das* | Gender, with the reason afterwards |
| **False friend**: does it mean what it looks like? | False friends |
| **Word train**: put the sentence in order | Verb second, verb last, loose parts |
| **Sharp ears**: *Tür* or *Tor*? *schon* or *schön*? | Listening, several voices |
| **Long words**: take apart *Handschuhfach*, build your own | Compounds |

Games use your own words, and what you miss goes into review.

### Checks

A short check ends each unit, mixed and without hints. It tells you what sits and what to look at again, and opens those lessons. A longer one ends each level, with reading, listening and writing. They can be redone at any time. They are our own and not an official exam, and the app says so.

### "I have 30 minutes"

On the first screen you tap how long you have: 10, 20, 30 or 60. Then *Watch*, *Listen* or *Anything*. You get three suggestions that fit the time, alone or together, each with its reason: "goes with today's lesson", "a little harder", "just for fun".

- **How it picks.** By rules in the app, without AI or internet: the unit you are on, grammar that is shaky, your level, the length, and what you have already seen. The links themselves need internet.
- **Listen** is for walks and cooking, so those need no screen. **Anything** mixes in lessons, Köln stories and games, so it also plans a whole hour.
- **Afterwards** it asks one thing: too easy, about right, or too hard. The next tips follow that. *Show me others* gives three more.
- **It needs a good shelf.** Every link gets a level, topic, length and language, and somebody has looked through it. About 15 for 0.1 and 0.2, 60 when A1 is done. At the very start there isn't much in German that one can follow, so early tips are mostly explanations in English and very short stories. That is said openly.
- **Writing it in your own words** ("something about food, half an hour") would need AI, see part 10. Tapping covers nearly the same.

### Words

- Every noun with article and plural, every verb with its forms, a sentence and sound. Swedish and English beside it, and the related word marked when there is one.
- A word comes back by listening, by meaning and by writing. Recognising it isn't counted as knowing it.
- You can add words of your own. They are looked up in the app's own list; for others you write the article and meaning yourself, marked *your own*.
- Search, and lists by topic. "I already know this" takes a word out of review.
- When to ask again is worked out by FSRS, an open method ([ts-fsrs](https://registry.npmjs.org/ts-fsrs), MIT licence, about 70 KB). It [predicts memory better](https://expertium.github.io/Benchmark.html) than Anki's older method, by its makers' own tests. That it teaches better isn't shown.

---

## Example lesson: The verb comes second

*Unit 1, lesson 2. This is the real text, to judge the style by. It has not been read by a German speaker yet.*

**Look**

> Ich trinke Kaffee.
> Heute trinke ich Kaffee.
> Morgen trinke ich Tee.

*What happened to* ich *in the second and third?*

**The bridge: follow Swedish**

| | 1 | 2 | 3 | |
|---|---|---|---|---|
| Swedish | Idag | **dricker** | jag | kaffe. |
| German | Heute | **trinke** | ich | Kaffee. |
| English | Today | I | **drink** | coffee. |

> The verb comes second, same as in Swedish.
> If you start with *heute*, *ich* moves to after the verb.
> English keeps "I" in front. Don't copy that.

*Heute Abend* (this evening) counts as one thing: *Heute Abend* **trinke** *ich Tee*.

**Words**

| German | Swedish | English | |
|---|---|---|---|
| heute | i dag | today | |
| morgen | i morgon | tomorrow | *der Morgen* with a capital is the morning, as in Swedish *morgon* |
| jetzt | nu | now | |
| was | vad | what | t → s |
| trinken, ich trinke, du trinkst | dricka | drink | d → t |
| essen, ich esse | äta | eat | t → ss |
| der Kaffee | kaffe | coffee | |
| der Tee | te | tea | |
| das Brot, die Brote | bröd | bread | d → t |
| das Wasser | vatten | water | t → ss |

**Practise** (6 of 12)

1. *Listen and pick.* "Jetzt esse ich Brot." → Nu äter jag bröd ✓ / I kväll äter jag bröd / Nu dricker jag vatten
2. *Build.* Idag äter jag bröd → `ich` `Brot` `heute` `esse` → **Heute esse ich Brot.**
3. *Build, now from English.* Tomorrow I'm drinking water → **Morgen trinke ich Wasser.**
   - If you put *Morgen ich trinke*: "The verb goes second: *Morgen trinke ich*. *I morgon jag dricker* sounds like you've started already."
   - *Ich trinke morgen Wasser* is also right, and accepted.
4. *Find the mistake.* "Jetzt ich trinke Kaffee." → **Jetzt trinke ich Kaffee.**
5. *Crack the word.* pepper, peppar → **Pfeffer**. p turns into pf.
6. *Write what you hear.* "Heute trinke ich Wasser."

**Use it**

> A friend writes: *Was trinkst du heute?*
> Answer, and start with *Heute*. Then say it aloud, record it if you like, and compare.

**Afterwards:** *You can say when you do something.* The ten words come back tomorrow. If you want more: [Basic Word Order in German](https://youtu.be/jR4XeQxwGHQ) (mugridge language, in English, 8 min).

**And a later one, in short.** Unit 12, *in* and *into*, where most courses hand you a table:

> Jag är **inne i** huset. → Ich bin **im** Haus. *(where you are: dative)*
> Jag går **in i** huset. → Ich gehe **ins** Haus. *(where you're going: accusative)*
>
> You already hear this difference: *inne* or *in*, *hemma* or *hem*. Ask yourself which Swedish word you would use. German puts the answer in the article instead.

---

## 5. Content and correctness

The largest risk. Wrong German taught with confidence is worse than none. Lessons are written by Claude in our own words and can contain mistakes, so none goes live on trust.

### Every lesson goes through this

1. **Words, by machine.** Each noun's gender and plural and each verb's forms are looked up in Wikidata *and* German Wiktionary. If they disagree, a person decides with Duden, and the reason is noted.
2. **Sentences, by machine.** LanguageTool runs in GitHub Actions on every German sentence. Every word used must be in the course's word list, so nothing appears untaught.
3. **Related words, by machine.** The shared-root check from part 2.
4. **Rules, by source.** Each explanation has a link to a grammar that says the same: [grammis](https://grammis.ids-mannheim.de) or [DW](https://learngerman.dw.com/de/grammar). No source, no rule. Facts in the stories need two.
5. **A second reading.** A separate Claude session that hasn't seen the intention does all tasks, looks for other right answers, unnatural German and wrong Swedish.
6. **A German speaker.** Also tells us if the jokes work. Gets a link to a plain page with everything German in the unit: sentences, answers and the story, about 20 minutes' reading. For each line: *fine*, or *sounds odd* with a comment. At the end the page makes a text to send back. No grammar knowledge, app or login needed. Until it has been read, the unit says *not yet read by a German speaker*, but can be used.

Steps 1–3 run as tests, and a unit that fails isn't published. Each lesson has *Something wrong?*, which copies the task's name so it can be passed on.

Machines catch wrong genders, forms and spelling. They don't reliably catch a sentence that is correct but that nobody says. That is why step 6 matters.

### Sources, and what we may do with them

Licences were read on the sources' own pages, unless it says otherwise.

| Source | Licence | Used for |
|---|---|---|
| [Wikidata](https://query.wikidata.org) words | CC0, free for anything | Main check. 188,976 German nouns, 182,278 with gender |
| [German Wiktionary](https://de.wiktionary.org) | CC BY-SA 4.0 | Second check and word histories. We look things up and copy nothing |
| [LanguageTool](https://languagetool.org) | LGPL 2.1 | Run on our own copy; the free public service forbids automatic use |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords) | CC BY-SA 4.0 | Which words are common. From film subtitles |
| Goethe-Institut's word lists | Copyright | Compared by eye. Never copied |
| [Duden](https://www.duden.de), [DWDS](https://www.dwds.de), [grammis](https://grammis.ids-mannheim.de) | All rights reserved, or no automatic use | Looked up by hand and linked |
| [Tatoeba](https://tatoeba.org) sentences | CC BY 2.0 FR | Spare. Only 9,820 German sentences there have a Swedish translation, and it doesn't promise they are right. We write our own |
| [Klexikon](https://klexikon.zum.de) | CC BY-SA 4.0 | Easy reading texts from A2, shortened, with credit and the same licence |

Tried on 50 everyday nouns: Wikidata had them all, and its gender differed from a list made from Wiktionary on one (*Teller*, where the list had it wrong).

Not used: wordfreq (its maker rules out AI projects), canoonet (gone; the address now leads to a casino page).

---

## 6. Sound and speech

From documentation and bug reports. **Nothing has been tried on a phone yet.**

| | iPhone | Android | In the app |
|---|---|---|---|
| **Sound files** (MP3) | Works, also with the silent switch on | Works | **The base.** All words and sentences |
| **The phone's own voice** | German voices exist, but iOS 27 has open bugs, one with the silent switch | Works if German is installed | Only for words you add yourself |
| **Record and compare** | Works; asks for the microphone each time the app is started | Works | Yes, as an extra. Recordings stay on the phone and are deleted |
| **The phone checks what you say** | Broken in iOS 27: often hears nothing after the first try | Works, but assume the sound goes to Google | **Not at first.** A choice for later (part 10) |
| **Speech models in the app itself** | 41–249 MB, and 10–35 % of words wrong even for fluent readers | Same | No. It would call right answers wrong |

So listening works fully, and speaking means saying it, hearing yourself beside the model and judging for yourself. The app can't grade pronunciation, and says so.

**Where the sound comes from**
- Made beforehand with [Piper](https://github.com/OHF-Voice/piper1-gpl) and the German voice `thorsten-medium`, whose recordings are free for anything (CC0). Labelled as a computer voice. It runs in GitHub Actions, so it costs nothing and doesn't load anyone's PC. Not `thorsten-high`: that one is built on recordings meant for research only.
- Real people for the most important words, from Wikimedia Commons. 49 of 50 tried nouns had a recording, most CC BY-SA, so a credits page names each speaker. It also gives several voices, which is good for the ear.
- Compared in 0.1 with a speech recogniser: whole sentences are clear, very short words are not. So each text gets up to five takes and the clearest is kept, and short words come from a real person where there is a recording. `german/check/heard.json` lists the texts the recogniser still misheard: listen to those first.
- Whether the computer voice is good enough is the first thing to listen to in version 0.1.

Size: about 37 MB for 2,000 words and 1,500 sentences. A unit's sound is fetched when you open it, and then stays for offline use. Safari asks for sound files in pieces, so `sw.js` must answer that (`206`), unlike in Plants.

**Typing:** buttons for ä ö ü ß above the keyboard, and the phone's own correction turned off so it doesn't give the answer away.

---

## 7. Videos and podcasts

Yes, as links: one or two at the end of a lesson where they fit, and a page per level. All free, never needed for the course. The full list, with what was checked, is in [LINKS.md](LINKS.md).

| Level | Good start |
|---|---|
| A1, A2 | [Nicos Weg](https://learngerman.dw.com/en/nicos-weg/c-36519789) (DW): a story in short episodes |
| A1 on | [Uttala utan skam – tyska](https://urplay.se/serie/220513-uttala-utan-skam-tyska) (UR): pronunciation for Swedes, 3–5 min. Plays only in Sweden, until 31 October 2029 |
| A2 | [Nachrichten auf Deutsch leicht](https://urplay.se/serie/244077-nachrichten-auf-deutsch-leicht) (UR): slow news, about 10 min |
| B1 | [Top-Thema](https://learngerman.dw.com/de/top-thema/s-55861562) (DW), [Easy German Podcast](https://www.easygerman.org/podcast) |
| B2 | [Langsam gesprochene Nachrichten](https://learngerman.dw.com/de/langsam-gesprochene-nachrichten/s-60040332) (DW): with full text |

**When links die.** A monthly job in GitHub Actions asks YouTube's public address service (oEmbed) whether each video still exists and turns off those that don't, so the app shows the next best. UR's end dates are stored and hide the link by themselves. DW's pages are checked by hand: they answer "all fine" even for missing pages, and DW doesn't want Claude's crawler. Every topic also has a search phrase as a last resort.

---

## 8. Technology and data

Plain HTML, CSS and JavaScript like the other apps. No server, no login, no AI while you use it.

```
docs/german/           the app
  index.html style.css app.js text.js sw.js version.json manifest.webmanifest icons/
  core.js              judging answers, picking what comes next. No screen code, so it can be tested
  fsrs.js              when to ask again (packed, with its licence)
  store.js             progress on the phone (localStorage: it stays small), backup and restore
  art.js               the drawings, made by german/draw/
  course/index.json    levels and units
  read.html            the page for the German speaker, made from the same files
  course/a1-01.json    one file per unit: lessons, tasks, text, sources, who has read it
  words.json           all words: article, plural, forms, Swedish, English, related or not
  links.json           videos and podcasts
  sound/*.mp3          and sound/credits.json
german/                not part of the site
  PLAN.md LINKS.md
  check/               looks words up (words.json) and runs LanguageTool (language.json)
  draw/                makes the drawings
  voice/               makes the sound files
tests/german.test.js   runs in npm test, without internet, against the two files in check/
tests/german.e2e.mjs   plays a whole unit in Chrome
```

- **Lessons are data, not code.** A new unit is a file. The tests refuse a word without a check, a task without an answer, or a rule without a source.
- **Starts from its saved copy**, like Plants: raise the version in `sw.js` and `version.json` together. Units and sound have their own store, so an update doesn't fetch everything again.
- **Progress stays on the phone**, with backup to a file. On iPhone the installed app and Safari keep separate data, and Safari deletes data after 7 days of use without a visit, while installed apps are exempt. So the app suggests installing before you start.
- **Nothing is sent anywhere.** The page's security rule allows only its own address.
- Right and wrong always have a word or a sign, never only a colour.

### The look

The owner asked for wood, nature, brewery and something bohemian. This app is an exception to the shared look in `CLAUDE.md`. [Samples](look.png), made from [look.html](look.html).

- **One design.** Flat drawings that look cut in wood, with rough edges. Hops, barley, folk flowers, the Dom. No gradients, shadows or shine.
- **Light mode** is printed on paper. **Dark mode** is the same print on a dark wooden board, with the grain drawn as flat lines and the sun swapped for a moon. Only the colours and the background differ, and both are made from the same drawings.
- **Things mean something.** A finished lesson is a ripe hop. The times to pick are bottle caps. The verb is a barrel and the other words are boards. In subordinate clauses the barrel goes last.
- **Genders** have a shape as well as a colour: *der* circle, *die* triangle, *das* square.
- **The helper** is a Heinzelmännchen, from Köln's legend of the little men who did people's work at night. He comments on answers. He never asks where you've been.
- **Movement** is small: a hop ripens, a barrel rolls into place. None for people who have turned motion off on their phone.
- **Fonts**: Grenze Gotisch for titles and buttons, Vollkorn for everything you read. Both are free (OFL) and get saved in the app. A German word in Grenze Gotisch always has the same word in Vollkorn below it, because the old letters are hard to tell apart.
- **How it's made**: the drawings are SVG and ours. The paper and wood are saved once as small pictures, so the phone doesn't have to work them out each time.
- Buttons, fields and sizes still start from `docs/shared/`. Nothing in there changes.
- Accent colour for the store page: amber `#F2B02E`.

**Swedish explanations.** Writing each lesson twice from the start would double the text to check while the style still changes. So: English first, Swedish when A1 is stable. Every unit says which language its explanations are in. A Swedish version becomes a second file with the same ids, so nothing has to be rebuilt.

---

## 9. Roadmap

Each version is useful by itself. Each ends with the owner trying it before the next.

| Version | What you get | To judge |
|---|---|---|
| **0.1 A first taste** | Unit 1 complete: four lessons and a check. 1 *You already know more than you think* (sound shifts, and Kölsch), 2 *The verb comes second*, 3 *I am, you are*, 4 *der, die, das and what Swedish tells you*. About 60 words with review, *Crack the word*, sound, backup, the new look, *I have 30 minutes* with a small shelf, the page for the German speaker. About an hour in all: it is a taste | **Is the teaching good?** Are the jokes funny? Is the voice good enough? Does it work on both kinds of phone? |
| **0.2 Get going** | First a small cast with a voice and a drawing each (the owner's wish): two to four people who keep coming back, starting with Lina and Jupp. Needs more German voices that sound good and have the right licence. Then units 2–5, about five hours with stories and games. Long sessions, *Three boxes* and *Word train*, writing tasks | Is the pace right, also for a whole hour? |
| **0.3 A1 done** | Units 6–10, placement check for others who already know some, record and compare, *Sharp ears*, *False friend*, reading texts, level check, monthly link check | Can you do what the list says? |
| **0.4 The cases** | Units 11–15, *your grammar*, *Long words*, longer texts | Do the cases stick? |
| **0.5 A2 done** | Units 16–20, level check, Swedish explanations for A1 | |
| **0.6–0.8 B1** | Ten units in three rounds, more listening and reading | |
| **1.0** | A1–B1 complete, all read by a German speaker | |

**Not in 0.1, though the plan mentions it:** adding your own words, the monthly link check, and an update notice when a new version is ready (it comes the next time the app is opened).

**Left for later:** B2, the phone checking your speech, sync between phones, a conversation partner (AI), special vocabulary for work or studies, an Android app in the store (the web app does the same).

**Won't do:** streaks, points, leagues, hearts, reminders, adverts.

---

## 10. Decisions for the owner

**Answered 2027-01-02**
- Level: close to none, so the course starts at unit 1.
- For: German friends and family, and perhaps living in Germany later.
- Look: wood, nature, brewery, bohemian. Texts: plain and a bit funny.
- Video and podcast tips by time and progress.
- Time: 10–15 minutes a day, and sometimes an hour that has to bring something new.
- A German speaker can help.

**Decided here unless you say otherwise:** the name German, English explanations first, computer voice plus real recordings, links rather than videos inside the app, FSRS.

**Possible later, never without a yes**

| | Costs | Catch |
|---|---|---|
| The phone checks what you say | Free | Android sends the sound to Google; iPhone is broken for now |
| Same progress on several phones | Free, Firebase as in Split | A code to keep; more that can go wrong |
| Talk or write with an AI | Pay per use, plus a small server to hide the key. Not priced | Can teach mistakes; needs internet |
| A paid proofreader for the lessons | Not priced | The surest way to good German if nobody in reach can read it |
