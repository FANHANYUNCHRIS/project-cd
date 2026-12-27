# 1 樓的商品（擁有者 2026-12-28：這麼大的店要有滿滿的麵包、蛋糕、咖啡、餅乾、伴手禮）。
# 都是場景展示，網頁點下去會寫「目前沒有販售」；實際只賣磅蛋糕。形狀自己畫，包裝不放文字和別人的品牌。
from fittings import *

mGlassC = M('glass_case', '#e8f6f8', 0.35, 0.0, alpha=0.06)
mLedG = M('lamp_light', '#fff1d6', 0.5, emit='#ffe6bd', emit_strength=2)
mGold, mBake, mCrumb = M('bread_gold', '#d99a4e', 0.65), M('bread_brown', '#b06a32', 0.7), M('bread_pale', '#f0cf96', 0.75)
mCocoa, mCream, mBerry, mMatcha = M('cake_choco', '#5a3423', 0.6), M('cream', '#fffaf0', 0.5), M('berry', '#d9485a', 0.35), M('matcha', '#9db86a', 0.7)
mBean = M('beans', '#4a2f22', 0.7)
BAGS = (mBlack, mWhite, mCyan, mBlack, mPink, mWhite)


def _n(o, k):
    return (o * 7 + k * 13) % 5 / 5 - 0.4                                     # 小小的不整齊，看起來是手擺的


def roll(F, x, y, z, m=None):                                              # 圓麵包
    F.ball(0.066, x, y + 0.034, z, m or mGold, sy=0.68, seg=14)


def cream_bun(F, x, y, z):
    roll(F, x, y, z, mBake)
    F.ball(0.035, x, y + 0.07, z, mCream, sy=0.5, seg=10)


def country(F, x, y, z):                                                   # 歐式圓麵包，上面三道割紋
    F.ball(0.125, x, y + 0.065, z, mBake, sy=0.62, seg=20)
    for k in (-1, 0, 1):
        F.ball(0.075, x + k * 0.05, y + 0.134 - abs(k) * 0.012, z, mCrumb, sx=0.14, sy=0.12, seg=10)


def baguette(F, x, y, z, ry=PI / 2):                                       # 長棍
    c = F.at(x, y, z, ry)
    c.ball(0.21, 0, 0.034, 0, mGold, sy=0.17, sz=0.19, seg=16)
    for k in range(4):
        c.ball(0.034, -0.105 + k * 0.07, 0.066, 0, mCrumb, sy=0.16, sz=0.34, seg=8, ry=0.7)


def toast(F, x, y, z, m=None):                                             # 吐司
    F.box(0.13, 0.12, 0.3, x, y, z, m or mGold, bevel=0.025, seg=2)
    for k in range(3):
        F.box(0.136, 0.05, 0.088, x, y + 0.095, z - 0.098 + k * 0.098, mBake, bevel=0.024, seg=2)


def croissant(F, x, y, z):                                                 # 可頌：彎月形、一節一節
    for k in range(-3, 4):
        a = k * 0.34
        r = 0.052 - abs(k) * 0.0095
        F.ball(r, x + math.sin(a) * 0.085, y + r * 0.8, z + 0.05 - math.cos(a) * 0.085 + 0.03, mGold if k % 2 else mBake, sx=0.72, sy=0.86, seg=10, ry=a)


def bagel(F, x, y, z):
    F.torus(0.046, 0.028, x, y + 0.028, z, mGold, axis='y', seg=18)


def swirl(F, x, y, z):                                                     # 肉桂捲
    F.cyl(0.062, 0.065, 0.055, x, y, z, mGold, seg=18, bevel=0.012)
    for r in (0.042, 0.02):
        F.torus(r, 0.007, x, y + 0.056, z, mCocoa, axis='y', seg=16)


def donut(F, x, y, z, top):                                                # 甜甜圈
    F.torus(0.04, 0.025, x, y + 0.025, z, mGold, axis='y', seg=16)
    F.torus(0.04, 0.02, x, y + 0.034, z, top, axis='y', seg=16)


def flat_(F, x, y, z):                                                     # 佛卡夏
    F.box(0.2, 0.04, 0.15, x, y, z, mGold, bevel=0.016)
    for k in range(5):
        F.ball(0.014, x - 0.066 + k * 0.033, y + 0.041, z + (k % 2) * 0.06 - 0.03, (mBerry, mMatcha)[k % 2], sy=0.4, seg=8)


def muffin(F, x, y, z, m=None):
    F.cyl(0.05, 0.036, 0.055, x, y, z, mWhite, seg=14, bevel=0)
    F.ball(0.056, x, y + 0.062, z, m or mBake, sy=0.66, seg=12)


def tray(F, x, y, z, w, d, m=None):
    F.box(w, 0.012, d, x, y, z, m or mBlack, bevel=0.003)


def whole(F, x, y, z, m, top, r=0.1):                                      # 整顆圓蛋糕，上面一圈
    F.cyl(r + 0.03, r + 0.03, 0.01, x, y, z, mCer, seg=24, bevel=0)
    F.cyl(r, r, 0.085, x, y + 0.01, z, m, seg=28, bevel=0.01)
    for k in range(6):
        a = k * PI / 3
        F.ball(0.018, x + math.cos(a) * r * 0.68, y + 0.106, z + math.sin(a) * r * 0.68, top, seg=8)


def dome(F, x, y, z, r=0.15, h=0.19):
    F.cyl(r, r, h, x, y + 0.01, z, mGlassC, seg=24, bevel=0.012)
    F.ball(0.014, x, y + h + 0.02, z, mBlack, seg=8)


def slice_(F, x, y, z, a, b, top=None):                                    # 切片蛋糕：三層夾心
    for k in range(3):
        F.box(0.07, 0.024, 0.125, x, y + k * 0.03, z, a, bevel=0)
        F.box(0.071, 0.006, 0.126, x, y + 0.024 + k * 0.03, z, b, bevel=0)
    if top:
        F.ball(0.016, x, y + 0.102, z + 0.035, top, seg=8)


def rollcake(F, x, y, z, a, b):                                            # 蛋糕捲
    F.cyl(0.056, 0.056, 0.17, x, y + 0.056 - 0.085, z, a, seg=20, bevel=0.004, rx=PI / 2)
    F.cyl(0.04, 0.04, 0.172, x, y + 0.056 - 0.086, z, b, seg=18, bevel=0, rx=PI / 2)
    F.cyl(0.02, 0.02, 0.174, x, y + 0.056 - 0.087, z, a, seg=14, bevel=0, rx=PI / 2)


def tart(F, x, y, z, top):
    F.cyl(0.055, 0.045, 0.028, x, y, z, mGold, seg=18, bevel=0.003)
    F.cyl(0.046, 0.046, 0.006, x, y + 0.026, z, mCream, seg=18, bevel=0)
    for k in range(4):
        a = k * PI / 2 + 0.4
        F.ball(0.017, x + math.cos(a) * 0.024, y + 0.04, z + math.sin(a) * 0.024, top, seg=8)


def cup(F, x, y, z, m, top):                                               # 杯子甜點
    F.cyl(0.04, 0.032, 0.06, x, y, z, m, seg=16, bevel=0)
    F.cyl(0.041, 0.04, 0.022, x, y + 0.06, z, top, seg=16, bevel=0.005)


def cookies(F, x, y, z, m, n=5):                                           # 一疊餅乾，透明袋外面綁一圈
    for k in range(n):
        F.cyl(0.043, 0.043, 0.0145, x + (k % 2) * 0.003, y + k * 0.0165, z, m, seg=14, bevel=0)


def jar(F, x, y, z, m, lid=None):                                          # 餅乾罐
    F.cyl(0.062, 0.062, 0.17, x, y, z, mGlassC, seg=18, bevel=0.006)
    F.cyl(0.054, 0.054, 0.135, x, y + 0.005, z, m, seg=16, bevel=0.004)
    F.cyl(0.058, 0.058, 0.03, x, y + 0.17, z, lid or mBlack, seg=18, bevel=0.004)


def tin(F, x, y, z, m, band, r=0.075, h=0.075):                            # 圓鐵盒
    F.cyl(r, r, h, x, y, z, m, seg=24, bevel=0.005)
    F.cyl(r + 0.002, r + 0.002, 0.014, x, y + h * 0.62, z, band, seg=24, bevel=0)


def gift(F, x, y, z, w, h, d, m, band):                                    # 伴手禮盒：素面盒子＋一道細腰封
    F.box(w, h, d, x, y, z, m, bevel=0.004, seg=1)
    F.box(w * 0.2, h + 0.003, d + 0.004, x, y, z, band, bevel=0)


def bag(F, x, y, z, m, i=0):                                               # 咖啡豆袋：上緣收扁、一枚小標籤、排氣孔
    F.box(0.13, 0.19, 0.075, x, y, z, m, bevel=0.012, seg=1)
    F.box(0.13, 0.04, 0.014, x, y + 0.185, z, m, bevel=0)
    F.box(0.07, 0.06, 0.004, x, y + 0.055, z + 0.038, mWhite if m is not mWhite else BAGS[(i * 2) % 5], bevel=0)


def pack(F, x, y, z, m, band):                                             # 濾掛咖啡盒
    F.box(0.15, 0.13, 0.085, x, y, z, m, bevel=0.004, seg=1)
    F.box(0.152, 0.025, 0.087, x, y + 0.085, z, band, bevel=0)


def mug(F, x, y, z, m):
    F.cyl(0.04, 0.036, 0.085, x, y, z, m, seg=16, bevel=0)
    F.torus(0.024, 0.006, x + 0.045, y + 0.044, z, m, seg=10)


def big(s):                                                                # 牆上的商品放大一點，層架才不會空空的
    def wrap(f):
        return lambda F, x, y, z, *k, **o: f(F.at(x, y, z, 0, s), 0, 0, 0, *k, **o)
    return wrap


BIG, MID = big(1.22), big(1.08)


def shelving(F, w, d, h, ys, side=None):
    """開放層架：整片乾淨白色背板（不與黑框共面）、黑色細框、每層前緣下面藏一條燈"""
    F.box(w, h, 0.03, 0, 0, -d / 2 + 0.015, mWhite, bevel=0.004)
    for s in (-1, 1):
        F.box(0.03, h - 0.04, d - 0.03, s * (w / 2 - 0.015), 0, 0.015, side or mBlack, bevel=0.004)
    F.box(w, 0.04, d - 0.03, 0, h - 0.04, 0.015, side or mBlack, bevel=0.004)
    F.box(w - 0.06, ys[0] - 0.03, d - 0.05, 0, 0, 0.005, mWhite, bevel=0.004)
    for i, y in enumerate(ys):
        F.box(w - 0.06, 0.03, d - 0.04, 0, y - 0.03, 0.01, mStone, bevel=0.003)
        top = ys[i + 1] - 0.03 if i + 1 < len(ys) else h - 0.04
        F.box(w - 0.1, 0.01, 0.025, 0, top - 0.011, d / 2 - 0.05, mLedG, bevel=0)


def spread(n, w):
    return [(k + 0.5) * w / n - w / 2 for k in range(n)]


YS = (0.28, 0.66, 1.02, 1.37, 1.72)


def bread_wall(F, w=2.0, d=0.5):
    """麵包牆：四層都有透明罩，前面開口拿"""
    shelving(F, w, d, 2.1, YS)
    n0 = len(PARTS)
    W = w - 0.1
    y = YS[0]                                                               # 最下層：吐司和長棍
    for k, x in enumerate(spread(5, W * 0.56)):
        BIG(toast)(F, x - W * 0.21, y, 0.02, mGold)
    for k, x in enumerate(spread(5, W * 0.38)):
        MID(baguette)(F, x + W * 0.29, y + 0.012, 0.01 + _n(k, 1) * 0.02)
    tray(F, W * 0.29, y, 0, W * 0.4, 0.44)
    y = YS[1]                                                               # 歐式麵包、貝果
    tray(F, -W * 0.22, y, 0, W * 0.52, 0.4)
    for k, x in enumerate(spread(3, W * 0.5)):
        BIG(country)(F, x - W * 0.22, y + 0.012, 0.03 + _n(k, 2) * 0.03)
    tray(F, W * 0.28, y, 0, W * 0.4, 0.4, mWhite)
    for i, z in enumerate((-0.09, 0.09)):
        for k, x in enumerate(spread(4, W * 0.38)):
            BIG(bagel)(F, x + W * 0.28, y + 0.012, z + _n(k, i) * 0.01)
    y = YS[2]                                                               # 圓麵包、奶油麵包、肉桂捲
    for j, f in enumerate((roll, cream_bun, swirl)):
        cx = (j - 1) * W / 3
        tray(F, cx, y, 0, W / 3 - 0.05, 0.4, (mBlack, mWhite, mBlack)[j])
        for i, z in enumerate((-0.09, 0.08)):
            for k, x in enumerate(spread(3, W / 3 - 0.07)):
                BIG(f)(F, cx + x, y + 0.012, z + _n(k, j) * 0.012)
    y = YS[3]                                                               # 可頌、瑪芬
    tray(F, -W * 0.2, y, 0, W * 0.56, 0.4)
    for i, z in enumerate((-0.1, 0.07)):
        for k, x in enumerate(spread(4, W * 0.54)):
            BIG(croissant)(F, x - W * 0.2, y + 0.012, z)
    tray(F, W * 0.3, y, 0, W * 0.36, 0.4, mWhite)
    for i, z in enumerate((-0.08, 0.08)):
        for k, x in enumerate(spread(4, W * 0.34)):
            BIG(muffin)(F, x + W * 0.3, y + 0.012, z, (mBake, mCocoa)[i])
    y = YS[4]                                                               # 最上層：甜甜圈、佛卡夏
    tray(F, -W * 0.22, y, 0, W * 0.52, 0.4, mWhite)
    for i, z in enumerate((-0.09, 0.09)):
        for k, x in enumerate(spread(6, W * 0.5)):
            BIG(donut)(F, x - W * 0.22, y + 0.012, z, (mPink, mCocoa, mCream)[(k + i) % 3])
    tray(F, W * 0.28, y, 0, W * 0.42, 0.4)
    for i, z in enumerate((-0.1, 0.09)):
        for k, x in enumerate(spread(3, W * 0.4)):
            BIG(flat_)(F, x + W * 0.28, y + 0.012, z)
    tag(n0, 'day_')
    for i, y in enumerate(YS):                                              # 透明罩：蓋住上半，下面留手伸進去的高度
        F.box(w - 0.08, 0.13, 0.008, 0, y + 0.165, d / 2 - 0.02, mGlassC, bevel=0)


def cake_wall(F, w=2.0, d=0.5):
    """蛋糕、餅乾、伴手禮"""
    shelving(F, w, d, 2.1, YS)
    n0 = len(PARTS)
    W = w - 0.1
    y = YS[0]                                                               # 最下層：大禮盒和提袋
    for k, x in enumerate(spread(4, W * 0.72)):
        gift(F, x - W * 0.13, y, 0, 0.3, 0.1, 0.24, (mWhite, mBlack)[k % 2], (mCyan, mPink, mBlack, mCyan)[k])
        gift(F, x - W * 0.13, y + 0.1, 0, 0.3, 0.1, 0.24, (mWhite, mBlack)[k % 2], (mCyan, mPink, mBlack, mCyan)[k])
    for k, x in enumerate(spread(2, W * 0.24)):                              # 紙袋：白袋、黑色提把
        F.box(0.18, 0.24, 0.1, x + W * 0.37, y, 0.04, mWhite, bevel=0.003)
        F.tube([(x + W * 0.37 - 0.04, y + 0.23, 0.09), (x + W * 0.37 - 0.04, y + 0.3, 0.09), (x + W * 0.37 + 0.04, y + 0.3, 0.09), (x + W * 0.37 + 0.04, y + 0.23, 0.09)], 0.005, mBlack)
    y = YS[1]                                                               # 餅乾：鐵盒、一疊一疊、玻璃罐
    for k, x in enumerate(spread(4, W * 0.4)):
        BIG(tin)(F, x - W * 0.29, y, 0.02, (mWhite, mBlack, mCyan, mWhite)[k], (mBlack, mPink, mWhite, mCyan)[k])
        BIG(tin)(F, x - W * 0.29, y + 0.092, 0.02, (mPink, mWhite, mWhite, mBlack)[k], (mWhite, mCyan, mBlack, mWhite)[k])
    for i, z in enumerate((-0.09, 0.08)):
        for k, x in enumerate(spread(4, W * 0.26)):
            BIG(cookies)(F, x + W * 0.06, y, z, (mGold, mCocoa, mCrumb, mMatcha)[(k + i) % 4])
    for k, x in enumerate(spread(4, W * 0.3)):
        MID(jar)(F, x + W * 0.35, y, 0.02, (mGold, mCocoa, mMatcha, mCrumb)[k], (mBlack, mWhite, mBlack, mWhite)[k])
    y = YS[2]                                                               # 常溫蛋糕：整顆蓋玻璃罩
    for k, x in enumerate(spread(5, W)):
        BIG(whole)(F, x, y, 0.02, (mGold, mCocoa, mCream, mMatcha, mBake)[k], (mCream, mCrumb, mBerry, mCream, mBerry)[k])
        BIG(dome)(F, x, y, 0.02)
    y = YS[3]                                                               # 蛋糕捲、盒裝餅乾
    for k, x in enumerate(spread(6, W * 0.5)):
        BIG(rollcake)(F, x - W * 0.24, y, 0.02, (mGold, mCocoa, mMatcha)[k % 3], mCream)
    for k, x in enumerate(spread(4, W * 0.44)):
        for j in range(2):
            gift(F, x + W * 0.27, y + j * 0.085, 0.0, 0.19, 0.08, 0.26, (mCyan, mWhite, mPink, mBlack)[(k + j) % 4], (mWhite, mBlack, mWhite, mCyan)[(k + j) % 4])
    y = YS[4]                                                               # 伴手禮：小禮盒、杯子
    for k, x in enumerate(spread(5, W * 0.66)):
        m, b = (mCyan, mWhite, mBlack, mWhite, mPink)[k], (mWhite, mBlack, mCyan, mPink, mWhite)[k]
        gift(F, x - W * 0.16, y, 0, 0.2, 0.09, 0.2, m, b)
        if k % 2 == 0:
            gift(F, x - W * 0.16, y + 0.09, 0, 0.16, 0.07, 0.16, mWhite if m is not mWhite else mBlack, b if m is mWhite else m)
    for i, z in enumerate((-0.07, 0.08)):
        for k, x in enumerate(spread(3, W * 0.28)):
            BIG(mug)(F, x + W * 0.33, y, z, (mWhite, mBlack, mCyan, mPink)[(k + i * 2) % 4])
    tag(n0, 'day_')


def coffee_shelf(F, w=2.7, d=0.45, h=1.08):
    """商品區左側矮架（高 1.08 公尺）：放咖啡豆、濾掛、杯子，前後兩排擺滿"""
    ys = (0.1, 0.42, 0.74)
    shelving(F, w, d, h, ys)
    n0 = len(PARTS)
    W = w - 0.12
    for rz, z in enumerate((-0.08, 0.08)):
        for i, x in enumerate(spread(12, W)):
            m = (mWhite, mBlack)[(i + rz) % 2]
            b = (mCyan, mPink, mBlack)[(i + rz) % 3] if m is mWhite else (mWhite, mCyan, mPink)[(i + rz) % 3]
            pack(F, x, ys[0], z, m, b)
        for i, x in enumerate(spread(13, W)):
            bag(F, x, ys[1], z, BAGS[(i + rz * 3) % 6], i + rz)
        for i, x in enumerate(spread(6, W * 0.48)):
            bag(F, x - W * 0.26, ys[2], z, BAGS[(i + 2 + rz * 2) % 6], i + rz)
        for i, x in enumerate(spread(4, W * 0.24)):
            tin(F, x + W * 0.12, ys[2], z, (mBlack, mWhite)[(i + rz) % 2], (mCyan, mPink)[(i + rz) % 2], r=0.05, h=0.14)
        for i, x in enumerate(spread(4, W * 0.24)):
            mug(F, x + W * 0.38, ys[2], z, (mWhite, mBlack, mPink, mCyan)[(i + rz * 2) % 4])
    tag(n0, 'day_')


def gift_shelf(F, w=2.7, d=0.5, h=1.08):
    """商品區右側矮架（高 1.08 公尺、背面朝左走道是乾淨白色背板）：放餅乾、伴手禮、咖啡，擺滿"""
    ys = (0.1, 0.42, 0.74)
    shelving(F, w, d, h, ys)
    n0 = len(PARTS)
    W = w - 0.12
    for k, x in enumerate(spread(5, W * 0.64)):
        for j in range(2):
            m = (mWhite, mBlack, mCyan, mPink)[(k + j) % 4]
            b = (mCyan, mPink, mWhite, mBlack)[(k + j) % 4]
            gift(F, x - W * 0.18, ys[0] + j * 0.09, 0.01, 0.27, 0.09, 0.26, m, b)
    for rz, z in enumerate((-0.09, 0.09)):
        for i, x in enumerate(spread(4, W * 0.32)):
            m = (mBlack, mWhite)[(i + rz) % 2]
            pack(F, x + W * 0.34, ys[0], z, m, (mCyan, mPink)[(i + rz) % 2])
    for k, x in enumerate(spread(5, W * 0.36)):
        tin(F, x - W * 0.32, ys[1], -0.12, (mBlack, mWhite, mCyan, mPink, mWhite)[k], (mCyan, mBlack, mWhite, mWhite, mPink)[k])
        for j in range(2):
            tin(F, x - W * 0.32, ys[1] + j * 0.076, 0.06, (mWhite, mBlack, mCyan, mWhite, mPink)[(k + j) % 5], (mBlack, mPink, mWhite, mCyan, mWhite)[(k + j) % 5])
    for rz, z in enumerate((-0.09, 0.09)):
        for k, x in enumerate(spread(6, W * 0.28)):
            cookies(F, x + W * 0.02, ys[1], z, (mGold, mCocoa, mCrumb, mMatcha)[(k + rz) % 4])
        for k, x in enumerate(spread(5, W * 0.32)):
            jar(F, x + W * 0.34, ys[1], z, (mGold, mCocoa, mMatcha, mCrumb, mGold)[(k + rz) % 5], (mBlack, mWhite)[(k + rz) % 2])
    for k, x in enumerate(spread(5, W * 0.42)):
        m, b = (mCyan, mWhite, mBlack, mPink, mWhite)[k], (mWhite, mBlack, mCyan, mWhite, mPink)[k]
        gift(F, x - W * 0.29, ys[2], 0.02, 0.18, 0.085, 0.18, m, b)
        if k % 2 == 0:
            gift(F, x - W * 0.29, ys[2] + 0.085, 0.02, 0.15, 0.07, 0.15, mWhite if m is not mWhite else mBlack, b if m is mWhite else m)
    for rz, z in enumerate((-0.09, 0.09)):
        for i, x in enumerate(spread(5, W * 0.34)):
            bag(F, x + W * 0.11, ys[2], z, BAGS[(i + 1 + rz * 2) % 6], i + rz)
        for i, x in enumerate(spread(3, W * 0.2)):
            mug(F, x + W * 0.4, ys[2], z, (mWhite, mCyan, mPink, mBlack)[(i + rz) % 4])
    tag(n0, 'day_')
