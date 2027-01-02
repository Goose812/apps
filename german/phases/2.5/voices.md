# The voices

Listen here: [voices.html](https://gooseisloo.se/apps/german/next/voices.html). A is what the course goes on with. Nobody has listened to them yet, neither a person who speaks German nor anybody else. Everything below was measured by programs.

| Who | Voice | Should sound | Heard right | Pitch, Hz | Most like, among the A voices |
|---|---|---|---|---|---|
| Renate | A `renate-e` | Seventies, low, dry | 6 of 6 | 193 | Frau Nowak 0.91 |
|  | B `renate-d` |  | 12 of 12 | 208 | Frau Nowak 0.89 |
| Herr Pütz | A `puetz-b` | Sixty-three, deep, solemn | 12 of 12 | 104 | Kemal 0.92 |
|  | B `puetz-a` |  | 12 of 12, *ö* unsure | 115 | Kemal 0.73 |
| Kemal | A `kemal-b` | Thirties, light, hesitant | 12 of 12 | 108 | Paul 0.93 |
|  | B `kemal-a` |  | 12 of 12 | 99 | Herr Pütz 0.94 |
| Mila | A `mila-c` | Eight, sure of herself | 17 of 17 | 360 | Renate 0.78 |
|  | B `mila-a` |  | 12 of 12 | 286 | Renate 0.79 |
| Paul | A `paul-c` | Nineteen, friendly, out of breath | 6 of 6, *ö* unsure | 137 | Kemal 0.93 |
|  | B `paul-a` |  | 12 of 12 | 172 | Kemal 0.86 |
| Frau Nowak | A `nowak-a` | Fifties, precise, quiet | 12 of 12 | 184 | Renate 0.91 |
|  | B `nowak-b` |  | 12 of 12 | 172 | The course 0.88 |
| The course | A `course-c` | Forty, calm, for single words | 33 of 33, *ö* unsure | 175 | Frau Nowak 0.90 |
|  | B `course-d` |  | 5 of 5, *ö* unsure | 250 | Renate 0.92 |
|  | C `course-b` |  | 12 of 12 | 91 | Kemal 0.93 |

- **Heard right:** how many lines a speech recogniser (Whisper) wrote down word for word: those on the page, ten from lesson 1 for the older voices, and for Mila and the course the lines recorded for lesson 1. It knows German well, so it also guesses right when a sound is a little off. A second program writes down the sounds one by one
- ***ö* unsure:** that second program didn't hear an *ö* in *schön*, *möchte* or *Brötchen*. It often writes *ü* for *ö* in other voices too, so it may be the program. Ears have to decide
- **Pitch** is the middle of it, over the lines the comparing program used. It moves by some 20 Hz between one line and the next
- **Most like** is how alike a program finds two voices: 1 is the same person. Two recordings of one person usually lie above 0.9. Here several different people do too, so it can't tell these voices apart as well as it should

**What to listen for**
- *schön*, *möchte* and *Brötchen* in Paul A, the course A and B, and Herr Pütz B. The *ö* is round, as in Swedish *höst*
- The end of *Guten Tag*. It ends in a hard *k* sound
- *Bist du neu?* goes up at the end
- Kemal A and Paul A, 0.93, and they do talk to each other. Paul came out lower than before. If they sound like one person, Paul takes B
- Renate A and Frau Nowak A, 0.91. They meet too. Renate should be rougher
- Herr Pütz A and Kemal A, 0.92. Herr Pütz should sound older and slower

**What means nothing**
- A breath, a slightly different room, or one line being faster than another

## What they're made with

| What | Licence | Used |
|---|---|---|
| [Qwen3-TTS-12Hz-1.7B-VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | Apache 2.0 | Makes a voice from a description in words |
| [Qwen3-TTS-12Hz-1.7B-Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) | Apache 2.0 | Says every line in that voice |
| [Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE) `thorsten-medium` | CC0 | 10 of 10, tried, not chosen. The spare, if Qwen can't be used one day |
| Piper `thorsten-high`, `kerstin` | CC0 for the recordings, but built on top of a voice with narrower terms | Left out |
| Piper `mls` | CC BY 4.0 | Noise for short lines |
| Piper `pavoque` | Not for business use | Left out |
| [Chatterbox](https://huggingface.co/ResembleAI/chatterbox) | MIT | Not needed |
| Kokoro | Apache 2.0 | Has no German |

Read on 2 January 2027. **What follows from it:** the recordings may be kept and published, and nobody has to be named. The app says all the same that a computer made them. The descriptions are in [descriptions.md](descriptions.md). We gave the program no recording of a real person. What it learnt from is for its makers to say.

Two more were tried and left: `renate-f`, which wasn't finished when its time ran out, and the older ones in descriptions.md that aren't in the table.
