// The storefront's content. A new app is one more entry here, plus its folder and picture.
export const apps = [
  {
    name: 'Dela', path: 'dela/', icon: 'dela/icons/icon.svg', version: '0.1', date: '2026-12-26',
    shot: { en: 'img/dela-en.png', sv: 'img/dela-sv.png' },
    en: {
      line: 'Share costs, keep it simple.',
      text: 'Add what you pay for on a trip or at home, and see who owes what. No ads.',
      news: 'First version. Everything is saved on your own phone, so groups are not shared between phones yet.',
    },
    sv: {
      line: 'Dela på kostnader, enkelt.',
      text: 'Lägg in det ni betalar på resan eller hemma och se vem som är skyldig vad. Ingen reklam.',
      news: 'Första versionen. Allt sparas på din egen telefon, så grupper delas inte mellan telefoner än.',
    },
  },
];

export const words = {
  en: {
    title: 'Apps for the family', open: 'Open', install: 'Put it on your phone', news: 'Version {v}, {d}', shot: 'The app on a phone',
    installTitle: 'Put {app} on your phone', before: 'Do this before you add anything. The app on your home screen keeps its own data.', close: 'Close',
    iphone: ['Open this page in Safari and tap Open.', 'Tap the Share button. On newer iPhones it can be under the three dots.', 'Choose Add to Home Screen, then Add.'],
    android: ['Open this page in Chrome and tap Open.', 'Tap the three dots at the top.', 'Choose Add to Home screen, then Install.'],
  },
  sv: {
    title: 'Appar för familjen', open: 'Öppna', install: 'Lägg den på telefonen', news: 'Version {v}, {d}', shot: 'Appen på en telefon',
    installTitle: 'Lägg {app} på telefonen', before: 'Gör det här innan du lägger in något. Appen på hemskärmen har sina egna data.', close: 'Stäng',
    iphone: ['Öppna sidan i Safari och tryck på Öppna.', 'Tryck på Dela-knappen. På nyare iPhone kan den ligga under de tre prickarna.', 'Välj Lägg till på hemskärmen och sedan Lägg till.'],
    android: ['Öppna sidan i Chrome och tryck på Öppna.', 'Tryck på de tre prickarna högst upp.', 'Välj Lägg till på startskärmen och sedan Installera.'],
  },
};
