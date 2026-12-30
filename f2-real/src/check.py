import sys
sys.dont_write_bytecode=True
from groups import *
from scipy.spatial import cKDTree
from collections import defaultdict
old,new=defaultdict(list),defaultdict(list)
for k,t in original():old[k].append(t)
for ob in json.loads((root/'now/built.json').read_text(encoding='utf8'))['out']:
    new[ob['item']].extend(np.array(ob['pos']).reshape(-1,3,3)+[8,-5.5,8])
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
reasons=['椅背圓角、座框與腳管接頭','桌板削邊、腳座接板','底座與法蘭收邊','平台和座體分成獨立板件，分縫兩側新增垂直端面','長椅內縮底腳及軟墊','實挖盆腔、排水孔、分類桶開口及餐盤凹面','杯口、餐具槽與格柵','原洗手盆平面改為內凹，馬桶底座依一樓曲面收腰','水箱接管與檢修蓋','扶手腳座、滅火器細件及踏鼻','門框、把手、按鈕及門軌','樓板分塊產生的內部端面及井口收邊，原板為整片挖孔']
lines=['# 二樓位置差異','沿用一樓 5 公分表面格、相鄰一格容差，長邊依實長加密。座標為 x、樓內高度、z（公尺）。逐項範圍可重疊，總分以整層去重。排除天花、光源、窗簾、燈框、亮圈及標牌。']
a,b=[{k:raster(t) for k,t in d.items()} for d in (old,new)]
n,m=compare(a,b,'原始 → 重建')
p,q=compare(b,a,'重建 → 原始')
lines.insert(1,f'雙向合計 {100*(1-(m+q)/(n+p)):.3f}%')
(root/'out/位置差異.md').write_text('\n\n'.join(lines),encoding='utf8')
print(*lines,sep='\n')
