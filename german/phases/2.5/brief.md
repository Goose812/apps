# 2.5 The voices, brief

**Gets made:** two or three voices for each of the six who speak in unit 1, and for the course itself. Each says the same ten lines from lesson 1, and some of their own. [try.py](try.py) makes them, in `.github/workflows/german-voices.yml`. [voices.html](../../../docs/german/next/voices.html) is where they can be listened to

**Decided, with the reason**
- **The voices come from Qwen3-TTS, and no longer from Piper.** Piper has one German voice that is good enough and free, a man, and no child. Qwen makes a voice out of a description in words. We gave it no recording of a real person. Its licence lets us keep and publish the recordings
- It runs in GitHub's computers, not on a phone and not on anybody's PC. About half a minute of work for each line. The app only holds finished recordings, so it works without a network
- From the description a first recording is made. After that the same voice says everything else from that recording, so a person sounds the same in lesson 1 and lesson 90
- Each person says every line with the same program that will speak in the app. What the designing program made is only what it starts from
- A speech recogniser writes down what it hears. Another one writes down the sounds. A third counts how alike two voices are
- The reviewers can't hear. What they can check is the licence, and the sounds as they're written down. **The ear is the owner's**, if possible with somebody German beside. Until then the course goes on with the first voice of each

**Doesn't get made:** the recordings for lesson 1 itself (3.5)

**Done when**
1. Every voice has at least nine of the ten lines heard right
2. Everybody can be told apart from everybody they talk to
3. The licence of every model has been read and allows it

**One question each**
- German: do the sounds say standard German? Which line or sound must be listened to before it is used?
- Facts: is every licence what the page says, and may the recordings be published in an open repository?
