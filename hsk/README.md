# HSK 1 to 3 study app

Plain HTML, CSS and JavaScript. Four tabs: Summary, HSK 1, HSK 2, HSK 3. Each level has Vocab, Grammar, Use cases and Homework.

- `content.js`: grammar, situations, readings and exercises
- `words.json`: `[hanzi, pinyin, English, Vietnamese, HSK 3.0 level, unit]`
- `app.js`, `app.css`, `index.html`: the app
- `python3 build.py`: writes `hsk3-standalone.html`, one file to share

Progress stays in the browser. Use the backup links on the Summary page to move it.

Word data: [Complete HSK Vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), copyright (c) Yanis Zafirópulos, MIT. English meanings adapted from CC-CEDICT (CC BY-SA). Vietnamese meanings were written for this app.
