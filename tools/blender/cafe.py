# 咖啡廳 1 樓（16 公尺正方體，擁有者 2026-12-27；平面圖 design/plans/cube/1 樓）。外牆、樓梯、電梯在 cube.py。
# 咖啡廳首頁 lab/cafe（擁有者 2026-12-25：官網一打開就是一家咖啡廳，從斜上方看的立體小世界）
#   只擺有在賣的磅蛋糕；沒有店址（線上咖啡廳，沒有實體門市）。客人、店員由網頁畫（cafe/street.js）。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/cafe.py -- cafe/models 3072 128
# 輸出 cafe／van／tree 三組 .glb ＋ -ao.png（用 Pillow 轉灰階 webp 後刪 png）。
# 網頁會動、會點的位置要對齊 cafe/scene.js 開頭的 SPOT。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from cube import *
from fittings import *
import goods as G

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
mWall = M('wall', '#fbfbfa', 0.8)
mWhite = M('white', '#f4f4f2', 0.4)
mFloor = M('floor', '#ffffff', 0.6)          # 地板純白、店裡不用木頭色、不放地毯（擁有者 2026-12-25）
mDark = M('soft_black', '#232428', 0.5)
mTrunk = M('trunk', '#8a6a4c', 0.8)            # 只有路樹的樹幹用
mStem = M('stem', '#6b6f76', 0.7)
mBlack = M('black', '#1d1d1f', 0.45)
mSteel = M('steel', '#c9cdd3', 0.25, 0.9)
mCyan = M('cyan', '#3ccfd3', 0.5)
mPink = M('pink', '#ff7eb3', 0.5)
mStone = M('stone', '#ffffff', 0.25)
mGlass = M('glass', '#dff3f6', 0.05, 0.0, alpha=0.2)
mCase = M('glass_case', '#e8f6f8', 0.35, 0.0, alpha=0.06)                 # 甜點櫃的玻璃要很透，蛋糕的顏色才清楚
mWindow = M('window', '#bfe9ee', 0.08, 0.0, alpha=0.32)
mGreen = M('green', '#5f9a63', 0.8)
mGreen2 = M('green2', '#7db57c', 0.8)
mPot = M('pot', '#f1efea', 0.7)
mSoil = M('soil', '#5a4636', 0.9)
mLed = M('lamp_light', '#fff1d6', 0.5, emit='#ffe6bd', emit_strength=2)
mCer = M('ceramic', '#ffffff', 0.2)
mCurb = M('curb', '#d9dade', 0.85)
mRoad = M('road', '#c6c8ce', 0.9)
mLine = M('line', '#ffffff', 0.8)
CAKES = {'plain': (M('cake_plain', '#d68a3c', 0.6), M('cut_plain', '#ffdc83', 0.7)),
         'choco': (M('cake_choco', '#5a3423', 0.6), M('cut_choco', '#a26e4c', 0.7)),
         'lemon': (M('cake_lemon', '#efc43f', 0.6), M('cut_lemon', '#fff0a0', 0.7))}
R = ROOT.at(0, 0.12, 0)           # 店內地板高度 0.12


def cake(F, x, y, z, kind, s=1.0, ry=0):
    a, b = CAKES[kind]
    c = F.at(x, y, z, ry, s)
    c.loaf(a)
    c.ball(0.15, 0, 0.222, 0, b, sx=0.11, sy=0.05, seg=20)                  # 頂端的裂口


def plant(F, x, z, s=1.0, tall=False):
    c = F.at(x, 0, z, 0, s)
    c.cyl(0.24, 0.18, 0.42, 0, 0, 0, mPot, bevel=0.015)
    c.cyl(0.21, 0.21, 0.02, 0, 0.412, 0, mSoil, bevel=0)
    if tall:
        c.cyl(0.025, 0.035, 1.0, 0, 0.4, 0, mStem, seg=12)
    h = 1.45 if tall else 0.68
    c.ball(0.34, 0, h, 0, mGreen, seg=20)
    c.ball(0.25, 0.2, h + 0.2, 0.08, mGreen2, seg=18)
    c.ball(0.24, -0.2, h + 0.16, -0.06, mGreen, seg=18)


def chair(F, x, z, ry):
    c = F.at(x, 0, z, ry)
    c.box(0.44, 0.05, 0.44, 0, 0.44, 0, mDark, bevel=0.02)
    for sx in (-0.18, 0.18):
        for sz in (-0.18, 0.18):
            c.cyl(0.016, 0.014, 0.44, sx, 0, sz, mBlack, seg=10, bevel=0)
        c.cyl(0.016, 0.016, 0.44, sx, 0.46, -0.2, mBlack, seg=10, bevel=0)
    c.box(0.44, 0.2, 0.04, 0, 0.74, -0.2, mDark, bevel=0.015)


def table(F, x, z):
    c = F.at(x, 0, z)
    c.cyl(0.28, 0.3, 0.03, 0, 0, 0, mBlack)
    c.cyl(0.03, 0.03, 0.7, 0, 0.03, 0, mBlack, seg=16)
    c.cyl(0.46, 0.46, 0.04, 0, 0.72, 0, mDark, seg=48, bevel=0.012)


# ── 地板、外牆、樓梯、電梯、隔間 ─────────────────────────
floor(1)
plate([(-7.6, 4.22, 7.6, 5.6)], [], 0.1, 0.02, mFloor)                       # 門廊
plate([(tread0(0), -8.6, RUN, -7.3)], [], 0.05, 0.01, mBlack)                # 往地下 1 樓的樓梯口
stairs(0, 'top')
envelope(1)
Y = F[1]
core(1, hall=(-3.35, -2.15),
     extra=[(-4.0, -7.1, -3.9, -4.4), (-3.9, -6.35, -2.7, -6.27), (-2.8, -7.1, -2.7, -6.27), (5.1, -10, 5.3, -4.4), (5.3, -5.85, 7.6, -5.75)],
     holes=[(-4.0, -3.9, -5.8, -4.85, 0, 2.2), (-3.7, -3.0, -6.35, -6.27, 0, 2.1), (1.4, 1.6, -7.4, -6.0, 0, 2.4), (5.1, 5.3, -7.0, -6.0, 0, 2.2), (5.9, 6.9, -5.85, -5.75, 0, 2.2),
            (3.6, 4.6, -4.4, -4.2, 0, 2.2), (5.75, 6.75, -4.4, -4.2, 0, 2.2), (1.7, 2.5, -4.4, -4.2, 0.9, 1.7)])
opening(-2.75, -4.3, 1.2, 2.3, Y, 'z')                                    # 客人通往洗手間、樓梯、電梯的門洞（只有 1 樓移到左走道底）
slider(-0.9, -6.0, 1.2, 2.3, Y, 'x')
opening(1.5, -6.7, 1.4, 2.4, Y, 'x')                                     # 收貨 ↔ 電梯前
slider(5.2, -6.5, 1.0, 2.2, Y, 'x', False)                                     # 收貨 ↔ 廚餘
slider(6.4, -5.8, 1.0, 2.2, Y, 'z', False)
opening(4.1, -4.3, 1.0, 2.2, Y, 'z')                                     # 這面牆是防火牆（擁有者 2026-12-27）：後場和咖啡廳分開，兩扇都是防火門
slider(6.25, -4.3, 1.0, 2.2, Y, 'z', False)
slider(-3.35, -6.31, 0.7, 2.1, Y, 'z', False)
opening(-3.95, -5.325, 0.95, 2.2, Y, 'x')                                        # 洗手間。這兩扇門的門片會開，由 cafe/street.js 的 flaps 畫
# 大門的黑框：跟招牌連成一塊
for s in (-1, 1):
    ROOT.box(0.14, 2.85, 0.12, s * 1.33, 0.1, 4.07, mFin, bevel=0)
ROOT.box(2.52, 0.4, 0.12, 0, 2.55, 4.07, mFin, bevel=0)
ROOT.box(2.8, 1.0, 0.05, 0, 2.95, 4.07, mFin, bevel=0)

# ── 三區等大（各 4.2 × 3.25，前緣切齊 z=-0.95）、左右兩條走道各淨寬 1.3（擁有者 2026-12-28）──
# 中區：櫃檯與店員區（x -2.1～2.1、z -4.2～-0.95）。正面點餐收銀、蛋糕玻璃櫃、取餐台；左牆無開口、內側手沖矮櫃；右牆後段留 1.1 公尺店員出入口
CZ = -1.35
CAB = 1.08
block([-2.1, -2.0, -1.55, -1.1, 1.66, 2.0, 2.1],
      [Y, Y + 0.42, Y + 0.87, Y + 0.92, Y + CAB],
      [-4.2, -3.4, -3.1, -2.6, -1.75, -0.95],
      lambda x, y, z: x < -2.0 or (x > 2.0 and z > -3.1)
          or (-2.0 < x < -1.55 and -3.4 < z < -2.6 and y < Y + 0.87)
          or (z > -1.75 and (y < Y + 0.42 or ((x < -1.1 or x > 1.66) and y < Y + 0.92))),
      mWhite)
R.box(0.896, 0.06, 0.81, -1.55, 0.92, CZ, mStone, bevel=0.005)                    # 點餐收銀檯面
R.box(0.336, 0.06, 0.81, 1.83, 0.92, CZ, mStone, bevel=0.005)                     # 取餐台檯面（與收銀台同款）
R.box(0.456, 0.05, 0.81, -1.77, 0.87, -3.0, mStone, bevel=0.005)                  # 左牆內側手沖矮櫃檯面（總高 0.92）
R.box(0.88, 0.8, 0.016, -1.56, 0.05, -0.946, mDark, bevel=0.004)                  # 正面黑色面板：收銀、蛋糕櫃底座、取餐
R.box(2.74, 0.3, 0.016, 0.28, 0.05, -0.946, mDark, bevel=0.004)
R.box(0.32, 0.8, 0.016, 1.84, 0.05, -0.946, mDark, bevel=0.004)
R.box(4.0, 0.02, 0.02, 0, 0.0, -0.945, mLed, bevel=0)

# 右區：洗碗後場（x 3.4～7.6、z -4.2～-0.95）。左側矮牆留 z -3.7～-2.7 開口；正面矮牆同款黑色面板，x 6.2～6.95 為髒盤回收口
block([3.4, 3.5, 6.2, 6.95, 7.6],
      [Y, Y + 0.86, Y + 1.04, Y + CAB],
      [-4.2, -3.7, -2.7, -1.05, -0.95],
      lambda x, y, z: (x < 3.5 and (z < -3.7 or z > -2.7))
          or (z > -1.05 and not (6.2 < x < 6.95 and Y + 0.86 < y < Y + 1.04)),
      mWhite)
R.box(4.0, 0.8, 0.016, 5.5, 0.05, -0.946, mDark, bevel=0.004)                     # 正面同款黑色面板與底燈
R.box(4.0, 0.02, 0.02, 5.5, 0.0, -0.945, mLed, bevel=0)
R.box(0.746, 0.015, 0.13, 6.575, 0.861, -1.018, mBlack, bevel=0.002)              # 回收口裡面全黑，客人一眼看得到
for x in (6.209, 6.941):
    R.box(0.015, 0.148, 0.094, x, 0.876, -1.0, mBlack, bevel=0)
R.box(0.746, 0.015, 0.094, 6.575, 1.024, -1.0, mBlack, bevel=0)
R.box(0.44, 0.016, 0.11, 6.575, 0.877, -1.01, mSteel, bevel=0.003)
# 洗碗區：整排往前移到中心 z=-1.4，髒的從右邊進、乾淨的從左邊出，後面走道淨寬約 2 公尺
dl = R.at(0, 0, -1.4)
bench(dl.at(3.87, 0, 0), 0.62, 0.62, 0.9, mSteel)                                # 乾淨餐具
for k in range(3):
    dl.box(0.17, 0.02, 0.4, 3.68 + k * 0.19, 0.9, 0, mCer, bevel=0.004)
    for j in range(6):
        dl.cyl(0.068, 0.05, 0.012, 3.68 + k * 0.19, 0.92 + j * 0.013, -0.1, mCer, seg=16, bevel=0)
    for z in (0.05, 0.13):
        dl.cyl(0.036, 0.032, 0.07, 3.68 + k * 0.19, 0.92, z, (mCer, mBlack)[k % 2], seg=14, bevel=0)
dl.box(0.63, 0.86, 0.62, 4.515, 0, 0, mSteel, bevel=0.01)                           # 洗碗機
dl.box(0.56, 0.62, 0.02, 4.515, 0.12, -0.315, M('fridge', '#e4e7ea', 0.3, 0.5), bevel=0.008)
dl.box(0.44, 0.025, 0.035, 4.515, 0.66, -0.34, mBlack, bevel=0.006)
dl.box(0.2, 0.05, 0.006, 4.515, 0.79, -0.313, mBlack, bevel=0)
dl.box(0.64, 0.04, 0.63, 4.515, 0.86, 0, mSteel, bevel=0.004)
dl.box(1.43, 0.82, 0.62, 5.565, 0, 0, mWhite, bevel=0.01)                            # 三槽：洗、沖、消毒
dl.box(1.43, 0.08, 0.63, 5.565, 0.82, 0, mSteel, bevel=0.005)
for k in range(3):
    dl.box(0.38, 0.006, 0.4, 5.105 + k * 0.46, 0.9, -0.05, M('sink_in', '#8b9299', 0.4), bevel=0)
    dl.box(0.44, 0.5, 0.015, 5.105 + k * 0.46, 0.2, -0.315, mWhite, bevel=0.004)
for x in (5.335, 5.795):
    dl.tube([(x, 0.9, 0.24), (x, 1.2, 0.24), (x, 1.25, 0.18), (x, 1.25, 0.04), (x, 1.18, 0.0)], 0.014, mBlack)
bench(dl.at(6.92, 0, 0), 1.24, 0.62, 0.9, mSteel)                                  # 髒盤檯：刮廚餘的口和桶
dl.cyl(0.13, 0.13, 0.008, 7.2, 0.9, -0.05, mBlack, seg=24, bevel=0)
dl.cyl(0.17, 0.15, 0.5, 7.2, 0.24, -0.05, mDark, seg=24)
dl.box(0.42, 0.05, 0.34, 6.6, 0.9, 0, mBlack, bevel=0.01)
for k, x in enumerate((6.48, 6.6, 6.72)):
    dl.cyl(0.036, 0.032, 0.07, x, 0.93, 0.06 - (k % 2) * 0.1, mCer, seg=14, bevel=0)
for x, w in ((2.445, 0.59), (3.055, 0.59)):                                    # 右走道正面 z=-1.0 白色雙開矮門（x 2.15～3.35、高 0.98）
    R.box(w, 0.86, 0.045, x, 0.12, -1.0, mWhite, bevel=0.01)
for x in (2.68, 2.82):
    R.box(0.02, 0.2, 0.07, x, 0.7, -1.0, mBlack, bevel=0.004)
g = R.at(0.28, 0.44, CZ)                                                       # 甜點櫃（寬 2.76、中心 x=0.28）：玻璃從膝蓋高到胸口，客人低頭就看得清楚
GW = 2.76
g.box(GW - 0.004, 0.03, 0.78, 0, 0, 0, mWhite, bevel=0.006)
for y, d in ((0.315, 0.62), (0.59, 0.5)):                                         # 三層
    g.box(GW - 0.06, 0.012, d, 0, y, -0.05, mCase, bevel=0)
    g.box(GW - 0.06, 0.012, 0.008, 0, y, d / 2 - 0.05, mSteel, bevel=0)
g.box(GW, 0.035, 0.8, 0, 0.86, 0, mWhite, bevel=0.008)
g.box(GW - 0.1, 0.012, 0.04, 0, 0.845, 0.26, mLed, bevel=0)
for sx in (-1, 1):
    for sz in (-1, 1):
        g.box(0.018, 0.84, 0.018, sx * (GW / 2 - 0.015), 0.02, sz * 0.38, mSteel, bevel=0.003)
g.box(GW - 0.04, 0.83, 0.012, 0, 0.03, 0.385, mCase, bevel=0)
for sx in (-1, 1):
    g.box(0.012, 0.83, 0.74, sx * (GW / 2 - 0.012), 0.03, 0, mCase, bevel=0)


def hero(F, x, y, z, kind):                                                # 一整條橫著擺：從正面就看得出是哪一種
    a, b = CAKES[kind]
    F.box(0.8, 0.012, 0.56, x, y, 0, mCer, bevel=0.004)
    c = F.at(x, y + 0.012, z, PI / 2, 1.12)
    c.loaf(a)
    if kind == 'plain':                                                    # 原味：頂端一道裂口
        c.ball(0.16, 0, 0.221, 0, b, sx=0.13, sy=0.06, seg=32)
    else:                                                                  # 巧克力、檸檬：一整片淋面，邊緣自然往下流
        c.icing(M('glaze_choco', '#3a1f15', 0.3) if kind == 'choco' else mCer, seed=1.3 if kind == 'choco' else 0)


def cut(F, x, y, z, kind):                                                 # 切片：正面看得到裡面的顏色，跟外皮差 4 毫米，不會閃
    a, b = CAKES[kind]
    F.at(x, y, z).loaf(a, L=0.045, round=0.004)
    F.at(x, y, z + 0.0225).loaf(b, L=0.008, inset=0.012, round=0.002)


n0 = len(PARTS)
# 三種口味各佔三分之一（擁有者 2026-12-25：櫃台先放磅蛋糕）。左右順序跟網站的口味一樣，位置要對 cafe/scene.js 的 CASE
for k, kind in enumerate(('plain', 'choco', 'lemon')):
    x = (k - 1) * 0.9
    hero(g, x, 0.032, -0.1, kind)                                            # 最下層：磅蛋糕，前面是切片
    for n in range(3):
        cut(g, x + (n - 1) * 0.27, 0.044, 0.2, kind)
    # 中層：切片蛋糕、蛋糕捲、整顆蛋糕；上層：水果塔、杯子甜點、泡芙（場景展示）
    g.box(0.84, 0.01, 0.5, x, 0.327, -0.04, mCer, bevel=0.003)
    g.box(0.84, 0.01, 0.4, x, 0.602, -0.04, mCer, bevel=0.003)
    for n in range(5):
        px = x + (n - 2) * 0.16
        if k == 0:
            G.slice_(g, px, 0.337, 0.09, G.mCream, G.mBerry, G.mBerry)
            G.slice_(g, px, 0.337, -0.13, G.mCrumb, G.mCream, G.mBerry)
        elif k == 1:
            G.rollcake(g, px, 0.337, 0.06, (G.mGold, G.mCocoa, G.mMatcha)[n % 3], G.mCream)
        elif n < 3:
            G.whole(g, x + (n - 1) * 0.27, 0.337, 0.0, (G.mCream, G.mCocoa, G.mMatcha)[n], (G.mBerry, G.mCream, G.mCream)[n], 0.095)
        for z in (0.05, -0.12):
            if k == 0:
                G.tart(g, px, 0.612, z, (G.mBerry, G.mMatcha)[n % 2])
            elif k == 1:
                G.cup(g, px, 0.612, z, (G.mCocoa, G.mCream, mPink)[(n + (z > 0)) % 3], (G.mCream, G.mCocoa, G.mCream)[(n + (z > 0)) % 3])
            else:
                G.cream_bun(g, px, 0.612, z)
tag(n0, 'day_')                                                            # 打烊時蛋糕收起來

c = R.at(-1.6, 0.98, CZ)                                                      # 收銀（中心 x=-1.6）：兩片平板背對背，店員和客人各看一面
c.box(0.24, 0.018, 0.2, 0, 0, 0, mBlack, bevel=0.008)
c.box(0.05, 0.1, 0.04, 0, 0.015, 0, mBlack, bevel=0.008)
for s in (-1, 1):
    c.box(0.36, 0.25, 0.014, 0, 0.075, s * 0.062, mBlack, bevel=0.006, rx=-s * 0.38)
    c.box(0.335, 0.225, 0.004, 0, 0.0875, s * 0.071, M('tablet', '#ffffff', 0.3, emit='#ffffff', emit_strength=0.25), bevel=0, rx=-s * 0.38)
    c.box(0.3, 0.05, 0.004, 0, 0.115, s * 0.103, mCyan if s > 0 else mPink, bevel=0, rx=-s * 0.38)

# ── 櫃台後面：白牆掛菜單板；後排由左到右為小洗手台、咖啡機工作檯、牛奶冰箱 ──────
R.box(2.55, 1.24, 0.05, 0, 2.5, -4.17, dBlack, bevel=0.015)                          # 菜單板，中心對著大門
sink(R.at(-1.8, 0, -3.95), 0.5, 0.46)                                              # 後排左：小洗手台（寬 0.5、中心 x=-1.8）
R.box(2.1, 0.92, 0.7, -0.45, 0, -3.83, mWhite, bevel=0.01)                        # 後排中：咖啡機工作檯（寬 2.1、中心 x=-0.45）
R.box(2.14, 0.06, 0.74, -0.45, 0.92, -3.81, mStone, bevel=0.006)
for k in range(3):
    R.box(0.68, 0.78, 0.015, -1.15 + k * 0.7, 0.07, -3.475, mWhite, bevel=0.006)
    R.box(0.3, 0.02, 0.025, -1.15 + k * 0.7, 0.74, -3.465, mBlack, bevel=0.004)
em = R.at(-0.88, 0.98, -3.85)                                              # 咖啡機（原 x=0.02 減 0.9）
em.box(1.05, 0.5, 0.5, 0, 0.06, 0, mWhite, bevel=0.04, seg=3)
em.box(1.07, 0.05, 0.54, 0, 0.55, 0, mBlack, bevel=0.012)
em.box(0.86, 0.2, 0.02, 0, 0.1, 0.25, mBlack, bevel=0.008)
for sx in (-0.24, 0.24):
    em.cyl(0.05, 0.05, 0.06, sx, 0.34, 0.27, mSteel, seg=20)
    em.box(0.035, 0.03, 0.17, sx, 0.34, 0.36, mBlack, bevel=0.01)
for k in range(5):
    em.cyl(0.05, 0.04, 0.07, -0.38 + k * 0.19, 0.6, 0, mCer, seg=20)
gr = R.at(-0.1, 0.98, -3.86)                                               # 磨豆機（原 x=0.8 減 0.9）
gr.box(0.24, 0.38, 0.32, 0, 0, 0, mBlack, bevel=0.03)
gr.cyl(0.14, 0.07, 0.24, 0, 0.39, 0, mGlass, bevel=0)
n0 = len(PARTS)
gr.cyl(0.115, 0.07, 0.12, 0, 0.4, 0, M('beans', '#4a2f22', 0.7), seg=20, bevel=0)
tag(n0, 'day_')                                                            # 打烊時豆槽是空的
gr.box(0.05, 0.03, 0.12, 0, 0.2, 0.2, mSteel, bevel=0.006)
tp = R.at(0.3, 0.98, -3.86)                                                # 壓粉機（原 x=1.2 減 0.9）
tp.box(0.24, 0.04, 0.34, 0, 0, 0.02, mSteel, bevel=0.01)
tp.box(0.2, 0.46, 0.14, 0, 0.04, -0.08, mWhite, bevel=0.03, seg=3)
tp.box(0.2, 0.16, 0.3, 0, 0.36, 0.02, mWhite, bevel=0.035, seg=3)
tp.cyl(0.045, 0.045, 0.08, 0, 0.28, 0.08, mSteel, seg=20)
tp.cyl(0.062, 0.055, 0.05, 0, 0.12, 0.08, mSteel, seg=20)
tp.box(0.03, 0.025, 0.18, 0, 0.13, 0.22, mBlack, bevel=0.008)
tp.box(0.08, 0.03, 0.006, 0, 0.42, 0.172, mCyan, bevel=0)
ps = R.at(-1.78, 0.92, -3.0, PI / 2)                                       # 手沖架（長 0.76、兩組濾杯）：放在左牆內側矮櫃上
ps.box(0.76, 0.03, 0.3, 0, 0, 0, mBlack, bevel=0.008)
ps.box(0.76, 0.03, 0.2, 0, 0.36, 0, mBlack, bevel=0.008)
for sx in (-0.35, 0.35):
    ps.box(0.03, 0.33, 0.03, sx, 0.03, -0.06, mBlack, bevel=0.005)
for k, m in enumerate((mCer, mCyan)):
    x = -0.18 + k * 0.36
    ps.cyl(0.115, 0.04, 0.13, x, 0.385, 0, m, seg=28)
    ps.cyl(0.06, 0.11, 0.18, x, 0.03, 0, mGlass, seg=24, bevel=0)
    n0 = len(PARTS)
    ps.cyl(0.095, 0.095, 0.008, x, 0.5, 0, M('beans', '#4a2f22', 0.7), seg=24, bevel=0)
    ps.cyl(0.1, 0.1, 0.05, x, 0.035, 0, M('coffee', '#3a2216', 0.3), seg=24, bevel=0)
    tag(n0, 'day_')
# 小菜梯：只送甜點，不送廚餘（擁有者 2026-12-27）；左邊是牛奶冰箱
R.box(0.92, 0.94, 0.06, 2.1, 0.83, -4.185, dBlack, bevel=0.01)
R.box(0.78, 0.39, 0.03, 2.1, 0.9, -4.15, dWhite, bevel=0.004)
R.box(0.78, 0.39, 0.03, 2.1, 1.31, -4.15, dWhite, bevel=0.004)
R.box(0.05, 0.1, 0.02, 2.62, 1.25, -4.17, dBlack, bevel=0.003)
fridge(R.at(1.05, 0, -3.83), 0.78, 0.7)                                            # 後排右：牛奶冰箱（寬 0.78、中心 x=1.05）
sink(R.at(5.125, 0, -3.96), 0.75, 0.44)                                            # 洗碗後場後牆專用洗手台
# 左區：ㄇ字型商品區（x -7.6～-3.4、z -4.2～-0.95，正面朝大門敞開、中間淨空）
G.bread_wall(R.at(-6.5, 0, -3.9), 2.0, 0.5)                                        # 後排左：麵包牆（x -7.5～-5.5）
G.cake_wall(R.at(-4.5, 0, -3.9), 2.0, 0.5)                                         # 後排右：餅乾伴手禮牆（x -5.5～-3.5，與麵包牆無縫相接）
G.coffee_shelf(R.at(-7.275, 0, -2.3, PI / 2), 2.7, 0.45, CAB)                      # 左排靠側窗矮架（x -7.5～-7.05、z -3.65～-0.95，面向 +x）
G.gift_shelf(R.at(-3.65, 0, -2.3, -PI / 2), 2.7, 0.5, CAB)                         # 右排靠走道矮架（x -3.9～-3.4、z -3.65～-0.95，面向 -x，背面齊平 x=-3.4）

# ── 座位 18 席：左右對稱各長椅三桌（各 6 席）、正面兩側靠窗吧台各 3 席 ──
zs = (0.25, 1.5, 2.75)
for s in (-1, 1):
    a, b = zs[0] - 0.6, zs[-1] + 0.6
    R.box(0.55, 0.42, b - a, s * 7.275, 0, (a + b) / 2, mWhite, bevel=0.02)
    n = len(zs)
    for i in range(n):
        w = (b - a) / n
        R.box(0.5, 0.09, w - 0.04, s * 7.275, 0.42, a + (i + 0.5) * w, (mWhite, mPink, mCyan)[i], bevel=0.035, seg=3)
    for z in zs:
        table(R, s * 6.2, z)
        chair(R, s * 5.45, z, s * PI / 2)
    R.box(2.8, 0.05, 0.5, s * 3.3, 1.0, 3.7, mDark, bevel=0.012)                    # 靠窗吧台
    for x in (1.98, 4.62):
        R.box(0.05, 1.0, 0.44, s * x, 0, 3.7, mBlack, bevel=0.006)
    for x in (2.4, 3.3, 4.2):
        stool(R, s * x, 3.1)

# ── 門口：花台，左右對稱 ─────────────────────────
for s in (-1, 1):
    R.box(4.1, 0.42, 0.5, s * 5.25, 0, 4.95, mWhite, bevel=0.03)
    R.box(3.98, 0.03, 0.38, s * 5.25, 0.4, 4.95, mSoil, bevel=0)
    R.box(3.94, 0.42, 0.35, s * 5.25, 0.4, 4.95, mGreen, bevel=0.09, seg=4)      # 修成長方形的樹籬

# ── 無障礙洗手間：迴轉直徑 1.5 公尺；馬桶兩側扶手和求助鈴、小便斗、洗手台要鏡子、尿布台 ──
restroom1(R)
# ── 收貨出貨、廚餘 ──
rack(R.at(1.86, 0, -8.7, PI / 2), 2.0, 0.4)                                        # 收納架：訂貨的箱子放架上，不放地上
sc = R.at(4.73, 0, -8.9, -PI / 2)                                               # 點貨台和磅秤
bench(sc, 1.4, 0.65)
sc.box(0.5, 0.06, 0.45, -0.3, 0.9, 0, mSteel, bevel=0.01)
sc.box(0.2, 0.16, 0.03, -0.3, 1.0, -0.24, mBlack, bevel=0.006)
sc.box(0.26, 0.018, 0.36, 0.35, 0.9, 0.02, mBlack, bevel=0.004)
tr = R.at(4.73, 0, -7.62)                                                      # 推車
tr.box(0.6, 0.04, 0.66, 0, 0.16, 0, mSteel, bevel=0.01)
tr.box(0.6, 0.04, 0.66, 0, 0.62, 0, mSteel, bevel=0.01)
for sx in (-1, 1):
    for sz in (-1, 1):
        tr.cyl(0.05, 0.05, 0.03, sx * 0.24, 0.05, sz * 0.27, mBlack, seg=16, rz=PI / 2)
        tr.box(0.03, 0.82 if sz < 0 else 0.6, 0.03, sx * 0.28, 0.1, sz * 0.31, mBlack, bevel=0)
tr.box(0.59, 0.03, 0.03, 0, 0.9, -0.31, mBlack, bevel=0.008)
bench(R.at(3.07, 0, -4.88), 0.75, 0.85)                                         # 打包桌
sink(R.at(5.65, 0, -8.65, PI / 2), 1.3, 0.6)
fridge(R.at(7.2, 0, -8.9, -PI / 2), 1.2, 0.7)
mBin = (mBlack, mCyan, M('bin_pink', '#f5b8c9', 0.5))
for i in range(3):                                                             # 一般、回收、廚餘三個有蓋的桶
    z = -7.69 + i * 0.72
    R.box(0.56, 0.74, 0.58, 7.27, 0.06, z, mWhite, bevel=0.04, seg=3)
    R.box(0.58, 0.08, 0.6, 7.27, 0.8, z, mBin[i], bevel=0.03, seg=3)
    R.box(0.02, 0.05, 0.3, 6.985, 0.68, z, mBlack, bevel=0.004)
R.box(0.5, 1.8, 0.45, -3.35, 0, -6.83, mDark, bevel=0.012)                       # 清潔工具櫃
for x, z, ry in ((-1.88, -2.18, PI / 2), (1.72, -5.55, PI / 2), (7.2, -4.08, 0)):   # 左滅火器掛在櫃檯左矮牆內側（收銀與手沖矮櫃之間），不佔左走道 1.3 公尺淨寬
    extinguisher(R.at(x, 0, z, ry))
for x in (-5.0, 4.9):                                                      # 緊急照明燈
    lamp(R.at(x, 3.0, -4.12))
bake_and_export('Cafe', OUT, RES, SAMPLES, wall_z=-40)
OPT['warp'] = None

# ══ 送貨車 ═══════════════════════════════════
reset()
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
# 黑白配色（擁有者 2026-12-25）：白色貨箱、黑色車頭；自己畫的造型，不照任何一款車
mGlassV, mTail = M('van_glass', '#8d99a3', 0.15), M('van_tail', '#c8443c', 0.5)
V = ROOT
V.box(3.0, 1.5, 1.5, -0.45, 0.42, 0, mWhite, bevel=0.08, seg=4)          # 貨箱
V.box(1.15, 1.05, 1.42, 1.55, 0.42, 0, mBlack, bevel=0.12, seg=4)         # 車頭
V.box(0.04, 0.46, 1.16, 2.115, 0.92, 0, mGlassV, bevel=0.02)              # 前擋
for sz in (-1, 1):
    V.box(0.62, 0.42, 0.02, 1.6, 0.94, sz * 0.712, mGlassV, bevel=0.01)
    V.box(0.05, 0.12, 0.24, 2.12, 0.6, sz * 0.48, mLed, bevel=0.01)
    V.box(0.05, 0.16, 0.12, -1.95, 0.6, sz * 0.62, mTail, bevel=0.01)
    V.box(3.02, 0.12, 0.02, -0.45, 0.62, sz * 0.75, mBlack, bevel=0.004)
    for x in (1.45, -1.2):
        V.cyl(0.34, 0.34, 0.22, x, 0.34 - 0.11, sz * 0.66, mBlack, seg=36, bevel=0.03, rx=PI / 2)
        V.cyl(0.17, 0.17, 0.02, x, 0.34 - 0.01, sz * 0.778, mSteel, seg=28, bevel=0.004, rx=PI / 2)
V.box(4.0, 0.14, 1.36, 0.1, 0.3, 0, mBlack, bevel=0.03)
bake_and_export('Van', OUT, 1024, SAMPLES, wall_z=-40)

# 街上的車和公司車在 car.py

# ══ 路樹 ═════════════════════════════════════
reset()
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
ROOT.box(0.95, 0.06, 0.95, 0, 0, 0, mCurb, bevel=0.015)
ROOT.box(0.78, 0.02, 0.78, 0, 0.055, 0, mSoil, bevel=0)
ROOT.cyl(0.07, 0.1, 1.5, 0, 0.06, 0, mTrunk, seg=16)
ROOT.ball(0.8, 0, 2.15, 0, mGreen, seg=28)
ROOT.ball(0.58, 0.42, 2.6, 0.2, mGreen2, seg=24)
ROOT.ball(0.55, -0.42, 2.55, -0.12, mGreen, seg=24)
ROOT.ball(0.45, 0.02, 2.98, 0.02, mGreen2, seg=24)
bake_and_export('Tree', OUT, 512, SAMPLES, wall_z=-40)
