import subprocess
read=lambda p:p.read_text(encoding='utf-8-sig')
kitchen,front=[read(root.parent/'build105'/f'{n}.js') for n in ('kitchen','front')]
js='const Q=Math.PI/2,PI=Math.PI;\n'+kitchen[kitchen.index('const N ='):kitchen.index('/* ---- 一次只能')]
a=front.index('const doors =')
js+=front[a:front.index('\n    ];',a)+7]+"""
const shortcuts={};
for(const [k,p] of Object.entries(SPOT)){
 const q=routeFrom({...p,chef:{}},p.n,p.n)[0];
 if(q && q.n!==p.n)shortcuts[k]=q.n;
}
console.log(JSON.stringify({N,links,SPOT,doors,shortcuts,BLOCKS}));
"""
data=json.loads(subprocess.check_output(['node','-'],input=js.encode()))
obs=json.loads(read(root/'now/built.json'))['out']
v=[np.array(o['pos']).reshape(-1,3)+[8,-10.2,8] for o in obs]
lo=np.array([p.min(0) for p in v])
hi=np.array([p.max(0) for p in v])
inside=np.array([o['group']=='inside' for o in obs])
fixed=np.array([o['group']!='door' for o in obs])
def hit(a,b,mask):
    return np.flatnonzero(mask & (hi>np.array(a)+1e-5).all(1) & (lo<np.array(b)-1e-5).all(1))
def labels(ids):
    return '、'.join(sorted(set(obs[i]['name'].rsplit(' ',1)[0] for i in ids))) or '無'
lines+=['','## 客梯與門片','依 front.js 的車體及門片外框，與重建物件的世界座標包圍盒比對。三樓範圍內車體垂直掃掠，車門在平層時橫移，關門時隨車升降。']
for title,a,b in [('車體',[.55,-.35,3.5],[2.35,4.35,5.08]),('關閉車門',[.57,-.35,5.038],[2.30,4.35,5.062]),('左車門',[.15,.02,5.038],[1.43,2.46,5.062]),('右車門',[1.44,.02,5.038],[2.72,2.46,5.062])]:
    ids=hit(a,b,fixed)
    lines.append(f'- {title} {a} 至 {b}，固定障礙 {labels(ids)}（{len(ids)} 件）。')
lines+=['井側玻璃止於 z=5.035，距車門 3 mm。左右牆槽 z=5.035～5.065，封板止於 x=.14。車體與側玻璃水平淨距 30 mm。網站車廂自身側板到 z=5.08，開門仍會穿過車廂本身的兩片側板，這部分由 front.js 生成。','各滑門按全行程比對室內設備，含重建五金厚度 55 mm。固定門框、門袋牆及玻璃隔間不列入家具。']
for d in data['doors']:
    if d['f']!=3:continue
    w=(d['z']-d['a'])/d['n']
    for i in range(d['n']):
        c=d['a']+(i+.5)*w
        move=((1 if i else -1) if d['n']==2 else d.get('dir',-1))*(w-.04)
        l,r=min(c,c+move)-w/2+.006,max(c,c+move)+w/2-.006
        p=d['p']
        a,b=[l,.02,p-.0275],[r,d['h'],p+.0275]
        if d.get('v'):a.reverse();b.reverse()
        lines.append(f"- {d['id']} 第{i+1}扇，{'z' if d.get('v') else 'x'}={l:.3f}～{r:.3f}，家具 {labels(hit(a,b,inside))}。")
for x,w in [(6.25,.9),(8.25,1)]:
    pivot=x-w/2+.026
    ids=hit([pivot-.08,.03,3.225-w],[pivot+w,2.27,3.225+w],inside)
    lines.append(f'- 平開門 x={x} 未列入網站動畫，以左右兩方向 90 度保守外框查家具 {labels(ids)}。')
N=data['N']
segments={a+'–'+b:(N[a],N[b]) for a,neighbors in data['links'].items() for b in neighbors if a<b}
for k,p in data['SPOT'].items():
    for n in {p['n'],data['shortcuts'].get(k,p['n'])}:
        segments[n+'–'+k]=(N[n],[p['x'],p['y']])
lines+=['','## 烘豆、烘焙、辦公三人的共用路網',f"讀取 kitchen.js 的 {len(N)} 個節點、{len(data['SPOT'])} 個站點和 {len(data['BLOCKS'])} 個 BLOCKS，含 routeFrom 依 clearLine 選出的站點捷徑。共 {len(segments)} 段。以線段連續比對家具包圍盒後以逐三角面包圍盒複篩，高 0～1.7 m，另以左右前後各 18 cm 估身體空間。未模擬手腳、持物或臨時避讓。"]
def confirmed(i,a,delta,rad):
    tri=v[i].reshape(-1,3,3)
    low,high=tri.min(1),tri.max(1)
    u=(low[:,[0,2]]-rad-a-1e-7)/delta
    t=(high[:,[0,2]]+rad-a+1e-7)/delta
    return np.any((high[:,1]>.001) & (low[:,1]<1.7) & (np.maximum(0,np.minimum(u,t).max(1))<=np.minimum(1,np.maximum(u,t).min(1))))
for rad in [0,.18]:
    bad=[]
    for name,(a,b) in sorted(segments.items()):
        delta=np.array(b)-a
        delta=np.where(delta==0,1e-12,delta)
        u=(lo[:,[0,2]]-rad-a+1e-6)/delta
        t=(hi[:,[0,2]]+rad-a-1e-6)/delta
        ids=np.flatnonzero(inside & (hi[:,1]>.001) & (lo[:,1]<1.7) & (np.maximum(0,np.minimum(u,t).max(1))<np.minimum(1,np.maximum(u,t).min(1))))
        ids=[i for i in ids if confirmed(i,a,delta,rad)]
        if len(ids):bad.append(name+'（'+labels(ids)+'）')
    lines.append(f'- 外擴 {rad:.2f} m 有 {len(bad)} 段候選，'+('、'.join(bad) or '無')+'。')
lines.append('三段均為 kitchen.js 標記 sit:1 的入座路段。辦公椅和兩處沙發與角色落座位置重疊，仍可能在切換坐姿前短暫穿入。其餘 60 段無家具候選。')
lines+=['','## 排氣及靜態配對','原始直管軸 x=7.55，與進豆斗軸距 .30，管半徑 .11。斗壁已留弧形凹槽。網站滿斗豆面半徑 .33，仍與直管投影重疊 .14，應由網站裁切豆面。',read(root/'out/穿插候選.tsv').splitlines()[0],'三軸包圍盒分離量均大於 5 mm 才查網格相交或包含，表中數值不是實際穿深。跨項兩處均為煙管插入排氣座和機身。內含為攪拌機接縫、椅輪及窗框入柱。']

