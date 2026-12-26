// The storefront's content. A new app is one more entry here, plus its folder (with a version.json) and picture.
export const apps = [
  {
    name: 'Split', path: 'dela/', icon: 'dela/icons/icon.svg',
    android: 'https://github.com/Goose812/apps/releases/download/dela/split.apk',
    shot: { en: 'img/dela-en.png', sv: 'img/dela-sv.png' },
    en: {
      line: 'Share costs, keep it simple.',
      text: 'Add what you pay for on a trip or at home, and see who owes what. No ads.',
      news: 'Share a group with the family: tap Share, send the code, and everyone sees the same expenses. No login. The app was called Dela before.',
    },
    sv: {
      line: 'Dela på kostnader, enkelt.',
      text: 'Lägg in det ni betalar på resan eller hemma och se vem som är skyldig vad. Ingen reklam.',
      news: 'Dela en grupp med familjen: tryck på Dela, skicka koden, så ser alla samma utgifter. Ingen inloggning. Appen hette Dela tidigare.',
    },
  },
];

export const words = {
  en: {
    title: 'Apps for the family', open: 'Open', install: 'Install', iphone: 'Install on iPhone', android: 'Download for Android',
    androidNote: 'Open the file when it has downloaded. The first time, Android asks you to allow installs from your browser.', news: 'Version {v}, {d}', shot: 'The app on a phone',
  },
  sv: {
    title: 'Appar för familjen', open: 'Öppna', install: 'Installera', iphone: 'Installera på iPhone', android: 'Ladda ner för Android',
    androidNote: 'Öppna filen när den har laddats ner. Första gången frågar Android om du vill tillåta installation från webbläsaren.', news: 'Version {v}, {d}', shot: 'Appen på en telefon',
  },
};
