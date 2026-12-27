import math
W='#e3dfd3';G='#c2dfb1';D='#1d1d1f';R='#a7adae'
def rect(x,y,w,h,f,e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {e}/>'
def both(s): return f'<g>{s}</g><g transform="scale(-1 1)">{s}</g>'
def tree(x,z,r=2.6,c='#3f8a5e'): return f'<circle cx="{x:.2f}" cy="{z:.2f}" r="{r}" fill="{c}" stroke="#2f6b48" stroke-width=".3"/>'
def path(d,w=2): return f'<path d="{d}" fill="none" stroke="{W}" stroke-width="{w}" stroke-linejoin="round"/>'
def arc(R0,a0,a1,n,r=2.6,cz=36): return ''.join(tree(R0*math.sin(math.radians(a)),cz+R0*math.cos(math.radians(a)),r) for a in [a0+(a1-a0)*k/(n-1) for k in range(n)])
def base(extra):
    o=''.join(f'<circle cx="0" cy="36" r="{r}" fill="{f}"/>' for r,f in ((91.5,'#7bc6df'),(84.5,G),(79.5,R),(72.5,G)))
    o+='<circle cx="0" cy="36" r="76" fill="none" stroke="#f4e3a9" stroke-width=".3" stroke-dasharray="3 3"/>'+rect(-6,-40,12,29.6,R)+extra
    o+=rect(-97,32.5,194,7,R)+'<path d="M-96 36H-3M3 36H96" stroke="#fff1b8" stroke-width=".3" stroke-dasharray="3 3"/><path d="M0 -36V-11" stroke="#fff" stroke-width=".25" stroke-dasharray="3 3"/>'
    o+=rect(-29,27,58,5.5,W)+rect(-29,39.5,58,5.5,W)+rect(-2.5,5.6,5,21.6,W)
    o+=both(rect(95,30,2,12,D,'rx=".6"')+rect(12,29,8,1.4,D)+rect(12,42,8,1.4,D))
    o+=''.join(rect(-2,32.7+k*.78,4,.43,'#fff') for k in range(9))+rect(-8,-10.4,16,16,'#fff',f'stroke="{D}" stroke-width=".6"')
    return o
hedge=lambda x,y,w,h: rect(x,y,w,h,'#57a06f','rx=".5"')
back=''.join(tree(x,z) for x,z in ((11,-24),(16,-19),(12,-14),(22,-13),(18,-8)))
A=both(hedge(3.4,8,1.2,17)+back)
B=both(arc(66,8,75,12)+arc(66,105,170,11)+hedge(3.4,8,1.2,17))+path('M-29 43.8H-54A54 54 0 0 0 54 43.8H29')
seat=''.join(f'<circle cx="{17+3.4*math.cos(t)}" cy="{12.5+3.4*math.sin(t)}" r="1.1" fill="#fff" stroke="{D}" stroke-width=".25"/>' for t in (0.8,2.36,3.93,5.5))
C=both(path('M2 9.5H17')+f'<circle cx="17" cy="12.5" r="7" fill="{W}"/>'+seat+path('M17 19V28')+''.join(tree(x,z) for x,z in ((29,4),(30,11),(29,18)))+back
  +rect(6,52,24,24,'#a9d294','rx="1.5"')+hedge(5,51,26,1.2)+hedge(5,75.8,26,1.2)+hedge(5,51,1.2,26)+hedge(29.8,51,1.2,26)+''.join(tree(37,z) for z in (54,61,68,75)))+path('M0 44V84',3)+path('M-37 84H37',2)
bays=''.join(f'<path d="M31.4 {z}h5M44.6 {z}h5" stroke="#fff" stroke-width=".3"/>' for z in (44,46.5,49,51.5,54,56.5))
P=both(rect(31,39,19,24,R)+bays+f'<path d="M40.5 52V60H46m-1.6 -1.5l1.600 1.500l-1.600 1.500" fill="none" stroke="#fff" stroke-width=".5"/>'+path('M28 43.800H31',2)+hedge(30.2,63.6,20.6,1.4)+hedge(50.6,44,1.4,21)+''.join(tree(x,z) for x,z in ((32,69),(39,69),(46,69),(55,50),(55,57),(54,64)))+back+hedge(3.4,8,1.2,17))
items=[('甲　極簡大草坪','最乾淨，只有矮綠帶和店後的樹','缺點：下半圈空，沒地方停車',A),('乙　森林圓環','一圈樹跟著正圓，樹內有散步道','缺點：沒地方停車',B),('丙　對稱花園','店前左右各一個戶外座位，下面兩塊花園草坪','缺點：東西較多，沒地方停車',C),('丁　對稱停車場','左右兩座一樣大，左汽車、右機車腳踏車','缺點：灰色路面較多',P)]
S=3.75;s=''
for i,(n,a,b,e) in enumerate(items):
    x=390+(i%2)*780;y=400+(i//2)*870
    s+=f'<g transform="translate({x} {y+70}) scale({S}) translate(0 -36)">{base(e)}</g><text x="{x}" y="{y-325}" font-size="36" font-weight="700" text-anchor="middle">{n}</text><text x="{x}" y="{y+452}" font-size="24" text-anchor="middle">{a}</text><text x="{x}" y="{y-290}" font-size="22" fill="#6e6e73" text-anchor="middle">{b}</text>'
open('q/four.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1560" height="1760" font-family="Microsoft JhengHei" fill="#1d1d1f"><rect width="1560" height="1760" fill="#fff"/>{s}</svg>')
