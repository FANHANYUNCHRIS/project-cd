import gzip,json,sys,numpy as np
for f in sys.argv[1:]:
    raw=bytearray(gzip.open(f).read());n=int(np.frombuffer(raw[:4],np.uint32)[0]);J=json.loads(raw[4:4+n]);b=4+n;hit=0
    for d in J:
        if d['m']!='wall':continue
        nv,ni=d['nv'],d['ni'];p=np.frombuffer(raw,np.uint16,nv*3,b+d['p']).reshape(-1,3).copy()
        i=np.frombuffer(raw,np.uint32 if d.get('w') else np.uint16,ni,b+d['i']).astype(int).reshape(-1,3)
        _,q=np.unique(p,axis=0,return_inverse=True);q=q.ravel();lab=np.arange(q.max()+1)
        t=q[i]
        while True:
            m=lab[t].min(1);new=lab.copy()
            for k in range(3):np.minimum.at(new,t[:,k],m)
            if (new==lab).all():break
            lab=new
        c=lab[q];w=p/65535*d['s']+np.array(d['lo'])+[8,0,8]
        for k in np.unique(c):
            s=c==k;lo,hi=w[s].min(0),w[s].max(0)
            if abs(lo[0]-10.1)<.01 and abs(hi[0]-10.6)<.01 and abs(lo[2]-5.15)<.01 and abs(hi[2]-5.61)<.01 and hi[1]-lo[1]>3:
                p[s,0]+=round(.95/d['s']*65535);hit+=1;print(f,'柱',lo.round(3),hi.round(3),'點',s.sum())
        raw[b+d['p']:b+d['p']+nv*6]=p.tobytes()
    print(f,'搬了',hit)
    if hit:open(f,'wb').write(gzip.compress(bytes(raw),9,mtime=0))
