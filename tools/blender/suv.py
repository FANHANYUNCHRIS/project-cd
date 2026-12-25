# 第二台車：男店員的休旅車（擁有者 2026-12-25：往尖角、平面、金屬板的方向設計）。
# 只取「大平面、硬折線、金屬色」這個方向，造型自己畫：有平的車頂和後車廂蓋，不是單一尖頂，也不是貨斗；不放任何品牌標誌（零法律風險）。
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/suv.py -- cafe/models 1024 128
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *
from shoplib import _finish, _obj

OUT, RES, SAMPLES = args()
reset()
C, WHEEL, R0 = ROOT, (1.45, -1.42), 0.42
mBody, mBlack, mGlass = M('suv_body', '#b4bac2', 0.34, 0.55), M('black', '#1d1d1f', 0.5), M('car_glass', '#15171a', 0.08)
mLed, mTail, mSteel = M('led', '#ffffff', 0.4, emit='#ffffff', emit_strength=1.2), M('tail', '#e0343c', 0.4, emit='#e0343c', emit_strength=0.9), M('rim', '#c9cdd3', 0.3, 0.5)


def facet(pts, mat):
    """一組點（左右對稱）包成最外層的平面，每一面都是平的"""
    bm = bmesh.new()
    for x, y, w in pts:
        for s in (-1, 1):
            bm.verts.new((x, -s * w, y))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges)
    o = _obj(bm, 'facet')
    C._place(o, (0, 0, 0), (0, 0, 0))
    return _finish(o, mat, 0.012, 2, smooth=False)


facet([(2.3, 0.42, 0.78), (2.36, 0.74, 0.8), (2.1, 0.92, 0.84), (1.2, 0.72, 0.985), (-1.5, 0.72, 0.985), (1.5, 0.36, 0.9), (-1.6, 0.36, 0.9), (1.0, 1.08, 0.9), (-2.25, 1.14, 0.84), (-2.34, 0.8, 0.86), (-2.26, 0.42, 0.8)], mBody)
facet([(1.42, 1.0, 0.8), (-2.16, 1.1, 0.82), (0.32, 1.74, 0.6), (-1.52, 1.72, 0.62)], mGlass)                # 座艙：前後擋風和側窗
facet([(0.42, 1.735, 0.63), (-1.62, 1.715, 0.65), (0.3, 1.775, 0.58), (-1.5, 1.755, 0.6)], mBody)             # 平車頂
for s in (-1, 1):                                                                                             # 車窗下緣的折線、後窗柱
    C.box(3.2, 0.03, 0.03, -0.45, 1.075, s * 0.878, mBlack, bevel=0.004, rz=-0.018)
    C.box(0.62, 0.05, 0.028, -1.84, 1.4, s * 0.745, mBody, bevel=0.004, rz=0.78, rx=0)
    for x in WHEEL:                                                                                           # 輪拱：多角形黑框
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.57, radius2=0.57, depth=0.1)
        o = _obj(bm, 'arch')
        C._place(o, (x, R0 + 0.02, s * 0.945), (PI / 2, 0, PI / 8))
        _finish(o, mBlack, 0.008, 2, smooth=False)
        C.cyl(R0, R0, 0.27, x, R0 - 0.135, s * 0.87, mBlack, seg=40, bevel=0.03, rx=PI / 2)
        C.cyl(0.27, 0.27, 0.016, x, R0 - 0.008, s * 1.006, mSteel, seg=6, bevel=0.004, rx=PI / 2)
        for k in range(3):
            C.box(0.03, 0.5, 0.01, x, R0 - 0.25, s * 1.016, mBlack, bevel=0.002, rz=k * PI / 3)
    C.box(1.75, 0.1, 0.08, 0.01, 0.3, s * 0.9, mBlack, bevel=0.012)                                              # 側踏板
    C.box(1.7, 0.02, 0.012, 0.01, 0.415, s * 0.93, M('cyan', '#3ccfd3', 0.45, emit='#3ccfd3', emit_strength=0.35), bevel=0)
    C.box(0.12, 0.12, 0.2, 0.98, 1.08, s * 0.97, mBlack, bevel=0.02)
    for x in (0.52, -0.62):                                                                                   # 門縫
        C.box(0.012, 0.6, 0.012, x, 0.42, s * 0.968, mBlack, bevel=0)
C.box(0.06, 0.035, 1.6, 2.345, 0.775, 0, mLed, bevel=0.006)                                                      # 前後燈：一條細線橫貫
C.box(0.08, 0.13, 1.5, 2.33, 0.5, 0, mBlack, bevel=0.015)
C.box(0.06, 0.035, 1.66, -2.325, 0.98, 0, mTail, bevel=0.006)
C.box(0.1, 0.16, 1.5, -2.28, 0.44, 0, mBlack, bevel=0.015)
bake_and_export('Suv', OUT, RES, SAMPLES, wall_z=-40)
