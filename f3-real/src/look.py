import bpy,sys
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode=True
from groups import *
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=str(root/'out/f3.blend'))
S=bpy.context.scene
new=list(S.objects)
old=[]
by={}
def zone(k,x,z,y=1,m=None):
    if k=='12':return 2 if x>4.6 else int(z<8.665)
    if k=='03':return 2 if x>9 else int(x<6.6)
    if k=='10':return 1 if z<3.2 else 2 if z>7 else (3 if x>11 else 5) if z<5.4 else 4
    if k=='07':return 1 if x<11.5 else 2 if x<14 else 3
    if k=='08':return int(x>11.6)
    if k=='14':
        if 2.15<x<2.41 and 5.59<z<5.66 and .9<y<1.4:return 4
        if 15.19<x<15.45 and 3.34<z<3.42 and .9<y<1.4:return 7
        if z<3.11 and x<5.42 and (m is None or m=='grey' or m=='floor' and y>0.02 or m in ('steel','dark') and .41<z<3.09 and .41<x<5.42):return 1
        if 7.72<z<7.89:return 2
        if x<2.46 and 3.4<z<5.27 and m not in ('floor','wall'):return 4
        if 13.01<x<13.61 and 5.68<z<6.26 and m not in ('floor','wall'):return 5
        if 2.67<x<3.05 and 4.42<z<4.8 and m not in ('floor','wall'):return 6
        return 3
    return 0
for k,t,m in original(material=True):
    x,y,z=t.mean(0)
    by.setdefault((k,zone(k,x,z,y,m)),[]).extend(t[:,[0,2,1]]*[1,-1,1])
for o in new:
    x,v,y=o.matrix_world@(sum((Vector(pt) for pt in o.bound_box),Vector())/8)
    o['zone']=zone(o['item'],x,-v,y,o['m'])
    if o['item']=='14' and o['m']=='wall' and .4<x<5.4 and .4<-v<3.1 and o.dimensions.z<.3:o['zone']=1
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
('01\u6392\u6c23',7.7,11.83,1.68,1.78,(-.65,-.4,1)),
('01烘豆',7.85,12.12,.96,3.45,(.48,-1,.53)),
('02集塵',6.36,12.9,2.1,7.45,(-.8,-1,.38)),
('03挑豆',6,9.5,.77,3.85,(1,-.45,.65)),
('03包裝',7.9,9.5,.6,2.65,(.7,-1,.8)),
('04烤箱',15,12.45,1.19,4.35,(-1,-.48,.36)),
('05攪拌',15.1,10.15,.74,2.76,(-1,-.6,.4)),
('06發酵',15.1,11.025,.85,3.25,(-1,-.4,.25)),
('06冷藏',15.1,8.4,1,3.7,(-1,-.4,.25)),
('07水槽',10.8,11.5,.66,3.95,(1,-.25,.95)),
('07島',12.85,10.2,.55,3.5,(1,-.45,.6)),
('08車',10.8,13.54,.88,3.3,(1,-.48,.4)),
('09成品',11.77,5.93,1,3.8,(.35,-1,.26)),
('10儲物',12.3,1.7,1,5.3,(.48,-1,.63)),
('10走道',8.1,5.89,1,5.8,(.1,-1,.4)),
('11浴廁',9.42,1,1,4.2,(.15,-1,.5)),
('12桌',3.3,8.83,.69,2.92,(.55,1,.55)),
('12椅',3.3,8.35,.6,2.18,(-.7,-1,.43)),
('13沙發',4,12.5,.42,4.7,(-.7,-1,.95)),
('13茶水',.75,8.65,.72,3.65,(1,-.3,.63)),
('14梯',2.9,1.77,2.55,10.4,(-.55,-1,.74)),
('14門',12.6,7.8,1.27,4.6,(.2,-1,.18)),
('01孔盤',7.85,12.45,.745,1.55,(.05,-.52,1)),
('03架',9.925,10.42,1,5.3,(-1,-.27,.44)),
('04風管',15,12.45,2.18,7.75,(-1,-.32,.24)),
('07秤料',15.1,9.275,.56,2.15,(-.55,-1,.63)),
('08長凳',12.9,13.975,.24,2.63,(.42,-1,.6)),
('10原料',12.35,4.87,1,3.6,(.2,1,.34)),
('10洗手',9.925,8.225,.6,2.1,(-1,-.3,.72)),
('12矮櫃',5.08,8.9,.54,2.25,(-1,-.36,.45)),
('14客梯',1.8,5.15,1.31,4.4,(.36,-1,.18)),
('14貨梯',15.32,3.37,1.14,.84,(.38,-1,.21)),
('14充電',13.295,5.975,.03,.98,(.38,-1,1.14)),
('14消防',2.82,4.6,1.1,1.45,(1,-.45,.24)),
('10更衣',8.98,4.9,1,5.25,(.2,1,.4)),
('00全層',8,8,0,24.3,(0,0,1))]
for name,x,z,y,w,direction in views:
    k=name[:2]
    if args and k not in args and name not in args:continue
    vec=Vector(direction).normalized()
    cam.location=Vector((x,-z,y))+vec*25
    cam.rotation_euler=(-vec).to_track_quat('-Z','Y').to_euler()
    if k=='00':cam.rotation_euler=(0,0,0)
    cam.data.ortho_scale=w
    cam.data.clip_start=25-(3 if name=='01\u6392\u6c23' else w*.7)
    cam.data.clip_end=25+(3 if name=='01\u6392\u6c23' else w*.7)
    for label,show,hide in [('原始',old,new),('重建',new,old)]:
        for o in hide:o.hide_render=True
        for o in show:o.hide_render=k!='00' and ((o['item']!=k and not (name=='01\u6392\u6c23' and o['item']=='02')) or (name!='12桌' and o['zone']!=zone(k,x,z)))
        S.render.filepath=str(root/'out/看圖'/(name+label+'.png'))
        bpy.ops.render.render(write_still=True)
