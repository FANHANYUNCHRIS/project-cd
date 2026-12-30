import bpy, os, sys, json
from mathutils import Vector
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=HERE+'/out/f1.blend'); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=64; S.cycles.use_denoising=True
S.render.resolution_x=600; S.render.resolution_y=760; S.render.resolution_percentage=100
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'
S.view_settings.view_transform='Standard'; S.view_settings.look='Medium High Contrast'; S.view_settings.exposure=-.25
src=json.load(open(HERE+'/now/now.json',encoding='utf8'))
orig=bpy.data.collections.new('原始模型（now.json）'); S.collection.children.link(orig)
cache={}
for i,p in enumerate(src['out']):
    key=(p.get('color','ffffff'),p.get('r',.8),p.get('m',0),p.get('op',1))
    if key not in cache:
        m=bpy.data.materials.new('original_'+str(len(cache))); m.diffuse_color=tuple(int(key[0][j:j+2],16)/255 for j in (0,2,4))+(key[3],); m.use_nodes=True
        bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=m.diffuse_color; bs.inputs['Roughness'].default_value=key[1]; bs.inputs['Metallic'].default_value=key[2]
        if key[3]<1: bs.inputs['Alpha'].default_value=key[3]; m.surface_render_method='BLENDED'
        cache[key]=m
    a=p['pos']; verts=[(a[j]+8,-a[j+2]-8,a[j+1]) for j in range(0,len(a),3)]
    me=bpy.data.meshes.new('original_mesh_'+str(i)); me.from_pydata(verts,[],[(j,j+1,j+2) for j in range(0,len(verts),3)]); me.materials.append(cache[key]); me.update()
    ob=bpy.data.objects.new('original_'+str(i)+'_'+p['name'][:35],me); orig.objects.link(ob); ob['source_name']=p['name']; ob.hide_render=False
candidate=[o for o in S.objects if o.type in {'MESH','CURVE','FONT','SURFACE','META'}]
for o in candidate:o.hide_render=False
views=[
 ('01-俯視整層',(8,-8,24),(8,-8,0),18),
 ('02-店前往內',(8,-25,2.5),(8,-11,1.35),65),
 ('03-麵包區',(17,-7.2,2.8),(14.75,-9.165,1.0),48),
 ('04-豆袋禮盒',(13,-18,2.6),(12.85,-13.65,.75),52),
 ('05-後場走道',(8,-1.5,2.2),(8,-4.5,1.2),52),
 ('06-廁所走道',(8.7,-.4,4.2),(8.7,-.4,.55),4.4),
]
idx=int(sys.argv[-1]) if len(sys.argv)>1 and sys.argv[-1].isdigit() else -1
for n,(name,loc,target,lens) in enumerate(views):
    if idx>=0 and n!=idx:continue
    camd=bpy.data.cameras.new(name); camd.lens=48 if n==5 else lens; camd.type='ORTHO' if n in (0,5) else 'PERSP'; camd.ortho_scale=lens if n in (0,5) else camd.ortho_scale
    cam=bpy.data.objects.new(name,camd); S.collection.objects.link(cam); cam.location=loc; cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler(); S.camera=cam
    for o in candidate:o.hide_render=False
    for o in orig.objects:o.hide_render=False
    S.render.filepath=HERE+'/out/看圖/'+name+'-原始.png'; bpy.ops.render.render(write_still=True)
    for o in orig.objects:o.hide_render=True
    for o in candidate:o.hide_render=False
    S.render.filepath=HERE+'/out/看圖/'+name+'-重建.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam,do_unlink=True); print('RENDERED',name,flush=True)
