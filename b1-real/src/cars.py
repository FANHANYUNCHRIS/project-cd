# 車頭沿平面 +z。斷面依序為縱向位置、高、半寬。
def wheel(x,z,r,s):
    h=r+.012
    with place(x,z,h):
        ring('black',0,0,0,r,r*.33,.104,48,'x',True)
        ring('grey',s*.098,0,0,r*.827,.009,.006,32,'x')
        ring('steel',0,0,0,r*.68,.019,.105,36,'x')
        ring('dark',s*.046,0,0,r*.607,.12,.014,32,'x')
        rod('dark',(-.107,0,0),(.107,0,0),.066,32)
        rod('steel',(s*.101,0,0),(s*.114,0,0),.048,24)
        for i in range(7):
            a=i*2*pi/7
            def spoke(d,w,t):return (s*t,d*cos(a)-w*sin(a),d*sin(a)+w*cos(a))
            skin('steel',[[spoke(d,u+w,t) for w,t in [(-b,.071),(b,.071),(b,.103),(-b,.103)]] for d,b,u in [(.045,.022,0),(.145,.016,.017),(r*.65,.027,.007)]])
            rod('grey',spoke(.056,0,.103),spoke(.056,0,.112),.006,8)
        rod('dark',(-.21*s,0,0),(0,0,0),.043,16)
def auto(k,m,W,L,F,r,ax,centers,profile,cabin):
    start=len(OB)
    L-=.053
    F-=.053
    rear,rt,ft,front,base,roof,cw=cabin
    low=[.2,.28,.26][k-1]
    def height(z):return float(np.interp(z,*zip(*profile)))
    def width(z):
        end=max(0,(z-F+.41)/.41,(-L+.35-z)/.35)
        return W-.105*end**2-.006*(1+cos(z*2.24))
    def arch(z):
        d=min(abs(z-u) for u in centers)
        R=r+.033
        return low if d>R else r+.012+math.sqrt(max(0,R*R-d*d))
    positions=list(np.linspace(-L,F,36))+[p[0] for p in profile if -L<p[0]<F]
    for u in centers:
        for s in (-1,1):
            wheel(ax*s,u,r,s)
        R=r+.033
        positions.extend(u+R*cos(a) for a in np.linspace(0,pi,27))
        positions.extend([u-R-.02,u+R+.02])
    sections=[]
    for z in sorted(set(round(float(v),6) for v in positions)):
        b=arch(z)
        h=max(height(z),b+.038)
        w=width(z)
        def pt(u,v):
            # 輪拱只抬起左右翼板，中間引擎蓋保留縱向斜度。
            mid=max(0,1-(abs(u)/.9)**4)
            y=b+(h-b)*v
            if v>=.98:y-=(h-height(z))*mid
            if v<=.001 and abs(u)<.74:y=low
            return (u*w,y,z)
        half=[(.0,0),(.735,0),(.805,0),(.955,.02),(.985,.074),(1,.39),(.999,.69),(.986,.855),(.953,.952),(.888,.987),(.69,1.006),(.35,1.019),(0,1.022)]
        sections.append([pt(u,v) for u,v in half]+[pt(-u,v) for u,v in half[-2:0:-1]])
    skin(m,sections)
    # 內側底盤、輪拱包邊
    box('matte',0,0,2*(ax-.115),L+F-.24,.153,low,.034,3)
    for u in centers:
        for s in (-1,1):
            R=r+.033
            arc=[(u-R-.02,low+.014)]+[(u+R*cos(a),r+.012+R*sin(a)) for a in np.linspace(pi,0,33)]+[(u+R+.02,low+.014)]
            skin('dark', [[(s*(width(z)+dx),y+dy,z) for dx,dy in [(-.051,-.005),(-.002,-.005),(.003,.013),(-.051,.013)]] for z,y in arc])
    # 車窗以共同四角生成，窗柱按相同邊線定位
    top=roof-.055
    def side(s,t,f):
        z0=rear+(front-rear)*t
        z1=rt+(ft-rt)*t
        return (s*((cw+.035)*(1-f)+(cw-.085)*f+.017*sin(pi*f)),base+(top-base)*f,z0+(z1-z0)*f)
    def pane3(mat,rows,delta):
        skin(mat,[row+[tuple(np.add(p,delta)) for p in reversed(row)] for row in rows])
    for s in (-1,1):
        div=[[0,.52,1],[0,.26,.61,1],[0,.22,.54,1]][k-1]
        for a,b in zip(div,div[1:]):
            pane3('glass',[[side(s,t,f) for f in np.linspace(0,1,6)] for t in [a,b]],(-s*.013,0,0))
        for t in div:
            tube(m if t in (0,1) else 'matte',[side(s,t,f) for f in [0,.5,1]],.036 if t in (0,1) else .026,10)
        for f in (0,1):rod('dark',side(s,0,f),side(s,1,f),.024,10)
        # 下窗框和肩線
        pane3(m,[[(s*(cw+.04),base,z),(s*(cw-.018),height(z)-.042,z)] for z in np.linspace(rear,front,22)],(0,-.043,0))
        for z in ([rear+.78,front-.12] if k==1 else [.21,.983] if k==3 else [max(rear+.38,-.98),.02,front-.32]):
            z=min(z,centers[1]-r-.08)
            y0=height(z)-.082
            tube('dark',[(s*width(z),y0,z),(s*(width(z)+.003),low+.156,z),(s*(width(z)-.018),low+.056,z-.035)],.006,6)
            if z<.4:box('dark',s*width(z+.143),z+.143,.021,.184,.032,y0-.057,.008,2)
        box('dark',s*(W-.026),0,.048,1.94,.067,low+.008,.014)
        z=front-.215
        rod('dark',(s*(cw+.012),base+.036,z),(s*(W+.062),base+.114,z),.024,10)
        box(m,s*(W+.073),z,.183,.134,.092,base+.081,.035,4)
        box('mirror',s*(W+.073),z-.067,.136,.008,.055,base+.098,.002)
    for t,sign in [(0,-1),(1,1)]:
        def wind(f,u):
            x,y,z=side(1,t,f)
            return (u*x,y+.018*(1-u*u),z+sign*.045*(1-u*u))
        pane3('glass',[[wind(f,u) for u in np.linspace(-1,1,15)] for f in np.linspace(0,1,7)],(0,-.021,0))
        for f in (0,1):
            skin(m, [[(x+dx,y+dy,z+dz) for dx,dy,dz in [(0,-.04,-.033),(0,.016,-.033),(0,.016,.033),(0,-.04,.033)]] for x,y,z in [wind(f,u) for u in np.linspace(-1,1,15)]])
    box(m,0,(rt+ft)/2,2*(cw-.044),ft-rt+.13,.066,roof-.066,.022,3,R=.093)
    for u in centers:
        box('matte',0,u,1.38,.81,.348,low,.035,2)
    if k==3:
        # 封閉後勤貨艙，左右無客窗
        for s in (-1,1):
            box(m,s*.858,-.997,.094,2.394,.821,1.029,.028,3)
            box('grey',s*.906,-1.012,.008,2.196,.008,1.142,0)
        box(m,0,-2.19,1.722,.104,.818,1.024,.03,3)
        box('dark',0,-2.244,.012,.008,.78,1.034,0)
    for s in (-1,1):
        with place(.41*s,ft-.48):
            box('matte',0,0,.46,.493,.128,base-.106,.042,3)
            box('dark',0,-.214,.447,.125,(roof-base)*.58,base-.037,.036,3,rot=RX(-.14))
            box('dark',0,-.25,.258,.126,.123,base+(roof-base)*.5,.033,3)
    box('dark',0,front-.21,1.48,.326,.114,base-.053,.027,3)
    ring('black',-.41,base+.09,front-.424,.131,.016,.014,24)
    rod('dark',(-.41,base+.09,front-.424),(-.41,base,front-.272),.032)
    for sign,z in [(1,F),(-1,-L)]:
        h=height(z)
        box(m,0,z-sign*.041,W*1.76,.164,.123,low,.034,3)
        box('dark',0,z+sign*.023,W*1.47,.06,.043,low+.025,.012)
        if k==3 and sign<0:
            box('dark',0,z-.006,.01,.016,.56,.462,0)
            box('dark',.105,z-.018,.151,.035,.032,.886,.007)
        for s in (-1,1):
            y=h-.108
            box('grey',s*W*.767,z+sign*.026,.057,.025,.081,y,.008)
            for off,thick,mat in [(0,.087,'dark'),(.014,.039,'light' if sign==1 else 'red')]:
                skin(mat,[[(s*u,y+.042*u*u+dy,z+sign*(off+dz-.034*u*u)) for dz,dy in [(-.045,0),(.035,0),(.035,thick),(-.045,thick)]] for u in np.linspace(.21,W*.866,9)])
    if k==2:
        # 後排座椅輪廓
        box('dark',0,-1.08,1.37,.158,.293,1.07,.047,3)
        for s in (-1,1):box('matte',s*.419,-1.07,.238,.143,.132,1.35,.035,3)
    if k==1:
        box(m,0,-2,1.7,.3,.03,.92,.008)
        for s in (-1,1):box('dark',.57*s,-2,.04,.12,.091,.836,.008)
    for o in OB[start:]:o['group']='car'+str(k)
@item('10','員工車')
def fleet():
    auto(1,'black',.93,2.25,2.28,.34,.86,[-1.36,1.38],[(-2.25,.625),(-2.15,.86),(-1.1,.82),(.75,.74),(1.26,.719),(1.5,.69),(1.78,.626),(2.28,.457)],(-1.75,-.75,.1,1,.774,1.16,.76))
    auto(2,'white',.97,2.42,2.4,.38,.9,[-1.45,1.48],[(-2.42,.97),(-2.32,1.08),(1.35,1),(2.4,.75)],(-2.3,-1.7,.35,1.35,1.043,1.66,.85))
    auto(3,'white',.92,2.25,2.25,.34,.86,[-1.4,1.42],[(-2.25,1.025),(1.75,1.02),(2.25,.7)],(.2,.2,1.05,1.75,1.04,1.88,.865))
    with place(0,-.9625):
        box('white',0,0,1.788,2.455,.075,1.805,.026,3)
        OB[-1]['group']='car3'

