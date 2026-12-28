K='#1d1d1f';GL='#cfe3ea';W='#f8f8f9';o=[]
S=31
def view(ox,oy,title,sub,f):
    x=lambda v:ox+S*v;y=lambda v:oy+S*(16-v)
    def r(a,b,c,d,fill,st=None,w=1,op=1): o.append(f'<rect x="{x(a):.1f}" y="{y(d):.1f}" width="{S*(c-a):.1f}" height="{S*(d-b):.1f}" fill="{fill}" opacity="{op}"'+(f' stroke="{st}" stroke-width="{w}"' if st else '')+'/>')
    def l(p,st=K,w=1): o.append('<polyline points="'+' '.join(f'{x(a):.1f},{y(b):.1f}' for a,b in p)+f'" fill="none" stroke="{st}" stroke-width="{w}"/>')
    def t(a,b,s,z=13,fill='#444',an='middle'): o.append(f'<text x="{x(a):.1f}" y="{y(b)+z*.35:.1f}" font-size="{z}" fill="{fill}" text-anchor="{an}" stroke="#fff" stroke-width="3" paint-order="stroke">{s}</text>')
    o.append(f'<text x="{ox}" y="{oy-38}" font-size="21" font-weight="700" fill="{K}">{title}</text><text x="{ox}" y="{oy-15}" font-size="13" fill="#666">{sub}</text>')
    l([(-1.2,0),(17.2,0)],'#999',3);r(0,0,16,16,W,K,1.5);f(r,l,t)
def person(r,l,a,b): r(a-.2,b,a+.2,b+1.4,'#555');o[-1]=o[-1].replace('<rect','<rect rx="5"');r(a-.13,b+1.45,a+.13,b+1.72,'#555');o[-1]=o[-1].replace('<rect','<rect rx="4"')
def seams(l,xs):
    for v in xs:l([(v,0),(v,16)],'#d5d6da',1)
    for v in(5.5,10.2,14.9):l([(0,v),(16,v)],'#d5d6da',1)
def front(r,l,t):
    r(.4,0,15.6,15.4,'#e9eaee');r(.8,0,15.2,15.0,'#eef4f6','#a9d3e6',3)
    for a,b in((0,5.1),(5.5,9.8),(10.2,14.7)):
        r(.8,a,15.2,b,GL)
        for v in(3.2,5.65,8,10.35,12.8): l([(v,a),(v,b)],K,1)
    for z in(5.1,9.8): r(.8,z,15.2,z+.4,'#fff','#bbb')
    r(.8,5.5,15.2,6.6,'#e4f1f5','#8aa',1,.75)
    r(6.75,0,9.25,3.6,'#dcecf1',K,2);l([(8,0),(8,3.6)],K,1.5)
    r(10.9,1.7,11.9,1.95,'#a5a8b0');t(11.4,1.35,'小標誌',12)
    person(r,l,7.3,0);person(r,l,4,5.5);person(r,l,12,5.5);person(r,l,2.2,10.2)
    for v,s in((2.75,'1 樓 5.5'),(7.85,'2 樓 4.7'),(12.55,'3 樓 4.7'),(15.45,'矮牆 1.1')): t(16.25,v,s,13,an='start')
def rear(r,l,t):
    m=lambda a,b:(16-b,16-a);seams(l,(4,8,12))
    a,b=m(.8,5.3);r(a,.5,b,14.6,GL,K,1.2)
    fz=[0,5.5,10.2,14.9]
    for i in range(3):
        z0,z1=fz[i],fz[i+1];zm=(z0+z1)/2
        l([(b-1,z0+.3),(a+.3,zm)],'#8a9aa0',5);l([(a+.3,zm),(b-1,z1-.2)],'#8a9aa0',5)
    a,b=m(7.4,9.2);r(a,.5,b,14.6,GL,K,1.2);t((a+b)/2,7.5,'客人電梯',12)
    for p,q,h,s,c in((5.5,6.7,2.4,'逃生','#22915a'),(12.05,13.65,2.6,'進貨',None),(14.3,15.3,2.4,'廚餘',None)):
        a,b=m(p,q);r(a,0,b,h,'#e4f3e8' if c else W,c or '#b9bbc2',2.5 if c else 1);t((a+b)/2,1.2,s,12,c or '#444')
        if c: r(a,h+.1,b,h+.45,c)
    a,b=m(12.2,15.2);r(a,11.2,b,12.2,'#eceded','#c4c6cc');t((a+b)/2,11.7,'齊平排風百葉',12)
def side(L):
    def f(r,l,t):
        mx=(lambda a,b:(a,b)) if L else (lambda a,b:(16-b,16-a))
        seams(l,(4,8,12))
        def win(p,q,z0,z1): a,b=mx(p,q);r(a,z0,b,z1,GL,K,1.2);return(a+b)/2
        t(win(6.6,14.2,4.2,4.9),4.55,'細長高窗',12);t(win(6.8,12.8,6.4,9.4),7.9,'2 樓大窗',13)
        if L: t(win(8.3,14.2,10.9,14.1),12.5,'3 樓休息中心大窗',13)
        else: t(win(8.3,14.2,13.4,14.1),13.75,'細長高窗',12)
        a,b=mx(15.3,16);r(a,0,b,16,'#eceef1');a,b=mx(15.25,15.33);r(a,0,b,16,'#a9d3e6')
        t(1.2 if not L else 14.8,8,'正面 →' if L else '← 正面',12)
    return f
view(80,130,'正面','全白方框，內緣斜切 45 度藏一圈冷白細燈；2 樓內凹露天陽台',front)
view(760,130,'背面','逃生門看得出來；進貨門、廚餘門和白牆齊平',rear)
view(80,760,'左側','2 樓和 3 樓休息中心開大窗，其他只留細長高窗',side(1))
view(760,760,'右側','1、3 樓細長高窗，牆面給商品櫃和烘焙設備',side(0))
open('4d.svg','w',encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1360" height="1330" viewBox="0 0 1360 1330" font-family="Noto Sans TC,Microsoft JhengHei,sans-serif"><rect width="1360" height="1330" fill="#fff"/><text x="60" y="48" font-size="29" font-weight="700" fill="{K}">四面外觀　16 × 16 × 16</text>'+''.join(o)+'<text x="80" y="1305" font-size="13" fill="#666">單位：公尺。虛構園區的設計示意圖，未經建築師簽證。</text></svg>')
