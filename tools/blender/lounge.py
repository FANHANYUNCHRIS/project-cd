# 咖啡廳 3 樓：左邊員工休息室、右邊辦公室，不隔牆（16 公尺正方體，擁有者 2026-12-27；平面圖 design/plans/cube/3 樓）。後面是淋浴、廁所、會議、儲藏。
# 用法：blender -b --factory-startup -P tools/blender/lounge.py -- <輸出資料夾> 2048 128
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from cube import *
from fittings import *

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
mWall = M('wall', '#fbfbfa', 0.8)
mWhite = M('white', '#f4f4f2', 0.4)
mFloor = M('floor', '#ffffff', 0.6)          # 地板純白、不用木頭色、不放地毯（擁有者 2026-12-25）
mDark = M('soft_black', '#232428', 0.5)
mStem = M('stem', '#6b6f76', 0.7)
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
mBox = M('carton', '#f7f7f8', 0.85)
mScreen = M('screen', '#d5f6f7', 0.4, emit='#aef0f2', emit_strength=0.6)
CAKES = [(M('cake_plain', '#d68a3c', 0.6), M('cut_plain', '#ffdc83', 0.7)),
         (M('cake_choco', '#5a3423', 0.6), M('cut_choco', '#a26e4c', 0.7)),
         (M('cake_lemon', '#efc43f', 0.6), M('cut_lemon', '#fff0a0', 0.7))]

Y = F[3]
floor(3)
envelope(3)
core(3, extra=[(-2.8, -7.1, -2.7, -4.4), (-7.6, -5.75, -2.8, -5.67), (-5.95, -7.1, -5.87, -5.7), (-4.4, -7.1, -4.32, -5.7), (5.3, -10, 5.4, -4.4)],
     holes=[(-2.8, -2.7, -5.5, -4.6, 0, 2.2), (-7.3, -6.5, -5.75, -5.67, 0, 2.1), (-5.75, -5.0, -5.75, -5.67, 0, 2.1), (-4.25, -3.5, -5.75, -5.67, 0, 2.1),
            (1.4, 1.6, -7.4, -6.0, 0, 2.4), (5.3, 5.4, -6.4, -5.5, 0, 2.2)])
R = ROOT.at(0, Y, 0)
opening(-1.9, -4.3, 1.1, 2.3, Y, 'z')
opening(-0.9, -6.0, 1.2, 2.3, Y, 'x')
slider(1.5, -6.7, 1.4, 2.4, Y, 'x')
leaf(-2.75, -5.05, 0.9, 2.2, Y, 'x', dWhite)
for x, w in ((-6.9, 0.8), (-5.375, 0.75), (-3.875, 0.75)):
    leaf(x, -5.71, w, 2.1, Y, 'z', dWhite)
slider(5.35, -5.95, 0.9, 2.2, Y, 'x', False)
for x in (-4.6, 4.6):
    R.box(2.6, 0.66, 0.05, x, 2.5, -4.17, dBlack, bevel=0.015)                      # 區域牌（字由網頁畫）


def desk(F, w, d, h=0.76, top=mDark):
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
    c.loaf(a)
    c.ball(0.15, 0, 0.222, 0, b, sx=0.11, sy=0.05, seg=20)                  # 頂端的裂口


def carton(F, x, y, z, s=1.0, ry=0):
    c = F.at(x, y, z, ry, s)
    c.box(0.6, 0.34, 0.36, 0, 0, 0, mBox, bevel=0.012)
    c.box(0.62, 0.345, 0.07, 0, 0, 0, mCyan, bevel=0.004)


def plant(x, z, s=1.0):
    c = R.at(x, 0, z, 0, s)
    c.cyl(0.24, 0.18, 0.42, 0, 0, 0, mPot, bevel=0.015)
    c.cyl(0.21, 0.21, 0.02, 0, 0.412, 0, mSoil, bevel=0)
    c.cyl(0.025, 0.035, 1.0, 0, 0.4, 0, mStem, seg=10)
    c.ball(0.34, 0, 1.45, 0, mGreen, seg=18)
    c.ball(0.25, 0.2, 1.65, 0.08, mGreen2, seg=16)


mAlu = M('alu', '#d3d6da', 0.3, 0.7)
mMesh = M('mesh', '#3a3c42', 0.85)
mBean = M('beans', '#4a2f22', 0.7)
mBean2 = M('beans_mid', '#7a4a2c', 0.7)
mBean3 = M('beans_green', '#b9bf94', 0.75)
mSack = M('sack', '#e6e6e8', 0.9)
mGlow = M('oven_glow', '#7a3c16', 0.5, emit='#b8561a', emit_strength=0.45)
mPane = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
def office_chair(x, z):
    h = R.at(x, 0, z, PI)
    for k in range(5):
        a = k * 2 * PI / 5
        h.at(0, 0, 0, a).box(0.05, 0.04, 0.33, 0, 0.06, 0.17, mBlack, bevel=0.01)
        h.ball(0.035, 0.32 * math.sin(a), 0.035, 0.32 * math.cos(a), mBlack, seg=12)
    h.cyl(0.03, 0.04, 0.34, 0, 0.08, 0, mSteel, seg=14)
    h.box(0.52, 0.08, 0.5, 0, 0.42, 0.02, mMesh, bevel=0.035, seg=4)
    h.box(0.06, 0.5, 0.05, 0, 0.42, -0.31, mBlack, bevel=0.015, rx=-0.1)
    h.box(0.48, 0.2, 0.05, 0, 0.56, -0.26, mCyan, bevel=0.022, seg=3, rx=0.08)      # 腰靠
    h.box(0.5, 0.42, 0.04, 0, 0.74, -0.3, mMesh, bevel=0.018, seg=3, rx=-0.1)
    h.box(0.3, 0.14, 0.05, 0, 1.2, -0.33, mMesh, bevel=0.022, seg=3, rx=0.05)       # 頭枕
    h.box(0.04, 0.12, 0.03, 0, 1.1, -0.34, mBlack, bevel=0.005)
    for s in (-1, 1):
        h.box(0.04, 0.2, 0.05, s * 0.3, 0.46, -0.06, mBlack, bevel=0.008)
        h.box(0.08, 0.03, 0.26, s * 0.3, 0.66, 0.0, mBlack, bevel=0.012)


# ── 辦公室：四張升降桌，大家面向後面、窗在兩側 ──
d = R.at(3.9, 0, -1.6)
d.box(1.8, 0.05, 0.84, 0, 0.75, 0, mDark, bevel=0.018, seg=3)
d.box(1.3, 0.05, 0.1, 0, 0.7, 0, mBlack, bevel=0.006)
for s in (-1, 1):                                                     # 兩支伸縮桌腳
    d.box(0.12, 0.42, 0.09, s * 0.72, 0.03, 0, mBlack, bevel=0.008)
    d.box(0.085, 0.3, 0.06, s * 0.72, 0.42, 0, mSteel, bevel=0.005)
    d.box(0.1, 0.035, 0.76, s * 0.72, 0, 0, mBlack, bevel=0.012)
d.box(0.24, 0.03, 0.05, 0.66, 0.72, 0.41, mBlack, bevel=0.006)        # 升降按鈕
for k in range(3):
    d.box(0.035, 0.012, 0.012, 0.6 + k * 0.06, 0.73, 0.437, mCyan if k else mPink, bevel=0)
m = d.at(0, 0.8, -0.27)                                               # 曲面寬螢幕：畫面由網頁貼上去，弧度要跟 scene.js 的 curve 一樣
m.box(0.34, 0.012, 0.22, 0, 0, 0.02, mAlu, bevel=0.005)
m.box(0.07, 0.4, 0.025, 0, 0.01, -0.05, mAlu, bevel=0.006)
N, RAD, HALF = 14, 1.35, 0.54
for k in range(N):
    a = -HALF + (k + 0.5) * 2 * HALF / N
    f = m.at(RAD * math.sin(a), 0.17, RAD - RAD * math.cos(a), -a)
    f.box(2 * RAD * math.tan(HALF / N) + 0.004, 0.52, 0.03, 0, 0, 0, mBlack, bevel=0)
    f.box(2 * RAD * math.tan(HALF / N) + 0.004, 0.5, 0.012, 0, 0.01, -0.02, mAlu, bevel=0)
d.box(0.24, 0.075, 0.24, 0.76, 0.8, -0.24, mAlu, bevel=0.03, seg=4)    # 小主機
d.box(0.5, 0.014, 0.15, -0.05, 0.8, 0.2, mAlu, bevel=0.005)           # 鍵盤
for r in range(4):
    d.box(0.46, 0.006, 0.026, -0.05, 0.812, 0.148 + r * 0.034, mWhite, bevel=0.002)
d.box(0.2, 0.012, 0.15, 0.36, 0.8, 0.2, mWhite, bevel=0.005)          # 觸控板
d.ball(0.045, 0.56, 0.808, 0.2, mWhite, seg=16)                       # 滑鼠
for x, z in ((5.8, -1.6), (3.9, 1.6), (5.8, 1.6)):
    d = R.at(x, 0, z)
    d.box(1.8, 0.05, 0.8, 0, 0.75, 0, mDark, bevel=0.018, seg=3)
    for s in (-1, 1):
        d.box(0.12, 0.72, 0.09, s * 0.72, 0.03, 0, mBlack, bevel=0.008)
        d.box(0.1, 0.035, 0.74, s * 0.72, 0, 0, mBlack, bevel=0.012)
    d.box(0.3, 0.012, 0.2, 0, 0.8, -0.22, mAlu, bevel=0.004)
    d.box(0.05, 0.2, 0.03, 0, 0.8, -0.26, mAlu, bevel=0.004)
    d.box(0.8, 0.46, 0.03, 0, 0.96, -0.23, mBlack, bevel=0.008)
    d.box(0.77, 0.43, 0.004, 0, 0.975, -0.212, mScreen, bevel=0)
    d.box(0.46, 0.014, 0.15, 0, 0.8, 0.16, mAlu, bevel=0.005)
    d.ball(0.04, 0.34, 0.808, 0.16, mWhite, seg=14)
    d.cyl(0.045, 0.04, 0.1, -0.5, 0.8, 0.1, (mCyan, mPink, mCer)[int(x + z) % 3], seg=20)
    d.box(0.24, 0.01, 0.32, 0.62, 0.8, 0.05, mWhite, bevel=0.002, ry=0.1)
for x in (3.9, 5.8):
    for z in (-1.6, 1.6):
        office_chair(x, z + 0.8)
p = R.at(4.5, 0, -3.88)                                                        # 文件櫃（點了是出貨說明）
p.box(4.6, 0.62, 0.52, 0, 0, 0, mWhite, bevel=0.012)
p.box(4.64, 0.04, 0.56, 0, 0.62, 0, mDark, bevel=0.01)
for k in range(5):
    p.box(0.89, 0.52, 0.012, -1.84 + k * 0.92, 0.05, 0.262, mWhite, bevel=0.005)
    p.box(0.3, 0.018, 0.02, -1.84 + k * 0.92, 0.5, 0.274, mBlack, bevel=0.003)
p = R.at(3.9, 0, -3.85)
# 文書（擁有者 2026-12-25：「這邊要放文書」）：檔案夾、三層文件盤、一疊文件和筆、標籤機
for k, m in enumerate((mBlack, mWhite, mBlack, mCyan, mWhite, mBlack, mPink, mWhite)):
    x = -1.17 + k * 0.094
    p.box(0.082, 0.34, 0.27, x, 0.66, -0.12, m, bevel=0.008)
    p.box(0.05, 0.12, 0.006, x, 0.81, 0.017, mBlack if m is mWhite else mWhite, bevel=0)
    p.cyl(0.014, 0.014, 0.006, x, 0.713, 0.017, mSteel, seg=12, bevel=0, rx=PI / 2)
p.box(0.03, 0.22, 0.27, -0.4, 0.66, -0.12, mBlack, bevel=0.006)        # 書擋
t = p.at(0.0, 0.66, -0.08)
for k in range(3):
    t.box(0.5, 0.014, 0.38, 0, 0.02 + k * 0.12, 0, mBlack, bevel=0.004)
    t.box(0.5, 0.045, 0.014, 0, 0.02 + k * 0.12, -0.185, mBlack, bevel=0.003)
    for n in range(2 + (k + 1) % 3):
        t.box(0.3, 0.012, 0.31, 0.01 * (n - 1), 0.036 + k * 0.12 + n * 0.014, 0.01 * n, mStone if n % 2 else mWhite, bevel=0.002, ry=0.05 * (n - 1))
for sx in (-0.243, 0.243):
    for sz in (-0.17, 0.17):
        t.box(0.014, 0.3, 0.014, sx, 0, sz, mBlack, bevel=0.003)
for n in range(4):                                                    # 一疊文件，最上面是夾板
    p.box(0.26, 0.012, 0.35, 0.52 + 0.008 * (n % 2), 0.66 + n * 0.013, 0.02, mWhite if n % 2 else mStone, bevel=0.002, ry=0.05 * (n - 1.5))
p.box(0.28, 0.012, 0.37, 0.52, 0.714, 0.02, mBlack, bevel=0.004, ry=0.1)
p.box(0.24, 0.006, 0.31, 0.522, 0.728, 0.035, mWhite, bevel=0, ry=0.1)
p.box(0.1, 0.02, 0.035, 0.508, 0.728, -0.135, mSteel, bevel=0.005, ry=0.1)
for n in range(5):
    p.box(0.17 if n % 2 else 0.19, 0.004, 0.012, 0.52, 0.735, -0.06 + n * 0.045, mSteel, bevel=0, ry=0.1)
p.cyl(0.05, 0.045, 0.11, 0.79, 0.66, -0.2, mCyan, seg=24)                 # 筆筒
for n, m in enumerate((mBlack, mPink, mWhite)):
    p.cyl(0.008, 0.008, 0.17, 0.775 + n * 0.017, 0.7, -0.2 + 0.012 * (n % 2), m, seg=8, bevel=0, rz=0.12 * (1 - n))
p.box(0.3, 0.22, 0.26, 1.06, 0.66, -0.1, mBlack, bevel=0.025)        # 標籤機
p.box(0.16, 0.012, 0.13, 1.06, 0.7, 0.09, mWhite, bevel=0.002)

q = R.at(6.1, 0.66, -3.88)                                                     # 印表機
q.box(0.56, 0.3, 0.44, 0, 0, 0, mWhite, bevel=0.03, seg=3)
q.box(0.4, 0.02, 0.2, 0, 0.12, 0.24, mBlack, bevel=0.004)
q.box(0.5, 0.03, 0.36, 0, 0.3, 0, mBlack, bevel=0.01)
for k in range(4):                                                             # 員工置物櫃
    R.box(0.51, 1.9, 0.48, -0.43 + k * 0.525, 0, -3.92, mWhite, bevel=0.01)
    R.box(0.02, 0.2, 0.03, -0.25 + k * 0.525, 1.0, -3.67, mBlack, bevel=0.004)

# ── 員工休息室：茶水台、餐桌六個位子、兩張沙發 ──
t = R.at(-5.95, 0, -3.83)
t.box(2.3, 0.86, 0.6, -0.4, 0, 0, mWhite, bevel=0.012)
t.box(2.34, 0.05, 0.64, -0.4, 0.86, 0, mStone, bevel=0.006)
for k in range(3):
    t.box(0.74, 0.74, 0.014, -1.17 + k * 0.77, 0.07, 0.303, mWhite, bevel=0.005)
    t.box(0.26, 0.018, 0.02, -1.17 + k * 0.77, 0.7, 0.32, mBlack, bevel=0.003)
t.box(0.5, 0.3, 0.38, -1.2, 0.91, -0.05, mBlack, bevel=0.015)                      # 微波爐
t.box(0.32, 0.22, 0.01, -1.26, 0.95, 0.142, mGlassD, bevel=0)
t.box(0.3, 0.36, 0.34, -0.55, 0.91, -0.06, mWhite, bevel=0.03, seg=3)              # 咖啡機
t.box(0.2, 0.03, 0.12, -0.55, 1.06, 0.14, mBlack, bevel=0.006)
t.box(0.5, 0.012, 0.36, 0.2, 0.912, 0, mSteel, bevel=0)                          # 小水槽
t.tube([(0.2, 0.9, -0.22), (0.2, 1.2, -0.22), (0.2, 1.24, -0.16), (0.2, 1.16, -0.08)], 0.014, mBlack)
fridge(R.at(-4.72, 0, -3.83), 0.7, 0.62, 1.7)


def seat(x, z, ry):
    c = R.at(x, 0, z, ry)
    c.box(0.44, 0.05, 0.44, 0, 0.44, 0, mDark, bevel=0.02)
    for sx in (-0.18, 0.18):
        for sz in (-0.18, 0.18):
            c.cyl(0.016, 0.014, 0.44, sx, 0, sz, mBlack, seg=8, bevel=0)
        c.cyl(0.016, 0.016, 0.44, sx, 0.46, -0.2, mBlack, seg=8, bevel=0)
    c.box(0.44, 0.2, 0.04, 0, 0.74, -0.2, mDark, bevel=0.015)


desk(R.at(-5.2, 0, -1.65), 2.4, 1.1, 0.74, mStone)
for x in (-5.9, -5.2, -4.5):
    seat(x, -2.4, 0)
    seat(x, -0.9, PI)


def sofa(x, z, ry, w):
    F = R.at(x, 0, z, ry)
    F.box(w, 0.23, 0.82, 0, 0.10, 0, mDark, bevel=0.055)
    F.box(w, 0.62, 0.2, 0, 0.23, -0.33, mMesh, bevel=0.065)
    n = 3 if w > 2.4 else 2
    c = (w - 0.3) / n
    for s in (-1, 1):
        F.box(0.14, 0.42, 0.8, s * (w / 2 - 0.07), 0.16, 0, mMesh, bevel=0.05)
    for i in range(n):
        F.box(c - 0.02, 0.14, 0.64, (i - (n - 1) / 2) * c, 0.32, 0.08, mSack, bevel=0.045)
        F.box(c - 0.04, 0.4, 0.18, (i - (n - 1) / 2) * c, 0.45, -0.16, mSack, bevel=0.055, rx=-0.15)
    F.box(0.35, 0.34, 0.14, -w / 2 + 0.38, 0.45, 0.06, mCyan, bevel=0.05, rz=-0.24)


sofa(-7.08, 2.2, PI / 2, 2.6)
sofa(-4.8, 3.42, PI, 2.4)
R.cyl(0.2, 0.3, 0.36, -5.3, 0, 2.0, mDark, seg=24)
R.cyl(0.45, 0.45, 0.04, -5.3, 0.36, 2.0, mWhite, seg=36)
for dx in (-0.14, 0.14):
    R.cyl(0.048, 0.037, 0.09, -5.3 + dx, 0.4, 2.0, mCer, seg=16)
    R.cyl(0.041, 0.041, 0.005, -5.3 + dx, 0.49, 2.0, mBean, seg=14)
tv = R.at(-2.75, 0, 2.1, -PI / 2)                                                # 電視（擁有者 2026-12-27）：正對左邊沙發；畫面由 scene.js 的 telly 貼上去
tv.box(1.9, 0.36, 0.42, 0, 0.06, 0, mWhite, bevel=0.012)
tv.box(1.8, 0.06, 0.34, 0, 0, 0, mBlack, bevel=0)
tv.box(1.94, 0.03, 0.46, 0, 0.42, 0, mDark, bevel=0.006)
for k in range(3):
    tv.box(0.6, 0.3, 0.012, (k - 1) * 0.63, 0.09, 0.212, mWhite, bevel=0.004)
tv.box(0.6, 0.015, 0.26, 0, 0.45, 0, mBlack, bevel=0.004)
tv.box(0.1, 0.16, 0.05, 0, 0.46, -0.05, mBlack, bevel=0.006)
tv.box(1.46, 0.84, 0.035, 0, 0.58, 0, mBlack, bevel=0.006)
for x, z in ((-7.2, 0.3), (7.15, -3.0), (7.15, 3.2)):
    plant(x, z, 0.85)

# ── 後面：會議試吃、儲藏、淋浴、廁所、洗手台 ──
desk(R.at(3.5, 0, -8.3), 2.4, 1.2, 0.74, mStone)
for x in (2.8, 3.5, 4.2):
    seat(x, -9.15, 0)
    seat(x, -7.45, PI)
n0 = len(PARTS)
for k in range(3):                                                             # 試吃：三盤蛋糕，盤子前只有號碼
    R.cyl(0.17, 0.17, 0.02, 2.95 + k * 0.55, 0.74, -8.3, mCer, seg=36, bevel=0.006)
    cake(R, 2.95 + k * 0.55, 0.76, -8.3, k, 0.7, 0.5)
tag(n0, 'day_')
rack(R.at(7.33, 0, -7.6, -PI / 2), 4.4, 0.48)
R.box(1.0, 0.08, 1.05, -7.02, 0, -6.52, mWhite, bevel=0.01)                         # 淋浴
R.box(0.03, 1.95, 1.0, -6.5, 0.08, -6.55, M('door_pane', '#bfe3e8', 0.06, 0.0, alpha=0.26), bevel=0)
R.tube([(-7.55, 1.0, -6.55), (-7.5, 1.6, -6.55), (-7.48, 2.05, -6.55), (-7.2, 2.1, -6.55)], 0.014, mBlack)
R.cyl(0.11, 0.11, 0.02, -7.18, 2.06, -6.55, mBlack, seg=24)
for x in (-5.13, -3.57):
    toilet(R.at(x, 0, -7.1))
basin(R.at(-5.6, 0, -4.4, PI), 1.9, 2)
R.box(0.48, 1.8, 0.9, -7.32, 0, -4.95, mWhite, bevel=0.01)
for x, z, ry in ((-2.6, -4.08, 0), (1.72, -4.08, 0), (1.72, -5.55, PI / 2)):
    extinguisher(R.at(x, 0, z, ry))
for x in (-2.95, 2.4):
    lamp(R.at(x, 3.0, -4.12))
bake_and_export('Lounge', OUT, RES, SAMPLES, wall_z=-40)
