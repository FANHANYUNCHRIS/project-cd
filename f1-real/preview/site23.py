# 把二、三樓細緻素模轉成官網用的檔案：外殼、設備各依店裡的材質分塊。用法：blender -b -P site23.py -- f2.blend f2.bin.gz 5.5
import bpy,sys,json,gzip,re,math,bmesh,numpy as np
from collections import defaultdict
src,out,base=sys.argv[-3:];base=float(base)
bpy.ops.wm.open_mainfile(filepath=src);S=bpy.context.scene
MAP={'top':'grey','edge':'white','cup':'white','plate':'white','warm':'lightWarm','menu':'black','shell':'wall','satin':'white','hopper':'glass'}
KEEP={'white','wall','floor','black','matte','grey','dark','steel','mirror','glass','frost','screen','light','lightWarm','green','red','cyan','pink','coffee','cream','kraft','stone','lineW'}
def finish(o,k):
    if o['m'] in ('cup','plate'):return 'ceramic'
    item=o['item']
    d=tuple(round(x,3) for x in o.dimensions)
    name=o.name
    if o['group']!='inside':return k
    if item in ('08','11') and '浴' in name and k=='white' and d in WC:return 'ceramic'
    if item=='06' and '洗手' in name and (k,d) in [('white',(.28,.28,.026)),('steel',(.458,.318,.185))]:return 'ceramic'
    if item=='11' and '浴廁' in name and k=='steel' and d==(.403,.302,.16):return 'ceramic'
    if item=='01' and '圓背椅' in name and k=='matte':return 'fabricDark'
    if item in ('04','05') and k=='black' and d in [(.52,.46,.06),(.5,.07,.3),(.41,.4,.06)]:return 'fabricDark'
    if item=='12' and '辦公' in name and k=='black' and d==(.48,.46,.06):return 'fabricDark'
    if item=='13' and '沙發' in name:
        if k=='grey' and d[2] in (.49,.14) or k=='white' and d==(.4,.12,.36):return 'fabric'
    return k
# 水箱、蓋、馬桶、座圈、座蓋、洗手盆。排除旁邊的櫃體及隔板。
WC={(.43,.17,.759),(.43,.17,.02),(.42,.42,.39),(.422,.422,.022),(.414,.414,.012),(.6,.45,.11)}
G=None
def mesh(o):
    m=o.data
    if not o.modifiers:
        w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=100
    m=o.evaluated_get(G).data;m.calc_loop_triangles();n=len(m.loop_triangles)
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
for o in S.objects:
    if o.type=='MESH' and not o.modifiers:
        w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=100
bpy.context.view_layer.update();G=bpy.context.evaluated_depsgraph_get()
for o in S.objects:
    if o.type!='MESH':continue
    g=o['group'];b1=base<0
    if b1 and g=='door':        # 地下室只有電梯外門會動，其餘門片畫死
        c0=np.array(o.matrix_world)@np.array([*(sum(np.array(v) for v in o.bound_box)/8),1])
        if not(13.7<c0[0]<15.3 and 2.8<-c0[1]<3.5):g='shell'
    if g in ('door','carview'):drop+=1;continue
    car=o['group'].startswith('car')   # 員工車留在自己的原點，由 life.js 擺位置
    v,nr,L,V=mesh(o);M=np.array(o.matrix_world);W=v@M[:3,:3].T+M[:3,3]
    m=o['m'];k=MAP.get(m,m)
    if base==5.5 and o['group']=='inside':
        cc=(W.max(0)+W.min(0))/2;ee=np.ptp(W,axis=0)
        if abs(cc[1]+14.15)<.05 and ee.max()<.75 and min(abs(cc[0]-x) for x in (1.17,2.31,13.67,14.81))<.05:W=W-[0,.38,0];print('桌',o.name)
    c=(W.max(0)+W.min(0))/2;e=np.ptp(W,axis=0)   # 叫車鈕的圓鈕不要，網站自己畫箭頭
    if m=='steel' and e.max()<.09 and .98<c[2]<1.3 and (abs(c[0]-2.3)<.02 and abs(c[1]+5.63)<.05 or abs(c[0]-15.3)<.02 and abs(c[1]+3.38)<.05):drop+=1;continue
    if k not in KEEP:odd.add(m);k='white'
    R=np.linalg.inv(M[:3,:3]).T
    if np.linalg.det(M[:3,:3])<0:L=L.reshape(-1,3)[:,::-1].ravel();V=V.reshape(-1,3)[:,::-1].ravel()
    q=nr[L]@R.T;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
    key=(g,k,finish(o,k))
    P[key].append(W[V][:,[0,2,1]]*[1,1,-1]+([0,0,0] if car else [-8,base,-8]));N[key].append(q[:,[0,2,1]]*[1,1,-1])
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
print('OUT 固定',tot,'門片略過',drop,'未知材質',odd,sorted((k,sum(len(x) for x in P[k])//3) for k in P))
h=json.dumps(J,ensure_ascii=False,separators=(',',':')).encode();h+=b' '*(-len(h)%4);z=gzip.compress(np.uint32([len(h)]).tobytes()+h+buf,9,mtime=0)
open(out,'wb').write(z);print('OUT 檔案 MB',len(buf)/1e6,'壓縮後',len(z)/1e6)
