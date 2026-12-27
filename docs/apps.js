// The storefront's content. A new app is one more entry here, plus its folder (with a version.json and an icon).
// androidOnly: there is no web version to open, just the download.
export const apps = [
  {
    name: 'Split', path: 'dela/', icon: 'dela/icons/icon.svg',
    android: 'https://github.com/Goose812/apps/releases/download/dela/split.apk',
    en: {
      line: 'Share costs, keep it simple.',
      text: 'Add what you pay for on a trip or at home, and see who owes what. No ads.',
      news: 'Invitations to a group now lead straight to installing Split.',
    },
    sv: {
      line: 'Dela på kostnader, enkelt.',
      text: 'Lägg in det ni betalar på resan eller hemma och se vem som är skyldig vad. Ingen reklam.',
      news: 'Inbjudningar till en grupp leder nu direkt till att installera Split.',
    },
  },
  {
    name: 'Media', path: 'media/', icon: 'media/icon.svg', androidOnly: true,
    android: 'https://github.com/Goose812/apps/releases/download/media/media.apk',
    en: {
      line: 'Photos, videos and PDFs, all in one.',
      text: 'Browse, edit, convert and shrink files right on the phone. Makes a video small enough for the chat app you send it with. No account, no ads and no internet access.',
      news: 'The same new look as the other apps, with pink as its own colour. Come back here for updates: the app has no internet access, so it can\'t tell you about them.',
    },
    sv: {
      line: 'Bilder, filmer och PDF:er på ett ställe.',
      text: 'Bläddra, redigera, konvertera och krymp filer direkt i telefonen. Gör en film lagom stor för chattappen du skickar den med. Inget konto, ingen reklam och ingen internetåtkomst. Appen är på engelska.',
      news: 'Samma nya utseende som de andra apparna, med rosa som egen färg. Titta här efter uppdateringar: appen har ingen internetåtkomst och kan inte säga till själv.',
    },
  },
  {
    name: 'Live', path: 'live/', icon: 'live/icons/icon.svg',
    android: 'https://github.com/Goose812/apps/releases/download/live/live.apk',
    en: {
      line: 'Weather, northern lights, alerts and a live map.',
      text: 'What is happening around you right now, in one place. Your position is rounded before it is used. No account and no ads. Planes and fire bans only work in the Android app.',
      news: 'New: one big map with rain radar, ships, planes, warnings, bathing places and earthquakes. Tonight\'s sky, electricity prices, air and pollen, slippery roads, and you choose what is on the first screen. In the Android app also notifications about alerts, a widget, and Look up, which tells you which plane you point the phone at.',
    },
    sv: {
      line: 'Väder, norrsken, larm och en levande karta.',
      text: 'Vad som händer runt dig just nu, på ett ställe. Din position avrundas innan den används. Inget konto och ingen reklam. Flygplan och eldningsförbud fungerar bara i Android-appen.',
      news: 'Nytt: en stor karta med regnradar, fartyg, flygplan, varningar, badplatser och jordbävningar. Himlen i natt, elpriser, luft och pollen, halka, och du väljer vad som visas på första sidan. I Android-appen även notiser om larm, en widget, och Titta upp, som säger vilket flygplan du riktar telefonen mot.',
    },
  },
  {
    name: 'Plants', path: 'plants/', icon: 'plants/icons/icon.svg',
    en: {
      line: 'Your plants, and how to care for them.',
      text: 'Keep a list of the plants you own with your own photos and notes. Look up light, water and temperature, and whether a plant is poisonous for people, cats or dogs. No account and no ads.',
      news: 'Identify a plant from a photo, with Pl@ntNet. The app now starts even when the phone or the connection is slow.',
    },
    sv: {
      line: 'Dina växter, och hur du sköter dem.',
      text: 'Håll reda på växterna du har, med egna foton och anteckningar. Se vad de behöver av ljus, vatten och värme, och om de är giftiga för människor, katter eller hundar. Inget konto och ingen reklam.',
      news: 'Känn igen en växt från ett foto, med Pl@ntNet. Appen startar nu även när telefonen eller uppkopplingen är seg.',
    },
  },
  {
    name: 'Travel', path: 'travel/', icon: 'travel/icons/icon.svg',
    en: {
      line: 'Buses, trains and flights from one search.',
      text: 'See when buses, trains and boats go, local ones too, in Sweden and the rest of Europe. For prices and tickets it takes you on to the right site. No account and no ads.',
      news: 'First version. Search for a trip, tap it to see every part, and save the ones you make often.',
    },
    sv: {
      line: 'Buss, tåg och flyg med en sökning.',
      text: 'Se när bussar, tåg och båtar går, även lokala, i Sverige och resten av Europa. För priser och biljetter tar den dig vidare till rätt sida. Inget konto och ingen reklam.',
      news: 'Första versionen. Sök en resa, tryck på den för att se alla delar och spara dem du gör ofta.',
    },
  },
  {
    name: 'Remote', path: 'remote/', icon: 'remote/icon.svg', androidOnly: true,
    android: 'https://github.com/Goose812/apps/releases/download/remote/remote.apk',
    en: {
      line: 'See what your phone can do, and do it.',
      text: 'Shows what is built into the phone and lets you test it. Works as a remote for the TV on phones with an infrared transmitter, and reads and writes NFC tags. No account, no ads and no internet access.',
      news: 'My phone is calmer, with symbols and less text. The tests now draw what the phone feels: a compass, a spirit level, light, height and more.',
    },
    sv: {
      line: 'Se vad telefonen kan, och använd det.',
      text: 'Visar vad som finns inbyggt i telefonen och låter dig testa det. Blir fjärrkontroll till tv:n i telefoner med infraröd sändare, och läser och skriver NFC-taggar. Inget konto, ingen reklam och ingen internetåtkomst.',
      news: 'Min telefon är lugnare, med symboler och mindre text. Testerna ritar nu det telefonen känner av: kompass, vattenpass, ljus, höjd och mer.',
    },
  },
];

// The store page's password, as SHA-256 of it in small letters. It only keeps passers-by out: the code and downloads are public.
export const lock = 'c2d37dd0575766e4deedf7ba072ad35b87e9223af01d2829a81960ba7164f606';

export const words = {
  en: {
    password: 'Password', enter: 'Continue', wrong: 'That is not the password.',
    title: 'Apps', all: 'All apps', menu: 'Menu', get: 'Download', open: 'Open', install: 'Install', iphone: 'Install on iPhone', android: 'Download for Android', androidOnly: 'Only for Android phones.', androidShort: 'Android only',
    androidNote: 'Open the file when it has downloaded. The first time, Android asks you to allow installs from your browser.', news: 'Version {v}, {d}',
  },
  sv: {
    password: 'Lösenord', enter: 'Fortsätt', wrong: 'Det är inte lösenordet.',
    title: 'Appar', all: 'Alla appar', menu: 'Meny', get: 'Ladda ner', open: 'Öppna', install: 'Installera', iphone: 'Installera på iPhone', android: 'Ladda ner för Android', androidOnly: 'Bara för Android-telefoner.', androidShort: 'Bara Android',
    androidNote: 'Öppna filen när den har laddats ner. Första gången frågar Android om du vill tillåta installation från webbläsaren.', news: 'Version {v}, {d}',
  },
};
