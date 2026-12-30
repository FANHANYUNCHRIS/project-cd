# 五個角度 → 每個角度一張 4x2 動作圖、一張「頭髮柔軟度」圖、閉眼小塊。左邊三個方向由網頁左右翻轉。
from PIL import Image; import numpy as np, json, sys, os
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
S=2; OUT=(600,900); K=1.4/2                      # 每格成品大小；2 倍去背後縮成 1.4 倍
def cells(p):
    im=Image.open(p).convert('RGB'); w,h=im.size; return [im.crop((i%4*w//4,i//4*h//2,(i%4+1)*w//4,(i//4+1)*h//2)) for i in range(8)]
def cut(im):
    big=im.resize((im.width*S,im.height*S),Image.LANCZOS); x=np.asarray(big).astype(float); mn=x.min(2); dark=x.max(2)<105; h,w=mn.shape
    lab,n=nd.label(mn>232); e=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); e.discard(0); bg=np.isin(lab,list(e)); box=nd.find_objects(lab)
    for i in range(1,n+1):
        if i in e: continue
        b=box[i-1]; r=lab[b]==i; a=r.sum()
        if a<60 or a>9000: continue
        cy=(b[0].start+b[0].stop)/2/h
        pad=(slice(max(0,b[0].start-14),b[0].stop+14),slice(max(0,b[1].start-14),b[1].stop+14)); rr=lab[pad]==i
        ring=nd.binary_dilation(rr,iterations=12)&~nd.binary_dilation(rr,iterations=6)
        if .3<cy<.7 and dark[pad][ring].mean()>.6 and x[b][r].mean()>246: bg|=lab==i
        elif cy>.66 and x[b][r].mean()>246: bg|=lab==i          # 兩腿中間的白洞
    core=nd.binary_erosion(~bg,iterations=4); l2,k=nd.label(core); s=nd.sum(core,l2,range(1,k+1)); keep=[1+j for j,v in enumerate(s) if v>1500]; core=np.isin(l2,keep)
    near=nd.binary_dilation(core,iterations=6); fg=~bg&near
    ix=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); F=x[ix[0],ix[1]]
    d=255-F; a=np.clip(((255-x)*d).sum(2)/np.maximum((d*d).sum(2),1),0,1); light=(d*d).sum(2)<60*60*3
    shape=np.clip(nd.gaussian_filter(fg.astype(float),1.2)*1.6-.6,0,1); A=np.where(core,1,np.where(light,shape,np.minimum(a,np.clip(nd.gaussian_filter(near.astype(float),1),0,1)))); A[bg&light]=0
    C=np.where((core|light|(a>.97))[...,None],x,F); l,n=nd.label(A>.12); s=nd.sum(l>0,l,range(1,n+1)); A*=nd.binary_dilation(l==1+int(np.argmax(s)),iterations=3)
    return np.dstack([C,A*255]).clip(0,255).astype('uint8')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def soft(a,d):
    """頭髮柔軟度 0~1：深色且在身體外側才會動；皮膚、襯衫、裙子不動。"""
    h,w=a.shape[:2]; yy,xx=np.mgrid[:h,:w].astype(float); f=a.astype(int); mx=f[...,:3].max(2); vis=a[...,3]>128
    top=np.argmax(vis.any(1)); cols=np.where(vis[top:top+420].any(0))[0]; cx=np.median(np.nonzero(vis[top:top+250])[1])
    not_hair=nd.gaussian_filter((vis&(mx>118)).astype(float),16)
    if d==0: side=ss(150,270,np.abs(xx-cx))
    elif d in(1,2): side=ss(70,210,cx-xx)
    elif d==3: side=ss(-90,120,cx-xx)
    else: side=.55+.45*ss(60,260,np.abs(xx-cx))
    low=1-ss(top+960,top+1080,yy)
    if d>=3: not_hair=nd.gaussian_filter((vis&(mx>118)).astype(float),22)
    v=np.clip((yy-(top+470))/480,0,1.1)**1.5
    return np.clip(side*low*v*(1-np.clip(not_hair*1.25,0,1)),0,1.1)/1.1
def one(d):
    O=cells(f'{d}.jpg'); A=[cut(c) for c in O]; V=[soft(a,d) for a in A]; H,W=A[0].shape[:2]
    lo=[np.where((a[...,3]>128).any(1))[0][-1] for a in A]; med=int(np.median(lo)); print(d,'low',[int(v) for v in lo])
    A=[np.roll(a,-(v-med-24),0) if v-med>24 else a for a,v in zip(A,lo)]; V=[soft(a,d) for a in A]        # 腳底離譜的格子拉回同一條地面線
    bot=med; tops=[np.argmax((a[...,3]>128).any(1)) for a in A]; hh=bot-np.mean(tops)
    k=1200*K/hh; cx=np.mean([np.median(np.nonzero(a[t:t+250,:,3]>128)[1]) for a,t in zip(A,tops)])
    w,h=OUT; x0=cx-w/2/k; y0=bot-(h-34)/k; bx=(x0,y0,x0+w/k,y0+h/k)
    def fit(a):
        p=a.astype(float); p[...,:3]*=p[...,3:]/255; im=Image.fromarray(p.clip(0,255).astype('uint8'),'RGBA').transform((w*2,h*2),Image.EXTENT,bx,Image.BICUBIC).resize((w,h),Image.LANCZOS)
        q=np.asarray(im).astype(float); q[...,:3]=np.where(q[...,3:]>0,q[...,:3]*255/np.maximum(q[...,3:],1),0); return Image.fromarray(q.clip(0,255).astype('uint8'),'RGBA')
    at=Image.new('RGBA',(w*4,h*2)); vt=Image.new('L',(w*4//5,h*2//5))
    for i,(a,v) in enumerate(zip(A,V)):
        at.paste(fit(a),(i%4*w,i//4*h)); vt.paste(Image.fromarray((v*255).astype('uint8')).transform((w,h),Image.EXTENT,bx,Image.BILINEAR).resize((w//5,h//5),Image.LANCZOS),(i%4*w//5,i//4*h//5))
    at.save(f'../{d}.webp',quality=90,method=5); vt.save(f'../{d}s.webp',lossless=True); info={}
    if d<3 and os.path.exists(f'{d}閉眼.jpg'):
        Z=cells(f'{d}閉眼.jpg'); et=Image.new('RGBA',(w*4,h*2)); n_=[]
        for i in range(8):
            o=np.asarray(O[i].resize((W,H),Image.LANCZOS)).astype(float); z=np.asarray(Z[i].resize((W,H),Image.LANCZOS)).astype(float); t=tops[i]; yy,xx=np.mgrid[:H,:W]
            zone=(yy>t+230)&(yy<t+430)&(np.abs(xx-cx)<200)&(A[i][...,3]>250)
            df=nd.gaussian_filter(np.abs(z-o).max(2),1.5)>24; l,n=nd.label(nd.binary_dilation(df&zone,iterations=6)); s=nd.sum(l>0,l,range(1,n+1)); m=np.isin(l,1+np.where(s>1800)[0]); m=nd.binary_fill_holes(m); n_.append(int(m.sum()))
            al=np.clip(nd.gaussian_filter(nd.binary_dilation(m,iterations=4).astype(float),3),0,1)*(A[i][...,3]/255); et.paste(fit(np.dstack([z,al*255]).clip(0,255).astype('uint8')),(i%4*w,i//4*h))
        r=et.getbbox(); et.save(f'../{d}e.webp',quality=92,method=5); print('eyes',d,n_)
    print(d,'top',tops,'bot',bot,'k',round(k,3),flush=True); return d
if __name__=='__main__':
    ds=[int(c) for c in sys.argv[1:]] or [0,1,2,3,4]
    with ProcessPoolExecutor(5) as ex: list(ex.map(one,ds))
    im=Image.new('RGB',(2400,300*len(ds)*1),(120,140,170))
    for r,d in enumerate(ds):
        a=Image.open(f'../{d}.webp').convert('RGBA'); v=Image.open(f'../{d}s.webp').convert('L').resize(a.size); red=Image.new('RGBA',a.size,(255,0,60,255)); red.putalpha(v.point(lambda q:int(q*.7)))
        for i in range(8):
            b=(i%4*600,i//4*900,i%4*600+600,i//4*900+900); c=Image.new('RGBA',(600,900),(120,140,170,255)); c.alpha_composite(a.crop(b)); 
            if i%2: c.alpha_composite(red.crop(b))
            im.paste(c.convert('RGB').resize((200,300),Image.LANCZOS),(i*300+50,r*300))
    im.save('../../../../scratch/walk8/build.png')
