# 後面那台公司車（擁有者 2026-12-25：先要低趴跑車的感覺，後來要「設計車子的外型」，而且路上的車不要跟它一樣）。
# 專屬設計：一條弧線從車頭拉到車尾、整片黑色座艙、前後各一條橫貫的細燈、全平面輪圈，側邊一條青接粉的細線（跟大門兩側同色）。
# 沒有排氣管、尾翼、水箱罩。造型自己畫，不照抄任何品牌（零法律風險）。路上的普通車在 street_cars.py
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/car.py -- cafe/models 1024 128
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *

OUT, RES, SAMPLES = args()
reset()
C, WHEEL, R0 = ROOT, (1.31, -1.29), 0.355
mPaint, mBlack, mGlass = M('paint', '#ffffff', 0.25), M('black', '#1d1d1f', 0.45), M('car_glass', '#15171a', 0.08)
mLed, mTail, mWhite = M('led', '#ffffff', 0.4, emit='#ffffff', emit_strength=1.2), M('tail', '#e0343c', 0.4, emit='#e0343c', emit_strength=0.9), M('white', '#f4f4f2', 0.35)
mCyan, mPink = M('cyan', '#3ccfd3', 0.45, emit='#3ccfd3', emit_strength=0.35), M('pink', '#ff7eb3', 0.45, emit='#ff7eb3', emit_strength=0.35)

hull(C, [(-2.1, 0.42, 0.90, 0.78), (-2.04, 0.32, 0.95, 0.86), (-1.7, 0.2, 0.955, 0.935), (-1.29, 0.17, 0.93, 0.95), (-0.65, 0.16, 0.87, 0.885), (0.0, 0.16, 0.845, 0.87),
         (0.65, 0.16, 0.85, 0.89), (1.31, 0.17, 0.865, 0.95), (1.75, 0.19, 0.775, 0.92), (2.03, 0.22, 0.665, 0.85), (2.11, 0.27, 0.6, 0.78)], mPaint, mBlack, WHEEL, R0, 0.95, seg=32, n=4)
# 座艙：擋風玻璃、車頂、後窗是同一片黑色弧面，沒有柱子
shell(C, [(0.72, -1.98, 1.24, 0.77), (0.9, -1.78, 0.92, 0.755), (1.06, -1.42, 0.55, 0.70), (1.18, -1.02, 0.2, 0.62), (1.25, -0.7, -0.08, 0.48), (1.27, -0.5, -0.28, 0.24)], mGlass, e=0.42, n=5, seg=40)
# 前後的燈：各一條橫貫整個車寬的細線，嵌在黑色溝裡
C.box(0.08, 0.1, 1.46, 2.085, 0.445, 0, mBlack, bevel=0.03, seg=3)
C.box(0.08, 0.034, 1.38, 2.1, 0.478, 0, mLed, bevel=0.012)
C.box(0.08, 0.1, 1.58, -2.07, 0.74, 0, mBlack, bevel=0.025, seg=3)
C.box(0.08, 0.034, 1.52, -2.09, 0.773, 0, mTail, bevel=0.012)
C.box(0.14, 0.07, 1.02, 2.055, 0.3, 0, mBlack, bevel=0.03, seg=3)            # 下面一道窄進氣口（電動車只要散熱）
C.box(0.26, 0.035, 1.56, 1.98, 0.19, 0, mBlack, bevel=0.014)                 # 前下巴
C.box(0.2, 0.16, 1.42, -2.0, 0.27, 0, mBlack, bevel=0.03, seg=3)             # 後下擾流
for s in (-1, 1):
    C.box(0.86, 0.022, 0.03, 0.44, 0.27, s * 0.884, mCyan, bevel=0.006)      # 側邊細線：前半青、後半粉
    C.box(0.86, 0.022, 0.03, -0.42, 0.27, s * 0.884, mPink, bevel=0.006)
    C.box(1.8, 0.06, 0.07, 0.0, 0.155, s * 0.865, mBlack, bevel=0.02)
    C.box(0.13, 0.035, 0.24, 0.74, 0.9, s * 0.82, mBlack, bevel=0.014)
    C.box(0.07, 0.1, 0.03, 0.74, 0.82, s * 0.735, mBlack, bevel=0.01)       # 細長的鏡頭後視鏡
    for x in (0.3, ):
        C.box(0.17, 0.014, 0.012, x - 0.42, 0.74, s * 0.872, mBlack, bevel=0.003)
for x in WHEEL:                                                              # 全平面輪圈：白色圓盤、一圈黑色細縫
    for s in (-1, 1):
        C.cyl(R0, R0, 0.25, x, R0 - 0.125, s * 0.82, mBlack, seg=40, bevel=0.03, rx=PI / 2)
        C.cyl(0.285, 0.285, 0.014, x, R0 - 0.007, s * 0.944, mWhite, seg=40, bevel=0.004, rx=PI / 2)
        for k in range(9):
            a = k * 2 * PI / 9
            C.box(0.024, 0.13, 0.008, x - 0.185 * math.sin(a), R0 + 0.185 * math.cos(a) - 0.065, s * 0.951, mBlack, bevel=0.003, rz=a)
        C.cyl(0.05, 0.05, 0.012, x, R0 - 0.006, s * 0.953, mBlack, seg=20, bevel=0.003, rx=PI / 2)
bake_and_export('Car', OUT, RES, SAMPLES, wall_z=-40)
