# 咖啡廳二樓辦公室（擁有者 2026-12-25）。四個座位：配方、盲測、出貨、客服；人物由網頁畫（cafe/scene.js 的 staff）。
#   靈感：斜上方看的辦公室、點人看他在做什麼。只學概念，模型全部自己畫。
# 用法（輸出 office.glb＋office-ao.png，再用 Pillow 轉灰階 webp 後刪 png）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/office.py -- cafe/models 2048 64
# 位置要對齊 cafe/scene.js 的 SPOT（二樓地板高度 4.12）。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
mWall = M('wall', '#fbfbfa', 0.8)
mWhite = M('white', '#f4f4f2', 0.4)
mFloor = M('floor', '#dfe1e6', 0.7)
mFloor2 = M('floor2', '#e8eaee', 0.7)
mOak = M('oak', '#c99f6c', 0.55)
mOakD = M('oak_dark', '#a97a4a', 0.55)
mBlack = M('black', '#1d1d1f', 0.45)
mSteel = M('steel', '#c9cdd3', 0.25, 0.9)
mCyan = M('cyan', '#3ccfd3', 0.5)
mPink = M('pink', '#ff7eb3', 0.5)
mStone = M('stone', '#ffffff', 0.25)
mWindow = M('window', '#bfe9ee', 0.08, 0.0, alpha=0.32)
mGlassD = M('glass_dark', '#4d6a74', 0.15)
mGreen = M('green', '#5f9a63', 0.8)
mGreen2 = M('green2', '#7db57c', 0.8)
mPot = M('pot', '#f1efea', 0.7)
mSoil = M('soil', '#5a4636', 0.9)
mCer = M('ceramic', '#ffffff', 0.2)
mBox = M('carton', '#d9b17c', 0.85)
mRugC = M('rug_cyan', '#bfeef0', 0.95)
mRugP = M('rug_pink', '#ffd3e4', 0.95)
mRugW = M('rug_wood', '#ecd9ba', 0.95)
mRugG = M('rug_grey', '#fafafa', 0.95)
mScreen = M('screen', '#d5f6f7', 0.4, emit='#aef0f2', emit_strength=0.6)
CAKES = [(M('cake_plain', '#d68a3c', 0.6), M('cut_plain', '#ffdc83', 0.7)),
         (M('cake_choco', '#5a3423', 0.6), M('cut_choco', '#a26e4c', 0.7)),
         (M('cake_lemon', '#efc43f', 0.6), M('cut_lemon', '#fff0a0', 0.7))]

# ── 一樓外牆（實心、簡單，只讓人看出這裡是樓上）────────────────
ROOT.box(12.3, 0.1, 8.3, 0, 0, 0, mWhite, bevel=0.03)
ROOT.box(12.1, 3.95, 8.1, 0, 0.05, 0, mWall, bevel=0.03)
for x, w in ((-3.9, 3.6), (3.9, 3.6)):                     # 正面兩扇大窗
    ROOT.box(w, 2.5, 0.06, x, 0.55, 4.05, mGlassD, bevel=0.01)
    for k in (-0.5, 0, 0.5):
        ROOT.box(0.06, 2.5, 0.1, x + k * (w - 0.06), 0.55, 4.06, mBlack, bevel=0.006)
    for y in (0.55, 3.0):
        ROOT.box(w, 0.06, 0.1, x, y, 4.06, mBlack, bevel=0.006)
ROOT.box(2.2, 2.75, 0.06, 0, 0.1, 4.05, mGlassD, bevel=0.01)     # 門
for x in (-1.1, 0, 1.1):
    ROOT.box(0.07, 2.8, 0.1, x, 0.1, 4.06, mBlack, bevel=0.006)
for k in range(24):                                        # 遮陽棚，青白相間
    ROOT.box(0.5, 0.05, 0.95, -5.75 + k * 0.5, 3.2, 4.45, mCyan if k % 2 else mWhite, bevel=0.008, rx=0.3)
for z, w in ((-2.0, 3.0), (2.0, 3.0)):                     # 右側兩扇窗
    ROOT.box(0.06, 2.0, w, 6.05, 0.95, z, mGlassD, bevel=0.01)
    for k in (-0.5, 0, 0.5):
        ROOT.box(0.1, 2.0, 0.06, 6.06, 0.95, z + k * (w - 0.06), mBlack, bevel=0.006)
ROOT.box(12.36, 0.12, 8.36, 0, 4.0, 0, mBlack, bevel=0.02)       # 樓板

# ── 二樓 ─────────────────────────────────
R = ROOT.at(0, 4.12, 0)
for i in range(12):
    for j in range(8):
        R.box(0.99, 0.02, 0.99, -5.5 + i, 0, -3.5 + j, mFloor if (i + j) % 2 else mFloor2, bevel=0.004)
R = ROOT.at(0, 4.14, 0)
R.box(12.2, 3.2, 0.18, 0, 0, -4.05, mWall, bevel=0.02)
R.box(12.24, 0.06, 0.24, 0, 3.2, -4.05, mBlack, bevel=0.01)
R.box(0.18, 0.7, 8.1, -6.05, 0, 0, mWall, bevel=0.02)
R.box(0.18, 0.45, 8.1, -6.05, 2.75, 0, mWall, bevel=0.02)
for z, w in ((-3.75, 0.7), (0, 0.6), (3.8, 0.5)):
    R.box(0.18, 2.1, w, -6.05, 0.68, z, mWall, bevel=0.01)
R.box(0.24, 0.06, 8.14, -6.05, 3.2, 0, mBlack, bevel=0.01)
for z0, w in ((-1.85, 3.1), (1.925, 3.25)):
    R.box(0.03, 2.05, w, -6.05, 0.7, z0, mWindow, bevel=0)
    for k in (-0.5, 0, 0.5):
        R.box(0.08, 2.05, 0.05, -6.05, 0.7, z0 + k * (w - 0.05), mBlack, bevel=0.006)
    for y in (0.7, 2.7):
        R.box(0.08, 0.05, w, -6.05, y, z0, mBlack, bevel=0.006)


def rug(x, z, w, d, m):
    R.box(w, 0.015, d, x, 0.0, z, m, bevel=0.006)


def desk(F, w, d, h=0.76, top=mOak):
    F.box(w, 0.06, d, 0, h - 0.06, 0, top, bevel=0.015)
    for sx in (-1, 1):
        for sz in (-1, 1):
            F.box(0.05, h - 0.06, 0.05, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08), mBlack, bevel=0.006)


def laptop(F, x, y, z, ry=0):
    c = F.at(x, y, z, ry)
    c.box(0.42, 0.02, 0.3, 0, 0, 0, mSteel, bevel=0.006)
    c.box(0.42, 0.28, 0.02, 0, 0.02, 0.15, mBlack, bevel=0.006, rx=0.2)
    c.box(0.37, 0.23, 0.005, 0, 0.045, 0.137, mScreen, bevel=0, rx=0.2)


def cake(F, x, y, z, kind, s=1.0, ry=0):
    a, b = CAKES[kind]
    c = F.at(x, y, z, ry, s)
    c.box(0.2, 0.13, 0.42, 0, 0, 0, a, bevel=0.03, seg=3)
    c.cyl(0.1, 0.1, 0.41, 0, 0.125 - 0.205, 0, a, seg=20, bevel=0.02, rx=PI / 2)
    c.box(0.03, 0.02, 0.3, 0, 0.218, 0, b, bevel=0.008)


def carton(F, x, y, z, s=1.0, ry=0):
    c = F.at(x, y, z, ry, s)
    c.box(0.6, 0.34, 0.36, 0, 0, 0, mBox, bevel=0.012)
    c.box(0.62, 0.345, 0.07, 0, 0, 0, mCyan, bevel=0.004)


def plant(x, z, s=1.0):
    c = R.at(x, 0, z, 0, s)
    c.cyl(0.24, 0.18, 0.42, 0, 0, 0, mPot, bevel=0.015)
    c.cyl(0.21, 0.21, 0.02, 0, 0.412, 0, mSoil, bevel=0)
    c.cyl(0.025, 0.035, 1.0, 0, 0.4, 0, mOakD, seg=10)
    c.ball(0.34, 0, 1.45, 0, mGreen, seg=18)
    c.ball(0.25, 0.2, 1.65, 0.08, mGreen2, seg=16)


# 配方（後右）：站在工作台後面，磅秤、攪拌盆、筆記本
rug(3.1, -2.0, 5.2, 3.4, mRugC)
d = R.at(3.1, 0, -1.5)
desk(d, 3.2, 0.95, 0.9, mStone)
d.box(0.5, 0.08, 0.42, -0.35, 0.9, 0, mSteel, bevel=0.015)            # 磅秤
d.box(0.3, 0.05, 0.02, -0.35, 0.915, 0.215, mBlack, bevel=0.004)
d.cyl(0.24, 0.13, 0.2, -0.35, 0.98, 0, mCer, seg=36, bevel=0.01)      # 盆
d.cyl(0.21, 0.19, 0.02, -0.35, 1.14, 0, M('batter', '#ffe3a1', 0.6), seg=36, bevel=0)
d.box(0.44, 0.03, 0.32, 0.4, 0.9, 0.1, mPink, bevel=0.006, seg=2)     # 筆記本
d.box(0.4, 0.012, 0.28, 0.4, 0.932, 0.1, mStone, bevel=0.002)
for k, m in enumerate((mWhite, mCyan, mWhite)):                       # 粉袋
    d.box(0.26, 0.42, 0.18, -1.32 + k * 0.29, 0.9, -0.2, m, bevel=0.05, seg=3)
laptop(d, 1.2, 0.9, 0.02)
# 後牆書架：每一爐的紀錄本
s = R.at(4.7, 0, -3.72)
s.box(2.2, 0.05, 0.4, 0, 0.75, 0, mBlack, bevel=0.008)
s.box(2.2, 0.05, 0.4, 0, 0.15, 0, mBlack, bevel=0.008)
for x in (-1.08, 1.08):
    s.box(0.05, 0.95, 0.4, x, 0, 0, mBlack, bevel=0.008)
s.box(2.2, 0.05, 0.4, 0, 0.95 + 0.38, 0, mBlack, bevel=0.008)
for x in (-1.08, 1.08):
    s.box(0.05, 0.45, 0.4, x, 0.93, 0, mBlack, bevel=0.008)
for r in range(2):
    for k in range(13):
        s.box(0.12, 0.4 - (k * 7 % 3) * 0.03, 0.28, -0.92 + k * 0.152, 0.2 + r * 0.6, 0, [mCyan, mWhite, mPink, mWhite, mOak][(k + r * 2) % 5], bevel=0.01)

# 盲測（前右）：三盤蛋糕，盤子前只有號碼牌
rug(3.1, 1.9, 5.2, 3.2, mRugP)
t = R.at(3.1, 0, 2.05)
desk(t, 3.0, 0.95, 0.78, mOak)
for k in range(3):
    x = -0.9 + k * 0.9
    t.cyl(0.27, 0.27, 0.022, x, 0.78, -0.05, mCer, seg=36, bevel=0.006)
    cake(t, x, 0.8, -0.05, k, 0.95, 0.5)
    t.box(0.26, 0.2, 0.02, x, 0.78, 0.36, mStone, bevel=0.004, rx=-0.2)
    for j in range(k + 1):                                            # 用點數當號碼
        t.ball(0.022, x - 0.04 * k + j * 0.08, 0.88, 0.385, mBlack, seg=10)
t.box(0.3, 0.02, 0.4, 1.32, 0.78, -0.1, mCyan, bevel=0.004)           # 評分板

# 出貨（前左）：打包台、紙箱
rug(-3.0, 1.9, 5.2, 3.2, mRugW)
p = R.at(-2.9, 0, 2.05)
desk(p, 3.0, 0.95, 0.86, mOak)
carton(p, -0.95, 0.86, 0, 1.0, 0.1)
o = p.at(0.1, 0.86, 0.05)                                             # 打開的箱子，裡面一條蛋糕
o.box(0.62, 0.02, 0.4, 0, 0, 0, mBox, bevel=0.004)
for sz in (-1, 1):
    o.box(0.62, 0.24, 0.02, 0, 0, sz * 0.2, mBox, bevel=0.004)
for sx in (-1, 1):
    o.box(0.02, 0.24, 0.4, sx * 0.3, 0, 0, mBox, bevel=0.004)
cake(o, 0, 0.03, 0, 0, 1.0, PI / 2)
p.cyl(0.1, 0.1, 0.08, 0.85, 0.86, 0.1, mCyan, seg=28, rx=0)           # 膠帶
p.box(0.34, 0.24, 0.3, 1.2, 0.86, -0.15, mBlack, bevel=0.03)          # 標籤機
p.box(0.2, 0.012, 0.16, 1.2, 0.98, 0.05, mStone, bevel=0.002)
for x, y, z, r in ((-5.1, 0, 0.75, 0.1), (-5.1, 0.35, 0.78, -0.06), (-5.15, 0, 1.4, 0), (-4.45, 0, 0.65, 0.2)):
    carton(R, x, y, z, 1.0, r)

# 客服（後左）：電腦桌＋椅子，人坐著面向右邊
rug(-3.0, -2.0, 5.2, 3.4, mRugG)
c = R.at(-2.35, 0, -1.7, PI / 2)
desk(c, 2.2, 0.85, 0.76, mOak)
laptop(c, 0.05, 0.76, 0.02)
c.box(0.17, 0.02, 0.32, 0.55, 0.76, -0.1, mBlack, bevel=0.012)        # 手機
c.cyl(0.055, 0.045, 0.1, -0.5, 0.76, -0.1, mCer, seg=20)
c.box(0.06, 0.02, 0.06, 0.85, 0.76, 0.2, mBlack, bevel=0.004)
c.cyl(0.02, 0.02, 0.4, 0.85, 0.77, 0.2, mBlack, seg=12, bevel=0)      # 桌燈
c.cyl(0.05, 0.14, 0.12, 0.85, 1.15, 0.2, mPink, seg=28, bevel=0.004)
h = R.at(-3.3, 0, -1.7, PI / 2)
h.cyl(0.26, 0.28, 0.03, 0, 0, 0, mBlack, seg=28)
h.cyl(0.03, 0.03, 0.4, 0, 0.03, 0, mBlack, seg=12)
h.box(0.5, 0.07, 0.48, 0, 0.42, 0, mCyan, bevel=0.03, seg=3)
h.box(0.48, 0.42, 0.06, 0, 0.62, -0.26, mCyan, bevel=0.03, seg=3)

# 後牆：左邊白板、右邊黑板（字由網頁畫）
R.box(3.5, 1.6, 0.06, -3.2, 1.2, -3.93, mBlack, bevel=0.02)
R.box(3.5, 0.95, 0.06, 2.3, 1.85, -3.93, mBlack, bevel=0.02)
for x, z, k in ((-5.45, -3.4, 0.95), (0.05, -3.45, 1.0), (5.5, 3.4, 0.9), (0.05, 3.4, 0.75)):
    plant(x, z, k)
bake_and_export('Office', OUT, RES, SAMPLES, wall_z=-40)
