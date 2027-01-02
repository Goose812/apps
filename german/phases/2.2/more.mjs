// What the grey app needs besides lesson 1: words to look up, a first review, something to hear, a piece about Köln, videos. node german/check/build.mjs puts it in docs/german/next/course.js
export default {
  // de, en, sv: what you can search for. note: when you say it, or a trap. line: where you met it. forms: what it turns into
  words: [
    { de: 'Guten Tag', en: 'hello, good day', sv: 'god dag, hej', note: 'To anybody, from morning to evening.', line: ['Paul, at the door', 'Guten Tag. Ich bin Paul.'] },
    { de: 'Hallo', en: 'hello, hi', sv: 'hej', note: 'Fine with nearly everybody. *Guten Tag* is more formal.', line: ['Mila, under the table', 'Hallo! Bist du neu?'] },
    { de: 'Ich bin …', en: 'I am …, I\'m …', sv: 'jag är …', forms: 'ich bin · du bist', note: 'Also for your name.', line: ['Paul, at the door', 'Ich bin Paul!'] },
    { de: 'Du bist …', en: 'you are …', sv: 'du är …', forms: 'ich bin · du bist', note: 'To a friend, or to a child. In a question they change places: *Bist du neu?*', line: ['Mila, under the table', 'Bist du neu?'] },
    { de: 'Wie bitte?', en: 'sorry? what was that?', sv: 'va? förlåt?', note: 'For when you didn\'t catch it. Your voice goes up at the end.', line: ['Renate, and the coffee grinder', 'Wie bitte?'] },
    { de: 'Komm rein!', en: 'come in!', sv: 'kom in!', note: 'To one person you call *du*.', line: ['Renate, at the door', 'Komm rein!'] },
    { de: 'Danke', en: 'thanks, thank you', sv: 'tack', note: 'If somebody offers you something, *danke* alone can mean no.', line: ['Renate, when Paul has shouted his name', 'Ah. Danke.'] },
    { de: 'neu', en: 'new', sv: 'ny', line: ['Mila, under the table', 'Bist du neu?'] },
    { de: 'Und du?', en: 'and you?', sv: 'och du?', note: 'The short way to ask back.', line: ['You, to Kemal', 'Nein, ich bin neu. Und du?'] },
    { de: 'ja', en: 'yes', sv: 'ja', line: ['You, to the table', 'Ja, ich bin neu.'] },
    { de: 'nein', en: 'no', sv: 'nej', line: ['Renate, to Paul and his parcel', 'Nein, danke!'] },
    { de: 'ein Hund', en: 'a dog', sv: 'en hund', line: ['Mila, under the table', 'Ich bin ein Hund.'] },
  ],
  // The sentence for tonight, from memory. First in the next review
  tonight: { k: 'reply', fast: false, w: ['Komm rein!'], shows: 'Your own door at home, open. A friend stands on the mat in the rain.', strip: 'a friend on the mat', sit: 'This evening a friend is at your door.', do: 'Ask them in.', ok: ['Komm rein!', 'Hallo! Komm rein!', 'Ja, komm rein!'],
    slips: [{ if: '~komm in|~kom in', say: 'That\'s Swedish. The German starts the same, with two *m*. What did Renate say at the door?' }, { if: '~come in', say: 'That\'s English. What did Renate say at the door?' }, { if: '~kom rain|~kom rajn|~kåm rein|~com rein|~com rain', say: 'It sounds right. It has two *m*, and then *e* before *i*.' }, { if: '~kom rein', say: 'The second word is right. The first has two *m*.' }, { if: '~komm rain|~komm rajn|~komm rhein', say: 'It sounds right. The last word is written with *e* first, and no *h*.' }, { if: '~komm ren|~komm rin|~komm rei|~komm reen|~komm rine', say: '*Komm* is right. Look at the word after it.' }, { if: '~kommt rein|~komme rein|~kommen rein', say: 'The first word is too long. It stops after *m*.' }, { if: 'komm|rein', say: 'That\'s one of the two words.' }] },
  // The tenth kind, with words from lesson 1. lie: which line. fix: what you write once you've found it
  lie: { k: 'lie', at: 'play', who: 'Mila', w: ['Bist du'], sit: 'Mila wants to keep the cap. She says three things.', says: ['Du bist neu.', 'Ich bin Kemal.', 'Du bist <name>.'], lie: 1, do: 'Tap the one that isn\'t true.', hint: 'That one is true. Look at who each line is about: *ich* is Mila, *du* is you.', to: 'Mila',
    fix: 'Tell her what\'s true.', ok: ['Du bist Mila', 'Nein, du bist Mila'], too: ['Du bist nicht Kemal', 'Nein, du bist nicht Kemal', 'Nein! Du bist nicht Kemal. Du bist Mila.', 'Du bist nicht Kemal. Du bist Mila.', 'Nein, Mila', 'Du bist Mila, nicht Kemal', 'Hallo, Mila'], but: [{ if: 'ich bin <name>|nein ich bin <name>|ich bin neu|nein ich bin neu|ja ich bin neu', say: 'Right, but that\'s about you. This time say who she is.' }, { if: 'nein', say: 'Right so far. Now say who she is.' }], slips: [{ if: '~ich bin mila|~ich bin nicht', say: 'This is about her, and you\'re talking to her. So who goes first?' }], why: [{ if: '~ich bin', say: 'You wrote *ich bin*. To her it\'s *du bist*.' }], react: '*Schade.* (A pity.) She keeps the cap on.' },
  lie2: { k: 'lie', at: 'playring2', who: 'Mila', w: ['Ich bin', 'Bist du'], sit: 'Mila says three things. She wants to know if you\'re listening.', says: ['Ich bin Mila.', 'Du bist Mila.', 'Du bist <name>.'], lie: 1, do: 'Tap the one that isn\'t true.', hint: 'That one is true. Look at who each line is about: *ich* is Mila, *du* is you.', me: true, to: 'Mila',
    fix: 'Tell her who you are.', ok: ['Ich bin <name>', 'Nein, ich bin <name>'], too: ['Ich bin nicht Mila', 'Nein, ich bin nicht Mila', 'Ich bin nicht Mila. Ich bin <name>.', 'Nein! Ich bin nicht Mila. Ich bin <name>.', 'Ich heiße <name>', 'Nein, ich heiße <name>', 'Nein, du bist Mila', 'Nein, du bist Mila. Ich bin <name>.', 'Du bist Mila. Ich bin <name>.'], but: [{ if: 'nein', say: 'Right so far. Now say who you are.' }, { if: 'du bist mila', say: 'Right, that\'s Mila. This time say who you are.' }, { if: 'ich bin neu|nein ich bin neu', say: 'Right. This time your name.' }], slips: [{ if: '~du bist <name>', say: 'From you, *du* means Mila. You\'re talking about yourself, so which word goes first?' }, { if: '~du bist nicht', say: 'That\'s about Mila. You\'re talking about yourself, so which word goes first?' }, { if: '~ich bin mila', say: 'That isn\'t you. Say who you are.' }], why: [{ if: '~bin mila', say: 'You wrote *Mila*. That isn\'t you.' }, { if: '~du bist', say: 'You wrote *du bist*. About yourself it\'s *ich bin*.' }], react: 'She nods, and makes a note of it on her hand.' },
  // Who may come in: heard from the kitchen. In the second review
  come: { k: 'do', ear: true, who: 'Renate > the telephone, then Paul', w: ['Komm rein!', 'Danke'], shows: 'The kitchen door, half open. You can\'t see who stands outside. You hear Renate in the hall.', sit: 'Renate is on the phone, and the doorbell rings at the same time.', de: 'Renate: Ein Hund? Nein, danke! – Renate: Hallo, Paul. Komm rein!', do: 'Tap who may come in.', pick: ['The dog', 'Kemal', 'Paul', 'Mila'], ok: ['Paul'], hint: 'Listen for *Komm rein!*, and for the name right before it.', react: 'He asks who the dog was.' },
  listen: {
    kitchen: { at: 'playring', strip: 'Mila', shows: 'The kitchen, and you aren\'t in it. You see Mila\'s back. She is talking, and you can\'t see to whom.', then: 'The same kitchen from the other side. Mila is on her knees in front of your suitcase, with her ear against the lid.', secret: 'The suitcase', de: 'Mila: Bist du neu? – The suitcase: … – Mila: Wie bitte?', q: 'Who doesn\'t answer?', hint: 'Look at what she asks. Who in this kitchen could be new?', pick: ['The suitcase', 'Renate', 'Kemal'], ok: 'The suitcase', react: 'She writes it down: the suitcase is shy.' },
  },
  // Köln, in short pieces. de: a line in German, with what it means
  koeln: {
    title: 'Is the Dom finished?',
    pieces: [
      { shows: 'The Dom half built. On the unfinished tower stands a wooden crane.', en: 'Köln began to build the Dom in 1248. Later the money ran out, and for about three hundred years nobody built on it.' },
      { shows: 'The Dom from below, two towers. Scaffolding on one of them.', en: 'It was called finished in 1880, 632 years after they began. About a hundred people still work on it, and somewhere there is nearly always scaffolding.', de: ['Ist der Dom fertig? – Nein!', 'Is the Dom finished? No!'] },
      { shows: 'The square in front, people, and a door that looks small.', en: 'People in Köln say that the world ends when the Dom is done. So nobody is in a hurry.', de: ['Und wo ist die Tür? – Unten!', 'And where is the door? At the bottom!'] },
    ],
    from: [['The Dom\'s own workshop (PDF, in German)', 'https://www.koelner-dom.de/fileadmin/media/PDF/newsroom/Geschichte_der_Koelner_Dombauhuette.pdf'], ['deutschland.de, in German', 'https://www.deutschland.de/de/topic/kultur/koelner-dom-geschichte-bedeutung-architektur']],
  },
  // after: how many lessons you've done when it fits
  videos: [
    { min: 2, after: 1, title: 'Nicos Weg, episode 1: Hallo!', by: 'Deutsch lernen mit der DW', in: 'in German', why: 'Nico says *Hallo* and who he is. You know both.', url: 'https://youtu.be/dC6ZGLzdaTs' },
    { min: 8, after: 0, title: 'How to pronounce the German "R"', by: 'rewboss', in: 'in English', why: 'For *Renate* and *rein*.', url: 'https://youtu.be/mRKvpqOEbvU' },
    { min: 9, after: 0, title: 'Why Germans and Swedes Don\'t Understand Each Other', by: 'Language Crossroads', in: 'in English', why: 'How two languages that were nearly the same drifted apart.', url: 'https://youtu.be/yx3KPOjluPg' },
    { min: 11, after: 0, title: 'How to pronounce German Umlauts in 10 minutes!', by: 'Feli from Germany', in: 'in English', why: '*ä*, *ö* and *ü*. With Swedish you have most of it already.', url: 'https://youtu.be/BoFEG5h7d-o' },
    { min: 15, after: 2, title: 'Introduce Yourself in Slow German', by: 'Easy German', in: 'in slow German', why: 'Names, towns, and where people are from.', url: 'https://youtu.be/huwi-cjPPXU' },
    { min: 18, after: 0, title: 'Similarities Between German and Swedish', by: 'Bahador Alast', in: 'in English', why: 'A German and a Swede guess each other\'s words.', url: 'https://youtu.be/xxehL4Sxqcw' },
    { min: 21, after: 0, title: '1: Saying how you are feeling', by: 'Coffee Break German, a podcast', in: 'in English', why: 'Greetings, slowly, with a teacher and somebody who learns.', url: 'https://shows.acast.com/coffeebreakgerman/episodes/099c7732-6b5a-4616-9bd9-0cac8d696b12' },
    { min: 24, after: 2, title: '3: Saying where you are from', by: 'Coffee Break German, a podcast', in: 'in English', why: '*Ich komme aus*, with a few more countries.', url: 'https://shows.acast.com/coffeebreakgerman/episodes/a8cf3cd0-bea0-4196-b799-38b4782a64e0' },
  ],
  write: { q: 'Who have you met today? Write three short sentences, to anybody you like.', begin: ['Hallo! Ich bin ', 'Bist du '] },
}
