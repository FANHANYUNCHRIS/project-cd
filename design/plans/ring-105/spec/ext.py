# 三層樓立體示意：平面座標 x 右 y 前（跟 plan.py 一樣）→ Blender x-8, 8-y
import bpy, math, sys
from mathutils import Vector
S=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
out,which=sys.argv[-2],sys.argv[-1];N=which.endswith('n')
def mat(n,c,r=.5,e=0,m=0,glass=0):
    k=bpy.data.materials.new(n);k.use_nodes=True;b=next(x for x in k.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    if e:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=e
    if glass:
        t=k.node_tree;tr=t.nodes.new('ShaderNodeBsdfTransparent');gl=t.nodes.new('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.02;mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.08
        tr.inputs[0].default_value=(.94,.98,.99,1);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(gl.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],next(x for x in t.nodes if x.type=='OUTPUT_MATERIAL').inputs[0])
    return k
W=mat('w',(.86,.87,.88),.4);F=mat('f',(.5,.51,.53),.25);K=mat('k',(.015,.015,.018),.45);ST=mat('s',(.62,.63,.65),.28,m=1);G=mat('g',(.5,.51,.54));GL=mat('gl',(1,1,1),glass=1)
LC=mat('lc',(.86,.94,1),e=9 if N else 4);LW=mat('lw',(1,.93,.84),e=5 if N else 3);LD=mat('ld',(1,.96,.9),e=4 if N else (2.4 if which=='e' else 1.5))
GRS=mat('gr',(.2,.36,.14),.9);TR=mat('tr',(.09,.24,.09),.9);PV=mat('pv',(.6,.61,.63),.7);BR=mat('br',(.5,.24,.09));CR=mat('cr',(.9,.82,.7));SK=mat('sk',(.7,.47,.35));SM=mat('sm',(.2,.2,.22))
import bmesh
from mathutils import Matrix
def add(bm,m,smooth=0):
    me=bpy.data.meshes.new('m');bm.to_mesh(me);bm.free();me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('m',me);S.collection.objects.link(o);return o
CK=mat('ck',(.62,.4,.2));PKG=mat('pkg',(.93,.72,.77));CYG=mat('cyg',(.2,.68,.7))
def box(x0,y0,x1,y1,z0,z1,m,bev=0):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation(((x0+x1)/2-8,8-(y0+y1)/2,(z0+z1)/2))@Matrix.Diagonal((x1-x0,y1-y0,z1-z0,1)))
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,(x1-x0)*.45,(y1-y0)*.45,(z1-z0)*.45),segments=4,profile=.5,affect='EDGES')
    add(bm,m)
def cyl(x,y,r,z0,z1,m):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=40 if r>.1 else 16,radius1=r,radius2=r,depth=z1-z0,matrix=Matrix.Translation((x-8,8-y,(z0+z1)/2)));o=add(bm,m)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
def ball(x,y,z,r,m,s=(1,1,1)):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=r,matrix=Matrix.Translation((x-8,8-y,z))@Matrix.Diagonal((*s,1)));add(bm,m,1)
def pill(x0,y0,x1,y1,z0,z1,m):
    r=min(x1-x0,y1-y0)/2;P=[]
    for cx,cy,q in((x1-r,y1-r,0),(x0+r,y1-r,1),(x0+r,y0+r,2),(x1-r,y0+r,3)):
        P+=[(cx+r*math.cos((q+i/12)*math.pi/2)-8,8-(cy+r*math.sin((q+i/12)*math.pi/2))) for i in range(13)]
    bm=bmesh.new();A=[bm.verts.new((x,y,z0)) for x,y in P];B=[bm.verts.new((x,y,z1)) for x,y in P];n=len(P)
    bm.faces.new(A);bm.faces.new(B)
    for i in range(n): bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);o=add(bm,m)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4 and abs(p.normal.z)<.5
def man(x,y,z,c=K,sit=0):
    h=.45 if sit else .85
    if not sit: box(x-.13,y-.09,x+.13,y+.09,z,z+h,SM,.05)
    else: box(x-.15,y-.1,x+.15,y+.42,z+h,z+h+.14,SM,.05);box(x-.14,y+.3,x+.14,y+.42,z+.02,z+h+.05,SM,.04)
    box(x-.18,y-.12,x+.18,y+.12,z+h,z+h+.56,c,.1);ball(x,y,z+h+.74,.13,SK);ball(x,y-.03,z+h+.79,.14,K)
def quad(v,m):
    me=bpy.data.meshes.new('q');me.from_pydata([(a-8,8-b,c) for a,b,c in v],[],[(0,1,2,3)]);o=bpy.data.objects.new('q',me);S.collection.objects.link(o);o.data.materials.append(m)
Z=[0,5.5,10.2,14.9]
# 外殼
def wallx(x0,x1,wins):
    # 側牆：依窗切塊
    ys=sorted({0,15.6,*[a for w in wins for a in w[:2]]})
    for a,b in zip(ys,ys[1:]):
        c=0
        for w in sorted([w for w in wins if w[0]<=a and w[1]>=b],key=lambda w:w[2]):
            box(x0,a,x1,b,c,w[2],W);c=w[3]
        box(x0,a,x1,b,c,16,W)
    for w in wins: xm=(x0+x1)/2;box(xm-.02,w[0],xm+.02,w[1],w[2],w[3],GL)
wallx(0,.4,[(12.7,14.2,4.2,4.9),(6.8,12.8,6.4,9.4),(8.3,14.2,10.9,14.1)]);wallx(15.6,16,[(12.7,14.2,4.2,4.9),(6.8,12.8,6.4,9.4),(8.3,14.2,13.4,14.1)])
box(.4,0,15.6,.4,0,16,W);box(.4,.4,15.6,15.3,14.9,15.15,W)
# 正面斜切框＋燈
o_=(.0,.0,16.,16.);
for p in (((0,16,0),(0,16,16),(.4,16,15.6),(.4,16,0)),): pass
a,b,c,d,y1,y0=.35,15.65,.8,15.2,16,15.5   # 外緣內側、內緣
box(0,15.6,.35,16,0,16,W);box(15.65,15.6,16,16,0,16,W);box(.35,15.6,15.65,16,15.65,16,W)
quad([(a,y1,0),(c,y0,0),(c,y0,15.2),(a,y1,15.65)],W);quad([(b,y1,0),(b,y1,15.65),(d,y0,15.2),(d,y0,0)],W);quad([(a,y1,15.65),(c,y0,15.2),(d,y0,15.2),(b,y1,15.65)],W)
box(.4,15.44,.8,15.5,0,15.6,W);box(15.2,15.44,15.6,15.5,0,15.6,W);box(.4,15.2,15.6,15.5,15.0,15.6,W)
box(.8,15.46,.84,15.5,0,15.2,LC);box(15.16,15.46,15.2,15.5,0,15.2,LC);box(.8,15.46,15.2,15.5,15.16,15.2,LC)
# 樓板
box(-1.5,-1.5,17.5,19,-.12,0,PV);box(.4,.4,15.6,14.5,0,.01,F)
box(.4,6.1,15.6,15.95,5.15,5.5,W);box(.4,6.1,15.6,14.55,9.85,10.2,W)
for z in(5.12,9.82,14.87):  # 發光天花
    e=13.0 if z>9 and z<10 else 14.0
    for q in((1.6,7.0,14.4,e),): box(q[0],q[1],q[2],q[3],z-.02,z+.02,LD)
# 玻璃＋細框
for z0,z1,g in((0,5.15,14.45),(5.5,9.85,13.25),(10.2,14.9,14.45)):
    box(.4,g-.015,15.6,g+.015,z0,z1,GL)
    for v in(3.2,5.65,10.35,12.8): box(v-.02,g-.05,v+.02,g+.05,z0,z1,K)
    box(.4,g-.05,15.6,g+.05,z1-.05,z1,K);box(.4,g-.05,15.6,g+.05,z0,z0+.04,K)
box(6.7,14.38,6.76,14.52,0,3.6,K);box(9.24,14.38,9.3,14.52,0,3.6,K);box(6.7,14.38,9.3,14.52,3.55,3.62,K);box(7.98,14.4,8.02,14.5,0,3.55,K)
box(.42,15.86,15.58,15.89,5.5,6.6,GL);box(.42,15.85,15.58,15.9,6.58,6.61,ST)
# 後牆
for i in range(3):
    t=Z[i+1]-.05;box(.4,6.0,2.7,6.2,Z[i]+(2.8 if i==0 else 0),t,W);box(4.2,6.0,15.6,6.2,Z[i],t,W);box(2.7,6.0,4.2,6.2,Z[i]+2.8,t,W)
    box(.4,3.1,7,3.3,Z[i],t,W);box(2.5,3.3,2.7,6,Z[i],t,W);box(4.2,4.6,4.4,6,Z[i],t,W);box(2.7,3.3,4.2,6,Z[i]+2.8,Z[i]+2.85,LD);box(.4,3.1,7,6,Z[i]-.01,Z[i]+.005,F)
    box(2.66,6.19,2.7,6.23,Z[i],Z[i]+2.84,K);box(4.2,6.19,4.24,6.23,Z[i],Z[i]+2.84,K);box(2.66,6.19,4.24,6.23,Z[i]+2.8,Z[i]+2.84,K)
box(.4,6.12,2.7,6.15,0,2.8,GL);box(.42,3.3,2.5,3.35,0,2.8,W);box(.4,3.3,2.7,6,2.78,2.82,LD);box(.4,3.3,2.7,6,-.01,.02,F);box(.88,6.17,.91,6.21,0,2.4,ST);box(1.99,6.17,2.02,6.21,0,2.4,ST);box(1.44,6.18,1.455,6.2,0,2.4,K);box(.88,6.17,2.02,6.21,2.4,2.44,ST);box(.4,6.17,2.66,6.21,2.76,2.8,K);box(.55,3.45,2.35,5.85,2.5,2.56,LW);box(.55,3.45,2.35,5.85,.02,.05,G);box(.6,3.5,.66,5.8,.9,.95,ST);box(2.12,6.19,2.2,6.22,1.0,1.2,K)
box(14.0,6.19,15.55,6.22,0,2.8,G);[box(14.0,6.2,15.55,6.5,q,q+.025,ST) for q in(.5,.95,1.4,1.85)];box(14.0,6.21,15.55,6.24,2.3,2.33,LW);[box(14.1+.2*k,6.26,14.25+.2*k,6.44,q+.025,q+.3,(K,W,CR)[k%3]) for k in range(7) for q in(.5,.95,1.4,1.85)]
# 1樓吧台後方：一條細不鏽鋼飾條和內凹光槽
box(4.3,6.19,11.75,6.215,2.86,2.9,ST);box(4.3,6.2,9.6,6.24,1.86,1.89,LW)
def sp(x,y,z,e):
    l=bpy.data.lights.new('s','SPOT');l.energy=e;l.color=(1,.85,.68);l.spot_size=.9;l.spot_blend=.6;o=bpy.data.objects.new('s',l);S.collection.objects.link(o);o.location=(x-8,8-y,z)
for x in(6.4,7.4,8.5,9.6): sp(x,8.5,4.9,130)
for x in(.9,15.1):
    for y in(9.5,10.7,11.9): sp(x,y,4.9,110 if x>8 else 45)
for x in(3.2,5.7,10.3,12.8): sp(x,12.2,4.9,160)
for x in(6.3,8,9.7): sp(x,10.4,9.7,70)
for x in(5.65,10.35):
    for z0,z1 in((0,5.2),(5.5,9.9),(10.2,14.9)): cyl(x,14.5,.08,z0,z1,K)
# 標誌（自家名字）
bpy.ops.object.text_add(location=(10.9-8,8-14.40-.09,2.0),rotation=(math.pi/2,0,0));t=bpy.context.object;t.data.body='Project.CD';t.data.size=.3;t.data.extrude=.012;t.data.materials.append(ST);box(10.75,14.42,12.65,14.47,1.85,2.4,W)
# 1F
box(11.8,6.18,13.3,6.215,0,2.8,W)
for v in(11.79,13.3): box(v,6.19,v+.012,6.225,0,2.8,K)
box(4.3,6.2,10.6,6.9,.0,.88,W,.03);box(4.28,6.2,10.62,6.93,.88,.92,ST);box(10.75,6.18,11.7,6.21,0,2.1,F)
box(9.8,6.3,10.5,6.8,.92,1.35,ST,.03);cyl(7.5,6.5,.12,.92,1.25,GL);cyl(7.85,6.5,.12,.92,1.2,ST);box(6.5,6.3,6.75,6.7,.92,1.45,K,.03);box(5.4,6.25,6.25,6.8,.92,1.42,ST,.08);box(5.5,6.55,6.15,6.82,1.05,1.12,K)
box(4.7,6.2,9.5,6.45,1.9,1.94,ST);[cyl(4.95+.33*i,6.33,.05,1.94,2.06,W) for i in range(13)]
pill(4.4,8.12,11.6,8.85,0,.12,LW);pill(4.25,8.0,11.75,8.97,.15,.95,ST);pill(4.2,7.95,11.8,9.02,.95,1.02,W)
box(6.05,8.1,9.95,8.9,1.02,1.45,GL);box(6.05,8.1,9.95,8.9,1.45,1.465,W)
for i in range(9):
    x=6.35+.41*i
    for y in(8.33,8.67): cyl(x,y,.13,1.02,1.13,(W,CR,PKG,SM,W)[(i+(y>8.5)*2)%5]);cyl(x,y,.1,1.13,1.14,(PKG,W,W,CR,CR)[(i+(y>8.5)*2)%5]);ball(x,y,1.165,.03,(K,BR)[i%2])
box(10.8,8.2,11.15,8.4,1.02,1.32,K,.02);[cyl(4.8+.25*i,8.5,.05,1.02,1.17,W) for i in range(3)]
def bread(x,y,z,k,long=0):
    if k==0: ball(x,y,z+.06,.12,BR,(.8,1.3,.6))
    elif k==1: ball(x,y,z+.07,.11,CR,(1,1,.75))
    elif k==2: box(x-.09,y-.15,x+.09,y+.15,z,z+.16,CK,.05)
    else: ball(x,y,z+.05,.2,CK,(.35,1.0,.3))
def pack(x,y,z,k,h=.26,w=.085):
    m=(K,W,CR,K,PKG,W)[k%6];box(x-w,y-w,x+w,y+w,z,z+h,m,.015);box(x-w*.6,y-w-.003,x+w*.6,y+w+.003,z+h*.35,z+h*.65,W if m is K else K)
Zs=(.28,.7,1.12,1.54)
for x0,x1 in((.45,1.05),(14.95,15.55)):
    box(x0,9.4,x1,12.5,0,.26,W,.02);bk=(x0,x0+.03) if x0<8 else (x1-.03,x1);box(bk[0],9.4,bk[1],12.5,.26,2.0,W);box(x0,9.4,x1,12.5,1.97,2.0,W);box(x0,9.38,x1,9.4,0,2.0,W);box(x0,12.5,x1,12.52,0,2.0,W)
    for z in Zs: box(x0,9.4,x1,12.5,z-.02,z,ST);box(x0+.02,9.42,x1-.02,12.48,z+.385,z+.395,LW)
    xm=(x0+x1)/2
    for r,z in enumerate(Zs):
        if x0>8:
            for i in range(9):
                bread(xm-.13,9.6+.335*i,z,(r+i//3)%4);bread(xm+.13,9.6+.335*i,z,(r+i//3)%4)
        else:
            for i in range(14):
                for d in(-.13,.1): pack(xm+d,9.56+.22*i,z,r+i//3,.27)
for x,R in((3.2,0),(12.8,1)):
    pill(x-.62,11.2,x+.62,13.2,.08,.45,W);pill(x-.56,11.26,x+.56,13.14,0,.08,LW);pill(x-.4,11.42,x+.4,12.98,.45,.82,W);pill(x-.2,11.62,x+.2,12.78,.82,1.15,W)
    for i in range(9):
        y=11.52+.17*i
        for sx in(-1,1):
            if R: cyl(x+sx*.51,y,.07,.45,.6,(CK,CR,PKG)[i%3]);cyl(x+sx*.51,y,.072,.6,.62,K)
            else: box(x+sx*.51-.08,y-.08,x+sx*.51+.08,y+.08,.45,.55,(K,W,CYG)[i%3],.01)
        if 0<i<8:
            for sx in(-1,1):
                if R: pack(x+sx*.3,y,.82,i,.2,.07)
                else: box(x+sx*.3-.07,y-.08,x+sx*.3+.07,y+.08,.82,.98,(W,K,PKG)[i%3],.01)
        if 1<i<7: (cyl(x,y,.075,1.15,1.33,(CR,CK)[i%2]) if R else box(x-.1,y-.08,x+.1,y+.08,1.15,1.35,(K,W)[i%2],.01))
for x in(5.7,10.3):
    cyl(x,12.2,.58,.08,.42,W);cyl(x,12.2,.53,0,.08,LW);cyl(x,12.2,.37,.42,.75,W)
    for i in range(10):
        an=i*math.pi/5;q,y=x+.47*math.cos(an),12.2+.47*math.sin(an)
        if x>8: bread(q,y,.42,i%3 if i%3<2 else 0)
        else: pack(q,y,.42,i,.24,.07)
    for i in range(5):
        an=i*math.pi*.4;q,y=x+.21*math.cos(an),12.2+.21*math.sin(an)
        if x>8: bread(q,y,.75,1)
        else: pack(q,y,.75,i+1,.27,.08)
man(5.9,7.45,0,W);man(10.7,7.5,0,K);man(10.9,9.6,0);man(5.0,9.6,0,W);man(1.5,7.6,0,K);man(14.2,11.2,0,G);man(1.8,12.0,0,W);man(11.55,12.8,0,K);man(12.4,9.5,0,W);man(13.4,9.4,0,G)
for x in(.5,15.0):
    for k in range(5): box(x,12.66,x+.5,13.02,.5+.05*k,.53+.05*k,(W,ST)[k%2],.01)
    box(x+.03,12.69,x+.47,12.99,0,.5,W,.01)
# 2F
z=5.5
for i in range(3): box(4.45,6.2+.75*i,8.45,6.95+.75*i,z,z+(1.2,.8,.4)[i],W,.03);[box(4.65+.8*j,6.3+.75*i,5.1+.8*j,6.75+.75*i,z+(1.2,.8,.4)[i],z+(1.27,.87,.47)[i],K if (i+j)%3 else G,.03) for j in range(5)]
for i in range(8): box(8.45,6.2+.28*i,9.4,6.48+.28*i,z,z+1.2-.15*i,W);box(8.45,6.47+.28*i,9.4,6.485+.28*i,z+1.16-.15*i,z+1.18-.15*i,LW)
box(4.42,6.2,4.45,8.45,z,z+2.1,GL)
pill(5.2,10.1,10.8,10.8,z+.70,z+.76,W);pill(6,10.25,10,10.5,z,z+.7,ST)
for j in range(6):
    for y in(9.83,11.07): cyl(5.75+.9*j,y,.17,z+.42,z+.47,K);cyl(5.75+.9*j,y,.025,z,z+.42,ST)
box(5.2,12.75,10.8,13.12,z+.72,z+.76,W,.01);[box(x,12.85,x+.05,13.05,z,z+.72,ST) for x in(5.4,8,10.5)]
for j in range(8): cyl(5.55+.7*j,12.5,.17,z+.42,z+.47,G);cyl(5.55+.7*j,12.5,.025,z,z+.42,ST)
for j in range(4):
    for x in(1.45,14.55):
        y=7.4+1.35*j;cyl(x,y,.32,z+.70,z+.73,W);cyl(x,y,.03,z,z+.7,ST)
        for s in(-1,1): box(x+s*.6-.2,y-.2,x+s*.6+.2,y+.2,z+.1,z+.45,G,.06);box(x+s*.77-.03,y-.2,x+s*.77+.03,y+.2,z+.4,z+.8,G,.03)
for a,b,n in((.5,3.1,2),(5,11,4),(12.9,15.5,2)):
    pill(a,13.35,b,13.88,z+.1,z+.45,W)
    for q in((6.5,8,9.5) if n==4 else (a+.65,a+1.95)): cyl(q,14.15,.2,z+.55,z+.58,W);cyl(q,14.15,.025,z,z+.55,ST)
box(12.3,6.18,13.3,6.23,z+.9,z+1.6,ST);box(10.75,6.18,11.7,6.21,z,z+2.1,F)
for q in((5.65,7.25,z+.42,W,1),(7.25,6.5,z+.82,K,1),(6.45,8.0,z+.02,G,1),(5.75,9.8,z,K,1),(8.45,11.1,z,W,1),(.9,8.75,z,K,1),(2.0,8.75,z,W,1),(15.1,10.1,z,K,1),(6.4,13.55,z,W,1),(9.6,13.55,z,K,1),(1.7,13.55,z,K,1),(12.4,9,z,K,0)): man(*q)
# 送餐機器人
box(11.0,8.7,11.5,9.2,z+.05,z+1.1,W,.08);box(11.05,9.19,11.45,9.21,z+.8,z+1.0,K)
# 3F
z=10.2
box(.4,8.03,15.6,8.07,z,z+4.65,GL);box(4.44,8.1,4.48,14.4,z,z+4.65,GL);box(8.84,8.1,8.88,14.4,z,z+4.65,GL)
for v in(.4,4.46,8.86,15.56): box(v-.02,8.02,v+.02,8.08,z,z+4.65,K)
pill(.6,11.2,1.5,14.1,z+.1,z+.42,G);pill(.6,13.2,3.6,14.1,z+.1,z+.42,G);box(.55,11.5,.8,13.9,z+.4,z+.8,G,.1);cyl(2.45,12.2,.5,z+.3,z+.35,W);cyl(2.45,12.2,.12,z,z+.3,ST)
box(.5,8.3,1.1,10.6,z,z+.95,W,.04);cyl(2.6,9.9,.5,z+.7,z+.74,W);cyl(2.6,9.9,.05,z,z+.7,ST);[cyl(2.6+a,9.9+b,.18,z,z+.45,G) for a,b in((-.72,0),(.72,0),(0,-.72),(0,.72))]
cyl(3.95,14.0,.18,z,z+.35,W);ball(3.95,14,z+.75,.35,TR)
cyl(7.6,9.5,.45,z+.5,z+1.3,K);box(7.2,9.1,8.0,9.9,z,z+.6,ST,.05);cyl(7.6,10.25,.38,z+.55,z+.65,ST);cyl(7.6,9.5,.07,z+1.3,z+4.6,ST);cyl(7.6,9.5,.7,z+2.5,z+2.7,W)
pill(5.9,11.2,7.1,13.6,z+.1,z+.9,W);box(4.6,8.6,5.15,14.2,z,z+.9,W,.04);[cyl(4.87,9+.55*i,.18,z+.9,z+1.3,ST) for i in range(4)];box(8.15,10.8,8.72,14.2,z,z+.9,W,.04)
for x,m in((9.75,ST),(12.15,ST)): pill(x+.1,9.7,x+.9,13.3,z+.05,z+.85,W);pill(x,9.6,x+1,13.4,z+.85,z+.9,m)
[cyl(10.25,10.1+.4*i,.13,z+.9,z+1.02,W if i%2 else CR) for i in range(8)]
box(14.65,8.3,15.55,9.9,z,z+2.0,ST,.03);[box(14.63,8.4,14.66,9.8,z+a,z+a+.35,K) for a in(.5,1.0,1.5)];box(14.5,8.2,15.55,10,z+2.3,z+2.6,ST,.03)
box(14.75,10,15.55,10.8,z,z+1.9,ST,.03);cyl(15.1,11.3,.32,z+.5,z+1.0,ST);box(15.3,11.1,15.5,11.5,z,z+1.5,ST,.04);box(14.95,11.8,15.55,14.2,z,z+.9,ST,.03)
man(11.4,10.6,z,W);man(9.4,12,z,W);man(6.4,10.7,z,K);man(1.1,12.4,z,K,1);man(2.6,9.0,z,W,1)
# 周圍
box(-60,-60,76,90,-.3,-.13,GRS);box(5.2,16,10.8,60,-.13,-.1,PV)
import random;random.seed(3)
for i in range(46):
    a=random.uniform(0,math.pi*2);R=random.uniform(24,42);x,y=8+R*math.cos(a),8+R*math.sin(a)
    if y>12 and abs(x-8)<24: continue
    r=random.uniform(1.6,2.8);cyl(x,y,.18,-.1,2.2,SM);ball(x,y,2+r,r,TR,(1,1,1.15))
for x in(1.4,10.9): box(x,16.6,x+3.7,17.4,0,.45,W,.04);box(x+.1,16.7,x+3.6,17.3,.4,.7,TR,.1)
for q in((7.4,19,-.1,K),(8.4,21,-.1,W),(12.2,19.5,-.1,G)): man(*q)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND')
bg.inputs[0].default_value=(.045,.075,.16,1) if N else (.62,.78,1,1);bg.inputs[1].default_value=.55 if N else .95
bpy.ops.object.light_add(type='SUN',rotation=(math.radians(52),0,math.radians(32)));u=bpy.context.object;u.data.energy=.05 if N else 3.2;u.data.angle=.03
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(cam);S.camera=cam
V={'e':((19,-36,7),(.3,0,7.2),36),'en':((-15,-38,3.2),(0,0,7.2),37),'f1':((0,-6.2,1.9),(0,1.5,1.35),17),'f5':((3.6,-4.6,1.8),(-3.6,1.4,1.3),19),'f8':((-1.2,-6.1,2.3),(5.4,-1.0,.9),18),'f9':((1.2,-6.1,2.3),(-5.4,-1.0,.9),18),'f7':((-6.6,1.0,2.0),(2.6,-6.0,1.7),17),'f6':((-3.4,-4.6,1.8),(3.8,1.0,1.2),19),'f2':((4.9,-4.9,7.6),(-2.2,1.6,6.2),17),'f3':((-3.9,-.4,12.0),(-5.6,-5.2,10.9),18),'f4':((6.0,-5.9,12.3),(1.8,-1.2,10.9),18)}
p,t,l=V[which];cam.location=p;cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();cam.data.lens=l
S.render.engine='CYCLES';S.cycles.samples=32;S.cycles.use_denoising=True;S.cycles.transparent_max_bounces=16
pr=bpy.context.preferences.addons['cycles'].preferences
for ty in('OPTIX','CUDA'):
    try: pr.compute_device_type=ty;pr.get_devices();[setattr(d,'use',True) for d in pr.devices];S.cycles.device='GPU';break
    except Exception: pass
S.view_settings.view_transform='AgX';S.view_settings.look=next((i for i in ('AgX - Medium High Contrast','AgX - High Contrast') if i in [e.identifier for e in S.view_settings.bl_rna.properties['look'].enum_items] or 1));S.view_settings.exposure=.3 if N else (-.05 if which=='e' else -.75);S.render.resolution_x,S.render.resolution_y=1600,1000;S.render.filepath=out;import time;print('BUILT',time.process_time(),S.cycles.device,flush=True);bpy.ops.render.render(write_still=True)
