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
 +rect(8.4,-1.6,63.6,3.2,H,'rx=".8"')+rect(8.4,-.35,63.6,.7,D)
 +''.join(tree(*pt(66,q),2.2) for q in range(100,173,6)))
inn=lambda x,y,m=61:math.hypot(x,y)<m
g+=''.join(f'<circle cx="{-x}" cy="{y}" r="2" fill="#6bab52" stroke="#3f7d35" stroke-width=".3"/><circle cx="{-x+.6}" cy="{y-.5}" r=".65" fill="#f29a2e"/><circle cx="{-x-.7}" cy="{y+.5}" r=".65" fill="#f29a2e"/>' for y in(-30,-36,-42,-48,-54) for x in(21,27,33,39,45,51) if inn(x,y))
for y in(-6,-10,-14,-18,-22):
    m=min(58,math.sqrt(61**2-y*y)); g+=rect(-m,y-1.1,m-22,2.2,'#2f7a4b','rx="1.1"')+''.join(f'<circle cx="{-m+1.5+k*2.6:.1f}" cy="{y+(.4 if k%2 else -.4)}" r=".4" fill="#d43b3b"/>' for k in range(int((m-24)/2.6)))
g+=road('M-20 -26H-54',1.8,W)
shr=lambda x,y,r=1.1,c='#8cc27a': f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}"/>'
TC=('#2f7a55','#3f8a5e','#5a9e63','#74ad5c')
def tr(x,y,r,k=1): return f'<circle cx="{x+.5}" cy="{y+.6}" r="{r}" fill="#2b5a40" opacity=".22"/><circle cx="{x}" cy="{y}" r="{r}" fill="{TC[k]}"/><circle cx="{x-r*.25}" cy="{y-r*.25}" r="{r*.55:.2f}" fill="#fff" opacity=".13"/>'
def um(x,y,c): return f'<circle cx="{x+.3}" cy="{y+.4}" r="1.900" fill="#000" opacity=".12"/><circle cx="{x}" cy="{y}" r="1.900" fill="{c}" stroke="#fff" stroke-width=".25"/>'+''.join(f'<path d="M{x} {y}L{x+1.9*math.cos(q*math.pi/4):.2f} {y+1.9*math.sin(q*math.pi/4):.2f}" stroke="#fff" stroke-width=".15"/>' for q in range(8))
EX,EY=39,-32
# 草地底色、步道
g+='<path d="M20 -8H60Q60 -30 44 -46Q34 -55 21 -58Q19 -40 20 -8Z" fill="#b4d3a4"/>'
g+=road('M20 -10H27',2,W)+road('M27 -14Q30 -19 32 -22.500',2,W)+road('M33 -13H45',2,W)+road('M49 -17Q50 -21 47.500 -25',2,W)+road('M33 -41.500Q30 -45 27.500 -46.500',2,W)
# 雨水花園：外圈步道、彎彎的水、小橋
g+=f'<circle cx="{EX}" cy="{EY}" r="11" fill="#9fcf92" stroke="{W}" stroke-width="2"/>'
g+=f'<g transform="translate({EX} {EY})"><path d="M-7 1.500C-7.500 -4 -3 -6.500 0 -4.500C3 -2.500 6 -6 7.500 -2C9 2.500 5 6.500 1 4.500C-2 3 -6.500 6 -7 1.500Z" fill="#fff" opacity=".6"/><path d="M-6 1.200C-6.300 -3 -2.700 -5.300 0 -3.500C3 -1.500 5.600 -4.700 6.500 -1.500C7.500 2 4.500 5.200 1.300 3.500C-1.600 2 -5.700 4.700 -6 1.200Z" fill="#8fd0dc"/><path d="M-1 -10V10" stroke="#fff" stroke-width="1.800"/><path d="M-1.900 -10V10M-.1 -10V10" stroke="{D}" stroke-width=".15"/></g>'
g+=''.join(shr(EX+8.3*math.cos(q),EY+8.3*math.sin(q),.8+.35*(k%3==0),('#5f9e4f','#8cc27a','#dfeccb','#f5b8c9')[k%4]) for k in range(20) for q in [k*math.pi/10+.12] if abs(8.3*math.cos(q)+1)>2)
# 員工平台：半圓
g+=f'<circle cx="28" cy="-13" r="6.300" fill="#fff" stroke="{W}" stroke-width="1.200"/>'+um(25.500,-15,'#3ccfd3')+um(30.500,-15,'#f5b8c9')+um(28,-10.500,'#1d1d1f')
# 集合草坪
g+='<circle cx="49" cy="-11.500" r="6" fill="#d3e8c2" stroke="#fff" stroke-width=".6" stroke-dasharray="1.600 1"/>'
# 安靜角落：圓形長椅
g+=f'<circle cx="26.500" cy="-49" r="3.900" fill="{W}"/><path d="M24 -51A3.200 3.200 0 0 1 29 -51" fill="none" stroke="{D}" stroke-width=".9"/>'
for x,y,r,k in((21.500,-20,2.2,1),(23,-25,2.6,0),(21.500,-31,2.3,2),(24,-36,2.8,1),(21.500,-42,2.3,0),(27,-30,1.700,3),(26,-41,1.700,3),(33,-49,2.4,1),(38,-46.500,2.6,0),(44,-44,2.3,2),(50,-39,2.6,1),(53,-33,2.4,0),(54,-26,2.7,1),(57,-20,2.2,2),(42,-18,1.900,2),(38,-17,1.700,3),(56.500,-6,2.2,0),(21,-54,2.2,1)): g+=tr(x,y,r,k)
g+=''.join(shr(x,y,.9,c) for x,y,c in((34,-9,'#8cc27a'),(36,-9.300,'#f5b8c9'),(38,-9,'#8cc27a'),(40,-9.300,'#dfeccb'),(45,-19.500,'#8cc27a'),(52,-18.500,'#f5b8c9'),(30,-39,'#dfeccb'),(29,-37.500,'#8cc27a'),(31,-52,'#8cc27a'),(23,-46,'#f5b8c9')))
# 逃生通道：店正後方，綠色地面標線，通到集合草坪
g+=road('M0 -10H19.500V-4.400H42.500L45.800 -7',1.500,'#12a150')+''.join(f'<path d="M{x} -10.500L{x+.8} -10L{x} -9.500" fill="none" stroke="#fff" stroke-width=".35"/>' for x in(3,7,11,15))+''.join(f'<path d="M{x} -4.900L{x+.8} -4.400L{x} -3.900" fill="none" stroke="#fff" stroke-width=".35"/>' for x in(23,28,33,38))+rect(-1.600,-9.200,3.2,1.200,'#12a150')
# 客人區
seat=f'<circle cx="18" cy="16" r="6.5" fill="{W}"/>'+''.join(f'<circle cx="{18+a}" cy="{16+b}" r="1.2" fill="#fff" stroke="{D}" stroke-width=".25"/>' for a in(-2.4,2.4) for b in(-2.4,2.4))
rain='<ellipse cx="19.500" cy="39" rx="4.200" ry="8" fill="#8fc79a" stroke="#57a06f" stroke-width=".5"/><ellipse cx="19.500" cy="39" rx="2.300" ry="5" fill="#a8dbe0"/>'
ln=lambda x,y,w=5.5:road(f'M{x} {y}h{w}',.25,'#fff')
lot=rect(31,10,17,30,R)+rect(48,21,21,6,R)+''.join(ln(42.5,y) for y in(10.2,12.7,15.2,17.7,20.2,27.8,30.3,32.8,35.3,37.8))+''.join(ln(31,y) for y in(13.6,16.1,18.6,21.1,23.6,27))+rect(31,10.1,5.5,3.4,'#2f6fd6')+''.join(ln(31,y) for y in(29.500,32))+rect(31.2,32.2,5.1,7.4,'#8d9496')+''.join(ln(31,32+k) for k in range(1,8))
def bay(r0,r1,a0,a1,out):
    # 停車彎：進 15、停 15、出 9
    f=(1 if out else -1);R0=80 if out else 72;R1=R0+3*f;k=57.3/R0;A=[a0,a0+9*k,a0+24*k,a0+39*k];p=[pt(R0,A[0]),pt(R1,A[1]),pt(R1,A[2]),pt(R0,A[3])]
    P0=pt(R1+1.35*f,A[1]);P1=pt(R1+1.35*f,A[2]);q=lambda z:f'{z[0]:.2f} {z[1]:.2f}'
    return f'<path d="M{q(p[0])}L{q(p[1])}A{R1} {R1} 0 0 0 {q(p[2])}L{q(p[3])}A{R0} {R0} 0 0 1 {q(p[0])}Z" fill="#8d9496"/><path d="M{q(P0)}A{R1} {R1} 0 0 0 {q(P1)}" fill="none" stroke="{W}" stroke-width="2.7"/>'+arc(R1+1.7*f,(A[1]+A[2])/2-3,(A[1]+A[2])/2+3,1,D)+arc(R1+1.35*f,2 if not out else 2,A[1],2.7,W)
g+=rect(-14,8,28,5,W)+both(road('M0 16H18',2.4,W)+seat+road('M18 22V25H31M0 25H18',2.4,W)+lot+rain+rect(28.6,10,1.3,13.2,H)+rect(28.6,26.800,1.3,13.2,H)+rect(29,40.6,20,1.4,H)
 +bay(0,0,6,0,False)+bay(0,0,6,0,True)+road('M0 52H16Q26 52 26 42V25',2,W)+''.join(tree(*pt(65,q),2.3) for q in(40,46,52))+''.join(tree(x,y,r) for x,y,r in((33,5.5,2.2),(39,5.5,2.2),(45,5.5,2.2),(52,10,2.4),(53,16,2.2),(60,8,2.5),(59,15,2.3),(51.500,30,2),(33,46,2.4),(40,45,2.4),(35,52,2.3)))+'<ellipse cx="57" cy="33" rx="2.800" ry="4.500" fill="#8fc79a" stroke="#57a06f" stroke-width=".5"/>')
g+=both(''.join(f'<path d="M7 {y}Q13 {y+1.2} 19 {y-1}" fill="none" stroke="#fff" stroke-width="1.1"/>' for y in (56,58.5,61)))+road('M0 8V72',5,W)+f'<circle cx="0" cy="40" r="12" fill="{W}"/><circle cx="0" cy="40" r="7" fill="#fff" stroke="{D}" stroke-width=".4"/><circle cx="0" cy="40" r="6" fill="#7bc6df"/>'+''.join(f'<circle cx="{4*math.cos(q*math.pi/4):.2f}" cy="{40+4*math.sin(q*math.pi/4):.2f}" r=".6" fill="#fff"/>' for q in range(8))+f'<circle cx="0" cy="40" r="1.500" fill="#fff"/>'+both(''.join(tree(x,y,1.8) for x,y in((7,18),(7,60)))*0)+rect(-9,65.500,18,6.3,W,'rx="1"')+''.join(f'<circle cx="{x}" cy="70.600" r=".5" fill="{D}"/>' for x in(-8,-6,-4,4,6,8))+''.join(rect(-1.9+k*.85,72.2,.45,7.6,'#fff') for k in range(5))+rect(-6,80.200,12,5.6,W)
g+=rect(-8,-8,16,16,'#fff',f'stroke="{D}" stroke-width=".7"')
X=lambda x:CX+x*S;Z=lambda y:CY+y*S
t=f'<text x="{CX}" y="{CY+11}" font-size="31" font-weight="700" text-anchor="middle">店</text>'
def dot(x,y,n,c): return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="19" fill="{c}" stroke="#fff" stroke-width="3"/><text x="{x:.0f}" y="{y+8:.0f}" font-size="23" font-weight="700" fill="#fff" text-anchor="middle">{n}</text>'
def lst(y,head,sub,c,L):
    global t
    t+=f'<rect x="1210" y="{y-38}" width="10" height="{75+len(L)*74}" fill="{c}"/><text x="1240" y="{y}" font-size="34" font-weight="700">{head}</text><text x="1240" y="{y+33}" font-size="21" fill="#6e6e73">{sub}</text>'
    for i,(n,a,b,x,z) in enumerate(L):
        q=y+88+i*74;t+=dot(1260,q,n,c)+dot(X(x),Z(z),n,c)+f'<text x="1294" y="{q}" font-size="26" font-weight="700">{a}</text><text x="1294" y="{q+27}" font-size="19" fill="#6e6e73">{b}</text>'
lst(150,'店的後方・私人區域','店左右用矮牆和綠籬整條隔開','#1d1d1f',[('1','水果和咖啡豆種植區','左上：後面果樹、前面咖啡樹',-38,-26),('2','生態園區＋員工休息公園','右上：細節看放大圖',39,-32),('3','車道','繞一圈，大車不用倒車',12,-40),('4','卸貨區','左邊垃圾車、右邊送貨車',-16.6,-18),('5','逃生通道（綠色線）','從店後門走到右上集合草坪',20.500,-4.400),('6','閘門','只有自己的車進得來',u,-v)])
lst(735,'店的下方・客人活動區域','整片都是生態公園','#d6336c',[('7','噴水池','店和車道的正中間，人從兩邊繞過',0,40),('8','生態公園','雨水花園、散步道、看山座位',19.500,39),('9','綜合停車場','左右一樣，汽車機車腳踏車都能停',39.5,30),('10','停車場周圍綠化','四周種樹，加雨水花園',57,33),('11','戶外座位','店門口左右各一區',18,16),('12','公車站','停車彎，公車不擋車道',22,70)])
open('q/full4.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="1300" font-family="Microsoft JhengHei" fill="{D}"><rect width="1640" height="1300" fill="#fff"/><text x="40" y="78" font-size="44" font-weight="700">完整平面圖・第四版</text><g transform="translate({CX} {CY}) scale({S})">{g}</g>{t}</svg>')

Z2=17;ox,oy=-14*Z2,64*Z2
lab=[('員工休息平台',28,-20.800),('緊急集合草坪',52,-3.300),('雨水花園和小橋',39,-19.200),('安靜長椅角落',31,-55),('環形步道',52.500,-43.500),('逃生通道',9.500,-12.500),('店',0,-1.500)]
tt=''.join(f'<g><rect x="{ox*0+(x+12)*Z2-len(n)*14-12:.0f}" y="{(y+66)*Z2-22:.0f}" width="{len(n)*28+24}" height="42" rx="21" fill="#fff" stroke="{D}" stroke-width="2"/><text x="{(x+12)*Z2:.0f}" y="{(y+66)*Z2+9:.0f}" font-size="26" font-weight="700" text-anchor="middle">{n}</text></g>' for n,x,y in lab)
open('q/park.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1330" height="1190" font-family="Microsoft JhengHei" fill="{D}"><rect width="1330" height="1190" fill="#fff"/><g transform="translate({12*Z2} {66*Z2}) scale({Z2})">{g}</g>{tt}<rect x="0" y="0" width="560" height="74" fill="#fff"/><text x="24" y="52" font-size="36" font-weight="700">右上角：生態公園＋員工休息</text></svg>')
