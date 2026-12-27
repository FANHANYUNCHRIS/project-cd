# 三層樓共用的家具設備：洗手間、水槽、冰箱、層架、工作檯、滅火器（自己畫的造型，不放任何品牌）
from shoplib import *

PI = math.pi
mBlack, mWhite, mSteel = M('black', '#1d1d1f', 0.45), M('white', '#f4f4f2', 0.4), M('steel', '#c9cdd3', 0.25, 0.9)
mDark, mStone, mCer = M('soft_black', '#232428', 0.5), M('stone', '#ffffff', 0.25), M('ceramic', '#ffffff', 0.2)
mFr, mBox, mStem = M('fridge', '#e4e7ea', 0.3, 0.5), M('carton', '#f7f7f8', 0.85), M('stem', '#6b6f76', 0.7)
mCyan, mPink = M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
mMirror, mRed = M('door_mirror', '#d9e9ee', 0.1), M('red', '#d8343c', 0.4)
mGrip = M('door_chrome', '#c9cdd3', 0.25, 0.9)


def sink(F, w, d=0.6):
    F.box(w, 0.86, d, 0, 0, 0, mWhite, bevel=0.012)
    F.box(w + 0.02, 0.05, d + 0.02, 0, 0.86, 0, mStone, bevel=0.005)
    F.box(min(0.6, w - 0.2), 0.012, d - 0.2, 0, 0.91, 0.02, mSteel, bevel=0)
    F.box(min(0.5, w - 0.3), 0.004, d - 0.28, 0, 0.922, 0.02, M('sink_in', '#8b9299', 0.4), bevel=0)
    F.tube([(0, 0.9, -d / 2 + 0.07), (0, 1.24, -d / 2 + 0.07), (0, 1.3, -d / 2 + 0.13), (0, 1.3, -d / 2 + 0.24), (0, 1.22, -d / 2 + 0.28)], 0.016, mBlack)
    F.cyl(0.033, 0.033, 0.14, w / 2 - 0.09, 0.91, -d / 2 + 0.12, mPink, seg=16)


def fridge(F, w, d, h=1.95, doors=None):
    n = doors or (2 if w > 1 else 1)
    F.box(w, h, d, 0, 0.04, 0, mSteel, bevel=0.02)
    for i in range(n):
        x, ww = (i + 0.5) * w / n - w / 2, w / n
        for y, hh in ((0.1, 0.62), (0.75, h - 0.75)):
            F.box(ww - 0.04, hh, 0.03, x, y, d / 2 + 0.01, mFr, bevel=0.01)
            F.box(0.025, 0.34, 0.03, x + (1 if i % 2 else -1) * -(ww / 2 - 0.09) * (1 if n > 1 else 1), y + hh - 0.42 if hh < 1 else y + 0.12, d / 2 + 0.045, mBlack, bevel=0.006)


def rack(F, w, d, h=1.9, levels=4, boxes=True):
    for x in (-w / 2 + 0.02, w / 2 - 0.02):
        for z in (-d / 2 + 0.02, d / 2 - 0.02):
            F.box(0.04, h, 0.04, x, 0, z, mDark, bevel=0)
    for n in range(levels):
        y = 0.12 + n * (h - 0.16) / (levels - 1)
        F.box(w, 0.035, d, 0, y, 0, mSteel, bevel=0)
        if boxes and n < levels - 1:
            m = max(1, int(w / 0.5))
            for j in range(m):
                x = (j + 0.5) * w / m - w / 2
                F.box(w / m - 0.07, 0.3, d - 0.06, x, y + 0.035, 0, mBox, bevel=0.012, seg=1)
                F.box(0.16, 0.06, 0.008, x, y + 0.2, d / 2 - 0.028, (mBlack, mCyan, mBlack)[(n + j) % 3], bevel=0)


def bench(F, w, d, h=0.9, top=None):
    F.box(w, 0.05, d, 0, h - 0.05, 0, top or mStone, bevel=0.01)
    F.box(w - 0.1, 0.03, d - 0.1, 0, 0.2, 0, mSteel, bevel=0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            F.box(0.045, h - 0.05, 0.045, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), mBlack, bevel=0)


def stool(F, x, z, h=0.72):
    F.cyl(0.2, 0.21, 0.02, x, 0, z, mBlack, seg=28, bevel=0)
    F.cyl(0.02, 0.02, h - 0.06, x, 0.02, z, mBlack, seg=12, bevel=0)
    F.cyl(0.19, 0.18, 0.06, x, h - 0.05, z, mDark, seg=32, bevel=0.015)
    F.torus(0.14, 0.01, x, 0.28, z, mBlack, axis='y', seg=24)


def extinguisher(F):
    F.cyl(0.075, 0.075, 0.42, 0, 0.3, 0, mRed, seg=20, bevel=0.02)
    F.cyl(0.03, 0.03, 0.06, 0, 0.72, 0, mBlack, seg=12)
    F.box(0.05, 0.03, 0.13, 0, 0.78, 0.03, mBlack, bevel=0.006)


def lamp(F):
    F.box(0.34, 0.12, 0.08, 0, 0, 0, M('bdoor_white', '#f1f2f3', 0.45), bevel=0.012)
    for s in (-1, 1):
        F.cyl(0.05, 0.05, 0.05, s * 0.1, -0.07, 0.04, M('bdoor_lamp', '#fff1d6', 0.5), seg=16)


def toilet(F, bars=False):
    """背靠 z=0 的牆、面向 +z"""
    F.box(0.42, 0.44, 0.17, 0, 0.36, 0.1, mCer, bevel=0.03, seg=3)
    F.box(0.24, 0.36, 0.44, 0, 0, 0.38, mCer, bevel=0.06, seg=3)
    F.box(0.38, 0.07, 0.52, 0, 0.36, 0.43, mCer, bevel=0.03, seg=3)
    F.box(0.08, 0.03, 0.04, 0, 0.81, 0.1, mGrip, bevel=0.004)
    if bars:
        for s in (-1, 1):                                                   # 兩側扶手
            F.box(0.035, 0.035, 0.72, s * 0.42, 0.7, 0.4, mGrip, bevel=0.012)
            F.box(0.035, 0.7, 0.035, s * 0.42, 0.0 if s > 0 else 0.7, 0.74, mGrip, bevel=0.012)
        for y in (0.95, 0.25):                                              # 求助鈴：坐著按得到、跌倒在地上也按得到
            F.box(0.02, 0.12, 0.12, -0.49, y, 0.95, mWhite, bevel=0.004)
            F.cyl(0.035, 0.035, 0.02, -0.47, y + 0.05, 0.95, mRed, seg=18, rz=PI / 2)


def basin(F, w, n=1, bottom=0.95):
    """靠 z=0 的牆：懸空檯面（下面淨空給輪椅）、水龍頭、整片鏡子、鏡燈"""
    F.box(w, 0.09, 0.5, 0, 0.72, 0.25, M('door_white', '#f4f4f2', 0.4), bevel=0.012)
    for i in range(n):
        x = (i + 0.5) * w / n - w / 2
        F.cyl(0.17, 0.13, 0.1, x, 0.81, 0.27, mCer, seg=28)
        F.cyl(0.14, 0.14, 0.004, x, 0.908, 0.27, M('sink_in', '#8b9299', 0.4), seg=28, bevel=0)
        F.tube([(x, 0.8, 0.06), (x, 1.06, 0.06), (x, 1.1, 0.1), (x, 1.1, 0.2), (x, 1.06, 0.22)], 0.013, mBlack)
    F.cyl(0.03, 0.03, 0.14, w / 2 - 0.1, 0.81, 0.12, mPink, seg=16)
    F.box(w, 1.2, 0.03, 0, bottom, 0.02, M('door_dark', '#1d1d1f', 0.45), bevel=0.004)
    F.box(w - 0.04, 1.16, 0.012, 0, bottom + 0.02, 0.04, mMirror, bevel=0)


def restroom1(R):
    toilet(R.at(-7.1, 0, -7.1), True)
    u = R.at(-4.42, 0, -7.1)                                                 # 小便斗：壁掛、感應沖水，兩側擋板
    u.box(0.36, 0.86, 0.05, 0, 0.38, 0.025, mCer, bevel=0.012)
    u.box(0.34, 0.5, 0.3, 0, 0.38, 0.17, mCer, bevel=0.07, seg=4)
    u.box(0.22, 0.012, 0.2, 0, 0.876, 0.17, M('sink_in', '#8b9299', 0.4), bevel=0.004)
    u.box(0.13, 0.09, 0.012, 0, 1.08, 0.055, mBlack, bevel=0)
    u.box(0.025, 1.1, 0.42, -0.3, 0.35, 0.21, mWhite, bevel=0.006)
    basin(R.at(-6.3, 0, -4.4, PI), 1.2)
    b = R.at(-4.85, 0, -4.4, PI)                                              # 尿布台：掀下來用，平常收在牆上
    b.box(0.86, 0.5, 0.1, 0, 0.85, 0.06, mWhite, bevel=0.03, seg=3)
    b.box(0.3, 0.02, 0.02, 0, 1.24, 0.12, mBlack, bevel=0.004)
