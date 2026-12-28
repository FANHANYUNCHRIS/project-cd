from PIL import Image, ImageDraw, ImageFont
F = lambda n: ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', n)
# 園區圖兩個小修正
p = 'q/full10.py'; s = open(p, encoding='utf8').read()
s = s.replace("rect(-3.2,-59,6.4,21,RP)", "rect(-3.2,-59,6.4,9,RP)").replace("綠色線是逃生路線，店右邊白框是地下室逃生梯", "綠色線是逃生路線，店右邊有地下逃生梯")
open(p, 'w', encoding='utf8').write(s)
# 一樓前後合成一張
a = Image.open('pack/_a.png'); b = Image.open('pack/_b.png').crop((51, 266, 1266, 929)).resize((1460, 794))
d = ImageDraw.Draw(a); d.rectangle((201, 826, 1665, 844), fill='#1d1d1f'); [d.rectangle((u, 824, v, 846), fill='white') for u, v in ((614, 729), (1281, 1377), (1488, 1584))]
a.paste(b, (206, 845))
d.rectangle((0, 0, 900, 90), fill='white'); d.text((90, 30), '1 樓　三區一樣大', font=F(44), fill='#1d1d1f'); d.rectangle((1300, 60, 1750, 108), fill='white')
a.save('pack/1樓.png')
for src, t in (('w1/design/plans/cube-104/0.png', 'B1'), ('w1/design/plans/cube-104/2.png', '2樓'), ('w1/design/plans/cube/3.png', '3樓'), ('w1/design/plans/cube/4.png', '立面'), ('w2/design/plans/ring-105/roof-v2.png', '屋頂')):
    m = Image.open(src).convert('RGB')
    if t in ('B1', '2樓'): ImageDraw.Draw(m).rectangle((1300, 60, 1750, 108), fill='white')
    m.save(f'pack/{t}.png')
for i, n in enumerate(('斜前', '正面', '斜後', '右側', '左側', '屋頂照', '背面')): Image.open(f'sl/pk{i}.png').convert('RGB').save(f'pack/照_{n}.jpg', quality=90)
for k, n in ((1, '1樓'), (2, '2樓'), (5, '3樓'), (4, 'B1')): Image.open(f'sl/pkf{k}0.png').convert('RGB').save(f'pack/照_{n}.jpg', quality=90)
Image.open('sl/pt0.png').convert('RGB').crop((360, 0, 1180, 660)).save('pack/照_1樓俯視.jpg', quality=90)
# 補圖：立面煙囪、屋頂煙管
m = Image.open('pack/立面.png'); d = ImageDraw.Draw(m)
for x in (1080, 1541): d.rectangle((x - 13, 214, x + 13, 259), fill='#6e7278', outline='#1d1d1f', width=3)
m.save('pack/立面.png')
m = Image.open('pack/屋頂.png'); d = ImageDraw.Draw(m)
pts = [(411, 341), (411, 262), (651, 262), (651, 202)]
for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) // 14) + 1
    for i in range(n):
        t = i / n; u = min(1, t + .55 / n); d.line((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u), fill='#d6336c', width=4)
d.rectangle((0, 770, 800, 860), fill='white')
d.text((400, 795), '設備罩高 1.10（和女兒牆一樣高）　煙囪口高 1.80', font=F(19), fill='#1d1d1f', anchor='mm')
d.text((400, 828), '粉紅虛線＝煙管從管道間走 3 樓天花板，接到設備罩', font=F(19), fill='#d6336c', anchor='mm')
m.save('pack/屋頂.png')
from PIL import ImageChops
for t in ('B1','1樓','2樓','3樓','立面','屋頂'):
    m = Image.open(f'pack/{t}.png').convert('RGB'); q = ImageChops.difference(m, Image.new('RGB', m.size, 'white')).getbbox(); m.crop(q).save(f'pack/{t}.png')
P = []
def pg(t, sub, body): P.append(f'<section><h1>{t}</h1><p>{sub}</p><main>{body}</main><footer>Project.CD 園區與建築示意圖｜第 {len(P)+1} 頁／共 8 頁｜線上虛擬咖啡甜點店，沒有實體門市</footer></section>')
def im(f, c=''): return f'<figure><img src="{f}">' + (f'<figcaption>{c}</figcaption>' if c else '') + '</figure>'
pg('1　園區總平面圖（第十版）', '單位公尺。最新決定的配置；網站裡的立體園區還沒改成這樣。', im('園區.png'))
pg('2　建築外觀照片', '方塊建築，寬 16、深 16 公尺，地上 3 層、地下 1 層。只看建築本身，周圍環境是舊的。', '<div class="g2">' + im('照_斜前.jpg', '斜前方') + im('照_正面.jpg', '正面') + im('照_斜後.jpg', '斜後方') + im('照_背面.jpg', '背面：廚餘、進出貨、逃生門分開') + '</div>')
pg('3　立面圖', '正面左右對稱；背面三道門分開走。', im('立面.png'))
pg('4　地下 1 樓：員工停車場', '單線車道口寬 4 公尺，兩座逃生梯。', '<div class="g">' + im('B1.png') + im('照_B1.jpg', '立體照片') + '</div>')
pg('5　1 樓：咖啡廳', '商品區、櫃檯、洗碗後場一樣大；客人去洗手間走左邊走道。', '<div class="g">' + im('1樓.png') + '<div class="c">' + im('照_1樓.jpg', '立體照片') + im('照_1樓俯視.jpg', '從上面看') + '</div></div>')
pg('6　2 樓：咖啡甜點製作區', '烘豆在左、烘焙在中、攪拌在右。', '<div class="g">' + im('2樓.png') + im('照_2樓.jpg', '立體照片') + '</div>')
pg('7　3 樓：員工休息室和辦公室', '前半是休息室和辦公室，後半是會議、浴廁、儲藏。', '<div class="g">' + im('3樓.png') + im('照_3樓.jpg', '立體照片') + '</div>')
pg('8　屋頂', '左邊平面圖是新設計：煙囪和冷氣合成一座白色設備罩，移開樓梯出口。右邊照片還是舊的。', '<div class="g">' + im('屋頂.png') + im('照_屋頂照.jpg', '目前的立體照片（還沒改）') + '</div>')
css = '''*{box-sizing:border-box;margin:0}body{font-family:"Microsoft JhengHei";color:#1d1d1f;background:#fff}
section{width:1600px;height:1000px;padding:32px 48px 18px;display:flex;flex-direction:column;overflow:hidden}
h1{font-size:34px}p{font-size:19px;color:#6e6e73;margin:6px 0 12px}main{flex:1;min-height:0;display:flex;justify-content:center}footer{font-size:14px;color:#6e6e73;margin-top:10px}
figure{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;flex:1}img{max-width:100%;max-height:100%;min-height:0;object-fit:contain}figcaption{font-size:18px}
.g{display:flex;gap:28px;width:100%}.c{flex:1;display:flex;flex-direction:column;gap:12px;min-width:0}.g2{display:grid;grid-template:1fr 1fr/1fr 1fr;gap:12px 24px;width:100%}.g2 img{height:365px}'''
open('pack/pack.html', 'w', encoding='utf8').write(f'<!doctype html><meta charset=utf-8><style>{css}</style>' + ''.join(P))
