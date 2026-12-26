# 第二台車：男店員的休旅車（擁有者 2026-12-25：往尖角、平面、金屬板的方向設計；2026-12-26：不造成網頁卡頓為前提，增加質感與美觀）。
# 只取「大平面、硬折線、金屬色」這個方向，造型自己畫：有平的車頂和後車廂蓋，不是單一尖頂，也不是貨斗；不放任何品牌標誌（零法律風險）。
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/suv.py -- cafe/models 1024 128
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *
from shoplib import _finish, _obj

OUT, RES, SAMPLES = args()
reset()
C, WHEEL, R0 = ROOT, (1.45, -1.42), 0.42
_box = Frame.box
Frame.box = lambda self, *a, seg=1, **k: _box(self, *a, seg=min(seg, 1), **k)

mBody  = M('suv_body', '#b6bcc4', rough=0.24, metal=0.72)                     # 拉絲鈦灰金屬板（硬折線光影分明）
mGloss = M('gloss', '#131518', rough=0.16, metal=0.05)                        # 亮黑輪拱／踏板／保桿
mTire  = M('tire', '#1a1c1f', rough=0.88, metal=0.0)                          # 消光橡膠胎
mGlass = M('car_glass', '#10141a', rough=0.05, metal=0.05)                    # 深邃座艙玻璃
mLed   = M('led', '#ffffff', rough=0.3, emit='#ffffff', emit_strength=1.2)
mTail  = M('tail', '#e02d36', rough=0.3, emit='#e02d36', emit_strength=0.9)
mSteel = M('steel', '#cfd4dc', rough=0.22, metal=0.82)
mCyan  = M('cyan', '#3ccfd3', rough=0.4, emit='#3ccfd3', emit_strength=0.38)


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
    return _finish(o, mat, 0.012, 1, smooth=False)


facet([(2.3, 0.42, 0.78), (2.36, 0.74, 0.8), (2.1, 0.92, 0.84), (1.2, 0.72, 0.985), (-1.5, 0.72, 0.985),
       (1.5, 0.36, 0.9), (-1.6, 0.36, 0.9), (1.0, 1.08, 0.9), (-2.25, 1.14, 0.84), (-2.34, 0.8, 0.86), (-2.26, 0.42, 0.8)], mBody)
facet([(1.42, 1.0, 0.8), (-2.16, 1.1, 0.82), (0.32, 1.74, 0.6), (-1.52, 1.72, 0.62)], mGlass)                # 座艙：前後擋風和側窗
facet([(0.42, 1.735, 0.63), (-1.62, 1.715, 0.65), (0.3, 1.775, 0.58), (-1.5, 1.755, 0.6)], mBody)             # 平車頂
for s in (-1, 1):                                                                                             # 車窗下緣折線、後窗柱
    C.box(3.2, 0.03, 0.025, -0.45, 1.075, s * 0.878, mGloss, bevel=0, rz=-0.018)
    C.box(0.62, 0.05, 0.028, -1.84, 1.4, s * 0.745, mBody, bevel=0, rz=0.78, rx=0)
    for x in WHEEL:                                                                                           # 多角形輪拱＋消光胎＋六角金屬輪圈
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.57, radius2=0.57, depth=0.1)
        o = _obj(bm, 'arch')
        C._place(o, (x, R0 + 0.02, s * 0.945), (PI / 2, 0, PI / 8))
        _finish(o, mGloss, 0.008, 1, smooth=False)
        t_obj = C.cyl(R0, R0, 0.27, x, R0 - 0.135, s * 0.86, mTire, seg=24, bevel=0.028, rx=PI / 2)
        for md in t_obj.modifiers:
            if md.type == 'BEVEL':
                md.segments = 1
        C.cyl(0.28, 0.28, 0.014, x, R0 - 0.007, s * 0.996, mSteel, seg=6, bevel=0, rx=PI / 2)
        for k in range(3):
            C.box(0.032, 0.50, 0.010, x, R0 - 0.25, s * 1.005, mGloss, bevel=0, rz=k * PI / 3)
        C.cyl(0.06, 0.06, 0.014, x, R0 - 0.007, s * 1.008, mSteel, seg=6, bevel=0, rx=PI / 2)
    C.box(1.75, 0.10, 0.08, 0.01, 0.30, s * 0.90, mGloss, bevel=0)                                            # 側踏板
    C.box(1.70, 0.02, 0.012, 0.01, 0.415, s * 0.93, mCyan, bevel=0)
    C.box(0.12, 0.11, 0.19, 0.98, 1.08, s * 0.96, mGloss, bevel=0.015)
    for x in (0.52, -0.62):                                                                                   # 細化門縫（僅貼在腰線平直段）
        C.box(0.008, 0.30, 0.008, x, 0.44, s * 0.968, mGloss, bevel=0)
C.box(0.06, 0.036, 1.60, 2.345, 0.775, 0, mLed, bevel=0)                                                      # 貫穿頭燈
C.box(0.08, 0.13, 1.50, 2.33, 0.50, 0, mGloss, bevel=0)
C.box(0.06, 0.036, 1.66, -2.325, 0.98, 0, mTail, bevel=0)                                                     # 貫穿尾燈
C.box(0.10, 0.16, 1.50, -2.28, 0.44, 0, mGloss, bevel=0)
bake_and_export('Suv', OUT, RES, SAMPLES, wall_z=-40)
