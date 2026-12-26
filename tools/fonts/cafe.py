"""電腦版立體店專用的中文字型（擁有者 2026-12-25 問網頁會不會很重）：只留立體店用到的字，不用再下載十幾個大檔。
用法：在專案根目錄跑 python tools/fonts/cafe.py（要有 fonttools、brotli）。改了 cafe/ 裡的文案後重跑一次；沒重跑也不會壞，缺的字會自動從 fonts/ 補。"""
import glob, os, re
from fontTools import subset
from fontTools.merge import Merger
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
def quad(f):   # 換一種曲線記法，幾個小檔才能合成一個（字形誤差不到千分之一）
    names, gs, glyphs = f.getGlyphOrder(), f.getGlyphSet(), {}
    for n in names:
        pen = TTGlyphPen(gs); gs[n].draw(Cu2QuPen(pen, 0.6, reverse_direction=True)); glyphs[n] = pen.glyph()
    f['loca'], f['glyf'] = newTable('loca'), newTable('glyf'); f['glyf'].glyphOrder, f['glyf'].glyphs = names, glyphs
    f['maxp'].tableVersion = 0x00010000
    for k in 'maxZones maxTwilightPoints maxStorage maxFunctionDefs maxInstructionDefs maxStackElements maxSizeOfInstructions maxComponentElements maxPoints maxContours maxCompositePoints maxCompositeContours maxComponentDepth'.split(): setattr(f['maxp'], k, 0)
    f['maxp'].maxZones = 1; p = f['post']; p.formatType, p.extraNames, p.mapping, p.glyphOrder = 2.0, [], {}, names
    for t in ('CFF ', 'VORG', 'DSIG'):
        if t in f: del f[t]
    f.sfntVersion = '\0\1\0\0'
text = ''
for p in ['cafe/boot.js', 'cafe/app.js', 'cafe/scene.js', 'cafe/basement.js', 'cafe/site.js', 'cafe/street.js', 'index.html']:
    t = open(p, encoding='utf8').read(); t = re.sub(r'<!--.*?-->|/\*.*?\*/|(?<!:)//[^\n]*', '', t, flags=re.S)
    if p == 'index.html': t = ''.join(re.findall(r'(?s)<section[^>]*id="products".*?</section>|<footer.*?</footer>|flink-title">[^<]*|flink-desc">[^<]*', t))
    text += t
want = {ord(c) for c in text if ord(c) > 0x7e and not (0xA0 <= ord(c) <= 0xFF and ord(c) != 0xB7) and ord(c) not in (0x2013, 0x2212)} | {ord(c) for c in '年月日週一二三四五六台北晴多雲陰小大雨霧'}
def ranges(cs):
    c, out, i = sorted(cs), [], 0
    while i < len(c):
        j = i
        while j + 1 < len(c) and c[j + 1] == c[j] + 1: j += 1
        out.append(f'U+{c[i]:X}' + (f'-{c[j]:X}' if j > i else '')); i = j + 1
    return ', '.join(out)
css = []
for w, rng in (('400', '400 500'), ('700', '600 800'), ('800', '900')):
    tmp, left = [], set(want)
    for p in sorted(glob.glob(f'fonts/tc-{w}-*.woff2')):
        f = TTFont(p); have = left & set(f.getBestCmap())
        if not have: continue
        left -= have; o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True
        s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(f); quad(f); f.flavor = None; q = f'cafe/_{len(tmp)}.ttf'; f.save(q); tmp.append(q)
    m = Merger().merge(tmp); m.flavor = 'woff2'; out = f'cafe/tc-{w}.woff2'; m.save(out)
    for q in tmp: os.remove(q)
    got = want - left; print(w, len(got), '字', os.path.getsize(out), '缺', ''.join(map(chr, sorted(left))))
    css.append(f"@font-face {{ font-family: 'CD Sans TC'; font-weight: {rng}; font-display: swap; src: url(\"tc-{w}.woff2?v=1\") format(\"woff2\"); unicode-range: {ranges(got)}; }}")
# 後備：原本的字型檔，範圍扣掉上面已經有的字（重疊的話瀏覽器會兩份都下載）
def points(r):
    for x in r.replace('U+', '').split(','):
        a, _, b = x.strip().partition('-'); yield from range(int(a, 16), int(b or a, 16) + 1)
old = []
for p in ('cafe/fonts.css', 'fonts/tc-rest.css'):
    for face in re.findall(r'@font-face \{[^}]*\}', open(p, encoding='utf8').read()):
        if 'CD Sans TC' in face:
            m = re.search(r'unicode-range: ([^;]*);', face); keep = set(points(m[1])) - got
            if not keep: continue
            face = face.replace(m[1], ranges(keep))
        old.append(re.sub(r'url\("(?:\.\./fonts/)?', 'url("../fonts/', face))
open('cafe/fonts-cafe.css', 'w', encoding='utf8', newline='\n').write('/* 立體店的全部字型（tools/fonts/cafe.py 產生，不要手改）：前面是後備，用到才下載；最後三份是立體店用到的字 */\n' + '\n'.join(old + css) + '\n')
