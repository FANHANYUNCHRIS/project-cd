import bpy,json,os,sys,importlib.util
from pathlib import Path
root=Path(__file__).resolve().parents[1]
source=(root/'src/build.py').read_text(encoding='utf8')
exec(compile(source.split('H=5.15',1)[0],str(root/'src/build.py'),'exec'))
HERE=str(root)
DATA=json.loads((root/'now/parts.json').read_text(encoding='utf8'))
# add() 樓內高度 h 第二次呼叫馬桶即二樓
all_spots=DATA['goodsPlacements']
first=all_spots[:next(i for i,g in enumerate(all_spots) if i and g['name']=='馬桶')]
preview='preview' in A
S.render.engine='BLENDER_WORKBENCH'
S.display.shading.color_type='SINGLE'
S.display.shading.single_color=(.76,.76,.76)
# 只用素模
def mat(n):
    if n not in M:M[n]=bpy.data.materials.new(n)
    return M[n]
exec(compile((root/'src/equip.py').read_text(encoding='utf8'),str(root/'src/equip.py'),'exec'))
stats={}
cache={}
def finish(ob,key,fn,label):
    me=ob.data
    ob['item']=key
    ob['source']='equip.py / '+fn
    ob.name=key+' '+label+' '+ob['m']
    # 相同零件共用網格
    v=np.empty(len(me.vertices)*3,'f')
    me.vertices.foreach_get('co',v)
    v=v.reshape(-1,3)
    base=v.min(0)
    idx=np.empty(len(me.loops),'i')
    me.loops.foreach_get('vertex_index',idx)
    token=(ob['m'],np.rint((v-base)*100000).astype('i').tobytes(),idx.tobytes())
    if token in cache:
        shared,origin=cache[token]
        ob.data=shared
        ob.matrix_world=ob.matrix_world @ Matrix.Translation(Vector(base-origin))
        bpy.data.meshes.remove(me)
    else:
        cache[token]=(me,base)
        me.set_sharp_from_angle(angle=math.radians(30))
    return len(ob.data.loops)-2*len(ob.data.polygons)
for key,(label,fn) in jobs.items():
    start=len(OB)
    fn()
    total=sum(finish(ob,key,fn.__name__,label) for ob in OB[start:])
    stats[key]=[label,fn.__name__,total]
    print(key,fn.__name__,total,flush=True)
spec=importlib.util.spec_from_file_location('f1_goods',HERE+'/src/goods.py'); goods=importlib.util.module_from_spec(spec); spec.loader.exec_module(goods)
for material_name,(rgb,_roughness) in goods.COLORS.items():
    if material_name not in C:C[material_name]=rgb
api={'put':put,'lathe':lathe,'bmesh':bmesh,'Matrix':Matrix,'Vector':Vector}
placements=[g for g in first if g['h']<4.6 and g['name'].startswith(('麵包-','豆袋','禮盒'))]
prototypes={}; counts={}
for g in placements:
    name=g['name']; counts[name]=counts.get(name,0)+1
    if name not in prototypes: prototypes[name]=goods.make(name,api)
    proto=prototypes[name]
    for part_i,source_ob in enumerate(proto):
        if counts[name]==1:
            ob=source_ob
        else:
            ob=bpy.data.objects.new(source_ob.name,source_ob.data); S.collection.objects.link(ob)
        ob.name=f'{name}_{counts[name]:03d}_{part_i:02d}'; ob.location=(g['x'],-g['z'],g['h']); ob.rotation_euler[2]=g.get('angle',0.0)
        ob['source'] = 'goods.py / '+name; ob['placement_source']='build105/inside.js'
# Cake instances are rebuilt by the existing build.py cake(t,x,z,y) helper.
# Their positions and type formula are copied directly from build105/inside.js:307-310.
cake_source=open(HERE+'/src/build.py',encoding='utf8').read().split('def cake(',1)[1].split('cakes=json.load',1)[0]
cake_source='def cake('+cake_source
exec(compile(cake_source,HERE+'/src/build.py','exec'))
cakes={}
for x in (7.85,9.35,10.85):
    for j in range(3):
        for i in range(5):
            for z in (8.22,8.52):
                t=(i+j)%3
                if t not in cakes: cakes[t]=cake(t,0,0,0)
                for ref in cakes[t]:
                    ob=ref if not ref.get('source') else bpy.data.objects.new('cake',ref.data)
                    if ob!=ref:S.collection.objects.link(ob)
                    ob.location=(x+(i-2)*.27,-z,.335+.28*j)
                    ob['source']='build.py / cake'
                    ob['m']=ref['m']

bpy.context.view_layer.update()
for ob in S.objects:
    if 'item' not in ob:ob['item']='G'
stats['G']=['既有商品','goods.make / cake',sum(len(o.data.loops)-2*len(o.data.polygons) for o in S.objects if o['item']=='G')]
print('TOTAL',sum(r[2] for r in stats.values()),flush=True)
if preview:
    exec(compile((root/'src/f1_look.py').read_text(encoding='utf8'),str(root/'src/f1_look.py'),'exec'))
else:
    (root/'now/counts.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2),encoding='utf8')
    bpy.ops.wm.save_as_mainfile(filepath=HERE+'/out/f1.blend')
    built=[]
    for ob in S.objects:
        me=ob.data
        me.calc_loop_triangles()
        verts=np.empty(3*len(me.vertices),'f')
        me.vertices.foreach_get('co',verts)
        T=np.array(ob.matrix_world)
        pts=verts.reshape(-1,3)@T[:3,:3].T+T[:3,3]
        pts=pts[:,[0,2,1]]*[1,1,-1]-[8,0,8]
        ids=np.empty(3*len(me.loop_triangles),'i')
        me.loop_triangles.foreach_get('vertices',ids)
        triangles=pts[ids].reshape(-1,3,3)
        mid=triangles.mean(1)
        keep=((mid>=[-8,-.12,-8])&(mid<=[8,4.6,8])).all(1)
        if keep.any():built.append(dict(name=ob.name,item=ob['item'],pos=triangles[keep].round(5).ravel().tolist()))
    (root/'now/built.json').write_text(json.dumps({'out':built},ensure_ascii=False,separators=(',',':')),encoding='utf8')
