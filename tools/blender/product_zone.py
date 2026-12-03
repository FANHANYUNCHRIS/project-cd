# 虛擬店 03 商品區（擁有者 2026-12-03：白色極簡高科技、金色為重點色；不放鳳梨酥、不標價）
#   後面：白色整面展示架（咖啡豆袋、蛋糕盒），上方牆上大螢幕（本週精選，網頁畫），金色直條牆一路往上。
#   前面：長的白色展示桌（豆袋、蛋糕禮盒），右前是結帳台；店員站在右後，轉身介紹架上發光的那袋（網頁裡動）。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/product_zone.py -- shop/models 2048 160
# 輸出 shop/models/productzone.glb、productzone-ao.png（再轉 webp，改名 product.glb / product-ao.webp）。
# 網頁裡會動的東西的位置要跟這裡對齊：SHELF_X、SHELF_W、ROWS、SHELF_Z、HL（被介紹的那袋，網頁畫）。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()

SHELF_X, SHELF_W, SHELF_Z = -0.2, 3.4, -2.12
ROWS = (0.45, 1.0, 1.55, 2.0)
HL = (2, 5)          # 第 3 層第 6 個（第 3 格右邊那袋）留空，網頁裡畫一袋會發光的

mWhite = M('body_white', '#f4f3f0', 0.35)
mWhiteSoft = M('soft_white', '#eae7e2', 0.4)
mGold = M('brushed_gold', '#c9a050', 0.3, 0.85)       # 重點色：金色
mSlat = M('slat_gold', '#d9bd85', 0.5, 0.35)
mBlackGloss = M('black_gloss', '#16161a', 0.25, 0.5)
mStone = M('stone_white', '#f6f3ef', 0.28)
mRubber = M('rubber', '#2a2622', 0.8)
mLed = M('led_warm', '#ffe7bf', 0.5, emit='#ffe7bf', emit_strength=5)
mBulb = M('bulb', '#fff3dd', 0.4, emit='#fff3dd', emit_strength=8)
mKraft = M('kraft', '#b98a5e', 0.75)
mBagBlack = M('bag_black', '#232327', 0.6)
mBagWhite = M('bag_white', '#f3efe8', 0.65)
mLabel = M('label', '#f7f3ea', 0.6)
mLabelGold = M('label_gold', '#c9a050', 0.4, 0.6)
mValve = M('valve', '#1b1b21', 0.5)
mBox = M('cake_box', '#ffffff', 0.5)
mLids = [M('lid_pink', '#f4b6c8', 0.5), M('lid_gold', '#c9a050', 0.35, 0.6), M('lid_black', '#1b1b21', 0.45)]
mRibbon = M('ribbon_gold', '#c9a25e', 0.4, 0.5)
mGlassJar = M('glass', '#dfe6ea', 0.05, 0.0, alpha=0.35)
mBeans = M('beans', '#5a3520', 0.6)
mTerminal = M('terminal', '#1b1b21', 0.4)


def bean_bag(F, x, y, z, body, label, s=1.0):
    F.box(0.24 * s, 0.32 * s, 0.12 * s, x, y, z, body, bevel=0.025 * s)
    F.box(0.235 * s, 0.045 * s, 0.05 * s, x, y + 0.31 * s, z, body, bevel=0.01 * s)
    F.box(0.16 * s, 0.12 * s, 0.006, x, y + 0.08 * s, z + 0.06 * s, label, bevel=0.002)
    F.box(0.1 * s, 0.008, 0.007, x, y + 0.17 * s, z + 0.06 * s, mLabelGold if label is not mLabelGold else mBagBlack, bevel=0)
    F.cyl(0.018 * s, 0.018 * s, 0.01, x, y + 0.235 * s, z + 0.06 * s, mValve, seg=16, bevel=0.002, rx=math.pi / 2)


def cake_box(F, x, y, z, lid, s=1.0):
    F.box(0.3 * s, 0.17 * s, 0.3 * s, x, y, z, mBox, bevel=0.01 * s)
    F.box(0.31 * s, 0.05 * s, 0.31 * s, x, y + 0.17 * s, z, lid, bevel=0.01 * s)
    F.box(0.04 * s, 0.226 * s, 0.312 * s, x, y, z, mRibbon, bevel=0.003)
    F.box(0.312 * s, 0.226 * s, 0.04 * s, x, y, z, mRibbon, bevel=0.003)
    F.ball(0.035 * s, x, y + 0.235 * s, z, mRibbon, sx=1.6, sy=0.6, seg=14)


BAGS = [(mKraft, mLabel), (mBagBlack, mLabelGold), (mBagWhite, mLabelGold)]

# ── 後面：白色整面展示架（金色立柱、每層燈條） ──
x0 = SHELF_X - SHELF_W / 2
ROOT.box(SHELF_W + 0.1, 2.5, 0.03, SHELF_X, 0, SHELF_Z - 0.2, mWhite, bevel=0.005)
for k in range(5):
    ROOT.box(0.04, 2.45, 0.42, x0 + k * SHELF_W / 4, 0, SHELF_Z, mGold if k in (0, 4) else mWhite, bevel=0.006)
ROOT.box(SHELF_W + 0.08, 0.06, 0.44, SHELF_X, 2.45, SHELF_Z, mWhite, bevel=0.01)
ROOT.box(SHELF_W + 0.08, 0.012, 0.012, SHELF_X, 2.5, SHELF_Z + 0.22, mGold, bevel=0.002)
ROOT.box(SHELF_W, 0.3, 0.42, SHELF_X, 0, SHELF_Z, mWhiteSoft, bevel=0.008)
for row, y in enumerate(ROWS):
    ROOT.box(SHELF_W, 0.035, 0.42, SHELF_X, y, SHELF_Z, mWhite, bevel=0.006)
    ROOT.box(SHELF_W - 0.04, 0.008, 0.012, SHELF_X, y - 0.01, SHELF_Z + 0.19, mLed, bevel=0)
    bags = row % 2 == 0
    for k in range(8):                       # 每格兩件，不會被隔板切到
        if (row, k) == HL:
            continue
        x = x0 + (k // 2 + 0.5) * SHELF_W / 4 + (0.2 if k % 2 else -0.2)
        if bags:
            bean_bag(ROOT, x, y + 0.035, SHELF_Z + 0.02, *BAGS[(k + row) % 3])
        else:
            cake_box(ROOT, x, y + 0.035, SHELF_Z + 0.02, mLids[(k + row) % 3])

# ── 前面：長的白色展示桌（金色細邊、桌腳內縮）＋商品 ──
TX, TZ, TW, TD, TH = -0.55, 0.85, 2.3, 0.8, 0.76
ROOT.box(TW, 0.05, TD, TX, TH - 0.05, TZ, mStone, bevel=0.015)
ROOT.box(TW, 0.012, 0.012, TX, TH - 0.03, TZ + TD / 2, mGold, bevel=0.002)
for sx in (-1, 1):
    ROOT.box(0.06, TH - 0.05, TD - 0.2, TX + sx * (TW / 2 - 0.3), 0, TZ, mWhite, bevel=0.01)
ROOT.box(TW - 0.6, 0.04, 0.05, TX, 0.12, TZ, mGold, bevel=0.005)
# 展示桌上：一排豆袋、兩疊蛋糕盒、玻璃豆罐、小金色立牌（無字）
for k, (body, label) in enumerate([BAGS[0], BAGS[1], BAGS[2], BAGS[0]]):
    bean_bag(ROOT, TX - 0.95 + k * 0.28, TH, TZ - 0.12 + (k % 2) * 0.05, body, label, 0.95)
cake_box(ROOT, TX + 0.35, TH, TZ - 0.05, mLids[0])
cake_box(ROOT, TX + 0.35, TH + 0.22, TZ - 0.05, mLids[1], 0.85)
cake_box(ROOT, TX + 0.72, TH, TZ + 0.05, mLids[2])
ROOT.cyl(0.07, 0.07, 0.16, TX + 1.0, TH, TZ - 0.15, mGlassJar, seg=28, bevel=0.005)
ROOT.cyl(0.065, 0.065, 0.11, TX + 1.0, TH + 0.003, TZ - 0.15, mBeans, seg=28, bevel=0.003)
ROOT.cyl(0.072, 0.072, 0.025, TX + 1.0, TH + 0.16, TZ - 0.15, mGold, seg=28, bevel=0.005)
ROOT.box(0.14, 0.09, 0.012, TX - 0.2, TH, TZ + 0.25, mGold, bevel=0.004, rx=-0.3)

# ── 右前：結帳台（白色、金色細邊；付款機螢幕在網頁裡亮） ──
CX, CZ = 1.85, 1.2
ROOT.box(1.0, 0.92, 0.55, CX, 0, CZ, mWhite, bevel=0.02)
ROOT.box(0.98, 0.012, 0.012, CX, 0.08, CZ + 0.277, mLed, bevel=0)
ROOT.box(1.05, 0.04, 0.6, CX, 0.92, CZ, mStone, bevel=0.012)
ROOT.box(1.05, 0.012, 0.012, CX, 0.925, CZ + 0.3, mGold, bevel=0.002)
ROOT.box(0.12, 0.03, 0.16, CX, 0.96, CZ - 0.05, mTerminal, bevel=0.01)
ROOT.box(0.05, 0.12, 0.04, CX, 0.96, CZ - 0.12, mTerminal, bevel=0.008)
ROOT.box(0.24, 0.17, 0.02, CX, 1.04, CZ - 0.1, mTerminal, bevel=0.008, rx=-0.45)
cake_box(ROOT, CX + 0.3, 0.96, CZ + 0.02, mLids[0], 0.7)
# 紙袋
ROOT.box(0.2, 0.26, 0.11, CX - 0.32, 0.96, CZ + 0.05, mKraft, bevel=0.006)
ROOT.torus(0.05, 0.005, CX - 0.32, 1.22, CZ + 0.05, mKraft, axis='z')

# ── 後牆：金色直條牆一路往上（畫面上方不要空）、大螢幕（本週精選，網頁畫）、三盞金色吊燈 ──
for k in range(28):
    ROOT.box(0.07, 12.0, 0.04, -1.66 + k * 0.108, 0, -2.33, mSlat, bevel=0.006)
ROOT.box(2.96, 1.36, 0.05, -0.2, 2.85, -2.27, mBlackGloss, bevel=0.02)
ROOT.box(2.4, 0.02, 0.02, -0.2, 2.81, -2.25, mLed, bevel=0)
for x in (-1.35, -0.2, 0.95):
    ROOT.cyl(0.004, 0.004, 7.1, x, 4.9, -1.75, mRubber, seg=8, bevel=0)
    ROOT.cyl(0.03, 0.17, 0.22, x, 4.68, -1.75, mGold, bevel=0.004)
    ROOT.cyl(0.0, 0.14, 0.01, x, 4.675, -1.75, mBulb, bevel=0)

bake_and_export('ProductZone', OUT, RES, SAMPLES)
