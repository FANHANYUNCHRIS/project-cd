# 路上的車（擁有者 2026-12-25：路上的車不要跟我的公司車一樣，普通的就好，要有各種類型）。
# 七種放在同一個檔案裡，左右隔 GAP 公尺排開；cafe/street.js 的 split() 照位置拆開。造型都是泛用的樣子，不照抄任何品牌。
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/street_cars.py -- cafe/models 1024 96
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *

OUT, RES, SAMPLES = args()
reset()
GAP = 2.8
_box = Frame.box
Frame.box = lambda self, *a, seg=1, **k: _box(self, *a, seg=min(seg, 2), **k)   # 路上的車離得遠，倒角一段就夠，檔案小一半
_hull, _shell = hull, shell
hull = lambda *a, **k: _hull(*a, seg=20, n=2, **k)
shell = lambda F, keys, mat, n=2: _shell(F, keys, mat, n=2, seg=20)
mPaint, mBlack, mGlass = M('paint', '#ffffff', 0.35), M('black', '#1d1d1f', 0.5), M('car_glass', '#2b3138', 0.12)
mLed, mTail, mSteel = M('led', '#ffffff', 0.4, emit='#ffffff', emit_strength=0.8), M('tail', '#d8363e', 0.4, emit='#d8363e', emit_strength=0.6), M('steel', '#c3c7cd', 0.35, 0.5)


def wheels(F, xs, r, z):
    for x in xs:
        for s in (-1, 1):
            F.cyl(r, r, 0.22, x, r - 0.11, s * z, mBlack, seg=20, bevel=0.025, rx=PI / 2)
            F.cyl(r * 0.66, r * 0.66, 0.014, x, r - 0.007, s * (z + 0.108), mSteel, seg=18, bevel=0, rx=PI / 2)
            F.cyl(r * 0.2, r * 0.2, 0.014, x, r - 0.007, s * (z + 0.116), mBlack, seg=8, bevel=0, rx=PI / 2)
            for k in range(5):
                a = k * 2 * PI / 5
                F.cyl(r * 0.1, r * 0.1, 0.01, x + r * 0.42 * math.sin(a), r + r * 0.42 * math.cos(a) - 0.005, s * (z + 0.113), mBlack, seg=6, bevel=0, rx=PI / 2)


def face(F, x0, x1, y0, y1, w0, w1, lamp=0.34, grille=0.9, tall=0.12):
    """車頭（x1）和車尾（x0）：車燈、進氣口、保險桿、車牌。y 是燈的高度，w 是那裡的半寬"""
    for s in (-1, 1):
        F.box(0.1, tall, lamp, x1 - 0.045, y1, s * (w1 - lamp / 2 - 0.03), mLed, bevel=0.025, ry=s * 0.12)
        F.box(0.1, tall + 0.06, lamp * 0.8, x0 + 0.045, y0, s * (w0 - lamp * 0.4 - 0.03), mTail, bevel=0.025, ry=-s * 0.12)
    F.box(0.08, 0.1, grille, x1 - 0.02, y1 + 0.005, 0, mBlack, bevel=0.02)
    F.box(0.12, 0.13, w1 * 1.45, x1 - 0.04, 0.3, 0, mBlack, bevel=0.03)
    F.box(0.12, 0.13, w0 * 1.5, x0 + 0.04, 0.3, 0, mBlack, bevel=0.03)
    F.box(0.02, 0.13, 0.4, x0 - 0.02, y0 - 0.17, 0, mSteel, bevel=0.004)
    F.box(0.02, 0.12, 0.36, x1 + 0.025, 0.42, 0, mSteel, bevel=0.004)


def posts(F, xs, y0, y1, w0, w1, wide=0.09):                                # 車窗之間的柱子，跟車身同色
    lean = math.atan2(w0 - w1, y1 - y0)
    for x in xs:
        for s in (-1, 1):
            F.box(wide, (y1 - y0) / math.cos(lean), 0.03, x, (y0 + y1) / 2 - (y1 - y0) / math.cos(lean) / 2, s * ((w0 + w1) / 2 + 0.002), mPaint, bevel=0.008, rx=-s * lean)


def mirrors(F, x, y, w):
    for s in (-1, 1):
        F.box(0.12, 0.13, 0.17, x, y, s * (w + 0.06), mPaint, bevel=0.035, seg=3)


def handles(F, xs, y, w):
    for x in xs:
        for s in (-1, 1):
            F.box(0.16, 0.025, 0.03, x, y, s * w, mBlack, bevel=0.008)


def sedan(F, taxi=False):
    hull(F, [(-2.26, 0.34, 0.86, 0.76), (-2.2, 0.27, 0.95, 0.84), (-1.9, 0.22, 0.99, 0.89), (-1.0, 0.2, 0.96, 0.9), (0.4, 0.2, 0.95, 0.9), (1.1, 0.2, 0.93, 0.9), (1.8, 0.22, 0.84, 0.87), (2.2, 0.26, 0.74, 0.8), (2.27, 0.33, 0.66, 0.72)], mPaint, mBlack, (1.38, -1.36), 0.33, 0.95)
    shell(F, [(0.88, -1.72, 1.2, 0.81), (1.15, -1.36, 0.76, 0.75), (1.4, -0.92, 0.36, 0.66)], mGlass)
    shell(F, [(1.375, -1.0, 0.42, 0.69), (1.42, -0.93, 0.34, 0.68), (1.455, -0.75, 0.16, 0.58), (1.463, -0.5, -0.1, 0.3)], mPaint, n=3)
    posts(F, (-0.28, -1.1), 0.93, 1.41, 0.80, 0.66)
    mirrors(F, 0.78, 0.96, 0.84)
    handles(F, (0.02, -0.85), 0.8, 0.897)
    face(F, -2.27, 2.28, 0.66, 0.5, 0.75, 0.71)
    wheels(F, (1.38, -1.36), 0.33, 0.8)
    if taxi:
        F.box(0.2, 0.13, 0.52, -0.25, 1.45, 0, mLed, bevel=0.03, seg=3)


def hatch(F):
    hull(F, [(-1.92, 0.34, 0.9, 0.76), (-1.86, 0.27, 0.99, 0.82), (-1.5, 0.22, 1.0, 0.86), (-0.5, 0.2, 0.96, 0.865), (0.5, 0.2, 0.95, 0.865), (1.1, 0.2, 0.92, 0.86), (1.65, 0.23, 0.8, 0.82), (1.87, 0.28, 0.7, 0.75), (1.93, 0.34, 0.63, 0.68)], mPaint, mBlack, (1.22, -1.2), 0.32, 0.92)
    shell(F, [(0.9, -1.8, 1.2, 0.79), (1.2, -1.68, 0.74, 0.73), (1.46, -1.45, 0.36, 0.65)], mGlass)
    shell(F, [(1.435, -1.6, 0.42, 0.68), (1.48, -1.56, 0.34, 0.67), (1.52, -1.35, 0.14, 0.57), (1.528, -1.0, -0.1, 0.3)], mPaint, n=3)
    posts(F, (-0.3, -1.28), 0.94, 1.47, 0.78, 0.65)
    mirrors(F, 0.76, 0.97, 0.8)
    handles(F, (-0.08, -0.92), 0.81, 0.863)
    face(F, -1.93, 1.94, 0.7, 0.48, 0.75, 0.67, lamp=0.3, grille=0.7)
    wheels(F, (1.22, -1.2), 0.32, 0.77)


def suv(F):
    hull(F, [(-2.22, 0.46, 1.0, 0.8), (-2.17, 0.38, 1.1, 0.87), (-1.8, 0.32, 1.13, 0.92), (-0.6, 0.3, 1.09, 0.93), (0.6, 0.3, 1.08, 0.93), (1.3, 0.3, 1.07, 0.93), (1.9, 0.33, 1.0, 0.9), (2.18, 0.38, 0.92, 0.84), (2.24, 0.46, 0.84, 0.77)], mPaint, mBlack, (1.38, -1.36), 0.39, 0.98, e=(0.32, 0.2))
    shell(F, [(1.0, -2.08, 1.15, 0.85), (1.35, -1.95, 0.72, 0.79), (1.64, -1.75, 0.4, 0.71)], mGlass)
    shell(F, [(1.61, -1.95, 0.46, 0.74), (1.66, -1.9, 0.38, 0.73), (1.7, -1.65, 0.16, 0.62), (1.708, -1.2, -0.1, 0.3)], mPaint, n=3)
    posts(F, (-0.32, -1.2), 1.06, 1.65, 0.84, 0.71, 0.1)
    mirrors(F, 0.8, 1.1, 0.87)
    handles(F, (0.0, -0.88), 0.93, 0.928)
    face(F, -2.23, 2.25, 0.8, 0.66, 0.79, 0.76, lamp=0.32, grille=1.0, tall=0.14)
    for s in (-1, 1):
        F.box(1.9, 0.03, 0.035, -0.72, 1.72, s * 0.62, mBlack, bevel=0.01)                 # 車頂架
        F.box(1.95, 0.12, 0.05, 0.0, 0.3, s * 0.915, mBlack, bevel=0.02)
    wheels(F, (1.38, -1.36), 0.39, 0.83)


def van(F):
    hull(F, [(-2.32, 0.38, 1.0, 0.8), (-2.27, 0.28, 1.1, 0.88), (-1.8, 0.24, 1.11, 0.92), (0.0, 0.22, 1.08, 0.92), (1.2, 0.22, 1.05, 0.92), (1.85, 0.24, 0.92, 0.88), (2.2, 0.3, 0.76, 0.8), (2.27, 0.36, 0.68, 0.73)], mPaint, mBlack, (1.48, -1.48), 0.34, 0.97)
    shell(F, [(1.0, -2.2, 1.72, 0.85), (1.4, -2.12, 1.12, 0.8), (1.76, -1.98, 0.62, 0.73)], mGlass)
    shell(F, [(1.72, -2.12, 0.7, 0.76), (1.78, -2.08, 0.6, 0.75), (1.82, -1.8, 0.36, 0.64), (1.828, -1.3, 0.0, 0.3)], mPaint, n=3)
    posts(F, (0.42, -0.78, -1.78), 1.05, 1.77, 0.85, 0.73, 0.12)
    mirrors(F, 1.18, 1.08, 0.87)
    handles(F, (0.62, 0.2), 0.9, 0.917)
    face(F, -2.33, 2.28, 0.78, 0.53, 0.79, 0.72, lamp=0.34)
    wheels(F, (1.48, -1.48), 0.34, 0.82)


def pickup(F):                                                                # 小貨車：駕駛座加平斗
    F.box(4.3, 0.16, 0.9, -0.05, 0.42, 0, mBlack, bevel=0.03)
    F.box(1.5, 0.82, 1.64, 1.33, 0.42, 0, mPaint, bevel=0.1, seg=4)
    shell(F, [(1.2, 0.6, 2.02, 0.8), (1.5, 0.62, 1.86, 0.76), (1.78, 0.66, 1.68, 0.71)], mGlass)
    shell(F, [(1.75, 0.58, 1.74, 0.74), (1.81, 0.6, 1.68, 0.73), (1.85, 0.75, 1.5, 0.6)], mPaint, n=3)
    F.box(0.1, 0.62, 1.52, 0.66, 1.2, 0, mPaint, bevel=0.03)
    posts(F, (0.8,), 1.2, 1.8, 0.8, 0.71, 0.1)
    F.box(2.6, 0.08, 1.72, -0.9, 0.72, 0, mSteel, bevel=0.01)
    for s in (-1, 1):
        F.box(2.6, 0.36, 0.05, -0.9, 0.76, s * 0.84, mPaint, bevel=0.012)
        F.box(0.05, 0.13, 0.3, 2.075, 0.72, s * 0.6, mLed, bevel=0.02)
        F.box(0.04, 0.12, 0.2, -2.21, 0.55, s * 0.7, mTail, bevel=0.015)
        F.box(0.08, 0.2, 0.1, 1.78, 1.25, s * 0.93, mBlack, bevel=0.02)
        for x in (-2.0, -1.1, -0.2):
            F.box(0.05, 0.36, 0.02, x, 0.76, s * 0.872, mSteel, bevel=0.004)
    for x in (-2.18, 0.42):
        F.box(0.05, 0.36, 1.72, x, 0.76, 0, mPaint, bevel=0.012)
    F.box(0.06, 0.1, 0.8, 2.075, 0.735, 0, mBlack, bevel=0.02)
    F.box(0.1, 0.16, 1.6, 2.06, 0.4, 0, mBlack, bevel=0.03)
    F.box(0.02, 0.12, 0.36, 2.12, 0.42, 0, mSteel, bevel=0.004)
    for x, y, z, w, h in ((-1.55, 0.8, 0.3, 0.6, 0.42), (-1.5, 0.8, -0.4, 0.7, 0.34), (-0.6, 0.8, 0.0, 0.62, 0.5)):   # 載的箱子
        F.box(w, h, 0.52, x, y, z, mSteel, bevel=0.015)
    wheels(F, (1.36, -1.3), 0.33, 0.74)


def bus(F):                                                                   # 中型巴士
    F.box(7.4, 2.32, 2.1, 0, 0.42, 0, mPaint, bevel=0.16, seg=4)
    F.box(7.3, 0.2, 2.04, 0, 0.3, 0, mBlack, bevel=0.03)
    for s in (-1, 1):
        for k in range(5):
            F.box(1.08, 0.86, 0.03, -2.72 + k * 1.16, 1.42, s * 1.045, mGlass, bevel=0.012)
        F.box(0.9, 0.86, 0.03, 3.04, 1.42, s * 1.045, mGlass, bevel=0.012)
        F.box(0.05, 0.17, 0.32, 3.69, 0.72, s * 0.78, mLed, bevel=0.02)
        F.box(0.05, 0.3, 0.16, -3.69, 0.8, s * 0.86, mTail, bevel=0.02)
        F.box(0.08, 0.3, 0.12, 3.66, 1.75, s * 1.13, mBlack, bevel=0.03)
    F.box(0.86, 1.6, 0.03, 3.04, 0.5, 1.046, mGlass, bevel=0.012)                          # 前門（靠右邊的人行道）
    F.box(0.04, 1.1, 1.84, 3.69, 1.18, 0, mGlass, bevel=0.03)
    F.box(0.04, 0.24, 1.3, 3.69, 2.4, 0, mBlack, bevel=0.03)
    F.box(0.04, 0.8, 1.6, -3.69, 1.5, 0, mGlass, bevel=0.03)
    F.box(0.05, 0.16, 1.9, 3.7, 0.44, 0, mBlack, bevel=0.03)
    F.box(2.4, 0.16, 1.4, -0.6, 2.74, 0, mPaint, bevel=0.05)                               # 車頂冷氣
    for x in (2.1, -2.2):
        for s in (-1, 1):
            F.cyl(0.52, 0.52, 0.02, x, 0.43, s * 1.045, mBlack, seg=32, bevel=0, rx=PI / 2)
    wheels(F, (2.1, -2.2), 0.44, 0.96)


KINDS = [sedan, hatch, suv, van, pickup, bus, lambda F: sedan(F, True)]
for i, make in enumerate(KINDS):
    make(ROOT.at(0, 0, (i - (len(KINDS) - 1) / 2) * GAP))
bake_and_export('Traffic', OUT, RES, SAMPLES, wall_z=-40)
