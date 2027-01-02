# Where the work is

For whoever picks this up, after a break or in a new session. Keep it short and true.

- **Working on:** 2.2, all screens in grey, in docs/german/next/. What comes next is always decided by next/today.js, and check/today.mjs tries it with made-up people. 2.1, 2.3 and 2.4 are approved. The look is next/look.css, the sheet with every part is made by draw/parts.mjs, and 2.6 puts it into the app. 2.5 makes its voices in .github/workflows/german-voices.yml. The drawings are code: german/draw/, `node german/draw/sheet.mjs <folder>` makes the page and pictures. Phase 1 is approved, all nine steps. After a change in lesson 1 or judge.js: check/judge.mjs (`--pairs` now and then), lesson.mjs, text.mjs, page.mjs and build.mjs.
- **The repo is public.** Before every push: `node german/check/private.mjs`. Reviewers' sample answers have had the owner's name in them, so sample names are Robin or Anna.
- **The trial** is docs/german/next/, lesson 1 in grey. `node german/review/next.mjs <folder> [wrong] [130]` walks through it once in a hidden browser. lesson1.js there is written by check/build.mjs.
- **How:** make the step, then a panel with the Workflow tool: `scriptPath` is `german/review/panel.js`, `args` are `{step, round, root, files, who: [{key, job, ask}], note, log}`. Fix, log, again, until all say APPROVE. Then the next step in PHASES.md.
- **The owner is asleep or busy. Nothing waits.** Things to try go on TO-TEST.md. Feature wishes: decide, and log them.
- **The owner is the learner:** no endings or secrets in messages.
- **Light on the computer:** one browser at a time, and nothing left running.
- **After each approved step:** `npm test`, commit by name, rebase on origin/main, push to main.
- **Wishes that were granted** and belong to later steps are in each step's log.md. So far for 2.1 and 4.1: the garden as the first picture; the shelf with notes, guesses, gnome pictures and Mila's book; the street of solved houses in the game.
