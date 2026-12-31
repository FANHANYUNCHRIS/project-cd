"""將每張原尺寸看圖另排成總覽，驗證圖片尺寸與前後差異。"""
from pathlib import Path
from PIL import Image,ImageChops
p=Path(__file__).resolve().parents[1]/'out'
fs=sorted((p/'看圖').glob('*.png'))
assert len(fs)==37
sheet=Image.new('RGB',(4*420,10*285),(42,42,42))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB')
    assert im.size==(1120,760) and im.getbbox()
    if '原始' in f.name:
        other=Image.open(f.with_name(f.name.replace('原始','重建'))).convert('RGB')
        assert ImageChops.difference(im,other).getbbox()
    sheet.paste(im.resize((420,285)),(420*(i%4),285*(i//4)))
sheet.save(p/'review.jpg',quality=94)
