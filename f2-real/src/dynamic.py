"""python -X utf8 src/dynamic.py   (NumPy, SciPy, Node)"""
from pathlib import Path
import subprocess,json,math
import numpy as np
from scipy.spatial import ConvexHull
root=Path(__file__).resolve().parents[1]
read=lambda p:p.read_text(encoding='utf-8-sig')
crew,front=[read(root.parent/'build105'/f'{n}.js') for n in ('crew','front')]
# 僅取座位、站點、門表的宣告，不啟動網站。
names='F2_SEATS F2_SELF_SERVE F2_RETURN_SLOTS WC2 BIN_DOCK CLEANER_DOCK LIFT_CAR doors'.split()
js='const Q=Math.PI/2;\n'
for n in names:
    src=front if n=='doors' else crew
    start=src.index('const '+n+' =')
    js+=src[start:(src.index('\n    ];',start)+7 if n in ('F2_SEATS','F2_RETURN_SLOTS','doors') else src.index(';',start)+1)]+'\n'
data=json.loads(subprocess.check_output(['node','-'],input=(js+'console.log(JSON.stringify({'+','.join(names)+'}))').encode()))
obs=json.loads(read(root/'now/built.json'))['out']
v=[np.array(o['pos']).reshape(-1,3)+[8,-5.5,8] for o in obs]
lo=np.array([a.min(0) for a in v])
hi=np.array([a.max(0) for a in v])
mid=(lo+hi)/2
key=np.array([o['item'] for o in obs])
mat=np.array([o['mat'] for o in obs])
group=np.array([o['group'] for o in obs])
def hits(x,z,y,w,d,h):
    return np.where(((hi>[x-w/2+1e-5,y+1e-5,z-d/2+1e-5])&(lo<[x+w/2-1e-5,y+h-1e-5,z+d/2-1e-5])).all(1))[0]
def labels(ids):
    return '、'.join(sorted(set(obs[i]['name'] for i in ids))) or '無'
def support(x,z,y,k):
    for i in np.where((key==k)&(abs(hi[:,1]-y)<.00001)&(lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,2]<=z)&(hi[:,2]>=z))[0]:
        top=v[i][abs(v[i][:,1]-y)<.00001][:,[0,2]]
        eq=ConvexHull(top).equations
        if max(eq[:,:2]@[x,z]+eq[:,2])<1e-5:return i
    raise ValueError((x,z,y,k))
lines=['# 二樓動態核對','座標為 x、z、樓內高度（公尺）。由 crew.js、front.js 取表，依 emitTable 和門片公式計算。支承點取重建頂面凸包，障礙採保守外框。非逐幀人體模擬。','## 入座及桌面','座面、托盤中心與杯底逐席核對。杯底在盤上 16 mm，杯心偏移 85 mm，底半徑 34 mm。長桌另算托盤側移 330 mm 和筆電後退 30 mm。','席別 | 座位 x,z | 座面 | 托盤 x,z,高 | 杯心 x,z,底高 | 筆電 x,z,高 | 障礙候選','---|---|---|---|---|---|---']
fmt=lambda *args:','.join(f'{a:.3f}' for a in args)
missing=[]
for n,s in enumerate(data['F2_SEATS'],1):
    x,z,b=s['pos'];u,t,y=s['table'];a=s['yaw'];kind=s['kind']
    step=kind=='step';k={'step':'04','long':'02','pair':'03'}[kind]
    sy=b+(.455 if step else .46)
    try:support(x,z,sy,'04' if step else '01')
    except ValueError:
        sy='缺椅';missing.append(n)
    ca,sa=round(math.cos(a+math.pi)),round(math.sin(a+math.pi))
    laptop='無';bad=[];trays=[];cups=[]
    for shift in ([0,.33] if kind=='long' else [0]):
        tx,tz=u+shift*ca,t-shift*sa
        support(tx,tz,y,k)
        trays.append(fmt(tx,tz,y));cups.append(fmt(tx-.085*ca,tz+.085*sa,y+.016))
        bad.extend(hits(tx,tz,y,.34 if step else .24,.24 if step else .34,.016))
        bad.extend(hits(tx-.085*ca,tz+.085*sa,y+.016,.094,.094,.133))
    if kind!='pair':
        px,pz,py=(x,z+.33,b+.60) if step else (u+.03*sa,t+.03*ca,y)
        if not step:support(px,pz,py,k)
        laptop=fmt(px,pz,py)
        bad.extend(hits(px,pz,py,.32 if step else .246,.246 if step else .32,.222))
    lines.append(f'{n} {kind}|{fmt(x,z)}|{sy}|{" / ".join(trays)}|{" / ".join(cups)}|{laptop}|{labels(bad)}')
lines+=['',f"{len(data['F2_SEATS'])} 席有 {len(data['F2_SEATS'])-len(missing)} 席支承，缺椅編號 {missing}。", '長桌中排 z=10.8，inside.js:406 只放前後兩排，crew.js:223 卻安排三排。共用規則禁止增椅，須網站端調整。階梯座 8 席筆電置腿上，無桌面支承。小几寬 300 mm，盤寬 340 mm 且中心偏左 70 mm，左緣外伸 90 mm，中心有支承。長桌側移時盤與筆電底板邊緣相接。圓桌不會派筆電。',
'臀底依 crew.js 為身高比例 ×（0.525 − 褲或裙高的一半）。標準比例褲裝 450 mm、裙裝 430 mm，較座面低 5–30 mm。身高 180 cm 褲裝約 494 mm，可能浮起 34–39 mm。網站身形縮放未補償坐高，保留指定座高。','## 使用點及停靠']
def point(name,x,z,w,d,h):
    ids=hits(x,z,0,w,d,h)
    lines.append(f'- {name} {fmt(x,z)}，範圍 {fmt(w,d,h)}，障礙候選 {labels(ids)}。')
for name,k,w,d,h in [('取用','F2_SELF_SERVE',.36,.36,1.7),('回收機器人','BIN_DOCK',.48,.49,.827),('清潔機器人','CLEANER_DOCK',.50,.56,.70)]:
    point(name,*data[k],w,d,h)
x,z=data['F2_SELF_SERVE']
lines.append(f'- 自助檯面 0.900，站點距前緣 {x-hi[key=="07",0].max():.3f}。端盤正對檯時，標準比例盤底 0.740，盤內緣 x={x-.4:.3f}，與檯櫃重疊約 85 mm。候選 {labels(hits(x-.28,z,.74,.24,.34,.016))}。應由網站取用時收盤或調整站點。')
for x in data['WC2']['sinks']:
    point('洗手',x,4.42,.36,.36,1.7)
    assert any(abs(mid[i,0]-x)<.001 and abs(hi[i,1]-.825)<.001 for i in hits(x,4.86,.64,.46,.32,.19))
for s in data['F2_RETURN_SLOTS']:
    x,z,_=s['pos'];point('還盤',x,z,.36,.36,1.7)
    lines.append(f'- 朝檯端盤底 0.740，最前 z={z-.4:.3f}，障礙 {labels(hits(x,z-.28,.74,.34,.24,.016))}。')
lines+=['- 洗手檯前緣 4.65，離站點 230 mm，檯高 800 mm、盆邊 825 mm。還盤前兩格檯高 900 mm，第三格分類桶。atReturn2F 剩 0.7 秒即清空手持物，沒有放盤落點動畫。','## 門與車廂','下列為各扇全行程外框。牆袋、固定框及收邊屬預期接合，另列室內設備。']
sweeps={}
for d in data['doors']:
    if d['f']!=2:continue
    w=(d['z']-d['a'])/d['n']
    for i in range(d['n']):
        c=d['a']+w*(i+.5)
        move=((1 if i else -1) if d['n']==2 else d.get('dir',-1))*(w-.04)
        l,r=min(c,c+move)-w/2+.006,max(c,c+move)+w/2-.006
        ids=hits((l+r)/2,d['p'],.02,r-l,.05,d['h']-.02)
        sweeps[d['id']]=(l,r)
        lines.append(f"- {d['id']} 第{i+1}扇，z={d['p']}，x={l:.3f}–{r:.3f}，位移 {move:+.3f}，室內設備 {labels([j for j in ids if group[j]=='inside'])}。")
lines.append(f"- wc2a、wc2b 同時全開會在牆內重疊 {(sweeps['wc2a'][1]-sweeps['wc2b'][0])*1000:.0f} mm，網站需分軌或互鎖。露台兩組、兩樘平開門未在 front.js 動態表，僅查閉合。")
for x,z in data['LIFT_CAR']:point('客梯站位',x,z,.36,.36,1.7)
for x in (1,1.87):
    cx=x+(-.21 if x==1 else .21)
    lines.append(f'- 客梯車門掃掠 x={cx-.64:.3f}–{cx+.64:.3f}，z=5.038–5.062，固定模型障礙 {labels(hits(cx,5.05,.02,1.28,.024,2.44))}。')
lines.append(f'- 客梯車體 x=.55–2.35、z=3.50–5.08，垂直通過本層障礙 {labels(hits(1.45,4.29,-.35,1.8,1.58,5.05))}。車底完成面高 10 mm，門檻水平間隙 20 mm。')
for x,z in [(14.5,1.75),(14.5,2.4),(14.5,3.68)]:point('貨梯中心或進出點',x,z,.48,.49,.827)
for y in (0,2.56):
    assert any(np.allclose(lo[i,[0,2]],[13.7,.9]) and np.allclose(hi[i],[15.3,y,2.6]) for i in np.where(key=='11')[0])
lines+=['- 貨梯由 shell.js 固定建模，底板與頂板核對 x=13.7–15.3、z=.9–2.6，地面 0、淨高 2.48，門檻接 z=2.6。','## 全層靜態檢查',read(root/'out/穿插候選.tsv').splitlines()[0],'逐對先按三軸各方向分離量大於 5 mm 篩選，再用 Blender 網格樹查面交與內含。候選含相切，非穿入深度。按構件及位置複查，未確認另有超過 5 mm 的非設計穿插。跨項為隔牆與踢腳／頂條、梯端與收邊、消防背板靠柱、電梯框接柱。兩個內含件為水箱接管。同項含椅架、盆槽、門窗框、夾座、柱牆、樓板收口等。詳見穿插候選.tsv。']
(root/'out/會動的東西.md').write_text('\n'.join(lines),encoding='utf8')
print(*lines[-22:],sep='\n')
