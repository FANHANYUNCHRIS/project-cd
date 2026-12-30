# 拆成：身體 8 格、後髮 1 張（取第 2 格）、閉眼 8 小塊；包成單一網頁
from PIL import Image; import numpy as np, base64, io, json
from scipy import ndimage as nd
from cut2 import cut, cells
L={1:[(554,628),(600,618),(700,586),(800,540),(884,514),(920,490),(980,474)],2:[(554,628),(600,618),(632,614),(700,610),(800,607),(850,605),(875,601),(900,588),(940,577),(990,574)],
3:[(554,628),(632,616),(815,620),(850,614),(880,598),(900,586),(950,578),(990,578)],4:[(554,626),(608,610),(700,608),(740,588),(800,562),(854,544),(920,522),(985,520)],
5:[(584,624),(620,612),(704,610),(752,582),(800,558),(872,532),(932,502),(992,494)],6:[(584,626),(632,612),(704,614),(790,618),(825,616),(870,586),(920,568),(992,562)],
7:[(584,624),(632,616),(820,620),(850,614),(880,598),(900,586),(950,578),(990,578)],8:[(554,628),(620,594),(704,562),(800,522),(860,510),(896,498),(944,468),(992,470)]}
Y0,Y1=520,1130; O=cells('走路.jpg'); Z=cells('閉眼.jpg'); A={i+1:cut(c) for i,c in enumerate(O)}; H,W=A[1].shape[:2]
yy,xx=np.mgrid[:H,:W]
def lim(i): p=np.array(L[i]); return np.interp(np.arange(H),p[:,0],p[:,1])[:,None]-3
def left(i): return np.clip(lim(i)-xx+.5,0,1)*(yy<Y1)
# 頭部對齊：以第 2 格為準
def g(i): return np.asarray(O[i-1].convert('L').resize((W,H))).astype(float)[120:470,440:920]
ref=np.asarray(O[1].convert('L').resize((W,H))).astype(float); off={}
for i in A:
    G=g(i)[::3,::3]
    best=min(((np.abs(ref[120+dy:470+dy:3,440+dx:920+dx:3]-G).mean(),dx,dy) for dx in range(-40,41,2) for dy in range(-30,41,2))); off[i]=(-best[1],-best[2]); print(i,off[i],round(best[0],1))
h=A[2].astype(float).copy(); m=left(2); h[...,3]*=m*(yy>Y0-60)
lx=lim(2).astype(int)                                      # 被身體擋住的內側往右補一段，頭髮甩開才不會露縫
for y in range(Y0-60,Y1):
    x=int(lx[y,0])-3; e=min(W,x+70)
    if y<815 and A[2][y,x,3]>200: h[y,x:e]=h[y,x]; h[y,x:e,3]=255
def main_only(a):
    l,n=nd.label(a[...,3]>30); s=nd.sum(l>0,l,range(1,n+1)); keep=nd.binary_dilation(l==1+int(np.argmax(s)),iterations=3); a[...,3]*=keep; return a
hair=main_only(h).clip(0,255).astype('uint8')
def uri(a,q=92): b=io.BytesIO(); Image.fromarray(a,'RGBA').save(b,'WEBP',quality=q,method=4); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
LO={2:(815,1010),3:(815,1010),6:(815,1010),7:(815,1010)}
for i in LO:
    a=A[i]; f=a.astype(int); lx2=lim(i); zone=(yy>LO[i][0])&(yy<LO[i][1])&(xx>lx2-70)&(xx<lx2+1)
    skin=(f[...,0]-f[...,2]>18); bad=zone&(f[...,:3].min(2)>118)&~skin
    sl=nd.binary_dilation(zone&(f[...,:3].min(2)>200),iterations=1); l,n=nd.label(bad); s_=nd.sum(bad,l,range(1,n+1)); bad&=~np.isin(l,1+np.where(s_>900)[0]); a[...,3][bad]=0
h=A[2].astype(float).copy(); h[...,3]*=left(2)*(yy>Y0-60)
for y in range(Y0-60,840):
    x=int(lx[y,0])-6; e=min(W,x+int(76*min(1,(840-y)/60)))
    if e>x and A[2][y,x-4,3]>200: h[y,x:e]=(36,31,39,255)
hair=main_only(h).clip(0,255).astype('uint8')
body=[];eyes=[];X0,XB=200,1040;T0,T1=90,1440
for i in A:
    b=A[i].astype(float); fade=np.clip((yy-(Y0+off[i][1]))/36,0,1); b[...,3]*=1-left(i)*fade; b=main_only(b); body.append(b.clip(0,255).astype('uint8'))
    o=np.asarray(O[i-1].resize((W,H),Image.LANCZOS)).astype(float); z=np.asarray(Z[i-1].resize((W,H),Image.LANCZOS)).astype(float)
    ex,ey=770+off[i][0],440+off[i][1]; r=(slice(ey-70,ey+70),slice(ex-60,ex+80)); d=np.abs(z[r]-o[r]).max(2)>26; l,n=nd.label(nd.binary_dilation(d,iterations=4)); s=nd.sum(l>0,l,range(1,n+1)); big=nd.binary_fill_holes(l==1+int(np.argmax(s))); al=np.clip(nd.gaussian_filter(nd.binary_dilation(big,iterations=3).astype(float),2),0,1)
    eyes.append((np.dstack([z[r],al*255*(A[i][r][...,3]/255)]).clip(0,255).astype('uint8'),ex-60,ey-70)); print('eye',i,int(big.sum()))
def cur():
    P='../../maker/人物/高清/'; out=[]
    for row in (0,1,2):
        c=Image.new('RGBA',(864,1400))
        for n in ['髮後-長直髮','膚腿','鞋-高跟鞋','褲-窄裙','衣-襯衫-長袖','髮-長直髮']:
            a=Image.open(f'{P}{n}-2.webp').convert('RGBA'); c.alpha_composite(a.crop((0,1400*row,864,1400*row+1400)) if a.height>1400 else a)
        out.append(uri(np.asarray(c),88))
    return out
crop=lambda a:a[T0:T1,X0:XB]
D=dict(body=[uri(crop(b)) for b in body],hair=uri(crop(hair)),off=[off[i] for i in A],eyes=[[uri(e),x-X0,y-T0] for e,x,y in eyes],cur=cur(),y0=Y0-60-T0,v0=600-T0,y1=Y1-T0,w=XB-X0,h=T1-T0)
open('../index.html','w',encoding='utf8').write(open('page.html',encoding='utf8').read().replace('/*DATA*/',json.dumps(D)))
# 檢查圖
bg=Image.new('RGBA',(8*420,675*2),(120,140,170,255))
for k in range(2):
    for i in range(8):
        c=Image.new('RGBA',(W,H)); t=np.clip((np.arange(H)-600)/480,0,1.1); hh=np.zeros_like(hair)
        dx=np.rint(t**1.5*(26*np.sin(2*np.pi*(i/8+k*.5)-2.2*t)-8)).astype(int)
        for y in range(H): hh[y]=np.roll(hair[y],dx[y],0)
        c.alpha_composite(Image.fromarray(np.roll(np.roll(hh,off[i+1][1],0),off[i+1][0],1),'RGBA')); c.alpha_composite(Image.fromarray(body[i],'RGBA'))
        if k: c.alpha_composite(Image.fromarray(eyes[i][0],'RGBA'),eyes[i][1:])
        bg.alpha_composite(c.crop((X0,T0,XB,T1)).resize((420,675),Image.LANCZOS),(i*420,k*675))
bg.convert('RGB').save('check2.png')
q=Image.new('RGBA',(2000,1000),(120,140,170,255))
for k,i in enumerate([1,2,3,4,5,6,7,8]):
    c=Image.new('RGBA',(W,H)); c.alpha_composite(Image.fromarray(np.roll(np.roll(hair,off[i][1],0),off[i][0],1),'RGBA')); c.alpha_composite(Image.fromarray(body[i-1],'RGBA')); q.alpha_composite(c.crop((260,480,760,980)).resize((500,500)),((k%4)*500,(k//4)*500))
q.convert('RGB').save('zoom2.png')
