import math,random
random.seed(7)
D='#1d1d1f';W='#f0eadd';L1='#cfe3b8';L2='#b9d4a4';RD='#a2a6ab';RP='#7b7f86';WA='#8fd0dc';HG='#4f8f5f';PK='#f5b8c9';CY='#3ccfd3'
TC=('#2f7a55','#3f8a5e','#5a9e63','#74ad5c')
rect=lambda x,y,w,h,f,e='':f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {e}/>'
both=lambda s:f'<g>{s}</g><g transform="scale(-1 1)">{s}</g>'
road=lambda d,w,c=RD,e='':f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" {e}/>'
circ=lambda x,y,r,f,e='':f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r}" fill="{f}" {e}/>'
P=lambda r,a,cx=0,cy=0:(cx+r*math.sin(math.radians(a)),cy+r*math.cos(math.radians(a)))   # 角度從正下方起算
def arc(r,a,b,w,c,cx=0,cy=0,e=''):
    p,q=P(r,a,cx,cy),P(r,b,cx,cy);return road(f'M{p[0]:.2f} {p[1]:.2f}A{r} {r} 0 {int(b-a>180)} 0 {q[0]:.2f} {q[1]:.2f}',w,c,e)
def tr(x,y,r,k=None):
    k=random.randrange(4) if k is None else k
    return circ(x+.5,y+.65,r,'#23442f','opacity=".2"')+circ(x,y,r,TC[k])+circ(x-r*.28,y-r*.28,r*.55,'#fff','opacity=".14"')+circ(x+r*.35,y+r*.3,r*.3,'#000','opacity=".06"')
shr=lambda x,y,r=.9,c='#8cc27a':circ(x+.2,y+.3,r,'#23442f','opacity=".15"')+circ(x,y,r,c)
def um(x,y,c,r=1.8): return circ(x+.35,y+.5,r,'#000','opacity=".14"')+circ(x,y,r,c,'stroke="#fff" stroke-width=".22"')+''.join(road(f'M{x} {y}L{x+r*math.cos(q*math.pi/4):.2f} {y+r*math.sin(q*math.pi/4):.2f}',.14,'#fff') for q in range(8))
def car(x,y,c,rot=0,l=4.4,w=1.85): return f'<g transform="translate({x:.2f} {y:.2f}) rotate({rot:.1f})">'+rect(-l/2+.2,-w/2+.3,l,w,'#000','rx=".6" opacity=".16"')+rect(-l/2,-w/2,l,w,c,'rx=".6" stroke="#55585d" stroke-width=".1"')+rect(-l*.18,-w*.38,l*.42,w*.76,'#3a3d42','rx=".3"')+'</g>'
def scatter(n,ok,rs=(1.7,2.7),gap=.35,box=(0,-72,72,72)):
    out=[];o=''
    for _ in range(n*60):
        if len(out)>=n: break
        x,y,r=random.uniform(box[0],box[2]),random.uniform(box[1],box[3]),random.uniform(*rs)
        if ok(x,y,r) and all(math.hypot(x-a,y-b)>(r+c)*(1-gap*.3) for a,b,c in out): out.append((x,y,r));o+=tr(x,y,r)
    return o
H=math.hypot
# 底：外圈樹林、河、綠帶、車道
g=''.join(tr(*P(random.uniform(96,103),a+random.uniform(-1,1)),random.uniform(1.8,3)) for a in range(0,360,3) if min(abs(a-90),abs(a-270))>7)
g+=circ(0,0,94.4,'#d9d6c8')+circ(0,0,93.8,WA)+''.join(arc(random.uniform(88.5,92.5),a,a+random.uniform(4,9),.35,'#fff',e='opacity=".65" stroke-linecap="round"') for a in range(0,360,8))+circ(0,0,87.2,'#d9d6c8')+circ(0,0,86.6,L1)
g+=''.join(circ(*P(random.choice((87,93.9)),random.uniform(0,360)),random.uniform(.4,.9),random.choice(('#c9cbc6','#e2e2dc','#b4b8b3'))) for _ in range(90))
g+=both(''.join(tr(*P(83.4,a),1.6) for a in range(46,76,6))+''.join(tr(*P(83.4,a),1.6) for a in range(108,180,6)))
g+=circ(0,0,80.3,'#e9e7e0')+circ(0,0,80,RD)+circ(0,0,72,'#e9e7e0')+circ(0,0,71.6,L1)+f'<path d="M-71.6 0A71.6 71.6 0 0 1 71.6 0Z" fill="{L2}"/>'
al=math.degrees(math.atan2(30,70));g+=arc(76,90+al,270-al,8,RP)
g+=both(f'<path d="M97 -4.300Q83 -5.300 77.700 -21.500L79 0L77.700 21.500Q83 5.300 97 4.300Z" fill="#e9e7e0"/>'+rect(84,-4.3,31,8.6,'#e9e7e0')+rect(73,-4,42,8,RD)+f'<path d="M97 -4Q83 -5 77.500 -21L73 0L77.500 21Q83 5 97 4Z" fill="{RD}"/>'+rect(86,-5,9,.7,'#fff')+rect(86,4.3,9,.7,'#fff')+road('M84 0H113',.3,'#f7e3a1')+rect(113.500,-7,2.800,14,D,'rx=".8"'))
g+=arc(76,8,82,.3,'#f7e3a1',e='stroke-dasharray="3 2.500"')+arc(76,278,352,.3,'#f7e3a1',e='stroke-dasharray="3 2.500"')+arc(76,98,262,.3,'#f7e3a1',e='stroke-dasharray="3 2.500"')
# 環道內側植草溝
g+=arc(70.300,93,176,1.5,'#93bd7f')+arc(70.300,184,267,1.5,'#93bd7f')+both(arc(70.300,38,69,1.5,'#93bd7f')+arc(70.300,76,87,1.5,'#93bd7f')+''.join(circ(*P(68.900,a),.38,D) for a in (*range(40,69,7),*range(97,176,7))))
# ── 私人區：車道、坡道、卸貨 ──
g+=road('M0 -72.300V-57',8.600,'#e9e7e0')+road('M-12 -46A12 12 0 0 1 12 -46V-24A12 12 0 0 1 -12 -24Z',6.100,'#e9e7e0')+rect(-19,-13.300,38,5.300,'#e9e7e0')
g+=road('M0 -72.300V-57',8,RP)+road('M-12 -46A12 12 0 0 1 12 -46V-24A12 12 0 0 1 -12 -24Z',5.5,RP)+rect(-3.2,-59,6.4,21,RP)+rect(-18.700,-13,37.4,5,RP)
g+=both(rect(14.600,-25,4.100,14,RP)+rect(14.900,-24.500,3.500,12,'none','stroke="#fff" stroke-width=".3"'))+car(-16.650,-18.500,'#5a9e63',90,7.500,2.500)+car(16.650,-18.500,'#fff',90,6.800,2.400)
g+=rect(-2.8,-38,5.6,16,'#55585d')+rect(-3.300,-38,.5,16.500,'#fff')+rect(2.800,-38,.5,16.500,'#fff')+rect(-3.300,-22,6.600,.9,D)+''.join(road(f'M-1.7 {y}L0 {y+1.5}L1.7 {y}',.45,'#fff') for y in(-35.500,-31,-26.500))
g+=both(''.join(shr(x,y,.95,c) for x,y,c in((6.200,-50,HG),(7.500,-45,'#8cc27a'),(6.500,-41,HG),(7.300,-36,'#8cc27a'),(6.500,-31,HG),(7.200,-26,'#8cc27a'),(5,-20.500,HG),(1.800,-18.500,'#8cc27a')))+road('M12 -44V-41.500m-.9 -1.200l.9 1.200l.9 -1.200',.4,'#fff'))
g+=both(f'<g transform="rotate({-al:.2f})">'+rect(70.900,-1,10.200,2,'#d6336c','stroke="#fff" stroke-width=".5" rx=".6"')+circ(71.300,0,.9,D)+circ(80.700,0,.9,D)+'</g>')
g+=both(''.join(tr(*P(66.300,a),random.uniform(1.9,2.5)) for a in range(99,175,5)))
# ── 左上：順著圓弧排的咖啡樹和果樹、日曬平台 ──
dk=(-28,-14)
free=lambda x,y,m: H(x-dk[0],y-dk[1])>7.300+m and abs(x+y*-1)/1.414>1.500+m
free=lambda x,y,m: H(x-dk[0],y-dk[1])>7.300+m and abs(y-x)/1.414>1.200+m
g+=road('M-24 -10H-19',1.800,W)+road('M-32 -20V-32',0,W)+road('M-33 -19V-19',0,W)+road(f'M-33 -19.200L-36.500 -36.500L-41 -41',0,W)
g+=road('M-28 -28L-43.500 -43.500',1.900,W)+road('M-28 -20V-28',1.900,W)+arc(50.500,186+22,263,1.800,W)
for r in(26,29.500,33,36.500,40,43.500,47):
    a=184
    while a<267:
        x,y=P(r,a)
        if x<-20.500 and y<-5 and free(x,y,.7) and not(abs(x+28)<1.900 and -29<y<-19): g+=circ(x+.25,y+.35,1.150,'#23442f','opacity=".18"')+circ(x,y,1.150,'#2f7a4b')+circ(x-.35,y-.35,.5,'#5a9e63')+circ(x+.45,y+.1,.26,'#d43b3b')+circ(x-.1,y+.55,.26,'#d43b3b')
        a+=2.250/r*57.3
for r in(54.500,60):
    a=196
    while a<266:
        x,y=P(r,a)
        if x<-19 and y<-6 and free(x,y,.9): g+=circ(x+.4,y+.55,2,'#23442f','opacity=".2"')+circ(x,y,2,'#6bab52')+circ(x-.5,y-.5,1.100,'#8cc27a')+''.join(circ(x+u,y+v,.42,'#f29a2e') for u,v in((.9,-.3),(-.7,.8),(.4,1),(-1,-.6)))
        a+=5/r*57.3
g+=circ(*dk,6.900,W)+circ(*dk,6.100,'#fff')+''.join(rect(-32+k*2.300,-17.200,1.600,6,c,'rx=".25" stroke="#c9b79c" stroke-width=".18"') for k,c in enumerate(('#a5673f','#c9975f','#8a4f2d','#b67b4a')))
# ── 右上：員工休息公園 ──
EX,EY=40,-33
g+=road('M19 -10.500H24',1.900,W)+road('M31 -19.500Q32 -22 33 -24',1.900,W)+road('M34 -13H44',1.900,W)+road('M50 -19Q51 -22 49 -25.500',1.900,W)+road('M33.500 -42Q31 -45 28.500 -46.500',1.900,W)
g+=circ(EX,EY,11.900,W)+circ(EX,EY,10,'#a9d597')
g+=f'<g transform="translate({EX} {EY})"><path d="M-7 1.500C-7.500 -4 -3 -6.500 0 -4.500C3 -2.500 6 -6 7.500 -2C9 2.500 5 6.500 1 4.500C-2 3 -6.500 6 -7 1.500Z" fill="#dcebd0"/><path d="M-6 1.200C-6.300 -3 -2.700 -5.300 0 -3.500C3 -1.500 5.600 -4.700 6.500 -1.500C7.500 2 4.500 5.200 1.300 3.500C-1.600 2 -5.700 4.700 -6 1.200Z" fill="{WA}"/><path d="M-4.500 0q1 -.6 2 0M3 -.5q1 -.6 2 0M2.500 2q1 -.6 2 0" fill="none" stroke="#fff" stroke-width=".25"/><path d="M-1 -10.500V10.500" stroke="#000" stroke-width="2" opacity=".12" transform="translate(.3 .3)"/><path d="M-1 -10.500V10.500" stroke="#fff" stroke-width="1.900"/><path d="M-1.950 -10.500V10.500M-.05 -10.500V10.500" stroke="{D}" stroke-width=".18"/></g>'
g+=''.join(shr(EX+8.4*math.cos(q),EY+8.4*math.sin(q),.7+.35*(k%3==0),(HG,'#8cc27a','#eef3dc',PK)[k%4]) for k in range(24) for q in[k*math.pi/12+.1] if abs(8.4*math.cos(q)+1)>1.700)
g+=circ(28,-14,6.900,W)+circ(28,-14,6.100,'#fff')+um(25.400,-15.800,CY)+um(30.600,-15.800,PK)+um(28,-11.400,D)
g+=circ(49.500,-13,6.200,'#dcebc9','stroke="#fff" stroke-width=".55" stroke-dasharray="1.500 1"')+circ(26.800,-49,3.900,W)+arc(3.100,120,240,.9,D,26.800,-49)
okp=lambda x,y,r:x>20.500+r*.6 and y<-3.500-r and H(x,y)<62-r and H(x-EX,y-EY)>12.200+r and H(x-28,y+14)>7+r and H(x-49.500,y+13)>6.300+r and H(x-26.800,y+49)>4+r and not(y>-7.500 and x<50) and not(30<x<45 and -15<y<-11) and not(47<x<53 and -27<y<-18) and not(27<x<35 and -48<y<-40) and not(29<x<35 and -26<y<-18)
g+=scatter(34,okp,(1.500,2.700),box=(20,-60,62,-4))
g+=''.join(shr(x,y,.75,c) for x,y,c in((36,-15.300,HG),(37.700,-15.300,PK),(39.400,-15.300,HG),(41.100,-15.300,'#eef3dc'),(36,-10.700,'#eef3dc'),(37.700,-10.700,HG),(39.400,-10.700,PK),(41.100,-10.700,HG)))
g+=road('M0 -9.700H19.800V-4.600H42.500L46.500 -8.300',1.300,'#12a150')+''.join(road(f'M{x} {y-.45}l.7 .45l-.7 .45',.3,'#fff') for x,y in((4,-9.700),(8,-9.700),(12,-9.700),(16,-9.700),(24,-4.600),(29,-4.600),(34,-4.600),(39,-4.600)))
# ── 分界 ──
g+=both(rect(8.300,-1.700,63,3.400,HG,'rx="1"')+''.join(circ(10+k*2.100,(-.9,.9)[k%2],.95,('#5f9e68','#74ad5c')[k%2]) for k in range(29))+rect(8.300,-.3,63,.6,'#fff'))
# ── 前面：全部以噴水池為圓心 ──
FY=40
g+=both(road('M69.500 24H47',6.400,'#e9e7e0')+road('M71.800 24H47',5.800,RD))
g+=arc(25,0,143,2,W,0,FY)+arc(25,217,360,2,W,0,FY)
g+=road('M-31 25H31',2.200,W)+rect(-15,8,30,5.500,W,'rx="1"')+road('M0 8V72',5,W)+both(road('M14 12Q17 12 18 16V25',2.200,W)+circ(19,16.500,6.200,W)+um(17,14.500,CY)+um(21.300,15,PK)+um(19,19,'#fff'))
g+=circ(0,FY,12,W)+circ(0,FY,11,'none',f'stroke="#ddd3bf" stroke-width=".25"')+circ(0,FY,9.200,'none',f'stroke="#ddd3bf" stroke-width=".25"')+circ(.3,FY+.4,7.300,'#000','opacity=".12"')+circ(0,FY,7.200,'#fff',f'stroke="{D}" stroke-width=".3"')+circ(0,FY,6.300,WA)+circ(0,FY,4.300,'none','stroke="#fff" stroke-width=".25" opacity=".8"')+''.join(circ(*P(4.300,q*30,0,FY),.4,'#fff') for q in range(12))+circ(0,FY,1.700,'#fff','opacity=".85"')+circ(0,FY,.7,WA)
g+=both(arc(17.600,63,117,6.200,'#a9d597',0,FY,'stroke-linecap="round"')+arc(17.600,66,114,2.600,WA,0,FY,'stroke-linecap="round"')+''.join(shr(*P(r,a,0,FY),.7,c) for a,r,c in((64,15.300,PK),(72,15.200,HG),(80,20,'#8cc27a'),(88,15.200,'#eef3dc'),(97,20.100,HG),(104,15.200,PK),(112,20,'#8cc27a'),(68,20,HG),(118,16,HG)))
 +''.join(arc(r,17,48,1,'#fff',0,FY)+arc(r+.65,17,48,.3,'#c8c3b4',0,FY) for r in(16.500,19,21.500)))
# 停車場：透水草磚、車、樹
def lot(sd):
    random.seed(sd);o=rect(30.700,9.700,17.600,30.600,'#e9e7e0','rx="1"')+rect(31,10,17,30,'#c3cfb4','rx=".8"')+rect(36.500,10,6,30,RD)+rect(42.500,21,6,6,RD)
    o+=''.join(road(f'M42.500 {y}h5.500',.22,'#fff') for y in(12.700,15.200,17.700,20.500,27.500,30,32.500,35,37.500))+''.join(road(f'M31 {y}h5.500',.22,'#fff') for y in(13.700,16.200,18.700,21.200,23.700,27.200,29.700,32.200,33.200,34.200,35.200,36.200,37.200,38.200,39.200))
    o+=rect(31.150,10.200,5.250,3.350,'#2f6fd6','rx=".2"')
    o+=''.join(car(45.300,y,c) for y,c in((13.950,'#fff'),(16.450,'#d5d8dc'),(28.750,'#2a2c30'),(33.750,'#fff')))+''.join(car(33.700,y,c) for y,c in((17.450,'#fff'),(22.450,'#8d9299'),(28.450,'#fff')))+''.join(car(33.200,y,c,0,1.900,.55) for y,c in((32.700,D),(33.700,'#fff'),(35.700,D),(36.700,CY),(38.700,D)))
    return o
g+=both(lot(3)+rect(28.300,9.700,1.400,13.600,HG,'rx=".7"')+rect(28.300,26.700,1.400,13.600,HG,'rx=".7"')+rect(30,41.300,19,1.400,HG,'rx=".7"')+rect(30,7.300,19,1.400,HG,'rx=".7"'))
random.seed(11)
def okf(x,y,r):
    if H(x,y)>68.500-r or y<3+r: return 0
    if 20.700-r<y<27.300+r and x>27: return 0
    if 29-r*.3<x<49.500+r*.5 and 7-r<y<43+r: return 0
    if H(x,y-FY)<26.500+r or x<27 and y<27: return 0
    if H(x,y)>60-r and y>55 : return 0
    return x>15
g+=both(scatter(44,okf,(1.600,2.700),box=(14,3,68,66))+''.join(shr(x,y,.9,c) for x,y,c in((58,19,PK),(60,19.300,HG),(62,19,'#8cc27a'),(58,29,HG),(60,28.700,'#eef3dc'),(56,29.200,PK))))
g+=''.join(circ(x,11.2,.45,'#fff')+road(f'M{x} 11.7V12.5H{x+1}',.35,'#fff') for x in(-33.7,33.7))
# 公車站
def bay(out):
    f=1 if out else -1;R0=80 if out else 72;R1=R0+3*f;k=57.3/R0;A=[6,6+9*k,6+24*k,6+39*k];p=[P(R0,A[0]),P(R1,A[1]),P(R1,A[2]),P(R0,A[3])];q=lambda z:f'{z[0]:.2f} {z[1]:.2f}';m=(A[1]+A[2])/2
    o=arc(R1+1.350*f,2,A[2]+1,2.700,W)+f'<path d="M{q(p[0])}L{q(p[1])}A{R1} {R1} 0 0 0 {q(p[2])}L{q(p[3])}A{R0} {R0} 0 0 1 {q(p[0])}Z" fill="#8d9196"/>'+arc(R1+2*f,m-3.500,m+3.500,1.200,D)+arc(R1+.25*f,A[1],A[2],.35,'#f2c230')
    c=P(R1-1.500*f,m);return o+car(c[0],c[1],CY if out else '#fff',-m,11,2.500)
g+=both(bay(False)+bay(True))+rect(-9,64.500,18,7.300,W,'rx="1"')+rect(-6,80.200,12,5.600,W)+''.join(circ(x,70.500,.45,D) for x in(-8,-6,-4,4,6,8))+''.join(rect(-1.950+k*.87,72.2,.45,7.6,'#fff') for k in range(5))
g+=car(*P(74,62),'#fff',-62)+car(*P(78,310),'#2a2c30',50)+both('')
# 店：從上面看到的屋頂
g+=rect(-7.300,-6.900,16,16,'#000','opacity=".2" rx=".3"')+rect(-8,-8,16,16,'#fff',f'stroke="{D}" stroke-width=".35"')+rect(-7.400,-7.400,14.800,14.800,'#f3f4f5')+circ(0,.3,3.700,D)+circ(0,.3,3.350,'none',f'stroke="{CY}" stroke-width=".18"')+circ(0,.3,2.700,'none','stroke="#ff5079" stroke-width=".18"')+rect(-6.800,-6.800,3.300,1.400,'#8d9299','rx=".15"')+rect(1.900,-7,5,2.200,'#fff','stroke="#b9bdc2" stroke-width=".15"')+circ(3,-5.900,.75,'#6e7278')+circ(4.700,-5.900,.75,'#6e7278')+circ(6.200,-6.400,.3,D)+circ(6.200,-5.400,.3,D)
S=5.25;CX=640;CY0=668
X=lambda x:CX+x*S;Z=lambda y:CY0+y*S
t=f'<text x="{CX}" y="{Z(.3)+8:.0f}" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">店</text>'
def dot(x,y,n,c,r=16): return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{c}" stroke="#fff" stroke-width="3"/><text x="{x:.0f}" y="{y+7:.0f}" font-size="19" font-weight="700" fill="#fff" text-anchor="middle">{n}</text>'
def lst(y,head,sub,c,L):
    global t
    t+=f'<text x="1310" y="{y}" font-size="32" font-weight="700" fill="{c}">{head}</text><text x="1310" y="{y+32}" font-size="20" fill="#6e6e73">{sub}</text><path d="M1310 {y+50}H1740" stroke="{c}" stroke-width="3"/>'
    for i,(n,a,b,x,z) in enumerate(L):
        q=y+92+i*68;t+=dot(1328,q-5,n,c)+dot(X(x),Z(z),n,c)+f'<text x="1360" y="{q}" font-size="24" font-weight="700">{a}</text><text x="1360" y="{q+26}" font-size="18" fill="#6e6e73">{b}</text>'
lst(150,'後面・私人區域','店左右用矮牆和綠籬整條隔開',D,[('1','咖啡樹和果樹','一排排順著圓弧種，左上整區',-46,-20),('2','咖啡豆日曬平台','跟右邊休息平台左右對稱',-28,-23.500),('3','員工休息平台','三張桌子，品牌色的傘',28,-23.300),('4','雨水花園和小橋','環形步道繞一圈，旁邊有安靜長椅',53.500,-36),('5','緊急集合草坪','綠色線是逃生通道，從店後門過來',57,-10.500),('6','卸貨區和車道','大車繞一圈，中間下地下停車場',-16.700,-29),('7','閘門','左右各一道，緊急時自動打開',64.500,-34)])
lst(738,'前面・客人活動區域','整片生態公園，都以噴水池為圓心','#d6336c',[('8','噴水池','店門口到車道的正中間',0,51.500),('9','弧形雨水花園','抱著噴水池，左右各一條',21.500,33),('10','看山座位','弧形矮階梯，白天看山、晚上看賽車',14.500,62),('11','戶外座位','店門口左右各一區',28,14),('12','綜合停車場','透水草磚，汽車機車腳踏車都能停',39.500,18),('13','公車站','停車彎，公車不擋車道',36,64.500)])
open('q/full5.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1780" height="1300" font-family="Microsoft JhengHei" fill="{D}"><rect width="1780" height="1300" fill="#fff"/><g transform="translate({CX} {CY0}) scale({S})">{g}</g><text x="36" y="70" font-size="42" font-weight="700">園區總平面圖</text><text x="38" y="106" font-size="22" fill="#6e6e73">第五版・示意圖</text>{t}<path d="M40 1240v10h105v-10" fill="none" stroke="{D}" stroke-width="3"/><text x="92" y="1228" font-size="20" text-anchor="middle">20 公尺</text></svg>')
