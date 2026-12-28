# 2 樓示意圖（白模＋品牌色）：平面座標 x 右、z 前 → Blender x, -z
import bpy, math, sys
from mathutils import Vector
S = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def mat(n, c, r=.6, a=1, e=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r
    if a < 1: b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.02; b.inputs['Roughness'].default_value = 0
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    return m
W, F, K, G = mat('w', (.86, .86, .87)), mat('f', (.78, .78, .79), .35), mat('k', (.012, .012, .014), .5), mat('g', (.55, .56, .58))
C, P, GL, L = mat('c', (.045, .62, .65)), mat('p', (.91, .48, .58)), mat('gl', (.93, .98, 1), a=.1), mat('l', (1, .86, .68), e=6)
SK, GR = mat('sk', (.72, .47, .34)), mat('gr', (.12, .3, .13))
def box(x0, z0, x1, z1, y0, y1, m, bev=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, -(z0 + z1) / 2, (y0 + y1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, z1 - z0, y1 - y0); o.data.materials.append(m)
    bpy.ops.object.transform_apply(scale=True)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 6
    return o
def cyl(x, z, r, y0, y1, m, v=40):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=y1 - y0, vertices=v, location=(x, -z, (y0 + y1) / 2)); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_auto_smooth(); return o
def person(x, z, face, y=0, c=K, sit=True):
    h = .45 if sit else .85; fx, fz = math.sin(face), math.cos(face)
    box(x - .17, z - .13, x + .17, z + .13, y + h, y + h + .55, c, .1)
    if sit: box(x - .15 + fx * .22, z - .1 + fz * .22, x + .15 + fx * .22, z + .14 + fz * .22, y + h - .02, y + h + .14, G, .06); box(x - .13 + fx * .4, z - .06 + fz * .4, x + .13 + fx * .4, z + .06 + fz * .4, y, y + h, G, .04)
    else: box(x - .13, z - .1, x + .13, z + .1, y, y + h, G, .05)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.14, location=(x, -z, y + h + .72)); bpy.context.object.data.materials.append(SK); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.155, location=(x - fx * .03, -z + fz * .03, y + h + .77)); bpy.context.object.data.materials.append(K); bpy.ops.object.shade_smooth()
def poly(pts, y0, y1, m, bev=.03):
    me = bpy.data.meshes.new('p'); n = len(pts); v = [(x, -z, y0) for x, z in pts] + [(x, -z, y1) for x, z in pts]
    me.from_pydata(v, [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]); me.validate()
    o = bpy.data.objects.new('p', me); S.collection.objects.link(o); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; b.limit_method = 'ANGLE'
    return o
def rr(z0, z1, y0, y1, r, n=8):
    c = [(z1 - r, y1 - r, 0), (z0 + r, y1 - r, 1), (z0 + r, y0 + r, 2), (z1 - r, y0 + r, 3)]
    return [(cz + r * math.cos((q + i / n) * math.pi / 2), cy + r * math.sin((q + i / n) * math.pi / 2)) for cz, cy, q in c for i in range(n + 1)]
def tube(x0, x1, z0, z1, y0, y1, t, r, m):
    A, B = rr(z0, z1, y0, y1, r), rr(z0 + t, z1 - t, y0 + t, y1 - t, r - t); n = len(A); v = []; f = []
    for x in (x0, x1): v += [(x, -z, y) for z, y in A] + [(x, -z, y) for z, y in B]
    for i in range(n):
        j = (i + 1) % n; f += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); o = bpy.data.objects.new('t', me); S.collection.objects.link(o); o.data.materials.append(m)

BR, CK, CHO = mat('br', (.5, .24, .09)), mat('ck', (.62, .4, .2)), mat('ch', (.1, .04, .025))
import random; random.seed(4)
def loaf(x, z, y, l=.13, w=.08, a=0, m=BR):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=1, location=(x, -z, y + .055), rotation=(0, 0, a)); o = bpy.context.object; o.scale = (l, w, .062); o.data.materials.append(m); bpy.ops.object.shade_smooth()
def cake(x, z, y, r=.12, m=W, t=P): cyl(x, z, r, y, y + .1, m); cyl(x, z, r * .82, y + .1, y + .115, t); cyl(x, z, .022, y + .115, y + .15, K, 16)
def bag(x, z, y, m=K): box(x - .075, z - .05, x + .075, z + .05, y, y + .24, m, .02); box(x - .05, z + .049, x + .05, z + .053, y + .09, y + .16, W)
def halo(x, z, R, y, m=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=.06, major_segments=96, minor_segments=12, location=(x, -z, y)); bpy.context.object.data.materials.append(m or mat('hl', (1, .92, .8), e=5)); bpy.ops.object.shade_smooth()
def arc(cx, cz, r, a0, a1, n=10): return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def spot(x, z, y, e, tilt=38):
    bpy.ops.object.light_add(type='SPOT', location=(x, -z, y), rotation=(math.radians(tilt), 0, 0)); o = bpy.context.object; o.data.energy = e; o.data.color = (1, .78, .55); o.data.spot_size = 1.3; o.data.spot_blend = 1; o.data.shadow_soft_size = .15
def capsule(x0, z0, x1, z1, y0, y1, m, bev=.03):
    v = z1 - z0 > x1 - x0; r = min(x1 - x0, z1 - z0) / 2; q = math.pi / 2
    p = arc(x0 + r, z0 + r, r, -2 * q, 0, 16) + arc(x0 + r, z1 - r, r, 0, 2 * q, 16) if v else arc(x1 - r, z0 + r, r, -q, q, 16) + arc(x0 + r, z0 + r, r, q, 3 * q, 16)
    return poly(p, y0, y1, m, bev)
which0 = sys.argv[-1]; H = 4.1
box(-8, -4.4, 8, 5.6, -.4, 0, F)
for s in (-1, 1): box(s * 7.8 - .2, -4.4, s * 7.8 + .2, 3.9, 0, .9 if s < 0 or which0[1] != 'a' else .9, W); box(s * 7.8 - .2, 3.9, s * 7.8 + .2, 5.6, 0, H if s < 0 else .9, W); cyl(s * 2.35, 4.07, .12, 0, H, K)
for a, b in (((-7.6, -1.25), (1.25, 7.6)) if which0[0] == '1' else ((-7.6, 7.6),)): box(a, 4.06, b, 4.08, 0, H, GL)
for x in (-7.58, -5, -1.25, 1.25, 5, 7.58): box(x - .03, 4.04, x + .03, 4.1, 0, H, K)
box(-7.6, 4.03, 7.6, 4.11, H - .06, H, K)
if which0[0] == '1':
    box(-8, -4.4, -3.35, -4.2, 0, H, W); box(-3.35, -4.4, -2.15, -4.2, 2.3, H, W); box(-2.15, -4.4, 1.7, -4.2, 0, H, W); box(1.7, -4.4, 2.5, -4.2, 0, .9, W); box(1.7, -4.4, 2.5, -4.2, 1.8, H, W); box(2.5, -4.4, 8, -4.2, 0, H, W)
    # 甜點升降窗
    box(1.7, -5.2, 2.5, -5.1, .9, 1.8, L); box(1.66, -4.21, 1.72, -4.16, .86, 1.84, K); box(2.48, -4.21, 2.54, -4.16, .86, 1.84, K); box(1.66, -4.21, 2.54, -4.16, 1.8, 1.86, K); box(1.7, -5.1, 2.5, -4.4, 1.0, 1.03, W); [cake(x, -4.7, 1.03) for x in (1.9, 2.25)]
    # 麵包牆＋一條白線
    for i in range(5):
        x = -6.98 + i * .72
        for k in range(3):
            y = .55 + k * .55; bpy.ops.object.select_all(action='DESELECT')
            A, B = [[(px, py) for px, py in rr(x, x + .72, y, y + .55, r)] for r in (.012,)][0], rr(x + .05, x + .67, y + .05, y + .5, .12); n = len(A)
            v = [(a, 3.6, b) for a, b in A] + [(a, 3.6, b) for a, b in B] + [(a, 4.12, b) for a, b in B]; f = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [(n + j, n + (j + 1) % n, 2 * n + (j + 1) % n, 2 * n + j) for j in range(n)]
            me = bpy.data.meshes.new('n'); me.from_pydata(v, [], f); o = bpy.data.objects.new('n', me); S.collection.objects.link(o); me.materials.append(W); box(x + .1, -4.14, x + .62, -4.12, y + .44, y + .46, L)
            for q in range(3): loaf(x + .18 + q * .18, -3.82, y + .05, .075 if (i + k) % 2 else .06, .13, random.uniform(-.2, .2), (BR, CK, BR, CHO)[(i + 2 * k) % 4])
    box(-7.0, -4.15, -3.38, -3.6, 0, .55, W); box(-7.0, -4.15, -3.38, -3.6, 2.2, 2.26, W); box(-3.38, -4.15, -3.34, -3.6, 0, 2.26, W); box(-7.02, -4.15, -6.98, -3.6, 0, 2.26, W)
    poly([(-7.58, -4.15), (-6.98, -4.15), (-6.98, -3.6)] + [(-6.1, -3.55)] + arc(-6.1, -2.65, .9, -math.pi / 2, -math.pi, 14) + [(-7.0, 2.2)] + arc(-7.3, 2.2, .3, 0, math.pi / 2, 8) + [(-7.58, 2.5)], 0, .85, W, .03)
    for i in range(13):
        for k in range(2): loaf(-7.42 + k * .24, -2.6 + i * .37, .85, .1, .065, random.uniform(-.4, .4), (BR, CK, CHO, BR, CK)[(i // 2 + k) % 5])
    capsule(-7.55, 2.62, -7.02, 3.25, 0, .85, K); [box(-7.48, 2.75, -7.1, 3.1, .85 + k * .02, .865 + k * .02, G) for k in range(5)]
    # 蛋糕造型圓平台
    cyl(-4.9, .4, 1.35, .06, .45, W, 96); cyl(-4.9, .4, 1.36, .4, .43, P, 96); cyl(-4.9, .4, .85, .45, .8, W, 96); cyl(-4.9, .4, .86, .75, .78, C, 96); cyl(-4.9, .4, 1.2, 0, .06, K, 64)
    for i in range(18): a = i * math.pi / 9; loaf(-4.9 + 1.1 * math.cos(a), .4 + 1.1 * math.sin(a), .45, .13, .075, -a, (BR, CK)[i % 2])
    for i in range(10): a = i * math.pi / 5; cake(-4.9 + .62 * math.cos(a), .4 + .62 * math.sin(a), .8, .1, (W, CHO)[i % 2], (P, W)[i % 2])
    for k in range(3): cyl(-4.9, .4, .3 - k * .08, .8 + k * .12, .92 + k * .12, W, 48)
    # 膠囊平台
    capsule(3.5, .65, 6.3, 1.95, 0, .06, K); capsule(3.4, .55, 6.4, 2.05, .06, .45, W); capsule(3.95, .85, 5.85, 1.75, .45, .8, W); capsule(3.94, .84, 5.86, 1.76, .74, .77, C)
    for i in range(11):
        for z in (.7, 1.9): box(3.85 + i * .2, z - .06, 3.99 + i * .2, z + .06, .45, .56, (P, W, K, C)[i % 4], .01)
    for i in range(6):
        for z in (1.1, 1.5): box(4.2 + i * .25, z - .1, 4.4 + i * .25, z + .1, .8, .9 + .08 * (i % 3), (W, P, W, K)[i % 4], .01)
    # 弧形櫃台
    fr = [(-1.75 + 3.5 * i / 40, -.92 + .38 * math.sin(math.pi * i / 40)) for i in range(41)]; q = math.pi / 2; out_ = arc(-1.75, -1.34, .42, 3 * q, q, 14)[:-1] + fr + arc(1.75, -1.34, .42, q, -q, 14)[1:]
    ins = [(x * .96, -1.3 + (z + 1.3) * .88) for x, z in out_]; poly(ins, 0, .1, K, 0); poly(out_, .1, .9, W, .03); poly([(x * 1.002, z + .004) for x, z in out_], .12, .15, L, 0)
    c = [(-1.15 + 2.5 * i / 30, -1.02 + .36 * math.sin(math.pi * (i / 30 * .71 + .17))) for i in range(31)]; poly([(-1.15, -1.6)] + c + [(1.35, -1.6)], .9, 1.28, GL, 0); poly([(-1.17, -1.62)] + [(x, z + .02) for x, z in c] + [(1.37, -1.62)], 1.28, 1.3, K, 0)
    for i in range(9):
        for k in range(2): cake(-.98 + i * .27, -1.4 + k * .3 + .12 * math.sin(math.pi * i / 8), .9, .1, (W, P, CHO)[(i + k) % 3], (P, W, W)[(i + k) % 3])
    box(-1.85, -1.4, -1.5, -1.37, .95, 1.2, K); box(-2.12, -4.15, 3.5, -3.55, 0, .88, K, .03); box(-2.14, -4.2, 3.52, -3.52, .88, .92, W, .015); box(-.8, -4.05, .1, -3.65, .92, 1.35, W, .06); box(-1.35, -4.0, -1.1, -3.7, .92, 1.4, K, .05)
    # 波浪伴手禮屏／清洗區／波浪豆台
    w_ = [(3.45 + 4.1 * i / 80, -.48 + .1 * math.sin(i / 80 * math.pi * 6)) for i in range(81)]
    for y0, y1 in ((0, .35), (.62, .66), (1.06, 1.1)): poly([(3.45, -.88)] + w_ + [(7.55, -.88)], y0, y1, W, 0)
    box(3.45, -.9, 7.55, -.86, 0, 1.1, W); [bag(3.65 + i * .24, -.65, .35 if i % 2 else .66, (K, W, P, C, K)[i % 5]) for i in range(16)]; [bag(3.65 + i * .24, -.65, .66 if i % 2 else .35, (W, K, C, K, P)[i % 5]) for i in range(16)]
    box(3.5, -1.7, 7.55, -1.0, 0, .9, G, .02); box(3.5, -.9, 7.5, -.885, 1.1, 1.4, GL); [box(x, -1.6, x + .6, -1.1, .9, .905, K) for x in (4.9, 5.6)]
    w_ = [(6.98 + .13 * math.sin(i / 60 * math.pi * 5), .35 + 2.9 * i / 60) for i in range(61)]; poly([(7.58, .35)] + w_ + [(7.58, 3.25)], 0, .85, W, .02)
    for i in range(5): cyl(7.3, .68 + i * .56, .18, .85, .88, K); cyl(7.3, .68 + i * .56, .15, .88, .885, CHO)
    for s in (-1, 1):
        for x, r_, h_ in ((-6.3, .36, .4), (-5.4, .42, .6), (-4.5, .3, .3), (-3.7, .4, .5), (-2.85, .3, .3)):
            cyl(-s * x, 3.55, r_, 0, h_, W, 64); [cake(-s * x + .15 * math.cos(a), 3.55 + .15 * math.sin(a), h_, .09, (W, CHO)[k], (P, C)[k]) if s < 0 else bag(-s * x + .15 * math.cos(a), 3.55 + .15 * math.sin(a), h_, (K, W)[k]) for k, a in enumerate((.4, 3.5))]
    halo(0, 1.75, 1.7, 3.5)
    for x in (-6, -4.4, -.8, 1.2, 4.6, 6.6): spot(x, -2.0, 4.0, 220)
    for a in ((-1.6, -2.1, 0, 0, K), (1.2, -2.3, 0, 0, K), (-1.5, .4, math.pi, 0, C), (-3.0, 1.0, -q, 0, P), (-5.9, -1.9, math.pi, 0, W), (1.7, .3, math.pi, 0, W), (6.55, 2.6, q, 0, K), (3.1, 2.9, math.pi, 0, P)): person(a[0], a[1], a[2], a[3], a[4], False)
else:
    ST = mat('st', (.62, .64, .66), .28)
    box(-8, -4.4, -2.45, -4.2, 0, H, W); box(-2.45, -4.4, -1.35, -4.2, 2.3, H, W); box(-1.35, -4.4, 1.7, -4.2, 0, H, W); box(1.7, -4.4, 2.5, -4.2, 0, .9, W); box(1.7, -4.4, 2.5, -4.2, 1.8, H, W); box(2.5, -4.4, 8, -4.2, 0, H, W); box(1.7, -5.2, 2.5, -5.1, .9, 1.8, L); box(1.66, -4.21, 2.54, -4.16, 1.8, 1.86, K); box(1.66, -4.21, 1.72, -4.16, .86, 1.84, K); box(2.48, -4.21, 2.54, -4.16, .86, 1.84, K)
    for x, z0, col in ((-4.6, -.8, None), (0, -1.4, P), (4.6, -.8, C)):
        capsule(x - .52, z0 + .08, x + .52, z0 + 3.72, 0, .1, K); capsule(x - .57, z0 + .03, x + .57, z0 + 3.77, .1, .84, W); capsule(x - .6, z0, x + .6, z0 + 3.8, .86, .9, ST, .01)
        if col:
            e_ = mat('e' + str(x), (1, .33, .5) if col is P else (.08, .75, .85), e=1.1); R_ = .5; X0, X1, Z0, Z1 = (x - 1.0, x + 1.0, z0 - .2, z0 + 4.0)
            A = arc(X1 - R_, Z0 + R_, R_, -math.pi / 2, 0) + arc(X1 - R_, Z1 - R_, R_, 0, math.pi / 2) + arc(X0 + R_, Z1 - R_, R_, math.pi / 2, math.pi) + arc(X0 + R_, Z0 + R_, R_, math.pi, 1.5 * math.pi)
            cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .03; sp = cu.splines.new('POLY'); sp.points.add(len(A) - 1); sp.use_cyclic_u = True
            for i, (a, b) in enumerate(A): sp.points[i].co = (a, -b, 2.75, 1)
            o = bpy.data.objects.new('c', cu); S.collection.objects.link(o); cu.materials.append(e_)
    for i in range(7):
        for k in range(2): cake(-.25 + k * .5, -.9 + i * .48, .9, .13, (W, P, CHO)[(i + k) % 3], (P, W, W)[(i + k) % 3])
    for i in range(8):
        for k in range(2): loaf(4.35 + k * .4, -.2 + i * .32, .9, .11, .08, .3, mat('dg', (.86, .76, .6)) if i + k == 0 else bpy.data.materials['dg'])
    for i in range(9): bag(-4.8 + (i % 2) * .4, -.4 + i * .36, .9, (K, W)[i % 2])
    # 烘豆機：圓座＋圓形集煙罩
    cyl(-4.7, -3.3, .58, 0, .12, K, 64); cyl(-4.7, -3.3, .5, .12, .3, W, 64); cyl(-4.95, -3.2, .36, .5, .58, ST, 48); cyl(-4.95, -3.2, .3, .58, .6, CHO, 48); box(-5.0, -3.6, -4.35, -3.2, .3, .7, K, .05)
    bpy.ops.mesh.primitive_cylinder_add(radius=.34, depth=.62, vertices=64, location=(-4.62, 3.42, 1.05), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(K); bpy.ops.object.shade_auto_smooth()
    bpy.ops.mesh.primitive_cone_add(radius1=.09, radius2=.24, depth=.36, vertices=48, location=(-4.62, 3.5, 1.6)); bpy.context.object.data.materials.append(ST)
    cyl(-4.7, -3.35, .8, 2.45, 2.7, W, 96); cyl(-4.7, -3.35, .6, 2.43, 2.46, L, 96); cyl(-4.7, -3.35, .14, 2.7, 3.7, K); box(-3.75, -4.15, -3.2, -3.5, 0, 1.3, W, .1)
    # 齊平設備牆
    box(2.62, -4.18, 5.62, -3.24, 0, 2.3, W, .16); box(2.8, -3.26, 3.85, -3.2, .5, 1.95, K, .05); box(2.95, -3.21, 3.7, -3.19, 1.35, 1.75, L); box(2.95, -3.21, 3.7, -3.19, .75, 1.15, L); box(4.02, -3.26, 4.75, -3.2, .3, 2.0, GL if 0 else G, .05); box(4.1, -3.21, 4.67, -3.19, 1.6, 1.64, C); cyl(5.2, -3.0, .26, .55, .85, ST); box(5.0, -3.5, 5.4, -2.95, 1.2, 1.5, W, .06); box(5.08, -3.5, 5.32, -3.25, 0, 1.3, W, .04); box(5.0, -3.4, 5.4, -2.75, 0, .2, W, .04)
    box(-1.0, -4.15, -.58, -3.7, 0, .9, W, .05); box(-.54, -4.15, .62, -3.4, 0, .1, K); [box(-.54, -4.15, .62, -3.4, y, y + .02, ST) for y in (.5, .85, 1.2, 1.55)]; [box(x, -4.13, x + .03, -3.42, 0, 1.9, K) for x in (-.55, .6)]; [loaf(-.35 + i * .2, -3.75, y + .02, .08, .14) for i in range(5) for y in (.5, .85, 1.2, 1.55)]; box(.68, -4.15, 1.6, -3.4, 0, 2.0, W, .1); box(.76, -3.42, 1.52, -3.39, .3, 1.85, G, .03)
    for s, z0, z1 in ((-1, -2.6, -.1), (-1, -.05, 2.4), (1, -2.6, -1.75), (1, -1.7, 2.4)): a, b = sorted((s * 6.95, s * 7.56)); box(a, z0, b, z1, 0, .84, W, .1); box(a - .01, z0, b + .01, z1, .84, .88, ST, .01)
    for i in range(6): cyl(-7.25, .25 + i * .36, .1, .88, 1.12, GL if 0 else CHO); cyl(-7.25, .25 + i * .36, .105, 1.12, 1.16, K)
    capsule(5.35, -1.3, 5.95, -.3, 0, 1.0, W); cyl(5.65, -.8, .2, 1.0, 1.12, ST)
    q = math.pi / 2
    for x in (-6, -3.5, 0, 3.6, 6): spot(x, -2.0, 4.0, 200)
    for a in ((-.95, .3, q, 0, K), (5.45, 1.5, -q, 0, W), (-3.7, .8, -q, 0, K), (-3.6, -3.0, -q, 0, W)): person(a[0], a[1], a[2], a[3], a[4], False)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.9, .94, 1, 1); bg.inputs[1].default_value = .75
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(48), math.radians(14), math.radians(28))); bpy.context.object.data.energy = 2.6; bpy.context.object.data.angle = .08
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam
V = {'1a': ((6.5, -16.5, 11), (0, .3, .4), 33), '1b': ((.9, -4.6, 1.75), (-1.6, 2.2, 1.15), 19), '1c': ((-1.2, -3.4, 1.7), (5.6, .4, .9), 19), '3a': ((6.5, -16.5, 11), (0, .3, .4), 33), '3b': ((2.4, -3.7, 1.8), (-2.4, 2.4, 1.2), 19)}
out, which = sys.argv[-2], sys.argv[-1]; p, t, l = V[which]; cam.location = p; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = l
S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True
pr = bpy.context.preferences.addons['cycles'].preferences
for ty in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = ty; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'; break
    except Exception: pass
S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .75; S.render.resolution_x, S.render.resolution_y = 1600, 1000; S.render.filepath = out; bpy.ops.render.render(write_still=True)
