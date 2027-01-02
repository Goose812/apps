# 3.1 The player, log

## Round 1: engine and ease of use, both changes

| # | Who | How bad | What | Done |
|---|---|---|---|---|
| 1 | Engine | blocker | An old tab that the browser opens again stood in part 1 of a finished lesson, and finishing it moved your place back | It opens the start page, and a part that lies behind you moves nothing back |
| 2 | Engine | major | Sound off in part 1, on again in part 3: "9 of 8" | Whoever begins a part without sound has that listening task left out to the end of it |
| 3 | Engine | major | Chrome knows its voices a moment after the start. A reload on a listening task skipped it, and ended the lesson | The app waits for them, at most a second. A screen that was saved is never skipped |
| 4 | Engine | major | A double tap on *Go on* also pressed *Next* in the new part | Every new part waits a moment, like every new screen |
| 5 | Engine | minor | The phone's back button while looking back, then a reload: the start page | You stay in the lesson |
| 6 | Engine | minor | A damaged screen in the save: *Go on* did nothing | That screen begins again, and the rest stays |
| 7 | Engine | minor | *Can't listen now* on the last task ended the lesson | First a page that says it's left out, with *Sound on again* |
| 8 | Both | minor | The cross while looking back only led back to now | It leaves |
| 9 | Ease | major | Looking back at a sentence you had copied: "It goes like this:", and then nothing | It's there |
| 10 | Ease | minor | The same where the story goes on after the answer | It's there too |
| 11 | Ease | minor | Looking back didn't say at which screen | "You're looking back at screen 4", and a frame round its notch. The count at the top stays where you are |
| 12 | Ease | minor | A short video marked as done left the list at once | It stays until you leave the page |
| 13 | Ease | minor | Nothing said that you can look back | One line the first time something goes wrong: "To see an earlier screen, tap 5 of 10 at the top." |
| 14 | Ease | taste | With large text the name of the part took three lines | Two at most |

**Wish granted:** *One forward*, when you have gone back too far.

Numbers 1 to 8, 11 and 12 came from playing it in ways the scripts didn't. `review/places.mjs` does 29 such things now, and `next.mjs look` refuses a right sentence that is missing.

61 to 66 from 2.8: fixed, except 65, which is number 12 here, and 63, which needs a real iPhone.
