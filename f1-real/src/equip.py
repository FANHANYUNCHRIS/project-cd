"""F1 詳模。沿用 build.py 的幾何工具。所有平面座標為 x,z，垂直為 y。"""
from contextlib import contextmanager
from textwrap import indent
Q=math.pi/2
H=5.15
# 把已核准的連續建模區塊包成可重用的函式。排除環境、吊燈、烘焙。
def approved(name,params,start,end,skip=0):
    body=source.split(start,1)[1].split(end,1)[0].splitlines()[skip:]
    # 原試作只看得到正面。補杯內壁與杯底，豆槽加 3 mm 內壁並封底。
    if name=='backline':
        # 櫃芯須讓出盆體與排水孔的空間。
        body=[line.replace("box('dark',x,z0-.01,w2,.68,.75,.09,0)", """core=box('dark',x,z0-.01,w2,.68,.75,.09,0)
    for sx,scale in ((7.225,.62),(9.9,.75),(10.525,1.3)):
        if abs(x-sx)<.001:cut(core,x,6.03,.44*scale+.016,min(.34*scale,.42)+.016,.733,.13,.038)""") for line in body]
    if name=='espresso':
        body=[line.replace('(.041,.085)],32,cap=False)','(.041,.085),(.031,.006)],32)') for line in body]
        # Align only the service machine with kitchen.js particles.
        body=[line.replace('Y+.156,n=32','Y+(.168 if X==6.55 else .156),n=32')
              .replace('(x+s*.012,Y+.12,Z+.235)','(6.94,1.12,6.2) if X==6.55 and s==1 else (x+s*.012,Y+.12,Z+.235)') for line in body]
    if name=='grinder':
        body=[line.replace('(.115,.165)],32,bake=False,cap=False)', '(.115,.165),(.112,.165),(.11,.106),(.058,.004)],32,bake=False)') for line in body]
    exec('def '+name+'('+params+'):\n'+indent('\n'.join(body),'    '),globals())
exec('def body('+source.split('def body(',1)[1].split('body(5.725',1)[0])
approved('front_counter','','# 取餐托盤：薄邊、內凹、止滑面','# 收銀機',1)
approved('pos_terminal','','# 收銀機','# 員工矮門',1)
approved('gate','','# 員工矮門','# ───── 後排',1)
approved('backline','','# ───── 後排','# 義式機',1)
approved('espresso','X,Z,Y=.9','X,Z,Y=6.55,5.995,.9','# 磨豆機',1)
approved('grinder','gx,gz,Y=.9','gx,gz=6.02,5.995','# ───── 三台蛋糕櫃',1)
approved('cases','','# ───── 三台蛋糕櫃','# ───── 吊燈',1)

@contextmanager
def place(x=0,z=0,y=0,a=0):
    start=len(OB)
    yield
    T=Matrix.Translation((x,-z,y)) @ Matrix.Rotation(a,4,'Z')
    for ob in OB[start:]: ob.matrix_world=T @ ob.matrix_world

jobs={}
def item(key,label):
    def register(fn):
        jobs[key]=(label,fn)
        return fn
    return register

def handle(x,z,y,w=.24):
    tube('steel',[(x-w/2,y,z),(x-w/2,y,z+.025),(x+w/2,y,z+.025),(x+w/2,y,z)],.006,10)

def sealer(x,z):
    with place(x,z,.9):
        box('steel',0,0,.34,.42,.04,0,.009,3)
        box('dark',0,-.16,.32,.09,.42,.04,.008)
        box('steel',0,0,.34,.42,.1,.46,.012,3)
        for h in (.04,.41):
            lathe('steel',0,.06,h,[(.099,0),(.11,.003),(.11,.028),(.105,.033),(.094,.035)],36)
        cyl('black',0,.06,.09,.004,.075,n=32)
        cyl('steel',0,.06,.07,.015,.445,n=32)
        box('dark',0,.211,.28,.006,.064,.478,.002)
        for j in range(3): cyl('steel',.035+.039*j,.214,.012,.006,.509,T=RX(Q),n=16)
        box('screen',-.064,.215,.102,.004,.038,.49,.001)
        for i in range(6):box('dark',-.09+i*.036,0,.012,.18,.002,.56,0)

@item('00','後排與前櫃檯')
def service():
    backline()
    espresso(6.55,5.995)
    grinder(6.02,5.995)
    OB[-2]['m']='hopper'
    body(5.725,8.375,2.75,.79,.85,'top',.14)
    front_counter()
    pos_terminal()
    gate()

@item('01','右後自助檯')
def self_service():
    body(14.2,5.96,1.6,.68,.9,'steel')
    for i in range(3):
        x=14.2+(i-1)*.52
        box('white',x,6.288,.515,.016,.741,.093,.003)
        handle(x,6.295,.767)
        for j in range(2):box('steel',x-.235,6.297,.014,.005,.051,.17+j*.51,.001)
    espresso(14.13,5.96)
    grinder(13.6,5.96)
    OB[-2]['m']='hopper'
    sealer(14.75,5.96)


def shelf(w,back,tag):
    for u in (-1,1):
        for v in (-1,1):
            x=u*(w/2-.024)
            z=v*.261
            box('steel',x,z,.036,.036,1.948,.05,.004)
            cyl('dark',x,z,.023,.012,0,n=16)
            cyl('steel',x,z,.009,.041,.012,n=12)
            cyl('steel',x,z,.017,.011,.031,n=6)
            box('steel',x,z,.037,.037,.008,1.992,.002)
    for h in (.29,.64,.99,1.34,1.69):
        box('steel',0,0,w,.57,.009,h-.009,.002)
        for v in (-1,1):
            box('steel',0,v*.282,w,.006,.031,h-.04,.0015)
            box('steel',0,v*.275,w,.018,.004,h-.04,.001)
        for u in (-1,1):
            box('steel',u*(w/2-.003),0,.006,.54,.032,h-.04,.001)
        box('steel',0,-.261,w-.08,.024,.042,h-.074,.002)
        box('steel',0,.289,w-.072,.009,.024,h-.037,.002)
        for dy in (.014,.035):
            box('steel',0,.295,w-.072,.006,.005,h-dy,.001,1)
        if tag is not None:
            box('white',tag,.291,.4,.004,.1125,h-.10625,.001,1)
            box('steel',tag,.298,.4,.012,.009,h-.007,.002)
    if back:
        box('glass',0,-.28,w,.014,1.86,0,0)
        box('steel',0,-.28,w,.016,.009,1.851,.002)
        for s in (-1,1):box('edge',s*(w/2-.004),-.28,.008,.016,1.851,0,.001)

@item('02','麵包架兩座與豆袋架')
def racks():
    with place(14.75,9.165):shelf(1.5,True,-.74)
    with place(15.265,11.415,0,-Q):shelf(3.67,True,0)
    with place(.735,11.725,0,Q):shelf(3.05,False,None)

def cabinet(x,z,w,d,h,r,n):
    body(x,z,w,d,h,'top',r)
    pitch=(w-2*r-.04)/n
    for i in range(n):
        with place(x+pitch*(i-(n-1)/2),z-d/2+.011):
            box('white',0,0,pitch-.004,.009,h-.158,.094,.002)
            box('steel',0,-.006,pitch*.42,.005,.017,h-.104,.002)
            box('steel',0,-.01,pitch*.42,.008,.005,h-.092,.001)

@item('03','長檯、中島、右側收銀及餐盤檯')
def counters():
    for x in (3.125,12.875):cabinet(x,13.65,5.35,.6,.75,.24,8)
    cabinet(12.075,11.405,2.25,1.05,.85,.35,3)
    cabinet(10.575,11.405,.55,.55,.75,.1,1)
    cabinet(13.85,8.375,1.5,.65,.9,.02,3)
    cabinet(15.32,7.95,.54,1.2,.9,.07,1)
    with place(15.38,7.95,.05,Q):
        with place(-6.4,-8.37):pos_terminal()
    with place(12.075,10.885):
        box('glass',0,0,2.25,.014,.36,1.02,.002)
        for h in (1.02,1.374):box('edge',0,0,2.25,.017,.006,h,.001)
        for s in (-1,1):
            box('edge',1.122*s,0,.006,.017,.354,1.023,.001)
            x=.71*s
            box('steel',x,.02,.0532,.0315,.0056,.85,.0014)
            box('steel',x,.015,.014,.0133,.246,.8556,.0021)
            for y in (1.035,1.09):
                box('steel',x,0,.0364,.0224,.0182,y,.0028)
                cyl('steel',x,-.0112,.0049,.0028,y+.0091,n=12,T=RX(-Q))
    box('steel',13.85,8.035,.56,.024,.69,.12,.004)
    box('dark',13.85,8.01,.38,.03,.04,.71,.005)


@item('04','餐盤與夾子')
def utensils():
    for i in range(7):
        with place(10.5,11.405,.75+i*.018,Q):
            box('steel',0,0,.333,.243,.006,0,.002,R=.029)
            rim=box('steel',0,0,.34,.25,.014,.004,.002,R=.03)
            cut(rim,0,0,.314,.224,.006,.02,.025)
            box('dark',0,0,.31,.22,.002,.006,.0008,R=.024)
    with place(10.77,11.405,.75):
        box('steel',0,0,.1,.4,.02,0,.004,R=.014)
        tube('steel',[(0,.02,-.18),(0,.198,-.18),(0,.198,.18),(0,.02,.18)],.008)
        for z in (-.18,.18):cyl('steel',0,z,.017,.008,.02,n=16)
        for i in range(5):
            z=(i-2)*.065
            tube('steel',[(-.008,.054,z),(-.019,.212,z),(0,.216,z),(.019,.212,z),(.008,.054,z)],.005)
            for s in (-1,1):
                box('steel',s*.008,z,.006,.032,.048,.026,.002,R=.002)
                for j in range(3):box('steel',s*.005,z,.002,.027,.003,.03+j*.007,.0008)


@item('05','三座冷藏櫃與後門')
def refrigerated():
    cases()
    for x in (7.85,9.35,10.85):
        with place(x,8.035):
            for h in (.304,1.153):
                box('steel',0,0,1.49,.029,.017,h,.002)
                for s in (-1,1):box('dark',0,s*.011,1.47,.003,.004,h+.016,.001)
            for s in (-1,1):
                u=s*.363
                box('glass',u,0,.706,.006,.81,.332,.001)
                for v in (-.354,.354):box('steel',u+v,0,.016,.016,.83,.322,.002)
                for h in (.322,1.133):box('steel',u,0,.7,.016,.019,h,.002)
                for h in (.38,1.04):
                    cyl('steel',s*.726,-.009,.009,.065,h,n=16)
                    box('steel',s*.706,-.01,.046,.009,.045,h+.01,.002)
                a=s*.05
                tube('steel',[(a, .64,0),(a,.64,-.034),(a,.84,-.034),(a,.84,0)],.007)
                for h in (.64,.84):cyl('steel',a,0,.014,.012,h,T=RX(-Q),n=16)


def toilet():
    with place(8.7,.4):
        box('white',0,.1,.43,.17,.759,0,.012,3,R=.04)
        box('white',0,.1,.43,.17,.02,.76,.006,3,R=.04)
        cyl('steel',0,.1,.032,.009,.78,n=32)
        for x in (-.012,.012):cyl('steel',x,.1,.011,.004,.789,n=20)
        lathe('white',0,.37,0,[(.13,0),(.136,.008),(.136,.018),(.128,.038),(.117,.135),(.121,.19),(.137,.218),(.178,.25),(.198,.28),(.209,.33),(.21,.382),(.205,.39),(.161,.39),(.149,.374),(.126,.3),(.085,.25),(.04,.24)],48)
        seat=lathe('white',0,.37,.394,[(.14,0),(.2,0),(.21,.006),(.211,.015),(.205,.022),(.146,.022),(.137,.017),(.135,.009),(.14,0)],48,cap=False)
        bm=bmesh.new()
        bm.from_mesh(seat.data)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(seat.data)
        bm.free()
        cyl('white',0,.37,.207,.012,.418,n=48)
        for x in (-.075,.075):box('steel',x,.192,.034,.048,.034,.392,.005)
    for x in (8.32,9.09):
        tube('steel',[(x,.75,.4),(x,.75,1.21),(x,.57,1.21)],.025,20)
        cyl('steel',x,.4,.054,.02,.75,T=RX(Q))
        cyl('steel',x,1.21,.026,.014,.57)

def basin():
    with place(7.4,.675):
        top=box('white',0,0,.6,.45,.11,.69,.012,3,R=.034)
        cut(top,0,.038,.474,.286,.713,.13,.087)
        box('steel',0,-.225,.45,.1,.17,.57,.008)
        cyl('steel',0,.038,.032,.004,.713)
        cyl('dark',0,.038,.021,.003,.717)
        cyl('steel',0,.038,.018,.004,.72)
        for i in range(8):
            a=i*math.pi/4
            cyl('dark',.026*math.cos(a),.038+.026*math.sin(a),.002,.001,.717,n=8)
        cyl('steel',0,-.158,.028,.009,.8)
        tube('steel',[(0,.808,-.158),(0,.99,-.158),(0,.99,-.015),(0,.95,-.015)],.013,20)
        cyl('steel',0,-.015,.015,.016,.94)
        box('steel',.027,-.158,.065,.017,.012,.898,.003)
        box('steel',0,-.264,.58,.022,.78,1.065,.008)
        box('mirror',0,-.25,.557,.008,.756,1.077,.003)
    box('white',7.21,1.325,.3,.65,.1,.81,.008,R=.04)
    box('steel',7.09,1.325,.08,.58,.16,.65,.007)

def bin_unit(lid_material='steel'):
    box('dark',0,0,.42,.48,.035,0,.005,R=.035)
    box('steel',0,0,.45,.51,.735,.035,.008,R=.03)
    lid=box(lid_material,0,0,.46,.52,.05,.77,.008,R=.032)
    cut(lid,0,0,.31,.2,.768,.06,.04)
    box('dark',0,0,.32,.21,.002,.77,.001)
    box('steel',.225,0,.007,.448,.67,.065,.002)
    box('steel',.23,0,.006,.15,.026,.65,.002)

@item('06','親子廁所、分類桶')
def washroom():
    toilet()
    basin()
    for z in (1.225,1.825):
        with place(9.865,z):bin_unit('matte')
    body(9.865,2.425,.46,.54,.83,'steel')
    box('steel',10.103,2.425,.024,.49,.66,.11,.006)
    box('screen',10.123,2.425,.016,.24,.062,.68,.004)


def extinguisher():
    box('white',0,.012,.26,.024,.78,.72,.004)
    box('steel',0,.07,.17,.13,.02,.79,.004)
    box('steel',0,.04,.12,.06,.05,1.05,.004)
    box('red',0,.028,.2,.008,.07,1.4,.002)
    lathe('red',0,.115,.81,[(.064,0),(.074,.005),(.075,.018),(.072,.024),(.075,.035),(.075,.39),(.073,.406),(.065,.422),(.046,.438),(.028,.445),(.028,.45)],40)
    cyl('steel',0,.115,.027,.035,1.255)
    for h in (1.28,1.307):box('black',-.044,.115,.133,.034,.012,h,.004,rot=Matrix.Rotation((1.29-h)*6,4,'Y'))
    box('steel',0,.115,.018,.024,.035,1.285,.003)
    tube('black',[(.02,1.273,.12),(.1,1.26,.12),(.1,.945,.12)],.012)
    cyl('black',.1,.12,.018,.069,.887,top=.014)
    box('steel',.083,.12,.054,.034,.016,.973,.004)
    for z,r,d in ((.132,.025,.038),(.17,.022,.004),(.174,.019,.002)):
        cyl('steel',0,z,r,d,1.267,T=RX(Q),n=24)
    tube('dark',[(0,1.267,.177),(.009,1.278,.177)],.0014)
    for j in range(9):
        a=j*math.pi/8
        cyl('dark',.015*math.cos(a),.176,.001,.001,1.267+.015*math.sin(a),T=RX(Q),n=8)
    box('white',0,.188,.075,.008,.13,.93,.003)
    for h in (.75,1.47):
        for x in (-.105,.105):cyl('steel',x,.024,.006,.003,h,T=RX(Q),n=12)

def lightbox(w,h):
    box('steel',0,0,w,.026,h,0,.006,3)
    box('white',0,.014,w-.028,.005,h-.026,.013,.002)
    for x in (-w/2+.009,w/2-.009):
        for y in (.013,h-.013):cyl('steel',x,.013,.003,.002,y,T=RX(Q),n=12)

@item('07','消防與燈牌')
def safety():
    for g in first:
        if g['name']=='滅火器':
            with place(g['x'],g['z'],0,g['angle']):extinguisher()
    for x,z,y,w,h,a in ((7.8,3.365,2.36,.98,.26,0),(6.25,3.4,2.48,.49,.34,0),(8,14.36,2.83,.49,.34,2*Q),(6.1,-.045,2.49,.49,.34,2*Q)):
        with place(x,z,y,a):
            lightbox(w,h)
            reach={7.8:.015,6.25:.05,8:.09,6.1:.045}[x]
            for u in (-.16,.16):box('steel',u,-reach/2,.024,reach,.05,.09,.002)



def frame(w,h,d=.06,b=.024):
    for s in (-1,1):box('steel',s*(w-b)/2,0,b,d,h,0,.003)
    for y in (0,h-b):box('steel',0,0,w-2*b,d,b,y,.003)

def sliding(w,h,m,n,f1=False):
    with place(0,.059 if f1 else 0):frame(w,h,.054,.015)
    start=len(OB)
    for i in range(n):
        u=(i-(n-1)/2)*(w-.03)/n
        with place(u,0,.02):
            a=(w-.03)/n-.005
            box(m,0,0,a-.035,.024 if m=='glass' else .047,h-.06,.019,.003)
            if f1 and m=='glass':frame(a,h-.04,.05,.018)
            else:frame(a,h-.04,.05,.019)
            for s in (-1,1):
                for y in (.014,h-.087):box('steel',s*a*.33,0,.084,.055,.033,y,.004)
    if f1:
        for ob in OB[start:]:ob['group']='door'
    for y in (.004,h-.014):
        for s in (-1,1):box('steel',0,s*(.035 if f1 else .029),w,.008,.01,y,.002)
    if m!='steel':
        box('dark',0,.052 if f1 else .034,.156,.036,.048,h-.052,.011,3)
        box('screen',0,.072 if f1 else .054,.094,.009,.028,h-.042,.004)

def hinged(w):
    frame(w,2.3,.104,.025)
    box('white',0,0,w-.058,.08,2.24,.03,.005)
    for y in (.24,1.1,1.96):cyl('steel',-.5*w+.026,.042,.01,.104,y,n=12)
    for s in (-1,1):
        x=w/2-.105
        box('steel',x,s*.043,.038,.009,.25,.92,.004)
        cyl('steel',x,s*.045,.016,.023,1.05,T=RX(Q*s),n=16)
        box('steel',x-.05,s*.068,.13,.016,.021,1.04,.007,3)

def lift(guest):
    lift_model(guest)

def lift_model(guest,f1=False):
    x,z=(1.45,5.15) if guest else (14.5,3.2)
    with place(x,z):sliding(1.1,2.3,'glass' if guest else 'steel',2,f1)
    px,pz=(2.3,5.6) if guest else (15.3,3.35)
    if f1:px=2.28 if guest else 15.32
    with place(px,pz):
        box('steel',0,.014,.176,.028,.41,.94,.007)
        box('dark',0,.03,.15,.005,.088,1.235,.002)
        for y in (1.036,1.15):
            if f1:continue
            for r,d in ((.037,.028),(.029,.036)):cyl('steel',0,d,r,.009,y,T=RX(Q),n=24)
    if guest:
        # front.js 客梯門上樓層燈，保留空白面板。
        box('black',1.45,5.615,.62,.03,.2,2.4,.005,3)
        box('screen',1.45,5.631,.592,.004,.172,2.414,.001)
        for u in (1.148,1.752):
            for h in (2.41,2.59):cyl('steel',u,5.63,.003,.002,h,T=RX(Q),n=12)
        for u in (.69,2.21):box('steel',u,5.211 if f1 else 5.15,.42,.06,H,0,.004)
        box('steel',1.45,5.15,1.1,.06,H-2.3,2.3,.004)
        for u in (.5,2.4):
            if f1:
                box('glass',u,4.2375,.04,1.595,5.5,0,.002)
                box('glass',u,5.0825,.04,.035,5.5,0,.002)
            else:box('glass',u,4.27,.04,1.66,5.5,0,.002)
        box('glass',1.45,3.455,1.86,.03,5.5,0,.002)
    else:
        for y in (-.08,2.48):box('steel',14.5,1.75,1.6,1.7,.08,y,.003)
        for u in (13.715,15.285):box('steel',u,1.75,.03,1.7,2.48,0,.003)
        box('glass',14.5,.915,1.54,.03,2.48,0,.002)
        box('light',14.5,1.75,1.2,1.3,.03,2.45,.002)
        box('steel',15.255,2.35,.03,.2,.46,1,.003)

@item('08','電梯、自動門、後門')
def doors():
    lift_model(True,True)
    lift_model(False,True)
    for x,z,w,h,m,n in [(8,14.45,2.5,2.68,'glass',2),(12.45,8.8,1,2.3,'glass',1),(12.8,5.375,1.1,2.3,'white',1),(10.565,3.225,.87,2.3,'white',1),(7.8,3.225,1,2.3,'white',1)]:
        with place(x,z):sliding(w,h,m,n,True)
    box('steel',8,14.45,2.56,.12,.075,2.7,.006)
    box('steel',8,14.45,2.49,.055,.02,2.68,.002)
    for i in range(14):
        cyl('white',8+(i-6.5)*.17,14.462,.026,.012,1.35,n=12,T=RX(Q))
        OB[-1]['group']='door'
    for x,z,w,a in [(6.1,.04,1.2,0),(14.5,.04,1.1,0),(10.25,.04,1,0),(6.2,3.225,1,0),(12.675,3.225,.85,0),(9.375,4.025,.85,Q)]:
        with place(x,z,0,a):hinged(w)


@item('09','折返梯')
def stairs():
    box('floor',1.025,1.75,1.25,2.7,.18,2.57,.003)
    rise=5.5/28
    run=3.75/14
    for start,direction,base,z in ((5.4,-1,0,1.025),(1.65,1,2.75,2.475)):
        for i in range(14):
            x=start+direction*(i+.5)*run
            h=base+(i+1)*rise
            box('wall',x,z,run,1.25,rise+.03,h-rise-.06,.002,1)
            box('floor',x,z,run,1.25,.03,h-.03,.003)
            for offset in (.026,.043):
                box('dark',x-direction*(run/2-offset),z,.009,1.12,.002,h,0)
        for v in (z-.575,z+.575):
            tube('steel',[(start,base+.9,v),(start+direction*3.75,base+3.65,v)],.026,20)
            for i in (0,4,7,11,14):
                x=start+direction*run*i
                y=base+rise*i
                cyl('steel',x,v,.018,.9,y,n=16)
                cyl('steel',x,v,.041,.009,y,n=16)
                cyl('steel',x,v,.024,.021,y+.008,n=12)


def pane(x,z,w,y,t,a=0,d=.024,b=.035):
    with place(x,z,y,a):
        h=t-y
        box('glass',0,0,w,d,h,0,0)
        # Interior glazing only. Keep the horizontal rails at 35 mm.
        for side in (-1,1):box('steel',side*(w-b)/2,0,b,d+.014,h,0,.003)
        for level in (0,h-.035):box('steel',0,0,w-2*b,d+.014,.035,level,.003)
        for s in (-1,1):
            with place(0,s*(d/2+.003),.035):
                frame(w-2*b,h-.07,.007,.012)
            with place(0,s*(d/2+.001),.047):
                frame(w-2*b-.024,h-.094,.003,.005)

def brand():
    # 沿用品牌輪廓，重新擠出與倒角，背面留 8 mm。
    art=(root.parent/'build105/sign.js').read_text(encoding='utf8')
    for rings in json.loads(art.split('SIGN105=')[1].split(';')[0])['mark']['s']:
        c=bpy.data.curves.new('CD','CURVE')
        c.dimensions='2D'
        c.fill_mode='BOTH'
        c.extrude=.017
        c.bevel_depth=.004
        c.bevel_resolution=2
        for ring in rings:
            sp=c.splines.new('POLY')
            sp.points.add(len(ring)-1)
            for p,(x,y) in zip(sp.points,ring):p.co=(x*1.3,y*1.3,0,1)
            sp.use_cyclic_u=True
        temp=bpy.data.objects.new('CD',c)
        S.collection.objects.link(temp)
        bpy.context.view_layer.update()
        me=bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bm=bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.transform(Matrix.Translation((8,-15.969,3.4))@RX(Q))
        put(bm,'black')
        bpy.data.objects.remove(temp,do_unlink=True)
        bpy.data.meshes.remove(me)
    for x in (7.47,8.12):
        for y in (3.82,4.26):cyl('steel',x,15.94,.035,.009,y,T=RX(Q),n=16)

@item('10','門廊、窗框與品牌字')
def facade():
    for x in (5.64,10.36):
        post=box('wall',x,15.09,.56,1.7,H,0,.008)
        cut(post,8,14.45,4.94,.062,-.01,2.695,0)
        box('edge',x+(.29 if x<8 else -.29),15.86,.02,.03,2.86,.08,.003)
    box('wall',8,15.2,4.16,1.48,2.2,2.95,.008)
    box('edge',8,15.86,4.1,.03,.025,2.925,.003)
    box('edge',8,14.85,2.6,.1,.02,2.925,.003)
    brand()
    for l,r in ((.4,5.43),(5.87,6.75),(9.25,10.13),(10.57,15.6)):
        pane((l+r)/2,14.506 if 5.5<l<10 else 14.45,r-l,0,H,d=.03)
    pane(8,14.45,2.5,2.775,H,d=.03)
    pane(3.05,.012,4.5,0,H)
    for x in (.012,15.988):pane(x,4.175,1.35,.3,H,Q)
    pane(15.988,7.95,2.7,.75,2.6,Q)
    pane(10.225,.132,5.55,3.4,4.2)
    for l,r in ((11.75,11.95),(12.95,14.98)):pane((l+r)/2,8.744 if l<12 else 8.8,r-l,0,H,d=.04,b=.018)
    pane(12.45,8.8,1,2.3,H,d=.04,b=.018)
    # 轉角玻璃下方為橫架，避開層板與商品，靠架端留兩段短邊。
    pane(14.96,9.15,.66,2,H,Q,.04,.018)
    for z in (8.849,9.471):box('glass',14.96,z,.04,.016,2,0,.001)
    pane(15.27,9.5,.66,0,H,d=.04,b=.018)
    box('steel',11.5,15.27,.8,.06,.75,0,.005)


def wall_run(l,r,p,q,gaps=(),a=0,top=H):
    # 以牆芯為底，兩面各 4 mm 飾板，在板間露出 4 mm 接縫。
    def section(u,v,y,t):
        if v<=u or t<=y:return
        w,d,h=v-u,q-p,t-y
        x,z=(p+q)/2,(u+v)/2
        if not a:x,z=z,x
        with place(x,z,y,a):
            box('wall',0,0,w,d-.008,h,0,0)
            n=math.ceil(w/1.2)
            for s in (-1,1):
                for i in range(n):
                    box('wall',w*((i+.5)/n-.5),s*(d/2-.002),w/n-.004,.004,h,0,0)
                if y==0:box('steel',0,s*(d/2+.003),w,.006,.08,0,.001,1)
                if t==H:box('edge',0,s*(d/2+.006),w,.012,.022,h-.022,.002,1)
    for u,v,y,t in gaps:
        section(l,u,0,top)
        section(u,v,0,y)
        section(u,v,t,top)
        l=v
    section(l,r,0,top)

def tile_floor():
    floor_model()

def floor_model(f1=False):
    # 保留兩處井口，逐塊裁去開口內的部分。
    wells=[(.4,.4,5.4,3.1),(13.55,.65,15.45,2.6)]
    def pieces(x,z,u,v):
        for l,b,r,t in wells:
            if u<=l or x>=r or v<=b or z>=t:continue
            yield x,z,min(l,u),v
            yield max(x,r),z,u,v
            yield max(x,l),z,min(u,r),min(b,v)
            yield max(x,l),max(t,z),min(u,r),v
            return
        yield x,z,u,v
    # 2 mm 深的灰縫；地磚上表面為零。
    slabs=[(0,0,16,.4),(0,.4,.4,3.1),(5.4,.4,13.55,3.1),(13.55,.4,15.45,.65),(13.55,2.6,15.45,3.1),(15.45,.4,16,3.1),(0,3.1,16,16)]
    if f1:
        slabs[-1:]=[(0,3.1,16,3.48),(0,3.48,.53,5.1),(2.37,3.48,16,5.1),(0,5.1,16,16)]
        wells.append((.53,3.48,2.37,5.1))
        def clipped(x,z,u,v):
            parts=[(x,z,u,v)]
            for l,b,r,t in wells:
                result=[]
                for x,z,u,v in parts:
                    if u<=l or x>=r or v<=b or z>=t:result.append((x,z,u,v))
                    else:result.extend([(x,z,l,v),(r,z,u,v),(max(x,l),z,min(u,r),b),(max(x,l),t,min(u,r),v)])
                parts=[q for q in result if q[2]>q[0] and q[3]>q[1]]
            return parts
    else:clipped=pieces
    for l,b,r,t in slabs:
        box('floor',(l+r)/2,(b+t)/2,r-l,t-b,.348,-.35,0)
    for i in range(27):
        for j in range(27):
            for x,z,u,v in clipped(i*.6+.001,j*.6+.001,min(16,i*.6+.599),min(16,j*.6+.599)):
                if u>x and v>z:box('floor',(x+u)/2,(z+v)/2,u-x,v-z,.002,-.002,0)

@item('11','牆板、天花收邊、地磚')
def interior():
    floor_model(True)
    wall_start=len(OB)
    wall_run(.4,15.6,0,.4,[(.8,5.3,0,H),(5.5,6.7,0,2.3),(7.45,13,0,4.2),(13.95,15.05,0,2.3)])
    wall_run(7.45,13,0,.4,[(9.75,10.75,0,2.3)],top=3.4)
    for l,r in ((8.75,11.5),(12.8,13)):box('dark',(l+r)/2,.28,r-l,.24,.8,3.4,0)
    for x in (0,15.6):
        gaps=[(3.5,4.85,.3,H)]
        if x:gaps.append((6.6,9.3,.75,2.6))
        wall_run(0,16,x,x+.4,gaps,Q)
    for x,z,u,v in [(6.8,.4,7.05,3.1),(2.5,3.35,2.7,5.3),(13.2,.4,13.4,3.1),(11.05,.4,11.25,3.1),(9.15,.4,9.6,3.1)]:
        wall_run(z,v,x,u,a=Q)
    wall_run(3.35,5.15,9.15,9.6,[(3.6,4.45,0,2.3)],Q)
    wall_run(.4,15.6,3.1,3.35,[(u,v,0,2.3) for u,v in ((5.7,6.7),(7.3,8.3),(10.13,11),(12.25,13.1),(13.95,15.05))])
    wall_run(.4,2.7,5.3,5.6,[(.9,2,0,2.3)])
    wall_run(4.2,15.6,5.15,5.6,[(12.25,13.35,0,2.3)])
    # Recess the moving leaves into the wall core, keeping both wall skins.
    pockets=[(.14,2.73,5.05,.03,2.465),(.38,2.52,5.15,.062,2.305),(13.43,15.57,3.2,.062,2.305),
             (11.18,12.26,5.375,.062,2.305),(9.29,10.14,3.225,.062,2.305),
             (8.29,9.27,3.225,.062,2.305)]
    for ob in OB[wall_start:]:
        pts=[ob.matrix_world@v.co for v in ob.data.vertices]
        for l,r,z,d,h in pockets:
            if (min(v.x for v in pts)<r and max(v.x for v in pts)>l and
                min(-v.y for v in pts)<z+d/2 and max(-v.y for v in pts)>z-d/2 and
                min(v.z for v in pts)<h):
                cut(ob,(l+r)/2,z,r-l,d,-.01,h+.01,0)
    for x in (5.65,10.35):
        box('wall',11.3 if x>8 else x,5.38,.5,.46,H,0,.002,1)
        post=cyl('wall',x,14.44,.25,H,0,n=40)
        cut(post,8,14.45,4.94,.062,-.01,2.695,0)
    for x in (.47,15.53):
        for z in (5.4,14.6):box('wall',x,z,.14,.5,H,0,.002,1)
        if x<1:cut(OB[-2],.5,5.15,.3,.062,-.01,2.315,0)
        box('edge',.415 if x<8 else 15.585,15.855,.03,.05,H,0,.002)
    box('edge',8,15.855,15.14,.05,.03,H-.03,.002)

@item('13','既有員工區家具及名牌座')
def ancillary():
    for i in range(4):
        with place(10.93+i*.36,4.91,0,2*Q):
            box('dark',0,0,.29,.35,.09,0,.003)
            box('grey',0,0,.34,.4,1.81,.09,.004)
            box('white',0,.206,.325,.028,1.775,.09,.003)
            box('black',.108,.232,.024,.024,.21,.85,.004)
            for j in range(3):box('steel',0,.226,.18,.012,.012,1.75-j*.045,.003)
    box('white',11.915,.68,1.27,.48,.045,.705,.004,R=.05)
    for s in (-1,1):
        for t in (-1,1):box('black',11.915+s*.515,.68+t*.12,.04,.04,.705,0,.002)
    for x in (11.57,12.2):
        with place(x,1.17):
            cyl('black',0,0,.19,.045,.415)
            for s in (-1,1):
                for t in (-1,1):box('black',s*.122,t*.12,.026,.026,.415,0,.002)
                box('black',s*.12,.13,.024,.024,.19,.46,.002)
            for j in range(16):
                a=(j-7.5)*.16
                box('black',.176*math.sin(a),.176*math.cos(a),.03,.036,.17,.65,.002,rot=Matrix.Rotation(a,4,'Z'))
    body(12.88,.87,.6,.86,.9,'steel')
    box('white',12.88,.69,.52,.4,.33,.9,.009)
    box('screen',12.84,.9,.36,.024,.22,.96,.004)
    cyl('steel',12.88,1.11,.115,.32,.9)
    for g in first:
        if g['name'].count('/')==4 and 2<g['z']<3.1 and g['x']>11:
            m,w,d,h,r=g['name'].split('/')
            box(m,g['x'],g['z'],float(w),float(d),float(h),g['h'],.003)
    for x,z,y in [(11.65,11.89,.85),(12.65,11.89,.85),(11.23,13.385,.75),(13.03,13.385,.75),(14.68,13.385,.75)]:
        box('white',x,z,.4,.008,.1125,y,.002)
        box('steel',x,z,.4,.022,.009,y,.002)


@item('12','菜單螢幕')
def menu_screen():
    with place(8,5.612,2.056):
        box('black',0,-.006,6.8,.012,1.128,0,.003,3)
        box('screen',0,.0015,6.774,.003,1.102,.013,.001)
        frame(6.8,1.128,.024,.012)
        for x in (-3.38,3.38):
            for y in (.02,1.108):cyl('steel',x,.003,.004,.001,y,T=RX(Q),n=12)
        for side in (-1,1):
            with place(3.394*side,.012):
                for y in (.035,1.093):
                    cyl('steel',0,0,.004,.0015,y,n=18,T=RX(Q))
                    box('black',0,.0016,.005,.0003,.0008,y-.0004,0)
            box('steel',side*3.386,.004,.003,.006,1.1,.014,.001)
        for j in range(18):
            box('dark',(j-8.5)*.046,0,.028,.008,.001,1.128,0)
