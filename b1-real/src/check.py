import sys
sys.dont_write_bytecode=True
from groups import *
from scipy.spatial import cKDTree
from collections import defaultdict
old,new=defaultdict(list),defaultdict(list)
for k,t in original():old[k].append(t)
for ob in json.loads((root/'now/built.json').read_text(encoding='utf8'))['out']:
    if ob['item']=='10':continue
    new[ob['item']].extend(np.array(ob['pos']).reshape(-1,3,3)+[8,3.8,8])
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
reasons='牆板與護角 樓板分段內部端面、伸縮縫與排水格柵 上段梯鼻、踏板分層及門框五金 線纜改為弧形並補槍座 機車殼及輪胎曲面 踏板、鏈條與立架 門縫腳座與隔網孔洞 輪圈、工具櫃輪及把手 滅火器箱及號誌外框'.split()
lines=['# 地下室位置差異','沿用一樓 5 公分表面格、相鄰一格容差，長邊依實長加密。座標為 x、樓內高度、z（公尺）。逐項範圍可重疊，總分以整層去重。排除員工車、電梯光源、號誌發光面及出口燈牌。']
a,b=[{k:raster(t) for k,t in d.items()} for d in (old,new)]
n,m=compare(a,b,'原始 → 重建')
p,q=compare(b,a,'重建 → 原始')
lines.insert(1,f'雙向合計 {100*(1-(m+q)/(n+p)):.3f}%')
(root/'out/位置差異.md').write_text('\n\n'.join(lines),encoding='utf8')
print(*lines,sep='\n')
