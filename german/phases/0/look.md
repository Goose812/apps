# Review of 0.1: look

*Written by a review agent, 2027-01-02, as it came. Its picture numbers are from a walk of version 0.1.*

**CHANGES** (reviewer 8, Look, version 0.1)

The first screen and the apple card deliver the approved sample. The lessons don't: they are short text on empty paper.

Pass rules: no brief, so none to check.
Not checked: lessons in dark mode (the walk has four dark screens, none of them a lesson), anything with the keyboard open, movement.

## Findings

**1. Major: most of a lesson has nothing to look at.** Of the 169 lesson and check screens (pictures 2–170), about 27 have a real drawing or diagram, and five more only the hop garland. On most answer and word screens, 40–60% of the height is bare paper (7, 16, 24, 33, 105, 162). The look becomes wallpaper, which is the boring app the owner didn't want.
*Do:* give every lesson a scene that stays on screen, with the task under it.

**2. Major: 51 of 65 word cards show a flower that means nothing.** Its colour comes from the length of the word's id (`app.js` line 61). *Mann*, *Frau*, *Kind*, *Wasser*, *Tee*, *müde* and *essen* can all be drawn, and get a flower.
*Do:* draw what can be drawn. Show the rest inside a sentence and a scene.

**3. Major: the gender colours contradict themselves.** *der*, *die* and *das* are all printed in the red that belongs to *die*. Just below, *der* has a blue circle (9, 118, 129). The same red also marks shifted letters, titles and speaker names. Lesson 4 depends on this code.
*Do:* keep three colours for gender only, and print the article in its own colour with its shape.

**4. Major: no people.** "At the bar" (108) is chat bubbles: no Lina, no Jupp, no bar. *er*, *sie*, *du* and "Jupp turns to you" (112) have no faces either. The gnome appears three times in one pose.

**5. Major: the first screen has 16 things to tap**, five of them hops with no label (1). Review, stories, minutes and links compete under the main button. One street drawn once can't show progress through a course.

**6. Major: words you are learning are set in the hardest font.** *Katze*, *Kind*, *Haus* and *Tisch* in Grenze Gotisch need the same word again in Vollkorn, so the card says it two or three times (118, 129).
*Do:* see "Type" below. The owner approved *der Apfel* in the old letters, so ask first.

**7. Minor: it looks torn more than cut.** Every shape gets the same small wobble, and plates reuse two edge outlines, so letter tiles look like stamps. Real woodcut has straight knife cuts, tapering gouges and solid black areas. The Dom and the hops come closest.

**8. Minor: not one hand.** The smiling sun (132) is a sticker. The dog (118) has two legs. The bread (55) could be a potato. The envelope and milk have outlines, the others don't.

**9. Minor: weak contrast** (calculated from the colours in `style.css`).

| What | Ratio |
|---|---|
| Yellow flower on paper | 1.5:1 |
| *das* square on paper | 1.9:1 |
| Progress bar against its track | 1.25:1 |
| Answer plates against paper | 1.14:1 |
| Red text on paper | 4.47:1 |

**10. Minor: layout wanders.** Questions are centred in 7 and left in 16. The search hint is cut off (177). "Saying it" (22) is a twelve-row table that runs off the screen. The browser fakes the slanted Gotisch in 117, 124 and 142.

**11. Minor:** the dark first screen says *Guten Morgen* under a moon (185). The greeting follows the clock, the sky follows the theme.

*Not counted:* the tilted barrels covering words (49, 61) are probably caught mid-roll. Take that picture again at rest.

## If we started over

### Lesson

```
 x  ▓▓▓▓░░░░░░
┌────────────────────┐
│ Brauhaus, one scene│ 35–40%
│ [Jupp]  |  [Lina]  │
└────────────────────┘
 Jupp: Was trinkst du?
 ───────────────────
 your answer
 [ plate ] [ plate ]
 [       Check      ]
```

- One scene per lesson. It changes as you go: a glass appears, a lamp is lit, someone leaves. That gives many screens from one drawing.
- With the keyboard open it shrinks to a 72 px strip with the speaker's face.
- Feedback sits beside the answer, and the speaker reacts.
- Word card: large picture, article with shape and colour, word, one sentence. The Swedish and English comparison only when it teaches something.

### First screen

```
┌────────────────────┐
│ the scene you are  │
│ in now, half the   │
│ screen             │
└────────────────────┘
 Jupp has lost his keys
 [     Continue     ]
 Review 12 · 4 min
 ───────────────────
 Way   Practice   Words
```

One plate-shaped button. Minutes move to Practice, settings to a corner.

### The way through

```
   Dom       (unit 3, pale)
    │
   ◆ market  (unit 2, here)
   │ ● ● ○ ○  named lessons
   │
   Brauhaus  (unit 1, printed)
  ~~~~ Rhine ~~~~
```

A tall map of Köln along the river. Each unit is a place, and lessons are hops with their names beside them. Unvisited places are outlines; finished ones get printed in colour.

### What to draw

**Comes out well in code:**
- House fronts, towers, bridges, boats seen from the side
- Barrels, glasses, bottles, bread in slices, furniture, signs, plants
- Seated cats and birds in profile
- People from the chest up, from the front or in strict profile
- People behind something: counter, table, window, tram door

**Won't come out well:**
- Hands holding things, walking or dancing bodies, faces at an angle
- Crowds, rooms in perspective, bicycles and horses
- Likenesses of real people, subtle feelings

Put the glass on the counter, not in a hand. Show feeling with eyebrows, mouth and an object.

**The cast: four people and the gnome.** One template: same eyes, nose cut and line weight. You tell them apart by outline and pattern, not colour, since colours belong to gender. For example:

| Who | Outline | Pattern |
|---|---|---|
| Lina | Tall, sharp black bob, big scarf | Stripes |
| Jupp | Wide, bald, huge moustache, flat cap | Checks |
| Waiter | Narrow, side parting, long apron, round tray | Plain |
| Older neighbour | Small, high bun, round glasses | Flowers |
| Gnome | Pointed hat | Only for jokes and hints |

Four faces each: calm, pleased, annoyed, puzzled.

**How much for unit 1:** four scenes with two or three states each, one map, four people with four faces, and about twelve more word pictures. Get one scene and two people approved before drawing the rest.

**How:** solid dark shapes first, then light gouge cuts that taper and follow the form. Two line weights. No wobble on straight cuts. Three or four plate outlines per size.

### Type
- **Grenze Gotisch:** place names, lesson titles, the main button. At least 26 px, at most two per screen, never the only form of a German word.
- **Vollkorn:** everything you learn or read. The new word 40–48 px bold, German sentences 24 px, explanations 18 px, nothing under 16 px.
- Questions and explanations to the left. Only word cards and titles centred.

### Stop
- Flowers and garlands as filler
- Red for everything
- The same word twice on a card
- Chat bubbles for conversations
- Tables longer than five rows
- Unlabelled symbols that lead somewhere

## Pass rules for the look

1. At 390 × 844, no lesson screen has more than 25% of its height in one empty piece.
2. At least 80% of lesson screens show a scene, person, object or diagram that belongs to the task. Ornaments don't count.
3. Every noun that can be drawn has its own picture. Shown five without text, a fresh reviewer names at least four.
4. Every conversation shows who is speaking, in a place.
5. A fresh reviewer matches all cast members across three scenes, and as solid black shapes at 48 px.
6. The gender colours appear nowhere else. Every article shown for learning has its own colour and shape.
7. Contrast: text 4.5:1; shapes, progress and edges you tap 3:1. In both modes.
8. The first screen has one main button and at most six things to tap, all with words.
9. No German word appears only in Grenze Gotisch. No text under 16 px. No faked italics.
10. All drawings on one sheet: two line weights, one palette, same eyes. A fresh reviewer finds no stranger.
11. The walk shows every kind of lesson screen in light and dark, at rest, and once with the keyboard open. Nothing is covered or cut off.
12. The owner approves one finished scene with two people before more are drawn.

**Weakest three:** empty lessons, no people, red that means five things.
**Keep:** the arched Dom, the hops, the apple, the barrel for the verb, and paper and wood as one design.
