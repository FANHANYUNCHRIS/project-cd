"""把走路圖分成 頭髮1 圍裙2 襯衫3 褲子4，存成 parts.png（灰階值＝編號×60）。
用法：python -X utf8 算部位.py [檢查圖.png]"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__))
im=np.array(Image.open(os.path.join(H,'../walk/girl8.webp')).convert('RGBA')).astype(int)
hh,ww=im.shape[:2]; cw,ch=ww//8,hh//3
out=np.zeros((hh,ww),np.uint8)
E8=np.ones((3,3))
def big(m,n):
    l,k=nd.label(m,E8)
    if not k: return m
    s=nd.sum(m,l,range(k+1)); return (s>=n)[l]&m
for r in range(3):
  for c in range(8):
    p=im[r*ch:(r+1)*ch,c*cw:(c+1)*cw]; R,G,B,A=[p[...,i] for i in range(4)]
    on=A>20; ys=np.where((A>60).any(1))[0]; top,bot=ys[0],ys[-1]
    st=im[c*0:ch,c*cw:(c+1)*cw,3]; sy=np.where((st>60).any(1))[0]; hgt=sy[-1]-sy[0]
    y=(np.arange(ch)[:,None]-top)/hgt*np.ones((1,cw))
    mx,mn=p[...,:3].max(2),p[...,:3].min(2); ch_=mx-mn; sat=ch_/np.maximum(mx,1)
    lum=.299*R+.587*G+.114*B
    hue=np.degrees(np.arctan2(1.732*(G-B),2*R-G-B))
    # 皮膚
    skin=on&(lum>150)&(hue>17)&(hue<50)&(sat>.13)&(R>185)
    skin=big(skin&((y<.40)|((y>.44)&(y<.74))),12)
    clip=big(on&(y>.08)&(y<.24)&(R>150)&(R-G>45)&(hue<14)&(lum>105),8)
    # 圍裙：粉紅；要連成大片，手指陰影（靠手、小塊）不算
    pink=on&(y>.32)&(y<.79)&(R>95)&(R-G>=22)&(hue<13)&(hue>-60)
    hand=nd.binary_dilation(skin&(y>.44),E8,iterations=3)
    w=pink.astype(float); mh=nd.uniform_filter(np.where(pink,hue,0.)*w,7)/np.maximum(nd.uniform_filter(w,7),1e-6)
    pink&=~((y>.44)&(mh>3.2))          # 手心陰影偏橘，圍裙偏粉
    ap=big(nd.binary_opening(pink,np.ones((3,3))),30)
    ap=nd.binary_dilation(ap,E8,iterations=2)&pink&~(hand&(hue>3))
    ap=big(nd.binary_opening(ap,np.ones((2,2))),30)
    # 頭髮：頭部所有棕色，扣掉眼睛、眉、嘴
    bow=big(nd.binary_opening(on&(y>.31)&(y<.43)&(lum<100)&(ch_<=16),np.ones((5,5))),40)
    bow=nd.binary_dilation(bow,E8,iterations=3)&(lum<130)&(ch_<=26)
    white=on&(y>.31)&(lum>120)&(sat<.16)
    brown=on&(y<.43)&(lum<170)&(R<195)&~skin&~clip&~ap&~bow&~white&((R-B>=10)|(lum<70))
    # 眼睛：削掉睫毛的細連線後，自成一小塊、旁邊有眼白的就是眼珠
    core=nd.binary_opening(brown,np.ones((4,4)))
    l,k=nd.label(core); n=nd.sum(core,l,range(k+1))
    ew=nd.binary_dilation(on&(y>.15)&(y<.32)&(lum>205)&(sat<.13),E8,iterations=3)
    hair=np.zeros_like(core); eye=np.zeros_like(core)
    for q in range(1,k+1):
        t=l==q; cy=y[t].mean()
        if n[q]<700 and .16<cy<.32 and (t&ew).any(): eye|=t
        elif n[q]>=700 or cy>.2: hair|=t
    eye=nd.binary_dilation(eye,E8,iterations=5)
    face=nd.binary_dilation(skin&(y<.4),E8,iterations=1)
    grow=nd.binary_dilation(hair,E8,iterations=3)&brown
    tips=nd.binary_dilation(hair,E8,iterations=9)&brown&~nd.binary_dilation(skin&(y<.4),E8,iterations=6)&(y<.38)
    brown=(grow|tips)&~(eye&~hair)
    if '-v' in sys.argv: print(r,c,[(int(n[q]),round(y[l==q].mean(),2)) for q in range(1,k+1)])
    out_=np.zeros((ch,cw),np.uint8)
    out_[brown]=1; out_[ap]=2
    sh=on&(y>.31)&(y<.70)&(lum>118)&(sat<.17)&~skin&~ap&~brown&~bow&~hand
    sh=big(sh,20); sh|=nd.binary_dilation(sh,E8)&on&(lum>60)&(sat<.24)&(A>150)&(out_==0)&~skin&~bow&~hand&(y>.31)&(y<.70)
    out_[sh]=3
    shoe=nd.binary_dilation(big(on&(y>.79)&(lum>112),30),E8,iterations=2)
    pt=on&(y>.47)&(y<.96)&(lum<110)&(ch_<=24)&(out_==0)&~shoe&~nd.binary_dilation(hand,E8)&~(nd.binary_dilation(sh,E8,iterations=2))
    pt=big(pt,150); out_[pt]=4
    # 補縫：衣服交界漏掉的亮點歸給最近的襯衫或圍裙，換深色才不會留白點
    fleshy=skin|((hue>8)&(hue<55)&(sat>.15))|((y>.44)&(mh>3.2)&(sat>.17)&(R-G>=22))
    cl=(out_==2)|(out_==3)
    d,ix=nd.distance_transform_edt(~cl,return_indices=True)
    fill=on&(out_==0)&(d<=4.3)&(lum>75)&~fleshy&~bow&(y>.31)&(y<.79)
    out_[fill]=out_[ix[0],ix[1]][fill]
    out[r*ch:(r+1)*ch,c*cw:(c+1)*cw]=out_
Image.fromarray(out*60).save(os.path.join(H,'parts.png'),optimize=True)
if len(sys.argv)>1:
    col=np.array([[0,0,0],[0,255,0],[0,120,255],[255,230,0],[255,0,220]])
    bg=im[...,:3]*(im[...,3:]/255)+170*(1-im[...,3:]/255)
    v=np.where(out[...,None]>0,bg*.35+col[out]*.65,bg).astype(np.uint8)
    Image.fromarray(v).save(sys.argv[1])
