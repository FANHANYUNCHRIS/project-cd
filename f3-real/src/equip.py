@contextmanager
def moving():
    i=len(OB)
    yield
    for o in OB[i:]:o['group']='door'

def loft(m,rings):
    bm=bmesh.new()
    rows=[[bm.verts.new((p[0],-p[1],p[2])) for p in ring] for ring in rings]
    for a,b in zip(rows,rows[1:]):
        for i in range(len(a)):bm.faces.new((a[i-1],a[i],b[i],b[i-1]))
    for row in (rows[0],rows[-1]):bm.faces.new(row)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    return put(bm,m)

def rounded(m,w,d,r,profile,n=6):
    def ring(y,inset):
        for k,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for a in np.linspace(k*Q,(k+1)*Q,n+1):
                yield (sx*(w/2-r)+(r-inset)*math.cos(a),sz*(d/2-r)+(r-inset)*math.sin(a),y)
    return loft(m,[ring(y,i) for y,i in profile])


B=box
L=lathe
T=tube
def disc(x,z,y,r,h,m='steel',n=24,t=None):
    return L(m,x,z,y,[(r,0),(r,h)],n,t)
def feet(x,z,w,d,h):
    for i in [-1,1]:
        for j in [-1,1]:
            L('black',x+i*w/2,z+j*d/2,0,[(.044,0),(.046,.012),(.031,.022),(.03,h)],16)
def hopper(x,z,y,r,h):
    L('steel',x,z,y,[(r*.35,0),(r*.35,.045),(r-.006,h-.035),(r,h-.03),(r,h),(r-.012,h),(r-.012,h-.031),(r*.32,.048)],48)
    disc(x,z,y+.048,r*.32,.002,'dark')
@item('01','烘豆機')
def roaster():
    with place(7.85,12.15):
        feet(0,0,1,1.24,.05)
        B('matte',0,0,1.3,1.5,.14,.04,.012,3,R=.16)
        body=B('black',0,-.32,1.08,.78,1.22,.18,.125,8)
        cut(body,0,.27,.86,.79,.17,.665,.12)
        disc(.035,.069,1.157,.028,.102,t=RX(Q))
        cyl('black',.035,.171,.033,.125,1.157,n=20,T=RX(Q))
        B('black',.24,.078,.3,.028,.235,.967,.011)
        B('screen',.24,.096,.28,.01,.21,.98)
        for y in [.88,1.19]:
            B('steel',-.466,.051,.043,.038,.094,y,.006)
            cyl('steel',-.466,.073,.014,.08,y+.007,n=16)
        # Subtract a cavity with a larger pipe recess to retain a 12 mm wall.
        funnel=L('steel',0,-.32,1.4,[(.1295,0),(.1295,.045),(.364,.445),(.37,.45),(.37,.48)],64)
        cavity=L('steel',0,-.32,1.4,[(.1184,.048),(.358,.449),(.358,.51)],64)
        for o,r in [(funnel,.12),(cavity,.132)]:
            cut(o,-.3,-.32,2*r,2*r,1.39,.55,r-.001)
        OB.remove(cavity)
        mod=funnel.modifiers.new('Hollow','BOOLEAN')
        mod.object=cavity
        mod.operation='DIFFERENCE'
        mod.solver='EXACT'
        bpy.context.view_layer.objects.active=funnel
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cavity,do_unlink=True)
        disc(0,-.32,1.448,.1184,.002,'dark')
        disc(-.3,-.32,1.396,.124,.029)
        for side in [-1,1]:
            B('dark',side*.541,-.32,.004,.46,.71,.415,.001)
            B('black',side*.544,-.32,.004,.45,.70,.420,.001)
            for j in range(9):
                B('matte',side*.548,-.32,.008,.34,.017,.805+j*.03,.002,2)
            B('steel',side*.548,-.154,.006,.019,.084,.555,.001)
        # Discharge throat and folded chute below the rotating bed.
        B('dark',0,.706,.224,.032,.134,.514,.006)
        B('steel',0,.771,.228,.144,.012,.507,.003,rot=RX(.20))
        for side in [-1,1]:
            B('steel',side*.11,.771,.009,.144,.071,.515,.002,rot=RX(.20))
        L('steel',0,.30,.18,[(.38,0),(.408,.018),(.41,.525),(.416,.531),(.416,.57),(.395,.57),(.39,.52)],64)
        plate=disc(0,.3,.718,.39,.018,'steel',64)
        drill=bmesh.new()
        for j in range(1,7):
            for a in np.arange(6*j)*math.pi/(3*j):
                bmesh.ops.create_cone(drill,cap_ends=True,segments=8,radius1=.011,radius2=.011,depth=.04,matrix=Matrix.Translation((.054*j*math.sin(a),-.3-.054*j*math.cos(a),.727)))
        tool=put(drill,'steel')
        OB.remove(tool)
        mod=plate.modifiers.new('Perforate','BOOLEAN')
        mod.object=tool
        mod.operation='DIFFERENCE'
        mod.solver='EXACT'
        bpy.context.view_layer.objects.active=plate
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(tool,do_unlink=True)
        assert len(plate.data.vertices)>2000
        disc(0,.3,.736,.045,.046)
@item('02','集塵筒與煙管')
def dust():
    L('steel',6.05,13.775,0,[(.35,0),(.38,.03),(.38,1.81),(.37,1.84),(.31,1.85)],64)
    for y in [.1,.54,1.73]:cyl('steel',6.05,13.775,.388,.034,y,n=56)
    disc(5.85,13.775,1.85,.095,2.5,n=32)
    for y in [1.86,2.9,4.29]:disc(5.85,13.775,y,.108,.044)
    pts=[(7.55,1.35,11.83)]
    for a in np.linspace(0,Q,12):pts.append((7.35+.2*math.cos(a),2.5+.2*math.sin(a),11.83))
    for a in np.linspace(0,Q,12):pts.append((6.25-.2*math.sin(a),2.7,12.03-.2*math.cos(a)))
    for a in np.linspace(0,Q,12):pts.append((6.05,2.5+.2*math.cos(a),13.575+.2*math.sin(a)))
    pts.append((6.05,1.8,13.775))
    loft('steel',[[(x+.11*(u[0]*math.cos(a)+v[0]*math.sin(a)),z+.11*(u[1]*math.cos(a)+v[1]*math.sin(a)),y+.11*(u[2]*math.cos(a)+v[2]*math.sin(a))) for a in np.arange(32)*math.pi/16] for (x,y,z),u,v in pipe_axes(pts)])
    for y in [1.94,2.43]:disc(7.55,11.83,y,.123,.04)
    for z in [12.06,12.86,13.48]:disc(6.05,z,2.7,.123,.04,t=RX(Q))
    for x in [6.31,7.25]:disc(x,11.83,2.7,.123,.04,t=Matrix.Rotation(Q,4,'Y'))
    for y in [1.86,2.44]:disc(6.05,13.775,y,.123,.04)
def pipe_axes(pts):
    u=Vector((1,0,0))
    for i,p in enumerate(pts):
        t=Vector((np.array(pts[min(i+1,len(pts)-1)])-pts[max(i-1,0)])[[0,2,1]]).normalized()
        v=t.cross(u).normalized()
        u=v.cross(t)
        yield p,u,v

def rack(x,z,w,d,levels):
    for s in [-1,1]:
        for t in [-1,1]:
            u,v=x+s*(w/2-.024),z+t*(d/2-.024)
            B('steel',u,v,.036,.036,2,0,.003,1)
            disc(u,v,0,.022,.022,n=10)
    for y in levels:
        B('white',x,z,w,d,.04,y-.04,.003)
        for s in [-1,1]:B('steel',x+s*(w/2-.024),z,.021,d-.08,.018,y-.058,.002,1)
def scale(x,z):
    B('grey',x,z,.43,.38,.09,.9,.012,3,R=.03)
    cyl('steel',x,z,.165,.036,.99,n=48)
    B('black',x,z+.19,.26,.018,.065,.913)
    B('screen',x,z+.201,.21,.008,.048,.922)
def wheel(x,z,r):
    disc(x,z-r*.68,r,r,r*1.36,'black',16,RX(Q))
    disc(x,z-r*.75,r,r*.52,r*1.5,'steel',12,RX(Q))
    B('steel',x,z,r*1.42,r*1.6,r*.52,r*1.65,.003,1)
    B('steel',x+r,z,r,r*.72,.009,r*1.53,.002,1)
@item('03','挑豆與包裝')
def sorting():
    for z in [8.32,9.03]:
        L('steel',5.9,z,.065,[(.266,0),(.284,.02),(.319,.68),(.321,.735),(.304,.735),(.29,.28),(.259,.025)],48)

        for s in [-1,1]:
            B('dark',5.9+s*.32,z,.023,.054,.09,.697)
            B('steel',5.9+s*.33,z,.015,.042,.056,.716)
            for t in [-1,1]:wheel(5.9+s*.172,z+t*.172,.032)
    with place(5.9,10.2,0,-Q):cabinet(0,0,1.4,.7,.9,0,3)
    B('dark',5.9,10.2,.49,1.15,.15,.9,.015)
    B('steel',5.9,10.45,.414,.56,.006,1.046)
    hopper(5.9,9.87,1.112,.24,.388)
    for side in [-1,1]:B('steel',5.9+side*.228,9.87,.016,.034,.363,1.05)
    cabinet(7.9,9.5,1.2,1.6,.9,.24,2)
    scale(7.9,9.09)
    for y in [.9,1.002]:B('black',7.9,9.85,.64,.12,.048,y,.01,3)
    B('steel',7.9,9.85,.59,.025,.027,.948)
    B('black',7.62,9.85,.062,.11,.08,.94)
    B('steel',7.9,9.85,.59,.024,.012,.99)
    for z,d in [(9.45,1.7),(11.35,1.9)]:rack(9.925,z,.65,d,[.28,.7,1.12,1.54])
def vents(x,z,y,w,n):
    for i in range(n):B('dark',x,z,w,.009,.009,y+.019*i,.001,1)
@item('04','四層烤箱')
def oven():
    with place(15.04,12.45,0,-Q):
        B('dark',0,0,1.63,.95,.14,0,.009)
        B('steel',0,0,1.7,1,1.81,.14,.023,4)
        for i in range(4):
            h=.23+.41*i
            B('black',0,.52,1.53,.04,.365,h,.009,3)
            B('steel',.1,.542,1.215,.013,.26,h+.025)
            B('screen',.1,.55,1.17,.018,.22,h+.045,.008)
            B('black',-.63,.548,.161,.018,.31,h+.022)
            B('screen',-.63,.56,.127,.008,.12,h+.16)
            disc(-.63,.55,h+.096,.036,.028,n=32,t=RX(Q))
            T('steel',[(-.49,h+.308,.536),(-.49,h+.308,.581),(.69,h+.308,.581),(.69,h+.308,.536)],.017,16)
            for s in [-1,1]:B('steel',.1+s*.44,.539,.095,.025,.022,h+.008)
        vents(0,.502,1.809,1.35,6)
        B('steel',0,.06,1.88,1.15,.23,2.18,.016,3)
        B('dark',0,.06,1.77,1.04,.025,2.155)
        for i in range(22):B('steel',0,-.402+i*.044,1.61,.023,.012,2.145,.002,1)
        B('steel',0,-.08,.74,.5,1.94,2.41,.012)
        for y in [2.41,3.37,4.31]:B('steel',0,-.08,.758,.518,.04,y)
@item('05','攪拌機')
def mixer():
    with place(14.99,10.15):
        B('grey',.11,0,.84,.82,.14,0,.02,4,R=.1)
        B('white',.41,0,.2,.56,1.22,.14,.044,5)
        B('white',.13,0,.75,.55,.24,1.23,.043,5,R=.08)
        B('dark',.13,0,.749,.549,.009,1.32,.002,R=.08)
        L('steel',0,0,.14,[(.19,0),(.19,.047),(.232,.09),(.26,.16),(.314,.54),(.325,.56),(.325,.59),(.307,.59),(.30,.55),(.286,.53),(.265,.525)],56)
        cyl('steel',0,0,.13,.014,1.216,n=40)
        for h,r in [(.738,.316),(.968,.277)]:
            L('steel',0,0,h,[(r,-.008),(r,.008),(r-.012,.008),(r-.012,-.008),(r,-.008)],48,cap=False)
            seal_ring(OB[-1])
        for a in np.arange(24)*math.pi/12:
            T('steel',[(r*math.cos(a),h,r*math.sin(a)) for r,h in [(.31,.738),(.271,.968)]],.004,8)
        T('black',[(.4,.9,.26),(.4,.9,.33),(.22,1.09,.33),(.22,1.09,.41)],.017)
        B('screen',.28,.278,.17,.012,.084,1.354)
def seal_ring(o):
    bm=bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(o.data)
    bm.free()


def cupboard(w,d,h,cold=False,proof=False):
    if cold:feet(0,0,w-.16,d-.15,.1)
    else:B('dark',0,0,w-.07,d-.09,.09)
    B('grey',0,-.013,w-.02,d-.04,h-.09,.09,.012,3)
    f=d/2
    B('dark',0,f-.031,w-.028,.013,h-.117,.096)
    B('white',0,f-.014,w-.035,.028,h-.125,.09,.008,3)
    for y in [.855,1.045]:B('black',w*.36 if proof else w*.3,f+.012,.024,.032,.018,y)
    B('black',w*.36 if proof else w*.3,f+.026,.024,.024,.21,.85,.006)
    for i in range(3):B('steel',0,f+.006,w*.5,.012,.012,h-.15-i*.045,.003)
    if cold:
        B('black',0,f+.006,.32,.015,.095,h-.119)
        B('screen',0,f+.015,.24,.008,.068,h-.105)
        for y in [.22,h-.4]:B('steel',-.5*w+.024,f,.032,.018,.092,y)
    if proof:
        B('black',0,f+.009,.451,.019,.944,.328,.009)
        B('screen',0,f+.019,.43,.002,.92,.34)
@item('06','發酵箱與直立冷藏櫃')
def cold():
    for z,w,h in [(8.4,.9,2.05),(11.025,.75,1.72)]:
        with place(15.1,z,0,-Q):cupboard(w,.9,h,True,h<2)
def wet(x,z,w,d,basins,h=.9,a=0):
    start=len(OB)
    deep=len(basins)==3
    depth=.17 if deep else .149
    cabinet(0,0,w,d,h,0,max(1,round(w/.52)))
    # 布林切削在櫃體本地座標完成
    for u,v,s,ang in basins:
        for o in OB[start+1:start+4]:cut(o,u,v,.46*s,.34*s,h-(depth+.021)*s,(depth+.101)*s,.046*s)
        with place(u,v,h):
            i=len(OB)
            bowl=box('steel',0,0,.48,.36,depth+.041,-depth-.016,.004,R=.054)
            cut(bowl,0,0,.438,.297,-depth,.22,.041)
            disc(0,.02,-depth,.038,.004)
            disc(0,.02,.004-depth,.027,.002,'dark')
            for j in range(7):B('steel',0,.002+j*.006,.035,.002,.002,.006-depth,0)
            disc(0,ang*.15,.018,.023,.036)
            tip=(1.181-h)/s if z==10.3 else .091 if z==8.225 else .184
            T('steel',[(0,.024,ang*.15),(0,tip+.056,ang*.15),(0,tip+.056,0),(0,tip+.006,0)],.016,16)
            disc(0,0,tip,.013,.009,'dark')
            for o in OB[i:]:o.matrix_world=Matrix.Scale(s,4)@o.matrix_world
    for o in OB[start:]:o.matrix_world=Matrix.Translation((x,-z,0))@Matrix.Rotation(a,4,'Z')@o.matrix_world
def soap(x,z,a):
    with place(x,z,.9,a):
        cyl('white',-.11,0,.035,.116,0,.033,n=16)
        disc(-.11,0,.116,.014,.032,'black')
        B('black',-.11,.012,.02,.046,.012,.148)
        B('white',.045,0,.2,.1,.11,0,.008)
        B('dark',.045,0,.12,.022,.003,.11)
        B('cream',.045,0,.09,.006,.047,.112)
@item('07','工作島、秤料檯與水槽')
def prep():
    cabinet(15.1,9.275,.9,.75,.9,0,2)
    scale(15.1,9.275)
    cabinet(10.8,8.975,.7,2.05,.9,0,2)
    top=B('steel',12.85,10.2,.9,2.4,.05,.85,.007,3,R=.28)
    cut(top,12.85,10.2,.651,1.651,.89,.02,.006)
    B('white',12.85,10.2,.87,2.37,.22,.63,.006,R=.28)
    B('steel',12.85,10.2,.86,2.34,.033,.22,.004,R=.25)
    B('steel',12.85,10.2,.034,2.27,.377,.253,.003)
    B('dark',12.85,10.2,.81,2.31,.09,0,.003,R=.24)
    B('cream',12.85,10.2,.65,1.65,.01,.89,.001,R=.006)
    disc(12.85,11.02,.9,.19,.0175,'steel',48)
    for x in [12.433,13.267]:
        B('steel',x,10.2,.026,1.81,.024,.253)
        for z in [9.32,11.08]:B('steel',x,z,.031,.031,.85,0,.006)
    wet(10.8,10.3,.5,.7,[(0,0,.85,-1)],a=Q)
    soap(10.55,10.3,Q)
    wet(10.8,11.675,2.15,.7,[(11.675-z,.05,1.24,-1) for z in [10.94,11.61,12.28]],a=Q)
    for j in range(4):B('steel',10.48+j*.036,11.675,.017,2.04,.02,.9)
@item('08','冷卻車與長凳')
def carts():
    for z in [13.175,13.875]:
        with place(10.8,z):
            for s in [-1,1]:
                for t in [-1,1]:
                    wheel(s*.28,t*.26,.042)
                    B('steel',s*.28,t*.26,.03,.03,1.62,.09,.005)
                B('steel',s*.28,0,.03,.52,.03,1.68)
                B('steel',0,s*.26,.56,.03,.03,.096)
            for j in range(10):
                y=.14+.165*j
                B('steel',0,0,.526,.55,.004,y,.001,1)
                if z==13.175:B('steel',0,0,.514,.538,.023,y+.004,.002)
                for s in [-1,1]:
                    B('steel',s*.26,0,.006,.55,.023,y+.004,.001,1)
                    B('steel',0,s*.272,.516,.006,.023,y+.004,.001,1)
                    B('steel',s*.268,0,.064,.51,.009,y-.009,.002,1)
    B('dark',12.9,13.975,1.9,.35,.09,0,.006,R=.1)
    B('white',12.9,13.975,2,.45,.35,.09,.012,3,R=.15)


@item('09','成品冷藏櫃')
def display_case():
    B('dark',11.77,5.925,2.12,.55,.1)
    B('white',11.77,5.66,2.12,.05,1.9,.1)
    B('steel',11.77,5.925,2.13,.6,.16,1.9,.009)
    for x in [10.725,11.42,12.115,12.815]:B('steel',x,5.925,.03,.58,1.8,.1)
    for y in [.1,.5,.94,1.38]:B('white',11.77,5.93,2.08,.5,.04,y)
    for i in range(4):
        with place(10.9825+i*.525,6.215,.12):
            B('glass',0,0,.488,.012,1.74,.02,.001)
            frame(.521,1.78,.023,.019)
            x=.218*(-1 if i%2 else 1)
            T('black',[(x,.83,.006),(x,.83,.039),(x,1.13,.039),(x,1.13,.006)],.01,10)
    vents(11.77,6.226,1.922,1.96,7)
@item('10','儲物、更衣、走道與分類桶')
def storage():
    for p in spots:
        name=p['name']
        with place(p['x'],p['z'],p['h'],p['angle']):
            if name.startswith('櫃') and p['z']<7 and not(p['z']<3):cupboard(*map(float,name[1:].split(',')))
            if name=='分類桶':bin_unit()
    rack(11.475,1.675,.35,2.45,[.2,.65,1.1,1.55])
    rack(12.43,.65,1.46,.42,[.2,.58,.96,1.34,1.72])
    rack(10.325,.65,1.38,.42,[.2,.58,.96,1.34,1.72])
    rack(8.65,5.875,1.3,.49,[.28,.72,1.16,1.6])
    wet(10.25,4.9,1.3,.44,[(-.3,0,1,1),(.3,0,1,1)])
    wet(6.1,5.875,1,.49,[(0,0,1,-1)])
    wet(9.925,8.225,.55,.65,[(0,0,1,-1)],a=-Q)
    soap(10.18,8.225,-Q)
@item('11','浴廁')
def bath():
    # 馬桶靠管道牆，左邊淋浴，洗手台掛在管道牆上（擁有者 2026-12-31：浴室廁所合成一間）
    with place(-.05):toilet(False)
    wet(8.915,2.13,.45,.45,[(0,0,.84,-1)],.8,-Q)
    B('mirror',9.143,2.13,.01,.43,.71,1.08)
    with place(-1.02):
        B('grey',8.6,.975,1,1.05,.045,0,.008)
        cyl('steel',8.6,.55,.024,2.12,.045)
        T('steel',[(8.6,2.11,.55),(8.6,2.145,.55),(8.6,2.145,.83),(8.6,2.12,.83)],.02)
        cyl('steel',8.6,.83,.125,.04,2.085,n=40)
        for y in [.33,1.92]:disc(8.6,.4,y,.032,.15,t=RX(Q))
        disc(8.6,.54,1.04,.042,.085,t=RX(Q))
        B('steel',8.6,.632,.026,.024,.11,1.025)
        disc(8.6,1.3,.045,.05,.012,'dark')
        for i in range(-3,4):B('steel',8.6+i*.011,1.3,.006,.07,.002,.057,0)
    B('glass',8.115,.97,.012,1.1,1.95,.02,.001)
    for y in [.01,1.97]:B('steel',8.115,.97,.022,1.1,.022,y,.002,1)


def arc(m,z,r,t,a,h,y,n):
    loft(m,[[(u*math.sin(k),z-u*math.cos(k),v) for u,v in [(r,y),(r+t,y),(r+t,y+h),(r,y+h)]] for k in np.linspace(-a,a,n+1)])
def task_chair():
    start=len(OB)
    for i in range(5):
        with place(0,0,0,.3+i*math.pi*.4):
            T('steel',[(0,.09,0),(0,.075,.27)],.02,10)
            for u in [-.02,.02]:disc(u-.011,.27,.03,.03,.022,'black',12,Matrix.Rotation(Q,4,'Y'))
            disc(0,.27,.036,.016,.051,n=10)
    disc(0,0,.08,.03,.34,n=20)
    disc(0,0,.09,.043,.16,'black',16)
    with place(0,.01):rounded('black',.48,.46,.12,[(.41,.02),(.42,0),(.454,0),(.467,.014),(.47,.052)],5)
    B('steel',0,-.24,.06,.03,.69,.4,.006)
    arc('dark',.12,.33,.012,.68,.46,.55,24)
    for a in np.linspace(-.61,.61,19):
        B('black',.33*math.sin(a),.12-.33*math.cos(a),.003,.004,.421,.57,0)
    for y in [.55,.987]:arc('black',.12,.342,.018,.68,.023,y,20)
    arc('steel',.12,.36,.012,.5,.07,.62,18)
    for s in [-1,1]:
        T('steel',[(0,.68,-.237),(s*.222,.68,-.158)],.012,8)
        B('black',s*.217,-.151,.022,.026,.46,.55,.004,1)
        B('steel',s*.28,-.02,.025,.05,.2,.44,.003,1)
        B('steel',s*.247,-.02,.087,.05,.022,.431,.002,1)
        B('black',s*.28,.02,.07,.25,.025,.64,.007,2,R=.03,rs=4)
    B('dark',0,-.225,.26,.05,.13,1.09,.019,4)
    print('chair',sum(len(o.data.loops)-2*len(o.data.polygons) for o in OB[start:]))
@item('12','辦公桌椅、電腦與列印區')
def office():
    with place(3.3,8.35):task_chair()
    with place(3.3,9.05,0,2*Q):
        B('white',0,0,1.6,.74,.035,.71,.006,3,R=.07)
        for x in [-.6,.6]:
            B('steel',x,0,.07,.62,.03,0,.007)
            B('steel',x,0,.09,.06,.385,.03)
            B('steel',x,0,.078,.052,.295,.415)
        B('steel',0,-.02,1.14,.05,.05,.62)
        B('dark',0,-.3,1,.1,.08,.55)
        B('black',.58,.35,.12,.03,.012,.7)
        B('dark',0,.17,.86,.34,.006,.746,.001,R=.04)
        arc('black',.62,.86,.03,.5,.37,.93,48)
        arc('screen',.62,.848,.012,.485,.34,.945,48)
        B('steel',0,-.3,.06,.03,.36,.746)
        B('steel',0,-.25,.3,.2,.012,.746,.002,R=.03)
        B('steel',-.06,.17,.42,.13,.012,.752,.002,R=.02)
        for j in range(5):
            for i in range(15):
                if j==0 and 4<i<10 and i!=7:continue
                B('white',-.242+.026*i,.212-j*.021,.154 if j==0 and i==7 else .024,.019,.005,.764,.001,1)
        B('white',.28,.17,.15,.12,.01,.752,.002,R=.02)
        B('dark',.58,.06,.1,.1,.012,.746,.002,R=.045)
        B('black',.58,.06,.075,.15,.009,.758,.002,R=.012)
        B('steel',-.6,-.05,.03,.2,.12,.746)
        B('steel',-.6,-.05,.3,.21,.014,.866)
        B('steel',-.6,-.17,.3,.012,.2,.88)
        B('screen',-.6,-.161,.28,.006,.18,.888)
        B('dark',-.6,-.09,.26,.09,.003,.88)
        B('grey',-.6,.005,.09,.063,.002,.88)
        T('steel',[(-.73,.881,-.17),(-.47,.881,-.17)],.016)
    with place(5.08,8.9,0,Q):cabinet(0,0,1.5,.4,.72,0,4)
    B('steel',5.08,8.9,.42,1.52,.02,.72)
    for z in [8.53,9.27]:B('dark',4.876,z,.006,.02,.5,.12)
    B('white',5.08,8.55,.34,.42,.17,.74,.009,R=.05)
    B('white',5.08,8.55,.34,.42,.029,.911,.006,R=.05)
    B('screen',4.905,8.55,.01,.14,.05,.84)
    B('dark',4.909,8.55,.005,.285,.027,.78)
    for i,m in enumerate(['grey','white','dark','white','grey']):
        h=.24-.02*(i%3)
        B(m,5.1,9.1+i*.05,.2,.04,h,.74)
        B('cream',5.11,9.1+i*.05,.18,.032,h,.741,.001)
def pillow(x,z,w,d,h,y,r,m='grey',a=0):
    with place(x,z,y,a):
        rounded(m,w,d,r,[(0,r*.72),(.04*h,r*.33),(.18*h,r*.1),(.46*h,0),(.7*h,.002),(.9*h,r*.18),(.98*h,r*.54),(h,r*.94)],8)
@item('13','沙發、圓几、落地燈與茶水檯')
def lounge():
    wet(.75,8.65,2.5,.6,[(.8,0,1,-1)],a=Q)
    cyl('steel',.75,8.65,.17,.42,.9,n=48)
    cyl('black',.75,8.65,.18,.04,1.32,n=48)
    T('steel',[(.91,1.04,8.65),(.976,1.04,8.65),(.976,1.005,8.65)],.012)
    B('steel',1.06,9.32,.024,.85,.71,.11)
    cyl('steel',2.72,11.2,.14,.02,0,n=40)
    disc(2.72,11.2,.02,.012,1.6)
    for x,z,w,d in [(4.1,11.35,2.4,.9),(4.85,12.96,.9,2.28)]:
        feet(x,z,w-.26,d-.26,.05)
        B('dark',x,z,w,d,.28,.04,.018,4,R=.15)
    pillow(4.1,11.01,2.38,.2,.49,.32,.085)
    pillow(5.19,12.61,.2,2.96,.49,.32,.085)
    for x in [3.35,4.05]:pillow(x,11.46,.68,.65,.14,.32,.07)
    for z in [12.3,12.95,13.6]:pillow(4.75,z,.65,.63,.14,.32,.07)
    for x,z,a in [(3.12,11.24,.12),(5.02,13.75,-1.45)]:pillow(x,z,.4,.12,.36,.47,.05,'white',a)
    cyl('dark',3.5,12.75,.27,.035,0,n=48)
    disc(3.5,12.75,.035,.036,.36)
    cyl('grey',3.5,12.75,.45,.04,.395,n=64)


def stairs():
    box('floor',1.025,1.75,1.25,2.7,.18,4.7*10/24-.18,.003)
    rise=4.7/24

    for start,direction,base,z in ((5.4,-1,0,1.025),(1.65,1,10*rise,2.475)):
        n=10 if direction<0 else 14
        def edge(i):return i*.375 if direction<0 else min(i,2)*.28+max(0,i-2)*3.19/12
        for i in range(n):
            run=edge(i+1)-edge(i)
            x=start+direction*(edge(i)+run/2)
            h=base+(i+1)*rise
            box('wall',x,z,run,1.25,rise+.03,h-rise-.06,.002,1)
            box('floor',x,z,run,1.25,.03,h-.03,.003)
            for offset in (.026,.043):
                box('dark',x-direction*(run/2-offset),z,.009,1.12,.002,h,0)
        for v in (z-.575,z+.575):
            tube('steel',[(start+direction*edge(i),base+.9+i*rise,v) for i in ([0,2,n] if direction>0 else [0,n])],.026,20)
            for i in [int(j*n/4+.5) for j in range(5)]:
                x=start+direction*edge(i)
                y=base+rise*i
                cyl('steel',x,v,.018,.9,y,n=16)
                cyl('steel',x,v,.041,.009,y,n=16)
                cyl('steel',x,v,.024,.021,y+.008,n=12)


tile=part('def tile_floor()', "@item('11'")
tile=tile.replace('15.45,2.6)','15.45,2.7),(.48,3.44,2.42,5.2)').replace('13.55,2.6,','13.55,2.7,').replace('(0,3.1,16,16)','(0,3.1,16,3.44),(0,3.44,.48,5.2),(2.42,3.44,16,5.2),(0,5.2,16,16)')
tile=tile.replace('def pieces(x,z,u,v):','def clip_one(x,z,u,v,wells):')
tile=tile.replace('    # 2 mm',"""    def pieces(x,z,u,v):
        parts=[(x,z,u,v)]
        for well in wells:
            parts=[q for p in parts for q in clip_one(*p,[well]) if q[2]>q[0] and q[3]>q[1]]
        return parts
    # 2 mm""")
tile=tile.replace('(13.55,2.7,15.45,3.1)','(13.55,2.7,15.45,2.95),(13.55,2.95,15.45,3.1)')
exec(tile)


@item('14','充電座、消防、樓梯、電梯、門窗與樓板')
def building():
    for p in spots:
        if p['name']=='滅火器':
            with place(p['x'],p['z'],0,p['angle']):extinguisher()
    for x,z in [(13.295,5.975),(15.255,4.775)]:
        B('dark',x,z,.55,.55,.035,0,.005,R=.07)
        cyl('steel',x,z,.12,.015,.035,n=36)
        disc(x,z,.05,.093,.001,'grey')
    B('steel',15.56,4.775,.06,.46,.46,0,.011)
    mark=len(OB)
    stairs()
    for guest in [True,False]:lift(guest)
    for x,z,w in [(8.25,3.225,1),(10.25,3.225,.9),(12.225,3.225,.95),(14.15,5.375,1)]:
        with place(x,z):sliding(w,2.3,'white',1)
    for x,w in [(6.25,.9)]:
        with place(x,3.225):hinged(w)
    with place(5.45,6.85,0,Q):sliding(1,2.3,'glass',1)
    for x,w in [(7,1.2),(12.6,1.4)]:
        with place(x,7.8):sliding(w,2.3,'glass',2)
    B('steel',14.5,2.65,1.9,.1,.35,-.35,0)
    B('steel',1.45,5.15,1.94,.1,.35,-.35,0)
    tile_floor()
    wall_run(.4,15.6,0,.4,[(.8,5.3,0,H),(7.45,13,2.7,3.5)])
    pane(3.05,.012,4.5,0,H)
    box('wall',3.05,.095,4.5,.19,.06,-.06,0)
    box('glass',3.05,.132,4.5,.024,.29,-.35,0)
    box('frost',10.225,.132,5.55,.024,.8,2.7,0)
    with place(10.225,.132,2.7):frame(5.55,.8)
    for a,b in [(8.65,9.8),(10.85,13)]:box('dark',(a+b)/2,.28,b-a,.24,.8,2.7,0)
    for l,p in [(0,.012),(15.6,15.988)]:
        wall_run(0,16,l,l+.4,[(3.5,4.85,0,H),*([(5.035,5.065,0,2.465)] if not l else []),(6,13.05,2.8 if l else .9,3.8)],Q)
        if not l:B('wall',.07,5.05,.14,.03,2.465,0,0)
        box('wall',l+.095,4.175,.19,1.35,.06,-.06,0)
        box('glass',p,4.175,.024,1.35,.29,-.35,0)
        pane(p,4.175,1.35,0,H,Q)
        pane(p,9.525,7.05,2.8 if l else .9,3.8,Q)
        box('wall',l+.26 if l==0 else 15.74,9.85,.12,.4,H,0,.002)
    for x in (5.65,10.35):
        cyl('wall',x,14.44,.25,H,0,n=48)
        box('wall',11.3 if x>8 else x,5.38,.5,.46,H,0,.002)
    for x in (.47,15.53):
        for z in (5.4,14.6):box('wall',x,z,.14,.5,H,0,.003)

    for a,b in [(.4,5.43),(5.87,10.13),(10.57,15.6)]:pane((a+b)/2,14.45,b-a,0,H,d=.03)
    for a,b in [(6.8,7.05),(9.15,9.6),(11.05,11.25),(13.2,13.4)]:wall_run(.4,3.1,a,b,(),Q)
    wall_run(3.35,5.3,2.5,2.7,[(5.035,5.065,0,2.465)],Q)
    wall_run(.4,15.6,3.1,3.35,[(a,b,0,2.3) for a,b in [(5.8,6.7),(7.75,8.75)]]+[(9.6,11.05,0,3.95),(11.25,13.2,0,3.95),(13.95,15.05,0,2.3)])
    wall_run(.4,2.7,5.3,5.6,[(.9,2,0,2.3)])
    wall_run(4.2,15.6,5.15,5.6,[(7.05,11,2.14,3.95),(11.6,13.2,2.14,3.95),(13.65,14.65,0,2.3)])
    def partition(x,z,w,y,t,a=0,d=.04):
        with place(x,z,y,a):
            box('glass',0,0,w-.036,d,t-y-.036,.018,0)
            frame(w,t-y,d+.014,.018)
    # 倉庫、儲藏間前面是玻璃牆，走道牆上半段是高窗：前面看得到庫存和交接。都是隔間，不受力；柱子留在原位
    for a,b,y in [(9.6,9.8,0),(9.8,10.7,2.33),(10.7,11.05,0),(11.25,11.75,0),(11.75,12.7,2.33),(12.7,13.2,0)]:partition((a+b)/2,3.29,b-a,y,3.95,d=.02)
    for a,b in [(7.05,9.02),(9.02,11),(11.6,13.2)]:partition((a+b)/2,5.375,b-a,2.14,3.95)
    for a,b in [(5.6,6.35),(6.35,7.35),(7.35,14.32)]:partition(5.45,(a+b)/2,b-a,2.3 if a==6.35 else 0,H,Q,.04)
    for a,b in [(5.47,6.4),(6.4,7.6),(7.6,11.9),(11.9,13.3),(13.3,15.6)]:partition((a+b)/2,7.8,b-a,2.3 if a in [6.4,11.9] else 0,H,d=.04)
    partition(10.35,11.015,6.39,0,H,Q,.04)
    for o in OB[mark:]:o['structure']=True
