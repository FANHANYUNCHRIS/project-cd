"""Blender 5.3 background bake. Pass floor number after --."""
import bpy, sys, pathlib, numpy as np, math
from mathutils import Vector

root=pathlib.Path(__file__).resolve().parent
i=int(sys.argv[-1])
H=[3.45,5.15,4.35,4.35][i]
height=min(H,4.6)
D=26
bpy.ops.wm.open_mainfile(filepath=str(root.parent/(f'f{i}-real/out/f{i}.blend' if i else 'b1-real/out/b1.blend')),load_ui=False)
(root/'cache').mkdir(exist_ok=True)
verts=[]; faces=[]
def slab(x,X,z,Z,y,Y):
    k=len(verts)
    verts.extend((a,-b,c) for a in (x,X) for b in (z,Z) for c in (y,Y))
    for q in [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]:
        faces.append(tuple(k+n for n in q))
if i:slab(0,16,0,16,H,H+.35)
else:slab(-4,20,0,21.2,H,H+.35)


for o in bpy.context.scene.objects:
    if not i and o.get('group','').startswith('car'):continue
    if o.type!='MESH' or (o.active_material and o.active_material.name in ('glass','frost','hopper')):continue
    if not i and o.get('item')=='02' and o.dimensions.z<.015 and min((o.matrix_world@Vector(v)).z for v in o.bound_box)>.006:continue
    if max(o.dimensions)<.035:continue
    m=o.data;k=len(verts)
    verts.extend(o.matrix_world@v.co for v in m.vertices)
    faces.extend(tuple(k+j for j in p.vertices) for p in m.polygons)
lamps=[]
def spot(x,z,y=H-.06,w=1):
    lamps.append((Vector((x,-z,y)),w))
def line(x,z,X,Z,y=H-.06):
    n=math.ceil(math.hypot(X-x,Z-z)/.85)
    for t in (np.arange(n)+.5)/n:spot(x+t*(X-x),z+t*(Z-z),y,.55)
line(2.9,4.23,15.2,4.23);line(7.4,1.63,13,1.63)
for x in (.635,15.375):line(x,5.8,x,13.9,H-.47)
if i==1:
    line(4.5,8.35,7,8.35,2.55);line(7.2,8.35,11.5,8.35,2.55)
    line(4.4,6.63,11.6,6.63)
    for x in (1.6,3.2,4.8,11.2,12.4,13.6,14.8):spot(x,13.2)
    for x in (1.35,14.6):
        for z in (10,11,12):spot(x,z)
    for x in (11.4,12.1,12.8):spot(x,10.7)
    for x in (7,8,9):
        for z in (10.2,12.6):spot(x,z)
elif i==2:
    for x in (5.05,8,10.95):line(x,9.6,x,12,2.1)
    for x in (1.45,14.55):
        for z in (8.05,9.4,10.75,12.1):spot(x,z)
    for x in (4.85,6.05,7.25,8.45,11.1,11.8,12.5):spot(x,6.3)
else:
    line(2.55,9.01,4.05,9.01);spot(2.72,11.2,1.5,.35)
    for x,z in [(3.5,11.9),(4.6,12.9),(3.4,13.4)]:spot(x,z)
    for x in (7.26,8.76,11.96,13.96):line(x,8.8,x,13.4)
    line(6,6.76,13.4,6.76)
if not i:
    lamps.clear()
    for x in (4,12):line(x,6,x,13.6)
    for x in (-1,17):line(x,6.2,x,18.6)
    line(1,17.6,15,17.6)
np.save(root/'cache'/f'lights{i}.npy',np.array([(*v,w) for v,w in lamps],'f'))
import mathutils.geometry
from mathutils.bvhtree import BVHTree
tri=[]
for face in faces:
    if len(face)==3:tri.append(face)
    else:
        for t in mathutils.geometry.tessellate_polygon([[Vector(verts[j]) for j in face]]):
            tri.append(tuple(face[j] for j in t))
np.save(root/'cache'/f'tri{i}.npy',np.asarray(verts,dtype='f')[tri])
cast=BVHTree.FromPolygons(verts,faces).ray_cast
contact=np.zeros((1024,1024),np.float32)
for z in range(1024):
    for x in range(1024):
        q,normal,_,d=cast(((x+.5)/64,-(z+.5)/64,.005) if i else (-4+(x+.5)*24/1024,-(z+.5)*21.2/1024,.005),(0,0,1),1.6)
        if q is not None:contact[z,x]=1 if normal.z>0 else math.exp(-d*2)
np.save(root/'cache'/f'contact{i}.npy',contact)
