# 首頁「虛擬店」卡片封面：店的外觀（擁有者 2026-12-03：白色科技風，像蘋果、特斯拉直營店那種；
# 不放他們的標誌；正面平視；沒有人物；晴天）。
# 用 Blender Cycles 直接算一張圖（玻璃、反光、天空都是真的光影）。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/storefront.py -- images/vshop-preview.png 732 960 256
# 這個檔用 Blender 自己的座標（z 往上、-y 是鏡頭方向）。
import bpy, bmesh, math, sys, os
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(a[0] if a else 'storefront.png')
W_, H_ = (int(a[1]), int(a[2])) if len(a) > 2 else (732, 960)
SAMPLES = int(a[3]) if len(a) > 3 else 256
EXPOSURE = float(a[4]) if len(a) > 4 else -1.3

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
C = bpy.context.scene.collection


def hexrgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def mat(name, color, rough=0.5, metal=0.0, transmission=0.0, emit=None, es=1.0, coat=0.0):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*hexrgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = transmission
    if transmission:
        b.inputs['IOR'].default_value = 1.45
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*hexrgb(emit), 1)
        b.inputs['Emission Strength'].default_value = es
    return m


def box(w, d, h, x, y, z, m, bevel=0.0, seg=4, name='box'):
    """w=寬(x) d=深(y) h=高(z)；z 是底部高度"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = (x, y, z + h / 2)
    o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new('bv', 'BEVEL')
        md.width = bevel
        md.segments = seg
        md.harden_normals = True
        for p in o.data.polygons:
            p.use_smooth = True
    C.objects.link(o)
    return o


def cyl(r, h, x, y, z, m, seg=48, r2=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    me = bpy.data.meshes.new('cyl')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('cyl', me)
    o.location = (x, y, z + h / 2)
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    if bevel:
        md = o.modifiers.new('bv', 'BEVEL')
        md.width = bevel
        md.segments = 3
        md.limit_method = 'ANGLE'
        md.harden_normals = True
    C.objects.link(o)
    return o


def ball(r, x, y, z, m, sz=1.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
    me = bpy.data.meshes.new('ball')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('ball', me)
    o.location = (x, y, z)
    o.scale = (1, 1, sz)
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    C.objects.link(o)
    return o


# ── 材質 ────────────────────────────────
mWhite = mat('white_panel', '#f4f4f2', 0.35, coat=0.3)
mWhiteMatte = mat('white_matte', '#ecebe8', 0.6)
mAlu = mat('alu', '#d7d9dc', 0.25, 0.9)
mGlass = mat('glass', '#eef4f7', 0.0, 0.0, transmission=1.0)
mPave = mat('pave', '#b3aea6', 0.7)
mPave2 = mat('pave2', '#9f9a92', 0.7)
for _m in (mPave, mPave2):                     # 地面不要像鏡子一樣反射天空（斜看會整片發白）
    _b = next(n for n in _m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    _b.inputs['Roughness'].default_value = 0.95
    try:
        _b.inputs['Specular IOR Level'].default_value = 0.08
    except Exception:
        pass
mFloorIn = mat('floor_in', '#d6cfc4', 0.3)
mWood = mat('wood', '#a97c52', 0.45)
mCeiling = mat('ceiling_light', '#ffffff', 0.5, emit='#ffefd8', es=2.4)
mScreen = mat('screen', '#ffffff', 0.4, emit='#f2dcb8', es=1.8)
mDark = mat('dark', '#26262a', 0.4)
mGold = mat('gold', '#b8893f', 0.3, 0.85)
mLeaf = mat('leaf', '#5f8a55', 0.6)
mLeaf2 = mat('leaf2', '#79a46a', 0.6)
mTrunk = mat('trunk', '#7a6048', 0.7)
mKraft = mat('kraft', '#b8895a', 0.7)
mBagBlack = mat('bag_black', '#232327', 0.5)
mCup = mat('cup', '#fbfaf7', 0.2)
mLedLine = mat('led_line', '#ffffff', 0.5, emit='#ffffff', es=12)
mText = mat('text', '#2a2a2e', 0.35, 0.2)
mWalk = mat('walk', '#cfcac2', 0.9)
mSoil = mat('soil', '#4a3b2e', 0.95)

# ── 地面：白色石材廣場 ─────────────────────
box(600, 600, 0.1, 0, 250, -0.1, mPave)
for i in range(-14, 15):                       # 鋪面分割線
    box(0.015, 60, 0.002, i * 1.2, 10, 0.0, mPave2)
for j in range(-10, 30):
    box(40, 0.015, 0.002, 0, -8 + j * 1.2, 0.0, mPave2)
box(9.6, 6.2, 0.15, 0, 1.4, 0, mWhiteMatte, bevel=0.03)   # 店的平台
box(3.2, 0.5, 0.08, 0, -1.9, 0, mWhiteMatte, bevel=0.02)  # 入口台階

# ── 建築：整面落地玻璃盒子＋白色屋頂板往前懸挑 ─────────
Wd, Dp, Ht = 8.4, 5.0, 7.2          # 挑高兩層樓的玻璃盒（擁有者 12-03：建築是畫面上半部的主角）
F = 0.15
fy = -1.5                                      # 玻璃面的位置
box(Wd, Dp, 0.02, 0, fy + Dp / 2, F, mFloorIn)
# 後牆、側牆（白色）
box(Wd, 0.3, Ht, 0, fy + Dp, F, mWhite)
for s in (-1, 1):
    box(0.35, Dp, Ht, s * (Wd / 2 - 0.175), fy + Dp / 2, F, mWhite, bevel=0.02)
# 正面玻璃：五片大玻璃，細鋁框（很細，幾乎看不到）
box(Wd - 0.7, 0.03, Ht - 0.05, 0, fy, F, mGlass)
for i in range(1, 5):
    x = -(Wd - 0.7) / 2 + i * (Wd - 0.7) / 5
    box(0.025, 0.06, Ht, x, fy, F, mAlu)
box(Wd - 0.7, 0.06, 0.04, 0, fy, F, mAlu)
# 自動門（中間那片的上下框比較明顯）
box(1.5, 0.08, 0.05, 0, fy - 0.01, F + 2.6, mAlu)
# 屋頂：厚白板、四角圓、往前懸挑，下緣一條燈
roof = box(Wd + 1.6, Dp + 1.8, 0.55, 0, fy + Dp / 2 - 0.5, F + Ht, mWhite, bevel=0.22, seg=8)
box(Wd + 0.8, 0.03, 0.02, 0, fy - 1.3, F + Ht - 0.005, mLedLine)
# 店名（深灰金屬字，屋頂板正面）
cu = bpy.data.curves.new('sign', 'FONT')
cu.body = 'PROJECT.CD'
cu.size = 0.36
cu.extrude = 0.015
cu.align_x = 'CENTER'
cu.align_y = 'CENTER'
cu.space_character = 1.25
t = bpy.data.objects.new('sign', cu)
t.data.materials.append(mText)
t.location = (0, fy - 1.42, F + Ht + 0.27)
t.rotation_euler = (math.pi / 2, 0, 0)
C.objects.link(t)

# ── 室內：發光天花板、後牆大螢幕、木頭長桌、層架、樹 ─────────
box(Wd - 0.8, Dp - 0.4, 0.03, 0, fy + Dp / 2, F + Ht - 0.06, mCeiling)
box(4.6, 0.05, 3.4, 0, fy + Dp - 0.2, F + 2.6, mScreen)
for s in (-1, 1):                              # 兩側層架＋商品
    x = s * 3.1
    for k in range(4):
        box(1.6, 0.35, 0.04, x, fy + Dp - 0.35, F + 0.6 + k * 0.6, mWood)
        for i in range(5):
            mm = (mKraft, mBagBlack, mCup)[(i + k) % 3]
            box(0.18, 0.1, 0.28, x - 0.6 + i * 0.3, fy + Dp - 0.35, F + 0.64 + k * 0.6, mm, bevel=0.02)
for x in (-1.7, 1.7):                          # 兩張原木長桌，上面擺豆袋和杯子
    box(2.4, 0.95, 0.06, x, fy + 2.0, F + 0.86, mWood, bevel=0.02)
    for sx in (-1.0, 1.0):
        box(0.08, 0.8, 0.86, x + sx, fy + 2.0, F, mWood, bevel=0.01)
    for i in range(6):
        mm = (mKraft, mBagBlack)[i % 2]
        box(0.18, 0.1, 0.28, x - 0.8 + i * 0.32, fy + 1.9, F + 0.92, mm, bevel=0.02)
    for i in range(3):
        cyl(0.05, 0.1, x - 0.5 + i * 0.5, fy + 2.25, F + 0.92, mCup, r2=0.06)
for x in (-0.0,):                              # 室內正中一棵樹（白色大花盆）
    cyl(0.45, 0.6, x, fy + 3.2, F, mWhite, bevel=0.03)
    cyl(0.08, 3.4, x, fy + 3.2, F + 0.6, mTrunk, r2=0.05)
    for (dx, dy, dz, r, m) in ((0, 0, 4.6, 1.1, mLeaf), (0.7, 0.2, 4.1, 0.8, mLeaf2), (-0.7, -0.1, 4.15, 0.85, mLeaf2), (0.15, -0.3, 5.3, 0.75, mLeaf)):
        ball(r, x + dx, fy + 3.2 + dy, F + dz, m, 0.85)

box(Wd - 0.8, 1.6, 0.25, 0, fy + Dp - 1.0, F + 3.6, mWhite, bevel=0.03)          # 二樓夾層（後半）
box(Wd - 0.8, 0.02, 0.9, 0, fy + Dp - 1.8, F + 3.85, mGlass)
box(Wd - 0.8, 0.012, 0.02, 0, fy + Dp - 1.82, F + 3.84, mLedLine)
for i in range(7):                             # 夾層上的層架
    box(0.9, 0.3, 1.6, -3.2 + i * 1.07, fy + Dp - 0.32, F + 5.6, mWood if i % 2 else mWhite, bevel=0.02)
# ── 外面：兩個白色大花盆（樹）＋長椅 ─────────────────
# 廣場（擁有者 12-03：建築放畫面上半部，下半部是廣場）：中間淺色步道、兩側白色圓花盆的樹、長椅、地燈
box(3.0, 14.0, 0.012, 0, -9.0, 0.0, mWalk)
for s in (-1, 1):
    box(0.05, 14.0, 0.014, s * 1.5, -9.0, 0.0, mAlu)
    for y, x in ((-3.6, s * 3.8), (-7.0, s * 3.0)):   # 矮的白色圓花盆＋灌木（整個都在畫面裡，不擋建築）
        cyl(0.55, 0.5, x, y, 0, mWhiteMatte, bevel=0.05)
        cyl(0.5, 0.05, x, y, 0.47, mSoil)
        for (dx, dy, dz, r, m) in ((0, 0, 0.85, 0.48, mLeaf), (0.28, 0.1, 0.72, 0.36, mLeaf2), (-0.3, -0.05, 0.74, 0.38, mLeaf2)):
            ball(r, x + dx, y + dy, dz, m, 0.85)
    for y in (-5.2,):
        box(1.8, 0.55, 0.42, s * 2.9, y, 0, mWhiteMatte, bevel=0.05)
        box(1.7, 0.48, 0.05, s * 2.9, y, 0.42, mWood, bevel=0.02)
    for y in (-3.0, -5.4, -7.8, -10.2, -12.6):
        cyl(0.07, 0.45, s * 1.75, y, 0, mAlu, seg=24)
        cyl(0.075, 0.03, s * 1.75, y, 0.45, mLedLine, seg=24)

# ── 晴天的天空＋太陽 ────────────────────────
sc = bpy.context.scene
world = sc.world or bpy.data.worlds.new('World')
sc.world = world
try:
    world.use_nodes = True
except Exception:
    pass
nt = world.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
sky = nt.nodes.new('ShaderNodeTexSky')
try:
    sky.sky_type = 'NISHITA'
except Exception:
    try:
        sky.sky_type = 'MULTIPLE_SCATTERING'
    except Exception:
        pass
for k, v in (('sun_disc', False), ('sun_elevation', math.radians(38)), ('sun_rotation', math.radians(205)), ('altitude', 200), ('air_density', 0.8), ('dust_density', 0.4)):
    try:
        setattr(sky, k, v)
    except Exception:
        pass
bg = nt.nodes.new('ShaderNodeBackground')
bg.inputs['Strength'].default_value = 0.22
outn = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(sky.outputs['Color'], bg.inputs['Color'])
nt.links.new(bg.outputs['Background'], outn.inputs['Surface'])

sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 6.0
sun.angle = math.radians(2.5)
sun.color = hexrgb('#fff3e2')
so = bpy.data.objects.new('sun', sun)
so.rotation_euler = (math.radians(55), 0, math.radians(-125))
C.objects.link(so)


# ── 相機：正面、平視（稍微高一點），直式 ─────────────
cam = bpy.data.cameras.new('cam')
cam.lens = 34
co = bpy.data.objects.new('cam', cam)
co.location = (0, -18.4, 3.5)
co.rotation_euler = (math.radians(90), 0, 0)
C.objects.link(co)
sc.camera = co
cam.shift_y = -0.15             # 鏡頭平視（建築直線不歪），畫面往下移：建築在上半部、天空只留一點，下半部是廣場

sc.render.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:
    print('cpu render', e)
sc.render.resolution_x = W_
sc.render.resolution_y = H_
sc.render.resolution_percentage = 100
try:
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - High Contrast'
except Exception:
    pass
sc.view_settings.exposure = EXPOSURE
sc.render.filepath = OUT
sc.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
print('DONE', OUT)
