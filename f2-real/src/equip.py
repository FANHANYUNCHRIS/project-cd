@contextmanager
def moving():
    i=len(OB)
    yield
    for o in OB[i:]:o['group']='door'

def loft(m,rings):
    bm=bmesh.new()
    rows=[[bm.verts.new(p) for p in ring] for ring in rings]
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

def chair():
    lathe('black',0,0,.415,[(.16,0),(.182,.003),(.19,.012),(.19,.021),(.186,.023)],36)
    lathe('matte',0,0,.438,[(.182,0),(.188,.003),(.189,.01),(.186,.017),(.176,.021),(.145,.022)],36)
    for s in (-1,1):
        for t in (-1,1):
            x,z=s*.122,t*.12
            tube('black',[(x,.012,z),(x,.418,z)],.013,12)
            lathe('dark',x,z,0,[(.012,0),(.014,.003),(.014,.014)],12)
            lathe('black',x,z,.393,[(.014,0),(.017,.016),(.023,.021),(.023,.026)],12)
        tube('black',[(s*.12,.432,-.13),(s*.12,.66,-.13)],.012)
        cyl('dark',s*.12,-.13,.016,.02,.634,n=10)
    # 椅背沿圓弧掃掠圓角斷面，兩端收口
    prof=[(.158,.66),(.161,.653),(.168,.65),(.184,.65),(.191,.653),(.194,.66),(.194,.81),(.191,.817),(.184,.82),(.168,.82),(.161,.817),(.158,.81)]
    loft('black',[[(r*math.cos(a),-r*math.sin(a),h) for r,h in prof] for a in np.linspace(-2.85,-.29,33)])

@item('01','圓背椅')
def chairs():
    for p in spots:
        if p['name']=='圓背椅':
            with place(p['x'],p['z'],0,p['angle']):chair()

@item('02','長桌與短桌')
def tables():
    for p in spots:
        if not p['name'].startswith('餐桌'):continue
        d=float(p['name'].split(',')[1])
        with place(p['x'],p['z']):
            rounded('white',1,d,.3,[(.705,.035),(.725,.003),(.73,0),(.746,0),(.749,.001),(.75,.004)],10)
            for s in (-1,1):
                for t in (-1,1):
                    with place(s*.38,t*(d/2-.12)):
                        box('black',0,0,.04,.04,.687,.01,.003)
                        box('black',0,0,.088,.088,.008,.697,.002)
                        box('dark',0,0,.041,.041,.01,0,.003)

@item('03','圓桌')
def cafe():
    for p in spots:
        if not p['name'].startswith('圓桌'):continue
        r=float(p['name'][2:])
        with place(p['x'],p['z']):
            b=r*.69
            lathe('black',0,0,0,[(b-.005,0),(b,.005),(b,.021),(b-.004,.028),(b-.02,.035)],40)
            tube('black',[(0,.035,0),(0,.705,0)],.036,28)
            for y,k in [(.035,1),(.705,-1)]:
                lathe('black',0,0,y,sorted([(.079,0),(.079,k*.006),(.073,k*.01),(.044,k*.014),(.037,k*.024)],key=lambda a:a[1]),28)
            lathe('white',0,0,.705,[(r-.024,0),(r-.003,.016),(r,.021),(r,.04),(r-.002,.044),(r-.005,.045)],48)

def cushion(w,d,r):
    rounded('black',w,d,r,[(0,.015),(.005,.006),(.013,.002),(.027,.002),(.029,0),(.032,0),(.034,.002),(.043,.003),(.05,.009),(.056,.024),(.06,r*.83)],5)

@item('04','階梯座與欄板')
def tiers():
    for x,z,w,d,h,y,n,m in [(7.2,6.25,5.8,1.24,.6,0,5,'grey'),(6.775,5.93,4.95,.6,.395,.6,4,'grey'),(6.775,5.665,4.95,.07,.455,.995,4,'grey'),(6.775,7.22,4.95,.5,.395,0,4,'grey'),(6.775,6.92,4.95,.1,.95,0,4,'white')]:
        for i in range(n):box(m,x+w*((i+.5)/n-.5),z,w/n-.002,d,h,y,.003)
        if d<=.1:box('steel',x,z,w,d+.004,.012,y+h-.009,.003)
    for p in spots:
        if p['name']!='階梯座':continue
        with place(p['x'],p['z'],p['h']):
            with place(0,0,.395):cushion(.52,.46,.08)
            box('black',0,-.215,.5,.07,.3,.52,.02,4,R=.03,rs=4)
            if p['h']:box('dark',0,-.26,.39,.022,.2,.56,.005)
            box('white',.6,0,.28,.34,.16,.395,.006,R=.024,rs=4)
            box('white',.6,0,.3,.36,.02,.555,.005,R=.025,rs=4)
    def guard(x,z,d,h,y):
        box('glass',x,z,.03,d-.002,h,y,.002)
        for s in (-1,1):box('steel',x,z+s*d*.31,.0405,.0275,.046,y,.0025)
    guard(4.27,6.27,1.28,1.6,0)
    guard(10.13,6.25,1.24,1.05,.6)
    for i in range(3):
        z=7.62-i*.3
        h=.15*(i+1)
        box('white',9.7,z,.79,.3,h,0,.004)
        for a in (.092,.114):box('dark',9.7,z+a,.71,.009,.002,h,0)
        guard(10.13,z,.3,1,h)

@item('05','窗邊長椅')
def benches():
    for x in (1.75,14.25):
        box('dark',x,13.61,2.28,.39,.04,0,.005,R=.09)
        box('grey',x,13.61,2.4,.48,.36,.04,.008,3,R=.12)
    for p in spots:
        if p['name'].startswith('black/0.41'):
            with place(p['x'],p['z'],.4):cushion(.41,.4,.06)

def tissue():
    box('white',0,0,.2,.11,.1,0,.008,3)
    box('dark',0,0,.13,.024,.002,.1,.001)
    box('cream',0,0,.11,.008,.038,.102,.002)

def sink2(x):
    # 一樓 sink 的盆壁和底孔，改為二樓檯面及後置感應龍頭
    z=4.86
    for ob in sinkParts:cut(ob,x,z,.458,.318,.633,.2,.05)
    bowl=box('steel',x,z,.458,.318,.185,.64,.004,R=.055)
    cut(bowl,x,z,.435,.295,.65,.2,.045)
    cyl('steel',x,z,.036,.004,.65)
    cyl('dark',x,z,.026,.002,.654)
    cyl('steel',x,z,.021,.003,.656)
    for i in range(8):cyl('dark',x+.03*math.cos(i*Q/2),z+.03*math.sin(i*Q/2),.002,.001,.654,n=8)
    cyl('steel',x,5.03,.022,.025,.8,n=20)
    tube('steel',[(x,.82,5.03),(x,1.04,5.03),(x,1.04,4.88),(x,.99,4.88)],.016,16)
    cyl('dark',x,4.88,.012,.006,.984,n=16)
    box('screen',x,5.014,.014,.004,.024,.877,.001)

@item('06','洗手與回收檯')
def recovery():
    global sinkParts
    i=len(OB)
    cabinet(11.3,4.885,2.8,.47,.8,0,6)
    sinkParts=OB[i+1:i+4]
    for x in (10.4,11.3,12.2):sink2(x)
    for x in (10.85,11.75):
        with place(x,4.88,.8,2*Q):
            cyl('white',-.11,0,.035,.116,0,.033,n=20)
            cyl('black',-.11,0,.014,.032,.116,n=12)
            box('black',-.11,.012,.02,.046,.012,.148,.003)
            with place(.045):tissue()
    box('steel',11.3,5.132,2.7,.016,.94,1.06,.005)
    box('mirror',11.3,5.12,2.676,.008,.916,1.072,.002)
    for x in (11.075,11.725):
        with place(x,5.915,0,2*Q):
            cabinet(0,0,.635,.57,.9,0,2)
            OB[-7]['m']='steel'
            OB[-7].data.materials[0]=mat('steel')
    n0=len(OB)
    with place(12.375,5.915):bin_unit()
    OB[n0+2]['m']='matte'
    for i in range(6):
        with place(11.075,5.915,.9+i*.022):
            rounded('grey',.45,.35,.032,[(0,.014),(.002,.011),(.019,0),(.022,.001),(.022,.005),(.005,.016)],5)
        lathe('white',11.62,5.915,.9+i*.026,[(.084,0),(.086,.003),(.12,.014),(.14,.024),(.139,.026),(.132,.026),(.114,.016),(.088,.006)],36)
    for z in (5.81,6.02):
        cyl('white',11.9,z,.06,.12,.9,.078,n=32)
        cyl('grey',11.9,z,.065,.012,1.02,n=32)


@item('07','窗邊自助檯')
def water():
    with place(.625,6.7,0,-Q):cabinet(0,0,1.5,.42,.9,.08,3)
    with place(.625,6.7,.9):
        box('dark',0,-.48,.24,.3,.011,0,.003,R=.03)
        for j in range(13):box('steel',.01,-.6+j*.02,.18,.009,.003,.011,.001,1)
        tube('black',[(-.1,0,-.48),(-.1,.34,-.48),(.03,.34,-.48),(.03,.27,-.48)],.018,20)
        cyl('steel',.03,-.48,.018,.018,.266,n=20)
        cyl('black',-.1,-.48,.024,.018,.012,n=20)
        for z in (-.24,-.13):
            lathe('white',-.03,z,0,[(.034,0),(.036,.003),(.042,.198),(.044,.202),(.044,.206),(.04,.206),(.038,.12),(.032,.117)],24)
            for i in range(7):
                r=.039+.0007*i
                lathe('white',-.03,z,.06+i*.02,[(r-.002,0),(r,.002),(r,.005),(r-.002,.006)],20)
        box('white',0,.1,.2,.24,.13,0,.007,R=.03)
        box('dark',0,.1,.03,.17,.002,.13,.001)
        box('cream',0,.1,.008,.13,.05,.13,.002)
        c=box('steel',0,.44,.22,.34,.1,0,.005,R=.03)
        for x in (-.049,.049):cut(c,x,.44,.084,.31,.012,.11,.018)
        for i in range(8):
            x,z=(.045 if i%2 else -.045),.33+.032*i
            box('mirror',x,z,.008,.012,.19,.012,.002)
            if i%2:
                box('mirror',x,z,.008,.026,.018,.198,.003)
                for j in range(4):box('mirror',x,z+.007*(j-1.5),.005,.003,.035,.215,.001,1)
            else:
                with place(x,z,.224):
                    ob=cyl('mirror',0,0,.014,.007,-.0035,n=20,T=Matrix.Rotation(Q,4,'Y'))
                    ob.data.transform(Matrix.Diagonal((1,1,1.82,1)))

@item('08','四間衛浴')
def wc():
    for x in (8.7,10.12,11.27,12.8):
        with place(x-8.7):toilet(x==8.7)
    basin()
    for a,b in [(6.8,7.05),(9.15,9.6),(10.65,10.75),(11.8,11.9),(13.2,13.4)]:
        i=len(OB)
        wall_run(.4,3.1,a,b,(),Q)
        for ob in OB[i:]:ob['group']='shell'

@item('09','清潔設備水箱')
def tank():
    with place(12.07,1.625):
        box('steel',-.13,0,.08,.3,.31,.43,.007)
        box('white',0,0,.28,.45,.484,.35,.011,3,R=.1)
        box('dark',0,0,.275,.445,.004,.834,.001,R=.097)
        box('white',0,0,.28,.45,.032,.838,.007,R=.1)
        cyl('grey',.03,0,.095,.015,.87,n=40)
        box('steel',.03,0,.024,.114,.004,.885,.001)
        for z in (-.107,.107):
            cyl('steel',-.126,z,.022,.018,.416,n=16)
            tube('steel',[(-.126,.419,z),(-.126,.37,z),(-.09,.37,z)],.009)


@item('10','消防與往三樓折返梯')
def safety():
    for x,z,a in [(2.7,4.6,Q),(10.42,5.6,0)]:
        with place(x,z,0,a):extinguisher()
    i=len(OB)
    stairs()
    for o in OB[i:]:o['stair']=True

@item('11','電梯、滑門與平開門')
def doors():
    for guest in (True,False):lift(guest)
    # 滑動車門兩側各留 3 mm，保留原井側玻璃前緣 z=5.10。
    for x in (.5,2.4):box('glass',x,5.0825,.04,.035,4.7,0,.002)
    for x,z,w in [(7.8,3.225,1),(10.12,3.225,.8),(12.525,3.225,.85),(14.15,5.375,1)]:
        with place(x,z):sliding(w,2.3,'white',1)
    for x in (3.85,12.15):
        with place(x,13.2):sliding(1.54,2.7,'glass',2)
    for x,w in [(6.25,.9),(11.27,.8)]:
        with place(x,3.225):hinged(w)
    box('steel',14.5,2.65,1.9,.1,.35,-.35,0)
    box('steel',1.45,5.15,1.94,.1,.35,-.35,0)

# 同一樓切磚法，新增客梯井並依二樓貨梯門檻裁切底板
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

def icons():
    # 依 menu.js 原線稿重建有厚度的圖示
    raw=read(root.parent/'build105/menu.js').split('const icons = ')[1].split(';')[0]
    import ast
    for x,paths in zip((5.5,7.2,8.9),ast.literal_eval(raw)):
        for path in paths:
            if path[-1]==1:path[-1]=path[0]
            for (u,v),(s,t) in zip(path,path[1:]):
                box('dark',x+.75*(u+s),5.608,1.5*math.hypot(s-u,t-v)+.035,.015,.035,3.25+.75*(v+t)-.0175,.001,1,rot=Matrix.Rotation(-math.atan2(t-v,s-u),4,'Y'))

@item('12','樓板、牆板、外窗與欄杆')
def shell():
    tile_floor()
    wall_run(.4,15.6,0,.4,[(.8,5.3,0,H),(7.45,13,2.7,3.5)])
    pane(3.05,.012,4.5,0,H)
    box('wall',3.05,.095,4.5,.19,.06,-.06,0)
    box('glass',3.05,.132,4.5,.024,.29,-.35,0)
    box('frost',10.225,.132,5.55,.024,.8,2.7,0)
    with place(10.225,.132,2.7):frame(5.55,.8)
    for a,b in [(8.65,9.75),(10.45,10.9),(11.6,12.05)]:box('dark',(a+b)/2,.28,b-a,.24,.8,2.7,0)
    for l,p in [(0,.012),(15.6,15.988)]:
        # 客梯雙扇全開時分別伸到 x=.15、2.72；左側保留外牆封板。
        pocket=[(5.035,5.065,0,2.465)] if l==0 else []
        wall_run(0,16,l,l+.4,[(3.5,4.85,0,H),*pocket,(6,13.05,.9,3.8)],Q)
        if pocket:box('wall',.07,5.05,.14,.03,2.465,0,0)
        box('wall',l+.095,4.175,.19,1.35,.06,-.06,0)
        box('glass',p,4.175,.024,1.35,.29,-.35,0)
        pane(p,4.175,1.35,0,H,Q)
        pane(p,9.525,7.05,.9,3.8,Q)
        box('wall',l+.26 if l==0 else 15.74,9.85,.12,.4,H,0,.002)
    for x in (5.65,10.35):
        cyl('wall',x,14.44,.25,H,0,n=48)
        box('wall',11.3 if x>8 else x,5.38,.5,.46,H,0,.002)
    for x in (.47,15.53):
        for z in (5.4,14.6):box('wall',x,z,.14,.5,H,0,.003)
    for a,b in [(.4,3.08),(3.08,4.62),(4.62,11.38),(11.38,12.92),(12.92,15.6)]:
        pane((a+b)/2,13.2,b-a,2.7 if a in (3.08,11.38) else 0,H,d=.03)
    box('wall',8,15.9,15.2,.08,.065,0,.003)
    for i in range(10):
        x=1.16+1.52*i
        box('glass',x,15.9,1.518,.04,1.035,.065,.002)
        for s in (-1,1):box('steel',x+s*.52,15.918,.035,.028,.05,.06,.002)
    box('steel',8,15.9,15.2,.045,.012,1.088,.003)
    wall_run(3.35,5.3,2.5,2.7,[(5.035,5.065,0,2.465)],Q)
    wall_run(3.35,5.15,13.2,13.4,(),Q)
    wall_run(.4,15.6,3.1,3.35,[(a,b,0,2.3) for a,b in [(5.8,6.7),(7.3,8.3),(9.72,10.52),(10.87,11.67),(12.1,12.95),(13.95,15.05)]])
    wall_run(.4,2.7,5.3,5.6,[(.9,2,0,2.3)])
    wall_run(4.2,15.6,5.15,5.6,[(13.65,14.65,0,2.3)])
    icons()
