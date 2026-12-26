# 後面那台公司車（擁有者 2026-12-25：先要低趴跑車的感覺，後來要「設計車子的外型」，而且路上的車不要跟它一樣；2026-12-26：不造成網頁卡頓為前提，增加質感與美觀）。
# 專屬設計：一條弧線從車頭拉到車尾、整片黑色座艙、前後各一條橫貫的細燈、雙色空力輪圈，側邊一條青接粉的細線（跟大門兩側同色）。
# 沒有排氣管、尾翼、水箱罩。造型自己畫，不照抄任何品牌（零法律風險）。路上的普通車在 street_cars.py
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/car.py -- cafe/models 1024 128
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *

OUT, RES, SAMPLES = args()
reset()
C, WHEEL, R0 = ROOT, (1.31, -1.29), 0.355
_box = Frame.box
Frame.box = lambda self, *a, seg=1, **k: _box(self, *a, seg=min(seg, 1), **k)

mPaint = M('paint', '#ffffff', rough=0.16, metal=0.16)
mBlack = M('black', '#1d1d1f', rough=0.55, metal=0.0)
mGloss = M('gloss', '#111316', rough=0.14, metal=0.06)
mTire  = M('tire', '#1a1c1f', rough=0.88, metal=0.0)
mGlass = M('car_glass', '#10141a', rough=0.05, metal=0.05)
mLed   = M('led', '#ffffff', rough=0.3, emit='#ffffff', emit_strength=1.2)
mTail  = M('tail', '#e02d36', rough=0.3, emit='#e02d36', emit_strength=0.9)
mSteel = M('steel', '#dce0e6', rough=0.22, metal=0.82)
mCyan  = M('cyan', '#3ccfd3', rough=0.4, emit='#3ccfd3', emit_strength=0.38)
mPink  = M('pink', '#ff7eb3', rough=0.4, emit='#ff7eb3', emit_strength=0.38)

hull(C, [(-2.1, 0.40, 0.90, 0.78), (-2.04, 0.30, 0.95, 0.86), (-1.7, 0.20, 0.96, 0.94), (-1.29, 0.17, 0.935, 0.955),
         (-0.65, 0.16, 0.87, 0.885), (0.0, 0.16, 0.845, 0.87), (0.65, 0.16, 0.85, 0.89), (1.31, 0.17, 0.865, 0.955),
         (1.75, 0.19, 0.775, 0.92), (2.03, 0.22, 0.67, 0.85), (2.11, 0.27, 0.61, 0.78)],
     mPaint, mBlack, WHEEL, R0, 0.95, seg=24, n=3, arch_seg=22)

# 座艙：擋風玻璃、車頂、後窗是同一片深邃黑色弧面，沒有柱子
shell(C, [(0.72, -1.98, 1.24, 0.77), (0.90, -1.78, 0.92, 0.755), (1.06, -1.42, 0.55, 0.70),
          (1.18, -1.02, 0.20, 0.62), (1.25, -0.70, -0.08, 0.48), (1.27, -0.50, -0.28, 0.24)],
      mGlass, e=0.42, n=4, seg=28)

# 前後的燈：各一條橫貫整個車寬的細線，嵌在亮黑溝裡
C.box(0.08, 0.10, 1.46, 2.085, 0.445, 0, mGloss, bevel=0.018)
C.box(0.08, 0.034, 1.38, 2.10, 0.478, 0, mLed, bevel=0)
C.box(0.08, 0.10, 1.58, -2.07, 0.74, 0, mGloss, bevel=0.018)
C.box(0.08, 0.034, 1.52, -2.09, 0.773, 0, mTail, bevel=0)
C.box(0.14, 0.07, 1.02, 2.055, 0.30, 0, mGloss, bevel=0.015)                  # 窄進氣口
C.box(0.26, 0.035, 1.56, 1.98, 0.19, 0, mGloss, bevel=0)                      # 亮黑前下巴
C.box(0.20, 0.15, 1.42, -2.00, 0.27, 0, mGloss, bevel=0.015)                  # 亮黑後下擾流
for s in (-1, 1):
    C.box(0.86, 0.022, 0.03, 0.44, 0.27, s * 0.884, mCyan, bevel=0)           # 側邊細線：前半青、後半粉
    C.box(0.86, 0.022, 0.03, -0.42, 0.27, s * 0.884, mPink, bevel=0)
    C.box(1.80, 0.055, 0.06, 0.0, 0.16, s * 0.855, mGloss, bevel=0)
    C.box(0.13, 0.035, 0.24, 0.74, 0.90, s * 0.82, mGloss, bevel=0.01)
    C.box(0.07, 0.10, 0.03, 0.74, 0.82, s * 0.735, mGloss, bevel=0)           # 細長鏡頭後視鏡
    C.box(0.17, 0.014, 0.012, -0.12, 0.74, s * 0.872, mGloss, bevel=0)

for x in WHEEL:                                                               # 雙色空力輪圈：消光橡膠胎＋拉絲銀盤＋9 道亮黑細槽
    for s in (-1, 1):
        t_obj = C.cyl(R0, R0, 0.25, x, R0 - 0.125, s * 0.81, mTire, seg=24, bevel=0.028, rx=PI / 2)
        for md in t_obj.modifiers:
            if md.type == 'BEVEL':
                md.segments = 1
        C.cyl(0.285, 0.285, 0.014, x, R0 - 0.007, s * 0.932, mSteel, seg=24, bevel=0, rx=PI / 2)
        for k in range(9):
            a = k * 2 * PI / 9
            C.box(0.024, 0.13, 0.008, x - 0.185 * math.sin(a), R0 + 0.185 * math.cos(a) - 0.065, s * 0.939, mGloss, bevel=0, rz=a)
        C.cyl(0.052, 0.052, 0.012, x, R0 - 0.006, s * 0.941, mGloss, seg=10, bevel=0, rx=PI / 2)

bake_and_export('Car', OUT, RES, SAMPLES, wall_z=-40)
