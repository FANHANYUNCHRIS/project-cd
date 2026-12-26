# 垃圾車（擁有者 2026-12-26：定時有垃圾車來收回收區的垃圾）。自己畫的通用造型，不照任何一款車、不放標誌和單位名稱。車頭朝 +x，畫法跟 cafe.py 的送貨車一樣
# 重建：blender -b --factory-startup -P tools/blender/trash.py -- cafe/models 1024 64
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
mWhite, mBlack, mBody, mDeep = M('white', '#f4f4f2', 0.4), M('black', '#1d1d1f', 0.45), M('trash_body', '#dfe3e6', 0.45), M('trash_deep', '#9aa1a8', 0.5)
mGlassV, mTail, mLed, mSteel, mGreen = M('van_glass', '#8d99a3', 0.15), M('van_tail', '#c8443c', 0.5), M('van_led', '#fff6e2', 0.4), M('steel', '#c9cdd3', 0.25, 0.9), M('green', '#5f9a63', 0.6)
V = ROOT
V.box(4.7, 0.16, 1.4, 0.05, 0.4, 0, mBlack, bevel=0.03)
V.box(1.2, 1.5, 1.66, 1.82, 0.46, 0, mWhite, bevel=0.12, seg=4)               # 車頭
V.box(0.04, 0.62, 1.4, 2.41, 1.16, 0, mGlassV, bevel=0.02)
V.box(0.05, 0.12, 1.3, 2.415, 0.62, 0, mBlack, bevel=0.02)
V.box(0.3, 0.09, 0.9, 1.7, 1.96, 0, M('amber', '#ffb340', 0.4), bevel=0.03)          # 車頂警示燈
V.box(2.75, 1.62, 1.74, -0.22, 0.56, 0, mBody, bevel=0.1, seg=4)                # 車斗
V.box(0.95, 1.36, 1.7, -1.95, 0.5, 0, mWhite, bevel=0.14, seg=4)                # 後面的收集口
V.box(0.06, 0.6, 1.36, -2.41, 0.72, 0, mBlack, bevel=0.02)
V.box(0.3, 0.05, 1.5, -2.42, 0.64, 0, mSteel, bevel=0.01)
V.box(0.05, 0.1, 1.5, -2.42, 1.42, 0, mSteel, bevel=0.01)
for s in (-1, 1):
    V.box(0.66, 0.5, 0.02, 1.86, 1.2, s * 0.832, mGlassV, bevel=0.01)
    V.box(0.05, 0.13, 0.26, 2.42, 0.78, s * 0.56, mLed, bevel=0.01)
    V.box(0.05, 0.2, 0.1, -2.43, 1.1, s * 0.76, mTail, bevel=0.01)
    V.box(0.1, 0.24, 0.1, 2.2, 1.3, s * 0.93, mBlack, bevel=0.02)
    V.box(2.5, 0.16, 0.02, -0.22, 1.86, s * 0.872, mGreen, bevel=0.004)              # 一條綠色
    for x in (-1.25, -0.56, 0.12, 0.81):
        V.box(0.06, 1.18, 0.03, x, 0.62, s * 0.875, mDeep, bevel=0.006)
    V.cyl(0.03, 0.03, 0.9, -1.66, 1.0, s * 0.89, mSteel, seg=16, rz=0.5)              # 油壓桿
    for x in (1.75, -1.0):
        V.cyl(0.4, 0.4, 0.24, x, 0.4 - 0.12, s * 0.74, mBlack, seg=36, bevel=0.03, rx=PI / 2)
        V.cyl(0.2, 0.2, 0.02, x, 0.4 - 0.01, s * 0.868, mSteel, seg=28, bevel=0.004, rx=PI / 2)
bake_and_export('Trash', OUT, RES, SAMPLES, wall_z=-40)
