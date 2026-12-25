# 整棟店的外觀（擁有者 2026-12-25：滾輪拉遠看到店的外觀，按住右鍵可以轉一圈，所以四面都要做；風格照蘋果、特斯拉展示店的極簡）。
# 一樓玻璃是透明的，裡面由網頁放真的咖啡廳（cafe.glb）。招牌的字也由網頁畫（cafe/scene.js 的 facade）。
# 用法（輸出 outside.glb＋outside-ao.png，再用 Pillow 轉灰階 webp 後刪 png）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/outside.py -- cafe/models 2048 64
# 沒有實體門市：不做門牌、營業時間。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import shell, skin, upper_front, F2, DEPTH

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
R = ROOT
shell(R, False)
mWall, mWhite, mFin, mGlass = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('fin', '#1d1d1f', 0.45), M('glass_dark', '#3f545c', 0.12)

# 二樓：跟一樓一樣寬的方盒子；側牆和屋頂往前包住陽台，四邊切齊
TOP = F2 + 3.2
R.box(12.1, 3.2, 7.95, 0, F2, -0.07, mWall, bevel=0.01)
upper_front(R, mGlass)
skin(R, TOP)


def ribbon(F, w, h, y, z, n):
    F.box(w, h, 0.05, 0, y, z, mGlass, bevel=0.006)
    for k in range(1, n):
        F.box(0.03, h, 0.07, -w / 2 + k * w / n, y, z, mFin, bevel=0.003)


ribbon(R.at(-0.7, 0, 0, PI), 9.6, 1.6, F2 + 0.88, 4.1, 5)
for s in (1, -1):
    ribbon(R.at(0, 0, 0, s * PI / 2), 7.0, 1.6, F2 + 0.88, 6.1, 3)
# 屋頂：跟牆切齊的一片平板（天窗擁有者不要，刪掉了）
Z0, Z1 = -4.4, 4.14 + DEPTH
R.box(12.8, 0.08, Z1 - Z0, 0, TOP, (Z0 + Z1) / 2, mWall, bevel=0)
# 屋頂（擁有者 2026-12-25 問正常會有什麼）：一圈矮牆、太陽能板、冷氣室外機、排煙管、水塔。設備都靠後面，從正面看不到
mGrey, mSteel, mBlack = M('roof_floor', '#dfe2e6', 0.9), M('steel', '#c9cdd3', 0.25, 0.9), M('black', '#1d1d1f', 0.45)
mWhite, mSolar = M('white', '#f4f4f2', 0.4), M('solar', '#20242c', 0.2)
R.box(12.4, 0.02, Z1 - Z0 - 0.4, 0, TOP + 0.08, (Z0 + Z1) / 2, mGrey, bevel=0)
for s in (-1, 1):
    R.box(0.2, 0.5, Z1 - Z0, s * 6.3, TOP + 0.08, (Z0 + Z1) / 2, mWall, bevel=0)
R.box(12.4, 0.5, 0.2, 0, TOP + 0.08, Z1 - 0.1, mWall, bevel=0)
for a, b in ((-6.2, -2.0), (-0.8, 6.2)):                                      # 後面的矮牆：留一個口，從屋頂樓梯走進來
    R.box(b - a, 0.5, 0.2, (a + b) / 2, TOP + 0.08, Z0 + 0.1, mWall, bevel=0)
# 人上得去的屋頂，四周要 1.1 公尺以上：矮牆上面再加一圈細的玻璃欄杆
mRail = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
for a, b, z in ((-6.3, 6.3, Z1 - 0.1), (-6.3, -2.0, Z0 + 0.1), (-0.8, 6.3, Z0 + 0.1)):
    R.box(b - a, 0.035, 0.045, (a + b) / 2, TOP + 1.2, z, mFin, bevel=0.005)
    R.box(b - a - 0.05, 0.6, 0.016, (a + b) / 2, TOP + 0.59, z, mRail, bevel=0)
    for k in range(max(2, round((b - a) / 2.1)) + 1):
        R.box(0.03, 0.64, 0.03, a + (b - a) * k / max(2, round((b - a) / 2.1)), TOP + 0.57, z, mFin, bevel=0)
for s in (-1, 1):
    R.box(0.045, 0.035, Z1 - Z0 - 0.2, s * 6.3, TOP + 1.2, (Z0 + Z1) / 2, mFin, bevel=0.005)
    R.box(0.016, 0.6, Z1 - Z0 - 0.25, s * 6.3, TOP + 0.59, (Z0 + Z1) / 2, mRail, bevel=0)
    for k in range(1, 5):
        R.box(0.03, 0.64, 0.03, s * 6.3, TOP + 0.57, Z0 + 0.1 + (Z1 - Z0 - 0.2) * k / 5, mFin, bevel=0)
Y = TOP + 0.1
for r in range(3):                                                         # 太陽能板：三排，朝南斜 10 度
    for k in range(5):
        c = R.at(-3.9 + k * 1.95, Y, 0.1 + r * 1.6)
        c.box(1.85, 0.04, 1.2, 0, 0.17, 0, mSolar, bevel=0.006, rx=0.17)
        for n in (-0.31, 0.31):
            c.box(0.015, 0.006, 1.18, n, 0.209, 0, mSteel, bevel=0, rx=0.17)
        for sx in (-0.7, 0.7):
            c.box(0.05, 0.24, 0.05, sx, 0, -0.45, mSteel, bevel=0)
            c.box(0.05, 0.08, 0.05, sx, 0, 0.45, mSteel, bevel=0)
for k in range(2):                                                         # 冷氣室外機
    c = R.at(1.5 + k * 1.35, Y, -2.9)
    c.box(1.1, 0.1, 0.5, 0, 0, 0, mBlack, bevel=0.01)
    c.box(1.1, 0.85, 0.55, 0, 0.1, 0, mWhite, bevel=0.03)
    for s in (-1, 1):
        c.cyl(0.33, 0.33, 0.02, -0.12, 0.52 - 0.01, s * 0.28, mBlack, seg=32, bevel=0, rx=PI / 2)
        c.cyl(0.08, 0.08, 0.02, -0.12, 0.52 - 0.01, s * 0.295, mSteel, seg=18, bevel=0, rx=PI / 2)
c = R.at(-0.38, Y, -3.3)                                                   # 排煙管：對齊二樓的排煙罩
c.box(0.5, 0.12, 0.5, 0, 0, 0, mSteel, bevel=0.01)
c.cyl(0.14, 0.14, 0.85, 0, 0.12, 0, mSteel, seg=24)
c.cyl(0.24, 0.24, 0.05, 0, 1.06, 0, mBlack, seg=24)
for a in range(4):
    c.box(0.02, 0.12, 0.02, 0.11 * math.cos(a * PI / 2), 0.95, 0.11 * math.sin(a * PI / 2), mBlack, bevel=0)
c = R.at(-4.3, Y, -2.8)                                                    # 不鏽鋼水塔
for sx in (-0.45, 0.45):
    for sz in (-0.45, 0.45):
        c.box(0.06, 0.3, 0.06, sx, 0, sz, mBlack, bevel=0)
c.box(1.1, 0.05, 1.1, 0, 0.3, 0, mBlack, bevel=0.006)
c.cyl(0.55, 0.55, 0.95, 0, 0.35, 0, mSteel, seg=36, bevel=0.05)
c.cyl(0.16, 0.16, 0.08, 0, 1.3, 0, mBlack, seg=20)
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
