# 咖啡廳首頁 lab/cafe（擁有者 2026-12-25：官網一打開就是一家咖啡廳，從斜上方看的立體小世界）
#   只擺有在賣的磅蛋糕；沒有客人、沒有店址（線上咖啡廳，沒有實體門市）。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/cafe.py -- lab/cafe/models 3072 128
# 輸出 cafe／van／tree 三組 .glb ＋ -ao.png（用 Pillow 轉灰階 webp 後刪 png）。
# 網頁會動、會點的位置要對齊 lab/cafe/scene.js 開頭的 SPOT。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
mWall = M('wall', '#fbfbfa', 0.8)
mWhite = M('white', '#f4f4f2', 0.4)
mFloor = M('floor', '#e3cba6', 0.6)
mFloor2 = M('floor2', '#dcc199', 0.6)
mOak = M('oak', '#c99f6c', 0.55)
mOakD = M('oak_dark', '#a97a4a', 0.55)
mBlack = M('black', '#1d1d1f', 0.45)
mSteel = M('steel', '#c9cdd3', 0.25, 0.9)
mCyan = M('cyan', '#3ccfd3', 0.5)
mPink = M('pink', '#ff7eb3', 0.5)
mStone = M('stone', '#ffffff', 0.25)
mGlass = M('glass', '#dff3f6', 0.05, 0.0, alpha=0.2)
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
    c.box(0.2, 0.13, 0.42, 0, 0, 0, a, bevel=0.03, seg=3)
    c.cyl(0.1, 0.1, 0.41, 0, 0.125 - 0.205, 0, a, seg=24, bevel=0.02, rx=PI / 2)
    c.box(0.03, 0.02, 0.3, 0, 0.218, 0, b, bevel=0.008)


def plant(F, x, z, s=1.0, tall=False):
    c = F.at(x, 0, z, 0, s)
    c.cyl(0.24, 0.18, 0.42, 0, 0, 0, mPot, bevel=0.015)
    c.cyl(0.21, 0.21, 0.02, 0, 0.412, 0, mSoil, bevel=0)
    if tall:
        c.cyl(0.025, 0.035, 1.0, 0, 0.4, 0, mOakD, seg=12)
    h = 1.45 if tall else 0.68
    c.ball(0.34, 0, h, 0, mGreen, seg=20)
    c.ball(0.25, 0.2, h + 0.2, 0.08, mGreen2, seg=18)
    c.ball(0.24, -0.2, h + 0.16, -0.06, mGreen, seg=18)


def chair(F, x, z, ry):
    c = F.at(x, 0, z, ry)
    c.box(0.44, 0.05, 0.44, 0, 0.44, 0, mOak, bevel=0.02)
    for sx in (-0.18, 0.18):
        for sz in (-0.18, 0.18):
            c.cyl(0.016, 0.014, 0.44, sx, 0, sz, mBlack, seg=10, bevel=0)
        c.cyl(0.016, 0.016, 0.44, sx, 0.46, -0.2, mBlack, seg=10, bevel=0)
    c.box(0.44, 0.2, 0.04, 0, 0.74, -0.2, mOak, bevel=0.015)


def table(F, x, z):
    c = F.at(x, 0, z)
    c.cyl(0.28, 0.3, 0.03, 0, 0, 0, mBlack)
    c.cyl(0.03, 0.03, 0.7, 0, 0.03, 0, mBlack, seg=16)
    c.cyl(0.46, 0.46, 0.04, 0, 0.72, 0, mStone, seg=48, bevel=0.012)


# ── 地板：木板一條一條 ─────────────────────────
ROOT.box(12.3, 0.1, 8.3, 0, 0, 0, mWhite, bevel=0.03)
for i in range(16):
    ROOT.box(0.745, 0.02, 8.0, -5.625 + i * 0.75, 0.1, 0, mFloor if i % 2 else mFloor2, bevel=0.004)

# ── 後牆、左牆（右邊和前面打開，看得到店裡）──────────
R.box(12.2, 3.5, 0.18, 0, 0, -4.05, mWall, bevel=0.02)
R.box(12.24, 0.06, 0.24, 0, 3.5, -4.05, mBlack, bevel=0.01)
# 左牆兩扇大窗
R.box(0.18, 0.5, 8.1, -6.05, 0, 0, mWall, bevel=0.02)
R.box(0.18, 0.45, 8.1, -6.05, 3.05, 0, mWall, bevel=0.02)
for z, w in ((-3.75, 0.7), (0, 0.6), (3.8, 0.5)):
    R.box(0.18, 2.6, w, -6.05, 0.48, z, mWall, bevel=0.01)
R.box(0.24, 0.06, 8.14, -6.05, 3.5, 0, mBlack, bevel=0.01)
for z0 in (-1.85, 1.925):
    w = 3.1 if z0 < 0 else 3.25
    R.box(0.03, 2.55, w, -6.05, 0.5, z0, mWindow, bevel=0)
    for k in (-0.5, 0, 0.5):
        R.box(0.08, 2.55, 0.05, -6.05, 0.5, z0 + k * (w - 0.05), mBlack, bevel=0.006)
    for y in (0.5, 1.9, 3.0):
        R.box(0.08, 0.05, w, -6.05, y, z0, mBlack, bevel=0.006)
# 左窗邊長椅
R.box(0.55, 0.42, 5.6, -5.6, 0, 0.6, mOak, bevel=0.02)
for i in range(4):
    R.box(0.5, 0.09, 1.34, -5.6, 0.42, -1.45 + i * 1.38, mWhite if i % 2 else mCyan, bevel=0.035, seg=3)

# ── 後牆木格柵＋層架（櫃台後面）────────────────────
for k in range(46):
    R.box(0.075, 3.3, 0.05, -0.45 + k * 0.135, 0.1, -3.94, mOak, bevel=0.006)
R.box(6.4, 0.9, 0.62, 2.6, 0, -3.6, mWhite, bevel=0.02)                  # 後工作台
R.box(6.44, 0.05, 0.66, 2.6, 0.9, -3.6, mStone, bevel=0.012)
for k in range(5):
    R.box(1.24, 0.76, 0.015, 0.04 + k * 1.28, 0.07, -3.285, mWhite, bevel=0.006)
    R.box(0.4, 0.02, 0.025, 0.04 + k * 1.28, 0.72, -3.27, mBlack, bevel=0.004)

# 烤箱（後右）
ov = R.at(5.0, 0.95, -3.62)
ov.box(1.15, 0.85, 0.6, 0, 0, 0, mBlack, bevel=0.03)
ov.box(0.8, 0.52, 0.02, -0.12, 0.15, 0.305, M('oven_glow', '#ffb766', 0.4, emit='#ff9d3c', emit_strength=0.9), bevel=0.01)
ov.box(0.8, 0.025, 0.04, -0.12, 0.72, 0.33, mSteel, bevel=0.008)
for k in range(3):
    ov.cyl(0.035, 0.035, 0.03, 0.44, 0.2 + k * 0.17, 0.31, mSteel, seg=20, rx=PI / 2)
# 攪拌機
mx = R.at(3.75, 0.95, -3.6)
mx.box(0.34, 0.06, 0.46, 0, 0, 0, mPink, bevel=0.025)
mx.box(0.16, 0.42, 0.14, 0, 0.05, -0.15, mPink, bevel=0.04, seg=3)
mx.box(0.2, 0.18, 0.46, 0, 0.42, 0.02, mPink, bevel=0.07, seg=4)
mx.cyl(0.15, 0.1, 0.2, 0, 0.07, 0.08, mSteel, bevel=0.006)
# 咖啡機（擺設）
em = R.at(0.5, 0.95, -3.58)
em.box(1.05, 0.5, 0.5, 0, 0.06, 0, mWhite, bevel=0.04, seg=3)
em.box(1.07, 0.05, 0.54, 0, 0.55, 0, mBlack, bevel=0.012)
em.box(0.86, 0.2, 0.02, 0, 0.1, 0.25, mBlack, bevel=0.008)
for sx in (-0.24, 0.24):
    em.cyl(0.05, 0.05, 0.06, sx, 0.34, 0.27, mSteel, seg=20)
    em.box(0.035, 0.03, 0.17, sx, 0.34, 0.36, mBlack, bevel=0.01)
for k in range(5):
    em.cyl(0.05, 0.04, 0.07, -0.38 + k * 0.19, 0.6, 0, mCer, seg=20)
gr = R.at(1.4, 0.95, -3.6)
gr.box(0.24, 0.36, 0.32, 0, 0, 0, mBlack, bevel=0.03)
gr.cyl(0.14, 0.07, 0.22, 0, 0.37, 0, mGlass, bevel=0)
# 牆上層架：白杯子、罐子、小植物
for y in (1.75, 2.3):
    R.box(2.0, 0.045, 0.3, 0.75, y, -3.78, mBlack, bevel=0.008)
for k in range(8):
    R.cyl(0.06, 0.045, 0.09, -0.08 + k * 0.17, 1.795, -3.78, mCer, seg=20)
for k in range(4):
    R.cyl(0.075, 0.075, 0.2, 0.0 + k * 0.24, 2.345, -3.78, [mCyan, mWhite, mPink, mWhite][k], seg=24)
R.cyl(0.08, 0.06, 0.12, 1.45, 2.345, -3.78, mPot)
R.ball(0.13, 1.45, 2.56, -3.78, mGreen, seg=16)

# ── 前櫃台：玻璃蛋糕櫃＋收銀台 ──────────────────────
CZ = -1.15
R.box(5.9, 0.92, 0.75, 2.35, 0, CZ, mWhite, bevel=0.03)
for k in range(58):
    R.box(0.05, 0.8, 0.03, -0.55 + k * 0.1015, 0.05, CZ + 0.385, mOak, bevel=0.005)
R.box(6.0, 0.06, 0.86, 2.35, 0.92, CZ, mStone, bevel=0.018)
R.box(5.9, 0.025, 0.03, 2.35, 0.885, CZ + 0.4, mLed, bevel=0)
# 玻璃櫃：兩層，三種口味各一區
GX, GW = 1.35, 3.5
g = R.at(GX, 0.98, CZ)
g.box(GW, 0.03, 0.66, 0, 0, 0, mWhite, bevel=0.006)
g.box(GW - 0.06, 0.018, 0.5, 0, 0.44, -0.05, mGlass, bevel=0)
g.box(GW, 0.035, 0.68, 0, 0.86, 0, mBlack, bevel=0.008)
g.box(GW - 0.1, 0.012, 0.04, 0, 0.845, 0.2, mLed, bevel=0)
for sx in (-1, 1):
    for sz in (-1, 1):
        g.box(0.025, 0.84, 0.025, sx * (GW / 2 - 0.015), 0.02, sz * 0.32, mBlack, bevel=0.004)
g.box(GW - 0.04, 0.83, 0.012, 0, 0.03, 0.325, mGlass, bevel=0)
for sx in (-1, 1):
    g.box(0.012, 0.83, 0.62, sx * (GW / 2 - 0.012), 0.03, 0, mGlass, bevel=0)
for i, kind in enumerate(('plain', 'choco', 'lemon')):
    x0 = -1.12 + i * 1.12
    g.box(1.0, 0.015, 0.5, x0, 0.03, 0, mStone, bevel=0.005)
    for k in range(3):
        cake(g, x0 - 0.31 + k * 0.31, 0.045, 0.02, kind, 1.0)
        cake(g, x0 - 0.31 + k * 0.31, 0.458, -0.05, kind, 1.0)
# 收銀台：平板＋提袋
c = R.at(4.35, 0.98, CZ)
c.box(0.3, 0.02, 0.24, 0, 0, 0, mBlack, bevel=0.008)
c.box(0.05, 0.2, 0.04, 0, 0.02, 0.02, mBlack, bevel=0.008)
c.box(0.52, 0.36, 0.025, 0, 0.17, 0, mBlack, bevel=0.012, rx=-0.25)
b = R.at(4.95, 0.98, CZ + 0.02, -0.2)
b.box(0.38, 0.42, 0.2, 0, 0, 0, mCyan, bevel=0.012)
for sz in (-0.06, 0.06):
    b.tube([(-0.1, 0.41, sz), (-0.09, 0.56, sz), (0.09, 0.56, sz), (0.1, 0.41, sz)], 0.01, mBlack)

# ── 公告板（後牆左邊，字由網頁畫）────────────────────
R.box(2.5, 1.62, 0.06, -3.4, 1.05, -3.93, mBlack, bevel=0.02)
R.box(1.6, 0.05, 0.3, -3.4, 0.72, -3.82, mOak, bevel=0.012)
R.cyl(0.07, 0.05, 0.1, -2.85, 0.77, -3.82, mPot)
R.ball(0.12, -2.85, 0.95, -3.82, mGreen2, seg=16)

# ── 座位區 ─────────────────────────────────
for x, z in ((-3.9, -1.7), (-3.9, 0.9), (-1.4, 2.0)):
    table(R, x, z)
    R.cyl(0.11, 0.11, 0.012, x + 0.1, 0.76, z, mCer, seg=28)
    R.cyl(0.055, 0.04, 0.075, x + 0.1, 0.77, z, mCer, seg=22)
chair(R, -3.05, -1.7, -PI / 2)
chair(R, -3.05, 0.9, -PI / 2)
chair(R, -2.3, 2.0, PI / 2)
chair(R, -0.5, 2.0, -PI / 2)
# 地毯
R.cyl(1.45, 1.45, 0.015, -1.4, 0.0, 2.0, M('rug', '#d7f3f4', 0.95), seg=64, bevel=0.004)
# 前面展示桌：三種口味各一條
d = R.at(2.6, 0, 1.75)
for sx in (-1.0, 1.0):
    for sz in (-0.4, 0.4):
        d.box(0.05, 0.74, 0.05, sx, 0, sz, mBlack, bevel=0.008)
d.box(2.3, 0.06, 1.0, 0, 0.74, 0, mOak, bevel=0.02)
for i, kind in enumerate(('plain', 'choco', 'lemon')):
    x0 = -0.72 + i * 0.72
    d.cyl(0.05, 0.12, 0.13, x0, 0.8, 0, mCer, seg=28)
    d.cyl(0.31, 0.31, 0.025, x0, 0.93, 0, mCer, seg=48, bevel=0.008)
    cake(d, x0, 0.955, 0, kind, 1.15, 0.5)
plant(R, -5.45, -3.4, 1.0, True)
plant(R, -1.5, -3.45, 0.9, True)
plant(R, 5.55, 3.5, 1.1)

# ── 黑色鋼架＋吊燈 ──────────────────────────────
# 前面和右邊的橫梁會擋住店裡，不做；只留櫃台上面這根
R.box(5.6, 0.06, 0.06, 2.35, 3.4, -1.15, mBlack, bevel=0.008)


def lamp(x, z, m, h=0.95):
    R.cyl(0.008, 0.008, h, x, 3.5 - h, z, mBlack, seg=8, bevel=0)
    R.cyl(0.05, 0.24, 0.2, x, 3.5 - h - 0.2, z, m, seg=36, bevel=0.006)
    R.ball(0.09, x, 3.5 - h - 0.2, z, mLed, seg=16)


for x in (0.2, 1.35, 2.5):
    lamp(x, CZ, mBlack, 0.55)
lamp(4.4, CZ, mPink, 0.55)

# ── 門口：地墊、花台、馬路 ─────────────────────────
ROOT.box(2.0, 0.02, 0.9, 0.5, 0.0, 4.85, mBlack, bevel=0.008)
for x0, w in ((-3.9, 4.0), (3.9, 3.2)):
    ROOT.box(w, 0.42, 0.55, x0, 0, 4.7, mWhite, bevel=0.03)
    ROOT.box(w - 0.12, 0.03, 0.43, x0, 0.4, 4.7, mSoil, bevel=0)
    n = int(w / 0.36)
    for k in range(n):
        ROOT.ball(0.24, x0 - w / 2 + 0.24 + k * (w - 0.48) / (n - 1), 0.54, 4.7 + 0.04 * (-1) ** k, mGreen if k % 2 else mGreen2, sy=0.85, seg=14)
bake_and_export('Cafe', OUT, RES, SAMPLES, wall_z=-40)

# ══ 送貨車 ═══════════════════════════════════
reset()
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
V = ROOT
V.box(3.0, 1.5, 1.5, -0.45, 0.42, 0, mStone, bevel=0.08, seg=4)          # 貨箱
V.box(1.15, 1.05, 1.42, 1.55, 0.42, 0, mCyan, bevel=0.12, seg=4)         # 車頭
V.box(0.04, 0.46, 1.16, 2.115, 0.92, 0, mBlack, bevel=0.02)              # 前擋
for sz in (-1, 1):
    V.box(0.62, 0.42, 0.02, 1.6, 0.94, sz * 0.712, mBlack, bevel=0.01)
    V.box(0.05, 0.12, 0.24, 2.12, 0.6, sz * 0.48, mLed, bevel=0.01)
    V.box(0.05, 0.16, 0.12, -1.95, 0.6, sz * 0.62, mPink, bevel=0.01)
    V.box(3.02, 0.12, 0.02, -0.45, 0.62, sz * 0.75, mPink, bevel=0.004)
    for x in (1.45, -1.2):
        V.cyl(0.34, 0.34, 0.22, x, 0.34 - 0.11, sz * 0.66, mBlack, seg=36, bevel=0.03, rx=PI / 2)
        V.cyl(0.17, 0.17, 0.02, x, 0.34 - 0.01, sz * 0.778, mSteel, seg=28, bevel=0.004, rx=PI / 2)
V.box(4.0, 0.14, 1.36, 0.1, 0.3, 0, mBlack, bevel=0.03)
bake_and_export('Van', OUT, 1024, SAMPLES, wall_z=-40)

# ══ 路樹 ═════════════════════════════════════
reset()
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
ROOT.box(0.95, 0.06, 0.95, 0, 0, 0, mCurb, bevel=0.015)
ROOT.box(0.78, 0.02, 0.78, 0, 0.055, 0, mSoil, bevel=0)
ROOT.cyl(0.07, 0.1, 1.5, 0, 0.06, 0, mOakD, seg=16)
ROOT.ball(0.8, 0, 2.15, 0, mGreen, seg=28)
ROOT.ball(0.58, 0.42, 2.6, 0.2, mGreen2, seg=24)
ROOT.ball(0.55, -0.42, 2.55, -0.12, mGreen, seg=24)
ROOT.ball(0.45, 0.02, 2.98, 0.02, mGreen2, seg=24)
bake_and_export('Tree', OUT, 512, SAMPLES, wall_z=-40)
