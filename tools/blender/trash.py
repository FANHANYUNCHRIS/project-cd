# 垃圾車（擁有者 2026-12-26：定時有垃圾車來收回收區的垃圾；不造成網頁卡頓為前提，增加質感與美觀）。
# 自己畫的通用造型，不照任何一款車、不放標誌和單位名稱。車頭朝 +x
# 重建：blender -b --factory-startup -P tools/blender/trash.py -- cafe/models 1024 64
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
_box = Frame.box
Frame.box = lambda self, *a, seg=1, **k: _box(self, *a, seg=min(seg, 1), **k)

mWhite = M('white', '#f4f4f2', rough=0.22, metal=0.12)
mBlack = M('black', '#1d1d1f', rough=0.55, metal=0.0)
mGloss = M('gloss', '#121417', rough=0.16, metal=0.05)
mTire  = M('tire', '#1a1c1f', rough=0.88, metal=0.0)
mBody  = M('trash_body', '#dfe3e6', rough=0.28, metal=0.15)
mDeep  = M('trash_deep', '#9aa1a8', rough=0.38, metal=0.2)
mGlass = M('car_glass', '#12161c', rough=0.06, metal=0.05)
mTail  = M('van_tail', '#e02d36', rough=0.35, emit='#e02d36', emit_strength=0.6)
mLed   = M('van_led', '#fff6e2', rough=0.35, emit='#fff6e2', emit_strength=0.9)
mSteel = M('steel', '#cfd4dc', rough=0.22, metal=0.85)
mGreen = M('green', '#4d8a55', rough=0.35, metal=0.1)

V = ROOT
V.box(4.7, 0.16, 1.4, 0.05, 0.40, 0, mBlack, bevel=0)
V.box(1.2, 1.50, 1.66, 1.82, 0.46, 0, mWhite, bevel=0.10, seg=1)               # 車頭
V.box(0.04, 0.62, 1.42, 2.41, 1.16, 0, mGlass, bevel=0)
V.box(0.05, 0.13, 1.32, 2.415, 0.62, 0, mGloss, bevel=0)
V.box(0.30, 0.09, 0.90, 1.70, 1.96, 0, M('amber', '#ffb340', rough=0.3, emit='#ffb340', emit_strength=0.6), bevel=0)  # 警示燈
V.box(2.75, 1.62, 1.74, -0.22, 0.56, 0, mBody, bevel=0.08, seg=1)              # 車斗
V.box(0.95, 1.36, 1.70, -1.95, 0.50, 0, mWhite, bevel=0.10, seg=1)             # 收集口
V.box(0.06, 0.60, 1.36, -2.41, 0.72, 0, mGloss, bevel=0)
V.box(0.30, 0.05, 1.50, -2.42, 0.64, 0, mSteel, bevel=0)
V.box(0.05, 0.10, 1.50, -2.42, 1.42, 0, mSteel, bevel=0)
for s in (-1, 1):
    V.box(0.66, 0.50, 0.02, 1.86, 1.20, s * 0.832, mGlass, bevel=0)
    V.box(0.05, 0.13, 0.26, 2.42, 0.78, s * 0.56, mLed, bevel=0)
    V.box(0.05, 0.20, 0.10, -2.43, 1.10, s * 0.76, mTail, bevel=0)
    V.box(0.10, 0.24, 0.10, 2.20, 1.30, s * 0.93, mGloss, bevel=0)
    V.box(2.50, 0.16, 0.02, -0.22, 1.86, s * 0.872, mGreen, bevel=0)           # 清潔車腰帶
    for x in (-1.25, -0.56, 0.12, 0.81):
        V.box(0.06, 1.18, 0.03, x, 0.62, s * 0.875, mDeep, bevel=0)
    V.cyl(0.03, 0.03, 0.90, -1.66, 1.00, s * 0.89, mSteel, seg=12, rz=0.5)     # 高光油壓桿
    for x in (1.75, -1.0):
        t_obj = V.cyl(0.40, 0.40, 0.24, x, 0.40 - 0.12, s * 0.74, mTire, seg=22, bevel=0.026, rx=PI / 2)
        for md in t_obj.modifiers:
            if md.type == 'BEVEL':
                md.segments = 1
        V.cyl(0.22, 0.22, 0.018, x, 0.40 - 0.009, s * 0.866, mSteel, seg=16, bevel=0, rx=PI / 2)
        V.cyl(0.06, 0.06, 0.020, x, 0.40 - 0.010, s * 0.870, mGloss, seg=8, bevel=0, rx=PI / 2)

bake_and_export('Trash', OUT, RES, SAMPLES, wall_z=-40)
