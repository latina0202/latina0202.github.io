"""Build the whole app into one file that opens by double-click.
python3 build.py                          -> hsk3-standalone.html
python3 build.py packs.json out.html      -> a personal copy with private material inside (keep it out of this repo)
python3 build.py current.html out.html    -> the same, taking the private material from the page that is live now"""
import json, pathlib, re, sys
d = pathlib.Path(__file__).parent
read = lambda n: (d / n).read_text(encoding='utf-8')
js = lambda s: re.sub(r'</(?=script)', r'<\\/', s, flags=re.I)
def data(p):
    s = pathlib.Path(p).read_text(encoding='utf-8')
    if not str(p).endswith('.html'): return json.loads(s)
    return json.JSONDecoder().raw_decode(s, s.index('window.HSK_PACKS = {') + len('window.HSK_PACKS = '))[0]
dump = lambda p: json.dumps(data(p), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
h = read('index.html')
def sub(a, b):
    global h
    assert h.count(a) == 1, a
    h = h.replace(a, b)
packs = f'\nwindow.HSK_PACKS = {dump(sys.argv[1])};' if len(sys.argv) > 2 else ''
sub('<link rel="stylesheet" href="app.css">', '<style>\n' + read('app.css') + '</style>')
sub('<script src="content.js"></script>', f'<script>window.HSK_WORDS = {dump(d / "words.json")};{packs}</script>\n<script>\n' + js(read('content.js')) + '</script>')
sub('<script src="app.js"></script>', '<script>\n' + js(read('app.js')) + '</script>')
out = pathlib.Path(sys.argv[2]) if packs else d / 'hsk3-standalone.html'
out.write_text(h, encoding='utf-8'); print(out.name, len(h.encode()) // 1024, 'KB')
