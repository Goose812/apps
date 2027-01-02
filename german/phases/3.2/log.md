# 3.2 What the app says to an answer: log

## Round 1: German and teaching, both CHANGES

The German reviewer tried 380 answers that weren't in the table. All of what was found is now a test in `check/judge.mjs`, in `FOUND`.

| # | Who | How bad | What | Now |
|---|---|---|---|---|
| 1 | German | blocker | Mila's lies: anything after *Du bist Mila* was right, also *du Katze ein* and *Ich bin Kemal* | What is left must be German from the lesson that is true there. Otherwise "*Du bist Mila* is right. This time only that." |
| 2 | German | blocker | *Guter Tag, Paul* counted as a spelling | A slip everywhere: "Look at the end of the word before it" |
| 3 | German | blocker | *Nein, bin ich nicht* was told that the order asks a question | Right, and this time the whole sentence |
| 4 | German | blocker | *Du bist nicht ich. Ich bin Robin* was a slip. *Du bist die Mila* was a word too many | Both are right. *Der* and *die* before a name are right in every task |
| 5 | German | blocker | *Du, bist du neu?*, *Hallo Tisch*, *Bist du das, Kemal?*, *Bitte? Komm rein!*, *Ich bin Robin. Du?* | All accepted, or "Right. This time …" |
| 6 | German | major | 3.4, second sentence: the reply spoke of Kemal, who isn't there | Paul. The check refuses a name that has been replaced |
| 7 | German | major | 3.7, second sentence: *Frau Schäfer* was called the wrong name | "Right, that's her. This time with the name she says." |
| 8 | German | major | *Komm hinein!* was said to mean the same | A slip, with the reason. *Herein* is still right |
| 9 | German | minor | *Tach*, *Moin*, *Grüß Gott*, *Herzlichen Dank*, *Wie war das?* couldn't be judged | They can |
| 10 | Teaching | major | The hint after the same wrong answer twice wrote out a whole word, which then counted as half remembered | It never writes out a word you hadn't written. You get the first letter of each: "*Ich b__ neu.* Three letters." |
| 11 | Teaching | minor | After a wrong order, the gap stood where nothing was wrong | No gap. "A question starts with *bist*." With only two words the answer comes at once |
| 12 | Teaching | minor | For *bin* and *bist* the second hint said less than the first | Number 10 |
| 13 | Teaching | minor | *We bitte?*: "Listen again", and there was nothing to listen to | "One letter is missing in the first." |

Found on the way: where the app looks for a name inside an answer, it only looked at the first place. Now at all of them.
