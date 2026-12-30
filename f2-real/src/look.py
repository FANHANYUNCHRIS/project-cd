import bpy,sys
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode=True
from groups import *
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=str(root/'out/f2.blend'))
S=bpy.context.scene
new=list(S.objects)
old=[]
by={}
def zone(k,x,z):
    if k=='02':return int(x<6)
    if k=='03':return int(x<2 and z<8.6)
    if k=='06':return int(z>5.4)
    if k=='10':return int(z>3.3)
    if k=='11':return 1 if x<3 else 2 if x>13.5 and z<4 else 3
    return 0
for k,t in original():
    x,_,z=t.mean(0)
    by.setdefault((k,zone(k,x,z)),[]).extend(t[:,[0,2,1]]*[1,-1,1])
for o in new:
    x,v,_=o.matrix_world@(sum((Vector(pt) for pt in o.bound_box),Vector())/8)
    o['zone']=zone(o['item'],x,-v)
for (k,section),v in by.items():
    me=bpy.data.meshes.new(k)
    me.from_pydata(v,[],[(i,i+1,i+2) for i in range(0,len(v),3)])
    o=bpy.data.objects.new(k,me)
    S.collection.objects.link(o)
    o['item']=k
    o['zone']=section
    old.append(o)
S.render.engine='BLENDER_WORKBENCH'
d=S.display.shading
d.light='STUDIO'
d.color_type='SINGLE'
d.single_color=(.76,)*3
d.show_cavity=True
d.cavity_type='BOTH'
S.render.resolution_x=1120
S.render.resolution_y=760
S.render.resolution_percentage=100
S.display.render_aa='8'
S.view_settings.view_transform='Standard'
bpy.ops.object.camera_add()
cam=S.camera=bpy.context.object
cam.data.type='ORTHO'
views=[
('12門槽',2.6,5.05,1.23,3.94,(1,-.1,.18)),
('04夾座',4.27,6.27,.07,1.55,(-1,-.45,.45)),
('12露台',8.76,15.9,.17,1.95,(.3,-1,.35)),
('11按鍵',2.28,5.61,1.15,.85,(.3,-1,.1)),
('11貨梯板',15.32,3.36,1.15,.85,(.3,-1,.1)),
('01椅',4.33,9.9,.41,1.5,(1,-1,.6)),
('02桌',5.05,10.8,.4,3.8,(1,-.19,.65)),
('03圓',1.45,8.05,.37,1.55,(1,-1,.7)),
('04階梯',7.2,6.6,.79,6.9,(.35,-1,.6)),
('05窗椅',1.75,13.6,.26,3.1,(.4,-1,.65)),
('06水槽',11.3,4.88,1,3.7,(-.3,1,.55)),
('06餐盤',11.73,5.92,.65,2.65,(.35,-1,.6)),
('07自助',.625,6.7,.64,2.55,(1,-.45,.6)),
('08衛浴',8.15,.83,.83,2.98,(.12,-1,.6)),
('09水箱',12.07,1.625,.61,1.05,(1,-1,.6)),
('10梯',2.95,1.75,2.65,9.3,(.3,-1,.7)),
('10消防',10.42,5.72,1.11,1.38,(.4,-1,.2)),
('11客梯',1.45,5.2,1.34,4.45,(.35,-1,.25)),
('11門',9.44,3.22,1.18,8.4,(.25,-1,.25)),
('12窗',.2,9.6,2,8.9,(1,-.12,.25)),
('04坐墊',5.15,7.2,.53,1.68,(.5,-1,.46)),
('06排水',11.3,4.88,.825,.99,(-.2,1,1.55)),
('08隔間',10.32,1.75,1.7,9.6,(.01,-.3,1)),
('11貨梯',14.5,3.2,1.28,4,(.45,-1,.32)),
('12圖示',7.2,5.62,3.25,5.4,(.03,-1,.06)),
('00全層',8,8,0,24.3,(0,0,1))]
for name,x,z,y,w,direction in views:
    k=name[:2]
    if args and k not in args:continue
    vec=Vector(direction).normalized()
    cam.location=Vector((x,-z,y))+vec*25
    cam.rotation_euler=(-vec).to_track_quat('-Z','Y').to_euler()
    if k=='00':cam.rotation_euler=(0,0,0)
    cam.data.ortho_scale=w
    cam.data.clip_start=25-w*.7
    cam.data.clip_end=25+w*.7
    for label,show,hide in [('原始',old,new),('重建',new,old)]:
        for o in hide:o.hide_render=True
        for o in show:o.hide_render=k!='00' and (o['item']!=k or o['zone']!=zone(k,x,z))
        S.render.filepath=str(root/'out/看圖'/(name+label+'.png'))
        bpy.ops.render.render(write_still=True)
