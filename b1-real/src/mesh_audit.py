"""Inspect saved Workbench geometry independently of builder counters."""
import bpy,bmesh
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'out/b1.blend'))
seen=set()
issues=Counter()
counts=Counter()
uses=Counter()
for ob in bpy.context.scene.objects:
    if ob['group']=='carview':continue
    me=ob.data
    key=ob['item']
    me.calc_loop_triangles()
    counts[key]+=len(me.loop_triangles)
    uses[me]+=1
    if me in seen or key=='G':continue
    seen.add(me)
    bm=bmesh.new()
    bm.from_mesh(me)
    if any(not e.is_manifold for e in bm.edges):issues[key,'open',ob['m']]+=1
    if any(not e.is_contiguous for e in bm.edges if e.is_manifold):issues[key,'winding',ob['m']]+=1
    if bm.calc_volume(signed=True)<0:issues[key,'inverted',ob['m']]+=1
    bm.free()
report=[str(counts),str(issues),f'total={sum(counts.values())} objects={sum(uses.values())} meshes={len(uses)} shared={sum(n>1 for n in uses.values())}']
print(*report,sep='\n')
(root/'out/mesh-audit.txt').write_text('\n'.join(report),encoding='utf8')

exec((root/'src/refine.py').read_text(encoding='utf-8-sig'))
report.extend(validate(bpy.context.scene))
assert sum(counts.values())<=330000 and not issues
print(*report,sep='\n')
(root/'out/mesh-audit.txt').write_text('\n'.join(report),encoding='utf8')
