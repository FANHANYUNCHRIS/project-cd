# 街上的車和後面的公司車（擁有者 2026-12-25：車子要好看一點，要 GT-R 那種感覺）。
# 只取「雙門跑車」共通的樣子：低、寬、長車頭、斜背、尾翼、大輪圈。造型自己畫，**不照抄任何一款**：
# 不做圓形四尾燈、不做品牌的水箱罩和標誌（零法律風險）。車身顏色由網頁換（材質 paint）。
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/car.py -- cafe/models 1024 128
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from shoplib import *
from shoplib import _finish, _obj

OUT, RES, SAMPLES = args()
reset()
PI, C = math.pi, ROOT
mPaint, mBlack, mGlass = M('paint', '#ffffff', 0.28), M('black', '#1d1d1f', 0.45), M('car_glass', '#23272d', 0.1)
mLed, mTail, mSteel = M('led', '#ffffff', 0.4, emit='#ffffff', emit_strength=1.0), M('tail', '#e0343c', 0.4, emit='#e0343c', emit_strength=0.8), M('steel', '#c9cdd3', 0.3, 0.6)
pw = lambda v, e: math.copysign(abs(v) ** e, v)


def smooth(keys, n):                                                         # 幾個控制點 → 平滑的曲線
    out = []
    for i in range(len(keys) - 1):
        p0, p1, p2, p3 = keys[max(i - 1, 0)], keys[i], keys[i + 1], keys[min(i + 2, len(keys) - 1)]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return out + [keys[-1]]


# 車身：一整塊。每一站是（前後位置, 底, 頂, 半寬）
KEYS = [(-2.08, 0.36, 0.90, 0.84), (-2.02, 0.3, 0.945, 0.885), (-1.7, 0.2, 0.955, 0.93), (-1.28, 0.18, 0.93, 0.955), (-0.7, 0.18, 0.86, 0.885), (0.0, 0.18, 0.83, 0.865),
        (0.7, 0.18, 0.84, 0.885), (1.28, 0.18, 0.81, 0.95), (1.72, 0.2, 0.74, 0.92), (2.02, 0.22, 0.655, 0.85), (2.09, 0.27, 0.60, 0.80)]
SEG = 28
rings = []
for x, lo, hi, w in smooth(KEYS, 3):
    rings.append([(x, (lo + hi) / 2 + (hi - lo) / 2 * pw(math.sin(a), 0.4), w * pw(math.cos(a), 0.22)) for a in ((k + 0.5) * 2 * PI / SEG for k in range(SEG))])
body = C.skin(rings, mPaint)
body.data.materials.append(mBlack)
WHEEL, R0 = (1.28, -1.28), 0.35
for x in WHEEL:                                                              # 輪拱：真的挖進去，裡面是黑的
    for s in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=0.405, radius2=0.405, depth=0.7)
        o = _obj(bm, 'arch')
        C._place(o, (x, R0, s * 0.95), (0, 0, 0))                           # 圓柱原本躺著朝左右：網頁座標的 z
        o.data.materials.append(mPaint)
        o.data.materials.append(mBlack)
        o.matrix_world = o.matrix_world @ __import__('mathutils').Matrix.Rotation(PI / 2, 4, 'X')
        for f in o.data.polygons:
            f.material_index = 1
        col().objects.link(o)
        bpy.context.view_layer.update()
        md = body.modifiers.new('arch', 'BOOLEAN')
        md.object, md.operation, md.solver = o, 'DIFFERENCE', 'EXACT'
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(o, do_unlink=True)


def crisp(o, deg=38):                                                          # 轉折大的地方要有稜線，不然整台像一顆糖
    o.data.set_sharp_from_angle(angle=math.radians(deg))
    return o


crisp(body)


def shell(keys, mat, e=0.3, n=4):                                           # 一層一層往上收的玻璃罩：每層是（高度, 後, 前, 半寬）
    r = [[((a0 + a1) / 2 + (a1 - a0) / 2 * pw(math.cos(a), e), y, w * pw(math.sin(a), e)) for a in ((k + 0.5) * 2 * PI / 32 for k in range(32))] for y, a0, a1, w in smooth(keys, n)]
    return crisp(C.skin(r, mat))


shell([(0.76, -1.8, 0.92, 0.79), (0.95, -1.5, 0.6, 0.75), (1.13, -1.1, 0.24, 0.68), (1.25, -0.82, 0.0, 0.63)], mGlass)
shell([(1.225, -0.92, 0.08, 0.655), (1.27, -0.85, 0.01, 0.645), (1.3, -0.72, -0.1, 0.56), (1.308, -0.5, -0.25, 0.3)], mPaint, n=3)   # 車頂跟車身同色
# 車頭：下面一整條黑色進氣口、細長的燈、前下巴；引擎蓋兩道散熱口
C.box(0.16, 0.17, 1.36, 2.03, 0.28, 0, mBlack, bevel=0.03, seg=3)
C.box(0.36, 0.035, 1.62, 1.95, 0.185, 0, mBlack, bevel=0.012)
for s in (-1, 1):
    C.box(0.05, 0.115, 0.47, 2.066, 0.487, s * 0.55, mBlack, bevel=0.014)            # 燈框：白車白天也看得出車燈
    C.box(0.05, 0.05, 0.4, 2.075, 0.52, s * 0.56, mLed, bevel=0.014)
    C.box(0.24, 0.05, 0.04, 1.965, 0.535, s * 0.846, mLed, bevel=0.014, ry=s * 0.2)
    C.box(0.34, 0.02, 0.09, 1.12, 0.818, s * 0.36, mBlack, bevel=0.008, rz=-0.05, ry=s * 0.12)
    C.box(1.75, 0.07, 0.08, 0.0, 0.17, s * 0.865, mBlack, bevel=0.02)          # 側裙
    C.box(0.13, 0.09, 0.17, 0.62, 0.9, s * 0.83, mPaint, bevel=0.035, seg=3)   # 後視鏡
    C.box(0.05, 0.03, 0.12, 0.62, 0.89, s * 0.74, mBlack, bevel=0.008)
    C.box(0.12, 0.17, 0.045, -1.62, 0.93, s * 0.62, mBlack, bevel=0.012, rz=0.25)   # 尾翼的腳
    for k in (0.44, 0.58):
        C.cyl(0.048, 0.048, 0.1, -2.12, 0.235, s * k, mSteel, seg=18, bevel=0.01, rz=PI / 2)
C.box(0.3, 0.035, 1.62, -1.72, 1.09, 0, mPaint, bevel=0.014, seg=3, rz=-0.07)   # 尾翼
for s in (-1, 1):
    C.box(0.34, 0.12, 0.03, -1.72, 1.04, s * 0.815, mPaint, bevel=0.012)
C.box(0.04, 0.05, 1.5, -2.08, 0.72, 0, mTail, bevel=0.014)                  # 尾燈：一整條細線
C.box(0.2, 0.24, 1.5, -2.01, 0.19, 0, mBlack, bevel=0.03, seg=3)
# 輪子：五幅輪圈
for x in WHEEL:
    for s in (-1, 1):
        C.cyl(R0, R0, 0.25, x, R0 - 0.125, s * 0.81, mBlack, seg=36, bevel=0.03, rx=PI / 2)
        C.cyl(0.262, 0.262, 0.012, x, R0 - 0.006, s * 0.932, mSteel, seg=32, bevel=0.003, rx=PI / 2)
        C.cyl(0.236, 0.236, 0.012, x, R0 - 0.006, s * 0.938, mBlack, seg=32, bevel=0.003, rx=PI / 2)
        for k in range(5):
            a = k * 2 * PI / 5 + 0.3
            C.box(0.05, 0.225, 0.016, x - 0.118 * math.sin(a), R0 + 0.118 * math.cos(a) - 0.1125, s * 0.948, mSteel, bevel=0.005, rz=a)
        C.cyl(0.045, 0.045, 0.02, x, R0 - 0.01, s * 0.95, mSteel, seg=16, bevel=0.004, rx=PI / 2)
bake_and_export('Car', OUT, RES, SAMPLES, wall_z=-40)
