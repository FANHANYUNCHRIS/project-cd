import json, math, os
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
step=.05
src=json.load(open(HERE+'/now/now.json',encoding='utf8'))
new=json.load(open(HERE+'/now/built.json',encoding='utf8'))
def raster(tris):
    cells={}
    for name,a,b,c in tris:
        ab=math.dist(a,b);bc=math.dist(b,c);ca=math.dist(c,a);n=max(1,min(120,math.ceil(max(ab,bc,ca)/step)))
        for i in range(n+1):
            for j in range(n+1-i):
                u=i/n;v=j/n;w=1-u-v
                p=(a[0]*w+b[0]*u+c[0]*v,a[1]*w+b[1]*u+c[1]*v,a[2]*w+b[2]*u+c[2]*v)
                k=tuple(round(q/step) for q in p)
                cells.setdefault(k,name)
    return cells
oldtris=[]
for o in src['out']:
    p=o['pos']
    for i in range(0,len(p)-8,9):
        pts=[(p[j]+8,p[j+1],p[j+2]+8) for j in (i,i+3,i+6)]
        x=sum(q[0] for q in pts)/3;z=sum(q[2] for q in pts)/3;y=sum(q[1] for q in pts)/3
        # ext.cjs original capture omitted triangles above y=4.6; compare its
        # shared measurable range without pretending absent source data exists.
        if 0<=x<=16 and 0<=z<=16 and -.12<=y<=4.6: oldtris.append((o['name'],*pts))
newtris=[]
for o in new['out']:
    p=o['pos']
    for i in range(0,len(p)-8,9):
        pts=[(p[j]+8,p[j+1],p[j+2]+8) for j in (i,i+3,i+6)]
        if sum(q[1] for q in pts)/3<=4.6:newtris.append((o['name'],*pts))
A=raster(oldtris);B=raster(newtris)
def near_count(a,b):
    miss=[]
    for k,n in a.items():
        if not any((k[0]+dx,k[1]+dy,k[2]+dz) in b for dx in (-1,0,1) for dy in (-1,0,1) for dz in (-1,0,1)):
            miss.append((k,n))
    return miss
missing=near_count(A,B);extra=near_count(B,A)
score=100*(1-(len(missing)+len(extra))/(len(A)+len(B)))
print(f'原始三角面={len(oldtris)} 新模型三角面={len(newtris)} 原格={len(A)} 新格={len(B)}')
print(f'雙向格一致率={score:.3f}% 原有漏格={len(missing)} 新增格={len(extra)}')
for title,items in [('漏掉',missing),('多出',extra)]:
    for k,n in items[:100]:print(f'{title}: {n} x={k[0]*step:.2f} y={k[1]*step:.2f} z={k[2]*step:.2f}')
print(f'check.py 原樣輸出結束；格差容許半徑=1格 ({step:.2f}m)')
