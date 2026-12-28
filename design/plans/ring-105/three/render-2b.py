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
box(2.85, -4.21, 3.85, -4.15, .9, 1.5, K); box(-.7, -4.18, 1.5, -3.65, 0, .95, K, .03); box(-.7, -4.2, 1.5, -3.6, .95, .99, W)
# 階梯座位
for i, z in enumerate((-4.18, -3.05, -1.95)): box(-7.6, z, -3.0, z + 1.1 + (.03 if i == 0 else 0), 0, (1.2, .8, .4)[i], W, .015)
for i in range(6): box(-3.68, -4.15 + i * .55, -3.0, -3.6 + i * .55, 0, 1.2 - i * .2 + .001, G)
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
# 圓形沙發島＋雕塑
cyl(5.2, -1.5, 1.2, 0, .43, G, 64); cyl(5.2, -1.5, .62, .43, .8, W, 64)
for k in range(9):
    o = box(5.2 - .42 + k * .025, -1.5 - .2, 5.2 + .42 - k * .025, -1.5 + .2, .8 + k * .19, .985 + k * .19, C if k == 5 else W, .03)
    bpy.context.view_layer.update(); o.data.transform(__import__('mathutils').Matrix.Translation((5.2, 1.5, 0)) @ __import__('mathutils').Matrix.Rotation(k * .2, 4, 'Z') @ __import__('mathutils').Matrix.Translation((-5.2, -1.5, 0))) if o.location.length < .01 else setattr(o, 'rotation_euler', (0, 0, k * .2))
box(-7.58, -4.15, -7.55, -.85, .4, 2.2, GL); box(-7.59, -4.15, -7.54, -.85, 2.2, 2.23, K)
for x in (-6.4, -4.4, -.4, 2.4):
    bpy.ops.object.light_add(type='SPOT', location=(x, 2.4, 4.0), rotation=(math.radians(38), 0, 0)); o = bpy.context.object; o.data.energy = 260; o.data.color = (1, .78, .55); o.data.spot_size = 1.3; o.data.spot_blend = 1; o.data.shadow_soft_size = .15
for s in (-1, 1):
    for x in (4.75, 5.9, 7.05): box(s * x - .3, 1.75, s * x + .3, 2.35, .16, .42, G, .06); box(s * x - .3, 1.7, s * x + .3, 1.85, .16, .8, G, .05)
    for x in (5.32, 6.47): cyl(s * x, 2.1, .2, .42, .45, W); cyl(s * x, 2.1, .025, 0, .42, K)
    a, b = sorted((s * 1.7, s * 7.3)); box(a, 5.06, b, 5.43, 1.0, 1.05, K); [cyl(s * x, 5.25, .03, 0, 1, K) for x in (2, 4.5, 7)]
    for x in (2.3, 3.5, 4.7, 5.9, 6.9): cyl(s * x, 4.78, .17, .68, .73, W); cyl(s * x, 4.78, .025, 0, .68, K)
    cyl(s * 2.35, 4.07, .12, 0, H, K)
# 安靜角落
box(6.95, -9.95, 7.6, -4.6, 0, .43, G, .04); box(7.4, -9.95, 7.6, -4.6, .43, .9, G, .04)
for z in (-9.2, -7.9, -6.6, -5.3): cyl(6.45, z, .3, .7, .74, W); cyl(6.45, z, .03, 0, .7, K); cyl(5.85, z, .2, .4, .45, K); cyl(5.85, z, .03, 0, .4, K)
# 玻璃與框
for a, b in ((-7.6, -.6), (.6, 7.6)): box(a, 2.89, b, 2.91, 0, H, GL)
box(-.6, 2.89, .6, 2.91, .8, H, GL)
for x in (-7.58, -4.42, -2.5, 2.5, 4.42, 7.58): box(x - .03, 2.87, x + .03, 2.93, 0, H, K)
box(-7.6, 2.86, 7.6, 2.94, H - .06, H, K); box(-7.6, 5.5, 7.6, 5.52, 0, 1.15, GL); box(-7.6, 5.48, 7.6, 5.54, 1.15, 1.18, K)
for a in ((-6.35, -3.85, 0, 1.2, K), (-4.85, -2.72, 0, .8, W), (-5.6, -1.62, 0, .4, C), (-7.1, -1.62, 0, .4, K), (-.92, 0, math.pi / 2, 0, P), (.92, 1.5, -math.pi / 2, 0, K), (.92, 3.4, -math.pi / 2, 0, C), (4.75, 2.0, 0, 0, W), (-5.9, 2.0, 0, 0, K), (6.1, -1.3, math.pi / 2, 0, K), (4.7, -.75, 0, 0, P), (3.5, 4.75, 0, .25, K), (-4.7, 4.75, 0, .25, P)): person(a[0], a[1], a[2], a[3], a[4])
person(2.3, -2.9, 0, 0, W, False); person(-2.0, 1.2, 0, 0, K, False)
# 光、鏡頭
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.9, .94, 1, 1); bg.inputs[1].default_value = .75
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(48), math.radians(14), math.radians(28))); bpy.context.object.data.energy = 2.6; bpy.context.object.data.angle = .08
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam
V = {'a': ((7.5, -17.5, 11.5), (-.2, .4, .3), 34), 'b': ((2.2, -2.2, 1.75), (-4.6, 2.6, .95), 20)}
out, which = sys.argv[-2], sys.argv[-1]; p, t, l = V[which]; cam.location = p; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = l
S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = True
pr = bpy.context.preferences.addons['cycles'].preferences
for ty in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = ty; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'; break
    except Exception: pass
S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .75; S.render.resolution_x, S.render.resolution_y = 1600, 1000; S.render.filepath = out; bpy.ops.render.render(write_still=True)
