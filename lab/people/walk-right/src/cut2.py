# 去白底 2 倍輸出：只挖外圍白底和「四周都是深色頭髮」的小洞
from PIL import Image, ImageDraw; import numpy as np, sys
from scipy import ndimage as nd
from cut import cells
S=2
def cut(im):
    big=im.resize((im.width*S,im.height*S),Image.LANCZOS); x=np.asarray(big).astype(float); mn=x.min(2); dark=x.max(2)<105
    lab,n=nd.label(mn>232); e=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); e.discard(0); bg=np.isin(lab,list(e))
    h,w=mn.shape; box=nd.find_objects(lab)
    for i in range(1,n+1):
        if i in e: continue
        b=box[i-1]; r=lab[b]==i
        if r.sum()<60: continue
        cy,cx=(b[0].start+b[0].stop)/2/h,(b[1].start+b[1].stop)/2/w
        pad=(slice(max(0,b[0].start-14),b[0].stop+14),slice(max(0,b[1].start-14),b[1].stop+14))
        rr=lab[pad]==i; ring=nd.binary_dilation(rr,iterations=12)&~nd.binary_dilation(rr,iterations=6)
        q=dark[pad][ring].mean()
        if .3<cy<.65 and cx<.47 and q>.5: bg|=lab==i
    # 底色混合反推：邊緣像素 = a*前景 + (1-a)*白
    core=nd.binary_erosion(~bg,iterations=4); l2,k=nd.label(core); s=nd.sum(core,l2,range(1,k+1)); core=nd.binary_propagation(l2==1+int(np.argmax(s)),mask=core)
    near=nd.binary_dilation(core,iterations=6); fg=~bg&near
    ix=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); F=x[ix[0],ix[1]]
    d=255-F; a=((255-x)*d).sum(2)/np.maximum((d*d).sum(2),1); a=np.clip(a,0,1)
    light=(d*d).sum(2)<60*60*3                       # 白襯衫旁邊不能反推，直接用形狀
    shape=np.clip(nd.gaussian_filter(fg.astype(float),1.2)*1.6-.6,0,1); A=np.where(core,1,np.where(light,shape,np.minimum(a,np.clip(nd.gaussian_filter(near.astype(float),1),0,1)))); A[bg&light]=0
    C=np.where(core[...,None]|light[...,None],x,F); return np.dstack([C,A*255]).clip(0,255).astype('uint8')
if __name__=='__main__':
    im=Image.new('RGBA',(8*480,900),(120,140,170,255))
    for i,c in enumerate(cells(sys.argv[1])):
        a=Image.fromarray(cut(c),'RGBA'); a.save(f'frames/c{i+1}.png'); im.alpha_composite(a.crop((200,100,1020,1440)).resize((480,784),Image.LANCZOS),(i*480,60))
    im.convert('RGB').save('cut2.png'); a=Image.open('frames/c1.png'); z=Image.new('RGBA',(1500,900),(120,140,170,255))
    for k,(n,b) in enumerate([(1,(210,560,510,860)),(2,(320,1200,620,1500)),(6,(420,380,720,680))]): z.alpha_composite(Image.open(f'frames/c{n}.png').crop(b).resize((500,500)),(k*500,0))
    z.convert('RGB').save('zoom.png')
