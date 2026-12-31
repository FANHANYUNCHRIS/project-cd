"""Finish the Blender ray cache with two diffuse transfers and pack RGBA8/RG8."""
import sys, json, gzip, struct
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt, map_coordinates
from PIL import Image
root=Path(__file__).resolve().parent
out=root/'out'
pics=out/'看圖'
pics.mkdir(exist_ok=True,parents=True)
def bake(i):
    data=np.load(root/'cache'/f'full{i}.npz')
    raw=data['direct']; hits=data['hits']; weights=data['weights']
    H=3.45 if not i else 4.6 if i==1 else 4.35
    base=[-3.8,0,5.5,10.2][i]
    D=len(raw)//16384-1
    shape=(D+1,128,128)
    mask=data['solid'].reshape(shape)
    nearest=distance_transform_edt(mask[:-1],sampling=(H/D,.125,.125) if i else (H/D,21.2/128,24/128),return_distances=False,return_indices=True)
    def fill(a):
        a[:-1][mask[:-1]]=a[:-1][tuple(nearest[:,mask[:-1]])]
        return a
    def smooth(a,s):
        a=fill(a.reshape(*shape,4))
        a[:-1]=blur(a[:-1],(.48,s,s,0))
        a[-1]=blur(a[-1],(s,s,0))
        return a.reshape(-1,4)
    # Lambertian approximation: interpolate incident energy just before a hit.
    total=raw.copy()
    transfer=smooth(raw.copy(),1.15)
    for bounce in range(2):
        incoming=np.zeros((len(transfer)+1,2),np.float32)
        incoming[:-1]=(.36*transfer[:,::2]+.64*transfer[:,1::2])*.72
        transfer=np.zeros_like(raw)
        for j,w in enumerate(weights):
            contribution=incoming[hits[:,j]]
            transfer[:,::2]+=contribution*w[0]
            transfer[:,1::2]+=contribution*w[1]
        transfer=smooth(transfer,1.55)
        total+=transfer
    field=smooth(total,1.35).reshape(*shape,4)
    field[...,:2]=blur(field[...,:2],(0,4.8,4.8,0))
    contact=data['contact']
    open_area=contact.reshape(128,8,128,8).mean((1,3))<.01
    open_area[:5]=False;open_area[-5:]=False;open_area[:,:5]=False;open_area[:,-5:]=False
    stats={}
    for name,a in [('direct',raw),('twoBounce',total)]:
        stats[name]=np.percentile(a,[0,10,50,90,100],axis=0).round(6).tolist()
    if not i:
        open_area[:34]=False
        field[...,2:]+=.42*field[...,:2]
    med=np.median(field[-1][open_area],axis=0)
    stats['openMedianRaw']=med.tolist()
    stats['solidCells']=int(mask[:-1].sum())
    # Smooth response with headroom for bright fixtures.
    def curve(r):
        return .25+.75*(1-np.exp(-1.322*np.maximum(0,r)**.65))
    norm=curve(field/np.maximum(1e-6,med))
    def ramp(t):
        t=np.clip(t,0,1)
        return t*t*(3-2*t)
    z=(np.arange(128)[:,None]+.5)/8
    lamp=norm[:-1,...,2:]
    lamp[:]=.2*lamp+.8*blur(lamp,(.65,4.2,4.2,0))
    # Soften the pendant silhouette and three linear fixtures around eye level.
    if i in (1,2):
        y=(np.arange(D)+.5)*H/D
        weight=np.exp(-((y-1.3)/.59)**4)[:,None,None]
        weight=weight*ramp((z-6)/1.7)*ramp((np.minimum(z.T,16-z.T)-2)/1.7)
        lamp[:]+=weight[...,None]*(blur(lamp,(0,6,9,0))-lamp)
    if i==2:
        lamp[:]+=ramp((z-11.65)/1.45)[...,None]*(.78-lamp)
    median=np.median(lamp,axis=(1,2),keepdims=True)
    delta=lamp-median
    width=median*np.where(delta>0,.17,.42)
    lamp[:]=median+width*np.tanh(delta/width)
    rear=1-ramp((z-4.8)/1.5)
    norm[...,:2]+=rear[...,None]*np.logaddexp(0,(.515-norm[...,:2])*32)/32
    if not i:
        norm[...,2:]=.32+.60*norm[...,2:]
        norm[...,:2]=norm[...,2:]
    yy,xx=np.mgrid[:1024,:1024].astype(np.float32)
    uv=[(yy+.5)/8-.5,(xx+.5)/8-.5]
    floor=np.stack([map_coordinates(norm[-1,:,:,k],uv,order=3,mode='nearest') for k in [0,2]],axis=-1)
    # Near-field occlusion from real overhead clearance; retain narrow feet.
    shade=.36*blur(contact,1.15)+.29*blur(contact,4.5)+.19*blur(contact,12)
    # Suppress narrow perimeter frames without softening chair legs in the room.
    edge=np.minimum.reduce([xx,yy,1023-xx,1023-yy])
    from scipy.ndimage import grey_opening
    feet=grey_opening(contact,size=(5,5))
    front=.36*blur(feet,1.15)+.29*blur(feet,4.5)+.19*blur(feet,12)
    dayShade=shade+ramp((yy/64-12.7)/.35)*(front-shade)
    dayShade=dayShade+(1-ramp((edge-12)/12))*(blur(dayShade,12)-dayShade)
    floor[...,0]=.25+(floor[...,0]-.25)*(1-dayShade)
    def encode(a,step):
        return np.clip(np.rint(a*255/step)*step,64,255).astype('u1')
    floor[...,0]+= (1-ramp(((yy+.5)/64-4.8)/1.5))*np.logaddexp(0,(.508-floor[...,0])*48)/48
    if i:floor[...,1]=np.asarray(Image.open(root/f'night{i}.png'))/255.
    else:
        floor[...,1]=.32+(floor[...,1]-.32)*(1-shade)
        floor[...,0]=floor[...,1]
    if i==2:
        blend=ramp(((yy+.5)/64-13.1)/.32)
        floor[...,1]+=blend*(.78-.53*shade-floor[...,1])
    name=f'f{i}' if i else 'b1'
    fine=encode(floor,1)
    for depth in range(D,23,-1):
        z=(np.arange(depth)+.5)*D/depth-.5
        lo=np.floor(z).astype(int); t=(z-lo)[:,None,None,None]
        volume=encode((1-t)*norm[lo]+t*norm[np.minimum(lo+1,D-1)],2)
        h=dict(version=1,key=f'F{i}',base=base,height=H,size=[128,128,depth],
               axes=['x','z','height'],bounds=[[0,16],[0,16],[0,H]],worldOrigin=[-8,base,-8],
               rgba=['dayUp','daySide','lampUp','lampSide'],floorSize=[1024,1024],
               floorRG=['dayUp','lampUp'],floorHeight=.005,floorOffset=0)
        if not i:h.update(key='B1',bounds=[[-4,20],[0,21.2],[0,H]],worldOrigin=[-12,base,-8],width=24,depth=21.2,fade=.05)
        while True:
            header=json.dumps(h,separators=(',',':')).encode()
            offset=4+len(header)+volume.nbytes
            if h['floorOffset']==offset:break
            h['floorOffset']=offset
        blob=gzip.compress(struct.pack('<I',len(header))+header+volume.tobytes()+fine.tobytes(),6,mtime=0)
        if len(blob)<=(1600000 if i else 1300000):break
    assert depth>=24 and len(blob)<=(1600000 if i else 1300000)
    ((out if i else root.parent.parent/'mat/build105/real')/f'{name}.light.gz').write_bytes(blob)
    stats.update(bytes=len(blob),depth=depth,openFloorMedian=np.median(fine[open_area.repeat(8,0).repeat(8,1)],0).tolist())
    (out/f'{name}.json').write_text(json.dumps(stats,indent=2),encoding='utf8')
    print(i,stats['bytes'],depth,med,stats['openFloorMedian'],flush=True)
    at=1.2*depth/H-.5
    k=int(at)
    for c,label in enumerate(('日','夜')):
        Image.fromarray(fine[:,:,c]).save(pics/f'{name}-地板{label}.png')
        plane=volume[k,:,:,2*c]*(1-at+k)+volume[k+1,:,:,2*c]*(at-k)
        Image.fromarray(plane.round().astype('u1')).resize((1024,1024),Image.Resampling.BILINEAR).save(pics/f'{name}-1.2m{label}.png')
for arg in sys.argv[1:] or '123':bake(int(arg))


