# 虛擬店 01 咖啡區（擁有者 2026-12-03 第五版配置）：
#   後排從左到右：橫式烘豆機 → 圓盤冷卻盤（豆子在上面轉，網頁裡動）→ 整理咖啡豆和包裝的桌子
#   前台往前（靠近下方介紹卡），義式咖啡機和磨豆機朝向店員，所以我們看到的是機器背面；拿掉內用圓桌和椅子。
#   店員會在前台做咖啡、走去烘豆機、再走去後面桌子整理咖啡豆（網頁程式裡走動）。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/coffee_zone.py -- shop/models 2048 160
# 輸出 shop/models/coffeezone.glb、coffeezone-ao.png（再轉 webp）。
# 網頁裡會動的東西的位置要跟這裡對齊：ROASTER、TRAY、COUNTER_Z（shop/index.html 的 01 咖啡區段有同樣的數字）。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()

GOLD = '#b8893f'
mBlack = M('body_white', '#f1f0ed', 0.38)            # 白色機身（擁有者 12-03：白色極簡高科技）
mBlackGloss = M('black_gloss', '#16161a', 0.25, 0.5)
mGold = M('brushed_bronze', '#7a4a2a', 0.32, 0.75)    # 重點色：咖啡色金屬
mSteel = M('steel', '#c9cdd3', 0.22, 0.95)
mSteelDark = M('steel_dark', '#8f959c', 0.3, 0.9)
mWalnut = M('solid_white', '#f4f3f0', 0.3)
mWalnutLight = M('flute_white', '#ebe9e5', 0.35)
mOak = M('oak', '#d8c09c', 0.5)
mStone = M('stone_white', '#f3f0ea', 0.3)
mCeramic = M('ceramic', '#fbfaf7', 0.15)
mCeramicBlack = M('ceramic_black', '#222226', 0.2)
mGlass = M('smoky_glass', '#cfd6dd', 0.08, 0.1, alpha=0.38)
mBean = M('beans', '#5a3520', 0.65)
mBeanLight = M('beans_light', '#7a4a2a', 0.65)
mCoffee = M('coffee', '#6b3f22', 0.2)
mCrema = M('crema', '#f4ead9', 0.4)
mRubber = M('rubber', '#2a2420', 0.8)
mLed = M('led_white', '#ffffff', 0.5, emit='#ffffff', emit_strength=3)
mLedGreen = M('led_green', '#7fe0a8', 0.5, emit='#7fe0a8', emit_strength=3)
mBulb = M('bulb', '#ffe2a8', 0.5, emit='#ffe2a8', emit_strength=6)
mKraft = M('kraft', '#b8895a', 0.75)
mBagBlack = M('bag_black', '#232327', 0.6)
mBagWhite = M('bag_white', '#f1ede6', 0.65)
mLabel = M('label', '#f7f3ea', 0.6)
mCardboard = M('cardboard', '#c9a273', 0.8)

ROASTER = (-1.6, 0, -1.85, 1.1)     # x, y, z, 轉向（正面朝右前方）
TRAY = (-0.55, 0, -1.6)
TABLE_X, TABLE_Z = 1.05, -1.85
COUNTER_Z = 1.15

# ══ 橫式烘豆機 ══════════════════════════════════════
r = ROOT.at(ROASTER[0], ROASTER[1], ROASTER[2], ROASTER[3])
for sx in (-0.4, 0.4):
    for sz in (-0.28, 0.28):
        r.cyl(0.035, 0.03, 0.16, sx, 0, sz, mBlackGloss)
r.box(1.0, 0.64, 0.78, 0, 0.16, 0, mBlack, bevel=0.025)
for dx in (-0.235, 0.235):
    r.box(0.44, 0.5, 0.012, dx, 0.23, 0.392, mBlack, bevel=0.006)
r.box(0.006, 0.5, 0.004, 0, 0.23, 0.398, mRubber, bevel=0)
r.box(0.012, 0.16, 0.02, -0.05, 0.4, 0.405, mSteel, bevel=0.004)
for k in range(6):
    r.box(0.004, 0.03, 0.3, -0.502, 0.3 + k * 0.05, 0, mRubber, bevel=0)
    r.box(0.004, 0.03, 0.3, 0.502, 0.3 + k * 0.05, 0, mRubber, bevel=0)
r.box(1.04, 0.04, 0.82, 0, 0.8, 0, mGold, bevel=0.012)
r.cyl(0.4, 0.4, 0.7, 0, 0.89, -0.04, mGold, seg=64, bevel=0.015, rx=math.pi / 2)
for z in (-0.3, 0.22):
    r.torus(0.405, 0.022, 0, 1.24, z, mBlackGloss)
r.cyl(0.43, 0.43, 0.06, 0, 1.21, 0.33, mBlackGloss, seg=64, bevel=0.012, rx=math.pi / 2)
r.torus(0.11, 0.022, 0.13, 1.33, 0.37, mSteel)
r.torus(0.36, 0.008, 0, 1.24, 0.365, mGold, seg=64)
r.cyl(0.018, 0.018, 0.18, 0.2, 1.06, 0.38, mSteel, rx=math.pi / 2)
r.box(0.05, 0.05, 0.08, 0.2, 1.035, 0.5, mWalnut, bevel=0.012)
r.box(0.2, 0.14, 0.03, -0.12, 0.93, 0.37, mSteel, bevel=0.008)
r.box(0.08, 0.02, 0.04, -0.12, 1.0, 0.39, mBlackGloss, bevel=0.005)
# 出豆槽：從正面斜斜伸到冷卻盤上方
r.box(0.18, 0.02, 0.36, 0.0, 0.84, 0.52, mSteelDark, bevel=0.004, rx=0.4)
for s in (-1, 1):
    r.box(0.012, 0.06, 0.36, 0.09 * s, 0.84, 0.52, mSteelDark, bevel=0.003, rx=0.4)
r.box(0.32, 0.22, 0.03, 0.3, 0.41, 0.405, mBlackGloss, bevel=0.008)
for k in range(3):
    r.cyl(0.014, 0.014, 0.012, 0.2 + k * 0.05, 0.36, 0.425, [mLedGreen, mLed, mGold][k], seg=20, rx=math.pi / 2)
r.cyl(0.3, 0.3, 0.03, 0, 2.0, -0.08, mSteel, bevel=0.006)
r.cyl(0.28, 0.07, 0.36, 0, 1.64, -0.08, mGlass, caps=False, bevel=0)
r.cyl(0.21, 0.08, 0.16, 0, 1.67, -0.08, mBean)
r.cyl(0.07, 0.06, 0.07, 0, 1.58, -0.08, mSteel, bevel=0.004)
r.box(0.16, 0.02, 0.03, 0.1, 1.6, -0.08, mBlackGloss, bevel=0.005)
r.cyl(0.075, 0.075, 1.35, -0.32, 1.5, -0.3, mSteel, bevel=0.004)
for y in (1.85, 2.35):
    r.cyl(0.088, 0.088, 0.04, -0.32, y, -0.3, mBlackGloss, bevel=0.006)
r.cyl(0.075, 0.075, 0.55, -0.32, 2.85, -0.3, mSteel, bevel=0.004)
r.cyl(0.088, 0.088, 0.04, -0.32, 3.0, -0.3, mBlackGloss, bevel=0.006)
r.cyl(0.13, 0.13, 0.5, 0.6, 0.32, -0.25, mSteel, bevel=0.006)
r.cyl(0.13, 0.04, 0.16, 0.6, 0.16, -0.25, mSteel, bevel=0.004)
r.cyl(0.14, 0.14, 0.03, 0.6, 0.82, -0.25, mBlackGloss, bevel=0.006)
r.tube([(0.42, 1.15, -0.25), (0.55, 1.15, -0.25), (0.6, 1.0, -0.25), (0.6, 0.85, -0.25)], 0.04, mSteel)

# ══ 圓盤冷卻盤（攪拌臂、豆子在網頁裡轉） ═════════════════
t = ROOT.at(*TRAY)
t.cyl(0.26, 0.3, 0.6, 0, 0, 0, mBlack, bevel=0.01)
t.box(0.16, 0.12, 0.05, 0, 0.3, 0.27, mBlackGloss, bevel=0.01)
t.cyl(0.44, 0.44, 0.1, 0, 0.6, 0, mSteel, seg=64, bevel=0.008)
t.torus(0.44, 0.012, 0, 0.7, 0, mSteel, axis='y', seg=64)
t.cyl(0.41, 0.41, 0.02, 0, 0.68, 0, mBeanLight, seg=64, bevel=0)
t.cyl(0.03, 0.03, 0.05, 0, 0.69, 0, mBlackGloss)
t.box(0.12, 0.08, 0.1, 0.42, 0.6, 0, mSteelDark, bevel=0.01)          # 出豆閘門
t.box(0.22, 0.14, 0.18, 0.56, 0.42, 0, mSteel, bevel=0.01)            # 接豆桶
t.cyl(0.11, 0.11, 0.2, 0.56, 0.0, 0.0, mSteel, bevel=0.006)

# ══ 整理咖啡豆＋包裝的桌子（後排右） ═══════════════════════
tb = ROOT.at(TABLE_X, 0, TABLE_Z)
tb.box(1.6, 0.04, 0.7, 0, 0.88, 0, mOak, bevel=0.012)                 # 原木桌面
for sx in (-0.73, 0.73):
    for sz in (-0.3, 0.3):
        tb.box(0.045, 0.88, 0.045, sx, 0, sz, mBlackGloss, bevel=0.008)
tb.box(1.5, 0.03, 0.6, 0, 0.25, 0, mOak, bevel=0.008)                 # 下層板
for i in range(3):                                                    # 下層放紙箱
    tb.box(0.36, 0.26, 0.4, -0.5 + i * 0.5, 0.28, 0, mCardboard, bevel=0.01)
    tb.box(0.36, 0.004, 0.06, -0.5 + i * 0.5, 0.54, 0, M('tape', '#d9c7a4', 0.4), bevel=0)
# 挑豆盤：白色淺盤＋一顆顆豆子
tb.box(0.5, 0.03, 0.38, -0.48, 0.92, 0.05, mCeramic, bevel=0.012)
import random
random.seed(7)
for i in range(70):
    x = -0.48 + random.uniform(-0.21, 0.21)
    z = 0.05 + random.uniform(-0.15, 0.15)
    tb.ball(0.016, x, 0.957, z, mBean if i % 3 else mBeanLight, sx=1, sy=0.6, sz=0.75, seg=8, ry=random.uniform(0, 3))
# 磅秤
tb.box(0.26, 0.03, 0.22, -0.08, 0.92, 0.05, mBlackGloss, bevel=0.008)
tb.box(0.2, 0.006, 0.16, -0.08, 0.95, 0.04, mSteel, bevel=0.002)
tb.box(0.08, 0.014, 0.004, -0.08, 0.928, 0.161, mLedGreen, bevel=0)
tb.cyl(0.08, 0.07, 0.07, -0.08, 0.956, 0.04, mSteel, bevel=0.004, caps=True)   # 秤上的量豆杯
tb.cyl(0.072, 0.072, 0.01, -0.08, 1.02, 0.04, mBean, bevel=0)
# 豆子大罐＋鏟子
tb.cyl(0.12, 0.12, 0.34, 0.22, 0.92, -0.18, mGlass, caps=False, bevel=0)
tb.cyl(0.112, 0.112, 0.24, 0.22, 0.922, -0.18, mBean)
tb.cyl(0.125, 0.125, 0.035, 0.22, 1.26, -0.18, mWalnutLight, bevel=0.008)
tb.box(0.05, 0.03, 0.18, 0.12, 0.92, 0.14, mSteel, bevel=0.01, ry=0.5)
# 封口機
tb.box(0.36, 0.08, 0.14, 0.32, 0.92, 0.18, mBagWhite, bevel=0.02)
tb.box(0.34, 0.03, 0.05, 0.32, 1.0, 0.14, mBlackGloss, bevel=0.01, rx=-0.15)
tb.box(0.05, 0.012, 0.004, 0.44, 0.95, 0.251, mLed, bevel=0)
# 包裝好的咖啡豆袋（站立袋，有標籤和排氣閥，不放品牌標誌）
def bag(f, x, z, mat, h=0.26, ry=0):
    b = f.at(x, 0.92, z, ry)
    b.box(0.16, h, 0.08, 0, 0, 0, mat, bevel=0.02, seg=3)
    b.box(0.16, 0.03, 0.03, 0, h - 0.005, 0, mat, bevel=0.006)
    b.box(0.11, 0.09, 0.004, 0, h * 0.32, 0.041, mLabel, bevel=0)
    b.box(0.11, 0.012, 0.005, 0, h * 0.32 + 0.065, 0.041, mGold, bevel=0)
    b.cyl(0.012, 0.012, 0.006, 0, h * 0.75, 0.041, mRubber, seg=16, rx=math.pi / 2)
for i, (mat, h) in enumerate(((mKraft, 0.26), (mBagBlack, 0.28))):
    bag(tb, 0.5 + i * 0.17, -0.15, mat, h)
bag(tb, 0.64, 0.17, mBagWhite, 0.22, ry=0.35)
# 牆上兩層架：包好的豆子、豆罐；架子下有燈條
def bags_row(f, n, mats_):
    for i in range(n):
        mat = mats_[i % len(mats_)]
        b = f.at(-0.55 + i * 0.22, 0.035, 0.02)
        b.box(0.15, 0.24, 0.08, 0, 0, 0, mat, bevel=0.02, seg=3)
        b.box(0.15, 0.025, 0.03, 0, 0.235, 0, mat, bevel=0.006)
        b.box(0.1, 0.08, 0.004, 0, 0.08, 0.041, mLabel, bevel=0)
        b.box(0.1, 0.01, 0.005, 0, 0.14, 0.041, mGold, bevel=0)
for k, y in enumerate((1.55, 2.1)):
    sh = ROOT.at(TABLE_X, y, -2.2)
    sh.box(1.5, 0.035, 0.26, 0, 0, 0, mOak, bevel=0.008)
    for sx in (-0.6, 0.6):
        sh.box(0.03, 0.12, 0.2, sx, -0.12, -0.03, mBlackGloss, bevel=0.005)
    sh.box(1.3, 0.012, 0.02, 0, -0.012, 0.1, M('led_warm', '#ffe7bf', 0.5, emit='#ffe7bf', emit_strength=4), bevel=0)
    if k == 0:
        bags_row(sh, 6, (mKraft, mBagBlack, mBagWhite))
    else:
        for i in range(5):                                            # 上層：玻璃豆罐
            x = -0.56 + i * 0.28
            sh.cyl(0.08, 0.08, 0.26, x, 0.035, 0, mGlass, caps=False, bevel=0)
            sh.cyl(0.074, 0.074, 0.12 + (i % 3) * 0.04, x, 0.037, 0, (mBean, mBeanLight)[i % 2])
            sh.cyl(0.084, 0.084, 0.03, x, 0.295, 0, mWalnutLight, bevel=0.006)
# 牆上大螢幕：顯示咖啡菜單（擁有者 12-03：牆上只放菜單、不放招牌品牌；螢幕也把上方空間填滿）
ROOT.box(2.96, 1.36, 0.05, -0.1, 3.05, -2.27, mBlackGloss, bevel=0.02)
ROOT.box(2.4, 0.02, 0.02, -0.1, 3.01, -2.25, M('led_warm3', '#ffe2b8', 0.5, emit='#ffe2b8', emit_strength=4), bevel=0)
# 煙囪接進牆裡的彎管
r.cyl(0.075, 0.075, 8.6, -0.32, 3.38, -0.3, mSteel, bevel=0.004)          # 煙囪直直往上通到天花板

# ══ 前台（往前移，靠近下方介紹卡） ═════════════════════════
cz = COUNTER_Z
ROOT.box(2.9, 0.08, 0.62, 0, 0, cz - 0.02, mRubber, bevel=0.004)
ROOT.box(3.0, 0.92, 0.72, 0, 0.08, cz, mWalnut, bevel=0.01)
for i in range(42):
    ROOT.cyl(0.028, 0.028, 0.84, -1.464 + i * 0.07143, 0.1, cz + 0.355, mWalnutLight, seg=10, bevel=0, caps=False)
ROOT.box(3.0, 0.012, 0.012, 0, 0.955, cz + 0.375, mGold, bevel=0.002)
ROOT.box(2.9, 0.012, 0.01, 0, 0.09, cz + 0.37, M('led_warm2', '#ffe2b8', 0.5, emit='#ffe2b8', emit_strength=5), bevel=0)   # 吧台下緣燈條
ROOT.box(3.12, 0.06, 0.84, 0, 1.0, cz, mStone, bevel=0.018)

# 義式咖啡機：正面朝店員（我們看到背面）
m = ROOT.at(-0.4, 1.06, cz - 0.08, math.pi)
m.box(0.98, 0.05, 0.52, 0, 0, 0, mBlackGloss, bevel=0.012)
m.box(0.92, 0.42, 0.36, 0, 0.05, -0.07, mSteel, bevel=0.035)
for s in (-1, 1):
    m.box(0.035, 0.44, 0.4, 0.475 * s, 0.05, -0.07, mBlackGloss, bevel=0.012)
m.box(0.99, 0.03, 0.42, 0, 0.47, -0.07, mGold, bevel=0.01)
for x0, z0, w, d in ((0, 0.13, 0.9, 0.012), (0, -0.27, 0.9, 0.012), (-0.45, -0.07, 0.012, 0.4), (0.45, -0.07, 0.012, 0.4)):
    m.box(w, 0.012, d, x0, 0.53, z0, mSteel, bevel=0.004)
for s in (-1, 1):
    for z0 in (0.13, -0.27):
        m.cyl(0.006, 0.006, 0.03, 0.45 * s, 0.5, z0, mSteel, seg=12)
for i in range(4):
    m.cyl(0.032, 0.042, 0.06, -0.27 + i * 0.18, 0.5, -0.07, mCeramic if i % 2 == 0 else mCeramicBlack, bevel=0.006)
m.box(0.34, 0.06, 0.008, 0, 0.34, 0.112, mGold, bevel=0.002)
for dx in (-0.2, 0.2):
    m.cyl(0.07, 0.07, 0.07, dx, 0.2, 0.13, mSteel, bevel=0.01)
    m.cyl(0.062, 0.05, 0.04, dx, 0.16, 0.15, mSteelDark, bevel=0.006)
    m.cyl(0.02, 0.02, 0.2, dx, 0.075, 0.3, mBlackGloss, bevel=0.006, rx=math.pi / 2 - 0.15)
    m.ball(0.024, dx, 0.165, 0.39, mBlackGloss)
    m.cyl(0.034, 0.028, 0.05, dx, 0.077, 0.15, mCeramic, bevel=0.004)
m.box(0.82, 0.025, 0.2, 0, 0.05, 0.16, mSteelDark, bevel=0.006)
for s in (-1, 1):
    m.tube([(0.43 * s, 0.4, 0.13), (0.45 * s, 0.38, 0.2), (0.44 * s, 0.25, 0.23), (0.43 * s, 0.08, 0.22)], 0.009, mSteel)
    m.cyl(0.03, 0.03, 0.035, 0.43 * s, 0.4, 0.12, mBlackGloss, bevel=0.008, rx=math.pi / 2)
for x in (-0.3, 0.3):
    m.torus(0.042, 0.008, x, 0.37, 0.113, mSteel)
    m.cyl(0.04, 0.04, 0.004, x, 0.368, 0.11, mCeramic, bevel=0, rx=math.pi / 2)
# 機器背面（我們看得到的這面）：散熱格柵、水管和電線
m.box(0.6, 0.2, 0.006, 0, 0.16, -0.253, mSteelDark, bevel=0.002)
for i in range(9):
    m.box(0.56, 0.006, 0.004, 0, 0.18 + i * 0.019, -0.257, mBlackGloss, bevel=0)
m.tube([(0.3, 0.1, -0.25), (0.3, 0.02, -0.32), (0.32, -0.04, -0.36)], 0.012, mBlackGloss)
m.tube([(-0.3, 0.1, -0.25), (-0.3, 0.02, -0.3), (-0.26, -0.04, -0.33)], 0.008, mSteel)

# 磨豆機：也朝店員
g = ROOT.at(-1.15, 1.06, cz - 0.05, math.pi)
g.box(0.28, 0.04, 0.34, 0, 0, 0, mBlackGloss, bevel=0.01)
g.box(0.22, 0.46, 0.27, 0, 0.04, -0.04, mBlack, bevel=0.03)
g.box(0.09, 0.03, 0.006, 0, 0.4, 0.096, mLed, bevel=0)
g.box(0.07, 0.07, 0.09, 0, 0.26, 0.12, mSteel, bevel=0.012)
for s in (-1, 1):
    g.box(0.015, 0.02, 0.12, 0.05 * s, 0.17, 0.14, mSteel, bevel=0.004)
g.cyl(0.065, 0.065, 0.05, 0, 0.5, -0.04, mSteelDark, bevel=0.006)
g.cyl(0.14, 0.06, 0.3, 0, 0.55, -0.04, mGlass, caps=False, bevel=0)
g.cyl(0.115, 0.06, 0.18, 0, 0.56, -0.04, mBean)
g.cyl(0.148, 0.148, 0.03, 0, 0.85, -0.04, mBlackGloss, bevel=0.008)
g.ball(0.02, 0, 0.9, -0.04, mBlackGloss)
g.tube([(0, 0.1, -0.18), (0, 0.0, -0.24), (0.05, -0.04, -0.28)], 0.006, mBlackGloss)

# 前台上的小東西：拉花鋼杯、敲渣桶（店員那側）、做好的拿鐵（客人那側）、杯子堆
ROOT.cyl(0.05, 0.06, 0.13, 0.1, 1.06, cz - 0.22, mSteel, bevel=0.006, caps=False)
ROOT.cyl(0.052, 0.052, 0.006, 0.1, 1.06, cz - 0.22, mSteel, bevel=0)
ROOT.cyl(0.09, 0.09, 0.14, -0.8, 1.06, cz - 0.2, mBlackGloss, bevel=0.01)
ROOT.box(0.16, 0.025, 0.025, -0.8, 1.17, cz - 0.2, mRubber, bevel=0.008)
for x in (0.45, 0.85):
    z = cz + 0.15
    ROOT.cyl(0.12, 0.12, 0.012, x, 1.06, z, mCeramic, bevel=0.004)
    ROOT.cyl(0.068, 0.05, 0.1, x, 1.072, z, mCeramic, bevel=0.004)
    ROOT.cyl(0.062, 0.062, 0.004, x, 1.165, z, mCoffee, bevel=0)
    ROOT.ball(0.032, x, 1.17, z, mCrema, sy=0.08, sz=1.25)
    ROOT.tube([(x + 0.065, 1.15, z), (x + 0.1, 1.14, z), (x + 0.1, 1.1, z), (x + 0.06, 1.09, z)], 0.009, mCeramic)
for i in range(4):                                                    # 疊起來的杯子
    ROOT.cyl(0.07, 0.05, 0.09, 1.25, 1.06 + i * 0.05, cz - 0.1, mCeramic, bevel=0.004, caps=i == 3)
# 挑高店面（擁有者 12-03：畫面上方不要空）：咖啡色直條木牆往上延伸到畫面頂＋三盞吊燈
mSlat = M('slat_brown', '#8a5a36', 0.55)
for k in range(28):
    ROOT.box(0.07, 12.0, 0.04, -1.55 + k * 0.108, 0, -2.33, mSlat, bevel=0.006)
for x in (-1.0, 0.25, 1.4):
    ROOT.cyl(0.004, 0.004, 7.1, x, 4.9, -1.75, mRubber, seg=8, bevel=0)
    ROOT.cyl(0.03, 0.17, 0.22, x, 4.68, -1.75, mGold, bevel=0.004)
    ROOT.cyl(0.0, 0.14, 0.01, x, 4.675, -1.75, M('bulb', '#fff3dd', 0.4, emit='#fff3dd', emit_strength=8), bevel=0)
bake_and_export('CoffeeZone', OUT, RES, SAMPLES)
