# 咖啡廳 2 樓：咖啡甜點製作區（16 公尺正方體，擁有者 2026-12-27；平面圖 design/plans/cube/2 樓）。整層打通、不隔間；後面是更衣洗手、倉庫。外牆、樓梯、電梯在 cube.py。
# 用法（輸出 office.glb＋office-ao.png，再用 Pillow 轉灰階 webp，glb 跑 slim.py）：blender -b --factory-startup -P tools/blender/office.py -- <輸出資料夾> 2048 128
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

Y = F[2]
floor(2)
n1 = len(PARTS)
balcony()
tag(n1, 'sh_')
envelope(2)
core(2, extra=[(-4.0, -7.1, -3.9, -4.4), (-2.8, -7.1, -2.7, -4.4), (4.9, -7.7, 7.6, -7.6), (4.9, -10, 5.0, -7.6)],
     holes=[(-4.0, -3.9, -5.4, -4.5, 0, 2.2), (-2.8, -2.7, -5.4, -4.5, 0, 2.2), (-6.6, -5.5, -4.4, -4.2, 0, 2.2), (1.4, 1.6, -7.4, -6.0, 0, 2.4), (5.8, 6.7, -7.7, -7.6, 0, 2.1),
            (1.7, 2.5, -4.4, -4.2, 0.9, 1.7), (5.6, 7.0, -4.4, -4.2, 0.9, 1.9)])
R = ROOT.at(0, Y, 0)
leaf(-1.9, -4.3, 1.1, 2.3, Y, 'z', dWhite, bar=True)                             # 走道門：平時不開，逃生專用
opening(-0.9, -6.0, 1.2, 2.3, Y, 'x')
slider(1.5, -6.7, 1.4, 2.4, Y, 'x', False)
opening(-3.95, -4.95, 0.9, 2.2, Y, 'x')
opening(-2.75, -4.95, 0.9, 2.2, Y, 'x')
opening(-6.05, -4.3, 1.1, 2.2, Y, 'z')                                            # 更衣洗手 → 製作區
leaf(6.25, -7.65, 0.9, 2.1, Y, 'z', M('bdoor_steel', '#c9cdd3', 0.25, 0.9))
G2 = ROOT.at(6.3, Y, -4.3)                                                        # 物料傳遞口：東西過得去，人不能過
for s in (-1, 1):
    G2.box(0.05, 1.0, 0.26, s * 0.7, 0.9, 0, dBlack, bevel=0)
for y in (0.87, 1.88):
    G2.box(1.45, 0.04, 0.3, 0, y, 0, dBlack, bevel=0)
G2.box(1.36, 0.95, 0.02, 0, 0.92, -0.05, M('bdoor_frost', '#d5e3e6', 0.35), bevel=0)
R.box(0.92, 0.94, 0.06, 2.1, 0.83, -4.185, dBlack, bevel=0.01)                      # 小菜梯
for y in (0.9, 1.31):
    R.box(0.78, 0.39, 0.03, 2.1, y, -4.15, dWhite, bevel=0.004)
R.box(2.6, 0.66, 0.05, 0.75, 2.5, -4.17, dBlack, bevel=0.015)                      # 區域牌（字由網頁畫）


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

# ── 後牆由左到右（平面圖 design/plans/cube-104/2 樓）：洗手 → 烘豆機 → 集銀皮 →（逃生門）→ 出爐冷卻架 → 急速冷卻 → 小菜梯 → 烤箱 → 攪拌機 → 物料傳遞口 ──
sink(R.at(-5.16, 0, -3.95), 0.52, 0.46)
R.box(0.025, 1.35, 0.56, -4.86, 0, -3.91, M('door_white', '#f4f4f2', 0.4), bevel=0.004)              # 擋水板：洗手的水不會噴到烘豆機
mShine = M('shine', '#e6e9ec', 0.28, 0.25)                                # 亮面不鏽鋼
mHood, mHood2 = M('hood_a', '#d3d6da', 0.3, 0.7), M('hood_b', '#c9cdd3', 0.25, 0.9)     # hood_ 開頭：後牆降下來時跟著收，才不會懸空
for x, w in ((-4.2, 1.3), (3.32, 1.36)):                                       # 熱源後面的不鏽鋼板、排煙罩
    R.box(w, 1.95, 0.02, x, 0.05, -4.185, M('hood_c', '#e6e9ec', 0.28, 0.25), bevel=0)
    hd = R.at(x, 0, -3.75)
    hd.box(w, 0.1, 0.86, 0, 2.3, 0, mHood, bevel=0.012)
    hd.box(w * 0.75, 0.2, 0.5, 0, 2.4, -0.14, mHood, bevel=0.02)
# 兩支煙管貼著牆高高走到中間，進管道間直直通到屋頂
for x in (-4.2, 3.32):
    R.cyl(0.13, 0.13, 0.74, x, 2.55, -3.98, mHood2, seg=24)
    R.ball(0.135, x, 3.3, -3.98, mHood2, seg=20)
for a, b in ((-4.2, -0.1), (0.7, 3.32)):
    n = b - a
    R.cyl(0.13, 0.13, n, (a + b) / 2, 3.3 - n / 2, -3.98, mHood2, seg=24, rz=PI / 2)
for x in (-0.1, 0.7):
    R.ball(0.135, x, 3.3, -3.98, mHood2, seg=20)
    R.cyl(0.13, 0.13, 0.42, x, 3.09, -4.15, mHood2, seg=24, rx=PI / 2)
R.box(0.03, 1.5, 0.72, 2.6, 0, -3.83, M('door_white', '#f4f4f2', 0.4), bevel=0.004)                # 隔熱板：小菜梯和烤箱之間
# 落地式滾筒烘豆機（自己畫的造型，不照任何一款）：機座 → 滾筒 → 正前方的圓形冷卻盤，豆子從出豆口直接落進盤子
r = R.at(-4.2, 0, -3.72)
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
cf = R.at(-3.25, 0, -3.8)                                                 # 集銀皮：旋風筒和收集桶
cf.cyl(0.2, 0.2, 0.55, 0, 1.15, 0, mSteel, seg=32, bevel=0.01)
cf.cyl(0.2, 0.06, 0.4, 0, 0.75, 0, mSteel, seg=32, bevel=0)
cf.cyl(0.22, 0.2, 0.6, 0, 0.04, 0, mBlack, seg=28, bevel=0.012)
for x in (-0.21, 0.21):
    cf.box(0.03, 1.2, 0.03, x, 0, -0.18, mBlack, bevel=0)
cf.tube([(-0.15, 1.6, 0), (-0.4, 1.6, -0.05), (-0.66, 1.6, -0.1)], 0.05, mHood2)
ov = R.at(3.32, 0, -3.78)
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
# 升降碗的專業攪拌機：白色為主（擁有者 2026-12-25 指定頂級款的感覺）。造型自己畫，不放品牌名稱
mGloss = M('gloss_white', '#ffffff', 0.18)
bench(R.at(4.75, 0, -3.78), 1.2, 0.76)
mx = R.at(4.75, 0.91, -3.75, -0.6, 1.2)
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
def island(x, top, under):                                               # 三張大桌子一樣大、左右對稱（擁有者 2026-12-27）：左咖啡、中甜點、右裝飾包裝
    F = R.at(x, 0, 0.5)
    F.box(1.5, 0.06, 3.8, 0, 0.84, 0, top, bevel=0.014)
    F.box(1.3, 0.04, 3.5, 0, 0.2, 0, under, bevel=0.008)                      # 底下一層放東西
    for sx in (-0.66, 0.66):
        for sz in (-1.8, 0, 1.8):
            F.box(0.06, 0.84, 0.06, sx, 0, sz, mBlack, bevel=0.006)
    return F


c = island(-4.6, mDark, mBlack)                                            # 做咖啡的桌子：分豆 → 沖煮 → 試喝 → 包裝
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
d = island(0, mStone, mSteel)                                           # 做甜點的桌子：秤料、攪拌 → 入模 → 放涼 → 試吃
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
for k in range(4):                                                         # 桌下：成品包材，密閉的箱子
    d.box(0.9, 0.26, 0.6, 0, 0.24, -1.3 + k * 0.86, mBox, bevel=0.012)
# 急速冷卻、成品冷藏：上下兩個門
fridge(R.at(0.95, 0, -3.82), 1.1, 0.72)
R.box(0.3, 0.1, 0.01, 0.95, 1.78, -3.42, mScreen, bevel=0)
for K in (-0.68, 0.02):                                                       # 出爐冷卻架：兩台，六層烤盤
    k0 = R.at(K, 0, -3.78)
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


e = island(4.6, mStone, mSteel)                                            # 攪拌、整型：桌面跟著時間換（scene.js），前面固定放磅秤和分色的原料盒
n0 = len(PARTS)
e.box(0.34, 0.05, 0.32, -0.42, 0.9, 1.35, mSteel, bevel=0.01)
e.box(0.2, 0.1, 0.03, -0.42, 0.9, 1.55, mBlack, bevel=0.006)
e.cyl(0.13, 0.08, 0.1, -0.42, 0.95, 1.35, mCer, seg=28)
for k in range(3):
    for j in range(2):
        e.box(0.24, 0.15, 0.26, -0.02 + k * 0.28, 0.9, 1.2 + j * 0.34, mWhite, bevel=0.012)
        e.box(0.245, 0.03, 0.265, -0.02 + k * 0.28, 1.05, 1.2 + j * 0.34, (mBlack, mCyan, mPink)[k], bevel=0.008)
tag(n0, 'day_')
for k in range(3):                                                         # 桌下：盆子、烤模
    e.cyl(0.26, 0.17, 0.2, -0.25, 0.24, -1.1 + k * 0.7, mAlu, seg=30, bevel=0.01)
    e.box(0.3, 0.16, 0.5, 0.32, 0.24, -1.1 + k * 0.7, mSteel, bevel=0.015)
for k in range(3):                                                         # 過敏原專用盒：分色、有蓋
    e.box(0.36, 0.2, 0.4, -0.4 + k * 0.4, 0.24, 1.45, (mCyan, mPink, mBlack)[k], bevel=0.02)
# ── 兩側靠窗（擁有者 2026-12-27：機器不可以擋玻璃）：左右一樣長的矮櫃，高 0.88，窗台 0.9，檯面不放東西；冷藏、冷凍做在右邊檯面下 ──
mInk = M('sink_in', '#8b9299', 0.4)
for s in (-1, 1):
    q = R.at(s * 7.25, 0, -0.1, -s * PI / 2)                                 # 櫃子自己的左右：u＝離中心多遠，z＝-0.1 ＋ s × u
    q.box(5.0, 0.84, 0.6, 0, 0, 0, mWhite, bevel=0.012)
    q.box(5.02, 0.04, 0.62, 0, 0.84, 0, mDark if s < 0 else mSteel, bevel=0.006)
    for a, b, n, m in (((-2.5, -1.65, 1, mWhite), (-1.63, -0.15, 2, mSteel), (-0.13, 1.75, 3, mWhite), (1.77, 2.5, 1, mWhite)) if s > 0 else ((-2.5, -0.02, 3, mWhite), (0.0, 2.5, 3, mWhite))):
        for k in range(n):                                                  # 右：食材水槽｜生料冷藏｜三槽洗器具｜瀝乾；左：咖啡器具、乾淨器具
            w = (b - a) / n
            q.box(w - 0.03, 0.72, 0.014, a + (k + 0.5) * w, 0.06, 0.303, m, bevel=0.005)
            q.box(0.24, 0.018, 0.02, a + (k + 0.5) * w, 0.68, 0.32, mBlack, bevel=0.003)
    if s > 0:
        for x, w in ((-2.075, 0.6), (0.18, 0.5), (0.81, 0.5), (1.44, 0.5)):
            q.box(w, 0.006, 0.38, x, 0.88, 0.04, mInk, bevel=0)
            q.tube([(x, 0.88, -0.2), (x, 1.02, -0.2), (x, 1.04, -0.1), (x, 0.99, -0.06)], 0.012, mBlack)
        for k in range(6):
            q.box(0.6, 0.008, 0.012, 2.135, 0.885, -0.2 + k * 0.08, mSteel, bevel=0)
# ── 倉庫：冷藏庫、冷凍櫃、層架、秤料桌 ──
rack(R.at(2.72, 0, -9.7), 2.15, 0.5)
rack(R.at(1.87, 0, -8.45, PI / 2), 1.5, 0.45)
fridge(R.at(4.35, 0, -9.52), 0.9, 0.85)
rack(R.at(6.28, 0, -9.7), 2.3, 0.45)
rack(R.at(7.33, 0, -8.55, -PI / 2), 1.5, 0.45)
w = R.at(3.82, 0, -4.82)
bench(w, 2.15, 0.65)
w.box(0.4, 0.05, 0.36, -0.6, 0.9, 0, mSteel, bevel=0.01)
w.box(0.18, 0.12, 0.03, -0.6, 0.98, -0.18, mBlack, bevel=0.006)
for k in range(3):
    w.box(0.34, 0.24, 0.38, 0.1 + k * 0.38, 0.9, 0, (mSack, mWhite, mSack)[k], bevel=0.05, seg=3)
# ── 更衣洗手：進製作區前一定會經過 ──
for k in range(5):
    R.box(0.51, 1.85, 0.48, -7.28 + k * 0.53, 0, -6.82, mWhite, bevel=0.01)
    R.box(0.02, 0.2, 0.03, -7.1 + k * 0.53, 0.95, -6.57, mBlack, bevel=0.004)
sink(R.at(-7.3, 0, -5.4, PI / 2), 1.5, 0.55)
R.box(0.8, 1.8, 0.45, -3.35, 0, -6.82, mDark, bevel=0.012)
for x, z, ry in ((-2.6, -4.08, 0), (7.3, -4.08, 0), (1.72, -5.55, PI / 2)):
    extinguisher(R.at(x, 0, z, ry))
for x in (-0.9, 5.0):
    lamp(R.at(x, 3.0, -4.12))
bake_and_export('Office', OUT, RES, SAMPLES, wall_z=-40)
