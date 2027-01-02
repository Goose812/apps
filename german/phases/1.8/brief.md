# 1.8 Lesson 1, every line, brief

**Gets made**
- [lesson1.mjs](lesson1.mjs): the whole lesson as the app will read it. What is heard, shown and asked, every right answer, the likely mistakes and what the app says to each, and what the pictures show
- [lesson1.md](lesson1.md): the same to read, written by a script
- [../../check/judge.mjs](../../check/judge.mjs): decides what the app says to an answer, by the table in [lesson.md](../1.4/lesson.md). It can show the lesson one screen at a time, and take your answers. The app will use the same one

**To do the lesson:** `node check/judge.mjs phases/1.8/lesson1.mjs 1.1` shows the first screen, 1.2 the next. There are three parts (1.1 to 1.10, 2.1 to 2.10, 3.1 to 3.10). To answer: the same line with your answer after it in quotes, and if you want, a second try in quotes after that. Your name is Robin, or say another.

**Doesn't get made:** sound, and the drawings themselves. The pictures are described so that somebody can draw them.

**Done when**
1. `lesson.mjs`, `text.mjs` and `judge.mjs` find nothing. The last one tries every answer in the file: right ones must be right, and each mistake must get its own reply. It also swaps me and you. With `--mixed` after the file it prints what each right answer gives in all the other tasks
2. A new learner who gets one screen at a time can answer each task from what was on the screens so far. Afterwards they can say what they can say tonight, and what they think happens next
3. Nothing the app says is wrong, and no right answer is refused without a word

**Decided here**
- **Your name** can be anything from one to three words that the lesson doesn't know. The app keeps the first one you give
- **Twenty-five pictures,** most of them the same stairs, table or kitchen with one thing changed. Four word cards have a small one. The others are explained by who says them
- **What can't be judged** gets a right answer to compare with, and you say yourself if yours was fine. Only for words the app doesn't know
- **Right answers with German you haven't had** (`too` in the file) count, and are never shown as the answer

**Questions**
- Learner: do all thirty screens. Where did you not know what to do? Which mistakes did you make, and did the answer help? What do you remember, without looking?
- German: would they say each line? Which right answers are missing? Is any reply wrong?
- Teaching: does each screen prepare the next? Do the replies teach, or only refuse?
- Story: is it funny, and do you want to know what's in the box?
- Games: is there something to do on each screen that you'd want to do? Where does it drag?
- Words: every English line, against WRITING.md
- Look: can each picture be drawn from its description, as a woodcut, on a phone? Do they tell what the text leaves out?
