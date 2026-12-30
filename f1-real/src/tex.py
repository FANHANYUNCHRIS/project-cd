import numpy as np
from PIL import Image
rng=np.random.default_rng(5);N=512
def blur(a,sx,sy):
    fx=np.fft.fftfreq(N)[None];fy=np.fft.fftfreq(N)[:,None];return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*((fx*sx)**2+(fy*sy)**2))).real
def nz(sx,sy):
    a=blur(rng.standard_normal((N,N)),sx,sy);return (a-a.mean())/a.std()
def save(h,k,name,rough=None):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1)
    Image.fromarray(np.stack([(-dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255],2).clip(0,255).astype('u1')).save(f'out/{name}_n.webp',quality=88)
    if rough is not None:Image.fromarray(np.stack([np.full((N,N),255.),rough.clip(0,1)*255,np.full((N,N),255.)],2).astype('u1')).save(f'out/{name}_r.webp',quality=85)
b=nz(90,.45)*.7+nz(40,.9)*.3;save(b,.05,'brush',.86+.09*b)
save(nz(3,3)*.7+nz(1.2,1.2)*.2,.05,'solid',.86+.06*nz(9,9))
c=nz(5,5);pores=np.clip(nz(2.2,2.2)-1.1,0,3);h=c*.4+nz(1.5,1.5)*.35-pores*1.6;save(h,.32,'sponge');v=(.93+.045*c-.17*pores).clip(.4,1);Image.fromarray(np.stack([v,v**1.25,v**1.6],2).__mul__(255).astype('u1')).save('out/sponge_c.webp',quality=88)
save(nz(8,8)*.7+nz(3,3)*.25,.16,'cream')
f=nz(30,30)*.5+nz(8,8)*.5;Image.fromarray(np.stack([np.full((N,N),255.),(.8+.16*f).clip(0,1)*255,np.full((N,N),255.)],2).astype('u1')).save('out/floor_r.webp',quality=85)
