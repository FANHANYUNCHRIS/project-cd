from pathlib import Path
import sys,json,os
root=Path(__file__).resolve().parents[1]
lib=root.parent/'f1-real/src'
read=lambda p:p.read_text(encoding='utf-8-sig')
source=read(lib/'build.py')
exec(source.split('H=5.15')[0])
def mat(n):
    if n not in M:M[n]=bpy.data.materials.new(n)
    return M[n]
S.render.engine='BLENDER_WORKBENCH'
S.display.shading.color_type='SINGLE'
S.display.shading.single_color=(.76,)*3
bpy.context.preferences.filepaths.save_version=0
spots=json.loads(read(root/'now/placements.json'))
shared=read(lib/'equip.py')
exec(shared[:shared.index("@item('01'")])
def part(start,end):
    return shared[shared.index(start):shared.index(end,shared.index(start))]
exec(part('def cabinet(', "@item('03'").replace("'top'","'grey'"))
exec(part('def toilet()', "@item('06'").replace('for x in (8.32,9.09):','for x in ((8.32,9.09) if rails else ()):').replace('def toilet():','def toilet(rails=True):'))
exec(part('def extinguisher()', 'def lightbox('))
# 客梯車門於 z=5.038..5.062 橫移，側玻璃收至 5.035。
doors_src=part('def frame(', "@item('08'")
doors_src=doors_src[:doors_src.index('        for y in (1.036')]+doors_src[doors_src.index('    if guest:'):]
doors_src=doors_src.replace('4.27,.04,1.66','4.2375,.04,1.595')
doors_src=doors_src.replace('frame(a,h-.04,.05,.019)',"frame(a,h-.04,.05,.018 if m=='glass' else .019)")
exec(doors_src.replace('    if m!=\'steel\':','    if False:').replace('2.3,5.6','2.28,5.6').replace('15.3,3.35','15.32,3.35').replace('.176,.028,.41,.94','.20,.028,.44,.92').replace('1.235,.002','1.093,.002').replace('        with place(u,0,.02):','        with moving(),place(u,0,.02):').replace("    box('white',0,0,w-.058","    mark=len(OB)\n    box('white',0,0,w-.058").replace('def lift(guest):',"""    for o in OB[mark:]:o['group']='door'
def lift(guest):""").replace('5.5,0,.002','4.7,0,.002').replace("box('glass',14.5","box('mirror',14.5").replace("box('light',14.5,1.75,1.2,1.3,.03,2.45,.002)","pass").replace("box('steel',14.5,1.75","box('steel' if y<0 else 'white',14.5,1.75"))
exec(part('def stairs()', 'def brand(').replace('2.57','2.17').replace('5.5/28','4.7/24').replace('/14','/12').replace('2.75','2.35').replace('range(14)','range(12)').replace('3.65','3.25').replace('0,4,7,11,14','0,3,6,9,12'))
H=4.35
exec(part('def wall_run(', 'def tile_floor(').replace("'edge'","'steel'"))
jobs={}
exec(read(root/'src/equip.py'))
exec('stats={}\n'+read(lib/'f1_build.py').split('stats={}\n')[1].split('for key,(label,fn)')[0])
out=[]
for key,(label,fn) in jobs.items():
    if A and key not in A:continue
    start=len(OB)
    fn()
    total=0
    for ob in OB[start:]:
        if 'group' not in ob:ob['group']='shell' if key in ('11','12') or key=='10' and ob.get('stair') else 'inside'
        total+=finish(ob,key,fn.__name__,label)
    stats[key]=[label,fn.__name__,total]
    print(key,fn.__name__,total,flush=True)
bpy.context.view_layer.update()
for o in OB:
    me=o.data
    me.calc_loop_triangles()
    v=np.array([p.co[:] for p in me.vertices])
    T=np.array(o.matrix_world)
    v=(v@T[:3,:3].T+T[:3,3])*[1,-1,1]+[-8,-8,5.5]
    idx=np.empty(len(me.loop_triangles)*3,'i')
    me.loop_triangles.foreach_get('vertices',idx)
    out.append(dict(name=o.name,item=o['item'],group=o['group'],mat=o['m'],pos=v[idx][:,[0,2,1]].round(6).flatten().tolist()))
for name,data in [('built',dict(out=out)),('counts',stats)]:
    (root/f'now/{name}.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'out/f2.blend'),compress=True)
