# HSK 1 to 3 study app

Plain HTML, CSS and JavaScript. Four tabs: Summary, HSK 1, HSK 2, HSK 3. Each level has Vocab, Grammar, Use cases and Homework.

- `content.js`: grammar, situations, readings and exercises
- `words.json`: `[hanzi, pinyin, English, Vietnamese, HSK 3.0 level, unit]`
- `app.js`, `app.css`, `index.html`: the app
- `python3 build.py`: writes `hsk3-standalone.html`, one file to share

Progress stays in the browser. Use the backup links on the Summary page to move it.

Word data: [Complete HSK Vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), copyright (c) Yanis Zafirópulos, MIT. English meanings adapted from CC-CEDICT (CC BY-SA). Vietnamese meanings were written for this app.

## Updating the app

This folder is the source. The app people use is a private claude.ai page titled "HSK 1 to 3".

1. Edit the files here and commit them. Never commit exam papers, names or email addresses: this repo is public.
2. Read the live page and save its HTML outside this repo as `current.html`.
3. Run `python3 build.py current.html out.html`. This carries the private material over to the new version.
4. Test `out.html`, including a backup saved by the previous version.
5. Publish `out.html` to the same page as a new version, so the link stays the same. Keep its `db`, `user`, `downloads`, `tts` and `speech` capabilities.

Learners' progress is stored apart from the page. Keep it loading: do not rename the `hsk3-solo` storage key, the saved parts (`set`, `log`, `done`, `cards`, `pack-*`), exercise ids or grammar titles.
