# Two games

## A. The doorbells *(chosen)*

*Three levels are made. What was decided on the way is in [2.7](../2.7/brief.md).*

A student house in Köln. Kemal wanted to polish the name plates, took them all off, and is sorry. Now nobody finds their own bell, and the post lies on the steps. You find out who lives where, put the plates back, and ring.

They all say *du* to each other here, and the plates have first names. From level 4 it's a house with *Herr* and *Frau*.

**What you decide:** level 1, which line settles something. From level 2, whom to ask, and what.

**German wins it:** they stand on the pavement with you, or behind closed shutters, so nothing but what they say tells you who belongs where. Four people on four floors can be placed in 24 ways.

**What a round needs:** one house front with four floors, eight heads with a few hats and animals to swap, name plates. New houses are made by a small solver ([doorbells.mjs](../../check/doorbells.mjs)), which only lets a house through if it has exactly one answer and no line can be left out.

**The end:** they go up, and the windows light. Whoever *ist müde* hangs asleep over the windowsill. Then the post is opened, and each parcel has to do with what you found out. The houses you've solved stay, and make a street. Some of the neighbours come back in later levels, as tired as before.

**If you're wrong.** You can ring when all the plates are up.

| | First wrong ring | Second |
|---|---|---|
| Level 1 | *Nein!* from the lowest window where the plate is wrong. On the pavement the line that rules it out is shown as text. Move the plates and ring again | They go up by themselves, and each says their line once more, with text |
| Levels 2 and 3 | Only *Nein!* Not from where, and not who it is. Otherwise ringing would beat asking | The shutters open. Each says their name and the fact you missed |

Either way the word you missed is explained, and goes into review. The house joins your street only if you solved it. Ringing twice without reading wins 2 of 24 houses in levels 2 and 3. In level 1 the windows say more, but there you have to get three houses.

### Levels. Each adds German

| | New | German |
|---|---|---|
| 1 | They stand on the pavement and say where they live. Tap one to hear them | *Ich wohne …, nicht, unten, im ersten Stock, ganz oben* |
| 2 | **You ask.** Evening, and the shutters are down. You talk to a shutter. Four people you haven't met, with voices you haven't heard, all men or all women. You have a note about each of them, and five questions | Your own questions with *du* |
| 3 | Sound only, and they talk about each other | *ist*, later *er wohnt, sie heißt* (from unit 2) |
| 4 | Strangers, with *Sie*. One of them always says the opposite of what's true, and you don't know who | From unit 3 |
| 5 on | One new thing per unit: when they're at home (4), what they must and may (5), what they did yesterday (6), where their things are (8), whom things belong to (9) | |

### How you ask (from level 2)

**The house:** four shutters, and under each what you've heard there. The name plates, the notes, *Ring*, and *5 questions left*. Tap a plate, then a window, to put it there. A tap on a window only chooses it, and then the buttons say *Ask* and *Put Ben here* (to be tried in 2.7).

**Tap *Ask*,** and the keyboard opens. You see that shutter, the four notes in one row, the field and *Ask*. The first time it says under the field: *Only an answer costs a question.*

They understand anything that is right German and about the notes: *Kommst du aus Hamburg? Bist du aus Hamburg? Woher kommst du? Wo kommst du her? Bist du neu? Bist du neu hier?* Each way of asking is on a list. They answer in a whole sentence.

| You write | They say | Costs |
|---|---|---|
| Something they understand | The answer | a question |
| A mistake the app knows | *Wie bitte?*, and it says where you slipped. After the second time it shows the right one | nothing, until they have answered |
| *Wie heißt du? Bist du Ben?* and other ways of asking for the name | *Das sage ich nicht.* (I'm not telling you.) | nothing |
| A question from the lessons that isn't about the notes, like *Wo wohnst du?* | Something true that settles nothing: *Hier.* | nothing |
| Anything else | *Das weiß ich nicht.* And under it: *That may be right, but nobody here knows the answer* | nothing |

Once in each house somebody asks back: *Nein. Und du?* You answer, and it costs nothing. When the shutters open, they come back to what you said.

When the plates are right, the shutters open. Now they tell you their names, and each window shows something to ask about: a yawn, a suitcase, an odd hat. You have one question for free, and those you didn't need.

**Can't listen:** the lines show as text, in level 3 too.

### The rounds, written out

With words from unit 1. Three houses make a round in level 1, two to three minutes. Level 2 has one house.

**Level 1**

| House | They say | Answer |
|---|---|---|
| Three floors | Anna: *Ich wohne nicht oben.* · Emre: *Ich wohne nicht oben und nicht unten.* · Otto: *Ich bin müde.* | Emre in the middle, so Anna at the bottom, so Otto at the top |
| Four floors, with *unten, 1. Stock, 2. Stock, ganz oben* painted on the front | Simon: *Ich wohne nicht unten und nicht im ersten Stock.* · Anna: *Ich wohne nicht unten und nicht ganz oben.* · Emre: *Ich wohne im zweiten Stock.* · Otto: *Ich bin immer noch müde.* (still tired) | Emre 2, so Simon 3, so Anna 1, so Otto at the bottom |
| Four floors, and a parcel that says *Für die Neue* | Otto: *Ich wohne unten.* · Mira: *Ich bin neu. Ich wohne nicht im zweiten Stock und nicht ganz oben.* · Simon: *Ich wohne nicht im zweiten Stock und nicht unten.* · Emre: *Hallo!* | Otto at the bottom, so Mira 1, so Simon 3, so Emre 2. The parcel is Mira's: a doormat |

*Otto is tired in all of them. That is who he is.*

**Level 2.** Four shutters, five questions.

| Note | Comes from | Is new |
|---|---|---|
| Ben | Hamburg | yes |
| Jan | Hamburg | no |
| Ali | Köln | yes |
| Tim | Köln | no |

- Top: *Kommst du aus Köln? – Nein, ich komme aus Hamburg.* Ben or Jan.
- Top: *Bist du neu? – Nein, ich bin nicht neu.* **Jan.**
- Second floor: *Bist du neu? – Nein. Warum?* The only other one who isn't new is **Tim.**
- First floor: *Woher kommst du? – Aus Köln.* **Ali**, so **Ben** is at the bottom.
- The shutters open. Ben stands there with his pillow under his arm: *Bist du müde? – Ja. Immer.* That's what is in his parcel too, another pillow.

Five questions are always enough. With these notes there is also a recipe: ask where they're from until you know the pairs, then *Bist du neu?* once in each pair. So the notes change from house to house in 2.7: three from Köln and one not, with a third fact. The solver throws out houses that the recipe opens, houses where two notes are the same, and houses where five questions may not be enough.

**Level 3, early version,** sound only: Anna: *Ich wohne nicht unten.* · Simon: *Ich bin müde. Otto ist ganz oben.* · Emre: *Ich wohne im ersten Stock.* · Otto: *Ja, ja. Hallo.* → Otto 3, Emre 1, Anna 2, Simon at the bottom. Simon is the one who is tired this time, and Otto is pleased about it.

## B. The printing press

Later, in phase 5. Put words in an old press and pull the handle. A right sentence comes out as a woodcut that shows exactly what you wrote: *Der Hund trinkt heute Kaffee.* A mistake jams it, and the word that is stuck sticks out. The press shows the picture somebody has ordered, and any sentence that prints that picture wins. Silly prints go on the wall.

**What you decide:** what to print. **German wins it:** the sentence makes the picture. **Levels:** more people, then *nicht* and *kein*, then something else first, then *den* and *dem*.

**One round of each, with words from unit 1**
- Level 1: the order shows you, wide awake on a suitcase. *Ich bin nicht müde* prints it.
- Level 2: the order shows Mila with a question mark over her, and the stairs. *Wo wohnst du?* or *Wohnst du hier oben?*
- Level 3: you hear *Und du? Wo wohnst du?* The order shows you on the bottom step. *Ich wohne unten.*

**What it needs:** about eight figures and ten things in layers that all fit together, and a table of every sentence allowed. With only *ich* and *du* in unit 1 there's little to print; it wakes up in unit 2, with *er* and *sie*.

## Why the doorbells first

It works with the words of unit 1, and it asks for questions, which nobody gets enough practice in. It is cheap to draw, and it can grow with every unit. The press gets better the more drawings there are.
