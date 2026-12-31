"""把 lab/people/walk8 的八格走路分部位，給人物生成器換色用。
輸出 新走路/{角度}.webp（圖）、e（閉眼）、s（頭髮柔軟度）、m（部位圖：R=部位×20，G=邊緣程度 0/128/255）。
用法：python -X utf8 做新走路.py [角度…]　約 30 秒"""
from PIL import Image; import numpy as np, sys, os, shutil
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W8='../../walk8/'; W,H=600,900
HAIR,SHOES,SHIRT,PANTS,EYES,SKIN=1,2,3,4,10,99
PURPLE=.105   # 頭髮內側的紫色陰影比裙子更偏紫
# 虹膜位置（看圖量的）：每格 (中心x, 底y)；半徑和睫毛範圍（左, 右）見 IR
IRIS={0:[[(254,256.7),(347,256.7)],[(253,260.7),(347.5,260.7)],[(254,246.6),(347,246.6)],[(254,238.7),(349,238.7)],[(255,257.6),(347,257.6)],[(253,260.7),(347.5,260.7)],[(254,246.2),(348,246.2)],[(254,239.6),(348,239.6)]],
 1:[[(310,246.5),(385.7,244.5)],[(309.5,250),(385.5,248)],[(307.6,243),(384.6,240.7)],[(307.3,231),(382.8,229)],[(311,247),(386.8,245)],[(311,249),(388,247.6)],[(311,242),(386.8,240.4)],[(310.9,230.7),(387.5,228.5)]],
 2:[[(377,250)],[(377.4,250.6)],[(377.6,251)],[(376.8,236.5)],[(377.4,248.8)],[(376.8,250)],[(377,248.8)],[(376.8,235)]]}
IR={0:[(16.5,17.5,38,18),(16.5,17.5,18,38)],1:[(15.5,17.5,38,20),(9.5,17,11,22)],2:[(9.5,17,27,18)]}
def parts(a,d,i):
    f=a.astype(int); r,g,b,al=[f[...,i] for i in range(4)]; vis=al>20; sol=al>150
    lum=.299*r+.587*g+.114*b; yy,xx=np.mgrid[:H,:W]; mx,mn=f[...,:3].max(2),f[...,:3].min(2); sat=mx-mn
    dark=sol&(mx<125); wk=(dark&(r-b<16)).astype(float); ws=nd.uniform_filter(wk,7)+1e-6; sm=lambda c:nd.uniform_filter(c*wk,7)/ws      # 只平均深色點，手和腿的膚色才不會混進來
    br=sm(b)-sm(r); pu=(sm(r)+sm(b))/2-sm(g); L=sm(lum); pu=pu/np.maximum(L,20)
    seed=np.zeros((H,W),int)
    def put(m,p,least,ok=lambda n,y:True):
        l,k=nd.label(m)
        if not k: return
        n=nd.sum(m,l,range(1,k+1)); y=nd.mean(yy,l,range(1,k+1)); seed[np.isin(l,[i+1 for i in range(k) if n[i]>=least and ok(n[i],y[i])])&(seed==0)]=p
    put(sol&(r-b>22)&(lum>95)&~((yy<250)&(lum<150)),SKIN,25)
    put(nd.binary_opening(sol&(sat<28)&(lum>150)&((yy>(306 if d<3 else 262))|((d==1)&(((xx<284)&(yy>262))|((xx>390)&(yy>276))))|((d==2)&(xx<300)&(yy>272)))      # 肩膀和後領比下巴高，用左右位置避開臉
        &(yy<600)),SHIRT,150 if d==3 else 30,lambda n,y:n>500 or (325 if d in (0,2) else 262)<y<540)
    put(dark&(yy>745)&(lum<80),SHOES,30)
    put(nd.binary_opening(sol&(mx>=125)&(mx<175)&(sat<20)&(b>=r)&(yy>470)&(yy<690)&(d==3)),PANTS,40)
    put(nd.binary_opening(dark&(br>.8)&(pu<PURPLE)&(L>34)&(yy>445)&(yy<690),iterations=2),PANTS,60)
    put(nd.binary_opening(dark&(yy<690)&((yy<440)|(br<-1.5))),HAIR,60)
    put(nd.binary_opening(dark&(yy<690)&(pu>=PURPLE)&(seed==0),iterations=4),HAIR,250)
    y0,y1=(603,626) if i%4==3 else (622,650)      # 第 4、8 格人物抬高
    low=np.nonzero(nd.binary_opening(dark&(yy>y0)&(yy<y1),iterations=2))[1]; x0,x1=low.min(),low.max()      # 頭髮碰不到的高度，這裡的深色一定是裙子
    if d==2:      # 側面：內側頭髮和裙子幾乎同色，改用位置分。中間有亮縫就沿亮縫，沒有就沿裙子後緣（腰窄臀寬）
        z=nd.binary_opening(dark&(yy>470)&(yy<700),iterations=2); lim=np.interp(np.arange(H),[500,565,600],[x0-4,x0-27,x0-27])
        gap=nd.binary_dilation(~sol|(lum>200))
        for y in range(490,625):
            q=np.nonzero(gap[y,int(x0)-42:int(x0)+2])[0]
            if len(q): lim[y]=min(max(lim[y],x0-42+q.max()),x0+2) if y<565 else x0-42+q.max()
        lim=nd.median_filter(lim,9); seed[z]=np.where(xx<lim[:,None],HAIR,PANTS)[z]
    seed[(seed==PANTS)&((xx<x0-(20 if d==0 else 42))|(xx>x1+(20 if d==0 else 32)))]=HAIR
    iris=np.zeros((H,W),bool)
    if d<3:
        for (cx,by),(rx,ry,lf,rt) in zip(IRIS[d][i],IR[d]):
            e=((xx-cx)/rx)**2+((yy-by+ry)/ry)**2<=1; iris|=e&sol&(lum<195)&~((r-b>22)&(lum>188))
            seed[dark&(yy>by-39)&(yy<by+2)&(xx>cx-lf)&(xx<cx+rt)]=SKIN
        seed[iris]=SKIN
    idx=nd.distance_transform_edt(seed==0,return_distances=False,return_indices=True); m=seed[tuple(idx)]
    core=nd.binary_opening(dark&(seed==0)&(L<75)&(yy>300)&(yy<690),iterations=2)&(m==SHIRT)
    two=np.isin(seed,(HAIR,PANTS)); idx=nd.distance_transform_edt(~two,return_distances=False,return_indices=True); m[core]=seed[tuple(idx)][core]
    m[(m==HAIR)&(lum>175)]=0
    for p,q in((HAIR,PANTS),(PANTS,HAIR)):      # 小碎塊併進包住它的那個部位
        l,k=nd.label(m==p); big=np.bincount(l.ravel())[1:].max(initial=0)
        for i,sl in enumerate(nd.find_objects(l),1):
            sl=tuple(slice(max(z.start-3,0),z.stop+3) for z in sl); c=l[sl]==i
            if c.sum()>(1500 if p==HAIR else 6000) or c.sum()==big: continue
            t=m[sl]; ring=nd.binary_dilation(c,iterations=2)&~c&vis[sl]
            if ring.any() and (t[ring]==q).mean()>.5: t[c]=q
    m[~vis]=0; m[m==SKIN]=0
    m[iris&(m==0)]=EYES
    return m
def one(d):
    sh=np.asarray(Image.open(f'{W8}{d}.webp').convert('RGBA')); eh=np.asarray(Image.open(f'{W8}{d}e.webp').convert('RGBA')) if d<3 else None
    out=np.zeros((H*2,W*4,3),'uint8')
    for i in range(8):
        s=(slice(i//4*H,i//4*H+H),slice(i%4*W,i%4*W+W)); a=sh[s]; m=parts(a,d,i)
        keep=np.zeros((H,W),'uint8'); hole=a[...,3]<155; keep[nd.binary_dilation(hole,np.ones((5,5)))]=128; keep[nd.binary_dilation(hole,np.ones((3,3)))]=255
        out[s][...,0]=m*20; out[s][...,1]=keep
    Image.fromarray(out).save(f'新走路/{d}m.webp',lossless=True,quality=80)
    for x in ['','s']+(['e'] if d<3 else []): shutil.copy(f'{W8}{d}{x}.webp',f'新走路/{d}{x}.webp')
    return d
if __name__=='__main__':
    ds=[int(x) for x in sys.argv[1:]] or [0,1,2,3,4]
    with ProcessPoolExecutor(5) as ex: print(list(ex.map(one,ds)))
    col={0:(255,225,205),20:(230,40,40),40:(255,200,0),60:(60,160,255),80:(50,200,90),200:(200,0,255)}
    im=Image.new('RGB',(2400,300*len(ds)*1),'white')
    for k,d in enumerate(ds):
        m=np.asarray(Image.open(f'新走路/{d}m.webp').convert('RGB')); a=np.asarray(Image.open(f'新走路/{d}.webp').convert('RGBA')).astype(float); c=np.zeros(m.shape,float)
        for v,q in col.items(): c[m[...,0]==v]=q
        lu=(a[...,:3].mean(2)/255)[...,None]; c=c*(.35+.65*lu); al=a[...,3:]/255; c=c*al+255*(1-al); q=Image.fromarray(c.astype('uint8'))
        for i in range(8): im.paste(q.crop((i%4*600,i//4*900,i%4*600+600,i//4*900+900)).resize((300,450),Image.LANCZOS).crop((0,0,300,450)).resize((200,300)),(i*300+50,k*300))
    os.makedirs('../../../../scratch/walk8',exist_ok=True)
    im.save('../../../../scratch/walk8/map.png')
