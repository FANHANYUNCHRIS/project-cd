# 素模檢查圖：不打光、不上材質。左邊只留原始，右邊只留重建，兩邊確實互相隱藏。
import bpy, os, json
from mathutils import Vector
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
quick='preview' in args
if not quick:bpy.ops.wm.open_mainfile(filepath=HERE+'/out/f1.blend')
S=bpy.context.scene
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
glass={o for o in new if o.get('m')=='glass'}
S.render.engine='BLENDER_WORKBENCH'; d=S.display.shading; d.light='STUDIO'; d.color_type='SINGLE'; d.single_color=(.76,.76,.76); d.show_cavity=True; d.cavity_type='BOTH'; d.show_shadows=False; S.render.film_transparent=False
S.render.resolution_x=1120; S.render.resolution_y=760; S.render.resolution_percentage=100; S.display.render_aa='8' if quick else '8'
S.view_settings.view_transform='Standard'; S.view_settings.exposure=0; S.render.image_settings.file_format='PNG'
V=[
('00後排設備',(5.16,-8,1.79),(6.35,-6,1),37),
('00水槽與儲豆罐',(9.6,-8,1.93),(9.66,-6,.98),23),
('00排水孔',(10.14,-6.53,1.68),(10.525,-6.03,.765),46),
('01右後自助檯',(13.34,-8.02,1.72),(14.18,-5.95,.83),35),
('02麵包層架',(12.45,-10.04,1.65),(15.1,-10.88,1),25),
('02豆袋架',(3.16,-10.8,1.6),(.735,-11.72,1),25),
('03中島玻璃夾',(11.72,-10,1.32),(11.43,-10.89,1.04),39),
('03長檯與中島',(8.6,-9.63,3.1),(12,-12.41,.56),23),
('03結帳檯',(13,-6.7,1.7),(14.65,-8.1,.8),29),
('04餐盤夾子',(10.08,-11.99,1.25),(10.62,-11.42,.854),38),
('05展示櫃',(6.66,-10.6,1.64),(8.62,-8.37,.68),34),
('05玻璃門',(9.18,-6.63,1.54),(8.46,-8.37,.7),31),
('06廁所內',(8.25,-2.99,1.7),(8.05,-.55,.77),31),
('06洗手盆',(7.97,-1.42,1.52),(7.4,-.68,.8),44),
('06分類桶',(10.92,-2.77,1.64),(9.93,-1.55,.62),33),
('07滅火器',(3.53,-4.15,1.44),(2.8,-4.6,1.12),26),
('07燈牌',(8.52,-4.68,2.26),(7.8,-3.37,2.49),31),
('08電梯',(2.84,-8.22,1.65),(1.45,-5.38,1.34),23),
('08外後門',(6.21,-2.95,1.6),(6.1,-.04,1.2),24),
('08後門',(4.45,-4.93,1.6),(6.05,-3.23,1.34),17),
('08貨梯',(13.48,-5.03,1.53),(14.57,-3.24,1.24),15),
('09樓梯',(3.5,-1.85,9),(3,-1.75,2.7),31),
('09踏步',(4.94,-1.46,1.62),(4.19,-1.08,.82),28),
('10自動門與入口',(6.26,-21.18,3.22),(8,-15,2.59),20),
('10自動門感應器',(7.59,-15.48,2.41),(8,-14.45,2.64),38),
('10窗框',(13.8,-7.27,1.61),(15.97,-7.93,1.7),24),
('11牆地收邊',(3.87,-9.2,1.6),(.5,-7.18,1.2),26),
('11天花收邊',(2.1,-8.15,4.24),(.4,-7.34,4.82),32),
('12薄框',(5.05,-6.5,2.73),(4.71,-5.615,3.06),45),
('12菜單板',(5.41,-10.74,2.31),(7.95,-5.62,2.55),22),
('A俯視',(8,-21.5,22),(8,-8.7,0),25),
('B櫃台',(6.1,-12.34,2.61),(8,-6.75,1.06),29)]
for n,loc,t,l in V:
    if args and not any(n.startswith(k) for k in args):continue
    c=bpy.data.cameras.new(n); c.lens=l; c.clip_start=.05; o=bpy.data.objects.new(n,c); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler(); S.camera=o
    c.clip_start = 13.5 if n=='A俯視' else .05
    for tag,on,off in (('原始',old,new),('重建',new,old)):
        if (quick or 'new-only' in args) and on is old:continue
        d.color_type='MATERIAL' if on is old else 'SINGLE'
        for x in on: x.hide_render = x in glass
        for x in off: x.hide_render=True
        S.render.filepath=HERE+'/out/看圖/素模-'+n+'-'+tag+'.png'; bpy.ops.render.render(write_still=True)

