import bpy, json, os, sys, importlib.util
from mathutils import Vector
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA=json.load(open(HERE+'/now/parts.json',encoding='utf8'))
# Reuse the approved build.py geometry/material helpers without executing its
# old hand-placed counter scene. The split is at the first scene-building line.
base_source=open(HERE+'/src/build.py',encoding='utf8').read().split('H=5.15',1)[0]
exec(compile(base_source,HERE+'/src/build.py','exec'))
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=4; S.cycles.use_denoising=True
S.render.resolution_x=1200; S.render.resolution_y=760; S.render.resolution_percentage=100
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
S.view_settings.view_transform='Standard'; S.view_settings.look='Medium High Contrast'; S.view_settings.exposure=.1
S.world=bpy.data.worlds.new('F1 review sky'); S.world.use_nodes=True
S.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.72,.72,.72,1)
S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
MAT={}
def material(p):
    key=(p['mat'],p['color'],p['roughness'],p['metalness'],p['opacity'])
    if key in MAT:return MAT[key]
    m=bpy.data.materials.new(p['mat']+'_'+p['color']); m.diffuse_color=tuple(int(p['color'][i:i+2],16)/255 for i in (0,2,4))+(p['opacity'],); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Roughness'].default_value=p['roughness']; bs.inputs['Metallic'].default_value=p['metalness']
    if p['opacity']<1:
        alpha=.045 if p['mat']=='glass' else p['opacity']
        bs.inputs['Alpha'].default_value=alpha; m.surface_render_method='BLENDED'
    MAT[key]=m; return m
for p in DATA['parts']:
    if p['name'].startswith('商品-'): continue
    src=p['positions']; verts=[(src[i],-src[i+2],src[i+1]) for i in range(0,len(src),3)]
    faces=[(i,i+1,i+2) for i in range(0,len(verts),3)]
    me=bpy.data.meshes.new(p['name'][:60]); me.from_pydata(verts,[],faces); me.materials.append(material(p)); me.update()
    ob=bpy.data.objects.new(p['name'][:60],me); S.collection.objects.link(ob); ob['source']=p['name']; ob['material']=p['mat']
    for poly in me.polygons: poly.use_smooth=True
# Swap only the source-model goods for the approved higher-detail goods.py
# meshes. Locations and rotations come from instrumented add() calls in inside.js.
spec=importlib.util.spec_from_file_location('f1_goods',HERE+'/src/goods.py'); goods=importlib.util.module_from_spec(spec); spec.loader.exec_module(goods)
for material_name,(rgb,_roughness) in goods.COLORS.items():
    if material_name not in C:C[material_name]=rgb
api={'put':put,'lathe':lathe,'bmesh':bmesh,'Matrix':Matrix,'Vector':Vector}
placements=[g for g in DATA.get('goodsPlacements',[]) if g['name'].startswith(('麵包-','豆袋','禮盒'))]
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
for x in (7.85,9.35,10.85):
    for j in range(3):
        for i in range(5):
            for z in (8.22,8.52):
                cake((i+j)%3,x+(i-2)*.27,z,.335+.28*j)
sun_data=bpy.data.lights.new('source sun','SUN'); sun_data.energy=1.15; sun_data.angle=.03
sun=bpy.data.objects.new('source sun',sun_data); S.collection.objects.link(sun); sun.location=(0,-8,10); sun.rotation_euler=(.35,-.4,-.25)
hemi_data=bpy.data.lights.new('soft fill','AREA'); hemi_data.energy=240; hemi_data.shape='DISK'; hemi_data.size=12
hemi=bpy.data.objects.new('soft fill',hemi_data); S.collection.objects.link(hemi); hemi.location=(8,-8,10); hemi.rotation_euler=(Vector((8,-8,0))-hemi.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=HERE+'/out/f1.blend')
print('BUILT',len(DATA['parts']),sum(len(p['positions'])//9 for p in DATA['parts']),'goods',sum(counts.values()),'types',len(counts))
# Independent mesh dump used by check.py after goods replacement.
built=[]
for ob in S.objects:
    if ob.type!='MESH':continue
    me=ob.data; me.calc_loop_triangles(); pos=[]
    for tri in me.loop_triangles:
        pts=[]
        for vi in tri.vertices:
            v=ob.matrix_world @ me.vertices[vi].co
            pts.append((v.x-8,v.z,-v.y-8))
        cx=sum(v[0] for v in pts)/3; cy=sum(v[1] for v in pts)/3; cz=sum(v[2] for v in pts)/3
        if -8<=cx<=8 and -8<=cz<=8 and -.12<=cy<=4.6:
            for v in pts:pos.extend(round(q,5) for q in v)
    if pos:built.append({'name':ob.name,'mat':ob.get('material',ob.name),'pos':pos})
json.dump({'out':built},open(HERE+'/now/built.json','w',encoding='utf8'),separators=(',',':'))
print('CHECK_MESH',len(built),sum(len(o['pos'])//9 for o in built))
