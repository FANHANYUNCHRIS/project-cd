# 店面外殼：外觀（outside.py）和二樓辦公室的樓下（office.py）共用，兩邊才會長得一樣。
# 擁有者 2026-12-25：店面照蘋果、特斯拉展示店那種極簡風格。只取方向（落地玻璃、薄平簷、白牆、少裝飾），不照抄任何一家店。
# solid=False：玻璃是透明的，裡面由網頁放真的咖啡廳模型；solid=True：實心、深色玻璃，省效能。
import math
from shoplib import *

PI = math.pi
SLAB = 3.66      # 平簷的高度（咖啡廳牆頂 3.66）


def shell(R, solid):
    mWall = M('wall', '#fbfbfa', 0.8)
    mWhite = M('white', '#f4f4f2', 0.4)
    mSteel = M('fin', '#aeb4bc', 0.35, 0.5)
    mGlassD = M('glass_dark', '#3f545c', 0.12)
    mPane = mGlassD if solid else M('pane', '#cfe6ea', 0.05, 0.0, alpha=0.2)
    mLed = M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    if solid:
        R.box(12.3, 0.1, 8.3, 0, 0, 0, mWhite, bevel=0.03)
        R.box(12.1, SLAB - 0.05, 8.1, 0, 0.05, 0, mWall, bevel=0.02)
        for z, w in ((-1.85, 3.1), (1.925, 3.25)):                       # 左面兩扇窗，位置跟咖啡廳一樣
            R.box(0.05, 3.05, w, -6.06, 0.25, z, mGlassD, bevel=0.006)
    # 正面、右面：一整片落地玻璃，只留細細的直線
    H = SLAB - 0.12
    R.box(12.04, H, 0.03, 0, 0.12, 4.07, mPane, bevel=0)
    R.box(0.03, H, 8.1, 6.07, 0.12, 0, mPane, bevel=0)
    for x in (-6.02, -4.35, -2.7, -1.05, 0.5, 2.05, 3.4, 4.7, 6.05):
        R.box(0.035, H, 0.09, x, 0.12, 4.1, mSteel, bevel=0.004)
    for z in (-4.05, -2.05, 0, 2.05):
        R.box(0.09, H, 0.035, 6.1, 0.12, z, mSteel, bevel=0.004)
    for x in (0.38, 0.62):                                               # 門把
        R.box(0.035, 1.3, 0.05, x, 0.75, 4.17, mSteel, bevel=0.01)
    R.box(1.0, 2.35, 0.04, 3.6, 0.12, -4.16, mSteel, bevel=0.006)        # 後門
    R.box(1.4, 0.07, 0.8, 3.6, 0, -4.6, mWhite, bevel=0.01)
    # 薄平簷：往前、往右伸出去，底下一條燈
    R.box(13.3, 0.16, 9.35, 0.42, SLAB, 0.42, mWhite, bevel=0.03)
    R.box(12.0, 0.02, 0.06, 0, SLAB - 0.02, 4.35, mLed, bevel=0)
    R.box(0.06, 0.02, 8.0, 6.35, SLAB - 0.02, 0, mLed, bevel=0)
