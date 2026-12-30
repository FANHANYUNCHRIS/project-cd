import sys,os;H=os.path.dirname(os.path.abspath(__file__));import bpy,bmesh
import numpy as np
bpy.ops.wm.open_mainfile(filepath=H+'/out/counter.blend');J=bpy.data.objects['BAKE'];me=J.data
L=np.load(H+'/out/lm.npy').astype('f').mean(2);n=len(me.loops);uv=np.empty(n*2,'f');me.uv_layers['LM'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
names=[m.name for m in me.materials];kill=[]
for p in me.polygons:
    q=uv[p.loop_start:p.loop_start+p.loop_total];c=q.mean(0);m=names[p.material_index];nz=p.normal
    if m=='floor' and nz.z<.5 or m in('wall','menu') and nz.y>-.5:kill.append(p.index);continue
    if m in('light','warm','menu'):continue
    s=[]
    for w in(0,.35,.7,.9):
        t=c+(q-c)*w;s.append(L[np.clip((t[:,1]*2048).astype(int),0,2047),np.clip((t[:,0]*2048).astype(int),0,2047)].max())
    if max(s)<.012:kill.append(p.index)
bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table()
# 自訂法線會隨面刪除保留（以面角屬性存放）
bmesh.ops.delete(bm,geom=[bm.faces[i] for i in kill],context='FACES');bm.to_mesh(me);bm.free()
print('刪',len(kill),'剩',len(me.polygons))
bpy.context.view_layer.objects.active=J;J.select_set(True)
# 陰影仍要靠被刪掉的面擋光：底面本來就在暗處，刪除不影響
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',scale=True,margin_method='FRACTION',margin=.0012,shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=H+'/out/counter.blend')
