import bpy,bmesh,math,json,os,sys,random
import numpy as np
from mathutils import Matrix,Vector
HERE=os.path.dirname(os.path.abspath(__file__));A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
FAST='fast' in A
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
random.seed(3)
C={'white':(.86,.865,.87),'top':(.60,.62,.645),'steel':(.56,.57,.58),'black':(.018,.019,.022),'matte':(.03,.031,.034),'dark':(.09,.10,.115),'wall':(.88,.88,.88),'floor':(.88,.885,.89),
 'screen':(.01,.013,.016),'coffee':(.07,.03,.013),'cup':(.86,.86,.85),'cyan':(.045,.61,.65),'light':(1,1,1),'warm':(1,.9,.75),'menu':(.02,.02,.022),'shell':(.85,.85,.85),'glass':(.8,.9,.9),'edge':(.3,.55,.5),
 'cream':(.93,.86,.72),'sponge':(.72,.45,.2),'choco':(.09,.035,.016),'berry':(.62,.03,.05),'pink':(.90,.52,.56),'plate':(.85,.85,.85),'glaze':(.05,.018,.009)}
M={}
def mat(n):
    if n in M:return M[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial')
    if n in('light','warm','menu'):
        s=nt.nodes.new('ShaderNodeEmission');s.inputs['Color'].default_value=(*C[n],1);s.inputs['Strength'].default_value={'light':9,'warm':16,'menu':.03}[n]
        s=s
    else:
        s=nt.nodes.new('ShaderNodeBsdfDiffuse');s.inputs['Color'].default_value=(*C[n],1)
    nt.links.new(s.outputs[0],o.inputs[0]);M[n]=m;return m
OB=[]
# plan x,z,高 → Blender (x,-z,y)
def put(bm,m,bake=True,smooth=True):
    me=bpy.data.meshes.new(m);bm.to_mesh(me);bm.free();me.materials.append(mat(m));ob=bpy.data.objects.new(m,me);S.collection.objects.link(ob)
    if smooth:me.shade_smooth()
    ob['bake']=bake;ob['m']=m;OB.append(ob);return ob
def box(m,x,z,w,d,h,y=0,r=.004,seg=2,R=0,rot=None,bake=True,rs=8):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
    if R:
        e=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>h*.5];bmesh.ops.bevel(bm,geom=e,offset=min(R,w/2-.001,d/2-.001),segments=rs,profile=.5,affect='EDGES')
    r=min(r,w*.3,d*.3,h*.3)
    if r>.0008:
        e=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0)>.9];bmesh.ops.bevel(bm,geom=e,offset=r,segments=seg,profile=.5,affect='EDGES')
    M_=Matrix.Translation((x,-z,y+h/2))
    if rot:M_=M_@rot
    bm.transform(M_);return put(bm,m,bake)
def lathe(m,x,z,y,prof,n=28,T=None,bake=True,cap=True):
    bm=bmesh.new();rings=[]
    for r,h in prof:rings.append([bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),h)) for i in range(n)])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    if cap:bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1])
    bm.transform(Matrix.Translation((x,-z,y))@(T or Matrix()));return put(bm,m,bake)
def cyl(m,x,z,r,h,y,top=None,b=.004,n=28,T=None,bake=True):
    t=r if top is None else top;b=min(b,h*.3,r*.4);return lathe(m,x,z,y,[(r-b,0),(r-b*.3,b*.3),(r+(t-r)*b/h,b),(t-(t-r)*b/h,h-b),(t-b*.3,h-b*.3),(t-b,h)],n,T,bake)
def tube(m,pts,r,n=12,bake=True):   # pts：平面 x,高,z
    P=[Vector((a,-c,b)) for a,b,c in pts];Q=[P[0]]
    for i in range(1,len(P)-1):
        a,b,c=P[i-1],P[i],P[i+1];k=min((a-b).length,(c-b).length,.05)*.9;p0=b+(a-b).normalized()*k;p1=b+(c-b).normalized()*k
        for t in np.linspace(0,1,6):Q.append(p0*(1-t)**2+b*2*t*(1-t)+p1*t*t)
    Q.append(P[-1]);bm=bmesh.new();rings=[];up=None
    for i,p in enumerate(Q):
        d=(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]).normalized()
        if up is None:up=d.orthogonal().normalized()
        s=d.cross(up).normalized();up=s.cross(d).normalized();rings.append([bm.verts.new(p+(s*math.cos(2*math.pi*k/n)+up*math.sin(2*math.pi*k/n))*r) for k in range(n)])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return put(bm,m,bake)
def cut(ob,x,z,w,d,y,h,R=.03):
    k=box('dark',x,z,w,d,h,y,0,R=R,bake=False);OB.remove(k);mo=ob.modifiers.new('b','BOOLEAN');mo.object=k;mo.operation='DIFFERENCE';mo.solver='EXACT'
    bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier='b');bpy.data.objects.remove(k)
    while len(ob.data.materials)>1:ob.data.materials.pop()
RX=lambda a:Matrix.Rotation(a,4,'X')
# ───── 環境（不輸出，只參與光線）
H=5.15
def slab(m,x0,z0,x1,z1,y0,y1):return box(m,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y1-y0,y0,0,bake=False)
slab('shell',0,0,16,16,H,H+.2);slab('shell',-.2,0,0,16,0,H);slab('shell',16,0,16.2,16,0,H);slab('shell',0,16,.5,16.2,0,H);slab('shell',15.5,16,16,16.2,0,H);slab('shell',0,16,16,16.2,H-.5,H)
slab('floor',0,5.6,3.95,16,-.1,0);slab('floor',11.7,5.6,16,16,-.1,0);slab('floor',3.95,11.2,11.7,16,-.1,0);slab('wall',0,5.4,3.95,5.6,0,H);slab('wall',11.7,5.4,16,5.6,0,H);slab('shell',-6,16.2,22,40,-.3,-.1)
for x in(1.45,14.55):box('matte',x,11,.9,3,.75,0,bake=False)
# ───── 地板與牆
box('floor',7.825,8.4,7.75,5.6,.1,-.1,0);box('wall',7.825,5.5,7.75,.2,H-.4,0,0)
box('menu',8,5.606,6.84,.024,1.17,2.035,.003)
# ───── 前櫃檯：左取餐、右結帳
def body(x,z,w,d,h,top,R=0,th=.05):
    box('dark',x,z,w-.09,d-.09,.09,0,.003,R=max(0,R-.045))
    box('white',x,z,w-.03,d-.03,h-.148,.088,.004,R=R)
    box('dark',x,z,w-.05,d-.05,.01,h-.061,0,R=max(0,R-.01))
    return box(top,x,z,w,d,th,h-th,.007,3,R=R,rs=12)
body(5.725,8.375,2.75,.79,.85,'top',.14)
# 取餐托盤：薄邊、內凹、止滑面
box('matte',5.1,8.4,.8,.42,.008,.85,.003,R=.05)
t=box('black',5.1,8.4,.8,.42,.018,.85,.004,R=.05);cut(t,5.1,8.4,.772,.392,.8585,.03,.038)
# 收銀機
box('steel',6.4,8.37,.2,.16,.008,.85,.003,R=.03);box('steel',6.4,8.36,.05,.022,.2,.856,.004,rot=RX(math.radians(6)))
ti=RX(math.radians(-8));box('black',6.4,8.37,.35,.018,.235,1.005,.006,3,rot=ti);box('screen',6.4,8.3805,.326,.004,.21,1.0185,.001,rot=ti)
# 員工矮門
gx=4.35;gz=7.45
box('white',gx,gz-.755,.044,.56,.85,.06,.006);box('steel',gx,gz-.755,.06,.565,.025,.915,.006);cyl('steel',gx,gz-.45,.027,.98,0,n=20)
box('white',gx,gz+.06,.036,.93,.77,.12,.006);box('steel',gx,gz+.06,.052,.935,.025,.895,.006)
for s in(1,-1):tube('steel',[(gx+s*.018,.7,gz+.32),(gx+s*.055,.7,gz+.32),(gx+s*.055,.7,gz+.48),(gx+s*.018,.7,gz+.48)],.008,8)
box('cyan',gx-.02,gz+.38,.006,.02,.09,.805,.002)
for x,z in((6.40,9.72),(7.25,9.79),(8.10,9.83)):box('top',x,z,.34,.018,.003,0,.001)
# ───── 後排
HC=[];edge=4.3;Wd=[1.2,.55,1,.35,.65,.75,.9,.4,.85,.7];fr=[6.55,7.725,9.25,11.3];z0=5.995
box('top' if 0 else 'steel',7.975,z0,7.348,.75,.05,.85,.005);topb=OB[-1]
box('steel',7.975,5.632,7.348,.02,.09,.9,.004)
for w in Wd:
    x=edge+w/2;w2=w-.004;edge+=w
    box('dark',x,z0-.03,w2-.0,.66,.09,0,0)
    fridge=any(abs(f-x)<w/2 for f in fr)
    box('dark',x,z0-.01,w2,.68,.75,.09,0)
    nd=2 if w>.95 and not fridge else 1
    for k in range(nd):
        dw=w2/nd-.004;dx=x-w2/2+(k+.5)*w2/nd
        box('steel' if fridge else 'white',dx,6.345,dw,.022,.7 if not fridge else .735,.095,.003)
        if not fridge:box('steel',dx,6.343,dw,.018,.022,.80,.003)
        else:
            hw=min(.42,dw*.7);tube('steel',[(dx-hw/2,.74,6.356),(dx-hw/2,.74,6.392),(dx+hw/2,.74,6.392),(dx+hw/2,.74,6.356)],.008,10)
# 水槽
def sink(x,s):
    w,d=.44*s,.34*s;w=min(w,.6);d=min(d,.42);cut(topb,x,6.03,w,d,.80,.2,.035)
    b=box('steel',x,6.03,w+.012,d+.012,.17,.735,.003,R=.04);cut(b,x,6.03,w-.006,d-.006,.745,.3,.035)
    cyl('dark',x,6.03,.03,.004,.744,n=20);cyl('steel',x,6.03,.036,.003,.744,n=20)
    H1=.26 if s<1 else .34;cyl('steel',x,5.80,.024,.03,.9,n=20)
    tube('steel',[(x,.91,5.80),(x,.9+H1,5.80),(x,.9+H1,5.985),(x,.9+H1-.07,5.985)],.0115)
    tube('steel',[(x+.02,.935,5.80),(x+.06,.95,5.80)],.006,8)
sink(7.225,.62);sink(9.9,.75);sink(10.525,1.3)
# 洗手用品
cyl('cup',11.04,6,.035,.116,.9,.033);cyl('black',11.04,6,.014,.032,1.016,n=16);tube('black',[(11.04,1.04,6),(11.04,1.058,6),(11.04,1.058,6.045)],.006,8)
b=box('white',11.195,6,.2,.11,.1,.9,.012,3);cut(b,11.195,6,.13,.026,.985,.1,.012);box('cream',11.195,6,.11,.004,.04,.985,.001)
# 儲豆罐
for x in(8.25,8.56):
    lathe('steel',x,6,.9,[(.118,0),(.124,.006),(.124,.02),(.1215,.024),(.1215,.33),(.124,.334),(.124,.36)],40)
    lathe('matte',x,6,1.258,[(.124,0),(.13,.003),(.13,.024),(.126,.032),(.1,.035)],40);cyl('matte',x,6,.02,.022,1.292,.024,n=20)
    tube('steel',[(x-.05,1.17,6.12),(x-.03,1.17,6.145),(x+.03,1.17,6.145),(x+.05,1.17,6.12)],.004,8)
# 義式機（外框 72×49×56.5 公分不變）
X,Z,Y=6.55,5.995,.9
for i in(-1,1):
    for j in(-1,1):cyl('black',X+i*.31,Z+j*.19,.022,.03,Y,n=16)
b=box('steel',X,Z,.72,.49,.05,Y+.025,.008,3);cut(b,X,Z+.05,.62,.3,Y+.055,.1,.02);box('matte',X,Z+.05,.62,.3,.004,Y+.053,0)
for i in range(31):box('steel',X-.3+i*.02,Z+.05,.006,.296,.006,Y+.066,.0015,1)
box('steel',X,Z-.165,.70,.14,.36,Y+.07,.008,3);box('steel',X,Z-.092,.6,.006,.24,Y+.1,.002)
box('steel',X,Z,.74,.48,.15,Y+.375,.022,4);box('steel',X,Z-.02,.74,.44,.02,Y+.535,.004)
for i in(-1,1):box('matte',X+i*.371,Z,.006,.4,.10,Y+.40,.02,3)
tube('steel',[(X-.35,Y+.55,Z+.19),(X-.35,Y+.585,Z+.19),(X+.35,Y+.585,Z+.19),(X+.35,Y+.55,Z+.19)],.005,8)
box('screen',X,Z+.24,.60,.008,.10,Y+.40,.004)
for i in range(5):cyl('steel',X-.2+i*.1,Z+.244,.013,.006,Y+.445,n=20,T=RX(math.pi/2))
for u in(-.18,.18):
    cx=X+u;cz=Z+.12
    lathe('steel',cx,cz,Y+.31,[(.036,0),(.05,.004),(.052,.02),(.052,.05),(.044,.066)],32)
    lathe('steel',cx,cz,Y+.268,[(.012,0),(.03,.006),(.038,.014),(.039,.042)],32)
    tube('steel',[(cx,Y+.292,cz+.03),(cx,Y+.290,cz+.085)],.008,10);tube('black',[(cx,Y+.290,cz+.08),(cx,Y+.283,cz+.19)],.0145,14)
    for s in(-1,1):tube('steel',[(cx,Y+.272,cz),(cx+s*.012,Y+.262,cz),(cx+s*.012,Y+.245,cz)],.005,8)
    lathe('cup',cx,cz,Y+.073,[(.030,0),(.034,.003),(.0445,.10),(.0465,.102),(.0465,.106),(.0435,.107),(.043,.1),(.041,.085)],32,cap=False);cyl('coffee',cx,cz,.0415,.002,Y+.156,n=32)
for s in(-1,1):
    x=X+s*.325;tube('steel',[(x,Y+.38,Z+.2),(x,Y+.33,Z+.225),(x+s*.012,Y+.12,Z+.235)],.0052,10)
    cyl('black',x,Z+.238,.021,.03,Y+.45,n=20,T=RX(math.pi/2))
# 磨豆機
gx,gz=6.02,5.995
box('black',gx,gz-.01,.19,.23,.02,Y,.006,3);box('matte',gx,gz-.045,.17,.15,.31,Y+.015,.022,4);box('black',gx,gz+.03,.1,.05,.07,Y+.22,.01,3)
tube('steel',[(gx-.03,Y+.17,gz+.02),(gx-.03,Y+.17,gz+.1)],.005,8);tube('steel',[(gx+.03,Y+.17,gz+.02),(gx+.03,Y+.17,gz+.1)],.005,8)
lathe('black',gx,gz-.03,Y+.32,[(.07,0),(.072,.02),(.062,.03)],32);lathe('coffee',gx,gz-.03,Y+.345,[(.055,0),(.105,.1),(.104,.125),(.06,.135)],32)
lathe('glass',gx,gz-.03,Y+.345,[(.06,0),(.113,.105),(.115,.165)],32,bake=False,cap=False);lathe('matte',gx,gz-.03,Y+.507,[(.112,0),(.12,.004),(.12,.02),(.112,.028)],32)
# ───── 三台蛋糕櫃
for x in(7.85,9.35,10.85):
    z=8.37
    box('dark',x,z,1.4,.62,.09,0,.003);box('white',x,z,1.492,.7,.205,.092,.006,3);box('dark',x,z,1.46,.67,.012,.296,0)
    for i in range(3):box('dark',x,z+.349,.9,.004,.007,.135+i*.018,0)
    box('steel',x,z,1.492,.7,.03,1.17,.006,3);box('steel',x,z+.338,1.492,.026,.02,.30,.004)
    for u in(-.738,.738):
        for v in(-.33,.335):box('steel',x+u,z+v,.012,.014,.86,.31,.002)
    for y in(.31,.59,.87):
        box('white',x,z,1.42,.61,.018,y+.005,.003);box('steel',x,z+.31,1.42,.012,.026,y,.003)
    for y in(.575,.855,1.155):box('light',x,z+.285,1.38,.014,.008,y,0)
    box('glass',x,z+.34,1.466,.008,.845,.318,.001,1,bake=False)
    for u in(-.725,.725):box('glass',x+u,z,.006,.64,.85,.315,.001,1,bake=False)
# ───── 吊燈
for x,w in((5.75,2.5),(9.35,4.3)):
    box('black',x,8.35,w,.09,.045,2.58,.004,bake=False);box('warm',x,8.35,w-.04,.05,.012,2.57,0,bake=False)
    for s in(-1,1):cyl('black',x+s*w*.4,8.35,.004,H-2.625,2.625,b=0,n=8,bake=False)
slab('light',4.4,6.6,11.6,6.66,H-.02,H-.005)
# ───── 蛋糕：蛋糕體一層層、鮮奶油抹面起伏、擠花、頂飾
def cake(t,x,z,y):
    L=[];r=.1
    side={0:('choco','cream'),1:('sponge','cream'),2:('sponge','pink')}[t]
    L.append(cyl('plate',x,z,.113,.005,y-.0,n=40,b=.002))
    prof=[];yy=.005;rnd=random.Random(t)
    for k in range(3):
        h=.024;b0=r-.004+rnd.uniform(-.0015,.0015);ob=lathe(side[0],x,z,y+yy,[(b0-.004,0),(b0,.003),(b0+.0008,h*.5),(b0,h-.003),(b0-.004,h)],40);L.append(ob);yy+=h
        if k<2:L.append(lathe(side[1],x,z,y+yy-.001,[(r-.007,0),(r-.001,.002),(r,.005),(r-.001,.008),(r-.007,.01)],40));yy+=.008
    # 頂層淋面，邊緣有垂流
    n=48;bm=bmesh.new();rs=[];rr=random.Random(9+t);ph=[rr.uniform(0,6.28) for _ in range(4)]
    dr=[.010+.012*max(0,math.sin(5*a+ph[0])*.6+math.sin(9*a+ph[1])*.5+math.sin(13*a+ph[2])*.3) for a in np.linspace(0,2*math.pi,n,endpoint=False)]
    glz={0:'cream',1:'glaze',2:'pink'}[t]
    for kind in range(5):
        row=[]
        for i in range(n):
            a=2*math.pi*i/n;R,h=[(r-.002,-dr[i]),(r+.0035,-dr[i]+.002),(r+.003,-.001),(r-.002,.005),(r-.016,.0062)][kind];row.append(bm.verts.new((R*math.cos(a),R*math.sin(a),h)))
        rs.append(row)
    for a,b in zip(rs,rs[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(rs[-1]);bm.transform(Matrix.Translation((x,-z,y+yy)));L.append(put(bm,glz))
    yt=y+yy+.006
    # 八朵擠花
    sw={0:'pink',1:'cream',2:'cream'}[t]
    for q in range(8):
        a=q*math.pi/4;bm=bmesh.new();N=12;rows=[]
        for k,(R,h) in enumerate([(.012,0),(.0165,.004),(.014,.009),(.0125,.011),(.009,.0165),(.0075,.018),(.0015,.026)]):
            rows.append([bm.verts.new(((R*(1+.17*(i%2)))*math.cos(2*math.pi*i/N+k*.32),(R*(1+.17*(i%2)))*math.sin(2*math.pi*i/N+k*.32),h)) for i in range(N)])
        for u,v in zip(rows,rows[1:]):
            for i in range(N):bm.faces.new((u[i],u[(i+1)%N],v[(i+1)%N],v[i]))
        bm.faces.new(rows[-1]);bm.transform(Matrix.Translation((x+.076*math.cos(a),-z+.076*math.sin(a),yt)));L.append(put(bm,sw))
    # 中央頂飾
    if t==0:
        for q in range(3):
            a=q*2.09+.4;T=Matrix.Rotation(a,4,'Z')@Matrix.Rotation(.45,4,'Y');L.append(lathe('berry',x+.018*math.cos(a),z-.018*math.sin(a),yt,[(.004,0),(.0135,.004),(.0165,.012),(.013,.022),(.006,.031),(.001,.034)],16,T))
    else:
        for q in range(5):
            a=q*1.257;T=Matrix.Rotation(a,4,'Z')@Matrix.Rotation(1.2+.25*(q%2),4,'Y');L.append(lathe('choco',x+.004*math.cos(a),z-.004*math.sin(a),yt+.006+.004*(q%2),[(.004,0),(.0055,.002),(.0055,.034),(.004,.036)],10,T))
    return L
cakes=json.load(open(HERE+'/out/cakes.json'));proto={}
for x,y,z,t in sorted(cakes,key=lambda c:abs(c[0]-7.85)+3*abs(c[1]-.615)+(c[2]<8.4)):proto.setdefault(t,(x,y,z))
print('proto',proto)
for t,(x,y,z) in proto.items():
    n0=len(OB);cake(t,x,z,y)
    for o in OB[n0:]:o['cake']=t+1
    src=OB[n0:]
    bpy.ops.object.select_all(action='DESELECT')
    cp=[]
    for o in src:
        c=o.copy();c.data=o.data.copy();S.collection.objects.link(c);c.select_set(True);cp.append(c)
    bpy.context.view_layer.objects.active=cp[0];bpy.ops.object.join();J=bpy.context.view_layer.objects.active
    for a,b,c,q in cakes:
        if q==t and (a,b,c)!=(x,y,z):
            o=bpy.data.objects.new('occ',J.data);o.location=(a-x,-(c-z),b-y);o['bake']=False;S.collection.objects.link(o)
    bpy.data.objects.remove(J)
# ───── 天光與陽光
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True
bg=next(n for n in W.node_tree.nodes if n.type=='BACKGROUND') if any(n.type=='BACKGROUND' for n in W.node_tree.nodes) else None
bg.inputs[0].default_value=(.93,.965,1,1);bg.inputs[1].default_value=3.0
su=bpy.data.lights.new('sun','SUN');su.energy=5;su.angle=math.radians(1.2);su.color=(1,.95,.87);so=bpy.data.objects.new('sun',su);S.collection.objects.link(so)
sc0=0;so.rotation_euler=Vector((-.45,-1.0,.98)).to_track_quat('Z','Y').to_euler()
# ───── 玻璃不擋光
for o in list(OB):
    if o['m']=='glass':o.hide_render=True
# ───── 合併要烘的、展 UV
B=[o for o in OB if o['bake']]
for o in B:
    me=o.data;k=me.attributes.new('cake','INT','FACE');k.data.foreach_set('value',[o.get('cake',0)]*len(me.polygons))
bpy.ops.object.select_all(action='DESELECT')
for o in B:o.select_set(True)
bpy.context.view_layer.objects.active=B[0];bpy.ops.object.join();J=bpy.context.view_layer.objects.active;J.name='BAKE'
wn=J.modifiers.new('wn','WEIGHTED_NORMAL');wn.keep_sharp=True;wn.weight=60
J.data.set_sharp_from_angle(angle=math.radians(50));bpy.ops.object.modifier_apply(modifier='wn')
J.data.uv_layers.new(name='LM');J.data.uv_layers.active=J.data.uv_layers['LM']
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0,area_weight=0,scale_to_bounds=False)
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
# 蛋糕與咖啡機要更細，地牆可粗一點
me=J.data;uv=np.zeros(len(me.loops)*2,'f');me.uv_layers['LM'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
pm=np.array([p.material_index for p in me.polygons]);names=[m.name for m in me.materials];ls=np.array([p.loop_start for p in me.polygons]);lt=np.array([p.loop_total for p in me.polygons]);ck=np.zeros(len(me.polygons),'i');me.attributes['cake'].data.foreach_get('value',ck)
sc=np.ones(len(me.polygons));sc[ck>0]=1.9
for n,v in(('wall',.55),('menu',.1),('light',.1),('warm',.1),('dark',.5)):
    if n in names:sc[(pm==names.index(n))&(ck==0)]=v
uv*=np.repeat(sc,lt)[:,None];me.uv_layers['LM'].data.foreach_set('uv',uv.ravel())
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=False,scale=True,margin_method='FRACTION',margin=.0016,shape_method='AABB')
bpy.ops.object.mode_set(mode='OBJECT')
print('faces',len(me.polygons),'tris',int((lt-2).sum()),names)
bpy.ops.wm.save_as_mainfile(filepath=HERE+'/out/counter.blend')
