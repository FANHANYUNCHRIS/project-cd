# 虛擬店 01 咖啡區：在 Blender 裡建模、烘焙柔和陰影（AO），匯出給 shop/index.html 用。
# 用法（不用開 Blender 視窗）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/coffee_zone.py -- shop/models
# 輸出：coffee.glb（模型）、coffee-ao.png（柔和陰影貼圖，再轉 webp）
# 座標一律寫「網頁裡的座標」（y 往上、z 往鏡頭），程式自己換成 Blender 的（z 往上）。
# 會動的東西（咖啡師、冷卻盤攪拌臂與豆子、儀表指針、看火窗的火光、烘焙曲線螢幕、菜單、冒煙）留在網頁程式裡。
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else '.')
os.makedirs(OUT, exist_ok=True)
AO_RES = int(argv[1]) if len(argv) > 1 else 2048
AO_SAMPLES = int(argv[2]) if len(argv) > 2 else 96

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
col = bpy.context.scene.collection
PARTS = []

# ── 材質 ─────────────────────────────────────────
def hexrgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

MATS = {}
def M(name, color, rough=0.6, metal=0.0, alpha=1.0, emit=None, emit_strength=1.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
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

GOLD = '#b8893f'
mBlack = M('powder_black', '#1f1f24', 0.45, 0.2)
mBlackGloss = M('black_gloss', '#16161a', 0.25, 0.5)
mGold = M('brushed_gold', GOLD, 0.3, 0.85)
mSteel = M('steel', '#c9cdd3', 0.22, 0.95)
mSteelDark = M('steel_dark', '#8f959c', 0.3, 0.9)
mWalnut = M('walnut', '#6f4a30', 0.55)
mWalnutLight = M('walnut_light', '#8a5d3b', 0.5)
mStone = M('stone_white', '#f3f0ea', 0.3)
mCeramic = M('ceramic', '#fbfaf7', 0.15)
mCeramicBlack = M('ceramic_black', '#222226', 0.2)
mGlass = M('smoky_glass', '#cfd6dd', 0.08, 0.1, alpha=0.38)
mBean = M('beans', '#5a3520', 0.65)
mBeanLight = M('beans_light', '#7a4a2a', 0.65)
mCoffee = M('coffee', '#6b3f22', 0.2)
mCrema = M('crema', '#f4ead9', 0.4)
mRubber = M('rubber', '#141416', 0.8)
mLed = M('led_white', '#ffffff', 0.5, emit='#ffffff', emit_strength=3)
mLedGreen = M('led_green', '#7fe0a8', 0.5, emit='#7fe0a8', emit_strength=3)
mBulb = M('bulb', '#ffe2a8', 0.5, emit='#ffe2a8', emit_strength=6)
mCake = M('cake', '#e8b562', 0.6)

# ── 座標與小工具 ─────────────────────────────────
def W(x, y, z):            # 網頁座標 → Blender 座標
    return Vector((x, -z, y))

def finish(obj, mat, bevel=0.0, seg=3, smooth=True):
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
    col.objects.link(obj)
    PARTS.append(obj)
    return obj

def mk(bm, name):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return bpy.data.objects.new(name, me)

def place(obj, x, y, z, rx=0, ry=0, rz=0):
    obj.location = W(x, y, z)
    obj.rotation_euler = (rx, -rz, ry)   # 只會用到單一軸旋轉

def box(w, h, d, x, y, z, mat, bevel=0.008, rx=0, ry=0, rz=0, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    o = mk(bm, 'box')
    place(o, x, y + h / 2, z, rx, ry, rz)
    return finish(o, mat, min(bevel, w / 2.2, h / 2.2, d / 2.2), seg, smooth=bevel > 0)

def cyl(rt, rb, h, x, y, z, mat, seg=36, bevel=0.004, rx=0, ry=0, rz=0, caps=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=rb, radius2=rt, depth=h)
    o = mk(bm, 'cyl')
    place(o, x, y + h / 2, z, rx, ry, rz)
    return finish(o, mat, min(bevel, h / 3, max(rt, rb) / 3), 2)

def ball(r, x, y, z, mat, sx=1, sy=1, sz=1):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=r)
    o = mk(bm, 'ball')
    place(o, x, y, z)
    o.scale = (sx, sz, sy)
    return finish(o, mat)

def torus(R, r, x, y, z, mat, axis='z', seg=48):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=12)
    o = bpy.context.active_object
    col.objects.unlink(o) if o.name in col.objects else None
    for c in o.users_collection:
        c.objects.unlink(o)
    o.location = W(x, y, z)
    # 網頁的 TorusGeometry 平躺在 xy 平面（軸朝 z＝朝鏡頭）；axis='y' 代表平放（軸朝上）
    o.rotation_euler = (math.pi / 2, 0, 0) if axis == 'z' else (0, 0, 0)
    return finish(o, mat)

def tube(points, r, mat):
    """沿著網頁座標的點畫一條圓管（細口壺嘴、蒸氣管、把手）"""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = W(*p)
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('tube', cu)
    col.objects.link(o)
    bpy.context.view_layer.objects.active = o
    for s in bpy.context.view_layer.objects.selected:
        s.select_set(False)
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object
    o.data.materials.clear()
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    PARTS.append(o)
    return o

def at(ox, oy, oz):
    """回傳一組以 (ox,oy,oz) 為原點的小工具（像網頁的 group）"""
    class G:
        def box(s, w, h, d, x, y, z, *a, **k): return box(w, h, d, ox + x, oy + y, oz + z, *a, **k)
        def cyl(s, rt, rb, h, x, y, z, *a, **k): return cyl(rt, rb, h, ox + x, oy + y, oz + z, *a, **k)
        def ball(s, r, x, y, z, *a, **k): return ball(r, ox + x, oy + y, oz + z, *a, **k)
        def torus(s, R, r, x, y, z, *a, **k): return torus(R, r, ox + x, oy + y, oz + z, *a, **k)
        def tube(s, pts, r, mat): return tube([(ox + p[0], oy + p[1], oz + p[2]) for p in pts], r, mat)
    return G()

# ══ 烘豆機（後排左） ══════════════════════════════
r = at(-1.15, 0, -1.85)
for sx in (-0.4, 0.4):
    for sz in (-0.28, 0.28):
        r.cyl(0.035, 0.03, 0.16, sx, 0, sz, mBlackGloss)
r.box(1.0, 0.64, 0.78, 0, 0.16, 0, mBlack, bevel=0.025)
# 機身正面兩片門板（細縫＋把手）、側面散熱孔
for dx in (-0.235, 0.235):
    r.box(0.44, 0.5, 0.012, dx, 0.23, 0.392, mBlack, bevel=0.006)
r.box(0.006, 0.5, 0.004, 0, 0.23, 0.398, mRubber, bevel=0)
r.box(0.012, 0.16, 0.02, -0.05, 0.4, 0.405, mSteel, bevel=0.004)
for k in range(6):
    r.box(0.004, 0.03, 0.3, -0.502, 0.3 + k * 0.05, 0, mRubber, bevel=0)
r.box(1.04, 0.04, 0.82, 0, 0.8, 0, mGold, bevel=0.012)
# 滾筒＋兩條黑色箍
r.cyl(0.4, 0.4, 0.7, 0, 0.89, -0.04, mGold, seg=64, bevel=0.015, rx=math.pi / 2)
for z in (-0.3, 0.22):
    r.torus(0.405, 0.022, 0, 1.24, z, mBlackGloss)
# 正面圓板、看火窗框（火光在網頁裡）、取樣棒、出豆口門
r.cyl(0.43, 0.43, 0.06, 0, 1.21, 0.33, mBlackGloss, seg=64, bevel=0.012, rx=math.pi / 2)
r.torus(0.11, 0.022, 0.13, 1.33, 0.37, mSteel)
r.torus(0.36, 0.008, 0, 1.24, 0.365, mGold, seg=64)
r.cyl(0.018, 0.018, 0.18, 0.2, 1.06, 0.38, mSteel, rx=math.pi / 2)
r.box(0.05, 0.05, 0.08, 0.2, 1.035, 0.5, mWalnut, bevel=0.012)
r.box(0.2, 0.14, 0.03, -0.12, 0.93, 0.37, mSteel, bevel=0.008)
r.box(0.08, 0.02, 0.04, -0.12, 1.0, 0.39, mBlackGloss, bevel=0.005)
# 出豆槽（有兩側擋板）
r.box(0.18, 0.02, 0.32, 0.05, 0.86, 0.5, mSteelDark, bevel=0.004, rx=0.45)
for s in (-1, 1):
    r.box(0.012, 0.06, 0.32, 0.05 + 0.09 * s, 0.86, 0.5, mSteel, bevel=0.003, rx=0.45)
# 控制面板外框（螢幕畫面在網頁裡）＋三顆按鍵
r.box(0.32, 0.22, 0.03, 0.3, 0.41, 0.405, mBlackGloss, bevel=0.008)
for k in range(3):
    r.cyl(0.014, 0.014, 0.012, 0.2 + k * 0.05, 0.36, 0.425, [mLedGreen, mLed, mGold][k], seg=20, rx=math.pi / 2)
# 進豆斗：金屬口＋半透明斗＋豆子＋閘門
r.cyl(0.3, 0.3, 0.03, 0, 2.0, -0.08, mSteel, bevel=0.006)
r.cyl(0.28, 0.07, 0.36, 0, 1.64, -0.08, mGlass, caps=False, bevel=0)
r.cyl(0.21, 0.08, 0.16, 0, 1.67, -0.08, mBean)
r.cyl(0.07, 0.06, 0.07, 0, 1.58, -0.08, mSteel, bevel=0.004)
r.box(0.16, 0.02, 0.03, 0.1, 1.6, -0.08, mBlackGloss, bevel=0.005)
# 煙囪（彎頭往上）＋接環
r.cyl(0.075, 0.075, 1.35, -0.32, 1.5, -0.3, mSteel, bevel=0.004)
for y in (1.85, 2.35):
    r.cyl(0.088, 0.088, 0.04, -0.32, y, -0.3, mBlackGloss, bevel=0.006)
r.cyl(0.095, 0.075, 0.06, -0.32, 2.85, -0.3, mSteelDark, bevel=0.006)
# 集塵筒＋連接管
r.cyl(0.13, 0.13, 0.5, 0.6, 0.32, -0.25, mSteel, bevel=0.006)
r.cyl(0.13, 0.04, 0.16, 0.6, 0.16, -0.25, mSteel, bevel=0.004)
r.cyl(0.14, 0.14, 0.03, 0.6, 0.82, -0.25, mBlackGloss, bevel=0.006)
r.tube([(0.42, 1.15, -0.25), (0.55, 1.15, -0.25), (0.6, 1.0, -0.25), (0.6, 0.85, -0.25)], 0.04, mSteel)
# 冷卻盤（烘豆機左邊；攪拌臂和豆子在網頁裡轉）
t = at(-1.15 - 0.98, 0, -1.85 + 0.3)
t.cyl(0.26, 0.3, 0.6, 0, 0, 0, mBlack, bevel=0.01)
t.box(0.16, 0.12, 0.05, 0, 0.3, 0.27, mBlackGloss, bevel=0.01)
t.cyl(0.44, 0.44, 0.1, 0, 0.6, 0, mSteel, seg=64, bevel=0.008)
t.torus(0.44, 0.012, 0, 0.7, 0, mSteel, axis='y', seg=64)
t.cyl(0.41, 0.41, 0.02, 0, 0.68, 0, mBeanLight, seg=64, bevel=0)
t.cyl(0.03, 0.03, 0.05, 0, 0.69, 0, mBlackGloss)

# ══ 手沖工作檯（後排右） ═════════════════════════════
cx, cz = 1.35, -2.0
box(2.2, 0.82, 0.6, cx, 0.08, cz, mWalnut, bevel=0.012)
box(2.12, 0.08, 0.52, cx, 0, cz - 0.02, mRubber, bevel=0.004)       # 踢腳內縮
for k in range(4):                                                   # 四片門＋把手
    x = cx - 0.825 + k * 0.55
    box(0.53, 0.76, 0.012, x, 0.11, cz + 0.302, mWalnutLight, bevel=0.006)
    box(0.012, 0.14, 0.02, x + (0.2 if k % 2 == 0 else -0.2), 0.6, cz + 0.315, mSteel, bevel=0.004)
box(2.3, 0.05, 0.66, cx, 0.9, cz, mStone, bevel=0.012)
st = at(0.75, 0.95, -2.0)                                            # 手沖架
st.box(0.52, 0.025, 0.18, 0, 0.28, 0, mWalnutLight, bevel=0.006)
st.box(0.52, 0.02, 0.18, 0, 0, 0, mBlackGloss, bevel=0.004)
for s in (-1, 1):
    st.cyl(0.012, 0.012, 0.3, 0.24 * s, 0, 0, mBlackGloss, seg=16)
for dx in (-0.12, 0.12):
    st.cyl(0.075, 0.03, 0.09, dx, 0.305, 0, mCeramic, bevel=0.004)  # 濾杯
    st.cyl(0.072, 0.072, 0.005, dx, 0.39, 0, mCeramic, bevel=0)
    st.cyl(0.06, 0.06, 0.13, dx, 0.02, 0, mGlass, caps=False, bevel=0)
    st.cyl(0.056, 0.056, 0.055, dx, 0.022, 0, mCoffee)
    st.tube([(dx + 0.055, 0.12, 0), (dx + 0.085, 0.1, 0), (dx + 0.085, 0.06, 0), (dx + 0.055, 0.05, 0)], 0.008, mBlackGloss)
k = at(1.3, 0.95, -1.95)                                              # 細口壺
k.cyl(0.085, 0.1, 0.16, 0, 0, 0, mBlackGloss, bevel=0.012)
k.cyl(0.05, 0.06, 0.025, 0, 0.16, 0, mBlackGloss, bevel=0.006)
k.ball(0.018, 0, 0.2, 0, mWalnut)
k.tube([(0.07, 0.03, 0), (0.17, 0.07, 0), (0.2, 0.2, 0), (0.27, 0.23, 0)], 0.011, mBlackGloss)
k.tube([(-0.08, 0.13, 0), (-0.15, 0.12, 0), (-0.15, 0.04, 0), (-0.09, 0.03, 0)], 0.012, mWalnut)
b = at(1.75, 0.95, -1.95)                                             # 電子秤
b.box(0.26, 0.025, 0.2, 0, 0, 0, mBlackGloss, bevel=0.008)
b.box(0.2, 0.005, 0.15, 0, 0.025, -0.01, mSteel, bevel=0.002)
b.box(0.08, 0.012, 0.004, 0, 0.008, 0.101, mLedGreen, bevel=0)
for i in range(3):                                                   # 豆罐
    x = 2.05 + i * 0.17
    cyl(0.07, 0.07, 0.22, x, 0.95, -2.1, mGlass, caps=False, bevel=0)
    cyl(0.064, 0.064, 0.13 + i * 0.02, x, 0.952, -2.1, [mBean, mBeanLight, mBean][i])
    cyl(0.074, 0.074, 0.03, x, 1.17, -2.1, mWalnutLight, bevel=0.006)
# 菜單和招牌的底板（畫面在網頁裡）
box(1.46, 0.44, 0.03, 1.35, 2.13, -2.33, mBlackGloss, bevel=0.008)
box(1.46, 0.86, 0.03, 1.35, 1.22, -2.33, mBlackGloss, bevel=0.008)

# ══ 前台 ═════════════════════════════════════════════
box(3.4, 0.08, 0.62, 0, 0, 0.33, mRubber, bevel=0.004)                 # 踢腳
box(3.5, 0.92, 0.72, 0, 0.08, 0.35, mWalnut, bevel=0.01)
for i in range(49):                                                  # 正面直條紋木板
    x = -1.71 + i * 0.07125
    cyl(0.028, 0.028, 0.84, x, 0.1, 0.705, mWalnutLight, seg=10, bevel=0, caps=False)
box(3.5, 0.012, 0.012, 0, 0.955, 0.725, mGold, bevel=0.002)
box(3.62, 0.06, 0.84, 0, 1.0, 0.35, mStone, bevel=0.018)

# 義式咖啡機（雙沖煮頭）
m = at(-0.55, 1.06, 0.3)
m.box(0.98, 0.05, 0.52, 0, 0, 0, mBlackGloss, bevel=0.012)
m.box(0.92, 0.42, 0.36, 0, 0.05, -0.07, mSteel, bevel=0.035)
for s in (-1, 1):
    m.box(0.035, 0.44, 0.4, 0.475 * s, 0.05, -0.07, mBlackGloss, bevel=0.012)
m.box(0.99, 0.03, 0.42, 0, 0.47, -0.07, mGold, bevel=0.01)
for x0, z0, w, d in ((0, 0.13, 0.9, 0.012), (0, -0.27, 0.9, 0.012), (-0.45, -0.07, 0.012, 0.4), (0.45, -0.07, 0.012, 0.4)):
    m.box(w, 0.012, d, x0, 0.53, z0, mSteel, bevel=0.004)             # 溫杯盤欄杆
for s in (-1, 1):
    for z0 in (0.13, -0.27):
        m.cyl(0.006, 0.006, 0.03, 0.45 * s, 0.5, z0, mSteel, seg=12)
for i in range(4):                                                   # 溫杯盤上的杯子（倒扣）
    m.cyl(0.032, 0.042, 0.06, -0.27 + i * 0.18, 0.5, -0.07, mCeramic if i % 2 == 0 else mCeramicBlack, bevel=0.006)
m.box(0.34, 0.06, 0.008, 0, 0.34, 0.112, mGold, bevel=0.002)          # 正面金色飾條（不放品牌）
for i in range(4):
    m.box(0.045, 0.02, 0.006, -0.12 + i * 0.08, 0.29, 0.112, mLedGreen if i == 1 else mLed, bevel=0)
for dx in (-0.2, 0.2):
    m.cyl(0.07, 0.07, 0.07, dx, 0.2, 0.13, mSteel, bevel=0.01)            # 沖煮頭
    m.cyl(0.062, 0.05, 0.04, dx, 0.16, 0.15, mSteelDark, bevel=0.006)     # 把手的濾杯
    m.cyl(0.02, 0.02, 0.2, dx, 0.075, 0.3, mBlackGloss, bevel=0.006, rx=math.pi / 2 - 0.15)  # 把手
    m.ball(0.024, dx, 0.165, 0.39, mBlackGloss)
    for sx in (-0.02, 0.02):
        m.cyl(0.008, 0.01, 0.025, dx + sx, 0.137, 0.15, mSteel, seg=12)   # 出水嘴
    m.cyl(0.034, 0.028, 0.05, dx, 0.077, 0.15, mCeramic, bevel=0.004)     # 小杯
    m.cyl(0.03, 0.03, 0.002, dx, 0.124, 0.15, mCoffee, bevel=0)
m.box(0.82, 0.025, 0.2, 0, 0.05, 0.16, mSteelDark, bevel=0.006)          # 滴水盤＋格柵
for i in range(11):
    m.box(0.008, 0.005, 0.18, -0.35 + i * 0.07, 0.075, 0.16, mSteel, bevel=0)
for s in (-1, 1):                                                    # 蒸氣管（彎的）＋旋鈕
    m.tube([(0.43 * s, 0.4, 0.13), (0.45 * s, 0.38, 0.2), (0.44 * s, 0.25, 0.23), (0.43 * s, 0.08, 0.22)], 0.009, mSteel)
    m.cyl(0.03, 0.03, 0.035, 0.43 * s, 0.4, 0.12, mBlackGloss, bevel=0.008, rx=math.pi / 2)
    m.box(0.012, 0.05, 0.012, 0.43 * s, 0.42, 0.155, mGold, bevel=0.003)
# 儀表的錶框（指針在網頁裡）
for x in (-0.3, 0.3):
    m.torus(0.042, 0.008, x, 0.37, 0.113, mSteel)

# 磨豆機
g = at(-1.45, 1.06, 0.3)
g.box(0.28, 0.04, 0.34, 0, 0, 0, mBlackGloss, bevel=0.01)
g.box(0.22, 0.46, 0.27, 0, 0.04, -0.04, mBlack, bevel=0.03)
g.box(0.09, 0.03, 0.006, 0, 0.4, 0.096, mLed, bevel=0)
g.box(0.12, 0.05, 0.004, 0, 0.39, 0.094, mBlackGloss, bevel=0)
g.box(0.07, 0.07, 0.09, 0, 0.26, 0.12, mSteel, bevel=0.012)            # 出粉口
for s in (-1, 1):
    g.box(0.015, 0.02, 0.12, 0.05 * s, 0.17, 0.14, mSteel, bevel=0.004)  # 把手架
g.cyl(0.035, 0.035, 0.02, 0, 0.12, 0.1, mSteelDark)
g.cyl(0.065, 0.065, 0.05, 0, 0.5, -0.04, mSteelDark, bevel=0.006)
g.cyl(0.14, 0.06, 0.3, 0, 0.55, -0.04, mGlass, caps=False, bevel=0)
g.cyl(0.115, 0.06, 0.18, 0, 0.56, -0.04, mBean)
g.cyl(0.148, 0.148, 0.03, 0, 0.85, -0.04, mBlackGloss, bevel=0.008)
g.ball(0.02, 0, 0.9, -0.04, mBlackGloss)

# 拉花鋼杯、敲渣桶、做好的拿鐵
cyl(0.05, 0.06, 0.13, 0.15, 1.06, 0.45, mSteel, bevel=0.006, caps=False)
cyl(0.052, 0.052, 0.006, 0.15, 1.06, 0.45, mSteel, bevel=0)
tube([(0.2, 1.17, 0.45), (0.25, 1.15, 0.45), (0.25, 1.09, 0.45), (0.205, 1.08, 0.45)], 0.008, mSteel)
cyl(0.09, 0.09, 0.14, -1.0, 1.06, 0.55, mBlackGloss, bevel=0.01)
cyl(0.075, 0.075, 0.005, -1.0, 1.198, 0.55, mRubber, bevel=0)
box(0.16, 0.025, 0.025, -1.0, 1.17, 0.55, mRubber, bevel=0.008)
for x in (0.85, 1.25):
    cyl(0.12, 0.12, 0.012, x, 1.06, 0.45, mCeramic, bevel=0.004)
    cyl(0.068, 0.05, 0.1, x, 1.072, 0.45, mCeramic, bevel=0.004)
    cyl(0.062, 0.062, 0.004, x, 1.165, 0.45, mCoffee, bevel=0)
    ball(0.032, x, 1.17, 0.45, mCrema, sx=1, sy=0.08, sz=1.25)
    tube([(x + 0.065, 1.15, 0.45), (x + 0.1, 1.14, 0.45), (x + 0.1, 1.1, 0.45), (x + 0.06, 1.09, 0.45)], 0.009, mCeramic)

# ══ 放咖啡的小桌＋兩張椅子（右前） ═══════════════════════
tb = at(1.15, 0, 1.4)
tb.cyl(0.22, 0.26, 0.035, 0, 0, 0, mBlackGloss, bevel=0.01)
tb.cyl(0.03, 0.03, 0.7, 0, 0.035, 0, mBlackGloss)
tb.cyl(0.1, 0.03, 0.04, 0, 0.7, 0, mBlackGloss)
tb.cyl(0.42, 0.42, 0.035, 0, 0.74, 0, mStone, seg=64, bevel=0.012)
tb.cyl(0.065, 0.05, 0.1, -0.12, 0.775, 0.05, mCeramic, bevel=0.004)
tb.cyl(0.06, 0.06, 0.004, -0.12, 0.87, 0.05, mCoffee, bevel=0)
tb.cyl(0.11, 0.11, 0.012, 0.15, 0.775, -0.05, mCeramic, bevel=0.004)
tb.box(0.14, 0.05, 0.1, 0.15, 0.787, -0.05, mCake, bevel=0.01)
tb.box(0.14, 0.012, 0.1, 0.15, 0.837, -0.05, mCrema, bevel=0.004)
for s in (-1, 1):
    c = at(1.15 + 0.62 * s, 0, 1.4)
    for a in (-1, 1):
        for b2 in (-1, 1):
            c.cyl(0.016, 0.014, 0.43, 0.15 * a, 0, 0.15 * b2, mBlackGloss, seg=16)
    c.box(0.4, 0.045, 0.4, 0, 0.43, 0, mWalnutLight, bevel=0.018)
    c.box(0.035, 0.36, 0.38, 0.18 * s, 0.5, 0, mWalnutLight, bevel=0.015, rz=0.1 * s)
    for b2 in (-1, 1):
        c.cyl(0.013, 0.013, 0.1, 0.18 * s, 0.43, 0.16 * b2, mBlackGloss, seg=12)

# ══ 吊燈（前台上方） ═══════════════════════════════════
for x in (0, 1.1):
    cyl(0.004, 0.004, 0.5, x, 2.4, 0.35, mRubber, seg=8, bevel=0)
    cyl(0.02, 0.02, 0.04, x, 2.43, 0.35, mGold)
    cyl(0.04, 0.17, 0.15, x, 2.28, 0.35, mBlackGloss, bevel=0.006, caps=False)
    cyl(0.17, 0.17, 0.01, x, 2.275, 0.35, mGold, bevel=0, caps=False)
    ball(0.05, x, 2.3, 0.35, mBulb)

# ══ 合併、展 UV、烘焙柔和陰影 ═══════════════════════════
bpy.ops.object.select_all(action='DESELECT')
for o in PARTS:
    o.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0]
bpy.ops.object.convert(target='MESH')            # 套用倒角
bpy.ops.object.join()
obj = bpy.context.active_object
obj.name = 'CoffeeZone'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.004, rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
print('TRIS', sum(len(p.vertices) - 2 for p in obj.data.polygons), 'VERTS', len(obj.data.vertices))

# 地板（只拿來擋光、算地上的陰影，不匯出）
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=8)
floor = mk(bm, 'Floor')
floor.location = (0, 0, 0)
col.objects.link(floor)
floor.data.materials.append(M('floor', '#ffffff', 0.8))
# 後牆（讓後排器材背後有一點暗）
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6)
wall = mk(bm, 'Wall')
wall.location = W(0, 3, -2.36)
wall.rotation_euler = (math.pi / 2, 0, 0)
col.objects.link(wall)
wall.data.materials.append(M('floor', '#ffffff', 0.8))

sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = AO_SAMPLES
sc.cycles.device = 'CPU'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = t
            prefs.get_devices()
            if any(d.type == t for d in prefs.devices):
                for d in prefs.devices:
                    d.use = True
                sc.cycles.device = 'GPU'
                print('GPU', t)
                break
        except Exception:
            pass
except Exception as e:
    print('no gpu prefs', e)
if sc.world is None:
    sc.world = bpy.data.worlds.new('World')
sc.world.light_settings.distance = 0.35

img = bpy.data.images.new('coffee_ao', AO_RES, AO_RES, alpha=False)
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
img.filepath_raw = os.path.join(OUT, 'coffee-ao.png')
img.file_format = 'PNG'
img.save()
for mat in obj.data.materials:
    nt = mat.node_tree
    for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
        nt.nodes.remove(n)

# ══ 匯出 ══════════════════════════════════════════════
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'coffee.glb'), export_format='GLB', use_selection=True,
    export_apply=True, export_yup=True, export_texcoords=True, export_normals=True,
    export_materials='EXPORT', export_extras=False)
print('DONE', OUT)
