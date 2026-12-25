# 車子共用的做法：車身蒙皮、輪拱、玻璃罩、輪子。car.py（公司車）和 street_cars.py（路上的車）都用
import math
import bpy, bmesh
from mathutils import Matrix
from shoplib import *
from shoplib import _obj

PI = math.pi
pw = lambda v, e: math.copysign(abs(v) ** e, v)


def smooth(keys, n):                                                         # 幾個控制點 → 平滑的曲線
    out = []
    for i in range(len(keys) - 1):
        p0, p1, p2, p3 = keys[max(i - 1, 0)], keys[i], keys[i + 1], keys[min(i + 2, len(keys) - 1)]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return out + [keys[-1]]


def crisp(o, deg=38):                                                        # 轉折大的地方要有稜線，不然整台像一顆糖
    o.data.set_sharp_from_angle(angle=math.radians(deg))
    return o


def hull(F, keys, paint, black, wheels, r, half, seg=28, n=3, e=(0.4, 0.22)):
    """車身：一整塊。每一站是（前後位置, 底, 頂, 半寬）。輪拱真的挖進去，裡面是黑的"""
    rings = [[(x, (lo + hi) / 2 + (hi - lo) / 2 * pw(math.sin(a), e[0]), w * pw(math.cos(a), e[1])) for a in ((k + 0.5) * 2 * PI / seg for k in range(seg))] for x, lo, hi, w in smooth(keys, n)]
    body = F.skin(rings, paint)
    body.data.materials.append(black)
    for x in wheels:
        for s in (-1, 1):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=36, radius1=r * 1.157, radius2=r * 1.157, depth=0.7)
            o = _obj(bm, 'arch')
            F._place(o, (x, r, s * half), (0, 0, 0))
            o.data.materials.append(paint)
            o.data.materials.append(black)
            o.matrix_world = o.matrix_world @ Matrix.Rotation(PI / 2, 4, 'X')
            for f in o.data.polygons:
                f.material_index = 1
            col().objects.link(o)
            bpy.context.view_layer.update()
            md = body.modifiers.new('arch', 'BOOLEAN')
            md.object, md.operation, md.solver = o, 'DIFFERENCE', 'EXACT'
            bpy.context.view_layer.objects.active = body
            bpy.ops.object.modifier_apply(modifier=md.name)
            bpy.data.objects.remove(o, do_unlink=True)
    return crisp(body)


def shell(F, keys, mat, e=0.3, n=4, seg=32):                                 # 一層一層往上收的罩子：每層是（高度, 後, 前, 半寬）
    r = [[((a0 + a1) / 2 + (a1 - a0) / 2 * pw(math.cos(a), e), y, w * pw(math.sin(a), e)) for a in ((k + 0.5) * 2 * PI / seg for k in range(seg))] for y, a0, a1, w in smooth(keys, n)]
    return crisp(F.skin(r, mat))
