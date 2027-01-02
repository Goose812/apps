// Written by german/check/build.mjs from german/phases/1.7/unit1.mjs and german/phases/2.2/more.mjs. Change that.
export default {
 "units": [
  {
   "title": "Komm rein!",
   "extras": [
    {
     "id": "0.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: the kitchen without you",
     "line": "Mila asks somebody something, and gets no answer.",
     "made": "kitchen"
    },
    {
     "id": "0.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln: is the Dom finished?",
     "line": "They began to build it in 1248.",
     "made": "koeln"
    },
    {
     "id": "0.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": "Who lives where? They only tell you half of it."
    },
    {
     "id": "0.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: Paul at the next house",
     "line": "Another street, another door, and the same Paul."
    },
    {
     "id": "0.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells, another round",
     "line": "Who lives where? They only tell you half of it."
    },
    {
     "id": "0.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: Paul asks Frau Nowak",
     "line": "He asks where Renate is, and Frau Nowak takes her time."
    },
    {
     "id": "0.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells, one more round",
     "line": "Who lives where? They only tell you half of it."
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "say hello and who you are",
     "name": "saying hello"
    },
    {
     "id": "a1",
     "can": "say where you're from and where you live",
     "name": "where you're from"
    },
    {
     "id": "a2",
     "can": "say how you are, and ask back",
     "name": "how you are"
    },
    {
     "id": "a3",
     "can": "say how long you're staying",
     "name": "how long you're staying"
    },
    {
     "id": "a4",
     "can": "find a door, or a person",
     "name": "finding a door"
    },
    {
     "id": "a5",
     "can": "slow them down, and keep them in German",
     "name": "slowing them down"
    }
   ],
   "lessons": [
    {
     "title": "The third floor",
     "easy": false,
     "made": true,
     "tonight": "Komm rein!",
     "when": "When a friend is at the door.",
     "parts": [
      {
       "name": "The third floor",
       "min": 5,
       "line": "You stand in the street with a suitcase, and nobody knows who you are."
      },
      {
       "name": "In the kitchen",
       "min": 4,
       "line": "Somebody under the table wants to know who you are."
      },
      {
       "name": "A man with your suitcase",
       "min": 4,
       "line": "Somebody is on the stairs with your suitcase, and it isn't alone."
      }
     ]
    },
    {
     "title": "The form",
     "easy": false,
     "made": false,
     "tonight": "Ich komme aus Schweden.",
     "when": "When somebody hears that you aren't from there.",
     "parts": [
      {
       "name": "The form",
       "min": 5,
       "line": "Three people know your name and nothing else. Mila has guessed Australia."
      },
      {
       "name": "The form",
       "min": 4,
       "line": "Three people know your name and nothing else. Mila has guessed Australia."
      },
      {
       "name": "The form",
       "min": 4,
       "line": "Three people know your name and nothing else. Mila has guessed Australia."
      }
     ]
    },
    {
     "title": "Not tired",
     "easy": false,
     "made": false,
     "tonight": "Gut. Und dir?",
     "when": "When somebody asks how you are.",
     "parts": [
      {
       "name": "Not tired",
       "min": 5,
       "line": "Everybody is polite, and everybody says they're fine."
      },
      {
       "name": "Not tired",
       "min": 4,
       "line": "Everybody is polite, and everybody says they're fine."
      },
      {
       "name": "Not tired",
       "min": 4,
       "line": "Everybody is polite, and everybody says they're fine."
      }
     ]
    },
    {
     "title": "English costs",
     "easy": false,
     "made": false,
     "tonight": "Langsam, bitte. Ich lerne Deutsch.",
     "when": "When they go too fast, or change to English.",
     "parts": [
      {
       "name": "English costs",
       "min": 5,
       "line": "Paul is back, and he has his English ready."
      },
      {
       "name": "English costs",
       "min": 4,
       "line": "Paul is back, and he has his English ready."
      },
      {
       "name": "English costs",
       "min": 4,
       "line": "Paul is back, and he has his English ready."
      }
     ]
    },
    {
     "title": "Radio Mila",
     "easy": true,
     "made": false,
     "tonight": "Und wo wohnst du?",
     "when": "When they've asked about you. Ask back.",
     "parts": [
      {
       "name": "Radio Mila",
       "min": 5,
       "line": "It's raining, and Mila has a wooden spoon."
      },
      {
       "name": "Radio Mila",
       "min": 4,
       "line": "It's raining, and Mila has a wooden spoon."
      },
      {
       "name": "Radio Mila",
       "min": 4,
       "line": "It's raining, and Mila has a wooden spoon."
      }
     ]
    },
    {
     "title": "Two weeks",
     "easy": false,
     "made": false,
     "tonight": "Ich bleibe zwei Wochen.",
     "when": "When they ask how long you're staying. Put your own number in.",
     "parts": [
      {
       "name": "Two weeks",
       "min": 5,
       "line": "It says on your ticket when you go back, and you are the only one who has read it."
      },
      {
       "name": "Two weeks",
       "min": 4,
       "line": "It says on your ticket when you go back, and you are the only one who has read it."
      },
      {
       "name": "Two weeks",
       "min": 4,
       "line": "It says on your ticket when you go back, and you are the only one who has read it."
      }
     ]
    },
    {
     "title": "The left door",
     "easy": false,
     "made": false,
     "tonight": "Entschuldigung, wo ist die Toilette?",
     "when": "In somebody's home, or a café.",
     "parts": [
      {
       "name": "The left door",
       "min": 5,
       "line": "You need boots for Lotte's garden, and Mila takes you down to borrow Kemal's. You've been in the house for three hours. Nobody has told you where the toilet is, and now it's urgent."
      },
      {
       "name": "The left door",
       "min": 4,
       "line": "You need boots for Lotte's garden, and Mila takes you down to borrow Kemal's. You've been in the house for three hours. Nobody has told you where the toilet is, and now it's urgent."
      },
      {
       "name": "The left door",
       "min": 4,
       "line": "You need boots for Lotte's garden, and Mila takes you down to borrow Kemal's. You've been in the house for three hours. Nobody has told you where the toilet is, and now it's urgent."
      }
     ]
    },
    {
     "title": "Number seventeen",
     "easy": true,
     "made": false,
     "tonight": "Ich bin neu hier.",
     "when": "To the neighbours, anywhere.",
     "parts": [
      {
       "name": "Number seventeen",
       "min": 5,
       "line": "The box has gone clonk since two o'clock, and nobody has opened it."
      },
      {
       "name": "Number seventeen",
       "min": 4,
       "line": "The box has gone clonk since two o'clock, and nobody has opened it."
      },
      {
       "name": "Number seventeen",
       "min": 4,
       "line": "The box has gone clonk since two o'clock, and nobody has opened it."
      }
     ]
    }
   ]
  },
  {
   "title": "Setz dich!",
   "extras": [
    {
     "id": "1.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "1.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "1.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "1.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "1.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "1.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "1.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 2",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 2",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 2",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 2",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 2",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 2",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 2",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 2",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 2",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 2",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Nächster Halt",
   "extras": [
    {
     "id": "2.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "2.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "2.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "2.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "2.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "2.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "2.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 3",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 3",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 3",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 3",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 3",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 3",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 3",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 3",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 3",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 3",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Kommst du mit?",
   "extras": [
    {
     "id": "3.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "3.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "3.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "3.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "3.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "3.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "3.game.6",
     "do": "game",
     "min": 4,
     "after": 9,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 4",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 4",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 9 of unit 4",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 9 of unit 4",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 9 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 9 of unit 4",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Ich möchte bleiben",
   "extras": [
    {
     "id": "4.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "4.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "4.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "4.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "4.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "4.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "4.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 5",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 5",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 5",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 5",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 5",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 5",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 5",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 5",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 5",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 5",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Ich habe nichts gesagt",
   "extras": [
    {
     "id": "5.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "5.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "5.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "5.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "5.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "5.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "5.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 6",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 6",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 6",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 6",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 6",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 6",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 6",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 6",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 6",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 6",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Was tut Ihnen weh?",
   "extras": [
    {
     "id": "6.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "6.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "6.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "6.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "6.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "6.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "6.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 7",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 7",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 7",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 7",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 7",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 7",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 7",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 7",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 7",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 7",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Ist die Wohnung noch frei?",
   "extras": [
    {
     "id": "7.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "7.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "7.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "7.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "7.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "7.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "7.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 8",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 8",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 8",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 8",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 8",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 8",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 8",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 8",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 8",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 8",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Der Kürbis",
   "extras": [
    {
     "id": "8.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "8.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "8.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "8.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "8.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "8.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "8.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 9",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 9",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 9",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 9",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 9",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 9",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 9",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 9",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 9",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 9",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  },
  {
   "title": "Der Kaffee ist fertig",
   "extras": [
    {
     "id": "9.listen.0",
     "do": "listen",
     "min": 1,
     "after": 1,
     "name": "Listen: after lesson 1",
     "line": ""
    },
    {
     "id": "9.koeln.1",
     "do": "koeln",
     "min": 3,
     "after": 2,
     "from": 0,
     "name": "Köln",
     "line": ""
    },
    {
     "id": "9.game.2",
     "do": "game",
     "min": 4,
     "after": 3,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "9.listen.3",
     "do": "listen",
     "min": 3,
     "after": 4,
     "name": "Listen: after lesson 4",
     "line": ""
    },
    {
     "id": "9.game.4",
     "do": "game",
     "min": 4,
     "after": 6,
     "name": "The doorbells",
     "line": ""
    },
    {
     "id": "9.listen.5",
     "do": "listen",
     "min": 3,
     "after": 7,
     "name": "Listen: after lesson 7",
     "line": ""
    },
    {
     "id": "9.game.6",
     "do": "game",
     "min": 4,
     "after": 8,
     "name": "The doorbells",
     "line": ""
    }
   ],
   "abilities": [
    {
     "id": "a0",
     "can": "thing 1",
     "name": "thing 1"
    },
    {
     "id": "a1",
     "can": "thing 2",
     "name": "thing 2"
    },
    {
     "id": "a2",
     "can": "thing 3",
     "name": "thing 3"
    },
    {
     "id": "a3",
     "can": "thing 4",
     "name": "thing 4"
    },
    {
     "id": "a4",
     "can": "thing 5",
     "name": "thing 5"
    },
    {
     "id": "a5",
     "can": "thing 6",
     "name": "thing 6"
    }
   ],
   "lessons": [
    {
     "title": "Lesson 1 of unit 10",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 1 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 1 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 2 of unit 10",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 2 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 2 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 3 of unit 10",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 3 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 3 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 4 of unit 10",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 4 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 4 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 5 of unit 10",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 5 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 5 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 6 of unit 10",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 6 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 6 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 7 of unit 10",
     "easy": false,
     "made": false,
     "parts": [
      {
       "name": "Lesson 7 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 7 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    },
    {
     "title": "Lesson 8 of unit 10",
     "easy": true,
     "made": false,
     "parts": [
      {
       "name": "Lesson 8 of unit 10",
       "min": 5,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      },
      {
       "name": "Lesson 8 of unit 10",
       "min": 4,
       "line": "What happened last stands here."
      }
     ]
    }
   ]
  }
 ],
 "words": [
  {
   "de": "Stock",
   "from": 2,
   "en": "floor",
   "sv": "våning",
   "note": "*3. Stock* is three flights up.",
   "line": [
    "The doorbells",
    "Schäfer, 3. Stock"
   ]
  },
  {
   "de": "Guten Tag",
   "from": 3,
   "en": "hello, good day",
   "sv": "god dag, hej",
   "note": "From late morning to early evening. Before that it's *Guten Morgen*.",
   "line": [
    "Paul, at the door",
    "Guten Tag. Ich bin Paul."
   ]
  },
  {
   "de": "Hallo",
   "from": 102,
   "en": "hello, hi",
   "sv": "hej",
   "note": "Fine with nearly everybody. *Guten Tag* is more formal.",
   "line": [
    "Mila, under the table",
    "Hallo! Bist du neu?"
   ]
  },
  {
   "de": "Ich bin …",
   "card": "Ich bin",
   "from": 3,
   "en": "I am …, I'm …",
   "sv": "jag är …",
   "forms": "ich bin · du bist",
   "note": "Also for your name.",
   "line": [
    "Paul, at the door",
    "Ich bin Paul!"
   ]
  },
  {
   "de": "Bist du …?",
   "card": "Bist du",
   "from": 102,
   "en": "are you …?",
   "sv": "är du …?",
   "forms": "ich bin · du bist",
   "note": "To a friend, or to a child. Swedish turns it around in the same way.",
   "line": [
    "Mila, under the table",
    "Bist du neu?"
   ]
  },
  {
   "de": "Du bist …",
   "from": 102,
   "en": "you are …",
   "sv": "du är …",
   "forms": "ich bin · du bist",
   "note": "In a question they change places: *Bist du neu?*",
   "line": [
    "The rule",
    "Ich bin. Du bist."
   ]
  },
  {
   "de": "Wie bitte?",
   "from": 3,
   "en": "sorry? what was that?",
   "sv": "va? förlåt?",
   "note": "For when you didn't catch it. Your voice goes up at the end.",
   "line": [
    "Renate, and the coffee grinder",
    "Wie bitte?"
   ]
  },
  {
   "de": "Komm rein!",
   "from": 7,
   "en": "come in!",
   "sv": "kom in!",
   "note": "To one person you call *du*.",
   "line": [
    "Renate, at the door",
    "Komm rein!"
   ]
  },
  {
   "de": "Danke",
   "from": 7,
   "en": "thanks, thank you",
   "sv": "tack",
   "note": "If somebody offers you something, *danke* alone can mean no.",
   "line": [
    "Renate, when Paul has shouted his name",
    "Ah. Danke."
   ]
  },
  {
   "de": "neu",
   "from": 102,
   "en": "new",
   "sv": "ny",
   "line": [
    "Mila, under the table",
    "Bist du neu?"
   ]
  },
  {
   "de": "Und du?",
   "from": 107,
   "en": "and you?",
   "sv": "och du?",
   "note": "The short way to ask back.",
   "line": [
    "You, to Kemal",
    "Nein, ich bin neu. Und du?"
   ]
  },
  {
   "de": "ja",
   "from": 105,
   "en": "yes",
   "sv": "ja",
   "line": [
    "You, to the table",
    "Ja, ich bin neu."
   ]
  },
  {
   "de": "nein",
   "from": 105,
   "en": "no",
   "sv": "nej",
   "line": [
    "Renate, to Paul and his parcel",
    "Nein, danke!"
   ]
  },
  {
   "de": "ein Hund",
   "also": {
    "hund": "dog"
   },
   "from": 107,
   "en": "a dog",
   "sv": "en hund",
   "line": [
    "Mila, under the table",
    "Ich bin ein Hund."
   ]
  }
 ],
 "tonight": {
  "k": "reply",
  "fast": false,
  "w": [
   "Komm rein!"
  ],
  "at": "friend",
  "shows": "Your own door at home, open. A friend stands on the mat in the rain.",
  "strip": "a friend on the mat",
  "sit": "This evening a friend is at your door.",
  "do": "Ask your friend in.",
  "ok": [
   "Komm rein!",
   "Hallo! Komm rein!",
   "Ja, komm rein!"
  ],
  "friend": true,
  "free": [
   "Ich bin <name>",
   "Freut mich"
  ],
  "too": [
   "Komm schnell rein!",
   "Hallo! Komm schnell rein!",
   "Guten Abend! Komm rein!",
   "Hallo! Guten Abend! Komm rein!",
   "Komm bitte rein!"
  ],
  "but": [
   {
    "if": "~guten morgen",
    "say": "Right in the morning. It's evening."
   },
   {
    "if": "hallo|hallo ich bin <name>|ich bin <name>|guten abend",
    "say": "Right so far. Now ask your friend in."
   },
   {
    "if": "~guten tag",
    "say": "Right earlier in the day. It's evening, and it's a friend. This time without it."
   },
   {
    "if": "~kommt rein",
    "say": "Right, to more than one. This is one friend."
   }
  ],
  "slips": [
   {
    "if": "~gut abend|~gute abend|~guter abend|~god abend|~guden abend|~gutes abend",
    "say": "*Abend* is right. The word before it ends as in *Guten Tag*."
   },
   {
    "if": "~hej|~hejsan|~hallå|~tja",
    "say": "*Hej* is Swedish. You know a German one."
   },
   {
    "if": "~kom in",
    "say": "That's Swedish. In German the first word has two *m*. What did Renate say at the door?"
   },
   {
    "if": "~komm in",
    "say": "*Komm* is right. What was Renate's last word at the door?"
   },
   {
    "if": "~come in",
    "say": "That's English. What did Renate say at the door?"
   },
   {
    "if": "~kom rain|~kom rajn|~kåm rein|~com rein|~com rain",
    "say": "It sounds right. It has two *m*, and then *e* before *i*."
   },
   {
    "if": "~kom rein",
    "say": "The second word is right. The first has two *m*."
   },
   {
    "if": "~komm rain|~komm rajn|~komm rhein",
    "say": "It sounds right. The last word is written with *e* first, and no *h*."
   },
   {
    "if": "~komm ren|~komm rin|~komm rei|~komm reen|~komm rine",
    "say": "*Komm* is right. Look at the word after it."
   },
   {
    "if": "~komme rein|~kommen rein",
    "say": "The first word is too long. It stops after *m*."
   },
   {
    "if": "komm|rein",
    "say": "That's one of the two words."
   }
  ]
 },
 "lie": {
  "k": "lie",
  "at": "play",
  "who": "Mila",
  "w": [],
  "bye": "Mila says that she could be Kemal, if the beard was hers.",
  "caught": "That's the lie. Mila looks at the ceiling.",
  "sit": "Mila wants to keep the cap. She says three things.",
  "says": [
   "Du bist neu.",
   "Ich bin Kemal.",
   "Du bist <name>."
  ],
  "lie": 1,
  "nods": [
   "Mila nods. You are new, and you said so yourself.",
   "",
   "Mila nods, and holds up her hand. Your name is on it."
  ],
  "do": "Tap the one that isn't true.",
  "hint": "So that one is true. Look at who each line is about: *ich* is Mila, *du* is you.",
  "to": "Mila",
  "truth": "*Ich* is Mila, and she isn't Kemal.",
  "fix": "Tell her who she really is.",
  "enough": "du bist mila",
  "ok": [
   "Du bist Mila",
   "Nein, du bist Mila"
  ],
  "too": [
   "Du bist nicht Kemal",
   "Nein, du bist nicht Kemal",
   "Nein! Du bist nicht Kemal. Du bist Mila.",
   "Du bist nicht Kemal. Du bist Mila.",
   "Nein, Mila",
   "Du bist Mila, nicht Kemal",
   "Hallo, Mila"
  ],
  "but": [
   {
    "if": "~du heißt mila|~du heisst mila|~dein name ist mila",
    "say": "Right. This time with *bist*."
   },
   {
    "if": "ich bin <name>|nein ich bin <name>|ich bin neu|nein ich bin neu|ja ich bin neu",
    "say": "Right, but that's about you. This time say who she is."
   },
   {
    "if": "nein",
    "say": "Right so far. Now say who she is."
   }
  ],
  "slips": [
   {
    "if": "~du bist <name>",
    "say": "From you, *du* means Mila. *<name>* is you. So who is she?"
   },
   {
    "if": "~ich bin mila|ich bin nicht kemal|nein ich bin nicht kemal|~ich bin nicht mila",
    "say": "This is about her, and you're talking to her. So which word goes first?"
   },
   {
    "if": "~du bist nein kemal|~du bist nein|~du bist inte kemal|~du bist not kemal|~du bist kein kemal|~du bist no kemal|~du bist nich kemal|~du bist ingen kemal",
    "say": "You can leave out the *not*. Say who she is."
   }
  ],
  "why": [
   {
    "if": "~ich bin",
    "say": "You wrote *ich bin*. To her it's *du bist*."
   }
  ],
  "react": "*Schade.* (A pity.) She keeps the cap on.",
  "again": {
   "w": [
    "Ich bin",
    "neu"
   ],
   "to": "Mila",
   "who": "Mila",
   "alone": "Mila has three new ones for you.",
   "bye": "Mila says that everybody has been new once. She was too, before the biscuits.",
   "says": [
    "Ich bin Mila.",
    "Ich bin neu.",
    "Du bist <name>."
   ],
   "lie": 1,
   "nods": [
    "Mila points at herself, and nods.",
    "",
    "Mila nods, and holds up her hand. Your name is on it."
   ],
   "sit": "She has three more.",
   "caught": "That's the lie. She knew where the biscuits were.",
   "truth": "*Ich* is Mila, and she isn't new.",
   "fix": "Tell her who is new.",
   "enough": "ich bin neu",
   "ok": [
    "Ich bin neu",
    "Nein, ich bin neu"
   ],
   "too": [
    "Du bist nicht neu",
    "Nein, du bist nicht neu",
    "Nein! Du bist nicht neu. Ich bin neu."
   ],
   "but": [
    {
     "if": "nein",
     "say": "Right so far. Now say who is new."
    },
    {
     "if": "~ich bin <name>",
     "say": "Right. This time say that you're new."
    },
    {
     "if": "~ich bin auch neu",
     "say": "*Auch* says that she is new too. This time without it."
    },
    {
     "if": "~du bist mila",
     "say": "Right, she is. This time say who is new."
    }
   ],
   "slips": [
    {
     "if": "~du bist neu",
     "say": "That tells her that she's new. You're talking about yourself, so which word goes first?"
    }
   ],
   "react": "She nods. It was worth a try."
  }
 },
 "lie2": {
  "k": "lie",
  "at": "playring2",
  "who": "Mila",
  "w": [
   "Ich bin"
  ],
  "bye": "Mila says that you could be Mila, if you practised.",
  "caught": "That's the lie. Mila has to sit down.",
  "sit": "Mila says three things. She wants to know if you're paying attention.",
  "says": [
   "Ich bin Mila.",
   "Du bist Mila.",
   "Du bist <name>."
  ],
  "lie": 1,
  "nods": [
   "Mila points at herself, and nods.",
   "",
   "Mila nods, and holds up her hand. Your name is on it."
  ],
  "do": "Tap the one that isn't true.",
  "hint": "So that one is true. Look at who each line is about: *ich* is Mila, *du* is you.",
  "me": true,
  "to": "Mila",
  "truth": "*Du* is you, and you aren't Mila.",
  "fix": "Tell her who you are.",
  "enough": "ich bin <name>",
  "ok": [
   "Ich bin <name>",
   "Nein, ich bin <name>"
  ],
  "too": [
   "Du bist nicht ich",
   "Nein, du bist nicht ich",
   "Du bist nicht ich. Ich bin <name>.",
   "Nein, du bist nicht ich. Ich bin <name>.",
   "Nein, du bist nicht <name>. Ich bin <name>.",
   "Du bist nicht <name>. Ich bin <name>.",
   "Ich bin nicht Mila",
   "Nein, ich bin nicht Mila",
   "Ich bin nicht Mila. Ich bin <name>.",
   "Nein! Ich bin nicht Mila. Ich bin <name>.",
   "Ich heiße <name>",
   "Nein, ich heiße <name>",
   "Nein, du bist Mila",
   "Nein, du bist Mila. Ich bin <name>.",
   "Du bist Mila. Ich bin <name>.",
   "Ich bin nicht Mila. Du bist Mila.",
   "Nein, ich bin nicht Mila. Du bist Mila.",
   "Ich bin <name>, nicht du",
   "Ich bin <name>, nicht Mila",
   "Du bist Mila, nicht ich",
   "Nein, du bist Mila, nicht ich"
  ],
  "but": [
   {
    "if": "nein",
    "say": "Right so far. Now say who you are."
   },
   {
    "if": "~du heißt mila|~du heisst mila|~dein name ist mila",
    "say": "Right, that's Mila. This time say who you are."
   },
   {
    "if": "du bist mila",
    "say": "Right, that's Mila. This time say who you are."
   },
   {
    "if": "ich bin neu|nein ich bin neu|~ich bin nue|~ich bin noi|~ich bin nei|~ich bin nui",
    "say": "Right so far. This time your name."
   }
  ],
  "slips": [
   {
    "if": "~ich bin nein|~ich bin inte|~ich bin not|~ich bin no|~ich bin kein|~ich bin nich|~ich bin ingen",
    "say": "You can leave out the *not*. Say who you are."
   },
   {
    "if": "~du bist <name>",
    "say": "From you, *du* means Mila. You're talking about yourself, so which word goes first?"
   },
   {
    "if": "~du bist nicht mila",
    "say": "That's about Mila. You're talking about yourself, so which word goes first?"
   },
   {
    "if": "~ich bin mila",
    "say": "That isn't you. Say who you are."
   }
  ],
  "why": [
   {
    "if": "~ich bin mila",
    "say": "You wrote *Mila*. That isn't you."
   },
   {
    "if": "~du bist <name>|~du bist neu|~du bist nicht",
    "say": "You wrote *du bist*. About yourself it's *ich bin*."
   }
  ],
  "react": "She nods, and makes a note of it on her hand.",
  "again": {
   "to": "Mila",
   "who": "Mila",
   "alone": "Mila has three new ones for you.",
   "bye": "Mila says that there can be two of you. She would like your room.",
   "says": [
    "Du bist neu.",
    "Ich bin <name>.",
    "Ich bin Mila."
   ],
   "lie": 1,
   "nods": [
    "Mila nods. You are new, and you said so yourself.",
    "",
    "Mila points at herself, and nods."
   ],
   "sit": "She has three more.",
   "caught": "That's the lie. There is only one of you.",
   "truth": "*Ich* is Mila, and she isn't you.",
   "fix": "She isn't you. Tell her who is who.",
   "enough": "du bist mila",
   "ok": [
    "Du bist Mila",
    "Nein, du bist Mila",
    "Ich bin <name>",
    "Nein, ich bin <name>"
   ],
   "too": [
    "Ich bin nicht Mila",
    "Nein, ich bin nicht Mila",
    "Ich bin nicht Mila. Ich bin <name>.",
    "Ich bin nicht Mila. Du bist Mila.",
    "Du bist Mila. Ich bin <name>.",
    "Nein, du bist Mila. Ich bin <name>.",
    "Ich bin <name>. Du bist Mila.",
    "Nein, ich bin <name>. Du bist Mila.",
    "Du bist nicht <name>",
    "Nein, du bist nicht <name>",
    "Nein, du bist nicht <name>. Du bist Mila.",
    "Ich bin <name>, nicht du",
    "Nein, ich bin <name>, nicht du",
    "Du bist Mila, nicht ich",
    "Nein, du bist Mila, nicht ich",
    "Du bist nicht ich",
    "Nein, du bist nicht ich"
   ],
   "but": [
    {
     "if": "nein",
     "say": "Right so far. Now say who she is, or who you are."
    },
    {
     "if": "~du heißt mila|~du heisst mila|~dein name ist mila",
     "say": "Right. This time with *bist*."
    },
    {
     "if": "ich bin neu|nein ich bin neu",
     "say": "Right, and she said so too. This time a name."
    }
   ],
   "slips": [
    {
     "if": "~ich bin mila",
     "say": "From you, *ich* is yourself. Which word means her?"
    },
    {
     "if": "~ich bin nein|~du bist nein|~ich bin inte|~ich bin not|~ich bin no|~ich bin kein|~ich bin nich|~ich bin ingen|~du bist inte|~du bist not|~du bist no|~du bist kein|~du bist nich|~du bist ingen",
     "say": "You can leave out the *not*. Say who is who."
    },
    {
     "if": "~du bist <name>",
     "say": "From you, *du* means Mila. *<name>* is you. So who is she?"
    }
   ],
   "why": [
    {
     "if": "~ich bin mila",
     "say": "You wrote *Mila*. That isn't you."
    }
   ],
   "react": "She crosses something out on her hand."
  }
 },
 "come": {
  "k": "do",
  "ear": true,
  "who": "Renate > the telephone, then Paul",
  "w": [],
  "at": "ajar",
  "shows": "The kitchen door, half open. You can't see who stands outside. You hear Renate in the hall.",
  "sit": "Renate is on the phone, and the doorbell rings at the same time.",
  "de": "Renate: Ein Hund? Nein, danke! – Renate: Hallo, Paul. Komm rein!",
  "do": "Tap who may come in.",
  "pick": [
   "The dog",
   "Kemal",
   "Paul",
   "Mila"
  ],
  "ok": [
   "Paul"
  ],
  "hint": "Listen for *Komm rein!*, and for the name right before it.",
  "react": "He asks who the dog was."
 },
 "listen": {
  "kitchen": {
   "at": "quiet",
   "after": "quiet2",
   "strip": "Mila",
   "shows": "The kitchen, and you aren't in it. You see Mila's back. She is talking, and you can't see to whom.",
   "then": "The same kitchen from the other side. Mila has her hand on your suitcase, and listens to it.",
   "secret": "The suitcase",
   "de": "Mila: Bist du neu? – The suitcase: … – Mila: Wie bitte?",
   "q": "Who doesn't answer?",
   "hint": "Listen to what she asks. Who in this kitchen could be new?",
   "pick": [
    "The suitcase",
    "Renate",
    "Kemal"
   ],
   "ok": "The suitcase",
   "react": "She writes it down: the suitcase is shy."
  }
 },
 "koeln": {
  "title": "Is the Dom finished?",
  "pieces": [
   {
    "at": "dom1",
    "shows": "The Dom half built. On the unfinished tower stands a wooden crane.",
    "en": "Köln began to build the Dom in 1248. Later the money ran out, and for about three hundred years nobody built on it."
   },
   {
    "at": "dom2",
    "shows": "The Dom with its two towers. Scaffolding on one of them.",
    "en": "They called it finished in 1880. By then it had taken 632 years. About a hundred people still work on it, and somewhere there is nearly always scaffolding.",
    "de": [
     "Ist der Dom fertig? – Nein!",
     "Is the Dom finished? No!"
    ]
   },
   {
    "at": "dom3",
    "shows": "The square in front, people, and a door that looks small.",
    "en": "People in Köln say that the world ends when the Dom is done. So nobody is in a hurry.",
    "de": [
     "Und wo ist die Tür? – Unten!",
     "And where is the door? At the bottom!"
    ]
   }
  ],
  "from": [
   [
    "The Dom's own workshop (PDF, in German)",
    "https://www.koelner-dom.de/fileadmin/media/PDF/newsroom/Geschichte_der_Koelner_Dombauhuette.pdf"
   ],
   [
    "deutschland.de, in German",
    "https://www.deutschland.de/de/topic/kultur/koelner-dom-geschichte-bedeutung-architektur"
   ]
  ]
 },
 "videos": [
  {
   "min": 2,
   "after": 1,
   "title": "Nicos Weg, episode 1: Hallo!",
   "by": "Deutsch lernen mit der DW",
   "in": "in German",
   "why": "Nico says *Hallo* and who he is. You know both.",
   "url": "https://youtu.be/dC6ZGLzdaTs"
  },
  {
   "min": 8,
   "after": 0,
   "title": "How to pronounce the German \"R\"",
   "by": "rewboss",
   "in": "in English",
   "why": "For *Renate* and *rein*.",
   "url": "https://youtu.be/mRKvpqOEbvU"
  },
  {
   "min": 9,
   "after": 0,
   "title": "Why Germans and Swedes Don't Understand Each Other",
   "by": "Language Crossroads",
   "in": "in English",
   "why": "How two languages that were nearly the same drifted apart.",
   "url": "https://youtu.be/yx3KPOjluPg"
  },
  {
   "min": 11,
   "after": 0,
   "title": "How to pronounce German Umlauts in 10 minutes!",
   "by": "Feli from Germany",
   "in": "in English",
   "why": "*ä*, *ö* and *ü*. With Swedish you have most of it already.",
   "url": "https://youtu.be/BoFEG5h7d-o"
  },
  {
   "min": 15,
   "after": 2,
   "title": "Introduce Yourself in Slow German",
   "by": "Easy German",
   "in": "in slow German",
   "why": "Names, towns, and where people are from.",
   "url": "https://youtu.be/huwi-cjPPXU"
  },
  {
   "min": 18,
   "after": 0,
   "title": "Similarities Between German and Swedish",
   "by": "Bahador Alast",
   "in": "in English",
   "why": "A German and a Swede guess each other's words.",
   "url": "https://youtu.be/xxehL4Sxqcw"
  },
  {
   "min": 21,
   "after": 0,
   "title": "1: Saying how you are feeling",
   "by": "Coffee Break German, a podcast",
   "in": "in English",
   "why": "Greetings, slowly, with a teacher and somebody who learns.",
   "url": "https://shows.acast.com/coffeebreakgerman/episodes/099c7732-6b5a-4616-9bd9-0cac8d696b12"
  },
  {
   "min": 24,
   "after": 2,
   "title": "3: Saying where you are from",
   "by": "Coffee Break German, a podcast",
   "in": "in English",
   "why": "*Ich komme aus*, with a few more countries.",
   "url": "https://shows.acast.com/coffeebreakgerman/episodes/a8cf3cd0-bea0-4196-b799-38b4782a64e0"
  }
 ],
 "write": {
  "q": "Who have you met today? Write three short sentences, to anybody you like.",
  "begin": [
   "Hallo! Ich bin ",
   "Bist du "
  ]
 }
}
