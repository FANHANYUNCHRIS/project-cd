import re
s=open('w1/design/plans/cube-104/draw.py',encoding='utf8').read().replace('plan3/','v12/')
lines=s.split('\n'); out=[]; sec=''
for L in lines:
    if L.startswith('# ═'): sec=L
    if '1 樓' in sec and '地下' not in sec:
        if L.startswith('d=D('): L="d=D('1 樓　櫃檯和商品販賣區（沒有座位）',F1,[(B,'貨物、乾淨餐具'),(P,'廚餘、髒盤'),(G,'逃生')])"
        if L.startswith('d.room(-.65,-4.18') or L.startswith('d.r(-2.5,-2.70') or L.startswith('box(d,6.3,-2.65') or L.startswith('d.flow([(5.0,-.95)') or L.startswith('d.l([(2.52,-1.75)') or L.startswith('# 地下室逃生梯') or L.startswith('d.r(9.6,-8.8'): continue
        if L.startswith(('for sx in','    for z in zs','    a,b=sorted','    for x in(2.4','    a,b=(-7.55')): continue
        if L.startswith('    a,b=(-7.55,-7.0)'): L="    a,b=(-7.55,-7.0) if sx<0 else (7.0,7.55); zs=(.25,1.5,2.75); d.r(a,zs[0]-.6,b,zs[-1]+.6,'#e9ebee',K,1.3,5); d.t((a+b)/2,1.5,'長椅',14,rot=-90)"
        L=L.replace("d.name(-2.6,.9,'咖啡廳','15.2 × 8.3　20 席')","d.name(0,1.25,'中間淨空','一進門就看到蛋糕櫃')")
        L=L.replace("d.ext(-2.75,-3.95); d.ext(1.85","d.ext(-2.0,-3.7) if 0 else None; d.ext(1.85").replace("d.ext(7.2,-3.95)","d.ext(7.35,-3.95)")
        if L.startswith('d.flow([(2.9,-10)'):
            L="d.flow([(2.9,-10),(2.9,-7.1),(.55,-7.1),(.55,-8.0)],B); d.flow([(6.4,-7.9),(6.4,-9.9)],P); d.flow([(.9,-6.55),(6.1,-6.55)],P); d.flow([(-1.2,3.4),(-2.25,2.6),(-2.25,-.2),(-2.75,-.9),(-2.75,-4.0),(-1.9,-5.0),(-1.9,-9.8)],G)\nexec(open('v12/f1.py',encoding='utf8').read())"
        L=L.replace('legend(d); ','')
        if L.startswith('doors(d)'): L="doors2(d); dumb(d)"
    if '地下' in L and L.startswith('d=D('): L=L.replace('地下 1 樓　樓高 3.4','地下 1 樓　員工停車場')
    if 'B1' in sec:
        if L.startswith('d.r(8.0,-8.7') or L.startswith('for i in range(20)') or L.startswith('d.door(7.8,-.55'): continue
        L=L.replace("; d.flow([(4.6,-1.2),(9.3,-1.2),(9.3,-7.9),(10.65,-7.9),(10.65,-1.0)],G)","; d.flow([(6.6,-1.0),(6.6,-1.6),(-.9,-1.6),(-1.85,-2.6),(-1.85,-6.4)],G)").replace("d.exit(6.6,-1.6); ","").replace("d.r(-.45,-8.1,1.05,-7.9,Y,'#d8343c',2.5); legend(d); ","")
    if 'B1' in sec: L=L.replace('d.r(-.4,-5.95+i*.75,.9,-5.6+i*.75','d.r(.45,-5.95+i*.75,1.85,-5.6+i*.75')
    if '3 樓' in sec:
        if L.startswith('box(d,-7.5,-4.1') or L.startswith('for x in(-5.9') or L.startswith('box(d,-7.5,1.0'): continue
        L=L.replace("'3 樓　樓高 4.7'","'3 樓　員工休息室和辦公室'")
        if L.startswith('d.flow([(1.6,2.6)'): L="exec(open('v12/f3.py',encoding='utf8').read()); "+L.replace("(1.6,2.6),(1.6,-2.4)","(1.6,2.6),(1.6,-2.7)").replace("(-1.9,-2.4)","(-1.9,-2.7)").replace("d.ext(-2.75,-3.95)","d.ext(-2.75,-3.95)")
    out.append(L)
src='\n'.join(out)
src=src.replace('def dims(d',"def doors2(d):\n    d.door(-1.35,-7.2,1.0,L_,U,G); d.slide(-.25,-8.3,.85,-8.3,B); d.slide(-.9,-6.6,-.9,-5.4); d.r(-3.35,-4.46,-2.15,-4.14,'#fff','none',0); d.exit(-1.85,-6.85); d.c(.3,-7.35,.75,'none','#6b7078',1.5,'6 5')\ndef dims(d",1)
exec(src)
