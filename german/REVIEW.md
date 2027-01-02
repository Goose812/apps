# How things get approved

The steps are in [PHASES.md](PHASES.md), the shared pass rules in [RULES.md](RULES.md). **A step is done when every reviewer named for it approves. The next one doesn't start before that.** At the end of a phase, everyone named there looks at the whole.

**The owner never holds up the work** (their decision, 2027-01-02). Everything they should try, choose or judge goes on [TO-TEST.md](TO-TEST.md), and the work goes on with the best guess. What they say later goes in as a finding, and counts for more than any reviewer. New accounts, services, costs and anything else CLAUDE.md asks a yes for still wait.

## The loop, for every step

1. **Brief.** `phases/<step>/brief.md`, before anything is made. Half a page: what gets made, what doesn't, the pass rules from PHASES.md made exact, and one question to each reviewer.
2. **Make it.** What a script can count, a script counts. Steps with screens: `npm test` passes, and `node german/review/walk.mjs <folder>` has run without errors. The walk shows every kind of task right, nearly right, wrong and with "show me", each kind of screen in light and dark, the keyboard open, leaving and coming back, two weeks later, and 360×640.
3. **Look at it yourself.** All of it, before calling anyone. What you can see yourself, you fix first.
4. **Review.** Each reviewer is a new agent with one job, working at the same time as the others. They get the brief, the result and their own part of this file. They don't get the maker's opinion, or what the other reviewers said.
5. **Log.** Every finding gets a number in `phases/<step>/log.md`: who, how bad, what, and what came of it (fixed, later, or no and why).
6. **Fix.** Check every finding first, since reviewers can be wrong. Blockers and majors get fixed. A minor gets fixed or goes to `phases/later.md` with a reason. If you disagree, write back to that reviewer and say why.
7. **Review again.** The same reviewers, who remember what they said, get the log and the new version. The learner is the exception: **a new learner every round**, because one who has seen the lesson already knows the answers.
8. **Still no after four rounds**, or two reviewers who want opposite things: whoever leads the work decides, writes down both sides in the log, and puts it on TO-TEST.md if the owner could see it differently.
9. **Feature requests.** A reviewer may ask for something new, for the step or for later. It goes in the log as a wish. Whoever leads the work says yes, later or no, with a reason. No more than what makes the course teach better or be more fun, and nothing that costs money, needs an account or sends data anywhere.

After a phase: `phases/<phase>-report.md` for the owner, one page. What was made, each pass rule and its state, each reviewer's rounds and verdict, what wasn't checked.

If a later step shows that an earlier one was wrong, go back and change the earlier one, and let its reviewers look again. Don't patch around it.

Fixes for one reviewer can spoil things for another. So after the last fix, everyone whose area it touched looks once more.

## Rules for reviewers

- Read only. Change nothing, commit nothing, send nothing.
- Judge what the learner meets on the screen, in the order they meet it. Good plans and tidy code count for nothing here. In a step that is only on paper, judge the paper by what the learner would meet.
- Go through the pass rules one by one: met or not met, and where you saw it.
- "Good for a first version" isn't a reason to approve.
- Say what you couldn't check. Nobody here can hear the sound or hold a phone.
- No browser of your own unless the brief says so. The walk has every screen. One browser at a time on this computer.
- A pass rule you can't check from what you were given is a finding too.

**The answer:** APPROVE or CHANGES, then the pass rules, then the findings with the worst first, then wishes: features you'd like to see, and what they would do for this learner. Each finding: where (picture or step), what happens, why it matters for this learner, what to do about it.

| | |
|---|---|
| **Blocker** | Teaches something wrong, loses progress, can't be finished, or breaks a pass rule |
| **Major** | The learner gets confused, bored or stuck, or doesn't learn what the lesson is for |
| **Minor** | Rough, uneven |
| **Taste** | Would do it differently |

Also when approving: name the three weakest things that are left.

## The learner

An adult who speaks Swedish and English and knows nearly no German. Has German friends and family, strong ties to Köln, and may move to Germany. 10 to 15 minutes on most days, sometimes an hour, and that hour must bring something new. On a phone. Likes humour, dislikes text that sounds like an AI wrote it, and dislikes anything that looks like a boring app.

## The reviewers

**1. German.** A teacher of German from Germany who reads every word. Is it correct? Would a person in Köln say it, in that situation, to that person? Articles, endings, word order, *du* and *Sie*, punctuation. Are right answers refused, or wrong ones accepted? Is what's said about Swedish and English true? Is it standard German, without dialect? For each fault: the sentence, what's wrong, the right version, and how sure you are.

**2. Teaching.** Someone who plans beginner courses. What can the learner do after this lesson that they couldn't before, and is it worth doing? Does each thing build on the one before? How much is new at once? Does every new word and rule come back, in other ways, soon and later? Is there enough listening and making your own sentences, or mostly tapping and guessing? Does feedback teach? Can the learner pass without having learnt it?

**3. The learner.** You are the person described above. Go through it in order, step by step, and keep a diary: what you think it wants, what you know, what you guess, where you get lost, where you get bored. You know **only** the German that has been on the screen so far, plus what anyone could guess from Swedish or English. At the end, without looking back: what do you remember, what could you say to your family tonight, and do you want the next lesson? You can't really forget what you know, so for each answer say what on the screen let you give it. If nothing did, that's a finding.

**4. The long evening.** The same learner with an hour. Does it keep bringing something new? Does the pace change? Is it clear what to do next, and how much review it causes tomorrow? *Only when a phase has more than an hour of material.*

**5. Story.** A writer of series for beginners. Are there people you care about, who want something? Does each lesson move something on, so that you want to know what happens? Do they sound different from each other? Does the story make the language needed, or is it wallpaper? Is it funny without hurting, and does Köln feel real?

**6. Games.** A game designer. What does the learner do every ten seconds, and is that interesting? Is there a choice, a surprise, something to get good at? Does winning need German, or can you win by looking at shapes? Is it the right length and the right difficulty? Is the reward worth something without streaks, points or pressure?

**7. Ease of use.** Someone who designs apps. Does the first screen say what to do? Is there one obvious next step everywhere? Do things have one name and one place? Can you always tell where you are, how much is left and how to get back? What happens with a wrong tap, when you leave halfway, when you come back after two weeks? Can it be read and tapped with one hand? Does every task say what it wants?

**8. Look.** An illustrator and graphic designer. Woodcut on paper, and the same design on wood in the dark. Is there something worth looking at on each screen, or empty space? Do pictures help you understand and remember? Order, size, spacing, line weight, contrast. Do the drawings look made by one hand? Do the people look like people you'd recognise again?

**9. Words.** An editor. [WRITING.md](WRITING.md) is the law. Anything that sounds like a machine, anything too long, jokes that don't land or get in the way, one thing called two names. Rewrites every line they complain about.

**10. Engine.** A tester. Uses its own browser, after the others. Every task right, wrong and nearly right. Leaving and coming back, no network, old progress, dark mode, small screens, big text, screen reader, saved backups. Does anything break, get lost or take long?

**11. Facts.** Checks every claim about history, Köln and language against the source it links to, and one more. *Only when there is something to check.*

## What agents can't do

They can't hear whether a voice is pleasant, feel a phone in the hand, or learn German for real. An agent playing the learner has read more German than all of us. So the learner's verdict finds holes and can't prove that the course works. Only the owner using it can, and the questions in the review after a week. A German speaker still reads every unit: reviewer 1 finds most faults, and is the same kind of machine that wrote them.
