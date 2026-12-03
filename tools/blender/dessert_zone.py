# 虛擬店 02 甜點區（擁有者 2026-12-03：白色極簡高科技、粉紅色為重點色）
#   後排從左到右：雙層烤箱 → 立式攪拌機 → 工作櫃（小攪拌機）＋甜點架；後面是粉紅直條牆＋牆上大螢幕（甜點菜單，網頁畫）。
#   前面：做甜點的工作桌（轉台抹蛋糕在網頁裡轉、杯子蛋糕、馬卡龍、水果塔、草莓、擠花袋），甜點師站在桌子後面。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/dessert_zone.py -- shop/models 2048 160
# 輸出 shop/models/dessertzone.glb、dessertzone-ao.png（再轉 webp，改名 dessert.glb / dessert-ao.webp）。
# 網頁裡會動的東西的位置要跟這裡對齊：OVEN、MIXER、SMALL_MIXER、TABLE_Z（shop/index.html 的 02 甜點區段有同樣的數字）。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()

OVEN = (-1.4, 0, -1.85)
MIXER = (0.4, 0, -1.85)
SMALL_MIXER = (1.05, 0.95, -1.95)
TABLE_Z = 0.35
RB = ROOT.at(-0.3)          # 右後（工作櫃、甜點架）整組往左 0.3（擁有者 12-03：四區跟咖啡區一樣大，左右要收窄）
FT = ROOT.at(0, 0, 0.7)      # 前面工作桌整組往前 0.7（跟咖啡區前台一樣靠近下方介紹卡）
TOP = 0.91

mWhite = M('body_white', '#f3f2ef', 0.35)
mWhiteSoft = M('soft_white', '#ebe8e4', 0.4)
mPink = M('pink_metal', '#e0609a', 0.3, 0.6)           # 重點色：粉紅金屬
mPinkSoft = M('pink_soft', '#f2a9c8', 0.5)
mSlat = M('slat_pink', '#efb3cc', 0.55)
mBlackGloss = M('black_gloss', '#16161a', 0.25, 0.5)
mSteel = M('steel', '#c9cdd3', 0.22, 0.95)
mStone = M('stone_white', '#f6f3ef', 0.28)
mRubber = M('rubber', '#2a2224', 0.8)
mLedPink = M('led_pink', '#ffc2dc', 0.5, emit='#ffc2dc', emit_strength=5)
mLedGreen = M('led_green', '#7fe0a8', 0.5, emit='#7fe0a8', emit_strength=3)
mBulb = M('bulb', '#fff3dd', 0.4, emit='#fff3dd', emit_strength=8)
mCeramic = M('ceramic', '#fbfaf7', 0.15)
mSponge = M('sponge', '#f0d6a8', 0.7)
mCream = M('cream', '#fffaf2', 0.45)
mBerry = M('strawberry', '#d8233f', 0.35)
mBlueberry = M('blueberry', '#3b3f8f', 0.35)
mKiwi = M('kiwi', '#8dc63f', 0.4)
mCrust = M('crust', '#d9a35a', 0.65)
mCroissant = M('croissant', '#d58b3c', 0.55)
mChoc = M('chocolate', '#5a3324', 0.35)
mLiner = M('liner', '#f4b6c8', 0.6)
mMacs = [M('mac_pink', '#f4a7c3', 0.6), M('mac_mint', '#a8e0c8', 0.6), M('mac_lemon', '#f5df8a', 0.6), M('mac_lilac', '#c9b3e6', 0.6)]
mBox = M('cake_box', '#ffffff', 0.5)
mRibbon = M('ribbon_pink', '#e0609a', 0.45)


# ── 甜點小零件 ──────────────────────────────────
def cupcake(F, x, y, z, frost=mCream, s=1.0):
    F.cyl(0.045 * s, 0.035 * s, 0.045 * s, x, y, z, mLiner, seg=20, bevel=0.003)
    F.ball(0.046 * s, x, y + 0.06 * s, z, frost, sy=0.75, seg=18)
    F.ball(0.03 * s, x, y + 0.095 * s, z, frost, sy=0.8, seg=14)
    F.ball(0.012 * s, x, y + 0.125 * s, z, mBerry, seg=10)


def macaron(F, x, y, z, m):
    F.cyl(0.03, 0.03, 0.012, x, y, z, m, seg=20, bevel=0.005)
    F.cyl(0.026, 0.026, 0.008, x, y + 0.012, z, mCream, seg=20, bevel=0.002)
    F.cyl(0.03, 0.03, 0.012, x, y + 0.02, z, m, seg=20, bevel=0.005)


def tart(F, x, y, z, r=0.12):
    F.cyl(r, r * 0.92, 0.03, x, y, z, mCrust, seg=32, bevel=0.008)
    F.cyl(r * 0.85, r * 0.85, 0.008, x, y + 0.026, z, mCream, seg=32, bevel=0.003)
    for k in range(9):
        a = k / 9 * math.tau
        F.ball(0.016, x + math.cos(a) * r * 0.6, y + 0.042, z + math.sin(a) * r * 0.6, (mBerry, mBlueberry, mKiwi)[k % 3], seg=10)
    F.ball(0.02, x, y + 0.045, z, mBerry, seg=12)


def cake(F, x, y, z, r=0.1, h=0.1, top=mCream):
    F.cyl(r, r, h * 0.75, x, y, z, mSponge, seg=36, bevel=0.006)
    F.cyl(r * 1.01, r * 1.01, h * 0.25, x, y + h * 0.75, z, top, seg=36, bevel=0.01)
    for k in range(6):
        a = k / 6 * math.tau
        F.ball(0.014, x + math.cos(a) * r * 0.7, y + h + 0.008, z + math.sin(a) * r * 0.7, mBerry, seg=10)


def roll(F, x, y, z):
    F.cyl(0.05, 0.05, 0.2, x, y + 0.05, z, mSponge, seg=24, bevel=0.01, rz=math.pi / 2)
    for sx in (-1, 1):
        F.cyl(0.035, 0.035, 0.004, x + sx * 0.1, y + 0.05, z, mCream, seg=20, bevel=0, rz=math.pi / 2)


def croissant(F, x, y, z):
    for k, (dx, r) in enumerate(((-0.05, 0.022), (-0.025, 0.03), (0, 0.035), (0.025, 0.03), (0.05, 0.022))):
        F.ball(r, x + dx, y + r * 0.8, z - abs(dx) * 0.5, mCroissant, sy=0.85, seg=14)


def plate(F, x, y, z, r=0.13):
    F.cyl(r, r * 0.8, 0.015, x, y, z, mCeramic, seg=32, bevel=0.005)


# ── 雙層烤箱（白色機身、粉紅細邊；火光、溫度螢幕、裡面的甜點在網頁裡） ──
ov = ROOT.at(*OVEN)
for sx in (-0.5, 0.5):
    for sz in (-0.35, 0.35):
        ov.cyl(0.035, 0.03, 0.16, sx, 0, sz, mSteel, seg=16)
ov.box(1.2, 1.75, 0.85, 0, 0.16, 0, mWhite, bevel=0.03)
ov.box(1.22, 0.04, 0.87, 0, 1.91, 0, mPink, bevel=0.01)
ov.box(1.22, 0.02, 0.87, 0, 0.16, 0, mPink, bevel=0.005)
for y in (0.55, 1.2):
    ov.box(0.86, 0.48, 0.02, -0.08, y - 0.07, 0.425, mBlackGloss, bevel=0.012)
    ov.box(0.74, 0.035, 0.05, -0.08, y + 0.42, 0.455, mSteel, bevel=0.012)
    for sx in (-0.33, 0.17):
        ov.box(0.03, 0.03, 0.05, -0.08 + sx, y + 0.42, 0.44, mSteel, bevel=0.006)
ov.box(0.2, 1.34, 0.02, 0.48, 0.38, 0.425, mBlackGloss, bevel=0.01)

# ── 立式攪拌機（攪拌頭在網頁裡轉） ──
mx = ROOT.at(*MIXER)
mx.box(0.62, 0.1, 0.72, 0, 0, 0, mWhiteSoft, bevel=0.02)
mx.box(0.34, 1.55, 0.36, 0, 0.1, -0.15, mWhite, bevel=0.03)
mx.box(0.36, 0.04, 0.38, 0, 0.9, -0.15, mPink, bevel=0.01)
mx.box(0.36, 0.3, 0.62, 0, 1.55, 0.02, mWhite, bevel=0.04)
mx.box(0.37, 0.03, 0.63, 0, 1.55, 0.02, mPink, bevel=0.008)
mx.box(0.08, 0.04, 0.01, 0.08, 1.72, 0.33, mLedGreen, bevel=0)
for s in (-1, 1):
    mx.box(0.04, 0.5, 0.04, 0.22 * s, 0.6, 0.1, mSteel, bevel=0.008)
mx.ball(0.26, 0, 1.17, 0.18, mSteel, sy=0.75, seg=32)
mx.torus(0.26, 0.015, 0, 1.17, 0.18, mSteel, axis='y')
mx.cyl(0.235, 0.235, 0.02, 0, 1.15, 0.18, mCream, seg=40, bevel=0.004)

# ── 右後：工作櫃＋小攪拌機＋甜點架 ──
RB.box(1.5, 0.9, 0.6, 1.75, 0, -2.0, mWhite, bevel=0.02)
RB.box(1.48, 0.015, 0.02, 1.75, 0.06, -1.695, mLedPink, bevel=0)
RB.box(1.6, 0.05, 0.66, 1.75, 0.9, -2.0, mStone, bevel=0.012)
for sx in (1.4, 2.1):
    RB.box(0.3, 0.012, 0.02, sx, 0.82, -1.695, mSteel, bevel=0.004)
sm = ROOT.at(*SMALL_MIXER)
sm.box(0.3, 0.05, 0.36, 0, 0, 0, mPink, bevel=0.015)
sm.box(0.12, 0.45, 0.14, 0, 0.05, -0.12, mPink, bevel=0.03)
sm.cyl(0.09, 0.09, 0.32, 0, 0.52, -0.02, mPink, seg=28, bevel=0.04, rx=math.pi / 2)
sm.ball(0.13, 0, 0.2, 0.05, mSteel, sy=0.9, seg=24)
sm.cyl(0.12, 0.12, 0.012, 0, 0.255, 0.05, mCream, seg=28, bevel=0.003)
# 蛋糕盒
RB.box(0.36, 0.22, 0.26, 2.2, 0.95, -2.05, mBox, bevel=0.01)
RB.box(0.37, 0.05, 0.27, 2.2, 1.17, -2.05, mPinkSoft, bevel=0.01)
RB.box(0.04, 0.275, 0.272, 2.2, 0.95, -2.05, mRibbon, bevel=0.004)
# 牆上甜點架兩層
for row, y in enumerate((1.4, 1.85)):
    RB.box(1.45, 0.035, 0.3, 1.75, y, -2.18, mWhite, bevel=0.008)
    RB.box(1.4, 0.01, 0.015, 1.75, y - 0.012, -2.04, mLedPink, bevel=0)
    for sx in (1.15, 2.35):
        RB.box(0.02, 0.14, 0.24, sx, y - 0.14, -2.2, mPink, bevel=0.004)
    for k in range(4):
        x = 1.2 + k * 0.37
        plate(RB, x, y + 0.035, -2.15, 0.13)
        kind = (k + row * 2) % 4
        if kind == 0:
            cake(RB, x, y + 0.05, -2.15)
        elif kind == 1:
            tart(RB, x, y + 0.05, -2.15, 0.1)
        elif kind == 2:
            roll(RB, x, y + 0.05, -2.15)
        else:
            for j in range(3):
                cupcake(RB, x - 0.07 + j * 0.07, y + 0.05, -2.15 + (j % 2) * 0.04, (mCream, mPinkSoft, mChoc)[j], 0.8)

# ── 前面：做甜點的工作桌（白色桌身、石面、粉紅燈條） ──
FT.box(3.4, 0.86, 0.75, 0, 0, TABLE_Z, mWhite, bevel=0.02)
for k in range(5):
    FT.box(0.004, 0.7, 0.01, -1.36 + k * 0.68, 0.08, TABLE_Z + 0.376, mWhiteSoft, bevel=0)
FT.box(3.3, 0.015, 0.02, 0, 0.08, TABLE_Z + 0.37, mLedPink, bevel=0)
FT.box(3.5, 0.05, 0.82, 0, 0.86, TABLE_Z, mStone, bevel=0.014)
FT.box(3.5, 0.012, 0.012, 0, 0.865, TABLE_Z + 0.41, mPink, bevel=0.002)
# 杯子蛋糕烤盤
FT.box(0.5, 0.02, 0.34, -1.25, TOP, 0.4, mSteel, bevel=0.006)
for k in range(6):
    cupcake(FT, -1.4 + (k % 3) * 0.15, TOP + 0.02, 0.32 + (k // 3) * 0.16, (mCream, mPinkSoft)[k % 2], 0.95)
# 馬卡龍盤
FT.box(0.42, 0.015, 0.22, 0.45, TOP, 0.3, mCeramic, bevel=0.005)
for k in range(8):
    macaron(FT, 0.3 + (k % 4) * 0.1, TOP + 0.015, 0.25 + (k // 4) * 0.1, mMacs[k % 4])
# 水果塔
plate(FT, 1.0, TOP, 0.45, 0.16)
tart(FT, 1.0, TOP + 0.015, 0.45, 0.13)
# 鮮奶油碗、草莓碗、擠花袋
FT.cyl(0.11, 0.07, 0.09, 1.4, TOP, 0.3, mSteel, seg=32, bevel=0.006)
FT.cyl(0.098, 0.098, 0.01, 1.4, TOP + 0.075, 0.3, mCream, seg=32, bevel=0.002)
FT.cyl(0.1, 0.07, 0.07, 0.5, TOP, 0.62, mCeramic, seg=28, bevel=0.006)
for k in range(5):
    FT.ball(0.025, 0.47 + (k % 3) * 0.03, TOP + 0.075, 0.6 + (0.03 if k > 2 else 0), mBerry, sy=1.15, seg=12)
FT.cyl(0.045, 0.006, 0.22, 1.2, TOP + 0.045, 0.62, mCeramic, seg=20, bevel=0.004, rz=math.pi / 2)
FT.cyl(0.008, 0.002, 0.03, 1.075, TOP + 0.045, 0.62, mSteel, seg=12, bevel=0, rz=math.pi / 2)
# 轉台底座（上面的蛋糕在網頁裡轉）
FT.cyl(0.08, 0.1, 0.08, -0.3, TOP, 0.4, mSteel, seg=32, bevel=0.01)
# 小紙盒堆（桌子右端）
FT.box(0.22, 0.12, 0.22, 1.55, TOP, 0.58, mBox, bevel=0.006)
FT.box(0.225, 0.03, 0.225, 1.55, TOP + 0.12, 0.58, mPinkSoft, bevel=0.006)

# ── 後牆：粉紅直條牆一路往上（畫面上方不要空），牆上大螢幕（甜點菜單，網頁畫），三盞粉紅吊燈 ──
for k in range(28):
    ROOT.box(0.07, 12.0, 0.04, -1.35 + k * 0.108, 0, -2.33, mSlat, bevel=0.006)
ROOT.box(2.96, 1.36, 0.05, 0.1, 3.05, -2.27, mBlackGloss, bevel=0.02)
ROOT.box(2.4, 0.02, 0.02, 0.1, 3.01, -2.25, mLedPink, bevel=0)
for x in (-0.8, 0.45, 1.6):
    ROOT.cyl(0.004, 0.004, 7.1, x, 4.9, -1.75, mRubber, seg=8, bevel=0)
    ROOT.cyl(0.03, 0.17, 0.22, x, 4.68, -1.75, mPink, bevel=0.004)
    ROOT.cyl(0.0, 0.14, 0.01, x, 4.675, -1.75, mBulb, bevel=0)

bake_and_export('DessertZone', OUT, RES, SAMPLES)
