# 虛擬店建模共用工具（給 coffee_zone.py 等各區的建模程式 import）。
# 座標一律寫「網頁裡的座標」（three.js：y 往上、z 往鏡頭），這裡自己換成 Blender 的（z 往上）。
# 每個零件可以放在一個「群組座標」裡（at(x, y, z, ry)），跟網頁的 group() 一樣。
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix, Euler

B = Matrix.Rotation(math.radians(90), 4, 'X')      # 網頁座標 → Blender 座標
BI = B.inverted()
PARTS = []
MATS = {}
OPT = {'warp': None, 'fix': False}   # warp：合併前把每個點搬到新位置（整棟放大用，見 shopfront.py 的 grow）；fix＝True 時做的零件已經是新位置，不搬


def tag(start, prefix):
    """把 PARTS[start:] 的材質換成 prefix 開頭的複本：day_ 打烊時收起來、sh_ 看外觀時收起來、dm_ 二樓載好後收起來"""
    for o in PARTS[start:]:
        for i, m in enumerate(o.data.materials):
            if m.name.startswith(prefix):
                continue
            n = prefix + m.name
            if n not in MATS:
                MATS[n] = m.copy()
                MATS[n].name = n
            o.data.materials[i] = MATS[n]


def _warp():
    for o in PARTS:
        if o.get('fix'):                                   # 已經寫成放大後位置的零件：整棟再加寬時整個搬，不拉長
            if OPT.get('shift'):
                cs = [o.matrix_world @ v.co for v in o.data.vertices]
                d = OPT['shift']((min(p.x for p in cs) + max(p.x for p in cs)) / 2)
                if d:
                    o.matrix_world = Matrix.Translation((d, 0, 0)) @ o.matrix_world
            continue
        mw, inv = o.matrix_world.copy(), o.matrix_world.inverted()
        for v in o.data.vertices:
            p = mw @ v.co
            x, y, z = OPT['warp'](p.x, p.z, -p.y)
            v.co = inv @ Vector((x, -z, y))
        o.data.update()


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = os.path.abspath(a[0] if a else '.')
    os.makedirs(out, exist_ok=True)
    return out, int(a[1]) if len(a) > 1 else 2048, int(a[2]) if len(a) > 2 else 96


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    PARTS.clear()


def col():
    return bpy.context.scene.collection


# ── 材質 ─────────────────────────────────────────
def hexrgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def M(name, color, rough=0.6, metal=0.0, alpha=1.0, emit=None, emit_strength=1.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*hexrgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            m.blend_method = 'BLEND'
    if emit:
        b.inputs['Emission Color'].default_value = (*hexrgb(emit), 1)
        b.inputs['Emission Strength'].default_value = emit_strength
    MATS[name] = m
    return m


def _bread(e=0.0):
    """磅蛋糕的剖面：底部小圓角、兩側微微外張、上面是圓頂。e＝往內縮多少"""
    p = [(0.1 - 0.018 + 0.018 * math.sin(k * math.pi / 10), 0.018 - 0.018 * math.cos(k * math.pi / 10)) for k in range(6)]
    p += [(0.1 + 0.004 * k / 4, 0.018 + 0.102 * k / 4) for k in range(1, 4)]
    p += [(0.104 * math.cos(k * math.pi / 32), 0.12 + 0.105 * math.sin(k * math.pi / 32)) for k in range(17)]
    p += [(-x, y) for x, y in reversed(p[:-1])]
    return [(x * (1 - e / 0.104), 0.1125 + (y - 0.1125) * (1 - e / 0.1125)) for x, y in p]


# ── 群組座標 ─────────────────────────────────────
class Frame:
    def __init__(self, m=None):
        self.m = m if m is not None else Matrix.Identity(4)

    def at(self, x=0, y=0, z=0, ry=0, s=1.0):
        return Frame(self.m @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Scale(s, 4))

    def pt(self, p):
        return self.m @ Vector(p)

    # 下面這些跟網頁的 blk / cyl 一樣：y 是物體底部的高度
    def box(self, w, h, d, x, y, z, mat, bevel=0.008, rx=0, ry=0, rz=0, seg=2):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        o = _obj(bm, 'box')
        self._place(o, (x, y + h / 2, z), (rx, ry, rz))
        return _finish(o, mat, min(bevel, w / 2.2, h / 2.2, d / 2.2), seg, smooth=bevel > 0)

    def cyl(self, rt, rb, h, x, y, z, mat, seg=36, bevel=0.004, rx=0, ry=0, rz=0, caps=True):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=rb, radius2=rt, depth=h)
        o = _obj(bm, 'cyl')
        self._place(o, (x, y + h / 2, z), (rx, ry, rz))
        return _finish(o, mat, min(bevel, h / 3, max(rt, rb) / 3), 2)

    def ball(self, r, x, y, z, mat, sx=1, sy=1, sz=1, seg=24, rx=0, ry=0, rz=0):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=r)
        o = _obj(bm, 'ball')
        self._place(o, (x, y, z), (rx, ry, rz), (sx, sy, sz))
        return _finish(o, mat)

    def skin(self, rings, mat, loop=True, caps=True):
        """一圈一圈的點（網頁座標）連成一整塊，沒有接縫。loop＝每圈頭尾相接、caps＝兩端封起來"""
        bm = bmesh.new()
        vs = [[bm.verts.new((x, -z, y)) for x, y, z in r] for r in rings]
        n = len(rings[0])
        for p, q in zip(vs, vs[1:]):
            for i in range(n if loop else n - 1):
                j = (i + 1) % n
                bm.faces.new((p[i], p[j], q[j], q[i]))
        if caps:
            bm.faces.new(list(reversed(vs[0])))
            bm.faces.new(vs[-1])
        if loop:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = _obj(bm, 'skin')
        self._place(o, (0, 0, 0), (0, 0, 0))
        return _finish(o, mat)

    # ── 磅蛋糕：整條、切片、淋面都是一體成形（擁有者 2026-12-25 截圖：接縫很怪、切片會閃）
    def loaf(self, mat, L=0.42, inset=0.0, round=0.028):
        rings = []
        for s in (-1, 1):
            st = [(L / 2 - round * (1 - math.sin(k * math.pi / 12)), round * (1 - math.cos(k * math.pi / 12))) for k in range(6, -1, -1)]
            for z, e in (st if s < 0 else reversed(st)):
                rings.append([(x, y, s * z) for x, y in _bread(inset + e)])
        return self.skin(rings, mat)

    def icing(self, mat, L=0.36, seed=0):
        half, out = [(0.104 * math.sin(k * math.pi / 40), 0.12 + 0.105 * math.cos(k * math.pi / 40)) for k in range(21)] + [(0.104 - 0.004 * k / 10, 0.12 - 0.012 * k) for k in range(1, 10)], []
        dist = [0]
        for p, q in zip(half, half[1:]):
            dist.append(dist[-1] + math.dist(p, q))

        def at(d):                                                       # 從頂端往下走 d 的位置
            i = max(i for i in range(len(dist) - 1) if dist[i] <= d or i == 0)
            t = min(1, (d - dist[i]) / (dist[i + 1] - dist[i]))
            return [half[i][c] + (half[i + 1][c] - half[i][c]) * t for c in (0, 1)]
        N, Q = 72, 18
        for k in range(N + 1):
            z = (k / N - 0.5) * L
            end = 1 - abs(2 * k / N - 1) ** 10
            row = []
            for j in range(Q, -Q - 1, -1):
                u, side = abs(j) / Q, 1 if j >= 0 else -1
                w = 0.5 + 0.5 * math.cos(z * 2 * math.pi / 0.072 + side * 0.9 + seed)
                deep = 0.135 + 0.055 * w ** 1.5 * (0.65 + 0.35 * math.sin(z * 31 + side * 2 + seed))
                x, y = at(u * deep)
                h = 0.011 * (1 - u ** 8) * end - 0.003
                n = math.hypot(x, max(0, y - 0.12)) or 1
                row.append((side * (x + h * x / n), y + h * max(0, y - 0.12) / n, z))
            out.append(row)
        return self.skin(out, mat, loop=False, caps=False)

    def torus(self, R, r, x, y, z, mat, axis='z', seg=48, rx=0, ry=0):
        """axis='z'：圓環立著面向鏡頭（像錶框）；axis='y'：平放"""
        bm = bmesh.new()
        # 用圓管掃一圈做圓環
        ring = []
        for i in range(seg):
            a = i / seg * math.tau
            c = []
            for j in range(12):
                b2 = j / 12 * math.tau
                rr = R + r * math.cos(b2)
                c.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), r * math.sin(b2))))
            ring.append(c)
        for i in range(seg):
            for j in range(12):
                a, b2 = ring[i], ring[(i + 1) % seg]
                bm.faces.new((a[j], b2[j], b2[(j + 1) % 12], a[(j + 1) % 12]))
        o = _obj(bm, 'torus')
        # 上面做出來的圓環在 Blender 的 xy 平面（軸朝 Blender z＝網頁 y）
        self._place(o, (x, y, z), ((math.pi / 2 if axis == 'z' else 0) + rx, ry, 0))
        return _finish(o, mat)

    def tube(self, pts, r, mat):
        """沿著一串點畫圓管（壺嘴、蒸氣管、把手）"""
        cu = bpy.data.curves.new('tube', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = r
        cu.bevel_resolution = 3
        cu.use_fill_caps = True
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(len(pts) - 1)
        for bp, p in zip(sp.bezier_points, pts):
            bp.co = B @ self.pt(p)
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
        o = bpy.data.objects.new('tube', cu)
        col().objects.link(o)
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.convert(target='MESH')
        o = bpy.context.active_object
        o.data.materials.clear()
        o.data.materials.append(mat)
        for p in o.data.polygons:
            p.use_smooth = True
        PARTS.append(o)
        return o

    def _place(self, o, pos, rot, scl=(1, 1, 1)):
        t = self.m @ Matrix.LocRotScale(Vector(pos), Euler(rot, 'XYZ'), Vector(scl))
        o.matrix_world = B @ t @ BI


ROOT = Frame()


def _obj(bm, name):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return bpy.data.objects.new(name, me)


def _finish(obj, mat, bevel=0.0, seg=2, smooth=True):
    obj.data.materials.append(mat)
    if bevel > 0:
        md = obj.modifiers.new('bevel', 'BEVEL')
        md.width = bevel
        md.segments = seg
        md.limit_method = 'ANGLE'
        md.harden_normals = True
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    col().objects.link(obj)
    if OPT['fix']:
        obj['fix'] = 1
    PARTS.append(obj)
    return obj


# ── 合併、展 UV、烘焙柔和陰影、匯出 ─────────────────
def bake_and_export(name, out, res, samples, wall_z=-2.36):
    bpy.ops.object.select_all(action='DESELECT')
    for o in PARTS:
        o.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0]
    bpy.ops.object.convert(target='MESH')            # 套用倒角
    if OPT['warp']:
        bpy.context.view_layer.update()
        _warp()
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=0.004, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    print('TRIS', sum(len(p.vertices) - 2 for p in obj.data.polygons), 'VERTS', len(obj.data.vertices))

    # 地板和後牆只拿來算陰影，不匯出
    white = M('occluder', '#ffffff', 0.8)
    for loc, rot, size in (((0, 0, 0), (0, 0, 0), 10), ((0, -wall_z, 3), (math.pi / 2, 0, 0), 8)):
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size)
        o = _obj(bm, 'occluder')
        o.location = loc
        o.rotation_euler = rot
        col().objects.link(o)
        o.data.materials.append(white)

    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.device = 'CPU'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try:
                prefs.compute_device_type = t
                prefs.get_devices()
                if any(d.type == t for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = True
                    sc.cycles.device = 'GPU'
                    break
            except Exception:
                pass
    except Exception:
        pass
    if sc.world is None:
        sc.world = bpy.data.worlds.new('World')
    sc.world.light_settings.distance = 0.35

    img = bpy.data.images.new(name + '_ao', res, res, alpha=False)
    for mat in obj.data.materials:
        nt = mat.node_tree
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        nt.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    sc.render.bake.margin = 6
    bpy.ops.object.bake(type='AO')
    if any(m.name.startswith('day_') for m in obj.data.materials):       # 打烊會收起來的東西，不要在桌面上留下影子：把它們拿掉，剩下的再烘一次蓋過去
        two = obj.copy()
        two.data = obj.data.copy()
        col().objects.link(two)
        bm = bmesh.new()
        bm.from_mesh(two.data)
        day = {i for i, m in enumerate(two.data.materials) if m.name.startswith('day_')}
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in day], context='FACES')
        bm.to_mesh(two.data)
        bm.free()
        obj.hide_render = True
        bpy.ops.object.select_all(action='DESELECT')
        two.select_set(True)
        bpy.context.view_layer.objects.active = two
        sc.render.bake.use_clear = False
        bpy.ops.object.bake(type='AO')
        bpy.data.objects.remove(two, do_unlink=True)
        obj.hide_render = False
    img.filepath_raw = os.path.join(out, name.lower() + '-ao.png')
    img.file_format = 'PNG'
    img.save()
    for mat in obj.data.materials:
        nt = mat.node_tree
        for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
            nt.nodes.remove(n)

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out, name.lower() + '.glb'), export_format='GLB', use_selection=True,
        export_apply=True, export_yup=True, export_texcoords=True, export_normals=True,
        export_materials='EXPORT', export_extras=False)
    print('DONE', out)
