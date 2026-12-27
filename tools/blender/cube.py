# 16 × 16 × 16 公尺的正方體、地上三層（擁有者 2026-12-27 決定；平面圖在 design/plans/cube/）。
# 外殼、樓梯、電梯、管道間、每層的牆都在這裡，cafe.py（1 樓）、office.py（2 樓）、lounge.py（3 樓）、outside.py（外觀和屋頂）共用。
# 座標就是網頁裡的位置：x −8～8、z −10.4（後）～5.6（前），不再用 grow() 放大。舊的 shopfront.py、rear.py 已經沒有在用。
# 材質 cut_ 開頭＝牆：鏡頭靠近那一面時網頁會把它降下來；bdoor_＝牆上的門，後牆降下來時整扇收起來；sh_（用 tag）＝看外觀時收起來，換成 outside.py 的外殼
import math
from shoplib import *
from shoplib import _finish, _obj

PI = math.pi
F = {1: 0.12, 2: 5.62, 3: 10.32, 4: 15.02}          # 每層地板；4＝屋頂。樓高 5.5、4.7、4.7
CEIL = {1: 5.2, 2: 9.9, 3: 14.6}                     # 每層天花板（樓板厚 0.4）
CROWN = 16.12                                        # 矮牆頂：從 1 樓地板量剛好 16 公尺
STEP = {0: 10, 1: 16, 2: 14, 3: 14}                  # 每一段樓梯幾階（往上走，一層兩段）
RUN, GO = -2.5, 0.25                                 # 第一階的位置、每階深
HATCH = (-5.6, -2.4, -8.55, -7.3)                    # 屋頂開口
SIDE = (-3.6, 3.7)                                   # 兩側大窗的前後範圍
WIN = {1: (0.24, 4.9), 2: (F[2] + 0.9, 9.7), 3: (F[3] + 0.9, 14.4)}
BATH = (-5.4, -4.7, 1.42, 2.72)                      # 洗手間的窗
STAIRGLASS, LIFTGLASS = (-7.2, -2.7), (-0.35, 0.95)
ESCAPE, GOODS, WASTE = (-2.45, -1.25), (2.1, 4.5), (5.9, 7.0)      # 後面三扇門
DOORH, GOODSH = 2.36, 2.5
ROOM3 = (2.4, 6.8, F[3] + 0.9, 13.9)                 # 3 樓會議室後窗

mWall = M('cut_wall', '#fbfbfa', 0.8)
mHall = M('cut_hall', '#ffffff', 0.8)
mFin = M('cut_fin', '#1d1d1f', 0.45)
mPane = M('cut_pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
mFloor = M('floor', '#ffffff', 0.6)
mBlack, mWhite = M('black', '#1d1d1f', 0.45), M('white', '#f4f4f2', 0.4)
dBlack, dWhite = M('bdoor_black', '#1d1d1f', 0.45), M('bdoor_white', '#f1f2f3', 0.45)
mSteel = M('steel', '#c9cdd3', 0.25, 0.9)


def block(xs, ys, zs, solid, mat):
    """一整塊量體：格子裡有東西的地方連成同一塊，只留外表面，完全沒有接縫。solid(x, y, z) 回傳那一格是不是實心"""
    xs, ys, zs = sorted(set(xs)), sorted(set(ys)), sorted(set(zs))
    bm, V, n = bmesh.new(), {}, (len(xs) - 1, len(ys) - 1, len(zs) - 1)
    def v(c):
        if c not in V:
            V[c] = bm.verts.new(B @ Vector((xs[c[0]], ys[c[1]], zs[c[2]])))
        return V[c]
    full = {(i, j, k) for i in range(n[0]) for j in range(n[1]) for k in range(n[2]) if solid((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, (zs[k] + zs[k + 1]) / 2)}
    for c in full:
        for ax in range(3):
            for d in (0, 1):
                o = list(c); o[ax] += 1 if d else -1
                if tuple(o) in full:
                    continue
                a, b = (ax + 1) % 3, (ax + 2) % 3
                f = []
                for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    e = list(c); e[ax] += d; e[a] += p; e[b] += q; f.append(v(tuple(e)))
                bm.faces.new(f if d else f[::-1])                     # 每一面都朝外：網頁靠正反面判斷牆的斷面
    return _finish(_obj(bm, 'block'), mat, 0, smooth=False)


def walls(rects, holes, y0, y1, mat):
    """rects：[左, 後, 右, 前]；holes：(左, 右, 後, 前, 下, 上)"""
    xs = [q for r in rects for q in (r[0], r[2])] + [q for h in holes for q in h[:2]]
    zs = [q for r in rects for q in (r[1], r[3])] + [q for h in holes for q in h[2:4]]
    ys = [y0, y1] + [q for h in holes for q in h[4:] if y0 < q < y1]
    return block(xs, ys, zs, lambda x, y, z: any(a < x < c and b < z < d for a, b, c, d in rects) and not any(h[0] < x < h[1] and h[2] < z < h[3] and h[4] < y < h[5] for h in holes), mat)


def plate(rects, holes, y, h, mat):
    """平的地板：rects 是有地板的地方，holes 是開口（左, 右, 後, 前）"""
    return walls(rects, [(*q, y - 9, y + 9) for q in holes], y, y + h, mat)


def tread0(k):                                          # 從 k 樓往上，轉角平台的右緣
    return RUN - (STEP[k] - 1) * GO


def rail(x0, y0, x1, y1, z, mR, mP):
    """斜的扶手＋整片玻璃"""
    a, L = math.atan2(y1 - y0, x1 - x0), math.hypot(x1 - x0, y1 - y0)
    if abs(a) > PI / 2:
        a -= math.copysign(PI, a)
    ROOT.box(L, 0.05, 0.05, (x0 + x1) / 2, (y0 + y1) / 2 + 1.08, z, mR, bevel=0.006, rz=a)
    ROOT.box(L, 0.98 * math.cos(a), 0.014, (x0 + x1) / 2, (y0 + y1) / 2 + 0.1, z, mP, bevel=0, rz=a)
    for x, y in ((x0, y0), (x1, y1)):
        ROOT.box(0.05, 1.12, 0.05, x, y, z, mR, bevel=0.004)


def stairs(k, only=None):
    """k 樓到上一層的折返梯：北側那段先往左上，平台轉身，南側那段往右上。only='top'：只做下面那層上來的最後一段（看這一層時，開口裡看得到往下的樓梯）"""
    n, y0 = STEP[k], F[k] if k else F[1] - 3.4
    y1 = F[k + 1]
    r, e = (y1 - y0) / (2 * n), tread0(k)
    mT, mR, mP = M('stair_tread', '#aeb3ba', 0.7), M('stair_rail', '#1d1d1f', 0.45), M('stair_pane', '#bfe3e8', 0.06, 0.0, alpha=0.22)
    half = y0 + n * r
    for i in range(1, n):
        if only != 'top':
            ROOT.box(GO + 0.02, r + 0.03, 1.25, RUN - (i - 0.5) * GO, y0 + i * r - r - 0.03, -9.375, mT, bevel=0)
        ROOT.box(GO + 0.02, r + 0.03, 1.25, e + (i - 0.5) * GO, half + i * r - r - 0.03, -7.925, mT, bevel=0)
    ROOT.box(e + 7.6, 0.16, 2.7, (e - 7.6) / 2, half - 0.16, -8.65, mT, bevel=0)                      # 轉角平台
    if only != 'top':
        rail(RUN, y0 + r, e, half, -8.72, mR, mP)
    rail(e, half, RUN, y1, -8.58, mR, mP)


def core(k, extra=(), holes=(), front=1.1, hall=(-2.45, -1.35)):
    """每一層都一樣的後半段：安全梯、電梯、電梯前室、管道間、走道和隔間牆。extra、holes＝這一層多的牆和洞；hall＝通往走廊的後牆門洞左右範圍"""
    y = F[k]
    rects = [(-7.6, -7.3, -1.0, -7.1), (-1.2, -10, -1.0, -7.1), (-1.0, -10, -0.8, -8.2), (1.4, -10, 1.6, -4.4), (-1.0, -8.4, 1.4, -8.2),
             (-7.6, -4.4, 7.6, -4.2), (-1.0, -7.1, -0.8, -4.4), (-0.8, -5.25, 1.4, -5.13), *extra]
    door = [(-2.35, -1.35, -7.3, -7.1, 0, 2.2), (-0.25, 0.85, -8.4, -8.2, 0, 2.3), (-1.0, -0.8, -6.6, -5.4, 0, 2.3), (*hall, -4.4, -4.2, 0, 2.3), *holes]
    walls(rects, [(*h[:4], y + h[4] - (0.05 if h[4] == 0 else 0), y + h[5]) for h in door], y, CEIL[k], mWall)
    stairs(k)
    # 安全梯的防火門：平常關著，往逃生方向開；門上的字由網頁畫
    leaf(-1.85, -7.2, 1.0, 2.2, y, 'z', dWhite, bar=True)
    for x in (-0.31, 0.91):                                                        # 電梯門口的細黑框，門片由網頁做
        ROOT.box(0.06, 2.36, 0.24, x, y, -8.3, dBlack, bevel=0)
    ROOT.box(1.28, 0.06, 0.24, 0.3, y + 2.3, -8.3, dBlack, bevel=0)
    ROOT.box(0.1, 0.18, 0.02, 1.12, y + 1.0, -8.19, dBlack, bevel=0.004)
    ROOT.box(0.05, 0.03, 0.01, 1.12, y + 1.09, -8.175, M('bdoor_cyan', '#3ccfd3', 0.5), bevel=0)


def leaf(x, z, w, h, y, face, mat, bar=False, both=True):
    """關著的門片（白色、極簡）。face='z' 朝前後、'x' 朝左右；bar＝逃生門的橫桿"""
    G = ROOT.at(x, y, z, 0 if face == 'z' else PI / 2)
    G.box(w - 0.02, h - 0.02, 0.06, 0, 0.01, 0, mat, bevel=0)
    for s in (-1, 1) if both else (1,):
        G.box(w * 0.66 if bar else 0.03, 0.04 if bar else 0.4, 0.05, 0 if bar else w / 2 - 0.12, 0.98 if bar else 0.85, s * 0.05, dBlack, bevel=0.006)


def opening(x, z, w, h, y, face, mat=None):
    """沒有門片的門洞：一圈細黑框"""
    G, m = ROOT.at(x, y, z, 0 if face == 'z' else PI / 2), mat or dBlack
    for s in (-1, 1):
        G.box(0.04, h, 0.24, s * (w / 2 - 0.02), 0, 0, m, bevel=0)
    G.box(w, 0.04, 0.24, 0, h - 0.04, 0, m, bevel=0)


def slider(x, z, w, h, y, face, glass=True):
    """拉門：霧面玻璃門片、黑色細框"""
    G = ROOT.at(x, y, z, 0 if face == 'z' else PI / 2)
    G.box(w, h, 0.03, 0, 0, 0, M('bdoor_frost', '#d5e3e6', 0.35) if glass else dWhite, bevel=0)
    for s in (-1, 1):
        G.box(0.04, h, 0.06, s * (w / 2 - 0.02), 0, 0, dBlack, bevel=0)
    G.box(w, 0.04, 0.06, 0, h - 0.04, 0, dBlack, bevel=0)
    for s in (-1, 1):
        G.box(0.03, 0.5, 0.05, w / 2 - 0.14, 0.85, s * 0.03, dBlack, bevel=0.006)


def floor(k):
    """地板。看外觀時樓梯間是通的；單獨看這一層時，只留往下那一段的開口"""
    y, e = F[k], tread0(k - 1)
    zf = 4.22
    plate([(-7.6, -10.0, 7.6, zf)], [(-7.6, RUN, -10, -7.3), (-0.8, 1.4, -10, -8.4), (-0.7, 1.3, -5.13, -4.4)], y - 0.02, 0.02, mFloor)
    n0 = len(PARTS)
    plate([(-7.6, -10, RUN, -7.3)], [(e, RUN, -8.6, -7.3)], y - 0.02, 0.02, mFloor)
    plate([(-0.8, -10, 1.4, -8.4), (-0.7, -5.13, 1.3, -4.4)], [], y - 0.02, 0.012, mBlack)
    if k > 1:                                              # 樓下：一整塊，省效能
        stairs(k - 1, 'top')
        body(k)
    tag(n0, 'sh_')


def body(k):
    """看二、三樓時樓下的外殼：白框、深色玻璃，中間不做；樓梯的開口裡是白牆"""
    mB, mG = M('body', '#f7f7f6', 0.8), M('glass_low', '#8fa9b1', 0.2)
    y1, e = F[k] - 0.02, tread0(k - 1)
    top = F[k] - 0.42
    rect = [(-8, -10.4, 8, 5.6 if k == 2 else 4.22)]
    plate(rect, [(e, RUN, -8.6, -7.3)], top, y1 - top, mB)
    for s in (-1, 1):
        ROOT.box(0.4, top - 0.1, 16, s * 7.8, 0.1, -2.4, mB, bevel=0)
    ROOT.box(15.2, top - 0.1, 0.4, 0, 0.1, -10.2, mB, bevel=0)
    ROOT.box(15.2, top - 0.1, 0.05, 0, 0.1, 4.07, mG, bevel=0)
    for f in range(1, k):
        a, b = WIN[f]
        for s in (-1, 1):
            ROOT.box(0.02, b - a, SIDE[1] - SIDE[0], s * 8.005, a, sum(SIDE) / 2, mG, bevel=0)
    if k == 3:                                             # 二樓陽台和上面的框
        plate([(-8, 4.22, 8, 5.6)], [], F[2] - 0.42, 0.42, mB)
    for x0, x1, z0, z1 in ((e - 0.05, RUN + 0.05, -8.65, -8.6), (e - 0.05, RUN + 0.05, -7.3, -7.25), (e - 0.05, e, -8.6, -7.3), (RUN, RUN + 0.05, -8.6, -7.3)):
        ROOT.box(x1 - x0, 2.2, z1 - z0, (x0 + x1) / 2, F[k] - 2.62, (z0 + z1) / 2, mB, bevel=0)


def side_glass(k, mG, mF):
    a, b = WIN[k]
    for s in (-1, 1):
        ROOT.box(0.03, b - a, SIDE[1] - SIDE[0], s * 7.8, a, sum(SIDE) / 2, mG, bevel=0)
        for y in (a, b - 0.05):
            ROOT.box(0.1, 0.05, SIDE[1] - SIDE[0], s * 7.8, y, sum(SIDE) / 2, mF, bevel=0)
        for z in (SIDE[0] + 0.025, SIDE[1] - 0.025):
            ROOT.box(0.1, b - a, 0.05, s * 7.8, a, z, mF, bevel=0)


MULL = (-7.58, -5.07, -2.53, 2.53, 5.07, 7.58)


def front_glass(k, mG, mF):
    """正面玻璃：1 樓中間留大門；2 樓中間兩扇是通陽台的門；3 樓固定"""
    y0, y1 = F[k] - 0.02, CEIL[k]
    if k == 1:
        for s in (-1, 1):
            ROOT.box(6.2, y1 - y0, 0.03, s * 4.5, y0, 4.07, mG, bevel=0)
        ROOT.box(2.8, y1 - 3.95, 0.03, 0, 3.95, 4.07, mG, bevel=0)
    else:
        ROOT.box(15.2, y1 - y0, 0.03, 0, y0, 4.07, mG, bevel=0)
    for x in MULL + ((-0.9, 0.9, 0) if k == 2 else ()):
        ROOT.box(0.04, y1 - y0, 0.09, x, y0, 4.07, mF, bevel=0)
    for s in (-1, 1) if k == 1 else (0,):
        w = 6.2 if s else 15.2
        ROOT.box(w, 0.09, 0.1, s * 4.5, y0, 4.07, mF, bevel=0)
        ROOT.box(w, 0.06, 0.1, s * 4.5, y1 - 0.06, 4.07, mF, bevel=0)
    if k == 2:
        ROOT.box(1.8, 0.04, 0.09, 0, F[2] + 2.5, 4.07, mF, bevel=0)
        for s in (-1, 1):
            ROOT.box(0.03, 0.6, 0.06, s * 0.1, F[2] + 0.8, 4.13, mF, bevel=0.006)


def rear_glass(k, mG, mF, glass=True):
    """背面的樓梯大玻璃、電梯直窗、3 樓會議室的窗；k＝第幾層的那一段"""
    y0, y1 = (0.12 if k == 1 else F[k] - 0.42), (14.5 if k == 3 else F[k + 1] - 0.42)
    for (a, b), cols in ((STAIRGLASS, 3), (LIFTGLASS, 1)):
        ROOT.box(b - a, y1 - y0, 0.03, (a + b) / 2, y0, -10.2, mG, bevel=0)
        for i in range(cols + 1):
            ROOT.box(0.06, y1 - y0, 0.1, a + 0.03 + (b - a - 0.06) * i / cols, y0, -10.2, mF, bevel=0)
    if k == 3:
        a, b, c, d = ROOM3
        ROOT.box(b - a, d - c, 0.03, (a + b) / 2, c, -10.2, mG, bevel=0)
        for y in (c, d - 0.05):
            ROOT.box(b - a, 0.05, 0.1, (a + b) / 2, y, -10.2, mF, bevel=0)
        for x in (a + 0.025, b - 0.025):
            ROOT.box(0.05, d - c, 0.1, x, c, -10.2, mF, bevel=0)
        for a, b in (STAIRGLASS, LIFTGLASS):
            ROOT.box(b - a, 0.06, 0.1, (a + b) / 2, 14.44, -10.2, mF, bevel=0)
    if k == 1:
        for a, b in (STAIRGLASS, LIFTGLASS):
            ROOT.box(b - a, 0.06, 0.1, (a + b) / 2, 0.12, -10.2, mF, bevel=0)


def rear_holes(k):
    """後牆在這一層的洞（左, 右, 下, 上）"""
    y0, y1 = (0.1 if k == 1 else F[k] - 0.42), (14.5 if k == 3 else F[k + 1] - 0.42)
    h = [(*STAIRGLASS, y0, y1), (*LIFTGLASS, y0, y1)]
    if k == 1:
        h += [(*ESCAPE, 0, DOORH), (*GOODS, 0, GOODSH), (*WASTE, 0, DOORH)]
    if k == 3:
        h.append(ROOM3)
    return h


def envelope(k):
    """這一層的外牆、玻璃：從裡面看時用；看外觀時收起來"""
    n0 = len(PARTS)
    holes = [(a, b, -10.4, -10, c, d) for a, b, c, d in rear_holes(k)] + [(s * 8 if s < 0 else 7.6, -7.6 if s < 0 else 8, *SIDE, *WIN[k]) for s in (-1, 1)]
    if k == 1:
        holes.append((-8, -7.6, *BATH))
    walls([(-8, -10.4, 8, -10), (-8, -10.4, -7.6, 5.6), (7.6, -10.4, 8, 5.6)], holes, F[k] - 0.02, CEIL[k], mWall)
    side_glass(k, mPane, mFin)
    front_glass(k, mPane, mFin)
    rear_glass(k, mPane, mFin)
    tag(n0, 'sh_')


def hull(mat):
    """外觀的整個外殼：外牆、樓板、屋頂、四周矮牆、正面的框，全部是同一塊，沒有接縫"""
    front = 5.6
    def solid(x, y, z):
        if y > 15.0:
            return abs(x) > 7.6 or z < -10 or z > front - 0.4
        if 14.6 < y:
            return not (HATCH[0] < x < HATCH[1] and HATCH[2] < z < HATCH[3])
        out = abs(x) > 7.6 or z < -10
        for f in (2, 3):
            if F[f] - 0.42 < y < F[f] - 0.02 and not out:
                if x < RUN and z < -7.3 or -0.8 < x < 1.4 and z < -8.4:
                    return False
                return z < 4.22 or f == 2
        if abs(x) > 7.6:
            if x < 0 and BATH[0] < z < BATH[1] and BATH[2] < y < BATH[3]:
                return False
            return not (SIDE[0] < z < SIDE[1] and any(a < y < b for a, b in WIN.values()))
        return z < -10 and not any(a < x < b and c < y < d for f in (1, 2, 3) for a, b, c, d in rear_holes(f))
    q = [h for f in (1, 2, 3) for h in rear_holes(f)]
    xs = [-8, -7.6, 7.6, 8, RUN, -0.8, 1.4, HATCH[0], HATCH[1]] + [v for h in q for v in h[:2]]
    ys = [0.08, CROWN, 15.0, 14.6, BATH[2], BATH[3]] + [v for h in q for v in h[2:] if v > 0.08] + [F[f] - d for f in (2, 3) for d in (0.42, 0.02)] + [v for w in WIN.values() for v in w]
    zs = [-10.4, -10, -7.3, -8.4, 4.22, front - 0.4, front, HATCH[2], BATH[0], BATH[1], *SIDE]
    return block(xs, ys, zs, solid, mat)


def balcony():
    """二樓陽台：內凹 1.4 公尺，欄杆高 1.1 公尺，上面挑高到三樓頂。左右對稱"""
    y = F[2]
    mSeat, mGreen = M('seat', '#e4e6ea', 0.85), M('green', '#5f9a63', 0.8)
    plate([(-7.6, 4.22, 7.6, 5.6)], [], y - 0.02, 0.02, mFloor)
    ROOT.box(15.18, 1.06, 0.03, 0, y + 0.02, 5.53, M('rail_pane', '#bfe3e8', 0.06, 0.0, alpha=0.26), bevel=0)
    ROOT.box(15.18, 0.04, 0.06, 0, y + 1.08, 5.53, mBlack, bevel=0.004)
    ROOT.box(15.18, 0.06, 0.06, 0, y, 5.53, mBlack, bevel=0)
    for s in (-1, 1):
        ROOT.box(3.0, 0.08, 0.34, s * 4.0, y, 4.5, mBlack, bevel=0)
        ROOT.box(3.1, 0.3, 0.46, s * 4.0, y + 0.08, 4.5, mWhite, bevel=0.012)
        ROOT.box(3.06, 0.06, 0.44, s * 4.0, y + 0.38, 4.5, mSeat, bevel=0.02, seg=3)
        ROOT.box(0.5, 0.5, 0.5, s * 6.9, y, 4.75, mBlack, bevel=0.016)
        ROOT.ball(0.36, s * 6.9, y + 0.8, 4.75, mGreen, seg=24)
