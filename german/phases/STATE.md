# Where the work is

For whoever picks this up, after a break or in a new session. Keep it short and true.

- **Working on:** phase 3. 3.1 (the player) goes into its third round, 3.2 (answers), 3.3 (review) and 3.4 (starting, no network) into their second, and 2.5 (the voices) into its second too. 3.5 (sound and the last drawings) has begun: the recordings of lesson 1 come from GitHub Actions, branch claude/german-sound, run 53308359524. They go in docs/german/next/sound/ all at once, then `node german/sound/lines.mjs`, build.mjs, and the German reviewer hears what the recogniser doubted. Two wishes for 3.5 are made: hearing the whole evening in one go, and the street in the game that talks. After that 3.6 (the whole lesson). Wishes that were granted stand in each step's log.md
- **Where things are:** what comes next in the app is decided by next/today.js, tried by check/today.mjs. The look is next/look.css. The game is next/bells.js (rules, answers) and next/game.js (screens), tried by check/bells.mjs. Drawings are code in german/draw/: pictures.mjs for the lesson, bells.mjs for the game, voices.mjs writes the page with the voices. Lesson 1 is phases/1.8/lesson1.mjs, and the sentences outside it phases/2.2/more.mjs; check/build.mjs puts both into the app.
- **After any change in docs/german/next/:** `node german/check/offline.mjs`, or phones keep the old one. review/places.mjs and review/offline.mjs try what goes wrong.
- **After a change in lesson 1 or judge.js:** check/judge.mjs, lesson.mjs, text.mjs and page.mjs, each with the lesson file after it, and build.mjs.
- **Pictures for the reviewers:** review/kinds.mjs (every task in every state), review/next.mjs (a walk through it all), review/game.mjs (the game). review/tap.mjs is for the reviewers themselves.
- **The repo is public.** Before every push: `node german/check/private.mjs`. Reviewers' sample answers have had the owner's name in them, so sample names are Robin or Anna.
- **The trial** is docs/german/next/, with lesson 1 and its drawings. `node german/review/next.mjs <folder> [wrong] [130]` walks through it once in a hidden browser. lesson1.js there is written by check/build.mjs.
- **How:** make the step, then a panel with the Workflow tool: `scriptPath` is `german/review/panel.js`, `args` are `{step, round, root, files, who: [{key, job, ask}], note, log}`. Fix, log, again, until all say APPROVE. Then the next step in PHASES.md.
- **The owner is asleep or busy. Nothing waits.** Things to try go on TO-TEST.md. Feature wishes: decide, and log them.
- **The owner is the learner:** no endings or secrets in messages.
- **Light on the computer:** one browser at a time, and nothing left running.
- **After each approved step:** `npm test`, commit by name, rebase on origin/main, push to main.
- **Wishes that were granted** and belong to later steps are in each step's log.md. So far for 2.1 and 4.1: the garden as the first picture; the shelf with notes, guesses, gnome pictures and Mila's book; the street of solved houses in the game.
