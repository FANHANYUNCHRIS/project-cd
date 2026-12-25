# 整棟店的外觀（擁有者 2026-12-25：滾輪拉遠看到店的外觀，按住右鍵可以轉一圈，所以四面都要做；風格照蘋果、特斯拉展示店的極簡）。
# 一樓玻璃是透明的，裡面由網頁放真的咖啡廳（cafe.glb）。招牌的字也由網頁畫（cafe/scene.js 的 facade）。
# 用法（輸出 outside.glb＋outside-ao.png，再用 Pillow 轉灰階 webp 後刪 png）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/outside.py -- cafe/models 2048 64
# 沒有實體門市：不做門牌、營業時間。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import shell, upper_front, F2, DEPTH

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
for s in (-1, 1):
    R.box(0.18, 3.2, DEPTH + 0.1, s * 6.05, F2, 4.09 + DEPTH / 2, mWall, bevel=0.008)


def ribbon(F, w, h, y, z, n):
    F.box(w, h, 0.05, 0, y, z, mGlass, bevel=0.006)
    for k in range(1, n):
        F.box(0.03, h, 0.07, -w / 2 + k * w / n, y, z, mFin, bevel=0.003)


ribbon(R.at(0, 0, 0, PI), 11.0, 1.6, F2 + 0.88, 4.06, 5)
for s in (1, -1):
    ribbon(R.at(0, 0, 0, s * PI / 2), 7.0, 1.6, F2 + 0.88, 6.06, 3)
# 屋頂：跟牆切齊的一片平板、一扇天窗
R.box(12.28, 0.3, 8.28 + DEPTH, 0, TOP, DEPTH / 2, mWall, bevel=0.012)
R.box(5.0, 0.03, 2.2, 0, TOP + 0.3, 0, mFin, bevel=0.01)
R.box(4.86, 0.04, 2.06, 0, TOP + 0.3, 0, mGlass, bevel=0.01)
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
