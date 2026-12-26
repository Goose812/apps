// The storefront's content. A new app is one more entry here, plus its folder (with a version.json) and picture.
// androidOnly: there is no web version to open, just the download.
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
  {
    name: 'Media', path: 'media/', icon: 'media/icon.svg', androidOnly: true,
    android: 'https://github.com/Goose812/apps/releases/download/media/media.apk',
    shot: { en: 'img/media.png', sv: 'img/media.png' },
    en: {
      line: 'Photos, videos and PDFs, all in one.',
      text: 'Browse, edit, convert and shrink files right on the phone. Makes a video small enough for the chat app you send it with. No account, no ads and no internet access.',
      news: 'First version. Come back here for updates: the app has no internet access, so it can\'t tell you about them.',
    },
    sv: {
      line: 'Bilder, filmer och PDF:er på ett ställe.',
      text: 'Bläddra, redigera, konvertera och krymp filer direkt i telefonen. Gör en film lagom stor för chattappen du skickar den med. Inget konto, ingen reklam och ingen internetåtkomst. Appen är på engelska.',
      news: 'Första versionen. Titta här efter uppdateringar: appen har ingen internetåtkomst och kan inte säga till själv.',
    },
  },
];

export const words = {
  en: {
    title: 'Apps for the family', open: 'Open', install: 'Install', iphone: 'Install on iPhone', android: 'Download for Android', androidOnly: 'Only for Android phones.',
    androidNote: 'Open the file when it has downloaded. The first time, Android asks you to allow installs from your browser.', news: 'Version {v}, {d}', shot: 'The app on a phone',
  },
  sv: {
    title: 'Appar för familjen', open: 'Öppna', install: 'Installera', iphone: 'Installera på iPhone', android: 'Ladda ner för Android', androidOnly: 'Bara för Android-telefoner.',
    androidNote: 'Öppna filen när den har laddats ner. Första gången frågar Android om du vill tillåta installation från webbläsaren.', news: 'Version {v}, {d}', shot: 'Appen på en telefon',
  },
};
