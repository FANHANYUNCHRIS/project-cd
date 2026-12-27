S=44; W=1720; H=1010; GY=880
o=[]
def R(x,y,w,h,f,st='none',sw=0,ex=''): o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{f}" stroke="{st}" stroke-width="{sw}" {ex}/>')
def T(x,y,t,s=18,f='#1d1d1f',b=400,a='middle',ex=''): o.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{s}" fill="{f}" font-weight="{b}" text-anchor="{a}" {ex}>{t}</text>')
class V:
    def __init__(s,cx): s.cx=cx
    def r(s,x0,y0,x1,y1,f,st='none',sw=0,ex=''): R(s.cx+x0*S,GY-y1*S,(x1-x0)*S,(y1-y0)*S,f,st,sw,ex)
    def t(s,x,y,*a,**k): T(s.cx+x*S,GY-y*S,*a,**k)
    def man(s,x,y,c='#1d1d1f'): X=s.cx+x*S;Y=GY-y*S; o.append(f'<g fill="{c}"><circle cx="{X}" cy="{Y-1.55*S}" r="{.13*S}"/><rect x="{X-.2*S}" y="{Y-1.38*S}" width="{.4*S}" height="{.75*S}" rx="6"/><rect x="{X-.15*S}" y="{Y-.7*S}" width="{.3*S}" height="{.7*S}" rx="4"/></g>')
    def dim(s,x,y0,y1,t):
        X=s.cx+x*S; a,b=GY-y0*S,GY-y1*S; o.append(f'<path d="M{X} {a}V{b}M{X-6} {a}h12M{X-6} {b}h12" stroke="#6b7078" stroke-width="1.5" fill="none"/>'); T(X+10,(a+b)/2+6,t,17,'#4a4e55',a='start')
WH,BK,GL,SH='#fbfbfc','#1d1d1f','url(#gl)','#e3e6ea'
def shell(v):
    v.r(-8,0,8,16,WH,'#1d1d1f',1.6)
R(0,0,W,H,'#fff'); R(0,GY,W,6,'#c9cdd2')
# 正面
v=V(450); shell(v); FL=[0,5.5,10.2,14.9]
for i,(a,b) in enumerate(((0,5.5),(5.5,10.2),(10.2,14.9))):
    lo=a+(.1 if i==0 else .0); hi=b-.45 if i!=1 else b+.18
    v.r(-7.6,lo,7.6,hi,SH); v.r(-7.6,lo,7.6,hi-.18,GL)          # 內縮的玻璃，上緣一條陰影
    for x in(-5.07,-2.53,2.53,5.07): v.r(x-.03,lo,x+.03,hi-.18,BK)
    if i==2: v.r(-7.6,a-.12,7.6,a+.12,'#e9ebee',BK,1)
    if i==1:
        v.r(-7.6,a,7.6,a+1.1,'#ffffff','#1d1d1f',1,'fill-opacity=".35"'); v.r(-7.6,a+1.06,7.6,a+1.12,BK); v.r(-7.6,14.4,7.6,14.45,'#ffe9b8')
v.r(-1.4,.1,1.4,2.95,BK); v.r(-1.25,.1,-.02,2.8,GL); v.r(.02,.1,1.25,2.8,GL); v.r(-7.6,4.99,7.6,5.05,'#ffe9b8')
v.r(-2.6,3.35,2.6,4.35,BK); v.t(0,3.65,'Project.CD',30,'#fff',b=700)
for a,b in((-7.3,-3.2),(3.2,7.3)): v.r(a,0,b,.42,'#fff','#1d1d1f',1.2); v.r(a+.08,.42,b-.08,.85,'#7fae8c')
v.man(-2.2,0); v.man(2.0,0,'#4a4e55'); v.man(-4,5.5,'#4a4e55'); v.man(4.6,10.2,'#4a4e55')
v.t(0,16.45,'正面（左右完全對稱）',24,b=700)
for y0,y1,t in((0,5.5,'1 樓 5.5'),(5.5,10.2,'2 樓 4.7'),(10.2,14.9,'3 樓 4.7'),(14.9,16,'矮牆 1.1')): v.dim(8.5,y0,y1,t)
o.append(f'<path d="M{450-8*S} {GY+34}H{450+8*S}M{450-8*S} {GY+28}v12M{450+8*S} {GY+28}v12" stroke="#6b7078" stroke-width="1.5"/>'); T(450,GY+58,'16 公尺',17,'#4a4e55')
# 背面（從後面看，左右相反）
v=V(1300); shell(v); m=lambda a,b:(-b,-a)
a,b=m(-7.2,-2.7); v.r(a,.1,b,14.45,GL,BK,3)
for k in range(1,3): v.r(a+(b-a)*k/3-.02,.1,a+(b-a)*k/3+.02,14.45,BK)
import math
for y0,y1,n in((0,5.5,1),(5.5,10.2,1),(10.2,14.9,1)):       # 玻璃後的樓梯
    ym=(y0+y1)/2; xl,xr=a+.35,b-.35
    top=min(y1,14.3)
    o.append(f'<path d="M{v.cx+xl*S} {GY-y0*S-6}L{v.cx+xr*S} {GY-ym*S}L{v.cx+xl*S} {GY-top*S}" fill="none" stroke="#6b7078" stroke-width="7" opacity=".55"/>')
a,b=m(-.35,.95); v.r(a,.1,b,14.45,GL,BK,3); v.t((a+b)/2,7.6,'電梯',15,'#4a4e55')
a,b=m(2.4,6.8); v.r(a,11.0,b,13.9,GL,BK,3)
v.r(-8,2.62,8,2.86,BK); v.r(-7.8,2.58,7.8,2.62,'#ffe9b8')
for (x0,x1),f,t in((m(-2.45,-1.25),'#fff','逃生'),(m(2.1,4.5),'#e9ebee','進出貨'),(m(5.9,7.0),'#fff','廚餘')): v.r(x0,0,x1,2.4,f,BK,2.5); v.t((x0+x1)/2,1.3,t,16)
v.man(-5.2,0,'#4a4e55') if 0 else None
v.t(0,16.45,'背面（貨物、廚餘、逃生各走各的門）',24,b=700)
T(40,H-22,'單位：公尺。設計示意圖，未經建築師簽證。1 樓大門往內縮，2 樓是內凹陽台、上方挑高到 3 樓頂，外框仍是完整正方形。',16,'#55585e',a='start')
open('plan2/4.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Microsoft JhengHei"><defs><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dbeaf0"/><stop offset="1" stop-color="#b9cfd9"/></linearGradient></defs>'+''.join(o)+'</svg>')
