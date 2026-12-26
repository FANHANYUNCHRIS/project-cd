# 路上的車（擁有者 2026-12-25：路上的車不要跟我的公司車一樣，普通的就好，要有各種類型；2026-12-26：不造成網頁卡頓為前提，增加質感與美觀）。
# 七種放在同一個檔案裡，左右隔 GAP=2.8 公尺排開；cafe/street.js 的 split() 照位置拆開（順序與間距不可變）。造型皆為原創通用樣式，不照抄任何品牌。
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/street_cars.py -- cafe/models 1024 96
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *

OUT, RES, SAMPLES = args()
reset()
GAP = 2.8
_box = Frame.box
Frame.box = lambda self, *a, seg=1, **k: _box(self, *a, seg=min(seg, 1), **k)
_hull, _shell = hull, shell
hull = lambda *a, **k: _hull(*a, seg=18, n=2, arch_seg=16, **k)
shell = lambda F, keys, mat, e=0.34, n=2, seg=18: _shell(F, keys, mat, e=e, n=n, seg=seg)

# 8 種材質（依 Claude 規範，不多加第 9 種；車漆 metal 0.15 不使用 clearcoat）
mPaint = M('paint', '#ffffff', rough=0.18, metal=0.15)
mGlass = M('car_glass', '#12161c', rough=0.06, metal=0.05)
mTire  = M('tire', '#1a1c1f', rough=0.88, metal=0.0)
mGloss = M('gloss', '#121316', rough=0.15, metal=0.05)
mBlack = M('black', '#1d1d1f', rough=0.55, metal=0.0)
mSteel = M('steel', '#cfd4dc', rough=0.22, metal=0.82)
mLed   = M('led', '#ffffff', rough=0.3, emit='#ffffff', emit_strength=1.1)
mTail  = M('tail', '#e02d36', rough=0.3, emit='#e02d36', emit_strength=0.85)


def wheels(F, xs, r, z, wide=0.22, spokes=5):
    for x in xs:
        for s in (-1, 1):
            t_obj = F.cyl(r, r, wide, x, r - wide / 2, s * z, mTire, seg=18, bevel=0.024, rx=PI / 2)
            for md in t_obj.modifiers:
                if md.type == 'BEVEL':
                    md.segments = 1
            F.cyl(r * 0.68, r * 0.68, 0.012, x, r - 0.006, s * (z + wide / 2 - 0.004), mGloss, seg=14, bevel=0, rx=PI / 2)
            for k in range(spokes):
                a = k * 2 * PI / spokes
                F.box(0.032, r * 0.64, 0.010, x - r * 0.30 * math.sin(a), r + r * 0.30 * math.cos(a) - r * 0.32, s * (z + wide / 2 + 0.002), mSteel, bevel=0, rz=a)
            F.cyl(r * 0.15, r * 0.15, 0.014, x, r - 0.007, s * (z + wide / 2 + 0.004), mSteel, seg=6, bevel=0, rx=PI / 2)


def b_post(F, x, y0, y1, w0, w1, wide=0.085, mat=mGloss):
    lean = math.atan2(w0 - w1, y1 - y0)
    plen = (y1 - y0) / math.cos(lean)
    py = (y0 + y1) / 2 - plen / 2
    pz = (w0 + w1) / 2 - 0.002
    for s in (-1, 1):
        F.box(wide, plen, 0.024, x, py, s * pz, mat, bevel=0, rx=-s * lean)


def mirrors(F, x, y, w):
    for s in (-1, 1):
        F.box(0.065, 0.055, 0.06, x + 0.02, y - 0.04, s * (w - 0.01), mGloss, bevel=0)
        F.box(0.11, 0.09, 0.14, x, y, s * (w + 0.06), mPaint, bevel=0.022)


def handles(F, xs, y, w):
    for x in xs:
        for s in (-1, 1):
            F.box(0.15, 0.022, 0.018, x, y, s * w, mGloss, bevel=0)


def face(F, x0, x1, y0, y1, w0, w1, y_low=0.295, lamp=0.34, bar_w=None, tail_bar=True):
    """現代化前後臉：亮黑貫穿飾條、修正角度的 LED 頭尾燈、下進氣壩與金屬前唇、亮黑後下擾流"""
    bw_f = bar_w or (w1 * 1.84)
    bw_r = w0 * 1.86
    # 車頭（頭燈 ry=-s*0.16 順著曲面收尾）
    F.box(0.08, 0.095, bw_f, x1 - 0.035, y1, 0, mGloss, bevel=0)
    for s in (-1, 1):
        F.box(0.075, 0.050, lamp, x1 - 0.025, y1 + 0.023, s * (bw_f / 2 - lamp / 2 - 0.01), mLed, bevel=0, ry=-s * 0.16)
    F.box(0.12, 0.115, bw_f * 0.80, x1 - 0.045, y_low, 0, mGloss, bevel=0)
    F.box(0.11, 0.022, bw_f * 0.80, x1 - 0.038, y_low - 0.01, 0, mSteel, bevel=0)
    F.box(0.02, 0.11, 0.36, x1 + 0.012, (y1 + y_low) / 2, 0, mSteel, bevel=0)
    # 車尾（尾燈 ry=s*0.14）
    F.box(0.08, 0.105, bw_r, x0 + 0.032, y0, 0, mGloss, bevel=0)
    if tail_bar:
        F.box(0.075, 0.036, bw_r - 0.06, x0 + 0.018, y0 + 0.032, 0, mTail, bevel=0)
    for s in (-1, 1):
        F.box(0.075, 0.082, lamp * 0.76, x0 + 0.024, y0 + 0.01, s * (bw_r / 2 - lamp * 0.38 - 0.01), mTail, bevel=0, ry=s * 0.14)
    F.box(0.12, 0.12, bw_r * 0.90, x0 + 0.055, y_low - 0.01, 0, mGloss, bevel=0)
    F.box(0.02, 0.12, 0.38, x0 - 0.012, y0 - 0.195, 0, mSteel, bevel=0)


def sedan(F, taxi=False):
    hull(F, [(-2.28, 0.26, 0.89, 0.74), (-2.20, 0.23, 0.96, 0.84), (-1.85, 0.21, 0.99, 0.90), (-1.36, 0.20, 0.98, 0.91),
             (-0.40, 0.19, 0.95, 0.89), (0.65, 0.19, 0.93, 0.89), (1.38, 0.20, 0.92, 0.91), (1.92, 0.22, 0.84, 0.86),
             (2.22, 0.23, 0.76, 0.79), (2.30, 0.25, 0.69, 0.71)], mPaint, mBlack, (1.38, -1.36), 0.33, 0.95)
    gk = [(0.88, -1.72, 1.18, 0.81), (1.15, -1.36, 0.74, 0.745), (1.39, -0.94, 0.34, 0.65)]
    shell(F, gk, mGlass)
    shell(F, [(1.37, -1.02, 0.40, 0.68), (1.415, -0.94, 0.32, 0.67), (1.448, -0.76, 0.14, 0.56), (1.456, -0.50, -0.08, 0.28)], mPaint, e=0.32, n=1, seg=16)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.52, 0.63, mPaint, push=0.012)
        pillar(F, gk, 0.34, s, 2.32, 2.66, mPaint, push=0.014)
        F.box(1.90, 0.022, 0.02, -0.26, 0.925, s * 0.810, mGloss, bevel=0)
        F.box(1.94, 0.055, 0.04, 0.01, 0.22, s * 0.835, mGloss, bevel=0)
    b_post(F, -0.26, 0.92, 1.38, 0.80, 0.655)
    mirrors(F, 0.70, 0.955, 0.825)
    handles(F, (0.04, -0.84), 0.81, 0.892)
    face(F, -2.28, 2.30, 0.72, 0.555, 0.74, 0.71)
    wheels(F, (1.38, -1.36), 0.33, 0.77)
    if taxi:
        F.box(0.22, 0.12, 0.48, -0.24, 1.44, 0, mLed, bevel=0)


def hatch(F):
    hull(F, [(-1.94, 0.26, 0.92, 0.74), (-1.86, 0.23, 0.99, 0.82), (-1.50, 0.21, 1.00, 0.86), (-0.50, 0.20, 0.96, 0.865),
             (0.50, 0.20, 0.95, 0.865), (1.15, 0.20, 0.93, 0.87), (1.66, 0.22, 0.84, 0.83), (1.88, 0.24, 0.75, 0.76),
             (1.95, 0.26, 0.68, 0.68)], mPaint, mBlack, (1.22, -1.20), 0.32, 0.92)
    gk = [(0.90, -1.80, 1.16, 0.79), (1.20, -1.66, 0.72, 0.73), (1.46, -1.42, 0.34, 0.65)]
    shell(F, gk, mGlass)
    shell(F, [(1.435, -1.56, 0.40, 0.68), (1.48, -1.50, 0.32, 0.67), (1.515, -1.30, 0.14, 0.56), (1.524, -0.96, -0.10, 0.28)], mPaint, e=0.32, n=1, seg=16)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.48, 0.59, mPaint, push=0.012)
        pillar(F, gk, 0.34, s, 2.38, 2.74, mPaint, push=0.014)
        F.box(2.15, 0.022, 0.02, -0.34, 0.94, s * 0.79, mGloss, bevel=0)
        F.box(1.66, 0.055, 0.04, 0.01, 0.22, s * 0.815, mGloss, bevel=0)
    b_post(F, -0.28, 0.94, 1.45, 0.78, 0.65)
    mirrors(F, 0.74, 0.97, 0.80)
    handles(F, (-0.06, -0.88), 0.82, 0.865)
    face(F, -1.94, 1.95, 0.74, 0.54, 0.73, 0.68, lamp=0.30)
    wheels(F, (1.22, -1.20), 0.32, 0.74)


def suv(F):
    hull(F, [(-2.24, 0.34, 1.02, 0.79), (-2.16, 0.31, 1.11, 0.87), (-1.80, 0.29, 1.13, 0.92), (-0.60, 0.28, 1.09, 0.93),
             (0.60, 0.28, 1.08, 0.93), (1.35, 0.28, 1.07, 0.93), (1.92, 0.30, 1.01, 0.90), (2.18, 0.32, 0.93, 0.84),
             (2.25, 0.35, 0.86, 0.77)], mPaint, mBlack, (1.38, -1.36), 0.39, 0.98, e=(0.34, 0.2))
    gk = [(1.02, -2.06, 1.15, 0.85), (1.36, -1.92, 0.72, 0.79), (1.64, -1.72, 0.38, 0.71)]
    shell(F, gk, mGlass)
    shell(F, [(1.61, -1.90, 0.44, 0.74), (1.66, -1.84, 0.36, 0.73), (1.695, -1.60, 0.16, 0.61), (1.704, -1.16, -0.10, 0.30)], mPaint, e=0.32, n=1, seg=16)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.46, 0.57, mPaint, push=0.012)
        pillar(F, gk, 0.34, s, 2.46, 2.78, mPaint, push=0.014)
        F.box(2.50, 0.024, 0.02, -0.46, 1.06, s * 0.85, mGloss, bevel=0)
        F.box(1.92, 0.032, 0.035, -0.72, 1.71, s * 0.62, mGloss, bevel=0)          # 車頂架
        F.box(1.96, 0.095, 0.05, 0.01, 0.30, s * 0.885, mGloss, bevel=0)
    b_post(F, -0.28, 1.06, 1.63, 0.84, 0.71, wide=0.095)
    b_post(F, -1.16, 1.06, 1.63, 0.84, 0.71, wide=0.095, mat=mPaint)
    mirrors(F, 0.78, 1.10, 0.86)
    handles(F, (0.0, -0.88), 0.94, 0.928)
    face(F, -2.24, 2.25, 0.83, 0.69, 0.78, 0.76, y_low=0.39, lamp=0.32)
    wheels(F, (1.38, -1.36), 0.39, 0.80)


def van(F):
    hull(F, [(-2.32, 0.30, 1.02, 0.79), (-2.26, 0.25, 1.10, 0.88), (-1.80, 0.23, 1.11, 0.92), (0.0, 0.22, 1.08, 0.92),
             (1.25, 0.22, 1.06, 0.92), (1.88, 0.24, 0.94, 0.88), (2.20, 0.27, 0.80, 0.80), (2.28, 0.30, 0.72, 0.74)],
         mPaint, mBlack, (1.48, -1.48), 0.34, 0.97)
    gk = [(1.02, -2.18, 1.70, 0.85), (1.40, -2.08, 1.12, 0.80), (1.76, -1.94, 0.62, 0.73)]
    shell(F, gk, mGlass)
    shell(F, [(1.72, -2.08, 0.68, 0.76), (1.78, -2.02, 0.58, 0.75), (1.815, -1.76, 0.34, 0.63), (1.825, -1.28, 0.0, 0.30)], mPaint, e=0.32, n=1, seg=16)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.42, 0.53, mPaint, push=0.012)
        pillar(F, gk, 0.34, s, 2.50, 2.80, mPaint, push=0.014)
        F.box(3.10, 0.024, 0.02, -0.35, 1.05, s * 0.85, mGloss, bevel=0)
        F.box(2.10, 0.07, 0.045, 0.0, 0.25, s * 0.88, mGloss, bevel=0)
    b_post(F, 0.40, 1.05, 1.75, 0.84, 0.73, wide=0.10)
    b_post(F, -0.78, 1.05, 1.75, 0.84, 0.73, wide=0.10)
    mirrors(F, 1.16, 1.08, 0.86)
    handles(F, (0.62, 0.18), 0.91, 0.917)
    face(F, -2.32, 2.28, 0.80, 0.57, 0.78, 0.73, y_low=0.33, lamp=0.34)
    wheels(F, (1.48, -1.48), 0.34, 0.79)


def pickup(F):                                                                # 台灣發財小貨車（平斗）
    F.box(4.3, 0.16, 0.9, -0.05, 0.42, 0, mBlack, bevel=0)
    F.box(1.48, 0.80, 1.64, 1.33, 0.42, 0, mPaint, bevel=0.08, seg=1)
    gk = [(1.18, 0.60, 2.02, 0.80), (1.48, 0.62, 1.86, 0.76), (1.76, 0.66, 1.68, 0.71)]
    shell(F, gk, mGlass)
    shell(F, [(1.73, 0.58, 1.74, 0.74), (1.79, 0.60, 1.68, 0.73), (1.83, 0.75, 1.50, 0.60)], mPaint, e=0.32, n=1, seg=16)
    F.box(0.10, 0.60, 1.52, 0.66, 1.18, 0, mPaint, bevel=0)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.42, 0.55, mPaint, push=0.012)
        F.box(2.60, 0.36, 0.05, -0.90, 0.76, s * 0.84, mPaint, bevel=0)
        F.box(0.05, 0.11, 0.30, 2.075, 0.73, s * 0.60, mLed, bevel=0)
        F.box(0.04, 0.12, 0.22, -2.21, 0.55, s * 0.70, mTail, bevel=0)
        F.box(0.08, 0.18, 0.09, 1.78, 1.24, s * 0.92, mGloss, bevel=0)
        for x in (-2.0, -1.1, -0.2):
            F.box(0.05, 0.36, 0.02, x, 0.76, s * 0.87, mSteel, bevel=0)
    F.box(2.60, 0.08, 1.72, -0.90, 0.72, 0, mSteel, bevel=0)
    for x in (-2.18, 0.42):
        F.box(0.05, 0.36, 1.72, x, 0.76, 0, mPaint, bevel=0)
    F.box(0.06, 0.10, 0.84, 2.075, 0.74, 0, mGloss, bevel=0)
    F.box(0.10, 0.15, 1.60, 2.06, 0.41, 0, mGloss, bevel=0)
    F.box(0.02, 0.12, 0.36, 2.12, 0.43, 0, mSteel, bevel=0)
    for x, y, z, w, h in ((-1.55, 0.80, 0.30, 0.60, 0.42), (-1.50, 0.80, -0.40, 0.70, 0.34), (-0.60, 0.80, 0.0, 0.62, 0.50)):
        F.box(w, h, 0.52, x, y, z, mSteel, bevel=0)
    wheels(F, (1.36, -1.30), 0.33, 0.74)


def bus(F):                                                                   # 中型巴士（線條俐落＋黑框側窗）
    F.box(7.4, 2.30, 2.10, 0, 0.42, 0, mPaint, bevel=0.14, seg=1)
    F.box(7.32, 0.22, 2.06, 0, 0.30, 0, mGloss, bevel=0)
    for s in (-1, 1):
        # 側窗整條亮黑外框＋深藍黑大玻璃
        F.box(6.75, 0.96, 0.02, 0.12, 1.38, s * 1.045, mGloss, bevel=0)
        for k in range(5):
            F.box(1.06, 0.84, 0.025, -2.62 + k * 1.15, 1.44, s * 1.052, mGlass, bevel=0)
        F.box(0.88, 0.84, 0.025, 3.04, 1.44, s * 1.052, mGlass, bevel=0)
        F.box(7.10, 0.03, 0.02, 0, 1.24, s * 1.048, mSteel, bevel=0)            # 側面腰線金屬細飾條
        F.box(0.06, 0.14, 0.32, 3.69, 0.72, s * 0.76, mLed, bevel=0)
        F.box(0.06, 0.28, 0.16, -3.69, 0.82, s * 0.84, mTail, bevel=0)
        F.box(0.08, 0.28, 0.12, 3.66, 1.74, s * 1.13, mGloss, bevel=0)
    F.box(0.86, 1.62, 0.028, 3.04, 0.52, 1.054, mGlass, bevel=0)              # 前門
    F.box(0.04, 1.12, 1.86, 3.69, 1.18, 0, mGlass, bevel=0)                   # 前擋風
    F.box(0.05, 0.24, 1.36, 3.695, 2.38, 0, mGloss, bevel=0)                  # 路線燈箱
    F.box(0.05, 0.16, 1.30, 3.695, 0.71, 0, mGloss, bevel=0)                  # 前飾條
    F.box(0.04, 0.80, 1.60, -3.69, 1.50, 0, mGlass, bevel=0)                  # 後窗
    F.box(0.06, 0.16, 1.90, 3.70, 0.44, 0, mGloss, bevel=0)
    F.box(2.40, 0.16, 1.40, -0.60, 2.72, 0, mPaint, bevel=0.04)               # 車頂冷氣
    for x in (2.1, -2.2):
        for s in (-1, 1):
            F.cyl(0.50, 0.50, 0.02, x, 0.44, s * 1.045, mBlack, seg=20, bevel=0, rx=PI / 2)
    wheels(F, (2.1, -2.2), 0.44, 0.94)


KINDS = [sedan, hatch, suv, van, pickup, bus, lambda F: sedan(F, True)]
for i, make in enumerate(KINDS):
    before = len(PARTS)
    make(ROOT.at(0, 0, (i - (len(KINDS) - 1) / 2) * GAP))
bake_and_export('Traffic', OUT, RES, SAMPLES, wall_z=-40)
