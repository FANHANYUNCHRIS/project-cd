# 咖啡廳首頁 lab/cafe（擁有者 2026-12-25：官網一打開就是一家咖啡廳，從斜上方看的立體小世界）
#   只擺有在賣的磅蛋糕；沒有店址（線上咖啡廳，沒有實體門市）。客人、店員由網頁畫（cafe/street.js）。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/cafe.py -- cafe/models 3072 128
# 輸出 cafe／van／tree／car 四組 .glb ＋ -ao.png（用 Pillow 轉灰階 webp 後刪 png）。
# 網頁會動、會點的位置要對齊 cafe/scene.js 開頭的 SPOT。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import glazing, SLAB, indoor, washroom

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
    c.box(0.2, 0.13, 0.42, 0, 0, 0, a, bevel=0.03, seg=3)
    c.cyl(0.1, 0.1, 0.41, 0, 0.125 - 0.205, 0, a, seg=24, bevel=0.02, rx=PI / 2)
    c.box(0.03, 0.02, 0.3, 0, 0.218, 0, b, bevel=0.008)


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


# ── 地板：一整片純白 ─────────────────────────
ROOT.box(12.7, 0.1, 8.5, 0, 0, -0.1, mWhite, bevel=0.03)
ROOT.box(12.0, 0.02, 8.0, 0, 0.1, 0, mFloor, bevel=0.004)

# ── 後牆、左牆（右邊和前面打開，看得到店裡）──────────
# 牆厚 40 公分（擁有者 2026-12-25：牆太薄、像空心）；室內那一面的位置不變，往外加厚
R.box(12.72, 3.5, 0.4, 0, 0, -4.16, mWall, bevel=0.02)
R.box(12.78, 0.06, 0.46, 0, 3.5, -4.16, mWhite, bevel=0.01)
# 左牆兩扇大窗
R.box(0.4, 0.15, 8.1, -6.16, 0, 0, mWall, bevel=0.02)
R.box(0.4, 0.3, 8.1, -6.16, 3.2, 0, mWall, bevel=0.02)
for z, w in ((-3.75, 0.7), (0, 0.6), (3.8, 0.5)):
    R.box(0.4, 3.1, w, -6.16, 0.12, z, mWall, bevel=0.01)
R.box(0.46, 0.06, 8.14, -6.16, 3.5, 0, mWhite, bevel=0.01)
for z0 in (-1.85, 1.925):
    w = 3.1 if z0 < 0 else 3.25
    R.box(0.03, 3.05, w, -6.16, 0.15, z0, mWindow, bevel=0)
    R.box(0.07, 3.05, 0.03, -6.16, 0.15, z0, mBlack, bevel=0.004)
# 左窗邊長椅
R.box(0.55, 0.42, 5.4, -5.6, 0, 1.2, mWhite, bevel=0.02)
for i in range(4):
    R.box(0.5, 0.09, 1.3, -5.6, 0.42, -0.81 + i * 1.34, [mCyan, mWhite, mPink, mWhite][i], bevel=0.035, seg=3)

# ── 櫃台後面（擁有者 2026-12-25）：白牆只掛一塊菜單板；檯面只放咖啡機、磨豆機、壓粉機、手沖器具 ──────
R.box(3.5, 1.24, 0.05, 0.1, 1.86, -3.93, mBlack, bevel=0.015)            # 菜單板（字由網頁畫）
R.box(5.64, 0.9, 0.68, 0.48, 0, -3.63, mWhite, bevel=0.02)
for w, d, x, z in ((4.86, 0.7, 0.07, -3.62), (0.3, 0.7, 3.17, -3.62), (0.54, 0.16, 2.75, -3.89), (0.54, 0.12, 2.75, -3.33)):   # 檯面留一個洞放水槽
    R.box(w, 0.05, d, x, 0.9, z, mStone, bevel=0.006)
for k in range(4):
    R.box(1.38, 0.76, 0.015, -1.635 + k * 1.41, 0.07, -3.285, mWhite, bevel=0.006)
    R.box(0.4, 0.02, 0.025, -1.635 + k * 1.41, 0.72, -3.27, mBlack, bevel=0.004)
em = R.at(-1.35, 0.95, -3.55)                                              # 咖啡機
em.box(1.05, 0.5, 0.5, 0, 0.06, 0, mWhite, bevel=0.04, seg=3)
em.box(1.07, 0.05, 0.54, 0, 0.55, 0, mBlack, bevel=0.012)
em.box(0.86, 0.2, 0.02, 0, 0.1, 0.25, mBlack, bevel=0.008)
for sx in (-0.24, 0.24):
    em.cyl(0.05, 0.05, 0.06, sx, 0.34, 0.27, mSteel, seg=20)
    em.box(0.035, 0.03, 0.17, sx, 0.34, 0.36, mBlack, bevel=0.01)
for k in range(5):
    em.cyl(0.05, 0.04, 0.07, -0.38 + k * 0.19, 0.6, 0, mCer, seg=20)
gr = R.at(-0.48, 0.95, -3.58)                                              # 磨豆機
gr.box(0.24, 0.38, 0.32, 0, 0, 0, mBlack, bevel=0.03)
gr.cyl(0.14, 0.07, 0.24, 0, 0.39, 0, mGlass, bevel=0)
gr.cyl(0.115, 0.07, 0.12, 0, 0.4, 0, M('beans', '#4a2f22', 0.7), seg=20, bevel=0)
gr.box(0.05, 0.03, 0.12, 0, 0.2, 0.2, mSteel, bevel=0.006)
tp = R.at(0.02, 0.95, -3.58)                                              # 壓粉機
tp.box(0.24, 0.04, 0.34, 0, 0, 0.02, mSteel, bevel=0.01)
tp.box(0.2, 0.46, 0.14, 0, 0.04, -0.08, mWhite, bevel=0.03, seg=3)
tp.box(0.2, 0.16, 0.3, 0, 0.36, 0.02, mWhite, bevel=0.035, seg=3)
tp.cyl(0.045, 0.045, 0.08, 0, 0.28, 0.08, mSteel, seg=20)
tp.cyl(0.062, 0.055, 0.05, 0, 0.12, 0.08, mSteel, seg=20)
tp.box(0.03, 0.025, 0.18, 0, 0.13, 0.22, mBlack, bevel=0.008)
tp.box(0.08, 0.03, 0.006, 0, 0.42, 0.172, mCyan, bevel=0)
ps = R.at(1.02, 0.95, -3.58)                                              # 手沖架：三組濾杯和玻璃壺
ps.box(1.2, 0.03, 0.3, 0, 0, 0, mBlack, bevel=0.008)
ps.box(1.2, 0.03, 0.2, 0, 0.36, 0, mBlack, bevel=0.008)
for sx in (-0.57, 0.57):
    ps.box(0.03, 0.36, 0.03, sx, 0.02, -0.06, mBlack, bevel=0.005)
for k, m in enumerate((mCer, mCyan, mCer)):
    x = -0.36 + k * 0.36
    ps.cyl(0.115, 0.04, 0.13, x, 0.385, 0, m, seg=28)
    ps.cyl(0.095, 0.095, 0.008, x, 0.5, 0, M('beans', '#4a2f22', 0.7), seg=24, bevel=0)
    ps.cyl(0.06, 0.11, 0.18, x, 0.03, 0, mGlass, seg=24, bevel=0)
    ps.cyl(0.1, 0.1, 0.05, x, 0.035, 0, M('coffee', '#3a2216', 0.3), seg=24, bevel=0)
kt = R.at(2.02, 0.95, -3.55)                                              # 細口壺和磅秤
kt.box(0.34, 0.035, 0.3, 0, 0, 0, mBlack, bevel=0.01)
kt.cyl(0.1, 0.135, 0.2, 0, 0.035, 0, mSteel, seg=28)
kt.cyl(0.03, 0.03, 0.05, 0, 0.235, 0, mBlack, seg=14)
kt.tube([(-0.11, 0.08, 0), (-0.2, 0.1, 0), (-0.19, 0.24, 0), (-0.27, 0.27, 0)], 0.013, mSteel)
kt.tube([(0.1, 0.21, 0), (0.22, 0.2, 0), (0.22, 0.09, 0), (0.12, 0.07, 0)], 0.014, mBlack)
for k in range(3):
    R.cyl(0.06, 0.05, 0.08, -2.12, 0.95 + k * 0.06, -3.55, mCer, seg=20)
# 洗手槽和冰箱（擁有者 2026-12-25：一樓後面也要有）
R.box(0.52, 0.02, 0.4, 2.75, 0.91, -3.6, mSteel, bevel=0)
for w, d, x, z in ((0.02, 0.42, 2.496, -3.6), (0.02, 0.42, 3.004, -3.6), (0.54, 0.02, 2.75, -3.8), (0.54, 0.02, 2.75, -3.4)):
    R.box(w, 0.05, d, x, 0.915, z, mSteel, bevel=0)
R.tube([(2.75, 0.95, -3.86), (2.75, 1.3, -3.86), (2.75, 1.36, -3.8), (2.75, 1.36, -3.68), (2.75, 1.28, -3.64)], 0.018, mBlack)
R.cyl(0.035, 0.035, 0.15, 3.16, 0.95, -3.72, mPink, seg=18)                  # 洗手乳
R.cyl(0.012, 0.012, 0.05, 3.16, 1.1, -3.72, mBlack, seg=10)
fr = R.at(3.78, 0, -3.56)
fr.box(0.8, 1.95, 0.7, 0, 0.04, 0, mSteel, bevel=0.02)
for y, h in ((0.1, 0.62), (0.75, 1.2)):
    fr.box(0.76, h, 0.03, 0, y, 0.36, M('fridge', '#e4e7ea', 0.3, 0.5), bevel=0.01)
    fr.box(0.025, 0.34, 0.03, -0.31, y + h - 0.42 if h < 1 else y + 0.12, 0.395, mBlack, bevel=0.006)

# ── 甜點櫃台：玻璃櫃裡是各種蛋糕造型（擁有者：不用特地標明磅蛋糕，點了就是產品）──────────
CZ = -1.15


def counter(x, w):
    R.box(w, 0.92, 0.75, x, 0, CZ, mWhite, bevel=0.03)
    R.box(w - 0.04, 0.8, 0.03, x, 0.05, CZ + 0.385, mDark, bevel=0.005)
    R.box(w + 0.1, 0.06, 0.86, x, 0.92, CZ, mStone, bevel=0.018)
    R.box(w, 0.025, 0.03, x, 0.885, CZ + 0.4, mLed, bevel=0)


def hero(F, x, y, z, kind):                                                # 一整條放大、橫著擺：從正面就看得出是哪一種
    a, b = CAKES[kind]
    F.box(0.86, 0.018, 0.42, x, y, z, mCer, bevel=0.006)
    c = F.at(x, y + 0.018, z, PI / 2, 1.5)
    c.box(0.2, 0.13, 0.42, 0, 0, 0, a, bevel=0.03, seg=4)
    c.cyl(0.1, 0.1, 0.41, 0, 0.125 - 0.205, 0, a, seg=40, bevel=0.02, rx=PI / 2)
    if kind == 'plain':                                                    # 原味：中間一道裂口
        c.box(0.034, 0.02, 0.32, 0, 0.217, 0, b, bevel=0.009)
    else:                                                                  # 巧克力、檸檬：上面一層淋面，邊緣往下流一點
        t = M('glaze_choco', '#3a1f15', 0.3) if kind == 'choco' else mCer
        c.cyl(0.103, 0.103, 0.36, 0, 0.13 - 0.18, 0, t, seg=40, bevel=0.03, rx=PI / 2)
        for k in range(5):
            for sx in (-1, 1):
                c.ball(0.022, sx * 0.1, 0.128 - 0.012 * ((k + sx) % 3), -0.15 + k * 0.075, t, sy=1.9, sx=0.5, seg=12)


def cut(F, x, y, z, kind):                                                 # 切片：正面看得到裡面的顏色
    a, b = CAKES[kind]
    for m, w, t, dz in ((a, 1.0, 0.045, 0), (b, 0.86, 0.006, 0.024)):
        F.box(0.2 * w, 0.13 * w, t, x, y + 0.13 * (1 - w) / 2, z + dz, m, bevel=0.002)
        F.cyl(0.1 * w, 0.1 * w, t, x, y + 0.125 - t / 2, z + dz, m, seg=32, bevel=0.002, rx=PI / 2)


counter(1.23, 6.86)                                                        # 靠電梯那一側（擁有者 2026-12-25）
GX, GW = 2.85, 3.3
g = R.at(GX, 0.98, CZ)
g.box(GW, 0.03, 0.66, 0, 0, 0, mWhite, bevel=0.006)
g.box(GW - 0.06, 0.018, 0.5, 0, 0.44, -0.05, mCase, bevel=0)
g.box(GW, 0.035, 0.68, 0, 0.86, 0, mWhite, bevel=0.008)
g.box(GW - 0.1, 0.012, 0.04, 0, 0.845, 0.2, mLed, bevel=0)
for sx in (-1, 1):
    for sz in (-1, 1):
        g.box(0.018, 0.84, 0.018, sx * (GW / 2 - 0.015), 0.02, sz * 0.32, mSteel, bevel=0.003)
g.box(GW - 0.04, 0.83, 0.012, 0, 0.03, 0.325, mCase, bevel=0)
for sx in (-1, 1):
    g.box(0.012, 0.83, 0.62, sx * (GW / 2 - 0.012), 0.03, 0, mCase, bevel=0)
# 三種口味各佔三分之一（擁有者 2026-12-25：櫃台先放磅蛋糕）。以後有新品，換掉其中一格就好；左右順序跟網站的口味一樣，位置要對 cafe/scene.js 的 CASE
for k, kind in enumerate(('plain', 'choco', 'lemon')):
    x = (k - 1) * 1.07
    hero(g, x, 0.032, 0.0, kind)
    g.box(0.86, 0.014, 0.3, x, 0.458, -0.03, mCer, bevel=0.004)
    for n in range(3):
        cut(g, x + (n - 1) * 0.27, 0.472, -0.03, kind)

# ── 櫃台和工作區圍成一個長方形（擁有者 2026-12-25）：結帳台跟甜點櫃是同一座、同一片檯面；左邊矮牆加小門，右邊隔板接到後牆 ──
WX, WZ0, WZ1 = -2.12, -3.27, CZ - 0.43                                    # 左邊矮牆：從後面檯面接到前面櫃台
R.box(0.16, 0.92, 0.5, WX, 0, WZ1 - 0.25, mWhite, bevel=0.01)
R.box(0.16, 0.92, 0.42, WX, 0, WZ0 + 0.17, mWhite, bevel=0.01)
R.box(0.26, 0.06, 0.52, WX, 0.92, WZ1 - 0.25, mStone, bevel=0.012)
R.box(0.26, 0.06, 0.44, WX, 0.92, WZ0 + 0.17, mStone, bevel=0.012)
R.box(0.05, 0.78, 0.76, WX, 0.14, (WZ1 - 0.5 + WZ0 + 0.38) / 2, mDark, bevel=0.012)       # 員工進出的小門
c = R.at(0, 0.98, CZ)                                                      # 收銀：兩片平板背對背，店員和客人各看一面
c.box(0.24, 0.018, 0.2, 0, 0, 0, mBlack, bevel=0.008)
c.box(0.05, 0.1, 0.04, 0, 0.015, 0, mBlack, bevel=0.008)
for s in (-1, 1):
    c.box(0.36, 0.25, 0.014, 0, 0.075, s * 0.062, mBlack, bevel=0.006, rx=-s * 0.38)
    c.box(0.335, 0.225, 0.004, 0, 0.0875, s * 0.071, M('tablet', '#ffffff', 0.3, emit='#ffffff', emit_strength=0.25), bevel=0, rx=-s * 0.38)
    c.box(0.3, 0.05, 0.004, 0, 0.115, s * 0.103, mCyan if s > 0 else mPink, bevel=0, rx=-s * 0.38)

# ── 電梯的門：跟牆同色，前面一道白牆和盆栽擋住，客人看不到（擁有者 2026-12-25）─────────────
indoor(R, plain=True)
PX, PZ = 4.72, CZ + 0.33                                                   # 隔板的位置：貼著甜點櫃的尾端，正面跟櫃台切齊
R.box(1.3, 2.5, 0.12, 5.31, 0, PZ, mWall, bevel=0)
# 通電梯那一側：跟左邊員工出入口同一款，櫃台高的白矮牆加小門（擁有者 2026-12-25 截圖：黑框加玻璃看起來像缺一塊，不要加回來）
GX2 = 4.33                                                                 # 不能超過 4.4：電梯門從 4.5 開始，矮牆擋到門就打不開（擁有者 2026-12-25）
for z0, z1 in ((CZ - 0.38, -1.98), (-2.94, -3.96)):
    R.box(0.16, 0.92, z0 - z1, GX2, 0, (z0 + z1) / 2, mWhite, bevel=0.01)
    R.box(0.26, 0.06, z0 - z1, GX2, 0.92, (z0 + z1) / 2, mStone, bevel=0.012)
R.box(0.05, 0.78, 0.94, GX2, 0.14, -2.46, mDark, bevel=0.012)
plant(R, 5.4, -0.42, 0.9, True)
# 洗手間前面不放遮擋牆（擁有者 2026-12-25 截圖：擋視野，刪掉），字放在門的上方
# 洗手間：店裡只看得到牆上的一扇門，房間蓋在後牆外面（擁有者 2026-12-25：不要凸出來）
for s in (-1, 1):
    R.box(0.06, 2.2, 0.1, -5.0 + s * 0.48, 0, -3.94, M('bdoor_black', '#1d1d1f', 0.45), bevel=0.006)
R.box(1.02, 0.06, 0.1, -5.0, 2.2, -3.94, M('bdoor_black', '#1d1d1f', 0.45), bevel=0.006)
R.box(0.9, 2.19, 0.05, -5.0, 0.01, -3.95, M('bdoor_white', '#f4f4f2', 0.4), bevel=0.006)
R.box(0.13, 0.025, 0.05, -4.68, 1.0, -3.91, M('bdoor_steel', '#c9cdd3', 0.25, 0.9), bevel=0.006)
washroom(ROOT, True)
for x in (-3.4, 4.05):                                                      # 緊急照明燈
    R.box(0.34, 0.12, 0.08, x, 3.0, -3.92, mWhite, bevel=0.012)
    for s in (-1, 1):
        R.cyl(0.05, 0.05, 0.05, x + s * 0.1, 2.93, -3.88, mLed, seg=16)
fe = R.at(-2.52, 0, -3.84)                                                  # 滅火器
fe.cyl(0.075, 0.075, 0.42, 0, 0.3, 0, M('red', '#d8343c', 0.4), seg=20, bevel=0.02)
fe.cyl(0.03, 0.03, 0.06, 0, 0.72, 0, mBlack, seg=12)
fe.box(0.05, 0.03, 0.13, 0, 0.78, 0.03, mBlack, bevel=0.006)

# ── 座位區 ─────────────────────────────────
# 位子要對齊 cafe/scene.js 的 SEAT。盤子、杯子跟著客人出現
for z in (-0.9, 1.1, 3.1):
    table(R, -4.55, z)
    chair(R, -3.7, z, -PI / 2)
plant(R, 5.3, 3.35, 1.0)

# 吊燈擁有者 2026-12-25 看了礙眼，刪掉，不要加回來

# ── 門口：花台 ─────────────────────────
for x0, w in ((-3.9, 3.9), (3.9, 3.9)):
    ROOT.box(w, 0.42, 0.55, x0, 0, 4.7, mWhite, bevel=0.03)
    ROOT.box(w - 0.12, 0.03, 0.43, x0, 0.4, 4.7, mSoil, bevel=0)
    ROOT.box(w - 0.16, 0.42, 0.4, x0, 0.4, 4.7, mGreen, bevel=0.09, seg=4)      # 修成長方形的樹籬
for s in (-1, 1):                                                       # 大門兩邊的黑色方盆
    ROOT.box(0.62, 0.62, 0.62, s * 2.0, 0, 5.95, mBlack, bevel=0.02)
    ROOT.box(0.52, 0.02, 0.52, s * 2.0, 0.61, 5.95, mSoil, bevel=0)
    ROOT.ball(0.42, s * 2.0, 0.98, 5.95, mGreen, seg=26)
# ── 正面和右面：白框＋落地玻璃（擁有者 2026-12-25：換視角這邊也要有牆壁與窗戶）；靠近鏡頭時網頁會把它降下來
glazing(ROOT, M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26))
for y, h in ((0.1, 0.14), (3.26, SLAB - 3.26)):
    if y > 1:
        ROOT.box(12.2, h, 0.3, 0, y, 4.08, mWall, bevel=0.01)
    else:                                                               # 門口不留門檻
        for s in (-1, 1):
            ROOT.box(5.0, h, 0.3, s * 3.6, y, 4.08, mWall, bevel=0.01)
    ROOT.box(0.4, h, 8.1, 6.16, y, 0, mWall, bevel=0.01)
for x, z in ((-6.16, 4.02), (6.16, 4.02), (6.16, -4.15)):
    ROOT.box(0.42, SLAB - 0.1, 0.42, x, 0.1, z, mWall, bevel=0.012)
bake_and_export('Cafe', OUT, RES, SAMPLES, wall_z=-40)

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

# ══ 街上的車（擁有者 2026-12-25：周圍會有車）：一般小車，不照任何一款；車身顏色由網頁換 ══
reset()
C = ROOT
mPaint = M('paint', '#ffffff', 0.3)
C.box(4.1, 0.5, 1.72, 0, 0.3, 0, mPaint, bevel=0.17, seg=5)
C.box(2.35, 0.62, 1.5, -0.25, 0.74, 0, mBlack, bevel=0.24, seg=5)
C.box(1.7, 0.06, 1.3, -0.3, 1.33, 0, mPaint, bevel=0.028, seg=3)
C.box(3.7, 0.16, 1.5, 0, 0.2, 0, mBlack, bevel=0.03)
for sz in (-1, 1):
    C.box(0.05, 0.1, 0.36, 2.035, 0.54, sz * 0.56, mLed, bevel=0.015)
    C.box(0.05, 0.1, 0.36, -2.035, 0.56, sz * 0.56, M('tail', '#e0343c', 0.4, emit='#e0343c', emit_strength=0.6), bevel=0.015)
    C.box(0.16, 0.1, 0.16, 0.78, 0.86, sz * 0.9, mPaint, bevel=0.03)
    for x in (1.28, -1.28):
        C.cyl(0.32, 0.32, 0.22, x, 0.32 - 0.11, sz * 0.76, mBlack, seg=30, bevel=0.03, rx=PI / 2)
        C.cyl(0.18, 0.18, 0.02, x, 0.32 - 0.01, sz * 0.875, mSteel, seg=24, bevel=0.004, rx=PI / 2)
bake_and_export('Car', OUT, 512, SAMPLES, wall_z=-40)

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
