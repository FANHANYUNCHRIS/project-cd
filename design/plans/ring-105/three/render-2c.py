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
H = 4.1
box(-8, -4.4, 8, 5.6, -.4, 0, F); box(-8, -4.4, -7.6, 5.6, 0, .9, W); box(-8, 3.9, -7.6, 5.6, 0, H, W)
box(-8, -4.4, -2.45, -4.2, 0, H, W); box(-1.35, -4.4, 4.4, -4.2, 0, H, W); box(-2.45, -4.4, -1.35, -4.2, 2.3, H, W)
box(4.2, -10, 4.4, -4.2, 0, H, W); box(4.4, -10.2, 8, -10, 0, H, W); box(4.4, -10, 8, -4.4, -.4, 0, F)
box(2.85, -4.21, 3.85, -4.15, .9, 1.5, K); box(-.3, -4.18, 1.55, -3.65, 0, .95, K, .03); box(-.3, -4.2, 1.55, -3.6, .95, .99, W)
# 階梯座位
for i, z in enumerate((-4.18, -3.05, -1.95)): box(-7.6, z, -3.0, z + 1.1 + (.03 if i == 0 else 0), 0, (1.2, .8, .4)[i], W, .015)
for i in range(8): box(-3.68, -4.15 + i * .4125, -3.0, -3.7375 + i * .4125, 0, 1.2 - i * .15 + .001, G)
for i, z in enumerate((-4.18, -3.05, -1.95)):
    y = (1.2, .8, .4)[i]
    for j, x in enumerate((-7.1, -6.35, -5.6, -4.85, -4.1)): box(x - .25, z + .12, x + .25, z + .5, y, y + .08, (K, C, K, P, K)[(j + i) % 5], .03)
    box(-7.55, z + 1.09, -3.7, z + 1.105, y - .05, y - .02, L)
for x in (-3.7, -3.0):
    a = Vector((x, 4.1, 2.1)); b = Vector((x, .85, 1.05)); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=.022, depth=d.length, location=(a + b) / 2); o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(K)
    for t in (0, .5, 1): q = a + d * t; box(x - .018, -q.y - .018, x + .018, -q.y + .018, q.z - .95, q.z, K)
# 雕塑長桌
box(-.55, -1.3, .55, 4.3, .69, .76, W, .034); [box(-.28, z, .28, z + .9, 0, .7, W, .12) for z in (-.8, 1.4, 3.2)]
bpy.ops.mesh.primitive_torus_add(major_radius=.95, minor_radius=.075, major_segments=72, minor_segments=14, location=(0, -.66, 1.72), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(W); bpy.ops.object.shade_smooth()
for z in (-.75, 0, .75, 1.5, 2.25, 3.4, 4.0):
    for s in (-1, 1) if z != -.75 else (-1,): cyl(s * .92, z, .18, .42, .47, K); cyl(s * .92, z, .03, 0, .42, K)
# 圓窩沙發
def poly(pts, y0, y1, m, bev=.03):
    me = bpy.data.meshes.new('p'); n = len(pts); v = [(x, -z, y0) for x, z in pts] + [(x, -z, y1) for x, z in pts]
    me.from_pydata(v, [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]); me.validate()
    o = bpy.data.objects.new('p', me); S.collection.objects.link(o); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; b.limit_method = 'ANGLE'
    return o
A0, A1 = math.pi + .42, 3 * math.pi - .42
def ring(r0, r1, y0, y1, m):
    a = [A0 + (A1 - A0) * i / 60 for i in range(61)]
    poly([(5.2 + r1 * math.cos(t), -1.45 + r1 * math.sin(t)) for t in a] + [(5.2 + r0 * math.cos(t), -1.45 + r0 * math.sin(t)) for t in a[::-1]], y0, y1, m)
ring(1.42, 1.55, 0, 1.15, W); ring(1.28, 1.42, .43, 1.0, G); ring(.85, 1.42, 0, .43, G); cyl(5.2, -1.45, .5, .3, .36, W, 64); cyl(5.2, -1.45, .12, 0, .3, K)
box(-7.58, -4.15, -7.55, -.85, .4, 2.2, GL); box(-7.59, -4.15, -7.54, -.85, 2.2, 2.23, K)
for x in (-6.4, -4.4, -.4, 2.4):
    bpy.ops.object.light_add(type='SPOT', location=(x, 2.4, 4.0), rotation=(math.radians(38), 0, 0)); o = bpy.context.object; o.data.energy = 260; o.data.color = (1, .78, .55); o.data.spot_size = 1.3; o.data.spot_blend = 1; o.data.shadow_soft_size = .15
for s in (-1, 1):
    P0 = [(7.58, .75), (7.58, 2.84), (4.65, 2.84), (4.65, 2.24)] + [(6.5 + .5 * math.sin(t * math.pi / 32), 1.74 + .5 * math.cos(t * math.pi / 32)) for t in range(17)] + [(7.0, .75)]
    poly([(s * x, z) for x, z in P0], 0, .4, W, .04)
    for i, x in enumerate((4.98, 5.62, 6.26)): box(s * x - .27, 2.3, s * x + .27, 2.8, .4, .47, (K, C if s < 0 else P, K)[i], .03)
    for z in (1.0, 1.6): box(s * 7.3 - .24, z - .26, s * 7.3 + .24, z + .26, .4, .47, K, .03)
    for x, z in ((5.3, 1.9), (6.35, 1.5)): cyl(s * x, z, .19, .44, .47, W); cyl(s * x, z, .025, 0, .44, K)
    a, b = sorted((s * 4.65, s * 7.55)); box(a, 2.98, b, 3.55, 0, .4, W, .1)
    for i, x in enumerate((4.98, 5.66, 6.34, 7.02)): box(s * x - .27, 3.03, s * x + .27, 3.45, .4, .47, (K, P if s < 0 else C, K, K)[i], .03)
    for x in (5.32, 6.68): cyl(s * x, 3.85, .17, .42, .45, W); cyl(s * x, 3.85, .025, 0, .42, K)
    a, b = sorted((s * 1.7, s * 7.5)); box(a, 5.22, b, 5.47, 1.06, 1.1, K); [box(s * x - .02, 5.4, s * x + .02, 5.47, 0, 1.06, K) for x in (2, 4.6, 7.2)]
    cyl(s * 2.35, 4.07, .12, 0, H, K)
# 圓角小包廂
def rr(z0, z1, y0, y1, r, n=8):
    c = [(z1 - r, y1 - r, 0), (z0 + r, y1 - r, 1), (z0 + r, y0 + r, 2), (z1 - r, y0 + r, 3)]
    return [(cz + r * math.cos((q + i / n) * math.pi / 2), cy + r * math.sin((q + i / n) * math.pi / 2)) for cz, cy, q in c for i in range(n + 1)]
def tube(x0, x1, z0, z1, y0, y1, t, r, m):
    A, B = rr(z0, z1, y0, y1, r), rr(z0 + t, z1 - t, y0 + t, y1 - t, r - t); n = len(A); v = []; f = []
    for x in (x0, x1): v += [(x, -z, y) for z, y in A] + [(x, -z, y) for z, y in B]
    for i in range(n):
        j = (i + 1) % n; f += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); o = bpy.data.objects.new('t', me); S.collection.objects.link(o); o.data.materials.append(m)
for k in range(4):
    z = -9.95 + k * 1.36; tube(6.1, 7.6, z, z + 1.28, 0, 2.3, .07, .32, W); box(7.5, z + .07, 7.6, z + 1.21, .07, 2.2, G)
    box(6.98, z + .1, 7.5, z + 1.18, .07, .43, G, .05); cyl(6.55, z + .64, .24, .68, .72, W); cyl(6.55, z + .64, .03, .07, .68, K); box(7.0, z + .2, 7.4, z + 1.08, 2.18, 2.21, L)
    for i, q in enumerate((.36, .92)): box(7.02, z + q - .23, 7.45, z + q + .23, .43, .5, (K, P, K, C)[(k + i) % 4], .03)
# 玻璃與框
for a, b in ((-7.6, -.6), (.6, 7.6)): box(a, 2.89, b, 2.91, 0, H, GL)
box(-.6, 2.89, .6, 2.91, .8, H, GL)
for x in (-7.58, -4.42, -2.5, 2.5, 4.42, 7.58): box(x - .03, 2.87, x + .03, 2.93, 0, H, K)
box(-7.6, 2.86, 7.6, 2.94, H - .06, H, K); box(-7.6, 5.5, 7.6, 5.52, 0, 1.15, GL); box(-7.6, 5.48, 7.6, 5.54, 1.15, 1.18, K)
for a in ((-6.35, -3.85, 0, 1.2, K), (-4.85, -2.72, 0, .8, W), (-5.6, -1.62, 0, .4, C), (-7.1, -1.62, 0, .4, K), (-.92, 0, math.pi / 2, 0, P), (.92, 1.5, -math.pi / 2, 0, K), (.92, 3.4, -math.pi / 2, 0, C), (5.2, -2.55, 0, 0, K), (6.25, -1.1, -math.pi / 2, 0, P), (-5.62, 2.55, math.pi, 0, W), (7.3, 1.1, -math.pi / 2, 0, K), (5.7, 3.2, 0, 0, P), (-6.3, 3.2, 0, 0, K), (7.2, -6.9, -math.pi / 2, .05, C)): person(a[0], a[1], a[2], a[3], a[4])
person(-3.2, 4.8, 0, 0, C, False)
person(2.3, -2.9, 0, 0, W, False); person(-2.0, 1.2, 0, 0, K, False)
# 光、鏡頭
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.9, .94, 1, 1); bg.inputs[1].default_value = .75
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(48), math.radians(14), math.radians(28))); bpy.context.object.data.energy = 2.6; bpy.context.object.data.angle = .08
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam
V = {'d': ((4.62, 3.7, 1.7), (6.9, 7.4, .95), 17), 'c': ((1.3, 1.6, 2.3), (6.6, 3.6, .5), 19), 'a': ((7.5, -17.5, 11.5), (-.2, .4, .3), 34), 'b': ((2.2, -2.2, 1.75), (-4.6, 2.6, .95), 20)}
out, which = sys.argv[-2], sys.argv[-1]; p, t, l = V[which]; cam.location = p; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = l
S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True
pr = bpy.context.preferences.addons['cycles'].preferences
for ty in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = ty; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'; break
    except Exception: pass
S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .75; S.render.resolution_x, S.render.resolution_y = 1600, 1000; S.render.filepath = out; bpy.ops.render.render(write_still=True)
