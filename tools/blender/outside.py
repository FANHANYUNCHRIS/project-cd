# 整棟店的外觀（16 公尺的正方體，擁有者 2026-12-27）。外殼在 cube.py；裡面由網頁放三層真的室內。招牌的字、停機坪的獨角獸、屋頂蓋子由網頁畫（cafe/scene.js）。
# 用法：blender -b --factory-startup -P tools/blender/outside.py -- <輸出資料夾> 2048 96
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shoplib import *
from shoplib import _finish, _obj
from cube import *

OUT, RES, SAMPLES = args()
reset()
R = ROOT
mShell, mFinO = M('wall', '#fbfbfa', 0.8), M('fin', '#1d1d1f', 0.45)
mClear, mTwo, mStairG = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.22), M('glass_two', '#a9c8cf', 0.6, 0.0, alpha=0.26), M('stair_glass', '#a9d0d8', 0.3, 0.0, alpha=0.24)
mLed = M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
hull(mShell)
for k in (1, 2, 3):
    side_glass(k, mClear if k == 1 else mTwo, mFinO)
    front_glass(k, mClear if k == 1 else mTwo, mFinO)
    rear_glass(k, mStairG, mFinO)
balcony()
# 大門：黑框一路接到招牌，中間沒有縫（門框在 cafe.py，近看時跟著正面收起來）
R.box(5.2, 1.0, 0.2, 0, 2.95, 4.2, M('black', '#1d1d1f', 0.45), bevel=0.01)
R.box(15.1, 0.02, 0.06, 0, 5.18, 4.5, mLed, bevel=0)                          # 門廊、陽台天花板各一條細燈
R.box(15.1, 0.02, 0.06, 0, 14.58, 4.5, mLed, bevel=0)
# 洗手間的窗：前半透明（洗手台），後半霧面
a, b, c, d = BATH
R.box(0.03, d - c, b - a, -7.8, c, (a + b) / 2, M('hall_frost', '#e3eef0', 0.55), bevel=0)
for z in (a + 0.02, b - 0.02):
    R.box(0.12, d - c, 0.04, -7.84, c, z, mFinO, bevel=0)
for y in (c, d - 0.04):
    R.box(0.12, 0.04, b - a, -7.84, y, (a + b) / 2, mFinO, bevel=0)
# 背面：一整條黑色雨庇，底下一條燈；三扇門的門框
R.box(15.98, 0.3, 1.25, 0, 2.62, -11.02, mBlack, bevel=0.006)
R.box(15.5, 0.014, 0.05, 0, 2.607, -11.35, mLed, bevel=0)
for (x0, x1), h in ((ESCAPE, DOORH), (GOODS, GOODSH), (WASTE, DOORH)):
    for x in (x0 + 0.03, x1 - 0.03):
        R.box(0.06, h, 0.42, x, 0.08, -10.2, mBlack, bevel=0)
    R.box(x1 - x0, 0.06, 0.42, (x0 + x1) / 2, h + 0.02, -10.2, mBlack, bevel=0)
# 樓板底下的燈：晚上從玻璃看得到每一層亮著
for y in (CEIL[1], CEIL[2], CEIL[3]):
    for z in (-2.2, 1.4):
        R.box(9.0, 0.02, 0.08, 0, y - 0.02, z, mLed, bevel=0)

# ── 屋頂：停機坪、煙囪、空調、樓梯開口 ─────────────────
ROOFY = F[4]
plate([(-7.6, -10, 7.6, 5.2)], [HATCH], ROOFY - 0.02, 0.02, M('roof_floor', '#dfe2e6', 0.9))
mPad, mMark, mLight = M('pad', '#1d1d1f', 0.7), M('pad_mark', '#ff5079', 0.6), M('pad_light', '#3ccfd3', 0.4, emit='#3ccfd3', emit_strength=0.3)
PADY, PADZ, SEG, G = ROOFY + 0.05, -2.4, 128, 3.7 / 4


def flat_ring(r0, r1, mat):
    bm = bmesh.new()
    ring = lambda r: [bm.verts.new((r * math.sin(k * 2 * PI / SEG), -PADZ - r * math.cos(k * 2 * PI / SEG), PADY)) for k in range(SEG)]
    b2 = ring(r1)
    if r0:
        a2 = ring(r0)
        for k in range(SEG):
            bm.faces.new((a2[k], b2[k], b2[(k + 1) % SEG], a2[(k + 1) % SEG]))
    else:
        bm.faces.new(b2)
    bm.normal_update()
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    o = _obj(bm, 'ring')
    R._place(o, (0, 0, 0), (0, 0, 0))
    return _finish(o, mat, smooth=False)


R.cyl(4.0 * G, 4.0 * G, 0.045, 0, ROOFY, PADZ, mPad, seg=SEG, bevel=0)
for r0, r1, m in ((0, 3.0, mPad), (3.0, 3.16, mMark), (3.16, 3.82, mPad), (3.82, 3.92, mLight), (3.92, 4.0, mPad)):
    flat_ring(r0 * G, r1 * G, m)
# 煙囪與開口共用後排中心線，管口高出屋面 1.80 公尺；下方接管另行設計
mPipe, mPipe2, mRing, mB = M('chimney', '#9aa1a9', 0.32, 0.55), M('chimney_in', '#17181b', 0.9), M('cyan', '#3ccfd3', 0.5), M('black', '#1d1d1f', 0.45)
CZ = (HATCH[2] + HATCH[3]) / 2
ACX = -(HATCH[0] + HATCH[1]) / 2
MOUTH = ROOFY + 1.80
R.box(2.0, 0.1, 0.72, 0, ROOFY, CZ, mWhite, bevel=0.02)
for x, r in ((-0.4, 0.2), (0.4, 0.2)):
    R.cyl(r + 0.06, r + 0.06, 0.05, x, ROOFY + 0.1, CZ, mB, seg=48, bevel=0.008)
    R.cyl(r, r, MOUTH - ROOFY - 0.14, x, ROOFY + 0.14, CZ, mPipe, seg=64, bevel=0.004)
    R.cyl(r + 0.012, r + 0.012, 0.025, x, MOUTH - 0.16, CZ, mRing, seg=64, bevel=0)
    R.cyl(r - 0.03, r - 0.03, 0.17, x, MOUTH - 0.02, CZ, mPipe2, seg=48, bevel=0)
    for k in range(4):
        t = k * PI / 2 + PI / 4
        R.cyl(0.012, 0.012, 0.17, x + (r - 0.015) * math.cos(t), MOUTH - 0.01, CZ + (r - 0.015) * math.sin(t), mB, seg=10, bevel=0)
    R.cyl(r + 0.05, r + 0.05, 0.035, x, MOUTH + 0.16, CZ, mB, seg=64, bevel=0.01)
    R.cyl(r - 0.06, r + 0.03, 0.05, x, MOUTH + 0.195, CZ, mB, seg=64, bevel=0.01)
# 空調主機：白色機身、兩個風扇蓋（不會轉），靠右後角
R.box(3.3, 0.72, 1.7, ACX, ROOFY + 0.1, CZ, mWhite, bevel=0.04)
R.box(3.5, 0.1, 1.9, ACX, ROOFY, CZ, mWhite, bevel=0.02)
mFan, mGrill = M('fan', '#3a3d42', 0.6), M('steel2', '#c9cdd3', 0.35, 0.4)
for x in (ACX - 0.8, ACX + 0.8):
    R.cyl(0.66, 0.66, 0.03, x, ROOFY + 0.82, CZ, mGrill, seg=64, bevel=0.006)
    R.cyl(0.6, 0.6, 0.012, x, ROOFY + 0.846, CZ, mFan, seg=64, bevel=0)
    for k in range(5):
        t = k * PI * 0.4 + 0.3
        R.box(0.44, 0.012, 0.2, x + 0.31 * math.cos(t), ROOFY + 0.858, CZ - 0.31 * math.sin(t), mGrill, bevel=0.004, ry=t)
    R.cyl(0.13, 0.13, 0.03, x, ROOFY + 0.856, CZ, mWhite, seg=32, bevel=0.006)
for k in range(5):
    R.box(2.9, 0.03, 0.012, ACX, ROOFY + 0.26 + k * 0.1, CZ + 0.854, mFan, bevel=0)
a, b, c, d = HATCH                                                          # 開口的黑色收邊
for w, dd, x, z in ((b - a + 0.12, 0.06, (a + b) / 2, d + 0.03), (b - a + 0.12, 0.06, (a + b) / 2, c - 0.03), (0.06, d - c, a - 0.03, (c + d) / 2), (0.06, d - c, b + 0.03, (c + d) / 2)):
    R.box(w, 0.014, dd, x, ROOFY, z, mB, bevel=0)
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
