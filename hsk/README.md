# HSK 3 study app

Plain HTML, CSS and JavaScript, no build step. Serve the folder over HTTP (`words.json` is fetched).

- `index.html`, `app.css`, `app.js` - the app. Colors, type and radii follow the portfolio's `bento.css`.
- `content.js` - weekly units, 22 grammar points, starter reading, dialogue and mock.
- `words.json` - `[characters, pinyin, meaning, HSK 3.0 level, HSK 2.0 level, unit]`, level 0 = not in that list, most frequent first.

Progress is saved in the browser. When the page runs as a Claude artifact it also syncs to a private
store, and the advisor, Google Calendar and content generation buttons work.

Word data: [Complete HSK Vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary),
copyright (c) Yanis Zafirópulos, MIT License. Definitions adapted from CC-CEDICT, CC BY-SA.

`python3 build.py` writes `hsk3-standalone.html`, one file to share with anyone. It opens by double-click,
starts in light mode with a dark toggle, and keeps progress in that browser with a backup file.
