"""Blender -b --factory-startup -P src/pairs.py --"""
import bpy,numpy as np
from mathutils.bvhtree import BVHTree
from collections import Counter
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'out/f3.blend'))
obs=sorted((o for o in bpy.context.scene.objects if o.get('group')!='door'),key=lambda o:o.name)
pts=[[o.matrix_world@p.co for p in o.data.vertices] for o in obs]
lo=np.array([np.min(p,0) for p in pts])
hi=np.array([np.max(p,0) for p in pts])
trees={}
def tree(i):
    if i not in trees:
        trees[i]=BVHTree.FromPolygons(pts[i],[p.vertices[:] for p in obs[i].data.polygons])
    return trees[i]
def inside(i,p):
    q,n,_,d=tree(i).find_nearest(p)
    return d>1e-6 and (p-q).dot(n)<0
rows=[]
counts=Counter()
for i,a in enumerate(obs):
    margin=np.minimum(hi[i]-lo[:i],hi[:i]-lo[i])
    for j in np.where((margin>.005001).all(1))[0]:
        b=obs[j]
        counts['候選']+=1
        if tree(i).overlap(tree(j)):kind='表面相交或相切'
        elif inside(i,pts[j][0]) or inside(j,pts[i][0]):kind='包含'
        else:continue
        counts[kind]+=1
        center=(np.minimum(hi[i],hi[j])+np.maximum(lo[i],lo[j]))/2
        rows.append(f"{b.name}\t{a.name}\t{kind}\t{min(margin[j])*1000:.2f}\t{center[0]:.3f}\t{-center[1]:.3f}\t{center[2]:.3f}")
s=f'{len(obs)*(len(obs)-1)//2} 組，{dict(counts)}'
print(s)
(root/'out/穿插候選.tsv').write_text(s+'\n物件甲\t物件乙\t類型\t包圍盒最小分離量mm\tx\tz\t高\n'+'\n'.join(rows),encoding='utf-8-sig')

