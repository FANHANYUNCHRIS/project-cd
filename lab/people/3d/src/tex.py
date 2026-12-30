# 頭髮貼圖：髮絲線條＋鋸齒反光帶（橫向 u 每一撮取一段，縱向 v = 從髮旋往下的長度）
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(7);W,H=2048,1024;S=2
im=Image.new('RGB',(W,H),'#3a3230');px=np.asarray(im).astype(float)
v=np.linspace(0,1,H)[:,None,None]
px*=1-.30*np.exp(-(v/.07)**2)-.22*np.clip((v-.5)/.5,0,1)
im=Image.fromarray(px.clip(0,255).astype('uint8'));d=ImageDraw.Draw(im,'RGBA')
for i in range(330):
    x=rng.uniform(0,W);y0=rng.uniform(-.1,.7)*H;L=rng.uniform(.15,.55)*H;w=rng.uniform(1.2,5);dark=rng.random()<.62
    pts=[(x+6*np.sin(k/9+i),y0+L*k/30) for k in range(31)]
    c=(22,17,18,int(rng.uniform(50,130))) if dark else (98,84,80,int(rng.uniform(30,75)))
    for (a,b),(e,f),k in zip(pts,pts[1:],range(30)): d.line([a,b,e,f],fill=c,width=max(1,int(w*np.sin(np.pi*(k+.5)/30))))
def band(cy,hh,col,a):
    lay=Image.new('RGBA',(W,H),(0,0,0,0));q=ImageDraw.Draw(lay);x=0
    while x<W:
        w=rng.uniform(9,34)
        if rng.random()<.62:
            up=cy-hh*rng.uniform(.25,1);dn=cy+hh*rng.uniform(.3,1.25);m=cy+hh*rng.uniform(-.2,.2)
            q.polygon([(x,m),(x+w*.35,up),(x+w,m-3),(x+w*.6,dn)],fill=col+(a,))
        x+=w*rng.uniform(.75,1.05)
    return lay.filter(ImageFilter.GaussianBlur(.8))
im=im.convert('RGBA');im.alpha_composite(band(.195*H,34,(150,134,130),105));im.alpha_composite(band(.195*H,17,(196,182,178),80));im.alpha_composite(band(.70*H,30,(104,90,88),80))
im.convert('RGB').save('hair.png')
