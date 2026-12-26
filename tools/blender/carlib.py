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


def hull(F, keys, paint, black, wheels, r, half, seg=28, n=3, e=(0.4, 0.22), arch_seg=28):
    """車身：一整塊。每一站是（前後位置, 底, 頂, 半寬）。輪拱真的挖進去，裡面是黑的"""
    rings = [[(x, (lo + hi) / 2 + (hi - lo) / 2 * pw(math.sin(a), e[0]), w * pw(math.cos(a), e[1])) for a in ((k + 0.5) * 2 * PI / seg for k in range(seg))] for x, lo, hi, w in smooth(keys, n)]
    body = F.skin(rings, paint)
    body.data.materials.append(black)
    for x in wheels:
        for s in (-1, 1):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=arch_seg, radius1=r * 1.157, radius2=r * 1.157, depth=0.7)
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


def glass_pt(keys, e, y_t, angle, n=2):
    """取玻璃罩在高度層 y_t (0..1) 與角度 angle 上的座標（用來做貼合曲面的 A/C/D 柱）"""
    pts = smooth(keys, n)
    idx = y_t * (len(pts) - 1)
    i0 = min(int(idx), len(pts) - 2)
    f = idx - i0
    y, a0, a1, w = (p * (1 - f) + q * f for p, q in zip(pts[i0], pts[i0 + 1]))
    x = (a0 + a1) / 2 + (a1 - a0) / 2 * pw(math.cos(angle), e)
    z = w * pw(math.sin(angle), e)
    return (x, y, z)


def pillar(F, keys, e, s, a_front, a_back, mat, push=0.013, inset=0.024, steps=3, n=2):
    """沿玻璃罩表面長出貼合曲面的立體車柱，上端收進車頂不外凸"""
    rings = []
    for i in range(steps + 1):
        y_t = 0.02 + (i / steps) * 0.96
        pf = glass_pt(keys, e, y_t, s * a_front, n=n)
        pb = glass_pt(keys, e, y_t, s * a_back, n=n)
        out_f = (pf[0] + math.copysign(push * 0.4, pf[0]), pf[1], pf[2] + s * push)
        out_b = (pb[0] + math.copysign(push * 0.4, pb[0]), pb[1], pb[2] + s * push)
        in_b  = (pb[0] - math.copysign(inset * 0.4, pb[0]), pb[1], pb[2] - s * inset)
        in_f  = (pf[0] - math.copysign(inset * 0.4, pf[0]), pf[1], pf[2] - s * inset)
        rings.append([out_f, out_b, in_b, in_f] if s > 0 else [out_b, out_f, in_f, in_b])
    return crisp(F.skin(rings, mat), 35)
