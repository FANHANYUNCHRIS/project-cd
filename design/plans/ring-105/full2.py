import math
B='#7bc6df';G='#c2dfb1';R='#a7adae';D='#1d1d1f';W='#e3dfd3';Y='#f4e3a9';H='#57a06f';S=5;CX=600;CY=650
rect=lambda x,y,w,h,f,e='':f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {e}/>'
both=lambda s:f'<g>{s}</g><g transform="scale(-1 1)">{s}</g>'
tree=lambda x,y,r=2.6:f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#3f8a5e" stroke="#2f6b48" stroke-width=".3"/>'
pt=lambda r,a:(r*math.sin(math.radians(a)),r*math.cos(math.radians(a)))
def arc(r,a,b,w,c):
    p,q=pt(r,a),pt(r,b);return f'<path d="M{p[0]:.2f} {p[1]:.2f}A{r} {r} 0 0 0 {q[0]:.2f} {q[1]:.2f}" fill="none" stroke="{c}" stroke-width="{w}"/>'
road=lambda d,w,c=R:f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round"/>'
RB=lambda x,y,w,h,f,e='':rect(x,y,w,h,f,e)
g=''.join(f'<circle r="{r}" fill="{f}"/>' for r,f in ((94,B),(87,G),(80,R),(72,G)))+f'<path d="M-72 0A72 72 0 0 1 72 0Z" fill="#a3c69a"/>'
al=math.degrees(math.atan2(30,70));u,v=76*math.cos(math.radians(al)),76*math.sin(math.radians(al))
g+=f'<path d="M{-u:.2f} {-v:.2f}A76 76 0 0 1 {u:.2f} {-v:.2f}" fill="none" stroke="#6e6e73" stroke-width="8"/>'
g+=both(rect(73,-4,42,8,R)+f'<path d="M97 -4Q83 -5 77.500 -21L74 0L77.500 21Q83 5 97 4Z" fill="{R}"/>'+rect(114,-7,2.4,14,D,'rx=".6"')+road('M82 0H113',.35,Y))
g+=f'<circle r="76" fill="none" stroke="{Y}" stroke-width=".35" stroke-dasharray="3 3"/>'
# 私人區：繞坡道一圈的單行車道，大車不用倒車
g+=road('M0 -72.2V-57',8)+road('M-12 -46A12 12 0 0 1 12 -46V-24A12 12 0 0 1 -12 -24Z',5.5)+rect(-3.2,-58,6.4,20,R)+rect(-18.500,-13,37,5,R)+both(rect(14.700,-25,3.8,14,R)+f'<path d="M14.900 -24.500H18.300V-12.500H14.900Z" fill="none" stroke="#fff" stroke-width=".4"/>')
g+=rect(-2.8,-38,5.6,16,'#6e6e73')+''.join(road(f'M-1.8 {y}L0 {y+1.6}L1.8 {y}',.5,'#fff') for y in (-35,-30.500,-26))+rect(-3.2,-22,6.4,1,D)
g+=both(f'<g transform="rotate({-al:.2f})">'+rect(70.800,-1.1,10.4,2.2,'#d6336c','stroke="#fff" stroke-width=".5" rx=".5"')+'</g>'
 +rect(14,-.8,58,1.6,H,'rx=".6"')+rect(8.4,-.8,1.6,1.6,H)+road('M12 -9V8',2,W)+rect(10,-1.1,4,2.2,'#fff',f'stroke="{D}" stroke-width=".4"')
 +''.join(tree(*pt(65,q)) for q in range(101,172,7))+''.join(tree(x,y,r) for x,y,r in ((20,-52,2.7),(28,-46,2.8),(36,-40,2.6),(44,-33,2.7),(51,-24,2.6),(54,-14,2.7),(21,-42,2.6),(22,-33,2.4),(53,-5,2.4))))
g+=rect(-46,-28,24,20,'#cfe3b4','rx="1"')+''.join(rect(-44.5,y,21,2.2,c,'rx=".6"') for y,c in ((-26.4,'#5f9e4f'),(-22.6,'#86b86a'),(-18.8,'#5f9e4f'),(-15,'#86b86a'),(-11.2,'#5f9e4f')))+rect(-38,-34.5,6,4,'#8a7a66','rx=".5"')
g+=rect(22,-28,24,20,'#c2dfb1','rx="1"')+rect(22,-16,24,8,W,'rx="1"')+''.join(f'<circle cx="{x}" cy="-12" r="1.8" fill="#fff" stroke="{D}" stroke-width=".3"/>' for x in(28,40))
# 客人區
seat=f'<circle cx="18" cy="16" r="6.5" fill="{W}"/>'+''.join(f'<circle cx="{18+a}" cy="{16+b}" r="1.2" fill="#fff" stroke="{D}" stroke-width=".25"/>' for a in(-2.4,2.4) for b in(-2.4,2.4))
rain='<ellipse cx="17" cy="38" rx="8" ry="5.6" fill="#8fc79a" stroke="#57a06f" stroke-width=".5"/><ellipse cx="17" cy="38" rx="5" ry="3" fill="#a8dbe0"/>'
ln=lambda x,y,w=5.5:road(f'M{x} {y}h{w}',.25,'#fff')
lot=rect(31,10,17,30,R)+rect(48,21,21,6,R)+''.join(ln(42.5,y) for y in(10.2,12.7,15.2,17.7,20.2,27.8,30.3,32.8,35.3,37.8))+''.join(ln(31,y) for y in(13.6,16.1,18.6,21.1,23.6,27))+rect(31,10.1,5.5,3.4,'#2f6fd6')+rect(31.2,27.2,5.1,9.6,'#8d9496')+''.join(ln(31,27+k,5.5) for k in range(1,11))
def bay(r0,r1,a0,a1,out):
    # 停車彎：進 15、停 15、出 9
    f=(1 if out else -1);R0=80 if out else 72;R1=R0+3*f;k=57.3/R0;A=[a0,a0+9*k,a0+24*k,a0+39*k];p=[pt(R0,A[0]),pt(R1,A[1]),pt(R1,A[2]),pt(R0,A[3])]
    P0=pt(R1+1.35*f,A[1]);P1=pt(R1+1.35*f,A[2]);q=lambda z:f'{z[0]:.2f} {z[1]:.2f}'
    return f'<path d="M{q(p[0])}L{q(p[1])}A{R1} {R1} 0 0 0 {q(p[2])}L{q(p[3])}A{R0} {R0} 0 0 1 {q(p[0])}Z" fill="#8d9496"/><path d="M{q(P0)}A{R1} {R1} 0 0 0 {q(P1)}" fill="none" stroke="{W}" stroke-width="2.7"/>'+arc(R1+1.7*f,(A[1]+A[2])/2-3,(A[1]+A[2])/2+3,1,D)+arc(R1+1.35*f,2 if not out else 2,A[1],2.7,W)
g+=rect(-14,8,28,5,W)+both(road('M0 16H18',2.4,W)+seat+road('M18 22V25H31M0 25H18',2.4,W)+lot+rain+rect(28.6,10,1.3,13.2,H)+rect(28.6,26.800,1.3,13.2,H)+rect(29,40.6,20,1.4,H)
 +bay(0,0,6,0,False)+bay(0,0,6,0,True)+road('M0 52H16Q26 52 26 42V25',2,W)+''.join(tree(*pt(64,q)) for q in(41,47,53))+''.join(tree(x,y,r) for x,y,r in((55,13,2.6),(61,14,2.6),(54,34,2.5),(35,47,2.6),(33,53,2.5))))
g+=both(''.join(f'<path d="M7 {y}Q13 {y+1.2} 19 {y-1}" fill="none" stroke="#fff" stroke-width="1.1"/>' for y in (56,58.5,61)))+road('M0 8V72',5,W)+rect(-9,65.500,18,6.3,W,'rx="1"')+''.join(f'<circle cx="{x}" cy="70.600" r=".5" fill="{D}"/>' for x in(-8,-6,-4,4,6,8))+''.join(rect(-1.9+k*.85,72.2,.45,7.6,'#fff') for k in range(5))+rect(-6,80.200,12,5.6,W)
g+=rect(-8,-8,16,16,'#fff',f'stroke="{D}" stroke-width=".7"')
X=lambda x:CX+x*S;Z=lambda y:CY+y*S
t=f'<text x="{CX}" y="{CY+11}" font-size="31" font-weight="700" text-anchor="middle">店</text>'
def dot(x,y,n,c): return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="19" fill="{c}" stroke="#fff" stroke-width="3"/><text x="{x:.0f}" y="{y+8:.0f}" font-size="23" font-weight="700" fill="#fff" text-anchor="middle">{n}</text>'
def lst(y,head,sub,c,L):
    global t
    t+=f'<rect x="1210" y="{y-38}" width="10" height="{75+len(L)*74}" fill="{c}"/><text x="1240" y="{y}" font-size="34" font-weight="700">{head}</text><text x="1240" y="{y+33}" font-size="21" fill="#6e6e73">{sub}</text>'
    for i,(n,a,b,x,z) in enumerate(L):
        q=y+88+i*74;t+=dot(1260,q,n,c)+dot(X(x),Z(z),n,c)+f'<text x="1294" y="{q}" font-size="26" font-weight="700">{a}</text><text x="1294" y="{q+27}" font-size="19" fill="#6e6e73">{b}</text>'
lst(150,'店的後方・私人區域','店員、送貨車、垃圾車','#1d1d1f',[('1','閘門','退到離路口約 30 公尺，不擋路',u,-v),('2','繞一圈的車道','大車不用倒車，左垃圾、右送貨',12,-40),('3','地下停車場坡道','移開後門，店門外改成平地',0,-30),('4','香草和水果園','後面角落是小堆肥區',-34,-18),('5','店員休息區','平台、桌子和草地',34,-12),('6','逃生小門','店左右各一扇，直接走到前面',12,-3.5)])
lst(735,'店的下方・客人活動區域','客人可以自由走動','#d6336c',[('7','停車場','兩邊一樣：汽車、機車、無障礙',39.5,32),('8','戶外座位','店門口左右各一區',18,16),('9','雨水花園','接住停車場和路面的雨水',17,38),('10','看山座位','白天看山、晚上看賽車',13,58.5),('11','公車停車彎','公車靠邊停，不擋車道',22,70),('12','緩衝廣場','擋車柱，小孩不會衝到車道',-6,66.5)])
open('q/full2.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="1300" font-family="Microsoft JhengHei" fill="{D}"><rect width="1640" height="1300" fill="#fff"/><text x="40" y="78" font-size="44" font-weight="700">完整平面圖・第二版</text><g transform="translate({CX} {CY}) scale({S})">{g}</g>{t}</svg>')
