from PIL import Image, ImageDraw, ImageFont
from math import sin,cos,radians as R
import os
H='../../maker/人物/高清/'
def lay(n,row,d=2):
    a=Image.open(f'{H}{n}-{d}.webp').convert('RGBA'); return a.crop((0,1400*row,864,1400*row+1400)) if a.height>1400 else a
def char(row,d=2):
    c=Image.new('RGBA',(864,1400))
    for n in ['髮後-長直髮','膚腿','鞋-高跟鞋','褲-窄裙','衣-襯衫-長袖','髮-長直髮']: c.alpha_composite(lay(n,row,d))
    return c
ref=Image.new('RGBA',(864*4,1400),(255,255,255,255))
for i,(r,d) in enumerate([(0,2),(1,2),(2,2),(0,1)]):
    ref.alpha_composite(char(r,d),(864*i,0))
ref.convert('RGB').resize((2592,1050)).save('ref.png')
# 骨架：近側藍、遠側紅
thigh=[24,17,3,-12,-24,-10,12,25]; knee=[2,14,5,4,22,52,48,16]; foot=[14,0,0,-22,-48,-45,-15,8]; bob=[8,14,2,-6,8,14,2,-6]
f=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',54)
W,Hh=688,768; g=Image.new('RGB',(W*4,Hh*2),'white'); dr=ImageDraw.Draw(g)
names=['1','2','3','4','5','6','7','8']
def limb(p,segs,col,w):
    x,y=p
    for L,a in segs:
        q=(x+L*sin(R(a)),y+L*cos(R(a))); dr.line([(x,y),q],fill=col,width=w); dr.ellipse([q[0]-w/2,q[1]-w/2,q[0]+w/2,q[1]+w/2],fill=col); x,y=q
    return x,y
for i in range(8):
    ox,oy=(i%4)*W,(i//4)*Hh; j=(i+4)%8; b=bob[i]
    hip=(ox+344,oy+470+b); sh=(ox+344,oy+300+b)
    dr.rectangle([ox,oy,ox+W-1,oy+Hh-1],outline=(200,200,200),width=2); dr.line([(ox+90,oy+712),(ox+W-90,oy+712)],fill=(150,150,150),width=4)
    for k,col,arm in ((j,(225,70,70),i),(i,(50,110,230),j)):
        x,y=limb(hip,[(108,thigh[k]),(112,thigh[k]-knee[k])],col,34)
        fa=foot[k]; dr.line([(x,y),(x+58*cos(R(fa)),y-58*sin(R(fa)))],fill=col,width=24)
        limb(sh,[(78,thigh[arm]*.9),(74,thigh[arm]*.9+14)],col,24)
    dr.line([sh,hip],fill=(60,60,60),width=40); dr.ellipse([ox+344-105,oy+60+b,ox+344+105,oy+280+b],outline=(60,60,60),width=10)
    dr.polygon([(ox+344+104,oy+165+b),(ox+344+135,oy+185+b),(ox+344+104,oy+200+b)],fill=(60,60,60)); dr.text((ox+24,oy+16),names[i],fill=(120,120,120),font=f)
g.save('guide.png')
