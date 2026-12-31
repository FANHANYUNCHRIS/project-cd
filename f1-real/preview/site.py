# 把一樓細緻素模轉成官網用的檔案：外殼、設備各依店裡的材質分塊；商品每種一份、減面、顏色寫在頂點上
import bpy,sys,json,gzip,re,math,bmesh,numpy as np
from collections import defaultdict
src,out,parts,goodspy=sys.argv[-4:]
bpy.ops.wm.open_mainfile(filepath=src);S=bpy.context.scene
MAP={'top':'grey','edge':'white','cup':'white','plate':'white','warm':'lightWarm','menu':'black','shell':'wall','satin':'white','hopper':'glass'}
KEEP={'white','wall','floor','black','matte','grey','dark','steel','mirror','glass','frost','screen','light','lightWarm','green','red','cyan','pink','coffee','cream','kraft'}
DOORS=[(6.75,9.25,14.45,2.68),(11.95,12.95,8.8,2.3),(12.25,13.35,5.375,2.3),(10.13,11,3.225,2.3),(7.3,8.3,3.225,2.3),(.9,2,5.15,2.3),(13.95,15.05,3.2,2.3)]
def finish(o,k):
    if o['m'] in ('cup','plate'):return 'ceramic'
    item=o['item']
    d=tuple(round(x,3) for x in o.dimensions)
    name=o.name
    if item=='06' and '親子廁所' in name and k=='white' and d in WC:return 'ceramic'
    return k
# 水箱、蓋、馬桶、座圈、座蓋、洗手盆。排除旁邊的櫃體及隔板。
WC={(.43,.17,.759),(.43,.17,.02),(.42,.42,.39),(.422,.422,.022),(.414,.414,.012),(.6,.45,.11)}
G=None
def mesh(o):
    m=(o.evaluated_get(G) if G and o.modifiers else o).data;m.calc_loop_triangles();n=len(m.loop_triangles)
    v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    nr=np.empty(len(m.loops)*3,np.float32);m.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3)
    L=np.empty(n*3,np.int32);m.loop_triangles.foreach_get('loops',L);V=np.empty(n*3,np.int32);m.loop_triangles.foreach_get('vertices',V)
    return v,nr,L,V
buf=b'';J=[];tot=0
def pack(meta,p,q,c=None,grid=None):
    global buf,tot
    if grid is None:lo=p.min(0);s=float((p.max(0)-lo).max())
    else:lo,s=grid
    cols=[np.round((p-lo)/s*65535),np.round(q*24)*5]
    if c is not None:cols.append(c)
    # 合併前記下鋼件各軸長度排名，供著色器沿面上較長的方向拉絲。
    if meta['m']=='steel':
        rank=[np.argsort(np.argsort(np.ptp(x,axis=0))) for x in P[key]]
        cols.append(np.concatenate([np.broadcast_to(r,x.shape) for r,x in zip(rank,P[key])]))
    a=np.concatenate(cols,1).astype(np.int32);u,i=np.unique(a,axis=0,return_inverse=True);i=i.reshape(-1,3);i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]
    f=i.ravel();_,first=np.unique(f,return_index=True);order=f[np.sort(first)];rm=np.zeros(len(u),np.int64);rm[order]=np.arange(len(order));u=u[order];i=rm[i]
    d=dict(meta,lo=[round(float(x),5) for x in lo],s=round(s,5),nv=len(u),ni=int(i.size));w=len(u)>65535
    arrs=[('p',u[:,:3].astype(np.uint16)),('n',u[:,3:6].astype(np.int8)),('i',i.astype(np.uint32 if w else np.uint16))]
    if c is not None:arrs.append(('c',u[:,6:9].astype(np.uint8)))
    if meta['m']=='steel':arrs.append(('grain',u[:,6:9].astype(np.uint8)))
    if w:d['w']=1
    for k,x in arrs:buf+=b'\0'*(-len(buf)%4);d[k]=len(buf);buf+=x.tobytes()
    J.append(d);tot+=len(i)
P=defaultdict(list);N=defaultdict(list);odd=set();drop=0
# 大平面的反光照面積加權，倒角才不會讓整片櫃門忽白忽灰
for o in S.objects:
    if o.type=='MESH' and o['item']!='G' and not o.modifiers:
        w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=100
bpy.context.view_layer.update();G=bpy.context.evaluated_depsgraph_get()
for o in S.objects:
    if o.type!='MESH' or o['item']=='G':continue
    v,nr,L,V=mesh(o);M=np.array(o.matrix_world);W=v@M[:3,:3].T+M[:3,3]
    x0,x1,z0,z1,h=W[:,0].min(),W[:,0].max(),-W[:,1].max(),-W[:,1].min(),W[:,2].max()
    if any(x0>a-.02 and x1<b+.02 and z0>p-.09 and z1<p+.09 and h<t+.03 for a,b,p,t in DOORS):drop+=1;continue
    m=o['m'];k=MAP.get(m,m)
    dim=sorted((x1-x0,z1-z0,h-W[:,2].min()))
    # 會亮的燈牌、店招字、品項螢幕、名牌留用網站原本的（有字、會開關）
    if o['item']=='07' and (h+W[:,2].min())/2>2.1 or o['item']=='10' and m=='black' or o['item']=='12' and m=='screen' or m=='white' and dim[0]<.02 and .07<dim[1]<.14 and .3<dim[2]<.46:drop+=1;continue
    if k not in KEEP:odd.add(m);k='white'
    g='shell' if o['item'] in('08','09','10','11') else 'inside'
    R=np.linalg.inv(M[:3,:3]).T
    if np.linalg.det(M[:3,:3])<0:L=L.reshape(-1,3)[:,::-1].ravel();V=V.reshape(-1,3)[:,::-1].ravel()
    q=nr[L]@R.T;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
    key=(g,k,finish(o,k))
    P[key].append(W[V][:,[0,2,1]]*[1,1,-1]-[8,0,8]);N[key].append(q[:,[0,2,1]]*[1,1,-1])
# 分出新材質仍使用原分組的量化範圍，保留每一個頂點的位置。
bounds={}
for (g,k,m),parts3d in P.items():
    for points in parts3d:
        lo,hi=bounds.get((g,k),(np.inf,-np.inf))
        bounds[g,k]=np.minimum(lo,points.min(0)),np.maximum(hi,points.max(0))
for key in P:
    g,k,m=key
    lo,hi=bounds[g,k]
    pack({'g':g,'m':m},np.concatenate(P[key]),np.concatenate(N[key]),grid=(lo,float((hi-lo).max())))
G=None
print('OUT 固定',tot,'門片略過',drop,'未知材質',odd,sorted((k,sum(len(x) for x in P[k])//3) for k in P))
ns={};t=open(goodspy,encoding='utf8').read();i=t.index('COLORS = {');exec(t[i:t.index('\n}',i)+2],ns);COL={k:v[0] for k,v in ns['COLORS'].items()}
COL.update({'cream':(.93,.86,.72),'sponge':(.72,.45,.2),'choco':(.09,.035,.016),'berry':(.62,.03,.05),'glaze':(.05,.018,.009),'plate':(.85,.85,.85),'frost':(.9,.92,.93),'white':(.9,.91,.92),'black':(.009,.009,.011),'matte':(.02,.02,.022),'dark':(.105,.117,.138),'cyan':(.045,.62,.65),'pink':(.91,.48,.58),'coffee':(.069,.028,.014),'steel':(.58,.6,.63),'grey':(.55,.58,.62),'glass':(.8,.9,.92)})
spots=[g for g in json.load(open(parts,encoding='utf8'))['goodsPlacements'] if g['name'].startswith(('麵包-','豆袋','禮盒','蛋糕'))]
spots=[g for g in spots if g['name']!='麵包餐盤']
types=defaultdict(list)
for g in spots:types[g['name']].append([g['x'],g['z'],round(g['h'],4),round(g.get('angle',0) or 0,4)])
BUDGET=lambda n:950 if n.startswith('蛋糕') else 520 if n.startswith('豆袋') else 700 if n.startswith('禮盒') else 850
g0=tot;full=0
for name,at in types.items():
    if name.startswith('蛋糕'):
        c=int(name[2]);loc=(7.85-.54,-8.22,.335+.28*c);obs=[o for o in S.objects if o.get('item')=='G' and o.get('m') and all(abs(a-b)<1e-3 for a,b in zip(o.location,loc))]
    else:obs=[o for o in S.objects if o.name.startswith(name+'_001_')]
    assert obs,name
    T0=sum(len(o.data.loops)-2*len(o.data.polygons) for o in obs);r=min(1,BUDGET(name)/T0);PP=[];NN=[];CC=[]
    for o in obs:
        me=o.data.copy();me.transform(o.matrix_basis.to_3x3().to_4x4() if name.startswith('蛋糕') else o.matrix_basis.to_3x3().to_4x4());t=len(me.loops)-2*len(me.polygons)
        ob=bpy.data.objects.new('tmp',me);S.collection.objects.link(ob)
        if r<1 and t>16:
            d=ob.modifiers.new('d','DECIMATE');d.ratio=max(r,12/t);d.use_collapse_triangulate=True;bpy.context.view_layer.update();e=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()));ob.modifiers.clear();ob.data=e
        ob.data.set_sharp_from_angle(angle=math.radians(42))
        v,nr,L,V=mesh(ob);m=o['m'];assert m in COL,m
        PP.append(v[V][:,[0,2,1]]*[1,1,-1]);NN.append(nr[L][:,[0,2,1]]*[1,1,-1]);CC.append(np.tile(np.round(np.sqrt(COL[m])*255),(len(V),1)))
    pack({'g':'goods','m':name},np.concatenate(PP),np.concatenate(NN),np.concatenate(CC));J[-1]['at']=at;full+=J[-1]['ni']//3*len(at)
    print('OUT',name,len(at),'個',T0,'→',J[-1]['ni']//3)
print('OUT 商品總面',full,'固定',g0,'合計',full+g0)
h=json.dumps(J,ensure_ascii=False,separators=(',',':')).encode();h+=b' '*(-len(h)%4);z=gzip.compress(np.uint32([len(h)]).tobytes()+h+buf,9,mtime=0)
open(out,'wb').write(z);print('OUT 檔案 MB',len(buf)/1e6,'壓縮後',len(z)/1e6)
