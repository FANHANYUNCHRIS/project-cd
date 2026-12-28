K='#1d1d1f'; S=34; o=[]; X0,Y0=120,860
def R(x,y,w,h,f,s='none',sw=0,e=''): o.append(f'<rect x="{X0+x*S:.1f}" y="{Y0-(y+h)*S:.1f}" width="{w*S:.1f}" height="{h*S:.1f}" fill="{f}" stroke="{s}" stroke-width="{sw}" {e}/>')
def T(x,y,t,z=20,c=K,b=400,a='start'): o.append(f'<text x="{X0+x*S:.1f}" y="{Y0-y*S:.1f}" font-size="{z}" fill="{c}" font-weight="{b}" text-anchor="{a}">{t}</text>')
def P(x,y,c=K): R(x-.2,y,.4,.8,c,e='rx="4"'); R(x-.24,y+.75,.48,.65,c,e='rx="5"'); o.append(f'<circle cx="{X0+x*S:.1f}" cy="{Y0-(y+1.58)*S:.1f}" r="{.15*S:.1f}" fill="{c}"/>')
gl='#cfe2e8'; F=[0,5,9.6,14.2,18.8,20]
R(-3,-.18,50,.18,'#c9cbd1'); R(0,0,20,20,'#fbfbfc',K,3)
R(.5,.15,19,4.35,gl); R(.5,5,19,4.35,gl); R(.5,9.8,19,4.1,gl); R(.5,14.4,19,4.1,gl)
for x in(3.7,6.9,13.1,16.3): 
    for a,h in((.15,4.35),(5,4.35),(9.8,4.1),(14.4,4.1)): R(x-.04,a,.08,h,K)
R(.5,9.35,19,.45,'#fff',K,1.5); R(.5,13.9,19,.5,'#fff',K,1.5); R(.5,4.5,19,.5,'#fff')
R(.5,5,19,1.1,'#e6f0f3',K,1.5,'opacity=".85"'); R(.5,6.08,19,.08,K)
R(6.9,3.35,6.2,1.05,K); T(10,3.68,'Project.CD',27,'#fff',600,'middle'); R(8.5,0,3,2.7,gl,K,5); R(9.97,0,.06,2.7,K)
for x in(1,14): R(x,0,5,.5,'#fff',K,1.5); R(x+.1,.5,4.8,.45,'#7fae8a')
for x,y in((7.6,0),(12.6,0),(3,5),(8.5,5),(11.3,5),(17.5,5),(15,9.8),(5,14.4)): P(x,y,'#3a3d42')
# 舊外框
R(2,0,16,16,'none','#d6336c',3,'stroke-dasharray="10 8"'); T(17.8,15.35,'紅虛線＝現在 16 公尺',17,'#d6336c',700,'end')
N=[('1 樓　櫃檯和商品販賣','5.0'),('2 樓　客人用餐（新增）','4.6'),('3 樓　咖啡甜點製作','4.6'),('4 樓　員工休息室、辦公室','4.6'),('矮牆','1.2')]
for i,(n,h) in enumerate(N):
    y0,y1=F[i],F[i+1]; o.append(f'<path d="M{X0+20.8*S} {Y0-y0*S}V{Y0-y1*S}M{X0+20.6*S} {Y0-y0*S}h{.4*S}M{X0+20.6*S} {Y0-y1*S}h{.4*S}" stroke="#6b7078" stroke-width="2" fill="none"/>')
    m=(y0+y1)/2-.2; T(21.4,m,h,22,'#0b8f93' ,700); T(23.2,m,n,24,'#d6336c' if i==1 else K,700)
T(10,-1.25,'寬 20 × 深 20 × 高 20 公尺',24,K,700,'middle')
open('c20/el.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1330" height="980" font-family="Microsoft JhengHei"><rect width="100%" height="100%" fill="#fff"/><text x="60" y="70" font-size="38" font-weight="700" fill="{K}">20 公尺正方體，四層樓（正面）</text><text x="60" y="104" font-size="19" fill="#6e6e73">示意圖。含矮牆剛好 20 公尺高</text>'+''.join(o)+'</svg>')
