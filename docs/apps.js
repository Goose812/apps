// The storefront's content. A new app is one more entry here, plus its folder and picture.
export const apps = [
  {
    name: 'Dela', path: 'dela/', icon: 'dela/icons/icon.svg', version: '0.3', date: '2026-12-26',
    shot: { en: 'img/dela-en.png', sv: 'img/dela-sv.png' },
    en: {
      line: 'Share costs, keep it simple.',
      text: 'Add what you pay for on a trip or at home, and see who owes what. No ads.',
      news: 'Easier to install, also from Firefox on Android. Everything is saved on your own phone, so groups are not shared between phones yet.',
    },
    sv: {
      line: 'Dela på kostnader, enkelt.',
      text: 'Lägg in det ni betalar på resan eller hemma och se vem som är skyldig vad. Ingen reklam.',
      news: 'Enklare att installera, även från Firefox på Android. Allt sparas på din egen telefon, så grupper delas inte mellan telefoner än.',
    },
  },
];

export const words = {
  en: {
    title: 'Apps for the family', open: 'Open', install: 'Install', news: 'Version {v}, {d}', shot: 'The app on a phone',
  },
  sv: {
    title: 'Appar för familjen', open: 'Öppna', install: 'Installera', news: 'Version {v}, {d}', shot: 'Appen på en telefon',
  },
};
