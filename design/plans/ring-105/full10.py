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
g+=both(''.join(tr(*P(83.4,a),1.6) for a in range(48,76,6))+''.join(tr(*P(83.4,a),1.6) for a in range(108,180,6)))
g+=circ(0,0,80.3,'#e9e7e0')+circ(0,0,80,RD)+circ(0,0,72,'#e9e7e0')+circ(0,0,71.6,L1)+f'<path d="M-71.6 0A71.6 71.6 0 0 1 71.6 0Z" fill="{L2}"/>'
al=38;g+=arc(76,90+al,270-al,8,RP)
g+=both(f'<path d="M97 -4.300Q83 -5.300 77.700 -21.500L79 0L77.700 21.500Q83 5.300 97 4.300Z" fill="#e9e7e0"/>'+rect(84,-4.3,31,8.6,'#e9e7e0')+rect(73,-4,42,8,RD)+f'<path d="M97 -4Q83 -5 77.500 -21L73 0L77.500 21Q83 5 97 4Z" fill="{RD}"/>'+rect(86,-5,9,.7,'#fff')+rect(86,4.3,9,.7,'#fff')+road('M84 0H113',.3,'#f7e3a1')+rect(113.500,-7,2.800,14,D,'rx=".8"'))
g+=arc(76,8,82,.3,'#f7e3a1',e='stroke-dasharray="3 2.500"')+arc(76,278,352,.3,'#f7e3a1',e='stroke-dasharray="3 2.500"')+arc(76,98,262,.3,'#f7e3a1',e='stroke-dasharray="3 2.500"')
# 環道內側植草溝
g+=arc(70.300,93,176,1.5,'#93bd7f')+arc(70.300,184,267,1.5,'#93bd7f')+both(arc(70.300,49,58,1.5,'#93bd7f')+arc(70.300,66,87,1.5,'#93bd7f')+''.join(circ(*P(68.900,a),.38,D) for a in (51,57,68,75,82,*range(97,176,7))))
# ── 私人區：車道、坡道、卸貨 ──
g+=road('M0 -72.300V-57',8.600,'#e9e7e0')+road('M-12 -46A12 12 0 0 1 12 -46V-25.500A12 12 0 0 1 -12 -25.500Z',6.100,'#e9e7e0')
g+=road('M0 -72.300V-57',8,RP)+road('M-12 -46A12 12 0 0 1 12 -46V-25.500A12 12 0 0 1 -12 -25.500Z',5.5,RP)+rect(-3.2,-59,6.4,9,RP)
g+=both('<path d="M14 -43L18.700 -37V-23L14 -17Z" fill="'+RP+'"/>'+rect(15.100,-37,3.300,14,'none','stroke="#fff" stroke-width=".3"'))+car(-16.750,-30,'#5a9e63',90,7.500,2.500)+car(16.750,-30,'#fff',90,6.800,2.400)
g+=rect(-2,-50,4,28,'#55585d')+rect(-2,-50,4,3,'#6b6f75')+rect(-2,-25,4,3,'#6b6f75')+rect(-2.500,-50,.5,28.500,'#fff')+rect(2,-50,.5,28.500,'#fff')+rect(-2.500,-22,5,.9,D)+f'<path d="M0 -21C0 -14 5.600 -17 5.600 -8" fill="none" stroke="#fff" stroke-width=".35" stroke-dasharray="1.200 .9"/>'+circ(-3.300,-50,.55,'#e0322b')+circ(3.300,-50,.55,'#12a150')+''.join(road(f'M-1 {y}l1 1.200l1 -1.200',.4,'#fff') for y in(-44,-37,-30))
g+=both(''.join(shr(x,y,.95,c) for x,y,c in((6.200,-50,HG),(7.500,-45,'#8cc27a'),(6.500,-41,HG),(7.300,-36,'#8cc27a'),(6.500,-31,HG),(7.200,-26,'#8cc27a'),(5,-20.500,HG),(1.800,-18.500,'#8cc27a'))))+road('M-12 -46V-43.500m-.9 -1.200l.9 1.200l.9 -1.200',.4,'#fff')+road('M12 -43.500V-46m-.9 1.200l.9 -1.200l.9 1.200',.4,'#fff')+rect(-24,-10.300,48,2.300,W)+both(road('M19.500 -37V-9',1.500,W))+rect(-2,-51.200,4,.6,'#fff')
g+=both(f'<g transform="rotate({-al:.2f})">'+rect(70.900,-1,10.200,2,'#d6336c','stroke="#fff" stroke-width=".5" rx=".6"')+circ(71.300,0,.9,D)+circ(80.700,0,.9,D)+'</g>')
g+=both(''.join(tr(*P(66.300,a),random.uniform(1.9,2.5)) for a in range(99,175,5)))
# ── 左上：順著圓弧排的咖啡樹和果樹、日曬平台 ──
dk=(-28,-14)
free=lambda x,y,m: H(x-dk[0],y-dk[1])>7.300+m and abs(x+y*-1)/1.414>1.500+m
free=lambda x,y,m: H(x-dk[0],y-dk[1])>7.300+m and abs(y-x)/1.414>1.200+m
g+=road('M-24 -10V-9',1.800,W)+road('M-32 -20V-32',0,W)+road('M-33 -19V-19',0,W)+road(f'M-33 -19.200L-36.500 -36.500L-41 -41',0,W)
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
g+=road('M24 -10V-9',1.900,W)+road('M31 -19.500Q32 -22 33 -24',1.900,W)+road('M34 -13H44',1.900,W)+road('M50 -19Q51 -22 49 -25.500',1.900,W)+road('M33.500 -42Q31 -45 28.500 -46.500',1.900,W)
g+=circ(EX,EY,11.900,W)+circ(EX,EY,10,'#a9d597')
g+=f'<g transform="translate({EX} {EY})"><path d="M-7 1.500C-7.500 -4 -3 -6.500 0 -4.500C3 -2.500 6 -6 7.500 -2C9 2.500 5 6.500 1 4.500C-2 3 -6.500 6 -7 1.500Z" fill="#dcebd0"/><path d="M-6 1.200C-6.300 -3 -2.700 -5.300 0 -3.500C3 -1.500 5.600 -4.700 6.500 -1.500C7.500 2 4.500 5.200 1.300 3.500C-1.600 2 -5.700 4.700 -6 1.200Z" fill="{WA}"/><path d="M-4.500 0q1 -.6 2 0M3 -.5q1 -.6 2 0M2.500 2q1 -.6 2 0" fill="none" stroke="#fff" stroke-width=".25"/><path d="M-1 -10.500V10.500" stroke="#000" stroke-width="2" opacity=".12" transform="translate(.3 .3)"/><path d="M-1 -10.500V10.500" stroke="#fff" stroke-width="2.100"/><path d="M-1.950 -10.500V10.500M-.05 -10.500V10.500" stroke="{D}" stroke-width=".18"/></g>'
g+=''.join(shr(EX+8.4*math.cos(q),EY+8.4*math.sin(q),.7+.35*(k%3==0),(HG,'#8cc27a','#eef3dc',PK)[k%4]) for k in range(24) for q in[k*math.pi/12+.1] if abs(8.4*math.cos(q)+1)>1.700)
g+=circ(28,-14,6.900,W)+circ(28,-14,6.100,'#fff')+um(25.400,-15.800,CY)+um(30.600,-15.800,PK)+um(28,-11.400,D)
g+=circ(49.500,-13,6.200,'#dcebc9','stroke="#fff" stroke-width=".55" stroke-dasharray="1.500 1"')+circ(26.800,-49,3.900,W)+arc(3.100,120,240,.9,D,26.800,-49)
okp=lambda x,y,r:x>20.500+r*.6 and y<-3.500-r and H(x,y)<62-r and H(x-EX,y-EY)>12.200+r and H(x-28,y+14)>7+r and H(x-49.500,y+13)>6.300+r and H(x-26.800,y+49)>4+r and not(y>-7.500 and x<50) and not(30<x<45 and -15<y<-11) and not(47<x<53 and -27<y<-18) and not(27<x<35 and -48<y<-40) and not(29<x<35 and -26<y<-18)
g+=scatter(34,okp,(1.500,2.700),box=(20,-60,62,-4))
g+=''.join(shr(x,y,.75,c) for x,y,c in((36,-15.300,HG),(37.700,-15.300,PK),(39.400,-15.300,HG),(41.100,-15.300,'#eef3dc'),(36,-10.700,'#eef3dc'),(37.700,-10.700,HG),(39.400,-10.700,PK),(41.100,-10.700,HG)))
esc=lambda d:road(d,1.500,'#12a150')
g+=esc('M-13 -9.100H22V-4.600H49.500V-8')+esc('M49.500 -4.600V3.500H13')+''.join(road(f'M{x} {y-.45}l{.7*k} .45l{-.7*k} .45',.3,'#fff') for x,y,k in((4,-9.100,1),(8,-9.100,1),(-4,-9.100,-1),(-8,-9.100,-1),(18,-9.100,1),(28,-4.600,1),(34,-4.600,1),(40,-4.600,1),(46,-4.600,1)))
# ── 分界 ──
g+=both(rect(8.300,-1.700,63,3.400,HG,'rx="1"')+''.join(circ(10+k*2.100,(-.9,.9)[k%2],.95,('#5f9e68','#74ad5c')[k%2]) for k in range(29))+rect(8.300,-.3,63,.6,'#fff')+rect(12,-1.900,2,3.800,W)+road('M13 -9V8.500',1.500,'#12a150')+rect(11.700,-.35,2.600,.7,'#fff','stroke="#0c7a3c" stroke-width=".3"'))+rect(48.500,-1.900,2,3.800,W)+rect(-50.500,-1.900,2,3.800,W)+esc('M49.500 -2.500V3.500')+''.join(rect(x,-.35,2.600,.7,'#fff','stroke="#0c7a3c" stroke-width=".3"') for x in(48.200,-50.800))
g+=rect(8,-2.200,4.200,4.400,L1)+rect(9.400,-6.400,2.200,7.600,'#fff',f'stroke="{D}" stroke-width=".3"')+''.join(rect(9.700,-5.900+k*.8,1.600,.3,'#b9bdc2') for k in range(8))+rect(8,-.3,1.400,.6,'#fff')+rect(11.600,-.3,.7,.6,'#fff')+road('M10.500 1.600V8.200',1.500,'#12a150')
# ── 前面：全部以噴水池為圓心 ──
FY=40
g+=both(road('M62.500 34.100H47',7.600,'#e9e7e0')+road('M65.500 34.100H47',7,RD)+rect(14,7.900,28.500,6,'#dcdad2')+rect(36.500,7.600,11.500,7.900,RD)+road('M45.200 9.700V14.300M43.700 11.200L45.200 9.700L46.700 11.200',.3,'#fff','opacity=".0"')+''.join(circ(30,y,.4,D) for y in(8.700,10.900,13.100)))
g+=arc(25,0,143,2,W,0,FY)+arc(25,217,360,2,W,0,FY)
g+=road('M-31 25H31',2.200,W)+rect(-15,8,30,5.900,W)+road('M0 8V72',6,W)+both(road('M14 12Q17 12 18 16V25',2.200,W)+circ(19,20.600,6.200,W)+um(17,18.800,CY)+um(21.300,19.200,PK)+um(22.300,23.400,'#fff'))
g+=circ(0,FY,12,W)+circ(0,FY,11,'none',f'stroke="#ddd3bf" stroke-width=".25"')+circ(0,FY,9.200,'none',f'stroke="#ddd3bf" stroke-width=".25"')+circ(.3,FY+.4,7.300,'#000','opacity=".12"')+circ(0,FY,7.200,'#fff',f'stroke="{D}" stroke-width=".3"')+circ(0,FY,6.300,WA)+circ(0,FY,4.300,'none','stroke="#fff" stroke-width=".25" opacity=".8"')+''.join(circ(*P(4.300,q*30,0,FY),.4,'#fff') for q in range(12))+circ(0,FY,1.700,'#fff','opacity=".85"')+circ(0,FY,.7,WA)
g+=both(arc(17.600,63,117,6.200,'#a9d597',0,FY,'stroke-linecap="round"')+arc(17.600,66,114,2.600,WA,0,FY,'stroke-linecap="round"')+''.join(shr(*P(r,a,0,FY),.7,c) for a,r,c in((64,15.300,PK),(72,15.200,HG),(80,20,'#8cc27a'),(88,15.200,'#eef3dc'),(97,20.100,HG),(104,15.200,PK),(112,20,'#8cc27a'),(68,20,HG),(118,16,HG)))
 +''.join(arc(r,17,48,1,'#fff',0,FY)+arc(r+.65,17,48,.3,'#c8c3b4',0,FY) for r in(16.500,19,21.500)))
g+=rect(-10,8.400,20,5,'none','stroke="#e0322b" stroke-width=".35" stroke-dasharray="1 .6"')
# 停車場：透水草磚、車、樹
def lot(sd):
    random.seed(sd);o=rect(30.200,13.700,18.100,30.600,'#e9e7e0','rx="1"')+rect(30.500,14,17.500,30,'#c3cfb4','rx=".8"')+rect(36.500,13,6,31,RD)+rect(42.400,13,5.600,2.500,RD)+rect(42.500,30.600,6.500,7,RD)+rect(30.500,24,6,2.500,W)+''.join(rect(36.900+k*.95,24.200,.5,2.100,'#fff') for k in range(6))
    o+=''.join(road(f'M42.500 {y}h5.500',.22,'#fff') for y in(15.500,18,20.500,23,25.500,28,30.500,37.700,40.200,42.700))+''.join(road(f'M30.500 {y}h6',.22,'#fff') for y in(23.900,26.500,29,31.500,34))+''.join(road(f'M{x} {y}h2',.14,'#fff') for x in(30.500,34.500) for y in range(35,44))
    o+=rect(30.500,13.900,6,4,W)+f'<path d="M36.600 13.800V17.900L32.500 13.800Z" fill="{RD}"/>'+rect(30.500,17.900,6,3.500,'#2f6fd6','rx=".2"')+f'<path d="M42.400 28V30.700H45.200Z" fill="{RD}"/>'+''.join(road(f'M{31+k*.8} 22.700v1.100',.2,D) for k in range(7))
    o+=''.join(car(45.300,y,c) for y,c in((16.750,'#fff'),(19.250,'#d5d8dc'),(26.750,'#2a2c30'),(38.950,'#fff')))+''.join(car(33.500,y,c) for y,c in((22.650,'#fff'),(27.750,'#8d9299'),(32.750,'#fff')))+''.join(car(x,y,c,0,1.700,.5) for x,y,c in((31.500,35.500,D),(31.500,37.500,'#fff'),(35.500,36.500,D),(35.500,39.500,CY),(31.500,41.500,D)))
    return o
g+=both(lot(3)+rect(28.300,14.300,1.400,8.900,HG,'rx=".7"')+rect(28.300,27,1.400,17,HG,'rx=".7"')+rect(30,45.300,19,1.400,HG,'rx=".7"')+rect(30,6.200,18,1.300,HG,'rx=".6"'))
g+=''.join(circ(x,18.900,.45,'#fff')+road(f'M{x} 19.400V20.200H{x+1}',.35,'#fff') for x in(-33.5,33.5))
random.seed(11)
def okf(x,y,r):
    if H(x,y)>68.500-r or y<3+r: return 0
    if 30.700-r<y<37.300+r and x>27 or y<5+r: return 0
    if 29-r*.3<x<49.500+r*.5 and 5.500-r<y<47+r: return 0
    if H(x,y-FY)<26.500+r or x<29.500+r and y<27: return 0
    if H(x,y)>64.500-r and y>42: return 0
    return x>15
g+=both(scatter(44,okf,(1.600,2.700),box=(14,3,68,66))+''.join(shr(x,y,.9,c) for x,y,c in((53,29.300,PK),(55,29.600,HG),(57,29.300,'#8cc27a'),(52,38.700,HG),(54,38.400,'#eef3dc'),(56,38.900,PK))))
ZEB=''.join(f'<path d="M-2 {72.6+k*1.2:.2f}L2 {73.6+k*1.2:.2f}v.5L-2 {73.1+k*1.2:.2f}Z" fill="#fff"/>' for k in range(6))+rect(-2.300,72,.25,8,'#fff')+rect(2.050,72,.25,8,'#fff')
# 公車站
def bay(out,near):
    f=1 if out else -1;R0=80 if out else 72;R1=R0+3*f;k=57.3/R0;A=[(30-near)*k,30*k,45*k,(45+24-near)*k];p=[P(R0,A[0]),P(R1,A[1]),P(R1,A[2]),P(R0,A[3])];q=lambda z:f'{z[0]:.2f} {z[1]:.2f}';m=(A[1]+A[2])/2
    o=arc(R1+1.350*f,2,A[2]+1,2.700,W)+f'<path d="M{q(p[0])}L{q(p[1])}A{R1} {R1} 0 0 0 {q(p[2])}L{q(p[3])}A{R0} {R0} 0 0 1 {q(p[0])}Z" fill="#8d9196"/>'+arc(R1+2*f,m-3.500,m+3.500,1.200,D)+arc(R1+.25*f,A[1],A[2],.35,'#f2c230')
    c=P(R1-1.500*f,m);return o+car(c[0],c[1],CY,-m,11,2.500)
g+=bay(False,9)+bay(True,15)+f'<g transform="scale(-1 1)">{bay(False,15)+bay(True,9)}</g>'+rect(-9,64.500,18,7.300,W,'rx="1"')+rect(-6,80.200,12,5.600,W)+''.join(circ(x,70.500,.45,D) for x in(-8,-6,-4,4,6,8))+rect(-3.500,72,7,8,'#8a5a5a','opacity=".55"')+ZEB+both(arc(80.300,2.500,9,.35,D)+arc(71.700,7,9,.35,D))
g+=car(*P(74,62),'#fff',-62)+car(*P(78,310),'#2a2c30',50)+both('')
def ar(R,a,k):
    x,y=P(R,a);return f'<g transform="translate({x:.2f} {y:.2f}) rotate({-a:.1f}) scale({k} 1)"><path d="M-2 -.28H.6V-1L2.4 0L.6 1V.28H-2Z" fill="#fff"/></g>'
g+=''.join(ar(78,a,1)+ar(74,a,-1) for a in(-18,18))
# 斑馬線雙閃黃燈
g+=''.join(circ(x+d,y,.62,'#f5b400','stroke="#1d1d1f" stroke-width=".25"') for x in(-5.300,5.300) for y in(71,81) for d in(-.7,.7))
# 逃生接到大馬路
g+=both(f'<path d="M13 8.500V13.500L15 20A25 25 0 0 1 0 65V71.500" fill="none" stroke="#12a150" stroke-width=".7" stroke-dasharray="1.600 1.100"/>')
# 慢字、當心行人標誌
for a, R, f in ((-27, 78, 1), (27, 74, -1)):
    x, y = P(R, a); g += f'<text transform="translate({x:.2f} {y:.2f}) rotate({-a + 90 * f:.1f}) scale(1.15 1.7)" font-size="2" font-weight="700" fill="#fff" text-anchor="middle" y=".7">慢</text>'
for a, R in ((-33, 81.6), (33, 70.4)):
    x, y = P(R, a); g += f'<path d="M{x:.2f} {y - 1.5:.2f}l1.5 2.6h-3Z" fill="#fff" stroke="#e0322b" stroke-width=".5" stroke-linejoin="round"/>'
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
lst(150,'後面・私人區域','矮牆和綠籬隔開，左右都留緊急門',D,[('1','咖啡樹和果樹','一排排順著圓弧種，左上整區',-46,-20),('2','咖啡豆日曬平台','跟右邊休息平台左右對稱',-28,-23.500),('3','員工休息平台','走路回店不用穿過車道',28,-23.300),('4','雨水花園和小橋','小橋兩邊有欄杆，旁邊有安靜長椅',52.500,-29),('5','緊急集合草坪','綠色線是逃生路線，店右邊有地下逃生梯',58,-14),('6','卸貨區和車道','坡道單線，長 28 公尺，兩端是緩坡',-21.500,-30),('7','閘門','離路口遠一點，大車等開門不擋路',66,-52)])
lst(738,'前面・客人活動區域','紅色虛線是消防車位置，從停車場直接開過去','#d6336c',[('8','噴水池','水很淺，水中的電要裝漏電保護',0,51.500),('9','弧形雨水花園','抱著噴水池，左右各一條',21.500,33),('10','看山座位','弧形矮階梯，白天看山、晚上看賽車',14.500,62),('11','戶外座位','店門口左右各一區',28,20),('12','綜合停車場','轉角切開，消防車好轉彎',39.500,40),('13','公車站','兩個方向各兩站，斑馬線前有當心行人標誌',49,59)])
open('q/full10.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1780" height="1300" font-family="Microsoft JhengHei" fill="{D}"><rect width="1780" height="1300" fill="#fff"/><g transform="translate({CX} {CY0}) scale({S})">{g}</g><text x="36" y="70" font-size="42" font-weight="700">園區總平面圖</text><text x="38" y="106" font-size="22" fill="#6e6e73">第十版・示意圖</text>{t}<path d="M40 1240v10h105v-10" fill="none" stroke="{D}" stroke-width="3"/><text x="92" y="1228" font-size="20" text-anchor="middle">20 公尺</text></svg>')
