import bpy,sys,json,numpy as np
from collections import defaultdict
src,out=sys.argv[-2:]
bpy.ops.wm.open_mainfile(filepath=src)
S=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
P=defaultdict(list);N=defaultdict(list);tris=defaultdict(int);by=defaultdict(int)
for o in S.objects:
    if o.type not in('MESH','CURVE'):continue
    k='glass' if o.get('m')=='glass' else 'mirror' if o.get('m')=='mirror' else 'solid'
    e=o.evaluated_get(dg);m=e.to_mesh();m.calc_loop_triangles();n=len(m.loop_triangles)
    if not n:continue
    v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    nr=np.empty(len(m.loops)*3,np.float32);m.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3)
    L=np.empty(n*3,np.int32);m.loop_triangles.foreach_get('loops',L);V=np.empty(n*3,np.int32);m.loop_triangles.foreach_get('vertices',V)
    M=np.array(e.matrix_world);W=v@M[:3,:3].T+M[:3,3]
    if k=='solid':
        if W[:,1].max()<-14.55 or (o.name.startswith('10') and W[:,1].min()<-14.75 or W[:,1].max()<-14 and W[:,2].min()>2.3):k='porch'
        elif np.ptp(W[:,2])>3:k='wall'
    M=np.array(e.matrix_world);R=np.linalg.inv(M[:3,:3]).T
    if np.linalg.det(M[:3,:3])<0:L=L.reshape(-1,3)[:,::-1].ravel();V=V.reshape(-1,3)[:,::-1].ravel()
    p=v[V]@M[:3,:3].T+M[:3,3];q=nr[L]@R.T;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
    P[k].append(p[:,[0,2,1]]*[1,1,-1]);N[k].append(q[:,[0,2,1]]*[1,1,-1]);tris[k]+=n;by[o.name.split('.')[0]]+=n;e.to_mesh_clear()
buf=b'';J=[]
for k in P:
    p=np.concatenate(P[k]);q=np.concatenate(N[k]);lo=p.min(0);s=p.max(0)-lo
    a=np.zeros((len(p),6),np.int32);a[:,:3]=np.round((p-lo)/s*65535);a[:,3:]=np.round(q*24)*5
    u,i=np.unique(a,axis=0,return_inverse=True);i=i.reshape(-1,3);i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]
    # 依三角形出現順序重排頂點，畫起來較快
    f=i.ravel();_,first=np.unique(f,return_index=True);order=f[np.sort(first)];rm=np.empty(len(u),np.int64);rm[order]=np.arange(len(order));u=u[order];i=rm[i]
    d={'name':k,'lo':lo.tolist(),'s':s.tolist(),'nv':len(u),'ni':int(i.size)}
    for key,arr in(('p',u[:,:3].astype(np.uint16)),('n',u[:,3:].astype(np.int8)),('i',i.astype(np.uint32))):
        buf+=b'\0'*(-len(buf)%4);d[key]=len(buf);buf+=arr.tobytes()
    J.append(d);print('PART',k,tris[k],d['nv'],d['ni']//3)
open(out+'/f1.bin','wb').write(buf);json.dump(J,open(out+'/f1.json','w'))
print('SIZE',len(buf)/1e6);print('TOP',sorted(by.items(),key=lambda x:-x[1])[:25])
