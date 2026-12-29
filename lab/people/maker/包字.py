"""把頁面用到的字，從官網字型切成一小份 fonts.css（字直接包在裡面，斷網也能用）。
用法：python -X utf8 包字.py（要先有 fonttools、brotli 兩個官方套件）"""
import base64, glob, io, os, re
from fontTools import subset
from fontTools.ttLib import TTFont
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H, '../../../fonts')
page = open(os.path.join(H, 'index.html'), encoding='utf-8').read()
page = re.sub(r'(?s:/\*.*?\*/|<!--.*?-->)|(?<!:)//[^\n]*', '', page)   # 註解的字不用
need = {ord(c) for c in page if ord(c) > 126}
need |= {ord(c) for c in '人物生成器名字與存檔回到人物原色隨機轉圈頭髮圍裙襯衫褲子眼睛衣服男女年齡身體臉型主角配角路人還沒決定存圖存設定讀設定自訂顏色左右上下面向原地走路輸入角色名字長髮套裝鞋裙短店員'}
def piece(path, chars):
    f = TTFont(path); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']
    s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f); f.flavor = 'woff2'
    b = io.BytesIO(); f.save(b); return base64.b64encode(b.getvalue()).decode()
css = ["/* 由 包字.py 產生，不要手改。League Spartan、LINE Seed TW（改名 CD Sans TC）皆為 OFL 授權，授權文在 fonts/ */"]
def face(name, w, data, chars=None):
    r = ';unicode-range:' + ','.join('U+%04X' % c for c in sorted(chars)) if chars else ''
    css.append("@font-face{font-family:'%s';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')%s}" % (name, w, data, r))
face('League Spartan', '100 900', piece(F + '/league-spartan.woff2', set(range(32, 127))), set(range(32, 127)))
for w, rng in (('400', '400 500'), ('700', '600 800'), ('800', '900')):
    left = set(need)
    for p in sorted(glob.glob(F + '/tc-%s-*.woff2' % w)):
        hit = left & set(TTFont(p).getBestCmap())
        if hit: face('CD Sans TC', rng, piece(p, hit), hit); left -= hit
    print(w, '字型沒有的字：', ''.join(chr(c) for c in sorted(left)))
open(os.path.join(H, 'fonts.css'), 'w', encoding='utf-8').write('\n'.join(css))
print(round(os.path.getsize(os.path.join(H, 'fonts.css')) / 1024), 'KB')
