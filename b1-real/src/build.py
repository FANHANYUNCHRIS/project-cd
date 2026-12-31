from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
lib=root.parent/'f1-real/src'
read=lambda p:p.read_text(encoding='utf-8-sig')
template=read(root.parent/'f3-real/src/build.py')
exec(template.split('spots=')[0])
shared=read(lib/'equip.py')
exec(shared[:shared.index("@item('01'")])
def part(a,b):return shared[shared.index(a):shared.index(b,shared.index(a))]
H=3.45
exec(part('def wall_run(', 'def tile_floor(').replace("'edge'","'steel'"))
exec(part('def frame(', "@item('08'").replace("box('glass',14.5","box('steel',14.5").replace("box('light',14.5,1.75,1.2,1.3,.03,2.45,.002)","pass").replace("box('steel',14.5,1.75","box('steel' if y<0 else 'white',14.5,1.75").replace("box('steel',15.255","box('dark',15.255").replace("    box('white',0,0,w-.058","    start=len(OB)\n    box('white',0,0,w-.058").replace('def lift(guest):',"    for o in OB[start:]:o['group']='door'\ndef lift(guest):"))
exec(part('def stairs()', 'def pane(').replace('2.57','1.62').replace('5.5/28','.2').replace('2.75','1.8').replace('for i in range(14):','n=9 if direction<0 else 10\n        run=3.75/n\n        for i in range(n):').replace('base+3.65','base+.9+n*rise').replace('0,4,7,11,14','0,2,n//2+1,n-2,n'))
exec(part('def extinguisher()', 'def lightbox(').split("    for j in range(9):")[0])
jobs={}
exec(read(root/'src/equip.py'))
cars=root/'src/cars.py'
exec(read(cars))
exec('stats={}\n'+read(lib/'f1_build.py').split('stats={}\n')[1].split('for key,(label,fn)')[0])
out=[]
for key,(label,fn) in jobs.items():
    start=len(OB)
    fn()
    total=0
    for ob in OB[start:]:
        if 'group' not in ob:ob['group']='shell' if int(key)<4 else 'inside'
        if key in ('05','06'):
            ob['unit']=round((-ob.matrix_world.translation.y-(6.25 if key=='05' else 13.3))/(1.05 if key=='05' else .62))
        total+=finish(ob,key,fn.__name__,label)
    stats[key]=[label,fn.__name__,total]
    print(key,fn.__name__,total,flush=True)
bpy.context.view_layer.update()
for o in OB:
    if o['item']=='10':
        g=o['group']
        if g not in S.collection.children:
            S.collection.children.link(bpy.data.collections.new(g))
        S.collection.objects.unlink(o)
        S.collection.children[g].objects.link(o)
        c=o.copy()
        c['group']='carview'
        c.matrix_world=Matrix.Translation(([4.17,11.83,14.33][int(g[-1])-1],-17.75,0))@Matrix.Rotation(math.pi,4,'Z')@o.matrix_world
        S.collection.objects.link(c)
        o.hide_set(True)
        o.hide_render=True
exec('for o in OB:\n    me=o.data\n'+template.split('for o in OB:\n    me=o.data\n')[1].replace('10.2','-3.8').replace('f3.blend','b1.blend').replace('v=(v@','v=(v@').replace('[-8,-8,-3.8]','([0,0,0] if o["item"]=="10" else [-8,-8,-3.8])'))
