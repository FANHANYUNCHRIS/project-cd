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


for s in (1, -1):
    ribbon(R.at(0, 0, 0, s * PI / 2), 7.0, 1.6, F2 + 0.88, 6.1, 1)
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
# 後面不做矮牆：屋頂一路接到背面，那邊的矮牆、欄杆、樓梯間在 rear.py
# 人上得去的屋頂，四周要 1.1 公尺以上：矮牆上面再加一圈細的玻璃欄杆
mRail = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
R.box(12.6, 0.035, 0.045, 0, TOP + 1.2, Z1 - 0.1, mFin, bevel=0)                 # 一整條，不要直桿：遠看會閃、線條也亂（擁有者 2026-12-25）
R.box(12.55, 0.6, 0.016, 0, TOP + 0.59, Z1 - 0.1, mRail, bevel=0)
for s in (-1, 1):
    R.box(0.045, 0.035, Z1 - Z0 - 0.2, s * 6.3, TOP + 1.2, (Z0 + Z1) / 2, mFin, bevel=0)
    R.box(0.016, 0.6, Z1 - Z0 - 0.25, s * 6.3, TOP + 0.59, (Z0 + Z1) / 2, mRail, bevel=0)
# 太陽能板：一整片低斜度的黑色平面，像車頂玻璃。冷氣、水塔、排煙管都收進後面的白色量體（rear()）
for r in range(4):
    for k in range(5):
        c = R.at(-3.96 + k * 1.98, TOP + 0.1, -1.3 + r * 1.36)
        c.box(1.94, 0.04, 1.3, 0, 0.16, 0, mSolar, bevel=0, rx=0.05)
        for sx in (-0.7, 0.7):
            c.box(0.05, 0.16, 0.9, sx, 0, 0, mSteel, bevel=0)
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
