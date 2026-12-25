# 整棟店的外觀（擁有者 2026-12-25：滾輪拉遠看到店的外觀，按住右鍵可以轉一圈，所以四面都要做；風格照蘋果、特斯拉展示店的極簡）。
# 一樓玻璃是透明的，裡面由網頁放真的咖啡廳（cafe.glb）。招牌的字也由網頁畫（cafe/scene.js 的 facade）。
# 用法（輸出 outside.glb＋outside-ao.png，再用 Pillow 轉灰階 webp 後刪 png）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/outside.py -- cafe/models 2048 64
# 沒有實體門市：不做門牌、營業時間。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shopfront import shell, SLAB

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
R = ROOT
shell(R, False)
mWall, mWhite, mFin, mGlass = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('fin', '#aeb4bc', 0.35, 0.5), M('glass_dark', '#3f545c', 0.12)

# 二樓：一個白色的盒子，四面各一條長窗
Y = SLAB + 0.16
R.box(12.1, 3.35, 8.1, 0, Y, 0, mWall, bevel=0.03)


def ribbon(F, w, h, y, z, n):
    F.box(w, h, 0.05, 0, y, z, mGlass, bevel=0.006)
    for k in range(1, n):
        F.box(0.03, h, 0.07, -w / 2 + k * w / n, y, z, mFin, bevel=0.003)


ribbon(R, 11.0, 1.6, Y + 1.2, 4.05, 5)
ribbon(R.at(0, 0, 0, PI), 11.0, 1.1, Y + 1.6, 4.05, 5)
for s in (1, -1):
    ribbon(R.at(0, 0, 0, s * PI / 2), 7.0, 1.6, Y + 1.2, 6.05, 3)
# 屋頂：一片薄板、一扇天窗
R.box(12.7, 0.14, 8.7, 0, Y + 3.35, 0, mWhite, bevel=0.03)
R.box(5.0, 0.05, 2.2, 0, Y + 3.49, 0, mFin, bevel=0.01)
R.box(4.86, 0.06, 2.06, 0, Y + 3.49, 0, mGlass, bevel=0.01)
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
