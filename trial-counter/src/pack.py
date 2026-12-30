import numpy as np,json,shutil
from PIL import Image
exec(open('build.py',encoding='utf8').read().split("C={")[0].split('import bpy')[0]);src=open('build.py',encoding='utf8').read();C=eval('{'+src.split("\nC={")[1].split("\nM={}")[0])
z=np.load('out/mesh.npz');P,N,F,U,m,ck=z['P'].copy(),z['N'],z['F'],z['U'],z['m'],z['c'];names=list(z['names'])
cakes=json.load(open('out/cakes.json'));proto={}
for x,y,q,t in sorted(cakes,key=lambda c:abs(c[0]-7.85)+3*abs(c[1]-.615)+(c[2]<8.4)):proto.setdefault(t,(x,y,q))
RM={'white':(.38,0),'top':(.34,0),'black':(.36,0),'matte':(.6,0),'dark':(.55,0),'screen':(.08,0),'coffee':(.25,0),'cup':(.3,0),'cream':(.6,0),'cyan':(.4,0),'plate':(.35,0),'sponge':(.92,0),'choco':(.85,0),'pink':(.42,0),'glaze':(.16,0),'berry':(.2,0)}
srgb=lambda c:np.where(np.array(c)<=.0031308,np.array(c)*12.92,1.055*np.maximum(np.array(c),1e-9)**(1/2.4)-.055)
BIN={'floor':['floor'],'wall':['wall'],'solid':['white','top'],'steel':['steel'],'plain':['black','matte','dark','screen','coffee','cup','cream','cyan'],'emit':['light','warm'],'menu':['menu']}
blob=bytearray();meta=[]
def add(name,P,N,uv0,uv1,col,rm,**kw):
    lo=P.min(0);hi=P.max(0);s=np.maximum(hi-lo,1e-6);p=np.round((P-lo)/s*65535).astype('<u2');n=np.round(np.clip(N,-1,1)*127).astype('i1')
    u0lo=uv0.min(0);u0s=np.maximum(uv0.max(0)-u0lo,1e-6);a=np.round((uv0-u0lo)/u0s*65535).astype('<u2');b=np.round(np.clip(uv1,0,1)*65535).astype('<u2')
    rec=np.zeros(len(P),dtype=[('p','<u2',3),('n','i1',3),('a','<u2',2),('b','<u2',2),('c','u1',3),('r','u1',2)]);rec['p']=p;rec['n']=n;rec['a']=a;rec['b']=b;rec['c']=col;rec['r']=rm
    _,f,inv=np.unique(rec,return_index=True,return_inverse=True);inv=inv.ravel();order=np.argsort(f);rank=np.empty_like(order);rank[order]=np.arange(len(order));V=rec[f[order]];I=rank[inv]
    e={'name':name,'nv':len(V),'ni':len(I),'lo':lo.tolist(),'s':s.tolist(),'u0':[*u0lo.tolist(),*u0s.tolist()],**kw,'o':{}}
    it='<u2' if len(V)<65536 else '<u4';e['i4']=it=='<u4'
    for k,arr in(('i',I.astype(it)),*[(q,V[q]) for q in 'pnabcr']):
        while len(blob)%4:blob.append(0)
        e['o'][k]=len(blob);blob.extend(np.ascontiguousarray(arr).tobytes())
    meta.append(e);print(name,len(V),len(I)//3)
A=np.abs(F);ax=A.argmax(1);uv=np.where((ax==0)[:,None],np.c_[P[:,2],P[:,1]],np.where((ax==1)[:,None],np.c_[P[:,0],P[:,2]],np.c_[P[:,0],P[:,1]]))
def bycol(sel,ns):
    c=np.zeros((sel.sum(),3),'u1');r=np.zeros((sel.sum(),2),'u1');mm=m[sel]
    for n in ns:
        if n in names:k=mm==names.index(n);c[k]=np.round(srgb(C[n])*255);r[k]=np.round(np.array(RM.get(n,(.5,0)))*255)
    return c,r
for b,ns in BIN.items():
    s=(ck==0)&np.isin(m,[names.index(n) for n in ns if n in names]);u=uv[s]
    if b=='menu':q=P[s];u=np.c_[(q[:,0]-4.6)/6.8,1-(1-(q[:,1]-(2.62-.564))/1.129)*340/512]
    add(b,P[s],N[s],u,U[s],*bycol(s,ns))
allm=['plate','sponge','choco','cream','pink','glaze','berry']
for t,(x,y,q) in proto.items():
    for part,ns in(('蛋糕體',['sponge','choco']),('抹面',['plate','cream','pink','glaze','berry'])):
        s=(ck==t+1)&np.isin(m,[names.index(n) for n in ns if n in names]);R=P[s]-np.array([x,y,q]);a=np.arctan2(R[:,2],R[:,0]);side=np.abs(F[s][:,1])<.7
        u=np.where(side[:,None],np.c_[a*.1,R[:,1]],R[:,[0,2]])
        # 接縫：同一三角形跨過 ±π 時補一圈
        T=u.reshape(-1,3,2);sp=np.ptp(T[:,:,0],axis=1)>.3;T[sp,:,0]+=np.where(T[sp,:,0]<0,.2*np.pi,0)
        add('cake',R,N[s],T.reshape(-1,2),U[s],*bycol(s,ns),part=part,at=[[a-x*0,b,c] for a,b,c,k in cakes if k==t])
g=np.load('out/glass.npy');add('glass',g[:,:3],g[:,3:],g[:,:2]*0,g[:,:2]*0,np.full((len(g),3),255,'u1'),np.zeros((len(g),2),'u1'))
open('page/new.bin','wb').write(blob);
def enc(a,R,f,q,size=None):
    a=np.clip(a/R,0,1);v=srgb(a);v=v*255+np.random.default_rng(1).uniform(-.5,.5,v.shape)*.8
    im=Image.fromarray(np.clip(np.round(v),0,255).astype('u1'));im.save(f,quality=q,method=6)
L=np.load('out/lmd.npy').astype('f')[::-1]
# 去雜點：同一塊內做輕量中值，保留接縫外框
from PIL import ImageFilter
R=2.6;im=np.clip(L/R,0,1);v=np.round(srgb(im)*255).astype('u1');I=Image.fromarray(v);md=np.asarray(I.filter(ImageFilter.MedianFilter(3)),'f');v=v.astype('f');d=np.abs(v-md).max(2,keepdims=True);v=v
Image.fromarray(np.round(v).astype('u1')).save('page/light.webp',quality=95,method=6)
e=np.load('out/env.npy')[::-1].copy();enc(e,14.,'page/env.webp',95)
for f in('brush_n','brush_r','solid_n','solid_r','sponge_n','sponge_c','cream_n','floor_r'):shutil.copy(f'out/{f}.webp','page/')
json.dump({'parts':meta,'lm':R,'env':14.},open('page/new.json','w'),separators=(',',':'))
# 現在版
d=json.load(open('now/crop.json'));blob=bytearray();ps=[]
for o in d['out']:
    p=np.array(o.pop('pos'),'<f4');n=np.round(np.array(o.pop('nor'))*127).astype('i1');u=np.array(o.pop('uv'),'<f4');o['n']=len(p)//3;o['o']=[]
    for a in(p,n,u):
        while len(blob)%4:blob.append(0)
        o['o'].append(len(blob));blob.extend(a.tobytes())
    ps.append(o)
open('page/now.bin','wb').write(blob);json.dump(ps,open('page/now.json','w'),separators=(',',':'))
