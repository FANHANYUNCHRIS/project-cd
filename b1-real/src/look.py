import sys,bpy
from pathlib import Path
from mathutils import Vector
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from groups import *
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=str(root/'out/b1.blend'))
S=bpy.context.scene
new=list(S.objects)
old=[]
by={}
for k,t in original():by.setdefault((k,round((t[:,2].mean()-6.25)/1.05) if k=="05" else round((t[:,2].mean()-13.3)/.62) if k=="06" else 0),[]).extend(t[:,[0,2,1]]*[1,-1,1])
for (k,unit),v in by.items():
    me=bpy.data.meshes.new(k)
    me.from_pydata(v,[],[(i,i+1,i+2) for i in range(0,len(v),3)])
    o=bpy.data.objects.new(k,me)
    S.collection.objects.link(o)
    o['item']=k
    o["unit"]=unit
    old.append(o)
ref=(root.parent/'f3-real/src/look.py').read_text(encoding='utf8')
exec('S.render.engine='+ref.split('S.render.engine=')[1].split('views=')[0])
S.render.film_transparent=False
S.world=bpy.data.worlds.new('Studio grey')
S.world.color=(.12,.12,.12)
d.background_type='WORLD'
views=[
('00全層',8,10.6,0,32,(0,0,1)),
('01護角',.2,9.95,1.52,5.7,(1,-.6,.46)),
('02車格',8,17.6,0,8,(.45,1,1.45)),
('03樓梯',2.9,1.75,1.95,8.1,(.36,-1,.85)),
('03電梯',14.5,3.25,1.22,4.4,(.36,-1,.35)),
('04充電',4.26,20.65,.66,2.3,(.55,1,.36)),
('05機車',-2.55,11.5,.56,2.48,(.58,-1,.32)),
('06單車',-2.6,17.64,.52,2.16,(.25,-1,.22)),
('07收納',17.9,10,1.12,5.2,(-1,.46,.35)),
('07側櫃',18.48,19.55,1.05,4.34,(-1,-.52,.41)),
('07箱櫃',-1.92,19.67,.95,5.1,(.45,1,.4)),
('08工具',18.55,16,1.05,6.4,(-1,-.52,.54)),
('09消防',3,5,.53,1.52,(.45,-1,.28)),
('09號誌',5.65,5.59,1.95,.85,(.4,-1,.25))]
for i in range(1,4):
    for name,direction in [('側面',(1,0,.07)),('前斜',(.82,-1,.45)),('後斜',(-.83,1,.42))]:
        views.append(('10'+str(i)+name,0,0,.84,5.92,direction))
for name,x,z,y,w,direction in views:
    k=name[:2]
    if args and k not in args and name not in args:continue
    vec=Vector(direction).normalized()
    cam.location=Vector((x,-z,y))+vec*30
    cam.rotation_euler=(-vec).to_track_quat('-Z','Y').to_euler()
    if k=='00':cam.rotation_euler=(0,0,0)
    cam.data.ortho_scale=w
    cam.data.clip_start=30-w*.85
    cam.data.clip_end=30+w*.85
    for label,show,hide in [('原始',old,new),('重建',new,old)]:
        if k=='10' and show is old:continue
        for o in hide:o.hide_render=True
        for o in show:
            g=o.get('group','')
            o.hide_render=(g!='car'+name[2] if k=='10' else (o['item']=='10' and g!='carview') if k=='00' else o['item']!=k)
            if not o.hide_render and k=='10':o.hide_set(False)
            if not o.hide_render and k in ('05','06'):
                o.hide_render=o.get('unit',0)!=(5 if k=='05' else 7)
        d.color_type='OBJECT' if k=='10' else 'SINGLE'
        if k=='10':
            for o in show:
                if o.hide_render:continue
                m=o['m']
                v={'black':.19,'matte':.095,'steel':.55,'grey':.285,'dark':.065,'glass':.23,'red':.32,'light':.96}.get(m,.76)
                o.color=(v,v,v,.32 if m=='glass' else 1)
        S.render.filepath=str(root/'out/看圖'/(name+label+'.png'))
        bpy.ops.render.render(write_still=True)
