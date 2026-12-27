import math
B='#7bc6df';G='#c2dfb1';R='#a7adae';D='#1d1d1f';W='#e3dfd3';Y='#f4e3a9';H='#57a06f';S=5.7;CX=600;CY=700
rect=lambda x,y,w,h,f,e='':f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {e}/>'
both=lambda s:f'<g>{s}</g><g transform="scale(-1 1)">{s}</g>'
tree=lambda x,y,r=2.6:f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#3f8a5e" stroke="#2f6b48" stroke-width=".3"/>'
pt=lambda r,a:(r*math.sin(math.radians(a)),r*math.cos(math.radians(a)))
def arc(r,a,b,w,c):
    p,q=pt(r,a),pt(r,b);return f'<path d="M{p[0]:.2f} {p[1]:.2f}A{r} {r} 0 0 0 {q[0]:.2f} {q[1]:.2f}" fill="none" stroke="{c}" stroke-width="{w}"/>'
road=lambda d,w,c=R:f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round"/>'
g=''.join(f'<circle r="{r}" fill="{f}"/>' for r,f in ((91.5,B),(84.5,G),(79.5,R),(72.5,G)))
g+=f'<path d="M-72.5 0A72.5 72.5 0 0 1 72.5 0Z" fill="#a3c69a"/>'
g+=road('M-97 0H-73M73 0H97',7)+road('M0 -73V-8',7)+f'<circle r="76" fill="none" stroke="{Y}" stroke-width=".35" stroke-dasharray="3 3"/>'+road('M0 -72V-26M-96 0H-80M80 0H96',.35,Y)
# 私人區
g+='<path d="M-75.4 -9.5A76 76 0 0 1 75.4 -9.5" fill="none" stroke="#6e6e73" stroke-width="7"/><path d="M-75.4 -9.5A76 76 0 0 1 75.4 -9.5" fill="none" stroke="#f4e3a9" stroke-width=".35" stroke-dasharray="3 3"/>'
g+=rect(-14,-26,28,18,R)+rect(-2.8,-26,5.6,18,'#7f8688')+''.join(road(f'M-1.8 {y}L0 {y+1.6}L1.8 {y}',.5,'#fff') for y in (-22,-17,-12))
g+=both(f'<path d="M4.500 -9.500V-19H8.700V-9.500M8.700 -19H12.900V-9.500" fill="none" stroke="#fff" stroke-width=".35"/>'+rect(8.4,-.8,64,1.6,H,'rx=".6"')+rect(69.800,-11,11,2.2,'#d6336c','stroke="#fff" stroke-width=".5" rx=".5"')
 +''.join(tree(*pt(66,a)) for a in range(101,174,7))+''.join(tree(x,y,r) for x,y,r in ((9,-33,2.6),(9,-41,2.6),(9,-49,2.6),(18,-47,2.7),(27,-43,2.8),(36,-38,2.6),(44,-31,2.7),(49,-22,2.6),(52,-13,2.7),(18,-38,2.6),(50,-6,2.4))))
g+=rect(-42,-27,24,20,'#cfe3b4','rx="1"')+''.join(rect(-40.5,y,21,2.2,c,'rx=".6"') for y,c in ((-25.4,'#5f9e4f'),(-21.6,'#86b86a'),(-17.800,'#5f9e4f'),(-14,'#86b86a'),(-10.2,'#5f9e4f')))+rect(-41,-33.5,6,4,'#8a7a66','rx=".5"')
g+=rect(18,-15,24,8,W,'rx="1"')+f'<circle cx="26" cy="-11" r="1.8" fill="#fff" stroke="{D}" stroke-width=".3"/><circle cx="34" cy="-11" r="1.8" fill="#fff" stroke="{D}" stroke-width=".3"/>'+rect(18,-30,24,13,'#c2dfb1','rx="1" stroke="#fff" stroke-width=".6" stroke-dasharray="1.500 1"')
g+=both(rect(47,-1.2,3,2.4,'#fff',f'stroke="{D}" stroke-width=".4"'))
# 客人區
bay=''.join(road(f'M30.4 {y}h5M46.6 {y}h5',.3,'#fff') for y in (13,15.6,18.2,28,30.6,33.2))
rain='<ellipse cx="17" cy="38" rx="8" ry="5.6" fill="#8fc79a" stroke="#57a06f" stroke-width=".5"/><ellipse cx="17" cy="38" rx="5" ry="3" fill="#a8dbe0"/>'
seat=f'<circle cx="17" cy="16" r="6.5" fill="{W}"/>'+''.join(f'<circle cx="{17+a}" cy="{16+b}" r="1.2" fill="#fff" stroke="{D}" stroke-width=".25"/>' for a in(-2.4,2.4) for b in(-2.4,2.4))
g+=rect(-12,8,24,5,W)+both(road('M0 16H17',2.4,W)+seat+road('M17 22V27H30M0 27H17',2,W)+road('M52 24H72',6)+rect(30,10,22,27,R)+bay+rain+rect(29.4,38,23.2,1.4,H)+rect(29.4,7.6,23.2,1.4,H)
 +arc(70.8,3,24,3.4,W)+arc(80.9,3,24,2.8,W)+arc(70.6,12,18,1.2,D)+arc(81.4,12,18,1.2,D)+road('M0 54H16Q27 54 27 43V27',2,W)+''.join(tree(*pt(65,a)) for a in (32,39,46,53,60))+''.join(tree(x,y,r) for x,y,r in ((44,43,2.4),(37,49,2.7),(30,58,2.8),(56,12,2.6),(60,17,2.6),(56,34,2.5))))
g+=both(''.join(f'<path d="M8 {y}Q14 {y+1.2} 20 {y-1}" fill="none" stroke="#fff" stroke-width="1.1"/>' for y in (58,60.5,63)))+road('M0 8V72.5',5,W)+rect(-6,71,12,1.8,W)+''.join(rect(-2.2+k*.9,72.7,.5,6.6,'#fff') for k in range(5))+rect(-6,79.5,12,2.8,W)
g+=''.join(rect(x,-6,2,12,D,'rx=".6"') for x in(-97,95))+rect(-8,-8,16,16,'#fff',f'stroke="{D}" stroke-width=".7"')
X=lambda x:CX+x*S;Z=lambda y:CY+y*S
t=f'<text x="{CX}" y="{CY+11}" font-size="31" font-weight="700" text-anchor="middle">店</text>'
def dot(x,y,n,c): return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="19" fill="{c}" stroke="#fff" stroke-width="3"/><text x="{x:.0f}" y="{y+8:.0f}" font-size="23" font-weight="700" fill="#fff" text-anchor="middle">{n}</text>'
def lst(y,head,sub,c,L):
    global t
    t+=f'<rect x="1210" y="{y-38}" width="10" height="{75+len(L)*74}" fill="{c}"/><text x="1240" y="{y}" font-size="34" font-weight="700">{head}</text><text x="1240" y="{y+33}" font-size="21" fill="#6e6e73">{sub}</text>'
    for i,(n,a,b,x,z) in enumerate(L):
        q=y+88+i*74;t+=dot(1260,q,n,c)+dot(X(x),Z(z),n,c)+f'<text x="1294" y="{q}" font-size="26" font-weight="700">{a}</text><text x="1294" y="{q+27}" font-size="19" fill="#6e6e73">{b}</text>'
lst(165,'店的後方・私人區域','店員、送貨車、垃圾車','#1d1d1f',[('1','閘門','左右入口各一道',75.400,-16),('2','送貨和垃圾車位','左垃圾車、右送貨車，中間下地下室',10.8,-22),('3','香草和水果園','薄荷、迷迭香、檸檬，後面小堆肥區',-30,-17),('4','店員休息區','小平台、兩張桌子',30,-11),('5','緊急集合草地','平常淨空，旁邊小門可以走到前面',30,-23.5)])
lst(690,'店的下方・客人活動區域','客人可以自由走動','#d6336c',[('6','公車站','車道兩側都有，中間走斑馬線',21,68),('7','停車場','左邊汽車、右邊機車腳踏車',41,23.5),('8','戶外座位','店門口左右各一區',17,16),('9','雨水花園','下雨才積水的草地，不是湖',17,38),('10','散步道和草坪','繞一圈，野餐或休息',-27,40),('11','看山座位','矮階梯，白天看山、晚上看賽車',14,60.5)])
open('q/full.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="1290" font-family="Microsoft JhengHei" fill="{D}"><rect width="1640" height="1290" fill="#fff"/><text x="40" y="78" font-size="44" font-weight="700">完整平面圖</text><g transform="translate({CX} {CY}) scale({S})">{g}</g>{t}</svg>')
