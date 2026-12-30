from PIL import Image, ImageDraw, ImageFont, ImageEnhance
from pathlib import Path
HERE=Path(__file__).resolve().parent.parent
OUT=HERE/'out'/'看圖'
font=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc',16)
stems=['01-俯視整層','02-店前往內','03-麵包區','04-豆袋禮盒','05-後場走道','06-廁所走道']
for stem in stems:
    left=OUT/(stem+'-\u539f\u59cb.png'); right=OUT/(stem+'-\u91cd\u5efa.png')
    if not left.exists() or not right.exists(): continue
    a=ImageEnhance.Brightness(Image.open(left).convert('RGB')).enhance(2.0); b=ImageEnhance.Brightness(Image.open(right).convert('RGB')).enhance(2.0)
    if a.size!=b.size: raise ValueError(f'{stem}: mismatched sizes {a.size} {b.size}')
    w,h=a.size; pair=Image.new('RGB',(w*2,h+30),'white'); pair.paste(a,(0,30)); pair.paste(b,(w,30))
    d=ImageDraw.Draw(pair); d.text((18,6),'\u539f\u59cb\u6a21\u578b',font=font,fill=(20,20,20)); d.text((w+18,6),'\u91cd\u5efa\u6a21\u578b',font=font,fill=(20,20,20)); d.line((w,0,w,h+30),fill=(30,30,30),width=2)
    dest=OUT/(stem+'-\u5c0d\u7167.png'); pair.save(dest); print(dest.name,pair.size)
