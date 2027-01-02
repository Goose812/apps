# 3.3 Review, brief

What comes back, when, and in which sentence: the next day, the next week, and after two weeks away.

**How it works now**
- Each of the eight new words has its own date. A right answer makes the wait longer. What you only knew after a hint waits at most a third longer than before, or five days at the start. What went wrong comes back the next day
- On a day when words wait, the app picks as few sentences as it can that ask for all of them. A sentence counts for every word in it that you had to know yourself
- Every sentence has two versions, and they take turns. Of two sentences that do as much, the one you haven't had for longest comes
- What went wrong last time comes first. Except when that sentence has a word in it that is still to be asked for: nothing may give another answer away. Now and then no order avoids it. Then the word that was given away gets no credit, and waits until tomorrow
- *Komm rein!* comes when it's due, and no longer in every review
- At most one thing to listen for, at the end. It shows the words, so it gives no credit

**New at the end of a review**
- After the first: which of the eight you wrote without help, and which not yet
- "*Bist du* went wrong last time. Today you knew it", and what comes back tomorrow. This was wished for before the task, and would have given the answer there
- "Did you say it to somebody?", with *I said it to somebody* and *Not yet*

**To look at**
- [weeks.md](weeks.md): nine made-up people, sixty days each, with the app's own code. Only lesson 1 is made, so after the first week there are days with one thing. With more lessons they fill up: `phases/2.1/days.md` has whole courses of it
- `node german/check/weeks.mjs "Knows half"` prints one of them
- `node german/review/tap.mjs <your name> "the day after"` starts on the day after the lesson

**Done when**
1. Rules 8 and 37, by the made-up people
2. No word is asked for in a way that gives it away: not in the task, not in the one before
3. No sentence comes in the same version twice in a row

**Not here:** what the app says to a wrong answer (3.2), and the unit test (4).
