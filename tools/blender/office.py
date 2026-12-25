# 咖啡廳二樓（擁有者 2026-12-25）：辦公區、烘咖啡豆、做甜點三個區域；人物由網頁畫（cafe/street.js 的 worker）。
#   靈感：斜上方看的辦公室、點人看他在做什麼。只學概念，模型全部自己畫。
# 用法（輸出 office.glb＋office-ao.png，再用 Pillow 轉灰階 webp 後刪 png）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/office.py -- cafe/models 2048 64
# 位置要對齊 cafe/scene.js 的 SPOT（二樓地板高度 4.12）。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import shell, upper_front, indoor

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

# ── 樓下：跟外觀同一個外殼（深色玻璃、實心，省效能）─────────────
shell(ROOT, True)

# ── 二樓 ─────────────────────────────────
R = ROOT.at(0, 4.12, 0)
R.box(12.0, 0.02, 8.0, 0, 0, 0, mFloor, bevel=0.004)
R = ROOT.at(0, 4.14, 0)
R.box(12.2, 3.2, 0.18, 0, 0, -4.05, mWall, bevel=0.02)
R.box(12.24, 0.06, 0.24, 0, 3.2, -4.05, mWhite, bevel=0.01)
R.box(0.18, 0.7, 8.1, -6.05, 0, 0, mWall, bevel=0.02)
R.box(0.18, 0.45, 8.1, -6.05, 2.75, 0, mWall, bevel=0.02)
for z, w in ((-3.75, 0.7), (0, 0.6), (3.8, 0.5)):
    R.box(0.18, 2.1, w, -6.05, 0.68, z, mWall, bevel=0.01)
R.box(0.24, 0.06, 8.14, -6.05, 3.2, 0, mWhite, bevel=0.01)
for z0, w in ((-1.85, 3.1), (1.925, 3.25)):
    R.box(0.03, 2.05, w, -6.05, 0.7, z0, mWindow, bevel=0)
    R.box(0.07, 2.05, 0.03, -6.05, 0.7, z0, mBlack, bevel=0.004)

# 正面是落地窗和陽台，右面白牆＋一條長窗，跟外觀的位置一樣；靠近鏡頭時網頁會把它降下來
upper_front(ROOT, mWindow)
for F, w, ww, n, z in ((R.at(0, 0, 0, PI / 2), 8.1, 7.0, 3, 6.05),):
    F.box(w, 0.88, 0.18, 0, 0, z, mWall, bevel=0.01)
    F.box(w, 0.72, 0.18, 0, 2.48, z, mWall, bevel=0.01)
    F.box(w + 0.04, 0.06, 0.24, 0, 3.2, z, mWhite, bevel=0.01)
    for s in (-1, 1):
        F.box((w - ww) / 2, 1.62, 0.18, s * (w + ww) / 4, 0.87, z, mWall, bevel=0.004)
    F.box(ww, 1.6, 0.03, 0, 0.88, z, mWindow, bevel=0)
    for k in range(1, n):
        F.box(0.03, 1.6, 0.07, -ww / 2 + k * ww / n, 0.88, z, mBlack, bevel=0.003)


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
    c.cyl(0.025, 0.035, 1.0, 0, 0.4, 0, mStem, seg=10)
    c.ball(0.34, 0, 1.45, 0, mGreen, seg=18)
    c.ball(0.25, 0.2, 1.65, 0.08, mGreen2, seg=16)


# ══ 兩個區域（擁有者 2026-12-25）：左＝辦公區、右＝烘咖啡豆和做甜點（合在一起，中間沒有隔屏） ══
mAlu = M('alu', '#d3d6da', 0.3, 0.7)
mMesh = M('mesh', '#3a3c42', 0.85)
mBean = M('beans', '#4a2f22', 0.7)
mBean2 = M('beans_mid', '#7a4a2c', 0.7)
mBean3 = M('beans_green', '#b9bf94', 0.75)
mSack = M('sack', '#e6e6e8', 0.9)
mGlow = M('oven_glow', '#ffb766', 0.4, emit='#ff9d3c', emit_strength=0.9)
mPane = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
for x in (-2.05,):                                               # 區域之間：矮玻璃隔屏
    R.box(0.02, 1.16, 3.5, x, 0.06, -2.1, mPane, bevel=0)
    for y in (0, 1.22):
        R.box(0.05, 0.05, 3.54, x, y, -2.1, mBlack, bevel=0.006)
    for z in (-3.84, -2.1, -0.36):
        R.box(0.05, 1.24, 0.05, x, 0, z, mBlack, bevel=0.006)
for x, w in ((-4.0, 2.7), (1.65, 3.5)):                              # 牆上兩塊區域牌（字由網頁畫）
    R.box(w, 0.9, 0.05, x, 2.1, -3.93, mBlack, bevel=0.015)

# ── 辦公區：升降桌、工學椅、曲面寬螢幕、整套銀色電腦（不放任何品牌標誌）──
d = R.at(-4.0, 0, -3.2)
d.box(2.5, 0.05, 0.86, 0, 0.75, 0, mDark, bevel=0.018, seg=3)
d.box(1.9, 0.05, 0.1, 0, 0.7, 0, mBlack, bevel=0.006)
for s in (-1, 1):                                                     # 兩支伸縮桌腳
    d.box(0.12, 0.42, 0.09, s * 0.92, 0.03, 0, mBlack, bevel=0.008)
    d.box(0.085, 0.3, 0.06, s * 0.92, 0.42, 0, mSteel, bevel=0.005)
    d.box(0.1, 0.035, 0.76, s * 0.92, 0, 0, mBlack, bevel=0.012)
d.box(0.24, 0.03, 0.05, 0.95, 0.72, 0.42, mBlack, bevel=0.006)        # 升降按鈕
for k in range(3):
    d.box(0.035, 0.012, 0.012, 0.89 + k * 0.06, 0.73, 0.447, mCyan if k else mPink, bevel=0)
m = d.at(0, 0.8, -0.27)                                               # 曲面寬螢幕：畫面由網頁貼上去，弧度要跟 scene.js 的 curve 一樣
m.box(0.34, 0.012, 0.22, 0, 0, 0.02, mAlu, bevel=0.005)
m.box(0.07, 0.4, 0.025, 0, 0.01, -0.05, mAlu, bevel=0.006)
N, RAD, HALF = 14, 1.35, 0.54
for k in range(N):
    a = -HALF + (k + 0.5) * 2 * HALF / N
    f = m.at(RAD * math.sin(a), 0.17, RAD - RAD * math.cos(a), -a)
    f.box(2 * RAD * math.tan(HALF / N) + 0.004, 0.52, 0.03, 0, 0, 0, mBlack, bevel=0)
    f.box(2 * RAD * math.tan(HALF / N) + 0.004, 0.5, 0.012, 0, 0.01, -0.02, mAlu, bevel=0)
d.box(0.24, 0.075, 0.24, 0.98, 0.8, -0.2, mAlu, bevel=0.03, seg=4)    # 小主機
d.box(0.5, 0.014, 0.15, -0.05, 0.8, 0.2, mAlu, bevel=0.005)           # 鍵盤
for r in range(4):
    d.box(0.46, 0.006, 0.026, -0.05, 0.812, 0.148 + r * 0.034, mWhite, bevel=0.002)
d.box(0.2, 0.012, 0.15, 0.36, 0.8, 0.2, mWhite, bevel=0.005)          # 觸控板
d.ball(0.045, 0.56, 0.808, 0.2, mWhite, seg=16)                       # 滑鼠
l = d.at(-0.98, 0.8, 0.02, 0.45)                                      # 筆電架高
l.box(0.26, 0.12, 0.03, 0, 0, -0.06, mAlu, bevel=0.006)
l.box(0.42, 0.016, 0.29, 0, 0.12, 0, mAlu, bevel=0.006)
l.box(0.42, 0.28, 0.014, 0, 0.13, -0.17, mAlu, bevel=0.006, rx=-0.22)
l.box(0.39, 0.25, 0.004, 0, 0.145, -0.16, mScreen, bevel=0, rx=-0.22)
t = d.at(0.98, 0.8, 0.14, -0.4)                                       # 平板、手機
t.box(0.2, 0.27, 0.012, 0, 0.01, 0, mAlu, bevel=0.005, rx=-0.35)
t.box(0.18, 0.25, 0.004, 0, 0.02, 0.009, mScreen, bevel=0, rx=-0.35)
d.box(0.075, 0.01, 0.15, 0.74, 0.8, 0.24, mBlack, bevel=0.004)
d.cyl(0.05, 0.045, 0.1, -0.55, 0.8, 0.26, mCer, seg=20)
h = R.at(-4.0, 0, -2.3, PI)                                           # 工學椅（面向桌子）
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
# 靠左窗的矮櫃（算在辦公區裡）；點了是出貨說明
p = R.at(-5.4, 0, 1.1, PI / 2)
p.box(2.6, 0.62, 0.72, 0, 0, 0, mWhite, bevel=0.015)
p.box(2.64, 0.04, 0.76, 0, 0.62, 0, mDark, bevel=0.01)
for k in range(3):
    p.box(0.83, 0.52, 0.012, -0.865 + k * 0.865, 0.05, 0.36, mWhite, bevel=0.005)
    p.box(0.3, 0.018, 0.02, -0.865 + k * 0.865, 0.5, 0.372, mBlack, bevel=0.003)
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

# ── 烘咖啡豆：滾筒烘豆機、冷卻盤、豆架，前面一張分豆台 ──
r = R.at(-0.75, 0, -3.2, 0, 1.18)
r.box(0.98, 0.6, 0.64, 0, 0, 0, mBlack, bevel=0.03)
r.cyl(0.36, 0.36, 0.7, 0, 0.62, -0.02, mWhite, seg=40, bevel=0.03, rx=PI / 2)
r.cyl(0.27, 0.27, 0.03, 0, 0.955, 0.34, mBlack, seg=36, bevel=0.01, rx=PI / 2)
r.cyl(0.13, 0.13, 0.02, 0, 0.965, 0.365, mBean, seg=28, bevel=0, rx=PI / 2)
r.box(0.2, 0.03, 0.03, 0.2, 0.95, 0.38, mSteel, bevel=0.008)
r.cyl(0.24, 0.07, 0.26, 0, 1.32, -0.08, mCyan, seg=32)
r.cyl(0.2, 0.2, 0.01, 0, 1.55, -0.08, mBean3, seg=28, bevel=0)
r.cyl(0.055, 0.055, 1.35, -0.42, 0.95, -0.24, mSteel, seg=18)            # 排煙管
r.box(0.24, 0.3, 0.04, -0.52, 0.66, 0.2, mBlack, bevel=0.01, rx=-0.15)  # 控制面板
r.box(0.19, 0.14, 0.006, -0.52, 0.78, 0.222, mScreen, bevel=0, rx=-0.15)
r.cyl(0.34, 0.34, 0.09, 0, 0.5, 0.6, mSteel, seg=40)                   # 冷卻盤
r.cyl(0.3, 0.3, 0.015, 0, 0.585, 0.6, mBean2, seg=36, bevel=0)
r.box(0.5, 0.02, 0.05, 0, 0.602, 0.6, mSteel, bevel=0.004, ry=0.7)
r.cyl(0.04, 0.05, 0.5, 0, 0, 0.6, mBlack, seg=14)
s = R.at(1.05, 0, -3.55)                                              # 豆架：上面三罐豆子、磨豆機，下面豆袋
for y in (0.12, 0.5, 0.88):
    s.box(1.5, 0.04, 0.5, 0, y, 0, mBlack, bevel=0.006)
for x in (-0.73, 0.73):
    for z in (-0.22, 0.22):
        s.box(0.04, 0.9, 0.04, x, 0, z, mBlack, bevel=0.005)
for k in range(5):
    s.box(0.23, 0.29, 0.2, -0.56 + k * 0.28, 0.54, 0.02, (mWhite, mCyan, mWhite, mPink, mWhite)[k], bevel=0.035, seg=3)
    s.box(0.23, 0.29, 0.2, -0.56 + k * 0.28, 0.16, 0.02, (mPink, mWhite, mDark, mWhite, mCyan)[k], bevel=0.035, seg=3)
for k, b in enumerate((mBean3, mBean2, mBean)):
    s.cyl(0.115, 0.115, 0.2, -0.56 + k * 0.28, 0.92, 0, b, seg=24)
    s.cyl(0.12, 0.12, 0.03, -0.56 + k * 0.28, 1.12, 0, mBlack, seg=24)
s.box(0.2, 0.3, 0.24, 0.48, 0.92, 0, mWhite, bevel=0.03)
s.cyl(0.12, 0.06, 0.18, 0.48, 1.22, 0, mPane, seg=24, bevel=0)
i = R.at(0, 0, -0.85)                                                 # 分豆台：生豆、中烘、深烘三盤
desk(i, 2.3, 0.85, 0.9, mDark)
for k, b in enumerate((mBean3, mBean2, mBean)):
    x = -0.78 + k * 0.52
    i.box(0.46, 0.05, 0.34, x, 0.9, 0.08, mWhite, bevel=0.012)
    i.box(0.4, 0.02, 0.28, x, 0.943, 0.08, b, bevel=0.004)
i.box(0.3, 0.05, 0.28, 0.78, 0.9, 0.08, mSteel, bevel=0.012)           # 磅秤和杯子
i.cyl(0.085, 0.065, 0.12, 0.78, 0.95, 0.06, mCer, seg=24)
i.cyl(0.075, 0.075, 0.01, 0.78, 1.066, 0.06, mBean, seg=24, bevel=0)
for k, (x, z) in enumerate(((-1.62, -1.9), (-1.6, -1.35))):            # 生豆麻袋
    R.cyl(0.24, 0.27, 0.46, x, 0, z, mSack, seg=22, bevel=0.06)
    R.cyl(0.2, 0.2, 0.02, x, 0.455, z, mBean3, seg=22, bevel=0)
u = R.at(-0.55, 0, 2.2)                                                # 試喝和包裝台：一排杯子、手沖壺、裝好的豆袋
desk(u, 2.4, 0.85, 0.78, mDark)
for k, b in enumerate((mBean2, mBean, mBean)):
    u.cyl(0.095, 0.07, 0.1, -0.92 + k * 0.27, 0.78, 0.12, mCer, seg=24)
    u.cyl(0.082, 0.082, 0.008, -0.92 + k * 0.27, 0.877, 0.12, b, seg=24, bevel=0)
u.cyl(0.1, 0.13, 0.2, 0.0, 0.78, 0.0, mSteel, seg=28)
u.cyl(0.03, 0.03, 0.05, 0.0, 0.98, 0.0, mBlack, seg=14)
u.box(0.03, 0.16, 0.03, 0.17, 0.81, 0.0, mBlack, bevel=0.008)
u.cyl(0.012, 0.018, 0.2, -0.17, 0.82, 0.0, mSteel, seg=10, rx=0)
for k, m in enumerate((mCyan, mWhite, mPink)):
    u.box(0.23, 0.34, 0.17, 0.45 + k * 0.28, 0.78, -0.05, m, bevel=0.035, seg=3)
    u.box(0.15, 0.1, 0.006, 0.45 + k * 0.28, 0.88, 0.04, mBlack if m is mWhite else mStone, bevel=0)

# ── 電梯：跟一樓同一個位置 ──
indoor(R)

# ── 做甜點：後面烤箱、水槽、冰箱，中間大理石台，旁邊出爐架，前面試吃桌 ──
b = R.at(3.66, 0, -3.5)
b.box(1.5, 0.86, 0.66, 0, 0, 0, mWhite, bevel=0.015)
b.box(1.54, 0.05, 0.7, 0, 0.86, 0, mStone, bevel=0.012)
for k in range(2):
    b.box(0.71, 0.72, 0.014, -0.37 + k * 0.74, 0.08, 0.333, mWhite, bevel=0.006)
    b.box(0.26, 0.018, 0.022, -0.37 + k * 0.74, 0.7, 0.35, mBlack, bevel=0.004)
ov = b.at(-0.2, 0.91, 0)                                              # 烤箱
ov.box(1.04, 0.8, 0.58, 0, 0, 0, mBlack, bevel=0.03)
ov.box(0.72, 0.48, 0.02, -0.12, 0.13, 0.29, mGlow, bevel=0.01)
ov.box(0.72, 0.025, 0.04, -0.12, 0.68, 0.32, mSteel, bevel=0.008)
for k in range(3):
    ov.cyl(0.032, 0.032, 0.03, 0.4, 0.2 + k * 0.16, 0.3, mSteel, seg=18, rx=PI / 2)
mx = b.at(0.55, 0.91, 0)                                               # 攪拌機
mx.box(0.34, 0.06, 0.46, 0, 0, 0, mPink, bevel=0.025)
mx.box(0.16, 0.42, 0.14, 0, 0.05, -0.15, mPink, bevel=0.04, seg=3)
mx.box(0.2, 0.18, 0.46, 0, 0.42, 0.02, mPink, bevel=0.07, seg=4)
mx.cyl(0.15, 0.1, 0.2, 0, 0.07, 0.08, mSteel, bevel=0.006)
f = R.at(2.48, 0, -3.46)                                              # 冰箱
f.box(0.8, 1.95, 0.74, 0, 0, 0, mAlu, bevel=0.025)
f.box(0.76, 1.16, 0.02, 0, 0.74, 0.37, mAlu, bevel=0.008)
f.box(0.76, 0.66, 0.02, 0, 0.05, 0.37, mAlu, bevel=0.008)
f.box(0.03, 0.6, 0.04, -0.3, 0.86, 0.4, mBlack, bevel=0.008)
f.box(0.03, 0.3, 0.04, -0.3, 0.32, 0.4, mBlack, bevel=0.008)
d = R.at(3.95, 0, -0.85)                                              # 大理石工作台
d.box(2.6, 0.84, 0.86, 0, 0, 0, mDark, bevel=0.012)
d.box(2.8, 0.06, 1.0, 0, 0.84, 0, mStone, bevel=0.014)
d.box(0.46, 0.07, 0.4, 0.0, 0.9, -0.08, mSteel, bevel=0.015)           # 磅秤、盆
d.cyl(0.24, 0.13, 0.2, 0.0, 0.97, -0.08, mCer, seg=36, bevel=0.01)
d.cyl(0.21, 0.19, 0.02, 0.0, 1.13, -0.08, M('batter', '#ffe3a1', 0.6), seg=36, bevel=0)
for k in range(3):                                                    # 三個長條模，裡面是麵糊
    q = d.at(0.52 + k * 0.3, 0.9, 0.02)
    q.box(0.24, 0.16, 0.54, 0, 0, 0, mSteel, bevel=0.015)
    q.box(0.2, 0.012, 0.5, 0, 0.152, 0, (M('batter', '#ffe3a1', 0.6), CAKES[1][0], CAKES[2][1])[k], bevel=0.002)
for k, m in enumerate((mWhite, mCyan)):                               # 粉袋
    d.box(0.26, 0.4, 0.18, -1.15 + k * 0.29, 0.9, -0.22, m, bevel=0.05, seg=3)
d.box(0.6, 0.015, 0.38, -0.78, 0.895, 0.2, mSteel, bevel=0.004)         # 水槽
d.box(0.52, 0.012, 0.3, -0.78, 0.903, 0.2, mBlack, bevel=0.002)
d.cyl(0.02, 0.02, 0.32, -0.44, 0.9, 0.2, mSteel, seg=12)
d.box(0.2, 0.025, 0.025, -0.54, 1.2, 0.2, mSteel, bevel=0.008)
k0 = R.at(5.52, 0, 0.65)                                              # 出爐架：六層烤盤
for x in (-0.3, 0.3):
    for z in (-0.36, 0.36):
        k0.box(0.035, 1.5, 0.035, x, 0.06, z, mSteel, bevel=0.005)
        k0.ball(0.04, x, 0.04, z, mBlack, seg=12)
for n in range(5):
    k0.box(0.6, 0.025, 0.72, 0, 0.22 + n * 0.3, 0, mSteel, bevel=0.005)
    for j in range(2):
        if n < 4:
            cake(k0, -0.15 + j * 0.3, 0.245 + n * 0.3, 0, (n + j) % 3, 0.95)
t = R.at(3.6, 0, 2.2)                                                 # 試吃：三盤蛋糕，盤子前只有號碼
desk(t, 2.5, 0.85, 0.78, mDark)
for k in range(3):
    x = -0.78 + k * 0.78
    t.cyl(0.25, 0.25, 0.022, x, 0.78, -0.05, mCer, seg=36, bevel=0.006)
    cake(t, x, 0.8, -0.05, k, 0.9, 0.5)
    t.box(0.24, 0.18, 0.02, x, 0.78, 0.32, mStone, bevel=0.004, rx=-0.2)
    for j in range(k + 1):                                            # 用點數當號碼
        t.ball(0.02, x - 0.036 * k + j * 0.072, 0.87, 0.343, mBlack, seg=10)

for x, z, k in ((-5.4, 3.25, 0.9), (5.4, 3.3, 0.85), (-2.05, 0.2, 0.75)):
    plant(x, z, k)
bake_and_export('Office', OUT, RES, SAMPLES, wall_z=-40)
