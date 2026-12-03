# 虛擬店 04 辦公室（擁有者 2026-12-03：白色極簡高科技、藍色為重點色；不放任何品牌標誌）
#   桌子正對鏡頭，人坐在工學椅上面向我們打字（人在網頁裡動）；銀色一體機在左、轉向他（我們看到機背），筆電在右。
#   後面藍色直條牆＋牆上大螢幕（數據，網頁畫），右後書櫃、左後檔案櫃、落地燈。
# 用法：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/office_zone.py -- shop/models 2048 160
# 輸出 shop/models/officezone.glb、officezone-ao.png（再轉 webp，改名 office.glb / office-ao.webp）。
# 網頁裡會動的東西的位置要跟這裡對齊：DESK（桌子群組，放大 1.25 倍）、椅子在桌子群組裡 (0.1, 0, -0.66)。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()

DESK = (0, 0, -0.35, 0, 1.25)

mWhite = M('body_white', '#f4f4f2', 0.35)
mWhiteSoft = M('soft_white', '#e8e9ea', 0.4)
mBlue = M('blue_metal', '#2f7de1', 0.3, 0.6)          # 重點色：藍色
mBlueSoft = M('blue_soft', '#9cc0ee', 0.5)
mSlat = M('slat_blue', '#a9c8ef', 0.5, 0.2)
mAlu = M('aluminium', '#c9cdd2', 0.28, 0.9)
mAluDark = M('aluminium_dark', '#8e949b', 0.3, 0.9)
mBlackGloss = M('black_gloss', '#16161a', 0.25, 0.5)
mGraphite = M('graphite', '#2b2b30', 0.5, 0.3)
mMesh = M('chair_mesh', '#33343a', 0.85)
mRubber = M('rubber', '#1f2024', 0.8)
mScreen = M('screen_dark', '#1c2233', 0.2, emit='#2c3a5c', emit_strength=1.5)
mLed = M('led_blue', '#cfe2ff', 0.5, emit='#cfe2ff', emit_strength=5)
mBulb = M('bulb', '#fff3dd', 0.4, emit='#fff3dd', emit_strength=8)
mCeramic = M('ceramic', '#fbfaf7', 0.15)
mPaper = M('paper', '#fbfbf8', 0.7)
BOOKS = [M('book_blue', '#2f7de1', 0.6), M('book_navy', '#1c3a66', 0.6), M('book_white', '#f1f1ee', 0.6),
         M('book_grey', '#8e959f', 0.6), M('book_sky', '#9cc0ee', 0.6), M('book_black', '#1b1b21', 0.6)]

# ── 桌子（正對鏡頭）：白色桌面、鋁腳、藍色前擋板 ──
d = ROOT.at(*DESK)
d.box(1.6, 0.04, 0.75, 0, 0.7, 0, mWhite, bevel=0.012)
d.box(1.6, 0.008, 0.008, 0, 0.705, 0.376, mBlue, bevel=0)
for s in (-1, 1):
    d.box(0.05, 0.7, 0.05, 0.72 * s, 0, 0, mAlu, bevel=0.01)
    d.box(0.06, 0.03, 0.66, 0.72 * s, 0, 0, mAlu, bevel=0.01)
d.box(1.4, 0.3, 0.02, 0, 0.38, 0.3, mBlueSoft, bevel=0.006)
# 一體機（左邊，轉向坐著的人；沒有標誌）
im = d.at(-0.45, 0.74, -0.05, math.pi - 0.75)
im.box(0.2, 0.34, 0.02, 0, 0, -0.04, mAlu, bevel=0.006, rx=-0.22)
im.box(0.22, 0.01, 0.17, 0, 0, -0.02, mAlu, bevel=0.004)
im.box(0.9, 0.56, 0.025, 0, 0.17, 0.02, mAlu, bevel=0.012)
im.box(0.88, 0.54, 0.003, 0, 0.18, 0.034, mWhite, bevel=0)
im.box(0.82, 0.44, 0.003, 0, 0.23, 0.036, mScreen, bevel=0)
# 筆電（右邊，螢幕朝向他）
d.box(0.32, 0.014, 0.22, 0.45, 0.74, -0.08, mAlu, bevel=0.005)
lid = d.at(0.45, 0.754, 0.03)
lid.box(0.32, 0.21, 0.01, 0, 0, 0, mAlu, bevel=0.004, rx=0.3)
# 鍵盤、滑鼠、手機、杯子、筆記本
d.box(0.42, 0.012, 0.13, -0.02, 0.74, -0.18, mAlu, bevel=0.004)
d.ball(0.045, 0.25, 0.745, -0.18, mWhite, sx=0.7, sy=0.3, sz=1.1)
d.box(0.07, 0.008, 0.14, 0.68, 0.74, 0.15, mBlackGloss, bevel=0.004)
d.cyl(0.045, 0.04, 0.09, -0.68, 0.74, 0.15, mBlue, seg=24, bevel=0.004)
d.box(0.2, 0.015, 0.27, 0.15, 0.74, 0.17, mPaper, bevel=0.003, ry=0.2)
d.box(0.012, 0.01, 0.14, 0.2, 0.755, 0.15, mBlue, bevel=0.002, ry=0.2)

# ── 工學椅（在桌子後面，人坐著面向我們）：五爪腳、網背、藍色腰靠和坐墊、頭枕、扶手 ──
c = d.at(0.1, 0, -0.66)
for k in range(5):
    a = k / 5 * math.tau + 0.3
    c.box(0.3, 0.035, 0.05, math.cos(a) * 0.15, 0.06, -math.sin(a) * 0.15, mGraphite, bevel=0.01, ry=a)
    c.ball(0.03, math.cos(a) * 0.3, 0.03, -math.sin(a) * 0.3, mRubber, seg=12)
c.cyl(0.03, 0.03, 0.16, 0, 0.08, 0, mAlu, seg=20)
c.box(0.46, 0.06, 0.46, 0, 0.22, 0, mGraphite, bevel=0.02)
c.box(0.42, 0.03, 0.42, 0, 0.27, 0, mBlue, bevel=0.012)
c.box(0.06, 0.36, 0.04, 0, 0.26, -0.25, mGraphite, bevel=0.01)
back = c.at(0, 0.62, -0.27)
back.box(0.46, 0.62, 0.025, 0, -0.06, 0, mMesh, bevel=0.01, rx=-0.12)
back.box(0.5, 0.04, 0.05, 0, 0.54, 0, mGraphite, bevel=0.012, rx=-0.12)
back.box(0.36, 0.09, 0.04, 0, 0.12, 0.02, mBlue, bevel=0.015, rx=-0.12)
back.box(0.3, 0.13, 0.05, 0, 0.68, 0.0, mGraphite, bevel=0.02, rx=-0.12)
back.box(0.04, 0.12, 0.03, 0, 0.56, -0.01, mGraphite, bevel=0.008)
for s in (-1, 1):
    c.box(0.04, 0.2, 0.04, 0.26 * s, 0.28, -0.05, mGraphite, bevel=0.008)
    c.box(0.08, 0.03, 0.28, 0.26 * s, 0.48, 0.0, mGraphite, bevel=0.012)

# ── 右後：書櫃（白色、藍色書） ──
BX = 1.95
ROOT.box(1.0, 1.9, 0.03, BX, 0, -2.12, mWhite, bevel=0.004)
for s in (-1, 1):
    ROOT.box(0.04, 1.9, 0.38, BX + 0.48 * s, 0, -1.95, mWhite, bevel=0.006)
ROOT.box(1.0, 0.04, 0.38, BX, 1.86, -1.95, mWhite, bevel=0.006)
for r, y in enumerate((0.12, 0.75, 1.38)):
    ROOT.box(0.92, 0.03, 0.34, BX, y, -1.93, mWhiteSoft, bevel=0.004)
    ROOT.box(0.88, 0.008, 0.01, BX, y - 0.008, -1.77, mLed, bevel=0)
    for k in range(6):
        h = 0.36 + ((k * 7 + r * 3) % 5) * 0.04
        ROOT.box(0.1, h, 0.24, BX - 0.33 + k * 0.13, y + 0.03, -1.9, BOOKS[(k + r) % len(BOOKS)], bevel=0.006)
# ── 左後：檔案櫃、落地燈 ──
ROOT.box(0.5, 0.72, 0.5, -1.75, 0, -1.8, mWhite, bevel=0.012)
for y in (0.1, 0.34, 0.58):
    ROOT.box(0.2, 0.025, 0.02, -1.75, y, -1.54, mAlu, bevel=0.005)
    ROOT.box(0.48, 0.004, 0.006, -1.75, y - 0.04, -1.548, mWhiteSoft, bevel=0)
ROOT.cyl(0.11, 0.11, 0.14, -1.85, 0.72, -1.8, mCeramic, seg=24, bevel=0.01)
ROOT.ball(0.1, -1.85, 0.95, -1.8, M('leaf', '#5d9e5a', 0.6), sy=1.2, seg=16)
ROOT.cyl(0.16, 0.16, 0.03, -2.15, 0, -0.2, mGraphite, seg=32, bevel=0.008)
ROOT.cyl(0.015, 0.015, 1.6, -2.15, 0.03, -0.2, mAluDark, seg=12, bevel=0)
ROOT.cyl(0.08, 0.16, 0.18, -2.15, 1.58, -0.2, mBlue, seg=32, bevel=0.006)
ROOT.ball(0.05, -2.15, 1.58, -0.2, mBulb, seg=12)

# ── 後牆：藍色直條牆往上延伸、大螢幕（數據，網頁畫）、三盞藍色吊燈 ──
for k in range(28):
    ROOT.box(0.07, 12.0, 0.04, -1.46 + k * 0.108, 0, -2.33, mSlat, bevel=0.006)
ROOT.box(2.96, 1.36, 0.05, 0, 2.7, -2.27, mBlackGloss, bevel=0.02)
ROOT.box(2.4, 0.02, 0.02, 0, 2.66, -2.25, mLed, bevel=0)
for x in (-1.15, 0, 1.15):
    ROOT.cyl(0.004, 0.004, 7.1, x, 4.9, -1.75, mRubber, seg=8, bevel=0)
    ROOT.cyl(0.03, 0.17, 0.22, x, 4.68, -1.75, mBlue, bevel=0.004)
    ROOT.cyl(0.0, 0.14, 0.01, x, 4.675, -1.75, mBulb, bevel=0)

bake_and_export('OfficeZone', OUT, RES, SAMPLES)
