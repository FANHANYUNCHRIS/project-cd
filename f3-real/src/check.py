import sys
sys.dont_write_bytecode=True
from groups import *
from scipy.spatial import cKDTree
from collections import defaultdict
old,new=defaultdict(list),defaultdict(list)
for k,t in original():old[k].append(t)
for ob in json.loads((root/'now/built.json').read_text(encoding='utf8'))['out']:
    new[ob['item']].extend(np.array(ob['pos']).reshape(-1,3,3)+[8,-10.2,8])
def raster(tri):
    tri=np.array(tri)
    n=np.maximum(1,np.ceil(np.linalg.norm(tri-np.roll(tri,1,axis=1),axis=2).max(1)*20).astype(int))
    cells=[]
    for m in np.unique(n):
        a=tri[n==m]
        i,j=np.tril_indices(m+1)
        weights=np.column_stack((m-i,i-j,j))/m
        for b in np.array_split(a,1+len(a)*len(i)//250000):
            v=np.rint((weights@b).reshape(-1,3)*20).astype('i')
            cells.append(np.unique(v@np.array([1000000,1000,1])+100100100))
    u=np.unique(np.concatenate(cells))
    return np.stack([u//1000000,u//1000%1000,u%1000],axis=1)-100
def compare(a,b,title):
    ref=cKDTree(np.unique(np.vstack(list(b.values())),axis=0))
    cells=np.unique(np.vstack(list(a.values())),axis=0)
    misses=ref.query(cells,p=np.inf,distance_upper_bound=1.01)[0]>1
    lines.append(f'## {title}　{100*(1-misses.mean()):.3f}%（{misses.sum()} / {len(cells)} 格未合）')
    for k,v in sorted(a.items()):
        diff=v[ref.query(v,p=np.inf,distance_upper_bound=1.01)[0]>1]
        if not len(diff):continue
        lo,hi=diff.min(0)/20,diff.max(0)/20
        lines.append(f'- {k}　{len(diff)} 格，範圍 {lo} 至 {hi}。{reasons[int(k)-1]}')
    return len(cells),misses.sum()
reasons='進豆斗開口、鼓面取樣棒與攪臂 排氣彎管束環 桶輪及豆斗內壁 門框與罩底 盆腔及護網 門封及底腳 水盆內壁與工作島下層架、檯腳 烤盤折邊及輪架 玻璃分門及格柵 櫃門層板與盆腔 馬桶曲面、洗手盆、鏡子及淋浴五金 矮櫃內縮底座、椅架及桌面附件 軟墊收邊及水槽 樓板切磚端面、牆板分縫及門窗框'.split()
lines=['# 三樓位置差異','沿用一樓 5 公分表面格、相鄰一格容差，長邊依實長加密。座標為 x、樓內高度、z（公尺）。逐項範圍可重疊，總分以整層去重。排除天花、光源、窗簾、燈框、亮圈及標牌。']
a,b=[{k:raster(t) for k,t in d.items()} for d in (old,new)]
n,m=compare(a,b,'原始 → 重建')
p,q=compare(b,a,'重建 → 原始')
lines.insert(1,f'雙向合計 {100*(1-(m+q)/(n+p)):.3f}%')
(root/'out/位置差異.md').write_text('\n\n'.join(lines),encoding='utf8')
print(*lines,sep='\n')
