# The voices

Listen here: [voices.html](https://gooseisloo.se/apps/german/next/voices.html). A is what the course goes on with.

| Who | Voice | Should sound | Heard right | Pitch, Hz | Most like, among the A voices |
|---|---|---|---|---|---|
| Renate | A `renate-d` | Seventies, low, dry | 10 of 10 | 216 | The course 0.90 |
|  | B `renate-c` |  | 10 of 10 | 216 | Paul 0.95 |
|  | C `renate-a` |  | 10 of 10 | 222 | Frau Nowak 0.94 |
| Herr Pütz | A `puetz-b` | Sixty-three, deep, solemn | 10 of 10 | 96 | Kemal 0.82 |
|  | B `puetz-a` |  | 10 of 10 | 132 | Kemal 0.62 |
| Kemal | A `kemal-b` | Thirties, light, hesitant | 10 of 10 | 126 | Paul 0.88 |
|  | B `kemal-a` |  | 10 of 10 | 91 | Herr Pütz 0.93 |
| Mila | A `mila-c` | Eight, sure of herself | 4 of 4, see below | 314 | Renate 0.82 |
|  | B `mila-a` |  | 10 of 10 | 276 | Renate 0.83 |
|  | C `mila-b` |  | 10 of 10 | 356 | Renate 0.72 |
| Paul | A `paul-a` | Nineteen, friendly, out of breath | 10 of 10 | 184 | Kemal 0.88 |
|  | B `paul-b` |  | 10 of 10 | 198 | Herr Pütz 0.92 |
| Frau Nowak | A `nowak-a` | Fifties, precise, quiet | 10 of 10 | 188 | The course 0.96 |
|  | B `nowak-b` |  | 10 of 10 | 172 | The course 0.94 |
| The course | A `course-c` | Forty, calm, for single words | 4 of 4, see below | 195 | Frau Nowak 0.96 |
|  | B `course-a` |  | 10 of 10 | 254 | Mila 0.92 |
|  | C `course-b` |  | 10 of 10 | 92 | Herr Pütz 0.89 |

- **Heard right:** ten lines from lesson 1, written down by a speech recogniser (Whisper). For `mila-c` and `course-c` the run ended before all ten were counted. The four lines on the listening page were heard right. They get their ten before anything is recorded with them
- **Pitch** is the middle of it, measured on the four lines of the listening page
- **Most like** is how alike a program finds two voices: 1 is the same person. Two recordings of one person usually lie above 0.9. It is a hint, and ears decide

**What to listen for**
- Frau Nowak A and the course A are the two most alike, 0.96. They never talk to each other: the course only says single words. If they sound like one person, the course should take C, a man
- Renate A and Frau Nowak A, 0.89, do meet. Renate should be rougher
- Renate was meant to be lower. Every try came out around 215 Hz, and the description asked for 165 to 175
- Kemal A and Paul A, 0.88. Kemal is clearly lower

## What they're made with

| What | Licence | Used |
|---|---|---|
| [Qwen3-TTS-12Hz-1.7B-VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | Apache 2.0 | Makes a voice from a description in words |
| [Qwen3-TTS-12Hz-1.7B-Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) | Apache 2.0 | Says every line in that voice |
| [Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE) `thorsten` | CC0 | 10 of 10, tried, not chosen. The spare, if Qwen can't be used one day |
| Piper `kerstin` | CC0 | 5 of 10, not good enough |
| Piper `mls` | CC BY 4.0 | Noise for short lines |
| Piper `pavoque` | Not for business use | Left out |
| [Chatterbox](https://huggingface.co/ResembleAI/chatterbox) | MIT | Not needed |
| Kokoro | Apache 2.0 | Has no German |

Read on 2 January 2027. The descriptions are in [try.py](try.py), and no recording of a real person was given to the program.
