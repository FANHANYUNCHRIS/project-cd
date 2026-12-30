"""Check Kitchen105View anchors against actual triangle intersections, in metres."""
from pathlib import Path
import json
import numpy as np
root=Path(__file__).resolve().parents[1]
parts={}
for o in json.loads((root/'now/built.json').read_text(encoding='utf8'))['out']:
    parts.setdefault(int(o['item']),[]).append(np.array(o['pos']).reshape(-1,3,3)+[8,-10.2,8])
parts={k:np.concatenate(v) for k,v in parts.items()}
def ray(k,x,z,limit,axis=1):
    tri=parts[k][:,:,[i for i in range(3) if i!=axis]+[axis]]
    q=np.array([x,z])
    t=tri[:,:,:2]
    tri=tri[((t.min(1)<=q+1e-7)&(t.max(1)>=q-1e-7)).all(1)]
    a,b,c=tri.transpose(1,0,2)
    u,v=b-a,c-a
    cross=lambda r,s:r[...,0]*s[...,1]-r[...,1]*s[...,0]
    det=cross(u,v)
    with np.errstate(divide='ignore',invalid='ignore'):
        i=cross(q-a[:,:2],v)/det
        j=cross(u,q-a[:,:2])/det
        h=a[:,2]+i*u[:,2]+j*v[:,2]
    hits=h[(i>=-1e-6)&(j>=-1e-6)&(i+j<=1.000001)&(abs(det)>1e-12)]
    return min(hits[hits>=limit-1e-6]) if axis==0 else max(hits[hits<=limit+1e-6])
lines=['# 三樓動態物件核對','單位為公尺，座標順序為 x、高、z。依 Kitchen105View 取樣，從 built.json 射線量三角面。商品以放置原點為底，未測包裝外形。正值為間隙，負值為交疊。','|項目及點數|x 範圍|z 範圍|底高或基準高|支撐面高|間隙|','|---|---|---|---|---|---|']
def span(v):
    a,b=min(v)+0.,max(v)+0.
    return f'{a:.4f}' if b-a<.00001 else f'{a:.4f}～{b:.4f}'
def test(label,k,pts,margin=.003):
    heights=[ray(k,x,z,h+margin) for x,h,z in pts]
    gaps=[round(p[1]-y,5) for p,y in zip(pts,heights)]
    lines.append('|'+label+f'（{len(pts)}）|'+'|'.join(map(span,[*np.array(pts).T[[0,2,1]],heights,gaps]))+'|')
    return gaps
test('層架豆袋',3,[(9.78,h,z+i*.22) for h in [.28,.7,1.12,1.54] for z in [8.79,10.69] for i in range(7)])
test('架上麵包',10,[(8.13+i*.149,h,6.04-j*.155) for h in [.28,.72,1.16] for i in range(8) for j in range(3)])
test('禮盒底層',10,[(8.2+i*.3,1.6,z) for i in range(4) for z in [5.99,5.75]])
test('成品櫃蛋糕',9,[(11+i*.32,h,z) for h in [.54,.98,1.42] for i in range(6) for z in [6.07,5.82]])
test('包裝豆袋',3,[(7.62+i*.19,.9,9.98+j*.12) for i in range(4) for j in range(3)])
test('包裝盒',7,[(10.72+i%2*.02,.9,8.16+i*.3) for i in range(6)])
for j in [0,5]:
    test('冷卻車麵包' if j else '冷卻車蛋糕',8,[(x,.167+i*.165,z) for x in [10.66,10.94] for i in range(j,j+5) for z in [13.055,13.295]])
test('麵粉',7,[(15.1,1.026,9.275)])
test('工作島小麵團',7,[(x,.891,9.98+.15*i) for x in [12.69,13.01] for i in range(6)],.02)
test('工作島大麵團中心',7,[(12.85,.93,9.62)])
test('轉盤底',7,[(12.85,.9175,11.02)])
test('挑豆中心線',3,[(5.9,1.066,9.72+i*.05) for i in range(21)])
test('生豆桶最低豆面底',3,[(5.9,.35,z) for z in [8.32,9.03]])
test('進豆斗豆面底',1,[(7.85,h,11.83) for h in [1.5562,1.86]])
test('散熱豆層底',1,[(7.85+.12,.745,12.45)])
test('臂下緣對軸座',1,[(7.85,.7825,12.45)])
test('攪拌麵團最低點對缸底',5,[(15.01,.665,10.15)])
test('煙管出口',2,[(5.85,4.36,13.775)])
test('水滴最低點對盆底',10,[(9.925,.98-.2*5/6-.011,8.225)])
test('洗手水滴最低點對盆底',7,[(10.8,.959,10.3)])
depth=test('三格盆深（基準為檯面）',7,[(10.85,.9,z+.1) for z in [10.94,11.61,12.28]])
assert min(depth)>=.2
face=max(ray(1,7.6+r*np.cos(a),1.05+r*np.sin(a),13,2) for r in np.linspace(0,.2,9) for a in np.arange(48)*np.pi/24)
assert face<=12.22001
lines.extend(['','## 正面與動畫範圍（射線量面，動畫依公式推算）',f'- 觀豆窗 (7.6,1.05,12.226)，半徑 0.20 內 432 點最前 z={face:.4f}，窗距 {12.226-face:.4f}。鋼框中心 z=12.230、管半徑 .017，後緣嵌入機身 .007。翻豆中心 z=12.236。'])
for name,k,x,ys,zs in [('烤箱火光',4,14.48,[.385+.41*i for i in range(4)],[12.55]),('爐內麵包',4,14.462+.062*.18,[.74,1.15],[12.2+i*.23 for i in range(4)]),('發酵窗麵團',6,14.619+.075*.12,[.43+i*.22+.04 for i in range(4)],[10.89,11.025,11.16])]:
    faces=[ray(k,y,z,14,0) for y in ys for z in zs]
    lines.append(f'- {name}背面 x={x:.5f}，高 {span(ys)}，z {span(zs)}，模型正面 x={span(faces)}，間隙 {span(np.array(faces)-x)}。')
lines.extend([
'- 上層禮盒與底層同平面位置，高 1.738，堆疊節距 .138，未量下層商品外形。包裝盒第一點 z=8.16，距檯邊 .21。',
'- 攪拌鉤軸心 (14.99,.72,10.15)，管中心高 .74～1.216、半徑 .017，頂端進入軸套。麵團中心偏軸 .02，高 .78，底高 .665～.715；隨鉤轉動，離內底 0～.05。護網最小內半徑 .265，大於麵團最大掃掠半徑 .25。',
'- 大麵團底高 .846～.906，對 .900 檯面為 −.054～+.006；小麵團底高 .891，嵌入 .009。保留固定檯高。下轉盤頂 .9425，上盤底 1.010625，間距 .068125；上盤頂 1.029375，蛋糕底 1.045，間距 .015625。這些是網站動畫內部的相對位置。',
'- 挑豆 x=5.72～6.08，中心高 1.066～1.078，豆半軸 .016～.024。壞豆在 z=10.27～10.34 往 x 正向跳至約 6.35，高 1.07～1.19，挑豆檯頂 1.052，中心高差 .018～.138，落點超出檯邊。入料口下緣 1.112，比一般豆最高外緣多 .010。',
'- 生豆液面中心高 .36～.8，進豆面中心高 1.5662～1.87，均只畫上層。散熱豆層繞 (7.85,.755,12.45) 轉，半徑 .375，盤內半徑 .395。攪拌臂半長 .35，高 .80。熱氣由高 .8 起，距豆層頂 .035；煙由煙管頂上方 .01 起。',
'- 兩處水嘴下緣分別為 .991、1.181，與最上水滴頂相接；表列最低水滴到排水蓋的距離。三格盆外底 .67184，高於櫃底。第一樓咖啡流和蒸氣不屬三樓。',
'- 此為固定位置、動畫極值和局部幾何抽樣，未載入網站逐幀測試。'])
exec((root/'src/motion.py').read_text(encoding='utf-8-sig'))
(root/'out/會動的東西.md').write_text(chr(10).join(lines)+chr(10),encoding='utf8')

