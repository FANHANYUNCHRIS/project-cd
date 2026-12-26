# 咖啡廳二樓（擁有者 2026-12-25）：辦公與休息、咖啡甜點製作、開放倉庫；人物由網頁畫（cafe/street.js 的 worker）。
#   靈感：斜上方看的辦公室、點人看他在做什麼。只學概念，模型全部自己畫。
# 用法（輸出 office.glb＋office-ao.png，再用 Pillow 轉灰階 webp，glb 跑 slim.py）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/office.py -- cafe/models 2048 64
# 位置要對齊 cafe/scene.js 的 SPOT（二樓地板高度 4.12）。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import shell, upper_front, indoor, WIDER, grow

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
OPT['warp'] = grow(lambda z: -2.6, lambda z: 4.385)
OPT['shift'] = lambda x: -WIDER if x < -2.6 else WIDER if x > 5.7 else 0
n1 = len(PARTS)
shell(ROOT, True)

# ── 二樓 ─────────────────────────────────
R = ROOT.at(0, 4.12, 0)
R.box(12.0, 0.02, 8.0, 0, 0, 0, mFloor, bevel=0.004)
R = ROOT.at(0, 4.14, 0)
R.box(12.72, 3.2, 0.4, 0, 0, -4.16, mWall, bevel=0.02)
R.box(12.78, 0.06, 0.46, 0, 3.2, -4.16, mWhite, bevel=0.01)

# 正面是落地窗和陽台，左右兩面都是白牆＋一條長窗、中間沒有柱子（擁有者 2026-12-26：左右要一樣），跟外觀的位置一樣；靠近鏡頭時網頁會把它降下來
upper_front(ROOT, mWindow)
for F, w, ww, n, z in ((R.at(0, 0, 0, PI / 2), 8.1, 7.0, 3, 6.16), (R.at(0, 0, 0, -PI / 2), 8.1, 7.0, 3, 6.16)):
    F.box(w, 0.88, 0.4, 0, 0, z, mWall, bevel=0.01)
    F.box(w, 0.72, 0.4, 0, 2.48, z, mWall, bevel=0.01)
    F.box(w + 0.04, 0.06, 0.46, 0, 3.2, z, mWhite, bevel=0.01)
    for s in (-1, 1):
        F.box((w - ww) / 2, 1.62, 0.4, s * (w + ww) / 4, 0.87, z, mWall, bevel=0.004)
    F.box(ww, 1.6, 0.03, 0, 0.88, z, mWindow, bevel=0)
    for k in range(1, n):
        F.box(0.03, 1.6, 0.07, -ww / 2 + k * ww / n, 0.88, z, mBlack, bevel=0.003)

tag(n1, 'sh_')                                                            # 牆、地板、樓下：從外面看的時候用 outside.py 的，這些收起來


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


# ══ 兩個區域（擁有者 2026-12-25）：左＝辦公區、右＝烘咖啡豆和做甜點（合在一起，中間沒有隔屏） ══
mAlu = M('alu', '#d3d6da', 0.3, 0.7)
mMesh = M('mesh', '#3a3c42', 0.85)
mBean = M('beans', '#4a2f22', 0.7)
mBean2 = M('beans_mid', '#7a4a2c', 0.7)
mBean3 = M('beans_green', '#b9bf94', 0.75)
mSack = M('sack', '#e6e6e8', 0.9)
mGlow = M('oven_glow', '#7a3c16', 0.5, emit='#b8561a', emit_strength=0.45)
mPane = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
OPT['fix'] = True                                                 # 放大後的位置：桌子右邊到隔屏跟左邊到牆一樣是 0.7 公尺（擁有者 2026-12-26：辦公區縮小、甜點區加大）
for x in (-2.94,):                                               # 區域之間：矮玻璃隔屏
    R.box(0.02, 1.16, 3.5, x, 0.06, -2.1, mPane, bevel=0)
    for y in (0, 1.22):
        R.box(0.05, 0.05, 3.54, x, y, -2.1, mBlack, bevel=0.006)
    for z in (-3.84, -2.1, -0.36):
        R.box(0.05, 1.24, 0.05, x, 0, z, mBlack, bevel=0.006)
OPT['fix'] = False
for x, w in ((-4.0, 2.01), (2.55, 2.16)):                              # 牆上兩塊區域牌（字由網頁畫）
    R.box(w, 0.66, 0.05, x, 1.94, -3.93, mBlack, bevel=0.015)   # 高度讓店外的人從玻璃看進來也看得到整塊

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

# ── 後面一整排（擁有者 2026-12-25）。由左到右：落地烘豆機、烤箱（放在層架上）、工作台（水槽、瀝水、攪拌機）、出爐架、門 ──
#   烘豆機是落地式、烤箱放在自己的架子上，都不能放在工作台上。會燙的放一起、上面有排煙罩、離門最遠；
#   工作台把水槽放在熱的和插電的攪拌機中間；冰箱改放右側倉庫；走道淨空 1.2 公尺以上；滅火器在門邊。
b = R.at(1.62, 0, -3.55)
b.box(3.16, 0.86, 0.75, 0, 0, -0.045, mWhite, bevel=0.015)
for w, dd, x, z in ((0.34, 0.77, -1.43, -0.035), (2.32, 0.77, 0.44, -0.035), (0.56, 0.19, -0.99, -0.325), (0.56, 0.12, -0.99, 0.29)):     # 檯面留洞放水槽
    b.box(w, 0.05, dd, x, 0.86, z, mStone, bevel=0.006)
for k in range(4):
    b.box(0.77, 0.72, 0.014, -1.185 + k * 0.79, 0.08, 0.333, mWhite, bevel=0.006)
    b.box(0.34, 0.018, 0.022, -1.185 + k * 0.79, 0.7, 0.35, mBlack, bevel=0.004)
b.box(1.0, 0.03, 0.5, -0.05, 0.93, -0.06, mSteel, bevel=0.006)              # 變長的工作台上多一座放涼架
for x in (-0.47, 0.37):
    b.box(0.03, 0.03, 0.46, x, 0.905, -0.06, mBlack, bevel=0)
for k in range(4):
    n0 = len(PARTS)
    cake(b, -0.42 + k * 0.25, 0.96, -0.06, (0, 1, 2, 0)[k], 0.95)
    tag(n0, 'day_')
mShine = M('shine', '#e6e9ec', 0.28, 0.25)                                # 亮面不鏽鋼
R.box(2.6, 1.95, 0.02, -1.25, 0.05, -3.945, mShine, bevel=0)                 # 熱源後面的不鏽鋼板
mHood, mHood2 = M('hood_a', '#d3d6da', 0.3, 0.7), M('hood_b', '#c9cdd3', 0.25, 0.9)     # hood_ 開頭：後牆降下來時跟著收，才不會懸空
hd = R.at(-1.25, 0, -3.58)                                                 # 排煙罩和煙管
hd.box(2.6, 0.1, 0.78, 0, 2.12, 0, mHood, bevel=0.012)
hd.box(2.0, 0.2, 0.46, 0, 2.22, -0.12, mHood, bevel=0.02)
hd.cyl(0.13, 0.13, 0.78, 0.17, 2.4, -0.1, mHood2, seg=24)
# 落地式滾筒烘豆機（自己畫的造型，不照任何一款）：機座 → 滾筒 → 正前方的圓形冷卻盤，豆子從出豆口直接落進盤子
r = R.at(-1.92, 0, -3.42)
r.box(0.62, 0.1, 0.8, 0, 0, 0, mBlack, bevel=0.02)
r.box(0.56, 0.5, 0.72, 0, 0.1, 0, mWhite, bevel=0.03, seg=3)
for k in range(4):                                                       # 機座兩側的散熱縫
    for s in (-1, 1):
        r.box(0.012, 0.02, 0.36, s * 0.281, 0.24 + k * 0.07, -0.05, mBlack, bevel=0)
r.box(0.4, 0.14, 0.6, 0, 0.58, 0, mBlack, bevel=0.02)
D = 1.0                                                                  # 滾筒中心的高度
r.cyl(0.32, 0.32, 0.66, 0, D - 0.33, -0.02, mWhite, seg=48, bevel=0.015, rx=PI / 2)
for z in (-0.33, 0.29):
    r.cyl(0.345, 0.345, 0.05, 0, D - 0.025, z, mSteel, seg=48, bevel=0.01, rx=PI / 2)
r.cyl(0.315, 0.315, 0.05, 0, D - 0.025, 0.33, mBlack, seg=48, bevel=0.012, rx=PI / 2)             # 前面板
r.cyl(0.165, 0.165, 0.03, 0, D + 0.06 - 0.015, 0.365, mSteel, seg=40, bevel=0.006, rx=PI / 2)          # 觀豆窗；裡面翻滾的豆子由 cafe/scene.js 的 gear() 畫
r.cyl(0.14, 0.14, 0.006, 0, D + 0.06 - 0.003, 0.383, mBlack, seg=40, bevel=0, rx=PI / 2)
r.cyl(0.022, 0.022, 0.22, 0.2, D + 0.0, 0.4, mSteel, seg=14, rx=PI / 2)                            # 取樣棒
r.ball(0.032, 0.2, D + 0.11, 0.53, mBlack, seg=14)
r.box(0.2, 0.17, 0.035, 0, D - 0.28, 0.37, mSteel, bevel=0.008)                                      # 出豆門和把手
r.box(0.025, 0.2, 0.03, -0.15, D - 0.24, 0.39, mBlack, bevel=0.008, rz=0.5)
r.box(0.2, 0.03, 0.26, 0, D - 0.33, 0.46, mSteel, bevel=0.006, rx=0.5)                               # 滑豆槽
r.cyl(0.27, 0.07, 0.26, 0, 1.4, 0.04, mSteel, seg=36, bevel=0.006)                                   # 進豆漏斗
r.cyl(0.075, 0.075, 0.12, 0, 1.3, 0.04, mBlack, seg=20)
n0 = len(PARTS)
r.cyl(0.24, 0.24, 0.012, 0, 1.635, 0.04, mBean3, seg=32, bevel=0)
tag(n0, 'day_')
r.tube([(0, D + 0.2, -0.36), (0, 1.55, -0.36), (0, 2.14, -0.32)], 0.06, mHood2)                      # 排煙管接到上面的罩子
r.box(0.05, 0.42, 0.3, -0.36, 0.84, 0.1, mBlack, bevel=0.012)                                        # 側邊的控制箱
r.box(0.26, 0.17, 0.03, -0.42, 1.13, 0.3, mBlack, bevel=0.01, rx=-0.2)
r.box(0.21, 0.12, 0.006, -0.42, 1.155, 0.318, mScreen, bevel=0, rx=-0.2)
c = r.at(0, 0, 0.8)                                                      # 冷卻盤：在正前方，自己有腳
c.cyl(0.13, 0.2, 0.42, 0, 0.02, 0, mBlack, seg=32, bevel=0.01)
c.cyl(0.38, 0.34, 0.15, 0, 0.44, 0, mWhite, seg=56, bevel=0.012)
c.cyl(0.395, 0.395, 0.03, 0, 0.575, 0, mSteel, seg=56, bevel=0.008)
n0 = len(PARTS)
c.cyl(0.35, 0.35, 0.02, 0, 0.592, 0, mBean2, seg=48, bevel=0)
tag(n0, 'day_')
c.cyl(0.035, 0.035, 0.08, 0, 0.6, 0, mSteel, seg=16)
# 攪拌臂和上面一顆顆的豆子會轉，由 cafe/scene.js 的 gear() 畫
# 烤箱放在自己的層架上；下面幾層放剛出爐的
ov = R.at(-0.52, 0, -3.5)
for x in (-0.47, 0.47):
    for z in (-0.33, 0.33):
        ov.box(0.045, 0.94, 0.045, x, 0.04, z, mBlack, bevel=0.005)
        ov.cyl(0.035, 0.045, 0.04, x, 0, z, mSteel, seg=14)
ov.box(1.0, 0.04, 0.74, 0, 0.94, 0, mSteel, bevel=0.006)
for n, y in enumerate((0.16, 0.54)):
    ov.box(0.92, 0.022, 0.68, 0, y, 0, mSteel, bevel=0.004)
    for sx in (-0.225, 0.225):
        ov.box(0.42, 0.03, 0.6, sx, y + 0.024, 0, mBlack, bevel=0.008)
        for k in range(2):
            n0 = len(PARTS)
            cake(ov, sx - 0.105 + k * 0.21, y + 0.045, 0.02, (0, 1, 2, 0)[(n * 2 + k + (sx > 0)) % 4], 0.98)
            tag(n0, 'day_')
ov.box(0.98, 0.76, 0.66, 0, 0.98, 0, mBlack, bevel=0.03, seg=3)
ov.box(0.7, 0.5, 0.02, -0.11, 1.12, 0.325, mGlow, bevel=0.008)
mLoaf, mLoaf2 = M('loaf_hot', '#f0a94e', 0.7, emit='#ff9a3c', emit_strength=0.18), M('loaf_dark', '#6b3a22', 0.7, emit='#ff7a2c', emit_strength=0.08)
for n in range(3):                                                       # 爐內三層：烤盤和正在膨脹的磅蛋糕
    y = 1.135 + n * 0.16
    ov.box(0.67, 0.012, 0.016, -0.11, y, 0.338, mShine, bevel=0)
    for k in range(4):
        n0 = len(PARTS)
        ov.box(0.135, 0.05, 0.02, -0.35 + k * 0.16, y + 0.012, 0.336, mBlack, bevel=0.006)
        tag(n0, 'day_')                                                  # 打烊時烤模也收走，爐內是空的
        ov.ball(0.062, -0.35 + k * 0.16, y + 0.062, 0.336, mLoaf2 if n == 1 else mLoaf, sy=0.62, sz=0.2, seg=24)
ov.box(0.62, 0.014, 0.012, -0.11, 1.6, 0.338, M('oven_lamp', '#fff1d6', 0.4, emit='#ffe2b0', emit_strength=1.0), bevel=0)
ov.box(0.72, 0.028, 0.045, -0.11, 1.655, 0.36, mSteel, bevel=0.01)
ov.box(0.17, 0.09, 0.01, 0.37, 1.56, 0.33, mScreen, bevel=0)
for k in range(2):
    ov.cyl(0.036, 0.036, 0.035, 0.37, 1.24 + k * 0.16, 0.34, mSteel, seg=20, rx=PI / 2)
sk = R.at(0.63, 0.87, -3.55)                                              # 水槽
sk.box(0.54, 0.02, 0.44, 0, 0, 0, mSteel, bevel=0)
for w, dd, x, z in ((0.02, 0.46, -0.27, 0), (0.02, 0.46, 0.27, 0), (0.56, 0.02, 0, -0.22), (0.56, 0.02, 0, 0.22)):
    sk.box(w, 0.05, dd, x, 0.005, z, mSteel, bevel=0)
sk.tube([(0, 0.04, -0.28), (0, 0.4, -0.28), (0, 0.46, -0.22), (0, 0.46, -0.1), (0, 0.38, -0.06)], 0.018, mBlack)
# 升降碗的專業攪拌機：白色為主（擁有者 2026-12-25 指定頂級款的感覺）。造型自己畫，不放品牌名稱
mGloss = M('gloss_white', '#ffffff', 0.18)
mx = R.at(2.66, 0.91, -3.5, -0.6, 1.2)
mx.box(0.38, 0.06, 0.2, 0, 0, -0.15, mGloss, bevel=0.028, seg=5)            # 厚底座：後面一整塊、往前兩隻腳
for s in (-1, 1):
    mx.box(0.095, 0.05, 0.42, s * 0.142, 0, 0.0, mGloss, bevel=0.024, seg=5)
mx.box(0.2, 0.5, 0.15, 0, 0.03, -0.17, mGloss, bevel=0.055, seg=6)           # 粗立柱，兩側收成圓角
mx.cyl(0.108, 0.108, 0.36, 0, 0.36, 0.0, mGloss, seg=48, bevel=0.02, rx=PI / 2)      # 長機頭，前後都是圓的
mx.ball(0.108, 0, 0.54, 0.175, mGloss, sz=0.75, seg=40)
mx.ball(0.108, 0, 0.54, -0.175, mGloss, sz=0.75, seg=40)
mx.cyl(0.11, 0.11, 0.022, 0, 0.529, 0.15, mShine, seg=48, bevel=0.003, rx=PI / 2)      # 一圈不鏽鋼
mx.cyl(0.034, 0.034, 0.03, 0, 0.525, 0.255, mShine, seg=28, rx=PI / 2)                 # 配件孔
mx.cyl(0.05, 0.056, 0.06, 0, 0.39, 0.1, mShine, seg=32)                              # 攪拌軸
for s in (-1, 1):                                                       # 托住碗的兩支臂、調速鈕
    mx.box(0.032, 0.04, 0.28, s * 0.175, 0.232, -0.02, mGloss, bevel=0.012, seg=4)
    mx.cyl(0.018, 0.018, 0.02, s * 0.115, 0.535, -0.06, mBlack, seg=20, rz=PI / 2)
mx.box(0.38, 0.045, 0.06, 0, 0.23, -0.14, mGloss, bevel=0.016, seg=4)
mx.ball(0.1575, 0, 0.185, 0.1, mShine, sy=0.76, seg=48)                      # 圓底的不鏽鋼碗
mx.cyl(0.158, 0.1565, 0.115, 0, 0.18, 0.1, mShine, seg=48, bevel=0)
mx.cyl(0.164, 0.164, 0.012, 0, 0.289, 0.1, mShine, seg=56, bevel=0.004)
# 碗裡的麵糰和攪拌鉤會轉，由 cafe/scene.js 的 gear() 畫
mx.tube([(0.155, 0.27, 0.13), (0.215, 0.265, 0.15), (0.222, 0.2, 0.152), (0.205, 0.145, 0.147), (0.142, 0.14, 0.127)], 0.011, mShine)      # 碗的把手
mx.tube([(0.1, 0.2, -0.17), (0.16, 0.2, -0.17), (0.175, 0.3, -0.15)], 0.011, mShine)       # 升降碗的把手
mx.ball(0.022, 0.175, 0.31, -0.148, mBlack, seg=16)
R.box(0.34, 0.12, 0.08, 4.2, 2.95, -3.92, mWhite, bevel=0.012)                 # 緊急照明燈
for s in (-1, 1):
    R.cyl(0.05, 0.05, 0.05, 4.2 + s * 0.1, 2.88, -3.88, mScreen, seg=16)
# 辦公桌前方的員工休息角落，保留桌椅、文件櫃和通往工作區的路。
OPT['fix'] = True
lounge = R.at(-4.35, 0, 3.24, PI)
lounge.box(2.22, 0.23, 0.80, 0, 0.10, 0, mDark, bevel=0.055)
lounge.box(2.22, 0.64, 0.20, 0, 0.23, -0.34, mMesh, bevel=0.065)
for side in (-1, 1):
    lounge.box(0.14, 0.42, 0.79, side * 1.04, 0.16, 0, mMesh, bevel=0.05)
    lounge.box(0.95, 0.14, 0.64, side * 0.48, 0.32, 0.08, mSack, bevel=0.045)
    lounge.box(0.93, 0.43, 0.18, side * 0.48, 0.45, -0.16, mSack, bevel=0.055, rx=-0.15)
lounge.box(0.35, 0.34, 0.14, -0.72, 0.45, 0.06, mCyan, bevel=0.05, rz=-0.24)
lounge.cyl(0.18, 0.26, 0.39, 0, 0, 1.16, mDark, seg=18)
lounge.cyl(0.38, 0.38, 0.04, 0, 0.39, 1.16, mWhite, seg=24)
for dx in (-0.12, 0.12):
    lounge.cyl(0.048, 0.037, 0.09, dx, 0.43, 1.16, mCer, seg=14)
    lounge.cyl(0.041, 0.041, 0.005, dx, 0.52, 1.16, mBean, seg=14)

# 右側開放倉庫，門前 z < -1.45 留空。櫃體最前緣 x=5.96，甜點桌到櫃前保留 1.86 公尺。
store = R.at(6.39, 0, 0, -PI / 2)
dry = store.at(-0.76, 0, 0)
for x in (-0.59, 0.59):
    for z in (-0.29, 0.29):
        dry.box(0.04, 1.92, 0.04, x, 0, z, mDark, bevel=0)
for level in range(5):
    y = 0.18 + 0.42 * level
    dry.box(1.22, 0.045, 0.62, 0, y, 0, mAlu, bevel=0)
    if level < 4:
        for j in range(2):
            x = 0.53 * (j - 0.5)
            dry.box(0.49, 0.27, 0.46, x, y + 0.045, 0, mBox, bevel=0.012, seg=1)
            dry.box(0.50, 0.032, 0.47, x, y + 0.315, 0, mStem, bevel=0)
            dry.box(0.20, 0.064, 0.008, x, y + 0.19, 0.23, mBlack, bevel=0)
# 分開的冷藏、冷凍直立櫃，各附溫度顯示、紀錄卡與下方通風柵。
for x, accent in ((0.38, mCyan), (1.29, mScreen)):
    f = store.at(x, 0, 0)
    f.box(0.78, 0.18, 0.63, 0, 0, 0, mDark, bevel=0)
    f.box(0.84, 1.82, 0.70, 0, 0.17, 0, mAlu, bevel=0.02)
    f.box(0.81, 1.51, 0.045, 0, 0.24, 0.36, mWhite, bevel=0.01)
    f.box(0.035, 0.68, 0.045, -0.32, 0.77, 0.40, mBlack)
    f.box(0.75, 0.15, 0.03, 0, 1.79, 0.36, mDark, bevel=0)
    f.box(0.16, 0.06, 0.012, 0.21, 1.83, 0.38, accent, bevel=0)
    f.box(0.20, 0.27, 0.01, 0.17, 1.20, 0.386, mSack, bevel=0)
    for i in range(4):
        f.box(0.14, 0.014, 0.006, 0.17, 1.25 + i * 0.05, 0.393, mStem, bevel=0)
        f.box(0.70, 0.009, 0.015, 0, 0.04 + i * 0.03, 0.32, mAlu, bevel=0)
# 清潔用品獨立封閉櫃，實心隔板與鎖具，與食品櫃間保留空隙。
locker = store.at(3.03, 0, 0)
locker.box(0.68, 1.87, 0.60, 0, 0, 0, mDark, bevel=0.015)
locker.box(0.62, 1.75, 0.04, 0, 0.06, 0.31, mStem)
locker.box(0.035, 0.30, 0.05, -0.21, 0.78, 0.35, mBlack)
locker.cyl(0.036, 0.036, 0.026, -0.21, 1.14, 0.34, mSteel, rx=PI / 2, seg=12)
locker.box(0.012, 0.032, 0.01, -0.21, 1.135, 0.355, mBlack, bevel=0)
OPT['fix'] = False
fe = R.at(4.24, 0, -3.84)                                                 # 滅火器
mRed = M('red', '#d8343c', 0.4)
fe.cyl(0.075, 0.075, 0.42, 0, 0.3, 0, mRed, seg=20, bevel=0.02)
fe.cyl(0.03, 0.03, 0.06, 0, 0.72, 0, mBlack, seg=12)
fe.box(0.05, 0.03, 0.13, 0, 0.78, 0.03, mBlack, bevel=0.006)
fe.box(0.09, 0.14, 0.004, 0, 0.42, 0.075, mStone, bevel=0)

# ── 電梯的門：跟一樓同一個位置 ──
indoor(R)


def island(x, top, under):                                               # 前面只有兩張大桌子（擁有者 2026-12-25）：左咖啡、右甜點
    F = R.at(x, 0, 0.7)
    F.box(1.4, 0.06, 3.4, 0, 0.84, 0, top, bevel=0.014)
    F.box(1.2, 0.04, 3.1, 0, 0.2, 0, under, bevel=0.008)                      # 底下一層放東西
    for sx in (-0.6, 0.6):
        for sz in (-1.58, 0, 1.58):
            F.box(0.06, 0.84, 0.06, sx, 0, sz, mBlack, bevel=0.006)
    return F


c = island(-0.5, mDark, mBlack)                                            # 做咖啡的桌子：分豆 → 沖煮 → 試喝 → 包裝
n0 = len(PARTS)
for k, n in enumerate((mBean3, mBean2, mBean)):
    c.box(0.36, 0.05, 0.46, -0.42 + k * 0.42, 0.9, -1.32, mWhite, bevel=0.012)
    c.box(0.3, 0.02, 0.4, -0.42 + k * 0.42, 0.943, -1.32, n, bevel=0.004)
c.box(0.24, 0.32, 0.28, -0.44, 0.9, -0.66, mWhite, bevel=0.03)              # 磨豆機
c.cyl(0.07, 0.13, 0.2, -0.44, 1.22, -0.66, mPane, seg=24, bevel=0)
c.cyl(0.1, 0.13, 0.2, 0.0, 0.9, -0.66, mSteel, seg=28)                     # 細口壺
c.cyl(0.03, 0.03, 0.05, 0.0, 1.1, -0.66, mBlack, seg=14)
c.box(0.03, 0.16, 0.03, 0.17, 0.93, -0.66, mBlack, bevel=0.008)
c.box(0.3, 0.035, 0.28, 0.45, 0.9, -0.66, mSteel, bevel=0.01)                # 磅秤、濾杯和壺
c.cyl(0.1, 0.06, 0.16, 0.45, 0.94, -0.66, mPane, seg=24, bevel=0)
c.cyl(0.09, 0.09, 0.05, 0.45, 0.945, -0.66, mBean, seg=24, bevel=0)
c.cyl(0.04, 0.11, 0.12, 0.45, 1.1, -0.66, mCyan, seg=28)
for k in range(6):                                                       # 試喝的六杯
    x, z, n = -0.36 + (k % 3) * 0.36, -0.08 + (k // 3) * 0.32, (mBean2, mBean, mBean)[k % 3]
    c.cyl(0.07, 0.1, 0.1, x, 0.9, z, mCer, seg=24)
    c.cyl(0.085, 0.085, 0.008, x, 0.998, z, n, seg=24, bevel=0)
for k in range(8):                                                       # 裝好的豆袋
    m = (mCyan, mWhite, mPink, mWhite, mWhite, mPink, mWhite, mCyan)[k]
    x, z = -0.45 + (k % 4) * 0.3, 0.86 + (k // 4) * 0.42
    c.box(0.23, 0.34, 0.17, x, 0.9, z, m, bevel=0.035, seg=3)
    c.box(0.15, 0.1, 0.006, x, 1.0, z + 0.09, mBlack if m is mWhite else mStone, bevel=0)
tag(n0, 'day_')
for k in range(4):                                                       # 桌下：生豆袋
    c.box(0.9, 0.3, 0.56, 0, 0.24, -1.15 + k * 0.76, mSack, bevel=0.09, seg=4)
d = island(3.4, mStone, mSteel)                                           # 做甜點的桌子：秤料、攪拌 → 入模 → 放涼 → 試吃
# 桌面後三分之二會跟著台北時間換（備料、出爐、包裝、收工），由 cafe/scene.js 的 SHIFT 畫，這裡留空
n0 = len(PARTS)
for k in range(3):                                                       # 試吃：三盤蛋糕，盤子前只有號碼
    x = -0.45 + k * 0.45
    d.cyl(0.2, 0.2, 0.022, x, 0.9, 0.98, mCer, seg=36, bevel=0.006)
    cake(d, x, 0.92, 0.98, k, 0.78, 0.5)
    d.box(0.2, 0.15, 0.02, x, 0.9, 1.36, mStone, bevel=0.004, rx=-0.2)
    for n in range(k + 1):                                               # 用點數當號碼
        d.ball(0.018, x - 0.032 * k + n * 0.064, 0.975, 1.383, mBlack, seg=10)
tag(n0, 'day_')
for k in range(3):                                                       # 桌下：盆子和烤模
    d.cyl(0.26, 0.17, 0.2, -0.25, 0.24, -1.1 + k * 0.7, mAlu, seg=30, bevel=0.01)
    d.box(0.3, 0.16, 0.5, 0.32, 0.24, -1.1 + k * 0.7, mSteel, bevel=0.015)
k0 = R.at(3.66, 0, -3.46)                                              # 出爐架：六層烤盤
for x in (-0.3, 0.3):
    for z in (-0.36, 0.36):
        k0.box(0.035, 1.5, 0.035, x, 0.06, z, mSteel, bevel=0.005)
        k0.ball(0.04, x, 0.04, z, mBlack, seg=12)
for n in range(5):
    k0.box(0.6, 0.025, 0.72, 0, 0.22 + n * 0.3, 0, mSteel, bevel=0.005)
    for j in range(2):
        if n < 4:
            n0 = len(PARTS)
            cake(k0, -0.15 + j * 0.3, 0.245 + n * 0.3, 0, (n + j) % 3, 0.95)
            tag(n0, 'day_')

for x, z, k in ((-5.4, 3.25, 0.9), (5.4, 2.26, 0.60)):
    plant(x, z, k)
OPT['fix'] = True
plant(-2.94, 0.2, 0.75)
OPT['fix'] = False
bake_and_export('Office', OUT, RES, SAMPLES, wall_z=-40)
