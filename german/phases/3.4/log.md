# 3.4 Without network, and on the home screen: log

## Round 1: Ease APPROVE, Words and Engine CHANGES

| # | Who | How bad | What | Now |
|---|---|---|---|---|
| 1 | Words | minor | "First German goes on your home screen" reads like a person | "Put the app on your home screen first. Then the story begins." |
| 2 | Both | minor | Whoever used 0.1 had to guess if anything comes along | "What you did there stays there, and doesn't count here. This one begins at lesson 1." |
| 3 | Words | minor | "The one on your home screen begins empty" | "The app on your home screen begins empty." |
| 4 | Ease | minor | On Android only Settings said that the app can go on the home screen | Once after a part too, when the phone has offered it |
| 5 | Ease | minor | The iPhone asks you to tap Add a second time | It's in the third step |
| 6 | Ease | minor | The copy's name and place weren't told | They are. The place is to be checked on a real iPhone |
| 7 | Ease | minor | If the app wasn't saved yet, nothing said so | "Not saved on this phone yet. Stay on the network a moment." |
| 8 | Ease | minor | Without network the plan still spoke of time for a video | It doesn't |
| 9 | Engine | major | Right after an update the server can hand out one old file. That mix was saved, and every later start was an empty page | Every file has its own mark. If one doesn't fit, nothing is kept, the version before stays, and the next start tries again |
| 10 | Engine | major | On a full phone, a look at another app threw you back to where the last save was | The app keeps what it has, and says in the lesson that the phone isn't saving |
| 11 | Engine | minor | A tab that stays open on an old version could drop what a newer one had saved | What a version doesn't know is carried along |
| 12 | Engine | minor | A first visit that was cut off stayed an empty page | After five seconds: "If nothing comes, the network was cut off. Try again" |

**Wish:** look for a new version when the app is shown again after a day: **yes**. It starts anew then, with number 23 in 3.1.

`review/offline.mjs` does 13 such things now, with an old file in an update and a cut-off start among them.
