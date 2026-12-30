# 綠底去背＋裁磅蛋糕：python world/src/cutout.py 立繪原圖 磅蛋糕原圖
import sys, numpy as np
from PIL import Image
import os; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img')
a=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float)
r,g,b=a[...,0],a[...,1],a[...,2]; k=g-np.maximum(r,b)
al=np.clip((150-k)/110,0,1); m=k>0; g2=np.where(m&(al<1),np.maximum(r,b),g)
bg=np.array([0,250,0.]); rgb=np.stack([r,g2,b],-1); s=np.clip(al,.05,1)[...,None]
rgb=np.where((al<1)[...,None],np.clip((a-bg*(1-s))/s,0,255),rgb); rgb[...,1]=np.minimum(rgb[...,1],np.where(al<1,np.maximum(rgb[...,0],rgb[...,2]),255))
im=Image.fromarray(np.dstack([rgb,al*255]).astype('uint8')); im=im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
im.thumbnail((1100,1400),Image.LANCZOS); im.save(O+'/barista-big.webp',quality=88,method=6); print(im.size)
c=Image.open(sys.argv[2]).convert('RGB'); w,h=c.size
for i,n in enumerate(('plain','choco','lemon')): c.crop((w*i//3,int(h*.12),w*(i+1)//3,int(h*.88))).resize((720,924),Image.LANCZOS).save(f'{O}/cake-{n}.webp',quality=84)
