# 素模檢查圖：不打光、不上材質。左邊只留原始，右邊只留重建，兩邊確實互相隱藏。
import bpy, os, json
from mathutils import Vector
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=HERE+'/out/f1.blend'); S=bpy.context.scene
new=[o for o in S.objects if o.type=='MESH']
src=json.load(open(HERE+'/now/now.json',encoding='utf8')); old=[]; mats={}
def mat(c):
    if c not in mats:
        m=bpy.data.materials.new('o'+c); m.diffuse_color=tuple(int(c[j:j+2],16)/255 for j in (0,2,4))+(1,); mats[c]=m
    return mats[c]
for i,p in enumerate(src['out']):
    if p.get('op',1)<1: continue
    a=p['pos']; v=[(a[j]+8,-a[j+2]-8,a[j+1]) for j in range(0,len(a),3)]
    me=bpy.data.meshes.new('o%d'%i); me.from_pydata(v,[],[(j,j+1,j+2) for j in range(0,len(v),3)]); me.materials.append(mat(p.get('color','ffffff')))
    ob=bpy.data.objects.new('o%d'%i,me); S.collection.objects.link(ob); old.append(ob)
glass=[o for o in new if any(s.material and s.material.diffuse_color[3]<1 for s in o.material_slots)]
S.render.engine='BLENDER_WORKBENCH'; d=S.display.shading; d.light='STUDIO'; d.color_type='MATERIAL'; d.show_cavity=True; d.cavity_type='BOTH'; d.show_shadows=False
S.render.resolution_x=900; S.render.resolution_y=800; S.render.resolution_percentage=100; S.display.render_aa='16'
S.view_settings.view_transform='Standard'; S.view_settings.exposure=0; S.render.image_settings.file_format='PNG'
V=[('A俯視',(8,-24,17),(8,-8.6,0),38),('B櫃台',(7.5,-11.6,2.5),(8,-6.6,1.0),26),('C麵包',(11.6,-9.6,2.0),(14.9,-10.6,.95),26),('D豆袋禮盒',(3.6,-10.6,1.9),(1.2,-13.0,.9),26)]
for n,loc,t,l in V:
    c=bpy.data.cameras.new(n); c.lens=l; c.clip_start=.05; o=bpy.data.objects.new(n,c); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler(); S.camera=o
    c.clip_start = 13.5 if n=='A俯視' else .05
    for tag,on,off in (('原始',old,new),('重建',new,old)):
        for x in on: x.hide_render = x in glass
        for x in off: x.hide_render=True
        S.render.filepath=HERE+'/out/看圖/素模-'+n+'-'+tag+'.png'; bpy.ops.render.render(write_still=True)
