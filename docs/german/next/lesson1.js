// Written by german/check/build.mjs from german/phases/1.8/lesson1.mjs. Change that.
export default {
 "id": "1.1",
 "title": "The third floor",
 "tonight": "Komm rein!",
 "when": "When a friend is at the door.",
 "before": "You stand in the street with a suitcase, because of a garden. Nobody here knows who you are.",
 "now": "Your name is on the doorbell, and a girl from under the table knows it.",
 "open": "Something in Lotte's box goes clonk.",
 "last": "Your name is on the doorbell. Mila wrote it, the girl who was under the table. In your great-aunt Lotte's box something goes clonk, and Renate won't have it opened.",
 "new": [
  "Guten Tag",
  "Ich bin",
  "Wie bitte?",
  "Komm rein!",
  "Danke",
  "Bist du",
  "neu",
  "Und du?"
 ],
 "know": [
  "Hallo",
  "ja",
  "nein",
  "Hund"
 ],
 "names": [
  "Renate",
  "Mila",
  "Kemal",
  "Paul",
  "Lotte"
 ],
 "words": [],
 "whole": [
  {
   "at": "dooropen",
   "title": "At the door",
   "lines": [
    [
     "Paul",
     "Guten Tag. Ich bin Paul."
    ],
    [
     "Renate",
     "Wie bitte?"
    ],
    [
     "Paul",
     "Ich bin Paul!"
    ],
    [
     "Renate",
     "Ah. Danke."
    ],
    [
     "you",
     "Guten Tag. Ich bin <name>."
    ],
    [
     "Renate",
     "Komm rein!"
    ],
    [
     "you",
     "Danke!"
    ]
   ]
  },
  {
   "at": "cloth2",
   "title": "In the kitchen",
   "lines": [
    [
     "Renate",
     "Nächster Halt: Küche. Bitte alle aussteigen!"
    ],
    [
     "you",
     "Wie bitte?"
    ],
    [
     "The table",
     "Hallo! Bist du neu?"
    ],
    [
     "you",
     "Ja, ich bin neu."
    ],
    [
     "The table",
     "Ich bin ein Hund. Und du?"
    ],
    [
     "you",
     "Ich bin <name>. Und du?"
    ]
   ]
  }
 ],
 "says": [
  "Guten Tag. Ich bin <name>.",
  "Ja, ich bin neu. Und du?"
 ],
 "does": {
  "Guten Tag": "is a greeting.",
  "Hallo": "is a greeting.",
  "Wie bitte?": "is for when you didn't catch it.",
  "Komm rein!": "lets somebody in.",
  "Danke": "is for thanking.",
  "Und du?": "asks back.",
  "Bist du neu?": "asks if somebody is new.",
  "Ich bin neu": "says that you're new."
 },
 "free": [
  "Ich bin <name>",
  "Ich bin neu",
  "Ich bin neu hier",
  "Ich bin auch neu",
  "Ich bin auch neu hier",
  "Und du?",
  "Guten Tag",
  "Hallo",
  "Danke",
  "Wie bitte?",
  "Ich bin ein Hund",
  "Freut mich",
  "Entschuldigung",
  "Sorry"
 ],
 "extra": [
  "nicht",
  "sehr",
  "heute",
  "jetzt",
  "da",
  "auch",
  "hier",
  "gern",
  "schon",
  "noch",
  "leider",
  "ganz",
  "so",
  "mal",
  "oder"
 ],
 "strict": [
  "danke"
 ],
 "typos": [
  "nue",
  "noi",
  "noj",
  "noy",
  "nei",
  "nui",
  "neuh",
  "nju",
  "nö",
  "nou"
 ],
 "not": [
  "guter",
  "gutes",
  "gutem",
  "dank",
  "dankt",
  "bitter",
  "biete",
  "bitten",
  "tanke",
  "neue",
  "kein",
  "dein",
  "rind",
  "hand",
  "tage"
 ],
 "rule": {
  "id": "bin-bist",
  "forms": [
   "bin",
   "bist"
  ],
  "strict": [
   "bin",
   "bist"
  ],
  "tried": [
   "müde",
   "neu",
   "ein Hund",
   "Paul",
   "hier"
  ],
  "text": "With *ich* it is *bin*, with *du* it is *bist*. English changes too: I am, you are. Ask yourself: am I talking about me or you?",
  "more": "Swedish has *är* for both. In a question *du* and *bist* change places: *Bist du neu?*"
 },
 "pics": {
  "street": "A street in the afternoon, seen from the pavement. A door with four bells. At the edge a suitcase, and the toes of two boots that are yours. It's drawn from your eyes: you are never in it. The app sets the names on the bells.",
  "stairs": "The stairs from below. Paul from behind, in a peaked cap, holds a parcel up to an open door. In the door a tall thin woman in profile, long nose, short hair brushed up. Her hands are at her sides.",
  "grinderoff": "The same, but the coffee grinder stands still.",
  "grinder": "The same door, at an angle, so that you see past her into the kitchen. The woman holds a hand behind her ear. Behind her, on a worktop, a coffee grinder shakes so that the beans jump.",
  "door": "The same door, close. The woman fills it. She looks at you. Her hand is on the handle.",
  "dooropen": "The same door, wide open, and she has stepped aside. Light from a kitchen. Her elbow is bent, and she points in with a soup ladle.",
  "paul": "Paul on the stairs, from the chest up, turned to you. He is young, with a few hairs on his chin that aren't a beard yet, a peaked cap pushed back and round to one side, hair stuck to his forehead, a bag strap across his chest. The umbrella under his arm is a layer of its own, and only there in the second tries of 1.10 and 3.2.",
  "paulback": "The open door. Renate stands in it in profile and looks past you to the left. At the left edge, on the top step, Paul from the chest up, turned to her, without his parcel, his mouth open. He is nearer to you, so his face is as large as hers, and his cap reaches her chin. Both heads are in the upper third. In the second try he holds up a glove beside his face.",
  "paulglove": "The same door and the same two people. Paul holds up a red glove that isn't his.",
  "paulparcel": "The same door and the same two people, and now Paul holds the parcel up in front of him with both hands. Renate stands in the door, her hands at her sides. Nobody shakes their head.",
  "kitchen": "A kitchen. In front Renate in profile, from the chest up, one arm bent, with a soup ladle held up in her fist, her mouth open. Behind her a table with a cloth, and two small boots that stick out under it. On the worktop the coffee grinder, whose beans jump only in the second try of 2.2. A cactus in its paper on the windowsill, a calendar with a tram on the wall.",
  "cloth": "The table, close. Two small boots under the cloth. In a narrow gap in it two eyes. A plate with three biscuits stands on the edge.",
  "cloth2": "The same, with the gap wider. A lot of hair, two eyes that look towards Renate, and a hand among the biscuits. The cloth hides the rest of the face.",
  "cloth3": "The same. The plate has two biscuits, and there are crumbs on the boots.",
  "wuff": "The same, and now a biscuit lies on the floor in front of the boots.",
  "hands": "Two hands. One points at its own chest, and over it stands *ich bin*. One points out of the picture at you, and over it stands *du bist*.",
  "cactus": "The cactus on the windowsill, close, in its paper, with a bow.",
  "mila": "A small girl stands beside the table, her chin at the height of its edge. All her hair is tied up on top, so that it sprays out like the leaves of a carrot. A gap in her teeth, crumbs on her jumper, the cloth over one shoulder. She has a pencil, and writes on her hand.",
  "men": "The door from inside. A man with ears that stick out, a small rolled cap, a short beard and a pencil behind one ear. He holds your suitcase, and on top of it a shoebox. He is bent like a question mark.",
  "kemal": "Kemal from the chest up. He leans on the door frame with his cap crooked, and looks down to where your empty hands would be. The suitcase and the shoebox stand beside him.",
  "playring": "The kitchen. The suitcase in the middle of the floor, with the shoebox on it. Mila half turned away, so that you see her cheek, one ear and all her hair. One finger presses a bell nobody can see. Kemal on the edge of a chair, with his cap on and the pencil behind his ear.",
  "play": "The same. Mila has turned round. She has Kemal's rolled cap down over her eyes. It sits in front of the tuft, and the hair sprays out behind and above it. Under it you see her nose and the gap in her teeth. His pencil is behind her ear, and her chin is pressed to her chest. Kemal is bareheaded, and his ears stick out more than ever.",
  "playring2": "Mila alone in the doorway, from the chest up, her chin down in her collar. No cap and no pencil.",
  "hall": "The hall. Renate at a telephone on the wall, in profile. Behind her a tall cupboard. When 3.6 is answered, and in its second try, the shoebox stands on top of it.",
  "hall2": "The same hall. Now the shoebox stands on top of the tall cupboard.",
  "paulring": "Kemal in the doorway, very straight, his cap on, the pencil back behind his ear, both hands behind his back. Mila on a chair, her arms folded. The suitcase lies on its side. The shoebox is gone.",
  "paulgame": "The same. Now he holds out a cushion like a parcel. It has round corners, a button in the middle and a tassel at each corner.",
  "milaknock": "Mila in the doorway, her chin on her chest, one hand up to knock.",
  "miladoor": "The open door from inside, seen from the hall. Mila from behind, a hand behind her ear like Renate. On the landing Paul bends down to her with empty hands, his face towards you.",
  "bells": "Two pictures, one above the other. Above: the bells, and under the top one a slip of paper with your name, in a child's handwriting, as wide as the plate. A long name goes on two lines, never under 16 px. If you said you were a dog, there's a dog beside it. Below: the hall, close. Mila from the chest up, her ear against the side of the shoebox on top of the cupboard. LOTTE stands on the rim of the lid, in capital letters, set by the app. Both are as wide as the phone, and each is at most 150 px high at 360×640."
 },
 "strip": {
  "street": "the bells",
  "stairs": "Paul",
  "grinder": "Renate and her hand",
  "grinderoff": "Renate and her hand",
  "door": "Renate",
  "dooropen": "Renate",
  "paul": "Paul's face",
  "paulback": "both faces",
  "paulglove": "the glove and both faces",
  "paulparcel": "both faces",
  "kitchen": "Renate",
  "cloth": "the two eyes",
  "cloth2": "the eyes and the hair",
  "cloth3": "the eyes and the plate",
  "wuff": "the biscuit",
  "hands": "both hands",
  "cactus": "the cactus",
  "mila": "Mila",
  "men": "Kemal",
  "kemal": "Kemal",
  "playring": "Mila",
  "play": "Mila",
  "playring2": "Mila",
  "hall": "Renate and the telephone",
  "hall2": "the shoebox",
  "paulring": "Kemal",
  "paulgame": "Kemal and the cushion",
  "milaknock": "Mila",
  "miladoor": "Mila and Paul",
  "bells": "the slip"
 },
 "drawn": {
  "Komm rein!": "an open door and a hand that waves you in",
  "Wie bitte?": "a hand behind an ear",
  "neu": "the cactus in its paper",
  "Danke": "two hands take a parcel from two others"
 },
 "common": [
  {
   "right": true,
   "has": "<name>",
   "if": "~ich heiße <name>|~ich heisse <name>|~mein name ist <name>|~ich heiss <name>|~ich bin's|~ich bins",
   "say": "Right. This time the way Paul said it."
  },
  {
   "right": true,
   "about": "you",
   "if": "?~du bist <name>|?~du bist neu|?~du bist auch neu|?~du bist kemal|?~du bist paul",
   "say": "Right. People do ask like that. This time let *du* and *bist* change places."
  },
  {
   "about": "me",
   "has": "<name>",
   "if": "~ich bin heiße <name>|~ich bin heisse <name>|~ich bin heiß <name>|~ich bin heiss <name>|~ich bin heißt <name>|~ich bin heisst <name>",
   "say": "Those are two ways in one. Paul used only *ich bin*, and then his name."
  },
  {
   "right": true,
   "has": "danke",
   "if": "ich danke|ich danke dir|ich danke ihnen",
   "say": "Right. This time only the short word."
  },
  {
   "right": true,
   "has": "danke",
   "if": "~danke schön|~dankeschön|~vielen dank|~danke sehr|~danke dir",
   "say": "Right. This time only the short word."
  },
  {
   "right": true,
   "has": "rein",
   "if": "~komm herein",
   "say": "Right. It means the same. This time the shorter word."
  },
  {
   "right": true,
   "has": "rein",
   "if": "~kommen sie rein|~kommen sie herein",
   "say": "Right, to somebody you don't know. This time the way Renate said it to you."
  },
  {
   "right": true,
   "has": "guten tag",
   "only": "guten tag",
   "if": "hallo|hallo renate|hallo frau schäfer",
   "say": "Right. This time the way Paul said it."
  },
  {
   "right": true,
   "if": "~guten morgen|~guten abend",
   "say": "Right at another time of day. It's afternoon."
  },
  {
   "about": "you",
   "has": "neu",
   "if": "du neu|du auch neu|~tag du neu|~hallo du neu|~kemal du neu|~paul du neu",
   "say": "A word is missing. It goes first when you ask."
  },
  {
   "has": "danke",
   "if": "dank|danka|danki|danker|dankt|danken",
   "say": "Look at the end of the word."
  },
  {
   "has": "guten tag",
   "if": "~hello|~hallå|~hej|~hejsan",
   "say": "The greeting isn't German yet. You know two that fit."
  },
  {
   "right": true,
   "if": "~und sie",
   "say": "Right, to somebody you don't know. Here everybody says *du*."
  },
  {
   "about": "you",
   "if": "~ist du",
   "say": "*Du* is right. The word with it has one letter more, at the start."
  },
  {
   "about": "me",
   "if": "~ich bist",
   "say": "Me or you? You're talking about yourself, so *ich* is right. Look at the word after it."
  },
  {
   "about": "me",
   "has": "neu",
   "if": "~ich bin nue|~ich bin noi|~ich bin noj|~ich bin noy|~ich bin nei|~ich bin nui|~ich bin neuh|~ich bin nju|~ich bin nö|~ich bin nou|~ich bin new|~ich bin ny",
   "say": "*Ich bin* is right. Look at how the word after it is written. The table used it when it asked you."
  },
  {
   "about": "me",
   "if": "~du bin|~bin du|~bist ich|~du bist <name>|~du bist neu|~du bist ein hund|~du bist auch neu",
   "say": "Me or you? You're talking about yourself. In English you'd start with I. Which German word is that?"
  },
  {
   "about": "me",
   "if": "~ich ben|~ich been|~ich binn|~ich bien|~ich biin|~ich bn|~ich bi|~ich bim|~ich bis",
   "say": "*Ich* is right. Look at the word after it. It has three letters, and starts with *bi*."
  },
  {
   "about": "me",
   "if": "~ich är|~ich am|~ich is|~ich ist",
   "say": "*Ich* is right. What did Paul say between *ich* and his name?"
  },
  {
   "has": "<name>",
   "if": "ich <name>|hallo ich <name>|guten tag ich <name>|ich <name> und du|hallo ich <name> und du",
   "say": "*Ich* is right, and so is your name. A small word is missing between them."
  },
  {
   "about": "me",
   "if": "<name> bin ich|hallo <name> bin ich|guten tag <name> bin ich|<name> bin ich und du",
   "say": "The words are right. Start with *ich*."
  },
  {
   "about": "me",
   "if": "^bin ich|^ja bin ich|^nein bin ich|^hallo bin ich|^guten tag bin ich",
   "say": "That order asks a question. When you tell somebody, who goes first?"
  },
  {
   "about": "me",
   "if": "~bin ich",
   "say": "The words are right. Start with who it is."
  },
  {
   "about": "you",
   "if": "~du bist neu|~du bist auch neu|~du bist kemal|~du bist paul",
   "say": "That tells them. To ask, let *du* and *bist* change places."
  },
  {
   "about": "you",
   "if": "~ich bin kemal|~ich bin paul|~ich bin mila",
   "say": "That says it's you. You're asking somebody else. So which little word do you need?"
  },
  {
   "has": "rein",
   "if": "~komm hinein|~komm bitte hinein",
   "say": "*Hinein* is away from whoever speaks. At your own door you say a shorter word, the one Renate used."
  },
  {
   "has": "guten tag",
   "if": "~guter tag|~gutes tag|~gutem tag|~gute tag|~gut tag",
   "say": "*Tag* is right. Look at the end of the word before it."
  },
  {
   "has": "rein",
   "if": "~come rein|~come in",
   "say": "*Come* is English. The German word starts with *K*, and has two *m*."
  },
  {
   "has": "rein",
   "if": "~komm in|~kom in",
   "say": "*Komm* is how it starts. Think of Renate at the door. What was her last word?"
  },
  {
   "about": "you",
   "if": "~bin du|~du bin",
   "say": "Me or you? You're talking to somebody, so *du* is right. Look at the word beside it."
  },
  {
   "about": "you",
   "if": "~ich bist|~bist ich|~bin ich",
   "say": "Me or you? You're asking about somebody else. So which little word do you need?"
  },
  {
   "if": "~jag är <name>|~jag heter <name>|~mitt namn är <name>",
   "say": "That's Swedish. Think of Paul at the door. What did he say before his name?"
  },
  {
   "if": "~i am <name>|~i'm <name>|~my name is <name>",
   "say": "That's English. Think of Paul at the door. What did he say before his name?"
  }
 ],
 "parts": [
  [
   {
    "k": "scene",
    "at": "street",
    "en": "Your great-aunt Lotte has died. You met her once. She had a garden in Köln, and her garden club wants it emptied. Her neighbour Renate Schäfer has a room for you, on the third floor."
   },
   {
    "k": "do",
    "at": "street",
    "sit": "Four bells, and your hands are full.",
    "do": "Ring the right bell.",
    "free": true,
    "show": "Schäfer, 3. Stock · Nowak, 2. Stock · Kaya, 1. Stock · Becker",
    "tr": {
     "Becker": "",
     "Kaya": "",
     "Nowak": "",
     "Schäfer": "",
     "1 2 3 Stock": "floor"
    },
    "ok": [
     "Schäfer, 3. Stock"
    ],
    "react": "A buzz. *3. Stock* is three flights up, and there is no lift. Your suitcase stays down there.",
    "wrong": {
     "Becker": "*Nein!* says the wall. Nobody called Renate lives there.",
     "Kaya, 1. Stock": "Somebody is hammering, and doesn't hear you.",
     "Nowak, 2. Stock": "*… Guten Tag?* says the wall, after a while. And then nothing more."
    },
    "hint": "Look for the third floor."
   },
   {
    "k": "catch",
    "at": "stairs",
    "later": {
     "sit": "Paul is at Renate's door with a parcel.",
     "pick": [
      "She can't hear him",
      "She doesn't want the parcel",
      "He has forgotten his name"
     ]
    },
    "ear": true,
    "heardFirst": true,
    "w": [
     "Guten Tag",
     "Ich bin",
     "Wie bitte?",
     "Danke"
    ],
    "who": "Paul > Renate",
    "form": "neutral",
    "sit": "Somebody is at her door already, with a parcel.",
    "de": "Paul: Guten Tag. Ich bin Paul. – Renate: Wie bitte? – Paul: Ich bin Paul! – Renate: Ah. Danke.",
    "tr": {
     "Ah": ""
    },
    "do": "Listen. What goes wrong?",
    "pick": [
     "She can't hear him",
     "She doesn't want the parcel",
     "He's on the wrong floor"
    ],
    "ok": [
     "She can't hear him"
    ],
    "deaf": {
     "said": "Paul: Guten Tag. Mila? – Renate: Nein! – Paul: Ah. Danke.",
     "pick": [
      "She can't hear him",
      "She doesn't want the parcel",
      "He's on the wrong floor"
     ],
     "ok": "He's on the wrong floor",
     "hint": "Who is he looking for? And what does she say?"
    },
    "hint": "What does she say right after his name? It goes up at the end.",
    "stay": true,
    "again": {
     "w": [
      "Guten Tag",
      "Ich bin",
      "Danke"
     ],
     "at": "paulparcel",
     "later": {
      "pick": [
       "She can't hear him",
       "She doesn't want the parcel",
       "He has forgotten his name"
      ]
     },
     "who": "Paul > Renate",
     "hint": "What is the first word she says after his name?",
     "de": "Paul: Guten Tag. Ich bin Paul. – Renate: Nein, danke!",
     "react": "Paul takes the parcel down again. All three floors.",
     "sit": "Paul tries once more, with another parcel.",
     "do": "Listen. What goes wrong?",
     "ok": [
      "She doesn't want the parcel"
     ]
    },
    "react": "Paul squeezes past you on the stairs."
   },
   {
    "k": "words",
    "at": "grinder",
    "w": [
     "Guten Tag",
     "Ich bin",
     "Wie bitte?"
    ],
    "who": "Paul > Renate",
    "form": "neutral",
    "de": "Paul: Guten Tag. Ich bin Paul. – Renate: Wie bitte? – Paul: Ich bin Paul! – Renate: Ah. Danke.",
    "how": "The same four lines. And now you see why: she has the coffee grinder on.",
    "means": {
     "Wie bitte?": "Sorry? What did you say?",
     "Ich bin": "I am, or I'm",
     "Guten Tag": "Hello. Swedish *god dag*, but people still say it"
    }
   },
   {
    "k": "reply",
    "at": "door",
    "m": [
     "Guten Tag"
    ],
    "sit": "Your turn. She stands in the door and looks at you.",
    "do": "Greet her.",
    "ok": [
     "Guten Tag",
     "Guten Tag, Renate"
    ],
    "too": [
     "Guten Tag, Frau Schäfer"
    ],
    "but": [
     {
      "if": "tach|moin|moin moin|servus|grüß gott|grüß dich|grüezi",
      "say": "Right, people say that. This time the two words Paul used."
     },
     {
      "if": "~guten dag ich bin <name>|~god dag ich bin <name>|~guten dag ich heiße <name>",
      "say": "The name comes next. This time only the greeting. And look at *dag* once more."
     },
     {
      "if": "~guter tag ich bin <name>|~gutes tag ich bin <name>|~gute tag ich bin <name>|~gut tag ich bin <name>|~guter tag ich heiße <name>|~gute tag ich heiße <name>",
      "say": "The name comes next. This time only the greeting. And look at the end of its first word."
     },
     {
      "if": "~guten tag ich bin <name>|~guten tag ich heiße <name>|hallo ich bin <name>|guten tag wie geht es ihnen|guten tag wie geht es dir|guten tag wie geht's|hallo wie geht's",
      "say": "Right. This time only the greeting."
     },
     {
      "if": "~ich bin <name>|~ich heiße <name>",
      "say": "That comes next. This time only the greeting."
     },
     {
      "if": "hi|hey|hi renate|hey renate",
      "say": "Right, among friends. This time the way Paul said it."
     },
     {
      "if": "guten morgen|guten abend",
      "say": "Right at another time of day. It's two in the afternoon."
     },
     {
      "if": "tag",
      "say": "Right. This time both words."
     },
     {
      "if": "schönen guten tag|einen schönen guten tag",
      "say": "Right. This time only the two words Paul used."
     }
    ],
    "slips": [
     {
      "if": "hej|hej renate|hejsan|hallå|hej hej",
      "say": "That's Swedish. What was the first thing Paul said?"
     },
     {
      "if": "god dag|goddag|god dag renate",
      "say": "That's Swedish. The German has two words too. The first is longer, and the second starts with another letter."
     },
     {
      "if": "god tag|got tag",
      "say": "*Tag* is right. The first word is longer in German."
     },
     {
      "if": "good day|hello|good afternoon|good tag|hello renate",
      "say": "That's English. What was the first thing Paul said?"
     },
     {
      "if": "guten",
      "say": "Right so far. One more word."
     },
     {
      "if": "gute tag|gut tag|guter tag|gutes tag",
      "say": "*Tag* is right. Listen to the end of the first word."
     },
     {
      "if": "guden tag",
      "say": "*Tag* is right. Look at the letter in the middle of the first word."
     },
     {
      "if": "guden tak",
      "say": "Look at the middle of the first word, and at the end of the second."
     },
     {
      "if": "guden dag",
      "say": "Those are the two words. Look at the letter in the middle of the first one, and at both ends of the second."
     },
     {
      "if": "guten dag|guten dak",
      "say": "The first word is right. The second starts with a harder sound."
     },
     {
      "if": "guten nacht|gute nacht",
      "say": "That's for bedtime. It's two in the afternoon."
     }
    ],
    "again": {
     "w": [
      "Guten Tag"
     ],
     "at": "paul",
     "to": "Paul",
     "same": {
      "Renate": "Paul",
      "Frau Schäfer": "Paul"
     },
     "replies": true,
     "react": "*Guten Tag!* It takes him a while to get it out.",
     "sit": "Paul comes down the stairs again.",
     "do": "Greet him.",
     "ok": [
      "Guten Tag",
      "Guten Tag, Paul"
     ],
     "but": [
      {
       "if": "hallo paul",
       "say": "Right. This time the way he said it."
      }
     ]
    },
    "react": "She goes on looking."
   },
   {
    "k": "reply",
    "at": "door",
    "to": "Renate",
    "whole": true,
    "me": true,
    "m": [
     "Ich bin"
    ],
    "sit": "She is waiting for more.",
    "do": "Tell her who you are.",
    "ok": [
     "Ich bin <name>",
     "Guten Tag, ich bin <name>",
     "Hallo, ich bin <name>"
    ],
    "too": [
     "Ich bin <name>. Und du?",
     "Ich bin der <name>",
     "Ich bin die <name>"
    ],
    "but": [
     {
      "if": "<name>",
      "say": "Right. This time a whole sentence."
     },
     {
      "if": "~und sie",
      "say": "Right. This time only your name."
     },
     {
      "if": "~ich bin <name> aus|~ich bin <name> und ich|~ich bin <name> ich bin|~ich bin <name> ich komme|~ich bin <name> ich wohne",
      "say": "Right. This time only your name."
     },
     {
      "if": "~ich komme|~ich wohne|~ich suche|~ich lerne|~ich lebe",
      "say": "Right. This time your name first."
     }
    ],
    "slips": [
     {
      "if": "~ich heis <name>|~ich heiß <name>|~ich heise <name>|~ich hei <name>",
      "say": "That's another way to say it. Paul's was shorter. Look at his line once more."
     },
     {
      "if": "~jag är <name>|~jag heter <name>|~mitt namn är <name>",
      "say": "That's Swedish. Think of Paul at the door. What did he say before his name?"
     },
     {
      "if": "~i am <name>|~i'm <name>|~my name is <name>",
      "say": "That's English. Think of Paul at the door. What did he say before his name?"
     },
     {
      "if": "ich bin|guten tag ich bin",
      "say": "Right so far. Your name is missing."
     },
     {
      "if": "~mein name <name>",
      "say": "A word is missing there. Paul's way is shorter. What did he say before his name?"
     },
     {
      "if": "<name> ich bin|<name> bin ich",
      "say": "The words are right. Start with *ich*."
     },
     {
      "if": "~ich bin gut|~ich bin neu|~ich bin ein hund|~ich bin müde|~ich bin svensk|~ich bin von|~ich bin aus|~ich bin schwede|~ich bin schwedin|~ich bin hier|~ich bin nicht|~ich bin krank|~ich bin student|~ich bin glücklich|~ich bin froh|~ich bin da|~ich bin nachbar|~ich bin familie|~ich bin lottes|~ich bin dein|~ich bin ihr|~ich bin mieter|~ich bin gast",
      "say": "She wants your name first."
     },
     {
      "if": "~ich bin paul",
      "say": "Paul has just left. And who are you?"
     },
     {
      "if": "~ich bin renate",
      "say": "That's her name. And yours?"
     },
     {
      "if": "bin <name>|guten tag bin <name>|hallo bin <name>",
      "say": "Who is it? One word is missing before *bin*."
     }
    ],
    "again": {
     "w": [
      "Ich bin"
     ],
     "at": "paul",
     "react": "He nods, and writes it on his parcel. It may be the wrong one.",
     "slips": [
      {
       "if": "renate|ich bin renate",
       "say": "That's her name. And yours?"
      }
     ],
     "sit": "Paul comes down, and wants to know who you are.",
     "to": "Paul",
     "same": {},
     "replies": true,
     "words": {
      "She": "He",
      "Paul has just left": "Paul is standing in front of you"
     },
     "why": [
      {
       "if": "~ich bin paul",
       "say": "You wrote *Paul*. That's his name, not yours."
      }
     ],
     "do": "Tell him.",
     "ok": [
      "Ich bin <name>",
      "Hallo, ich bin <name>",
      "Guten Tag, ich bin <name>"
     ]
    },
    "react": "She points at her ear, and behind her."
   },
   {
    "k": "say",
    "story": true,
    "at": "grinder",
    "after": "grinderoff",
    "whole": true,
    "me": true,
    "m": [
     "Guten Tag",
     "Ich bin"
    ],
    "w": [
     "Wie bitte?"
    ],
    "who": "Renate > you",
    "form": "neutral",
    "de": "Wie bitte?",
    "sit": "She can't hear you. The coffee grinder is still on. So, louder.",
    "do": "Say it aloud: greeting first, then your name.",
    "ok": [
     "Guten Tag. Ich bin <name>",
     "Guten Tag, Renate. Ich bin <name>"
    ],
    "too": [
     "Guten Tag. Ich heiße <name>"
    ],
    "but": [
     {
      "if": "ich bin <name>|ich heiße <name>",
      "say": "Right. This time say hello first, the way Paul did."
     },
     {
      "if": "hallo ich bin <name>|hallo renate ich bin <name>|hi ich bin <name>|hallo ich heiße <name>|hallo|hallo renate",
      "say": "Right. This time the way Paul said it."
     },
     {
      "if": "guten tag|guten tag renate",
      "say": "Right so far. This time with your name after it."
     }
    ],
    "react": "She goes in and turns off the coffee grinder. *Ah!* She steps aside. *Komm rein!*"
   },
   {
    "k": "words",
    "at": "dooropen",
    "w": [
     "Komm rein!",
     "Danke"
    ],
    "who": "Renate > you",
    "de": "Renate: Komm rein! – You: Danke!",
    "how": "Two lines: hers, and yours.",
    "means": {
     "Komm rein!": "Come in! Swedish *kom in*",
     "Danke": "Thanks. Swedish *tack*"
    }
   },
   {
    "k": "write",
    "at": "paulback",
    "ear": true,
    "m": [
     "Komm rein!"
    ],
    "w": [
     "Wie bitte?"
    ],
    "who": "Renate > Paul",
    "de": "Wie bitte? … Komm rein!",
    "sit": "Paul is back before you can move. He mumbles, and you only hear Renate.",
    "do": "Write both things she says to him.",
    "ok": [
     "Wie bitte? Komm rein!"
    ],
    "slips": [
     {
      "if": "komm rein",
      "say": "That's her second line. She says something before it."
     },
     {
      "if": "wie bitte",
      "say": "Right so far. She says something after it."
     },
     {
      "if": "~kom rein",
      "say": "The first word of her second line has a short *o*. Then the letter after it is written twice."
     },
     {
      "if": "~kom rain|~com rain|~com rein|~kåm rein|~kåm rajn|~kom rajn",
      "say": "You heard the second line right. It starts with *K*, has two *m*, and then *e* before *i*."
     },
     {
      "if": "~komm rhein",
      "say": "That's the river. This word sounds the same, and has one letter less."
     },
     {
      "if": "~komm rain|~komm rajn",
      "say": "The last word sounds like that. In German that sound is written with *e* first."
     },
     {
      "if": "~kommen rein|~kommt rein|~komme rein",
      "say": "In her second line the first word is shorter. It stops after *m*."
     },
     {
      "if": "~komm ren|~komm rin|~komm rine|~komm rien|~komm reen",
      "say": "*Komm* is right. Look at the two letters in the middle of the word after it."
     },
     {
      "if": "~come in",
      "say": "That's what it means. Now write the German you hear."
     },
     {
      "if": "~komm in|~kom in",
      "say": "The last word is longer than *in*. Listen once more."
     },
     {
      "if": "~komm reim|~komm rei|~komm reine|~komm reins",
      "say": "*Komm* is right. Listen to the end of the word after it."
     },
     {
      "if": "~vi bitte|~vie bitte|~wi bitte",
      "say": "Look at the first letters. It sounds like that, and is written another way."
     },
     {
      "if": "~wie bitter|~wie bite|~wie bitt",
      "say": "Listen to the end of her first line."
     }
    ],
    "again": {
     "w": [
      "Danke",
      "Komm rein!"
     ],
     "ear": true,
     "at": "paulglove",
     "who": "Renate > Paul",
     "de": "Danke! … Komm rein!",
     "sit": "Paul is on the stairs once more. Renate says something to him.",
     "do": "Write what Renate says.",
     "react": "He had found somebody's glove.",
     "ok": [
      "Danke! Komm rein!"
     ]
    },
    "react": "He had forgotten his pen."
   },
   {
    "k": "reply",
    "at": "dooropen",
    "m": [
     "Danke"
    ],
    "sit": "Paul is gone again. She still holds the door for you.",
    "quiet": {
     "sit": "She still holds the door for you."
    },
    "do": "Thank her. Or say no, thanks.",
    "ok": [
     "Danke",
     "Danke, Renate"
    ],
    "too": [
     "Danke, danke",
     "Danke schön",
     "Dankeschön",
     "Vielen Dank",
     "Danke sehr",
     "Herzlichen Dank",
     "Besten Dank",
     "Danke schön, Renate",
     "Vielen Dank, Renate",
     "Nein, danke",
     "Nein, danke, Renate",
     "Danke, nein",
     "Nein! Danke!"
    ],
    "slips": [
     {
      "if": "tanke",
      "say": "Listen to the first letter. It is softer."
     },
     {
      "if": "tak|takk|tack|tack så mycket",
      "say": "That's Swedish. In German it starts with *D*."
     },
     {
      "if": "thanks|thank you",
      "say": "That's English. The German word is a relative, and starts with *D*."
     },
     {
      "if": "dank",
      "say": "There's one more letter at the end."
     },
     {
      "if": "bitte|bitte schön",
      "say": "That's what she could say back. What do you say first?"
     }
    ],
    "again": {
     "w": [
      "Danke"
     ],
     "at": "paul",
     "to": "Paul",
     "same": {
      "Renate": "Paul"
     },
     "replies": true,
     "words": {
      "she": "he",
      "her": "him"
     },
     "react": [
      {
       "if": "nein",
       "then": "He hangs it on the door handle, and is on his way down."
      },
      {
       "if": "dank",
       "then": "He is on his way down before you have finished."
      }
     ],
     "sit": "Paul runs up with the umbrella you forgot.",
     "do": "Thank him. Or say no, thanks.",
     "ok": [
      "Danke",
      "Danke, Paul"
     ]
    },
    "react": [
     {
      "if": "nein",
      "then": "She holds the door just as wide. It wasn't a question. Behind her, under a table, something giggles."
     },
     {
      "if": "dank",
      "then": "She nods, once. Behind her, under a table, something giggles."
     }
    ]
   }
  ],
  [
   {
    "k": "scene",
    "at": "kitchen",
    "who": "Renate > everybody",
    "form": "neutral",
    "fast": true,
    "de": "Renate: Nächster Halt: Küche. Bitte alle aussteigen!",
    "tr": {
     "Nächster Halt Küche": "Next stop, kitchen",
     "bitte alle aussteigen": "everybody off, please. Shown only after your answer on the next screen"
    },
    "en": "You follow her in. She turns round and says something, far too fast."
   },
   {
    "k": "reply",
    "at": "kitchen",
    "m": [
     "Wie bitte?"
    ],
    "sit": "She looks at you, and waits for an answer.",
    "alone": "Renate asks you something, far too fast.",
    "do": "Say you didn't catch it.",
    "ok": [
     "Wie bitte?",
     "Wie bitte, Renate?"
    ],
    "too": [
     "Sorry, wie bitte?",
     "Entschuldigung, wie bitte?",
     "Was? Wie bitte?"
    ],
    "but": [
     {
      "if": "was|wie|hä",
      "say": "Right, among friends. This time the way she said it to Paul."
     },
     {
      "if": "bitte",
      "say": "Right. This time both words she said to Paul."
     },
     {
      "if": "entschuldigung|verzeihung|wie war das|was hast du gesagt|was haben sie gesagt|noch mal bitte|nochmal bitte|noch einmal bitte|langsam bitte|ich verstehe nicht|ich verstehe das nicht|das habe ich nicht verstanden",
      "say": "Right. This time the two words she said to Paul."
     }
    ],
    "slips": [
     {
      "if": "va|vad|ursäkta|förlåt|vad sa du|vad säger du|va sa du|jag förstår inte",
      "say": "That's Swedish. Think of Renate at the door. What did she say to Paul?"
     },
     {
      "if": "sorry|what|pardon|excuse me|what did you say|i don't understand",
      "say": "They'll understand that. Now in German: what did she say to Paul?"
     },
     {
      "if": "vi bitte|vie bitte",
      "say": "That's how it sounds. The first letter is written another way."
     },
     {
      "if": "vi bitter|vi bitta|vie bitter|vi biter|vi bite|vie biter|vie bite|wi biter|wi bitter",
      "say": "Look at the first letter, and at the end of the second word."
     },
     {
      "if": "bitte wie",
      "say": "Both words are right. Swap them."
     },
     {
      "if": "wie bitter|wie bite|wie bitt|wie biete",
      "say": "The first word is right. Look at the second one."
     },
     {
      "if": "we bitte",
      "say": "The second word is right. One letter is missing in the first."
     },
     {
      "if": "wer bitte|wo bitte",
      "say": "The second word is right. What was the first one, when Renate said it to Paul?"
     }
    ],
    "again": {
     "w": [
      "Wie bitte?"
     ],
     "at": "kitchen",
     "to": "Renate",
     "same": {},
     "replies": true,
     "react": "She says it a third time. The coffee grinder is louder.",
     "sit": "She says it once more, and turns on the coffee grinder.",
     "do": "Say you didn't catch it.",
     "ok": [
      "Wie bitte?"
     ],
     "too": [
      "Was? Wie bitte?"
     ]
    },
    "react": "She says it again, exactly as fast. *Nächster Halt: Küche.* (Next stop, kitchen.) She used to drive a tram."
   },
   {
    "k": "words",
    "at": "cloth",
    "w": [
     "Bist du",
     "neu"
    ],
    "who": "The table > you",
    "de": "Hallo! Bist du neu?",
    "how": "A voice from under the table.",
    "means": {
     "neu": "new. Swedish *ny*. It sounds like *noy*: German writes that sound *eu*",
     "Bist du": "Are you",
     "Hallo": "Hello, hi. Fits nearly everywhere"
    }
   },
   {
    "k": "gap",
    "at": "cloth",
    "notice": true,
    "hide": true,
    "w": [
     "neu"
    ],
    "who": "Paul, and the table",
    "de": "Paul: Ich bin Paul. – The table: Bist du neu?",
    "tr": {
     "The table": ""
    },
    "do": "Listen, and fill in both.",
    "sit": "Two people you have heard today.",
    "quiet": {
     "line": false,
     "sit": "Two people you have met today.",
     "slips": [
      {
       "if": "bin, bin",
       "say": "The first is right. Which word goes with *du*?"
      },
      {
       "if": "bist, bist",
       "say": "The second is right. Which word goes with *ich*?"
      },
      {
       "if": "bin, ist|bin, is|bin, best",
       "say": "The first is right. In the second, look at the start and the end."
      },
      {
       "if": "ist, bist|ist, ist",
       "say": "The first word starts with a letter you left out, and ends with another one."
      }
     ]
    },
    "show": "Ich ___ Paul. – ___ du neu?",
    "ok": [
     "bin, Bist"
    ],
    "slips": [
     {
      "if": "bist, bin",
      "say": "Both are there, in each other's place. Paul speaks first. What did he say at the door?"
     },
     {
      "if": "ist, bist|ist, ist",
      "say": "Paul's word starts with a letter you left out, and ends with another one. Listen to him again."
     },
     {
      "if": "bin, bin",
      "say": "The first is right. Listen to the table once more."
     },
     {
      "if": "bist, bist",
      "say": "The second is right. Listen to Paul once more."
     },
     {
      "if": "bin, bis",
      "say": "The first is right. The second has one more letter at the end."
     },
     {
      "if": "bin, ist|bin, is|bin, best",
      "say": "The first is right. Listen to the start of the second, and to its end."
     },
     {
      "if": "ben, bist|been, bist|är, är|am, are|är, bist|am, bist|binn, bist|bien, bist",
      "say": "Look at Paul's word again. It is short, and has an *i* in it."
     }
    ],
    "again": {
     "w": [
      "Bist du",
      "Ich bin"
     ],
     "who": "The table > you, you > the table",
     "react": "The table thinks about it.",
     "sit": "Now the table thinks you're Paul. You say no.",
     "do": "Fill in both.",
     "show": "___ du Paul? – Nein, ich ___ neu.",
     "ok": [
      "Bist, bin"
     ],
     "slips": [
      {
       "if": "bin, bin",
       "say": "The second is right. Which word goes with *du*?"
      },
      {
       "if": "bist, bist",
       "say": "The first is right. Which word goes with *ich*?"
      },
      {
       "if": "bin, bist",
       "say": "Both are there, in each other's place."
      }
     ]
    },
    "react": "Two words, where Swedish has only *är*."
   },
   {
    "k": "rule",
    "at": "hands"
   },
   {
    "k": "build",
    "at": "cloth2",
    "r": true,
    "whole": true,
    "me": true,
    "m": [
     "neu",
     "Ich bin"
    ],
    "w": [
     "Bist du"
    ],
    "who": "The table > you",
    "de": "Bist du neu?",
    "sit": "The table is still waiting for an answer.",
    "alone": "Mila is under the table again, and asks what she asked the first day.",
    "do": "Answer the table.",
    "tiles": [
     "Ja",
     "ich",
     "bin",
     "bist",
     "neu",
     "du"
    ],
    "ok": [
     "Ja, ich bin neu",
     "Ich bin neu"
    ],
    "but": [
     {
      "if": "ja|ja bin ich|nein|nein danke",
      "say": "Right. This time a whole sentence, with the new word."
     }
    ],
    "slips": [
     {
      "if": "~du bist",
      "say": "Me or you? You're talking about yourself. In English you'd start with I. Which German word is that?"
     },
     {
      "if": "^bin ich|^ja bin ich neu",
      "say": "That order asks a question. When you tell somebody, who goes first?"
     },
     {
      "if": "~ich bin du",
      "say": "*Ich bin* is right. Look at the word after it."
     },
     {
      "if": "~bist du neu",
      "say": "That asks back. Answer first. Who is it about?"
     },
     {
      "if": "neu|ja neu",
      "say": "The word is right. Now say who is new."
     },
     {
      "if": "~nein ich bin neu",
      "say": "You say no, and then that you are new. Which is it?"
     },
     {
      "if": "ja ich neu|ich neu",
      "say": "A small word is missing in the middle."
     },
     {
      "if": "neu ich bin|ja neu ich bin|neu bin ich",
      "say": "The words are right. Start with who it is."
     },
     {
      "if": "~bin ich",
      "say": "The words are right. Start with who it is."
     },
     {
      "if": "bin neu|ja bin neu",
      "say": "Who is new? One word is missing before *bin*."
     }
    ],
    "again": {
     "w": [
      "Ich bin",
      "neu"
     ],
     "at": "paul",
     "to": "Paul",
     "react": "*Hallo, Neu! Ich bin Paul.*",
     "tiles": [
      "du",
      "bin",
      "neu",
      "bist",
      "ich"
     ],
     "sit": "Paul looks in from the stairs.",
     "same": {},
     "do": "Tell him you're new.",
     "ok": [
      "Ich bin neu"
     ],
     "too": [
      "Ich bin neu hier",
      "Ich bin auch neu",
      "Ich bin neu. Und du?",
      "Ja, ich bin neu hier",
      "Ja, ich bin auch neu"
     ]
    },
    "react": "The cloth moves."
   },
   {
    "k": "turn",
    "at": "cloth2",
    "r": true,
    "whole": true,
    "m": [
     "Bist du",
     "neu"
    ],
    "from": "Ich bin neu.",
    "sit": "Whoever it is seems to know the kitchen well.",
    "alone": "Mila is under the table again. Today she says that she is the table.",
    "do": "Ask the table if it's new.",
    "call": [
     "Hund",
     "Tisch"
    ],
    "ok": [
     "Bist du neu?",
     "Und du? Bist du neu?"
    ],
    "too": [
     "Bist du auch neu?",
     "Und bist du neu?",
     "Ich bin neu. Bist du auch neu?",
     "Ich bin neu. Bist du neu?",
     "Und du? Bist du auch neu?",
     "Bist du neu hier?",
     "Bist du hier neu?",
     "Bist du auch neu hier?",
     "Ich bin neu. Und du? Bist du neu?",
     "Ich bin neu. Und du? Bist du auch neu?"
    ],
    "but": [
     {
      "if": "~hallo mila|~neu mila",
      "say": "Right, if that's Mila. You don't know yet. This time without a name."
     },
     {
      "if": "wer bist du|und wer bist du|wie heißt du",
      "say": "Right. This time ask if it's new."
     },
     {
      "if": "und du|ich bin neu und du|ja ich bin neu und du",
      "say": "Right. This time the whole question."
     },
     {
      "if": "und du auch neu|und du neu|auch neu|du auch|neu",
      "say": "Right, for short. This time the whole question."
     },
     {
      "if": "bist du ein hund|bist du hund",
      "say": "*Ja!* and a giggle. This time ask if it's new."
     },
     {
      "if": "bist du renate|bist du paul|bist du mila|bist du kemal",
      "say": "*Nein!* and a giggle. This time ask if it's new."
     },
     {
      "if": "~sind sie neu|~sind sie auch neu",
      "say": "Right, to somebody you don't know. This time the way the table asked you."
     }
    ],
    "slips": [
     {
      "if": "~bist du neue|~bist du nue|~bist du noi|~bist du noj|~bist du noy|~bist du nei|~bist du neuh|~bist du nju|~bist du nö|~bist du nou",
      "say": "The question is right. Look at how the table's last word is written."
     },
     {
      "if": "~du bist neu|~du bist auch neu",
      "say": "That tells them. To ask, let *du* and *bist* change places."
     },
     {
      "if": "~bist du neu auch",
      "say": "The question is right. In German *auch* comes earlier: before *neu*."
     },
     {
      "if": "ich bin neu|ja ich bin neu|~bin ich neu|ich bin auch neu",
      "say": "That was about you. Now ask about the one under the table."
     },
     {
      "if": "bist du|hallo bist du",
      "say": "Right so far. What do you want to know about it? One word is missing at the end."
     },
     {
      "if": "neu bist du",
      "say": "The words are right. Look at their order."
     },
     {
      "if": "bist neu|bist auch neu",
      "say": "Who are you asking? One word is missing after *bist*."
     },
     {
      "if": "~bist du ny|~bist du new|~bist du auch ny",
      "say": "The question is right. The last word is the one the table used."
     },
     {
      "if": "~är du ny|~är du också ny|~är du ny också|~are you new",
      "say": "Now in German. Begin the way the table did when it asked you."
     },
     {
      "if": "~är du neu|~är du auch neu|~are du neu",
      "say": "The first word isn't German. Which one goes with *du*?"
     }
    ],
    "again": {
     "w": [
      "Bist du",
      "neu"
     ],
     "at": "cactus",
     "react": "It doesn't say. It's a cactus.",
     "sit": "The cactus is still in its paper.",
     "same": {},
     "do": "Ask it if it's new.",
     "but": [
      {
       "if": "bist du ein hund|bist du hund|bist du paul|bist du mila|bist du kemal|bist du renate|wer bist du|wie heißt du",
       "say": "No answer. This time ask if it's new."
      },
      {
       "if": "und du auch neu|und du neu|auch neu|du auch|neu",
       "say": "Right, for short. This time the whole question."
      },
      {
       "if": "und du",
       "say": "Right. This time the whole question."
      }
     ],
     "ok": [
      "Bist du neu?",
      "Bist du auch neu?"
     ],
     "too": [
      "Hallo, Kaktus! Bist du neu?",
      "Kaktus, bist du neu?",
      "Bist du neu, Kaktus?",
      "Hallo, Kaktus! Bist du auch neu?"
     ]
    },
    "react": "*Nein. Ich bin acht.* (Eight.)"
   },
   {
    "k": "words",
    "at": "cloth2",
    "w": [
     "Und du?"
    ],
    "who": "The table > you",
    "de": "Ich bin ein Hund. Und du?",
    "tr": {
     "ein": "a"
    },
    "how": "Now the table says that it's a dog, and asks back.",
    "means": {
     "Und du?": "And you? Swedish *och du?*"
    }
   },
   {
    "k": "build",
    "at": "cloth2",
    "after": "cloth3",
    "ear": true,
    "r": true,
    "whole": true,
    "m": [
     "Ich bin"
    ],
    "w": [
     "Und du?",
     "Bist du"
    ],
    "who": "The table > you",
    "de": "Und du? Bist du Mila?",
    "do": "Answer with *ja* or *nein* first.",
    "sit": "Now the table guesses who you are. You may say you're a dog too.",
    "alone": "The table guesses who you are. You may say you're a dog too.",
    "deaf": {
     "said": "Bist du neu?",
     "ok": "Ja, ich bin neu"
    },
    "tiles": [
     "Ja",
     "Nein",
     "ich",
     "bin",
     "bist",
     "ein",
     "Hund",
     "neu"
    ],
    "ok": [
     "Nein, ich bin ein Hund",
     "Nein, ich bin neu"
    ],
    "but": [
     {
      "if": "ich bin neu|ich bin ein hund",
      "say": "Right. This time with *ja* or *nein* first."
     },
     {
      "if": "nein",
      "say": "Right. This time say who you are as well."
     }
    ],
    "why": [
     {
      "if": "~ja ich bin",
      "say": "The question was if you're Mila. *Ja* says that you are."
     }
    ],
    "slips": [
     {
      "if": "~du bist",
      "say": "Me or you? You're talking about yourself. In English you'd start with I. Which German word is that?"
     },
     {
      "if": "~ja ich bin|ja",
      "say": "Listen again. Is that your name?"
     },
     {
      "if": "^bin ich|^ja bin ich neu|^ja bin ich ein|^nein bin ich",
      "say": "That order asks a question. When you tell somebody, who goes first?"
     },
     {
      "if": "~bin ich",
      "say": "The words are right. Start with who it is."
     },
     {
      "if": "~ich bin hund",
      "say": "A small word is missing before the dog."
     },
     {
      "if": "~ich ein hund|~ich neu",
      "say": "A small word is missing after *ich*."
     },
     {
      "if": "~ich bin ein neu",
      "say": "*Ein* is for the dog. *Neu* stands alone."
     }
    ],
    "again": {
     "w": [
      "Ich bin",
      "neu"
     ],
     "at": "paul",
     "to": "Paul",
     "ear": true,
     "who": "Paul > you",
     "de": "Bist du neu?",
     "deaf": {
      "said": "Bist du Renate?",
      "ok": "Nein, ich bin neu"
     },
     "react": [
      {
       "if": "Hund",
       "then": "He looks at your shoes, and then behind you, for the dog."
      },
      {
       "if": "nein",
       "then": "He looks at your coat, which you still have on, and doesn't believe you."
      },
      {
       "if": "neu",
       "then": "He goes back down."
      }
     ],
     "sit": "Paul looks in from the stairs. What you tell him is up to you.",
     "why": [
      {
       "if": "~nein ich bin neu|~nein ich bin auch neu|~nein ich bin hier neu",
       "say": "He asked if you're new. *Nein* says that you aren't."
      }
     ],
     "but": [
      {
       "if": "~ich bin ein katze|~ich bin katze",
       "say": "Right idea. It's *eine Katze*. This time with a word from the lesson."
      },
      {
       "if": "nein",
       "say": "Right. This time say who you are as well."
      },
      {
       "if": "ja bin ich|ja das bin ich|nein bin ich nicht|nein das bin ich nicht|ja bin ich ich bin neu|ja hier bin ich neu|nein bin ich nicht ich bin ein hund",
       "say": "Right. This time the whole sentence, starting with *ich*."
      },
      {
       "if": "ja",
       "say": "Right. This time say that you're new as well."
      },
      {
       "if": "ja ich bin <name>|ja ich bin ein hund|ja ich bin ein hund und du",
       "say": "Right. But he asked if you're new. Say that too."
      },
      {
       "if": "ich bin neu",
       "say": "Right. This time with *ja* or *nein* first."
      }
     ],
     "too": [
      "Nein, ich bin ein Hund",
      "Nein, ich bin ein Hund. Und du?",
      "Nein, ich bin nicht neu",
      "Nein, ich bin nicht neu. Und du?",
      "Nein, ich bin <name>",
      "Nein, ich bin <name>. Und du?",
      "Nein, ich bin nicht neu. Ich bin <name>.",
      "Nein, ich bin Renate",
      "Nein, ich bin Kemal",
      "Nein, ich bin Mila",
      "Nein, ich bin Paul",
      "Nein, ich bin eine Katze",
      "Nein, ich bin müde",
      "Nein, ich bin krank",
      "Nein, ich bin fertig",
      "Nein, ich bin hungrig",
      "Nein, ich bin alt",
      "Nein, ich bin jung",
      "Nein, ich bin ein Kaktus",
      "Ja, ich bin neu hier",
      "Ja, ich bin auch neu",
      "Ja, ich bin neu. Und du?",
      "Ja, ich bin neu. Ich bin <name>.",
      "Ja, ich bin <name>. Ich bin neu."
     ],
     "slips": [
      {
       "if": "~nein ich bin neu|~nein ich bin auch neu|~nein ich bin hier neu",
       "say": "Listen again. Are you new or not?"
      },
      {
       "if": "~ich bin hund",
       "say": "A small word is missing before the dog."
      },
      {
       "if": "ja neu|neu",
       "say": "*Neu* is right. Who is new? Two words are missing before it."
      },
      {
       "if": "ja ich bin|ich bin",
       "say": "Right so far. What are you? One word is missing at the end."
      }
     ],
     "do": "Answer with *ja* or *nein* first.",
     "ok": [
      "Ja, ich bin neu"
     ]
    },
    "react": [
     {
      "if": "Hund",
      "after": "wuff",
      "then": "*Wuff!* A biscuit slides out from under the cloth."
     },
     {
      "if": "neu",
      "then": "*Schade.* (A pity.)"
     }
    ]
   },
   {
    "k": "reply",
    "story": true,
    "at": "cloth3",
    "after": "mila",
    "r": true,
    "whole": true,
    "me": true,
    "m": [
     "Ich bin",
     "Und du?"
    ],
    "free": [
     "Hallo Hund"
    ],
    "call": [
     "Hund",
     "Tisch"
    ],
    "sit": "You still don't know who it is.",
    "alone": "The table says that it has forgotten who you are.",
    "do": "Say who you are, and ask back.",
    "ok": [
     "Ich bin <name>. Und du?",
     "Hallo! Ich bin <name>. Und du?",
     "Guten Tag. Ich bin <name>. Und du?"
    ],
    "too": [
     "Nein! Ich bin <name>. Und du?",
     "Ich bin <name>. Ich bin neu. Und du?",
     "Ich bin neu. Ich bin <name>. Und du?",
     "Ich bin <name>. Ich bin ein Hund. Und du?",
     "Ich bin ein Hund. Ich bin <name>. Und du?",
     "Ich bin der <name>. Und du?",
     "Ich bin die <name>. Und du?"
    ],
    "but": [
     {
      "if": "ich bin <name> du|hallo ich bin <name> du|guten tag ich bin <name> du",
      "say": "Right, for short. This time ask back with two words."
     },
     {
      "if": "<name> und du|hallo <name> und du",
      "say": "Right. This time a whole sentence before you ask back."
     },
     {
      "if": "ich bin ein hund und du|ich bin neu und du|hallo ich bin ein hund und du|hallo ich bin neu und du",
      "say": "Right. This time with your name."
     },
     {
      "if": "~ich bin nue|~ich bin noi|~ich bin nei|~ich bin nui|~ich bin neuh",
      "say": "Right so far, if you mean that you're new. This time with your name."
     },
     {
      "if": "ich bin <name>|hallo ich bin <name>|guten tag ich bin <name>",
      "say": "Right. This time ask back too."
     },
     {
      "if": "~hallo mila|~guten tag mila",
      "say": "Right, if that's Mila. You don't know yet. This time without a name."
     },
     {
      "if": "~und du bist",
      "say": "Right. People ask like that too. This time with only two words."
     },
     {
      "if": "und du",
      "say": "Right. This time say who you are first."
     },
     {
      "if": "und du ich bin <name>",
      "say": "Right. This time say who you are first, and then ask."
     },
     {
      "if": "~wer bist du|~wie heißt du|~wie heisst du",
      "say": "Right. This time ask with the two words the table used."
     },
     {
      "if": "~bist du mila|~bist du neu|~bist du auch neu|~bist du paul|~bist du kemal|~bist du ein hund",
      "say": "Right. This time ask with two words."
     }
    ],
    "slips": [
     {
      "if": "~jag är <name>|~jag heter <name>|~mitt namn är <name>",
      "say": "That's Swedish. Think of Paul at the door. What did he say before his name?"
     },
     {
      "if": "~i am <name>|~i'm <name>|~my name is <name>",
      "say": "That's English. Think of Paul at the door. What did he say before his name?"
     },
     {
      "if": "~und dir|~und dich|~och dig|~und dig",
      "say": "The first part is right. The last word is one you have written yourself, when you asked the table if it's new."
     },
     {
      "if": "~and you",
      "say": "That's English. The table asked back in two words. Which?"
     },
     {
      "if": "~och du|~ond du|~and du|~un du",
      "say": "Look at the little word before *du*. What did the table say?"
     },
     {
      "if": "~und bist",
      "say": "To ask back you need only two words."
     },
     {
      "if": "~und ich",
      "say": "Who are you asking now? Look at the last word."
     }
    ],
    "again": {
     "w": [
      "Ich bin",
      "Und du?"
     ],
     "at": "paul",
     "to": "Paul",
     "same": {},
     "replies": true,
     "but": [
      {
       "if": "~bist du paul|~du bist paul|~wer bist du",
       "say": "Right. This time ask with two words."
      }
     ],
     "slips": [
      {
       "if": "~ich bin paul",
       "say": "Paul is standing in front of you. And who are you?"
      }
     ],
     "why": [
      {
       "if": "~ich bin paul",
       "say": "You wrote *Paul*. That's his name, not yours."
      }
     ],
     "react": "*Ich bin Paul.* Still.",
     "sit": "Paul is back once more. He has forgotten who you are.",
     "do": "Say who you are, and ask back.",
     "ok": [
      "Ich bin <name>. Und du?",
      "Hallo! Ich bin <name>. Und du?"
     ]
    },
    "react": "A girl with hair like a carrot top crawls out, and writes your name on her hand. *Ich bin Mila.*"
   }
  ],
  [
   {
    "k": "say",
    "story": true,
    "at": "men",
    "m": [
     "Komm rein!"
    ],
    "sit": "Mila shouts for Kemal, her father. A man comes with your suitcase and a box.",
    "to": "Kemal",
    "do": "Ask him in, aloud.",
    "slips": [
     {
      "if": "~kom in",
      "say": "That's Swedish. In German the first word has two *m*. What did Renate say at the door?"
     },
     {
      "if": "~kom rein",
      "say": "The second word is right. The first has two *m*."
     }
    ],
    "ok": [
     "Komm rein!"
    ],
    "too": [
     "Komm rein, Kemal!",
     "Kemal, komm rein!",
     "Hallo, Kemal! Komm rein!"
    ],
    "react": "He puts it all down. The box is from the cellar. Something in it goes clonk."
   },
   {
    "k": "reply",
    "at": "kemal",
    "r": true,
    "whole": true,
    "m": [
     "Danke",
     "Bist du"
    ],
    "sit": "He is out of breath from the stairs.",
    "do": "Thank him, and ask if he's Kemal.",
    "free": [
     "Komm rein"
    ],
    "ok": [
     "Danke! Bist du Kemal?",
     "Danke, bist du Kemal?",
     "Hallo! Danke! Bist du Kemal?"
    ],
    "too": [
     "Danke! Bist du der Kemal?",
     "Danke! Bist du das, Kemal?",
     "Danke! Und bist du Kemal?",
     "Danke. Bist du Kemal? Ich bin <name>.",
     "Danke! Und du? Bist du Kemal?",
     "Danke. Ich bin <name>. Und du? Bist du Kemal?",
     "Danke schön! Bist du Kemal?",
     "Dankeschön! Bist du Kemal?",
     "Vielen Dank! Bist du Kemal?",
     "Danke sehr! Bist du Kemal?"
    ],
    "but": [
     {
      "if": "~heißt du kemal|~heisst du kemal",
      "say": "Right. This time with *bist*."
     },
     {
      "if": "danke",
      "say": "Right. This time ask if he's Kemal too."
     },
     {
      "if": "bist du kemal",
      "say": "Right. This time thank him first."
     },
     {
      "if": "bist du kemal danke",
      "say": "Right. This time thank him first, and then ask."
     },
     {
      "if": "danke kemal|hallo kemal danke|guten tag kemal danke",
      "say": "Right. This time ask him."
     },
     {
      "if": "~danke wer bist du|~danke wie heißt du",
      "say": "Right. This time use his name: is he Kemal?"
     },
     {
      "if": "~sind sie kemal",
      "say": "Right, to somebody you don't know. Here everybody says *du*."
     },
     {
      "if": "ich bin <name> und du|hallo ich bin <name> und du|danke ich bin <name> und du",
      "say": "Right. This time thank him, and ask if he's Kemal."
     }
    ],
    "slips": [
     {
      "if": "~du bist kemal",
      "say": "That tells him. To ask, let *du* and *bist* change places."
     },
     {
      "if": "~bist kemal",
      "say": "Who are you asking? One word is missing before his name."
     },
     {
      "if": "danke du kemal|du kemal",
      "say": "A word is missing. It goes first when you ask."
     },
     {
      "if": "dank bist du kemal",
      "say": "Look at the end of the first word."
     },
     {
      "if": "~tack|~thanks|~thank you",
      "say": "The first word should be German. You said it to Renate at the door."
     },
     {
      "if": "~är du kemal|~are you kemal",
      "say": "Now ask in German, the way the table asked you."
     }
    ],
    "stay": true,
    "again": {
     "w": [
      "Danke",
      "Bist du"
     ],
     "at": "paul",
     "same": {
      "Kemal": "Paul"
     },
     "replies": true,
     "words": {
      "Kemal": "Paul"
     },
     "react": "*Ja!* It nearly always is.",
     "sit": "Somebody in a parcel cap has your umbrella. It could be Paul.",
     "do": "Thank him, and ask if he's Paul.",
     "ok": [
      "Danke! Bist du Paul?",
      "Danke, bist du Paul?"
     ]
    },
    "react": "*Ja. Ich bin Kemal. Glaube ich.* (I think.)"
   },
   {
    "k": "build",
    "at": "kemal",
    "ear": true,
    "r": true,
    "whole": true,
    "me": true,
    "m": [
     "Ich bin",
     "Und du?"
    ],
    "w": [
     "Bist du"
    ],
    "who": "Kemal > you",
    "de": "Bist du ein Hund?",
    "tr": {
     "ein": ""
    },
    "sit": "Mila has told him something about you. You needn't put it right.",
    "to": "Kemal",
    "do": "Answer in a whole sentence, and ask back.",
    "deaf": {
     "said": "Bist du neu?",
     "ok": "Ja, ich bin neu. Und du?"
    },
    "tiles": [
     "Ja",
     "Nein",
     "ich",
     "bin",
     "bist",
     "ein",
     "Hund",
     "neu",
     "Und",
     "du"
    ],
    "ok": [
     "Nein, ich bin neu. Und du?",
     "Ja, ich bin ein Hund. Und du?"
    ],
    "but": [
     {
      "if": "ja bist du ein hund|nein bist du ein hund|ja bist du neu|nein bist du neu|ja und du bist du neu|nein und du bist du neu|ja und du bist du ein hund|nein und du bist du ein hund",
      "say": "Right. This time say what you are, and then ask back with *Und du?*"
     },
     {
      "if": "~und du bist",
      "say": "Right. People ask like that too. This time with only two words."
     },
     {
      "if": "~bist du ein hund|~bist du neu|~bist du auch neu|~wer bist du",
      "say": "Right. This time ask back with only two words."
     },
     {
      "if": "ich bin neu|ich bin ein hund",
      "say": "Right. This time with *ja* or *nein* first, and ask back too."
     },
     {
      "if": "ja bin ich|ja bin ich und du|ja das bin ich|ja das bin ich und du",
      "say": "Right. This time the whole sentence, starting with *ich*."
     },
     {
      "if": "ja|nein|ja und du|nein und du",
      "say": "Right. This time a whole sentence."
     },
     {
      "if": "ich bin neu und du|ich bin ein hund und du",
      "say": "Right. This time with *ja* or *nein* first."
     },
     {
      "if": "nein ich bin neu|ja ich bin ein hund",
      "say": "Right. This time ask back too."
     }
    ],
    "why": [
     {
      "if": "~nein ich bin ein hund|~nein ich bin hund",
      "say": "You said no, and then that you are one."
     },
     {
      "if": "~ja ich bin neu",
      "say": "He asked if you're a dog. *Ja* says that you are."
     }
    ],
    "slips": [
     {
      "if": "~ja ich bin neu|~nein ich bin ein hund|~nein ich bin hund",
      "say": "Listen again. What does he think you are?"
     },
     {
      "if": "^bin ich|^ja bin ich ein|^nein bin ich",
      "say": "That order asks a question. When you tell somebody, who goes first?"
     },
     {
      "if": "~bin ich",
      "say": "The words are right. Start with who it is."
     },
     {
      "if": "~ich bin hund",
      "say": "A small word is missing before the dog."
     },
     {
      "if": "~ich bin du",
      "say": "*Ich bin* is right. Look at the word after it."
     },
     {
      "if": "~du bist",
      "say": "Me or you? You're talking about yourself. In English you'd start with I. Which German word is that?"
     },
     {
      "if": "und du",
      "say": "That comes last. First answer his question."
     }
    ],
    "again": {
     "w": [
      "Ich bin",
      "Und du?"
     ],
     "ear": true,
     "at": "kemal",
     "who": "Kemal > you",
     "de": "Bist du neu?",
     "deaf": {
      "said": "Bist du Paul?",
      "ok": "Nein, ich bin neu. Und du?"
     },
     "to": "Kemal",
     "react": [
      {
       "if": "Hund",
       "then": "He holds out a hand for you to sniff. *Ich? Nein. Ich bin Kemal.*"
      },
      {
       "if": "nein",
       "then": "He looks at the suitcase he has just carried up. *Ich? Nein. Ich bin Kemal.*"
      },
      {
       "if": "neu",
       "then": "*Ich? Nein. Ich bin Kemal.*"
      }
     ],
     "sit": "He has got his breath back, and asks you again. You needn't tell the truth.",
     "alone": "Kemal stops you on the stairs. You needn't tell the truth.",
     "do": "Answer in a whole sentence, and ask back.",
     "but": [
      {
       "if": "~ja ich bin ein hund",
       "say": "Right, for his last question. Now he asks if you're new."
      },
      {
       "if": "~ich bin ein katze|~ich bin katze",
       "say": "Right idea. It's *eine Katze*. This time with a word from the lesson."
      },
      {
       "if": "~und du bist",
       "say": "Right. People ask like that too. This time with only two words."
      },
      {
       "if": "~bist du ein hund|~bist du neu|~bist du auch neu|~wer bist du",
       "say": "Right. This time ask back with only two words."
      },
      {
       "if": "ich bin neu",
       "say": "Right. This time with *ja* first, and ask back too."
      },
      {
       "if": "ja bin ich|ja bin ich und du|ja das bin ich|ja das bin ich und du|nein bin ich nicht|nein bin ich nicht und du|nein das bin ich nicht|nein das bin ich nicht und du|ja bin ich ich bin neu|ja bin ich ich bin neu und du|ja hier bin ich neu|ja hier bin ich neu und du",
       "say": "Right. This time the whole sentence, starting with *ich*."
      },
      {
       "if": "ja|ja und du|nein|nein und du",
       "say": "Right. This time a whole sentence."
      },
      {
       "if": "ja ich bin <name>",
       "say": "Right. But he asked if you're new. Say that, and ask back."
      },
      {
       "if": "ja ich bin <name> und du",
       "say": "Right. But he asked if you're new. Say that too."
      },
      {
       "if": "ich bin neu und du",
       "say": "Right. This time with *ja* or *nein* first."
      },
      {
       "if": "ja ich bin neu|nein ich bin ein hund|nein ich bin nicht neu",
       "say": "Right. This time ask back too."
      }
     ],
     "too": [
      "Nein, ich bin ein Hund. Und du?",
      "Nein, ich bin nicht neu. Und du?",
      "Nein, ich bin <name>. Und du?",
      "Nein, ich bin Renate. Und du?",
      "Nein, ich bin Mila. Und du?",
      "Nein, ich bin Paul. Und du?",
      "Nein, ich bin Kemal. Und du?",
      "Nein, ich bin eine Katze. Und du?",
      "Nein, ich bin müde. Und du?",
      "Nein, ich bin krank. Und du?",
      "Nein, ich bin fertig. Und du?",
      "Nein, ich bin hungrig. Und du?",
      "Nein, ich bin alt. Und du?",
      "Nein, ich bin jung. Und du?",
      "Nein, ich bin ein Kaktus. Und du?",
      "Ja, ich bin neu hier. Und du?",
      "Ja, ich bin auch neu. Und du?",
      "Ja, ich bin neu. Ich bin <name>. Und du?",
      "Ja, ich bin <name>. Ich bin neu. Und du?"
     ],
     "why": [
      {
       "if": "~nein ich bin neu|~nein ich bin auch neu|~nein ich bin hier neu",
       "say": "He asked if you're new. *Nein* says that you aren't."
      },
      {
       "if": "~und dich|~und dir|~und dig",
       "say": "The first part was right. To ask back it's *und du*."
      }
     ],
     "slips": [
      {
       "if": "~nein ich bin neu|~nein ich bin auch neu|~nein ich bin hier neu",
       "say": "Listen again. Are you new or not?"
      },
      {
       "if": "~ich bin hund",
       "say": "A small word is missing before the dog."
      }
     ],
     "ok": [
      "Ja, ich bin neu. Und du?"
     ]
    },
    "react": [
     {
      "if": "hund",
      "then": "He looks at Mila, and then at the stairs he has to sweep. *Ich? Nein. Leider.* (Unfortunately.)"
     },
     {
      "if": "neu",
      "then": "*Ich? Nein. Leider.* (Unfortunately.)"
     }
    ]
   },
   {
    "k": "reply",
    "at": "playring",
    "after": "play",
    "free": [
     "Ich bin Renate",
     "Ich heiße Renate",
     "Komm rein"
    ],
    "ear": true,
    "r": true,
    "whole": true,
    "m": [
     "Guten Tag",
     "Bist du",
     "neu"
    ],
    "who": "Mila > you",
    "de": "Ich bin Kemal.",
    "sit": "Back in the kitchen, Mila has a game: you are Renate, and somebody rings.",
    "do": "Greet them by name. Ask if they're new.",
    "ok": [
     "Guten Tag, Kemal. Bist du neu?",
     "Guten Tag, Kemal. Ich bin Renate. Bist du neu?",
     "Guten Tag. Bist du neu, Kemal?"
    ],
    "too": [
     "Hallo, Kemal. Bist du neu?",
     "Guten Tag, Kemal! Bist du auch neu?",
     "Guten Tag, Kemal! Bist du neu hier?",
     "Guten Tag, Kemal. Ich bin Renate. Bist du auch neu?",
     "Kemal, guten Tag! Bist du neu?",
     "Hallo, Kemal. Bist du auch neu?",
     "Hallo, Kemal. Ich bin Renate. Bist du neu?"
    ],
    "deaf": {
     "said": "Ich bin Mila.",
     "ok": "Guten Tag, Mila. Bist du neu?"
    },
    "but": [
     {
      "if": "guten tag bist du neu|hallo bist du neu|guten tag ich bin renate bist du neu",
      "say": "Right. This time with the name she says."
     },
     {
      "if": "hallo ich bin renate|hallo renate|guten tag ich bin renate",
      "say": "Right so far. Now greet them by name, and ask if they're new."
     },
     {
      "if": "guten tag kemal|hallo kemal|guten tag kemal ich bin renate",
      "say": "Right. This time ask if Kemal is new."
     },
     {
      "if": "bist du neu|kemal bist du neu|bist du neu kemal",
      "say": "Right. This time greet him first."
     },
     {
      "if": "du bist mila|nein du bist mila|bist du mila|nein bist du mila",
      "say": "Right. She knows it too. This time play along, with the name she says."
     },
     {
      "if": "~bist du kemal",
      "say": "Right, but she has just said so. This time use the name when you greet her, and ask if Kemal is new."
     },
     {
      "if": "~sind sie neu|~sind sie auch neu",
      "say": "Right, to somebody you don't know. This time the way the table asked you."
     }
    ],
    "slips": [
     {
      "if": "~ich bist renate",
      "say": "*Ich* is right. Look at the word after it."
     },
     {
      "if": "~tag mila|~tag paul|~tag renate|~hallo mila|~hallo paul|~neu mila|~neu paul",
      "say": "Who does Mila say she is? Listen again."
     },
     {
      "if": "~du bist neu",
      "say": "That tells him. To ask, let *du* and *bist* change places."
     },
     {
      "if": "~bist neu",
      "say": "Who are you asking? One word is missing in the question."
     },
     {
      "if": "~god dag|~good day|~gute tag|~guten dag",
      "say": "Look at the greeting. What did Paul say at the door?"
     },
     {
      "if": "~bist du ny|~bist du new",
      "say": "The last word is the one the table used."
     }
    ],
    "again": {
     "w": [
      "Bist du",
      "neu"
     ],
     "at": "playring2",
     "same": {
      "Kemal": "Paul"
     },
     "free": [
      "Ich bin Renate",
      "Ich heiße Renate",
      "Komm rein"
     ],
     "replies": true,
     "words": {
      "Kemal": "Paul"
     },
     "ear": true,
     "who": "Mila > you",
     "de": "Ich bin Paul.",
     "deaf": {
      "said": "Ich bin Kemal.",
      "ok": "Guten Tag, Kemal. Bist du neu?"
     },
     "react": "The doorbell giggles.",
     "sit": "She rings again, with an even deeper voice.",
     "alone": "Mila is playing visitor again, with a very deep voice.",
     "do": "Greet him, and ask if he's new.",
     "ok": [
      "Guten Tag, Paul. Bist du neu?",
      "Hallo, Paul. Bist du neu?",
      "Guten Tag. Ich bin Renate. Bist du neu, Paul?"
     ],
     "but": [
      {
       "if": "bist du neu|paul bist du neu|bist du neu paul",
       "say": "Right. This time greet him first."
      }
     ]
    },
    "react": "She mumbles something into her collar."
   },
   {
    "k": "reply",
    "at": "play",
    "call": [
     "Hund"
    ],
    "m": [
     "Wie bitte?"
    ],
    "free": [
     "Ich bin Renate",
     "Ich heiße Renate",
     "Hallo Mila",
     "Hallo Kemal",
     "Guten Tag Kemal",
     "Guten Tag Mila"
    ],
    "to": "Mila Kemal",
    "sit": "You are still Renate. She mumbled something, and wants to come in.",
    "do": "Say you didn't catch it. Then decide.",
    "ok": [
     "Wie bitte? Komm rein!",
     "Wie bitte? Komm rein, Kemal!",
     "Wie bitte? Komm rein, Mila!",
     "Wie bitte, Kemal? Komm rein!",
     "Wie bitte? Nein!",
     "Wie bitte? Nein, danke!",
     "Wie bitte? Nein, Kemal!",
     "Wie bitte? Nein, Mila!",
     "Wie bitte? Nein! Du bist Mila!"
    ],
    "too": [
     "Wie bitte? Bitte komm rein!",
     "Wie bitte? Komm bitte rein!",
     "Wie bitte? Danke, nein!",
     "Wie bitte, Mila? Komm rein!",
     "Wie bitte? Hallo Mila! Komm rein!",
     "Wie bitte? Hallo Kemal! Komm rein!",
     "Wie bitte? Hallo, komm rein!",
     "Wie bitte? Ja!",
     "Wie bitte? Hallo! Ja!",
     "Wie bitte? Gern!",
     "Wie bitte? Gerne!",
     "Wie bitte? Klar!",
     "Wie bitte? Na klar!",
     "Wie bitte? Natürlich!",
     "Wie bitte? Nö!",
     "Wie bitte? Nee!",
     "Wie bitte? Raus!",
     "Wie bitte? Auf keinen Fall!",
     "Wie bitte? Herein!",
     "Wie bitte? Bitte nicht!",
     "Wie bitte? Nein, bitte nicht!",
     "Wie bitte? Komm rein, Hund!",
     "Wie bitte? Nein! Komm rein!",
     "Wie bitte? Nein! Du bist Kemal!",
     "Wie bitte? Du bist Mila! Komm rein!",
     "Wie bitte? Bist du Mila? Komm rein!",
     "Wie bitte? Du bist Kemal! Komm rein!",
     "Wie bitte? Bist du Kemal? Komm rein!",
     "Wie bitte? Bist du neu? Komm rein!",
     "Wie bitte? Nein, du bist Mila! Komm rein!",
     "Wie bitte? Du bist Mila! Nein!",
     "Wie bitte? Bist du Kemal? Nein!",
     "Wie bitte? Bist du Mila? Nein!",
     "Wie bitte? Nein, du bist nicht Kemal!",
     "Wie bitte? Du bist nicht Kemal! Komm rein!",
     "Wie bitte? Du bist nicht Kemal! Nein!",
     "Wie bitte? Nie!",
     "Wie bitte? Niemals!",
     "Wie bitte? Nein, du bist ein Hund!",
     "Wie bitte? Du bist ein Hund! Komm rein!",
     "Wie bitte? Du bist ein Hund! Nein!"
    ],
    "but": [
     {
      "if": "wie bitte du bist mila|wie bitte bist du mila|wie bitte du bist kemal|wie bitte bist du kemal|wie bitte du bist nicht kemal|wie bitte du bist ein hund|wie bitte bist du ein hund",
      "say": "Right. She giggles. This time also say if she may come in."
     },
     {
      "if": "du bist mila|bist du mila|bist du kemal|du bist kemal|du bist mila komm rein",
      "say": "Right. She giggles. This time say first that you didn't catch it."
     },
     {
      "if": "wie bitte|wie bitte ah|wie bitte bist du neu",
      "say": "Right. This time also say if she may come in."
     },
     {
      "if": "~komm nicht rein",
      "say": "Right, she may not come in. This time say it with *nein*."
     },
     {
      "if": "komm rein|nein|nein danke|nein du bist mila|ja|ja gern|ja gerne|gern|gerne|klar|herein",
      "say": "Right. This time say first that you didn't catch it."
     },
     {
      "if": "bist du neu|bist du neu komm rein|hallo bist du neu",
      "say": "Right. You did ask that. But she mumbled. What do you say when you didn't catch it?"
     },
     {
      "if": "was komm rein|bitte komm rein|entschuldigung komm rein|entschuldigung|entschuldigung nein",
      "say": "Right. This time start with the two words Renate used."
     }
    ],
    "slips": [
     {
      "if": "~kom rain|~kom rajn|~kåm rein",
      "say": "It sounds right. It has two *m*, and then *e* before *i*."
     },
     {
      "if": "wie bitte kom|kom",
      "say": "That word has two *m*. And one more word comes after it."
     },
     {
      "if": "wie bitte komm|komm",
      "say": "*Komm* is right. One more word comes after it."
     },
     {
      "if": "wie bitte rein",
      "say": "The last word is right. One is missing before it."
     },
     {
      "if": "~komm in|~kom in|~come in",
      "say": "*Komm* is how it starts. Think of Renate at the door. What was her last word?"
     },
     {
      "if": "~komm rain|~komm rhein",
      "say": "It sounds right. The last word is written another way."
     },
     {
      "if": "~komm ren|~komm rei|~komm rin",
      "say": "Look at the word after *komm*. Think of Renate at the door."
     },
     {
      "if": "~kommt rein|~komme rein|~kommen rein",
      "say": "The word before *rein* is too long. What did Renate call to you at the door?"
     },
     {
      "if": "komm rein wie bitte",
      "say": "Both are right. She mumbled first, so which comes first?"
     },
     {
      "if": "~vi bitte|~vie bitte",
      "say": "Look at the first letter. It sounds like that, and is written another way."
     }
    ],
    "again": {
     "w": [
      "Wie bitte?",
      "Komm rein!"
     ],
     "at": "playring2",
     "to": "Mila Kemal Paul",
     "free": [
      "Ich bin Renate",
      "Ich heiße Renate",
      "Hallo Mila",
      "Hallo Paul",
      "Hallo Kemal"
     ],
     "too": [
      "Wie bitte? Klar!",
      "Wie bitte? Na klar!",
      "Wie bitte? Natürlich!",
      "Wie bitte? Gern!",
      "Wie bitte? Gerne!",
      "Wie bitte? Herein!",
      "Wie bitte? Ja!"
     ],
     "but": [
      {
       "if": "was komm rein|bitte komm rein|entschuldigung komm rein",
       "say": "Right. This time start with the two words Renate used."
      },
      {
       "if": "wie bitte nein|wie bitte nein danke",
       "say": "Right. This time let her in."
      },
      {
       "if": "wie bitte nein du bist nicht kemal|wie bitte du bist nicht kemal|wie bitte nie|wie bitte niemals",
       "say": "Right. This time let her in."
      }
     ],
     "slips": [
      {
       "if": "~vi bitte|~vie bitte",
       "say": "Look at the first letter. It sounds like that, and is written another way."
      },
      {
       "if": "wie bitte kom|kom",
       "say": "That word has two *m*. And one more word comes after it."
      },
      {
       "if": "wie bitte komm|komm",
       "say": "*Komm* is right. One more word comes after it."
      }
     ],
     "react": "She comes in, and bows to the cactus.",
     "sit": "She rings again, and mumbles into her collar.",
     "do": "Say you didn't catch it. Let her in.",
     "ok": [
      "Wie bitte? Komm rein!"
     ]
    },
    "react": [
     {
      "if": "komm rein",
      "then": "Mila falls over the suitcase. Clonk, says the box."
     },
     {
      "if": "nö",
      "then": "The doorbell waits. Then a hand comes round the door, with a biscuit in it. She falls over the suitcase all the same. Clonk, says the box."
     },
     {
      "if": "nee",
      "then": "The doorbell waits. Then a hand comes round the door, with a biscuit in it. She falls over the suitcase all the same. Clonk, says the box."
     },
     {
      "if": "raus",
      "then": "The doorbell waits. Then a hand comes round the door, with a biscuit in it. She falls over the suitcase all the same. Clonk, says the box."
     },
     {
      "if": "nicht",
      "then": "The doorbell waits. Then a hand comes round the door, with a biscuit in it. She falls over the suitcase all the same. Clonk, says the box."
     },
     {
      "if": "keinen",
      "then": "The doorbell waits. Then a hand comes round the door, with a biscuit in it. She falls over the suitcase all the same. Clonk, says the box."
     },
     {
      "if": "nein",
      "then": "The doorbell waits. Then a hand comes round the door, with a biscuit in it. She falls over the suitcase all the same. Clonk, says the box."
     },
     {
      "if": "wie bitte",
      "then": "She takes that as a yes, and falls over the suitcase. Clonk, says the box."
     }
    ]
   },
   {
    "k": "write",
    "at": "hall",
    "after": "hall2",
    "ear": true,
    "m": [
     "Wie bitte?",
     "Danke"
    ],
    "who": "Renate > the telephone",
    "form": "neutral",
    "sit": "The real Renate is on the phone in the hall.",
    "de": "Ein Hund? … Wie bitte? … Nein, danke.",
    "tr": {
     "ein": ""
    },
    "do": "Write what she says.",
    "ok": [
     "Ein Hund? Wie bitte? Nein, danke"
    ],
    "slips": [
     {
      "if": "~vi bitte|~vie bitte",
      "say": "Look at the first letter of her second line. It sounds like that, and is written another way."
     },
     {
      "if": "~wie bitter|~wie bite|~wie bitt",
      "say": "Listen to the end of her second line."
     },
     {
      "if": "~nein tanke|~nein danka|~nein dank|~nein danker",
      "say": "Listen to the very last word again."
     },
     {
      "if": "~ein hunt|~ein hundt",
      "say": "It sounds like that. Think of the Swedish word, and how it ends."
     },
     {
      "if": "ein hund wie bitte|ein hund wie bitte nein",
      "say": "Right so far. She says one more thing."
     },
     {
      "if": "~en hund|~in hund",
      "say": "Listen to the very first word. It has three letters."
     }
    ],
    "stay": true,
    "again": {
     "w": [
      "Guten Tag"
     ],
     "ear": true,
     "at": "hall2",
     "who": "Renate > the telephone",
     "form": "neutral",
     "de": "Guten Tag. … Ein Hund? … Nein!",
     "tr": {
      "ein": ""
     },
     "react": "She hangs up. It was the same dog.",
     "sit": "It rings again at once.",
     "do": "Write what she says.",
     "ok": [
      "Guten Tag. Ein Hund? Nein!"
     ]
    },
    "react": "She hangs up. The tram depot has a dog, and wants to know if she would like it.\nMila has two fingers under the lid of the box. *Nein!* says Renate, and puts it on top of the cupboard. Clonk."
   },
   {
    "k": "reply",
    "at": "paulring",
    "after": "paulgame",
    "free": [
     "Ich bin Renate",
     "Bist du neu?",
     "Bist du Paul?",
     "Du bist Paul",
     "Ich heiße Renate"
    ],
    "ear": true,
    "m": [
     "Komm rein!"
    ],
    "who": "Kemal > you",
    "de": "Guten Tag. Ich bin … Paul.",
    "sit": "Now Kemal wants a go. He is playing somebody.",
    "do": "Ask him in, by name.",
    "deaf": {
     "said": "Guten Tag. Ich bin … Mila.",
     "ok": "Komm rein, Mila!"
    },
    "ok": [
     "Komm rein, Paul!",
     "Paul, komm rein!",
     "Guten Tag, Paul. Komm rein!",
     "Hallo Paul! Komm rein!"
    ],
    "too": [
     "Bist du Paul? Komm rein!",
     "Du bist Paul. Komm rein!",
     "Ah, du bist Paul! Komm rein!",
     "Bitte komm rein, Paul!",
     "Komm bitte rein, Paul!",
     "Komm doch rein, Paul!",
     "Ja, Paul, komm rein!",
     "Ah, Paul! Komm rein!",
     "Wie bitte? Komm rein, Paul!",
     "Ich bin Renate. Komm rein, Paul!",
     "Guten Tag, Paul. Ich bin Renate. Komm rein!",
     "Du bist Kemal",
     "Nein, du bist Kemal",
     "Nein, Kemal",
     "Nein, du bist Kemal. Komm rein!",
     "Du bist Kemal. Komm rein!",
     "Komm rein, Paul! Du bist Kemal.",
     "Nein, du bist nicht Paul",
     "Du bist nicht Paul"
    ],
    "but": [
     {
      "if": "komm rein|guten tag komm rein|ja komm rein|bitte komm rein",
      "say": "Right. This time with the name."
     },
     {
      "if": "~frau schäfer",
      "say": "That's Renate's name. Which name comes after the pause?"
     },
     {
      "if": "bist du kemal|nein bist du kemal|hallo kemal",
      "say": "Right. He knows it too. This time play along, with the name he says."
     }
    ],
    "slips": [
     {
      "if": "~kom rain|~kom rajn|~kåm rein",
      "say": "It sounds right. It has two *m*, and then *e* before *i*."
     },
     {
      "if": "~komm rein kemal|kemal komm rein|hallo kemal komm rein|guten tag kemal komm rein|ja kemal komm rein|~kom rein kemal",
      "say": "*Komm rein* is right. But who does he say he is?"
     },
     {
      "if": "~mila|komm rein renate|renate komm rein|guten tag renate komm rein|guten tag renate|hallo renate",
      "say": "Listen again. Which name comes after the pause?"
     },
     {
      "if": "~komm in|~kom in|~come in",
      "say": "*Komm* is how it starts. Think of Renate at the door. What was her last word?"
     },
     {
      "if": "~komm rain|~komm rhein",
      "say": "It sounds right. The word after *komm* is written another way."
     },
     {
      "if": "~komm ren|~komm rei|~komm rin",
      "say": "Look at the word after *komm*. Think of Renate at the door."
     },
     {
      "if": "guten tag paul|hallo paul",
      "say": "That greets him, and he's still standing in the door. Ask him in."
     },
     {
      "if": "paul",
      "say": "The name is right. Now ask him in."
     }
    ],
    "stay": true,
    "again": {
     "w": [
      "Komm rein!"
     ],
     "at": "milaknock",
     "to": "Renate",
     "free": [
      "Bist du neu?",
      "Bist du Renate?",
      "Du bist Renate"
     ],
     "same": {
      "Paul": "Renate",
      "Kemal": "Mila"
     },
     "replies": true,
     "but": [
      {
       "if": "~frau schäfer",
       "say": "Right, that's her. This time with the name she says."
      }
     ],
     "words": {
      "He": "She",
      "he": "she",
      "he's": "she's",
      "him": "her",
      "Him": "Her"
     },
     "slips": [
      {
       "if": "~ich bin renate",
       "say": "That says you are Renate. She's at the door. Ask her in."
      },
      {
       "if": "~mila|~paul|~kemal",
       "say": "Listen again. Who does she say she is?"
      }
     ],
     "ear": true,
     "who": "Mila > you",
     "de": "Ich bin Renate.",
     "deaf": {
      "said": "Ich bin Paul.",
      "ok": "Komm rein, Paul!"
     },
     "react": "She comes in, and looks for the coffee.",
     "sit": "Mila knocks. Her voice is very deep.",
     "do": "Ask her in, by name.",
     "ok": [
      "Komm rein, Renate!",
      "Renate, komm rein!",
      "Hallo Renate, komm rein!",
      "Guten Tag, Renate. Komm rein!"
     ]
    },
    "react": [
     {
      "if": "kemal",
      "then": "He looks behind him, for Kemal. Then he comes in all the same."
     },
     {
      "if": "nicht paul",
      "then": "He looks down at himself. Then he comes in all the same."
     },
     {
      "if": "paul",
      "then": "He is pleased. He had practised on the stairs."
     }
    ]
   },
   {
    "k": "say",
    "at": "paulgame",
    "r": true,
    "whole": true,
    "me": true,
    "m": [
     "Ich bin",
     "Und du?"
    ],
    "sit": "Paul? With a cushion for a parcel? You don't believe a word of it.",
    "do": "Say who you are. Ask back, aloud.",
    "ok": [
     "Ich bin <name>. Und du?"
    ],
    "but": [
     {
      "if": "ich bin <name> bist du paul|ich bin <name> bist du kemal|ich bin <name> du bist kemal|ich bin <name> wer bist du",
      "say": "Right. This time ask back with the two short words."
     }
    ],
    "react": "*Ich bin … Kemal.* He isn't good at this."
   },
   {
    "k": "order",
    "at": "miladoor",
    "later": {
     "react": "He has the right parcel now. And the wrong house."
    },
    "ear": true,
    "w": [
     "Guten Tag",
     "Ich bin",
     "Bist du",
     "neu",
     "Wie bitte?",
     "Komm rein!"
    ],
    "who": "Paul > Mila",
    "form": "neutral",
    "sit": "Mila gets to the door first. Paul mumbles. You see five lines and hear four.",
    "decoy": "Nein, danke!",
    "de": "Guten Tag. Ich bin Paul. · Bist du neu? · Wie bitte? · Komm rein!",
    "do": "Put the four you hear in order.",
    "ok": [
     "Guten Tag. Ich bin Paul. · Bist du neu? · Wie bitte? · Komm rein!"
    ],
    "deaf": {
     "ok": "Guten Tag. Ich bin Paul. · Komm rein! · Wie bitte? · Bist du neu?",
     "hint": "Who speaks first when a door opens?"
    },
    "hint": "Who speaks first when a door opens? Listen from the start.",
    "lines": "Paul: Guten Tag. Ich bin Paul. – Mila: Bist du neu? – Paul: … – Mila: Wie bitte? – Paul: … – Mila: Komm rein!",
    "again": {
     "w": [
      "Guten Tag",
      "Ich bin",
      "Wie bitte?",
      "Bist du",
      "neu",
      "Komm rein!"
     ],
     "decoy": "Und du?",
     "de": "Guten Tag. Ich bin Paul. · Wie bitte? · Bist du neu? · Komm rein!",
     "react": "Mila lets him in. He can't remember why he came.",
     "sit": "Once more, and now Paul mumbles his name. You see five lines and hear four.",
     "do": "Put the four you hear in order.",
     "who": "Paul > Mila",
     "ok": [
      "Guten Tag. Ich bin Paul. · Wie bitte? · Bist du neu? · Komm rein!"
     ]
    },
    "react": "He wants the parcel back. It was for the second floor. So he was on the wrong floor, too."
   },
   {
    "k": "end",
    "at": "bells",
    "en": "Down at the door, somebody has put your name under Renate's bell. Upstairs, Mila stands on a chair with her ear to the box. On the lid it says *Lotte*.",
    "dog": "Under your name Mila has written *Hund?*"
   }
  ]
 ]
}
