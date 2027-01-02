# 3.2 Judging answers, brief

What the app says to what somebody writes. The judge itself was made in 2.2 and 2.6 and has been through four rounds there. This step puts everything it says in one table, and reads it.

**What there is**
- [answers.md](answers.md): all 37 writing tasks, which are those of lesson 1, their second sentences and the first reviews. About 900 answers: right ones, right German that misses the task, a word from Swedish or English, a wrong form, a word left out, two that changed places, and nonsense. Beside each what the app says the first time, and the second
- `node german/check/answers.mjs` asks if the app still says the same. `npm test` with SLOW=1 does too
- `node german/check/judge.mjs german/phases/1.8/lesson1.mjs 2.7 "Bist neu du?"` tries an answer of your own. With *again* after the number: the second sentence. A second answer after the first is the second try

**New since 2.6**
- The same wrong answer twice: then the hint didn't help. Now comes another one, the right sentence with a gap where yours was wrong. After that the whole sentence, as before. This covers both wishes from 2.6, *another hint* and *a gap*. Three different mistakes don't happen in one task, since the second already gets the sentence
- A Swedish or English word in the middle of a right sentence is called that: "*Jag* is Swedish. You know the German word"
- Once the app knows your name, letters that are nobody's name are no longer "Right. This time a whole sentence"

**Done when**
1. Rules 15 and 16, for every row in the table
2. The German reviewer tries 30 more, half right and half wrong. No right one is called wrong, and no wrong one right
3. "I can't judge this one" comes to at most 1 in 10 of the answers somebody would really write. In the table it's 1 in 11, and nearly all of those are nonsense put there on purpose

**Not here:** the sound (3.5), and what the review asks when (3.3).
