// What the grey app needs besides lesson 1: words to look up, a first review, something to hear, a piece about Köln, videos. node german/check/build.mjs puts it in docs/german/next/course.js
export default {
  // de, en, sv: what you can search for. note: when you say it, or a trap. line: where you met it. forms: what it turns into
  words: [
    { de: 'Guten Tag', en: 'hello, good day', sv: 'god dag, hej', note: 'To anybody, from morning to evening.', line: ['Paul, at the door', 'Guten Tag. Ich bin Paul.'] },
    { de: 'Hallo', en: 'hello, hi', sv: 'hej', note: 'To friends, and to most people you\'ve met before.', line: ['You, to whoever rings', 'Hallo, Paul. Bist du neu?'] },
    { de: 'Ich bin …', en: 'I am …, I\'m …', sv: 'jag är …', forms: 'ich bin · du bist', note: 'Also for your name.', line: ['Paul, at the door', 'Ich bin Paul!'] },
    { de: 'Du bist …', en: 'you are …', sv: 'du är …', forms: 'ich bin · du bist', note: 'To a friend, or to a child. In a question they change places: *Bist du neu?*', line: ['Mila, under the table', 'Bist du neu?'] },
    { de: 'Wie bitte?', en: 'sorry? what was that?', sv: 'va? förlåt?', note: 'For when you didn\'t catch it. Your voice goes up at the end.', line: ['Renate, and the coffee grinder', 'Wie bitte?'] },
    { de: 'Komm rein!', en: 'come in!', sv: 'kom in!', note: 'To one person you call *du*.', line: ['Renate, at the door', 'Komm rein!'] },
    { de: 'Danke', en: 'thanks, thank you', sv: 'tack', note: 'If somebody offers you something, *danke* alone can mean no.', line: ['Renate, when Paul has gone hoarse', 'Ah. Danke.'] },
    { de: 'neu', en: 'new', sv: 'ny', line: ['Mila, under the table', 'Bist du neu?'] },
    { de: 'Und du?', en: 'and you?', sv: 'och du?', note: 'The short way to ask back.', line: ['You, to Kemal', 'Ja, ich bin neu. Und du?'] },
    { de: 'ja', en: 'yes', sv: 'ja', line: ['You, to the table', 'Ja, ich bin neu.'] },
    { de: 'nein', en: 'no', sv: 'nej', line: ['Renate, to Paul and a glove', 'Nein, danke!'] },
    { de: 'ein Hund', en: 'a dog', sv: 'en hund', line: ['Mila, under the table', 'Ich bin ein Hund.'] },
  ],
  // The sentence for tonight, from memory. First in the next review
  tonight: { k: 'reply', fast: false, w: ['Komm rein!'], at: 'dooropen', sit: 'This evening a friend is at your door.', do: 'Ask them in.', ok: ['Komm rein!', 'Hallo! Komm rein!', 'Ja, komm rein!'] },
  // The tenth kind, with words from lesson 1. lie: which line. fix: what you write once you've found it
  lie: { k: 'lie', at: 'playring2', who: 'Mila', w: ['Ich bin', 'Bist du'], sit: 'Mila says three things. She wants to know if you\'re listening.', says: ['Ich bin Mila.', 'Du bist neu.', 'Du bist Kemal.'], lie: 2, do: 'Tap the one that isn\'t true.', hint: 'Who are you?', me: true, to: 'Mila',
    fix: 'Write it so that it\'s true.', ok: ['Ich bin <name>', 'Nein, ich bin <name>'], too: ['Ich bin nicht Kemal', 'Nein, ich bin nicht Kemal', 'Ich bin nicht Kemal. Ich bin <name>.', 'Nein! Ich bin nicht Kemal. Ich bin <name>.', 'Du bist nicht Kemal', 'Ich heiße <name>', 'Nein, ich heiße <name>'], slips: [{ if: '~du bist kemal|~ich bin kemal', say: 'That\'s what Mila would like. Say who you are.' }], react: 'She nods, and makes a note of it on her hand.' },
  listen: {
    kitchen: { at: 'playring', strip: 'Mila', shows: 'The kitchen, and you aren\'t in it. The suitcase stands on the floor. Mila is on her knees in front of it, with her ear against the lid.', de: 'Mila: Bist du neu? – Mila: … – Mila: Wie bitte?', q: 'Who doesn\'t answer?', pick: ['The suitcase', 'Renate', 'The cactus'], ok: 'The suitcase' },
  },
  // Köln, in short pieces. de: a line in German, with what it means
  koeln: {
    title: 'Is the Dom finished?',
    pieces: [
      { shows: 'The Dom from below, two towers. Scaffolding on one of them.', en: 'Köln began to build the Dom in 1248. Later the money ran out, and for about three hundred years nobody built on it.' },
      { shows: 'The Dom half built. On the unfinished tower stands a wooden crane.', en: 'It was called finished in 1880. That\'s 632 years. About a hundred people still work on it, and somewhere there is nearly always scaffolding.', de: ['Ist der Dom fertig? – Nein!', 'Is the Dom finished? No!'] },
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
