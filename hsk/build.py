"""Build hsk3-standalone.html: the whole app in one file that opens by double-click."""
import json, pathlib, re
d = pathlib.Path(__file__).parent
read = lambda n: (d / n).read_text(encoding='utf-8')
js = lambda s: re.sub(r'</(?=script)', r'<\\/', s, flags=re.I)
h = read('index.html')
h = re.sub(r'<meta name="claude:search"[^>]*>\n', '', h)
def sub(a, b):
    global h
    assert h.count(a) == 1, a
    h = h.replace(a, b)
sub('<html lang="en">', '<html lang="en" data-theme="light">')
sub('<link rel="stylesheet" href="app.css">', '<style>\n' + read('app.css') + '</style>')
sub('<button class="btn sm" data-act="study">Study</button>', '<div class="nav-end"><button class="btn ghost sm" id="theme" data-act="theme">Dark</button><button class="btn sm" data-act="study">Study</button></div>')
words = json.dumps(json.loads(read('words.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
sub('<script src="content.js"></script>', '<script>window.STANDALONE = true; window.HSK_WORDS = ' + words + ';</script>\n<script>\n' + js(read('content.js')) + '</script>')
sub('<script src="app.js"></script>', '<script>\n' + js(read('app.js')) + '</script>')
(d / 'hsk3-standalone.html').write_text(h, encoding='utf-8')
print('hsk3-standalone.html', len(h.encode()) // 1024, 'KB')
