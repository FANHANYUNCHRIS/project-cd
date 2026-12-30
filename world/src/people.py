# 把人物生成器的零件疊成走路圖：python world/src/people.py（8 方向 × 3 步，每格 216×350）
import os, colorsys
import numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(H,'../../lab/people/maker/人物/成品'); O=os.path.join(H,'../img')
W,Ht=432,700; ORDER={'hair':1,'shoes':2,'shirt':3,'pants':4,'acc':5,'hat':6,'mask':7,'scarf':8,'glasses':9,'eyes':10,'bag':11}
LONG=['直筒褲','寬褲','牛仔褲','九分褲','工作褲','束口褲']
def layers(p):
    act=p.get('work'); L=[('髮補-' if act else '髮後-')+p['hair'],'膚踝' if p['pants'] in LONG else '膚腿','鞋-'+p['shoes'],'褲-'+p['pants']]
    sl=p.get('sleeve','長袖'); L.append(('身-' if act else '衣-')+p['shirt']+'-'+sl)
    if p.get('acc'): L.append(('身圍-' if act else '圍裙-')+p['acc']+'-'+sl)
    if act: L.append('臂-做-'+sl)
    if p.get('bag'): L.append('包-斜背包')
    full=p.get('hat') in ('鴨舌帽','烘焙帽','漁夫帽','廚師帽')
    L.append(('髮帽-' if full else '髮-')+p['hair'])
    if p.get('eyes'): L.append('眼-'+p['eyes'])
    if p.get('scarf'): L.append('頸-'+p['scarf'])
    if p.get('glasses'): L.append('鏡-'+p['glasses'])
    if p.get('hat'): L.append('帽-'+p['hat'])
    return L
def tint(rgb,m,col):
    # 保留明暗：以該部位亮度中位數當基準換成新顏色
    l=(rgb@np.array([.299,.587,.114]))[m]; med=max(12,np.median(l)); c=np.array([int(col[i:i+2],16) for i in (1,3,5)],float)
    k=(l/med)[:,None]; lo=c*np.minimum(k,1); hi=c+(255-c)*np.clip((k-1)*med/(255-med+1e-6),0,1)*.75
    rgb[m]=np.where(k<=1,lo,hi)
def make(name,p):
    out=Image.new('RGBA',(W*8,Ht*3))
    for n in layers(p):
        im=Image.open(f'{S}/{n}.webp').convert('RGBA'); a=np.array(im).astype(float); mp=f'{S}/{n}.png'
        if p.get('col') and os.path.exists(mp):
            ids=np.round(np.array(Image.open(mp).convert('L'))/20).astype(int)
            if ids.shape==a.shape[:2]:
                rgb=a[...,:3]
                for k,c in p['col'].items():
                    m=(ids==ORDER[k])&(a[...,3]>0)
                    if m.any(): tint(rgb,m,c)
        im=Image.fromarray(a.clip(0,255).astype('uint8'))
        for r in range(3):
            row=im.crop((0,r*Ht,W*8,(r+1)*Ht)) if im.height>Ht else im
            dy=[0,-3,2][r] if n.startswith('臂-做') else 0
            t=Image.new('RGBA',out.size); t.paste(row,(0,r*Ht+dy)); out=Image.alpha_composite(out,t)
    out.resize((W*4,Ht*3//2),Image.LANCZOS).save(f'{O}/{name}.webp',quality=86,method=6)
P={
 'hero':dict(hair='長直髮',shirt='襯衫',pants='窄裙',shoes='高跟鞋'),
 'barista':dict(hair='單馬尾',shirt='工裝襯衫',pants='直筒褲',shoes='牛津鞋',acc='咖啡',work=1,col={'shirt':'#f4f4f6'}),
 'baker':dict(hair='丸子頭',shirt='廚師服',pants='直筒褲',shoes='牛津鞋',acc='烘焙',hat='廚師帽',work=1),
 'g1':dict(hair='短髮',shirt='連帽衣',pants='牛仔褲',shoes='布鞋',bag=1,col={'hair':'#6e4e3c','shirt':'#8a8d95'}),
 'g2':dict(hair='及肩捲髮',shirt='針織毛衣',pants='長裙',shoes='短靴',scarf='圍巾',eyes='溫柔',col={'hair':'#9e6b49','shirt':'#f4ece1'}),
 'g3':dict(hair='狼尾短髮',shirt='西裝外套',pants='九分褲',shoes='樂福鞋',glasses='眼鏡',col={'hair':'#c8ccd4'}),
 'g4':dict(hair='雙馬尾',shirt='荷葉領上衣',pants='蛋糕裙',shoes='瑪莉珍鞋',hat='蝴蝶結',eyes='閃亮',col={'hair':'#d8b786','pants':'#f5b8c9'}),
 'g5':dict(hair='公主頭',shirt='開襟毛衣',pants='百褶裙',shoes='長靴',eyes='慵懶',bag=1,col={'hair':'#344c6e','shirt':'#3ccfd3'}),
}
if __name__=='__main__':
    import sys
    from concurrent.futures import ThreadPoolExecutor
    ks=sys.argv[1:] or list(P); list(ThreadPoolExecutor(4).map(lambda k:make(k,P[k]),ks)); print('ok',ks)
