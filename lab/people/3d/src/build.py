# 用 Blender 背景執行：blender --background --factory-startup --python src/build.py
# 單位：1 = 平面版 100 像素，全身高 6.25；最後縮成公尺。x 右（畫面右）、-y 前、z 上（Blender 慣例）
import bpy,math,os,sys
import numpy as np
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
def spline(xs,ys):
    from bisect import bisect_right
    xs=np.array(xs,float);ys=np.array(ys,float);d=np.diff(ys)/np.diff(xs);m=np.zeros(len(xs));m[0],m[-1]=d[0],d[-1]
    for i in range(1,len(xs)-1): m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    def f(x):
        x=min(max(x,xs[0]),xs[-1]);i=min(max(bisect_right(xs,x)-1,0),len(xs)-2);h=xs[i+1]-xs[i];t=(x-xs[i])/h
        return (2*t**3-3*t*t+1)*ys[i]+(t**3-2*t*t+t)*h*m[i]+(-2*t**3+3*t*t)*ys[i+1]+(t**3-t*t)*h*m[i+1]
    return f
MATS={}
def mat(n):
    if n not in MATS: MATS[n]=bpy.data.materials.new(n)
    return MATS[n]
def mesh(name,V,F,uv=None,mats=('skin',),mi=None):
    """V 頂點（x 右、y 前、z 上）；uv 逐頂點"""
    me=bpy.data.meshes.new(name);me.from_pydata([(x,-y,z) for x,y,z in V],[],[tuple(reversed(f)) for f in F]);me.update()
    for m in mats: me.materials.append(mat(m))
    if uv is not None:
        l=me.uv_layers.new(name='uv')
        for i,lp in enumerate(me.loops): l.data[i].uv=uv[lp.vertex_index]
    for i,p in enumerate(me.polygons):
        p.use_smooth=True
        if mi: p.material_index=mi[i]
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
def grid(nu,nv,fn,wrap=False):
    V=[fn(i/(nu if wrap else nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)];F=[]
    for j in range(nv-1):
        for i in range(nu if wrap else nu-1):
            a=j*nu+i;b=j*nu+(i+1)%nu;F.append((a,b,b+nu,a+nu))
    return V,F
# ───────── 頭 ─────────
Z=[4.30,4.325,4.38,4.47,4.58,4.72,4.88,5.05,5.30,5.60,5.85,6.02,6.12]
hw=spline(Z,[.02,.20,.345,.475,.575,.655,.690,.705,.735,.70,.55,.33,.02])
fr=spline(Z,[.40,.555,.635,.672,.692,.712,.708,.728,.775,.72,.54,.31,.02])
bk=spline(Z,[-.30,-.20,-.06,.12,.30,.46,.60,.70,.77,.72,.55,.32,.02])
def head(u,v):
    z=4.30+(6.12-4.30)*(1-math.cos(math.pi*v))/2;a=2*math.pi*u;c,s=math.cos(a),math.sin(a);n=2.25 if s>0 else 2
    k=(abs(c)**n+abs(s)**n)**(-1/n);w=hw(z);x=w*k*c;y=(fr(z) if s>0 else bk(z))*k*s
    if s>0:
        y+=.080*math.exp(-(x/.07)**2)*math.exp(-((z-4.715)/(.06 if z<4.715 else .15))**2)      # 鼻子
        y+=.022*math.exp(-(x/.12)**2-((z-4.535)/.05)**2)-.030*math.exp(-((abs(x)-.33)/.17)**2-((z-4.90)/.13)**2)   # 嘴唇、眼窩
    z+=.42*max(0,(.42-y)/1.0)**1.25*max(0,min(1,(4.95-z)/.55))      # 下巴線往耳後上收
    return x,y,z
V,F=grid(96,72,head,True);F+=[tuple(range(95,-1,-1)),tuple(range(71*96,72*96))]
mi=[0 if np.mean([V[k][1] for k in f])>.02 else 1 for f in F]
mesh('head',V,F,[((x+.85)/1.7,(z-4.2)/1.7) for x,y,z in V],('face','skin'),mi)
# 耳朵：扁橢圓碗，外緣厚、中間凹
for sd in (-1,1):
    def ear(u,v,sd=sd):
        a=2*math.pi*u;r=math.sin(math.pi*v*.98+.03);d=-math.cos(math.pi*v)
        py=.125*r*math.cos(a)*(1.05 if math.sin(a)>0 else .8);pz=.175*r*math.sin(a);out=.05*d+(.055*math.exp(-((r-.8)/.25)**2)-.05*math.exp(-(r/.5)**2) if d>0 else 0)
        return sd*(.70+out-.35*py*.9),-.06+py-.12*pz*0,4.82+pz
    V,F=grid(24,16,ear,True);mesh('ear'+'LR'[sd>0],V,F if sd>0 else [f[::-1] for f in F],[(0,0)]*len(V),('skin',))
# 脖子
nz=spline([3.9,4.1,4.35,4.75],[.30,.215,.19,.21])
V,F=grid(32,10,lambda u,v:(nz(3.9+.85*v)*math.cos(6.28319*u),-.10+nz(3.9+.85*v)*.95*math.sin(6.28319*u),3.9+.85*v),True);mesh('neck',V,F,[(0,0)]*len(V),('skin',))
# ───────── 頭髮 ─────────
CZ=5.36;RX,RY,RZ=.85,.92,.89;POLE=(0,.30)
W=spline([1.9,2.5,3.2,3.8,4.3,4.8,5.36],[1.12,1.16,1.03,.90,.83,.835,RX])
FF=spline([3.0,3.8,4.4,4.9,5.12,5.36],[.80,.78,.74,.83,.89,RY])
BB=spline([1.9,2.5,3.2,3.8,4.3,4.8,5.36],[1.22,1.26,1.18,1.06,.95,.90,RY])
def surf(th,s):
    """th 角度（90=正前），s 0=髮旋 1=頭最寬處 之後往下每 1 = 1 單位"""
    a=math.radians(th);c,sn=math.cos(a),math.sin(a)
    if s<=1:
        g=math.sin(s*math.pi/2);x=POLE[0]*(1-g)+RX*c*g;y=POLE[1]*(1-g)+RY*sn*g
        return np.array([x,y,CZ+RZ*math.sqrt(max(0,1-(x/RX)**2-(y/RY)**2))])
    z=CZ-(s-1);return np.array([W(z)*c,(FF(z) if sn>0 else BB(z))*sn,z])
def normal(th,s):
    e=1e-3;s=max(s,.004);p=surf(th,s);t=surf(th,s+e)-p;q=surf(th+.5,s)-surf(th-.5,s);n=np.cross(q,t);n=n/(np.linalg.norm(n)+1e-12)
    if n[2]<0 and s<.9: n=-n
    if s>=.9 and np.dot(n[:2],p[:2])<0: n=-n
    return n
import random;rng=random.Random(3);seed=[0]
def lock(name,path,width,s0,s1,thick=.05,lift=.0,tip='point',nu=9,nv=40,pw=1.0,curl=0,tl=.5,group='hair',sh=0):
    """一撮頭髮貼著頭髮外形長：path 每段的角度、width 每段的半寬（角度）"""
    pf=path if callable(path) else spline(np.linspace(0,1,len(path)),path);wf=spline(np.linspace(0,1,len(width)),width);seed[0]+=1;uo=(seed[0]*.137)%1
    V=[];uv=[]
    for j in range(nv):
        t=j/(nv-1);t=t**pw;s=s0+(s1-s0)*t
        if tip=='point': e=1 if t<1-tl else max(.0,1-((t-1+tl)/tl)**1.9)**.8
        else: e=1 if t<.93 else 1-.16*((t-.93)/.07)**2
        for i in range(nu):
            u=-1+2*i/(nu-1);th=pf(t)+u*wf(t)*e
            ss=s-(.045*(1-e)*0 if tip=='point' else (.022*abs(u)**4*max(0,(t-.6)/.4)))
            p=surf(th,ss);n=normal(th,ss);b=thick*min(1,.35+t*6)*(1-abs(u)**2.4)*(e if tip=='point' else 1)
            V.append(p+n*(lift*min(1,.15+s*2)+b+curl*max(0,t-.5)**2));uv.append((uo+(u+1)*wf(t)*e/360*1.15,1-(s+sh+.05*u*u)/4.4))
        for i in range(nu-2,0,-1):
            u=-1+2*i/(nu-1);th=pf(t)+u*wf(t)*e;ss=s-(0 if tip=='point' else .022*abs(u)**4*max(0,(t-.6)/.4))
            p=surf(th,ss);n=normal(th,ss);V.append(p+n*(lift*min(1,.15+s*2)-.022+curl*max(0,t-.5)**2));uv.append((uo,1-s/4.4))
    m=2*nu-2;F=[]
    for j in range(nv-1):
        for i in range(m): a=j*m+i;b=j*m+(i+1)%m;F.append((a,b,b+m,a+m))
    F.append(tuple(range(m-1,-1,-1)));F.append(tuple(range((nv-1)*m,nv*m)))
    return mesh(name,V,[f[::-1] for f in F],uv,(group,))
# 底層髮帽：包住頭皮，免得縫裡透出膚色
def cap(u,v):
    th=360*u;fr_=max(0,math.sin(math.radians(th)));s=v*(1.42-.30*fr_-.0*abs(math.cos(math.radians(th))));p=surf(th,s);n=normal(th,s);return p-n*.03
V,F=grid(72,30,cap,True);mesh('hair_cap',V,[f[::-1] for f in F],[(.5,.55)]*len(V),('hairin',))
# 後髮：十一撮，一片接一片
N=11
for i in range(N):
    q=(i/(N-1))*2-1;e=abs(q)**5;sg=1 if q>0 else -1;c0=270+q*84;L=3.18-.42*abs(q)**2+(.10 if i%2 else -.08)
    st=lambda k:k*k*(3-2*k)
    def back(t,c0=c0,q=q,e=e,sg=sg,T=1+L):
        k=t*T;return c0+sg*e*(7-29*st(min(1,max(0,(k-1.34)/.34)))+16*st(min(1,max(0,(k-1.7)/1.5))))-q*6*t      # 前緣蓋過耳朵上方，再收到耳後
    lock(f'hair_back{i}',back,[9.6+2.2*(abs(abs(q)-.8)<.05)]*2+[9.6+1.6*(abs(abs(q)-.8)<.05),9.6,9.6,9.3,8.6],.0,1+L,thick=.06,lift=.062*(i%2),tl=.36,nv=70,sh=rng.uniform(-.03,.03))
# 內層後髮，遮住縫
for i in range(6):
    q=(i/5)*2-1;c0=270+q*66;lock(f'hair_in{i}',[c0]*3,[15]*3,.6,3.55-.2*abs(q),thick=.02,lift=-.07,tl=.3,group='hairin',nv=30)
# 瀏海：七撮齊瀏海
B=[(-46,8.6,1.34),(-31.5,7.8,1.33),(-16,8.6,1.35),(0,8.8,1.335),(15.5,8.0,1.35),(30.5,8.4,1.33),(46,8.6,1.34)]
for i,(c,w,e) in enumerate(B): lock(f'hair_fr{i}',[90-c*.75,90-c*.92,90-c,90-c],[w*.95,w*1.02,w,w*.80],.0,e,thick=.05,lift=.028+.014*(i%2),tip='blunt',nv=30,sh=[.02,-.03,.015,-.01,.03,-.02,.01][i])
# 側邊長髮：耳前垂到胸口
for sd in (-1,1):
    lock(f'hair_side{sd}',[90-sd*58,90-sd*62,90-sd*63,90-sd*58,90-sd*55],[9,9.5,8.2,7,5],.0,2.95,thick=.06,lift=.045,tl=.42,nv=50)
    lock(f'hair_sideb{sd}',[90-sd*71,90-sd*72,90-sd*69],[10,8.5,5],.0,1.46,thick=.045,lift=.02,tl=.45,nv=34)
# 頭頂中分兩撮
    lock(f'hair_top{sd}',[90-sd*14,90-sd*34,90-sd*52,90-sd*60],[7,7.5,6.5,4],.0,1.22,thick=.045,lift=.075,tl=.55,nv=30)
S=1.72/6.25
for o in bpy.data.objects:
    o.scale=(S,S,S)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=bpy.data.objects[0];bpy.ops.object.transform_apply(scale=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'girl.glb'),export_format='GLB',export_yup=True,export_materials='EXPORT')
print('三角面',sum(len(o.data.loop_triangles) or sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects))
