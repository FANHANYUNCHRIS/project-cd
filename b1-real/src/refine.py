"""檢查已存檔的車格副本、四輪著地與分組，由 mesh_audit.py 執行。"""
from mathutils import Vector,Matrix
import math
def validate(scene):
    objects=list(scene.objects)
    materials=set('white wall floor black matte grey dark steel mirror glass frost screen light cream cyan coffee red green'.split())
    assert all(o['m'] in materials for o in objects)
    assert all(o['group'] in ('inside','shell','door','car1','car2','car3','carview') for o in objects)
    views=[o for o in objects if o['group']=='carview']
    for i,x in enumerate([4.17,11.83,14.33],1):
        g='car'+str(i)
        group=[o for o in objects if o['group']==g]
        transform=Matrix.Translation((x,-17.75,0))@Matrix.Rotation(math.pi,4,'Z')
        tri=0
        bottoms=[]
        for o in group:
            assert o['item']=='10'
            tri+=len(o.data.loop_triangles)
            found=next(c for c in views if c.data==o.data and max(abs(a-b) for va,vb in zip(c.matrix_world,transform@o.matrix_world) for a,b in zip(va,vb))<.0001)
            views.remove(found)
            bottom=min((o.matrix_world@Vector(v)).z for v in o.bound_box)
            if bottom<.013:bottoms.append(round(bottom,5))
        assert 12000<=tri<=25000 and bottoms==[.012]*4,(g,tri,bottoms)
        yield f'{g} triangles={tri} tires={bottoms} linked copies={len(group)} bay={x},17.75'
    assert not views
    for key,n,limit in [('05',6,9000),('06',8,6000)]:
        units=[sum(len(o.data.loop_triangles) for o in objects if o['item']==key and o['unit']==i) for i in range(n)]
        assert len(set(units))==1 and 0<units[0]<=limit
        yield f'{key} triangles={units}'
    yield f"moving door components={sum(o['group']=='door' for o in objects)}"
