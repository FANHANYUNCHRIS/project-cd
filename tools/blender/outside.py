# 整棟店的外觀（擁有者 2026-12-25：滾輪拉遠看到店的外觀，按住右鍵可以轉一圈，所以四面都要做；風格照蘋果、特斯拉展示店的極簡）。
# 一樓玻璃是透明的，裡面由網頁放真的咖啡廳（cafe.glb）。招牌的字也由網頁畫（cafe/scene.js 的 facade）。
# 用法（輸出 outside.glb＋outside-ao.png，再用 Pillow 轉灰階 webp 後刪 png）：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/outside.py -- cafe/models 2048 64
# 沒有實體門市：不做門牌、營業時間。
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
from shoplib import *
from shoplib import _finish, _obj
from shopfront import shell, hull, sheet, roof_floor, HATCH, upper_front, grow, F2, DEPTH, EDGE, WALL

OUT, RES, SAMPLES = args()
reset()
PI = math.pi
R = ROOT
OPT['warp'] = grow(lambda z: -2.6, lambda z: 4.385)
shell(R, False)
mWall, mWhite, mFin, mGlass = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('fin', '#1d1d1f', 0.45), M('glass_two', '#a9c8cf', 0.6, 0.0, alpha=0.26)

# 二樓：跟一樓一樣寬的方盒子；側牆和屋頂往前包住陽台，四邊切齊
TOP = F2 + 3.2
# 二樓裡面（擁有者 2026-12-25：玻璃不要像一整片燈箱）：簡單的房間和家具輪廓，位置照 office.py；hall、deck 開頭的材質晚上會亮、休息時會暗
mHall, mDeck, mSeat, mDark = M('hall', '#ffffff', 0.8), M('deck', '#ffffff', 0.8), M('steel', '#c9cdd3', 0.35, 0.4), M('black', '#1d1d1f', 0.45)
R.box(12.0, 0.02, 8.0, 0, F2, -0.02, mDeck, bevel=0)
R.box(12.0, 0.16, 8.0, 0, F2 + 3.02, -0.02, mHall, bevel=0)
R.box(12.0, 3.0, 0.1, 0, F2 + 0.02, -3.95, mHall, bevel=0)
for s in (-1, 1):
    sheet(R, 'x', s * 5.985, 0.02, (-3.9, -3.5, 3.5, 3.9), (F2 + 0.02, F2 + 0.88, F2 + 2.48, F2 + 3.02), lambda z, y: abs(z) > 3.5 or y < F2 + 0.88 or y > F2 + 2.48, mHall)
n0 = len(PARTS)
for w, h, d, x, y, z, m in ((1.3, 0.05, 2.7, 3.4, 0.86, 0, mWhite), (1.2, 0.05, 2.6, -0.5, 0.86, 0.6, mDark), (2.2, 0.05, 0.9, -4.0, 0.72, -3.2, mDark), (1.0, 0.5, 0.06, -4.0, 0.95, -3.4, mDark),
                            (0.7, 1.7, 0.7, -0.52, 0, -3.4, mDark), (0.8, 1.9, 0.7, 3.66, 0, -3.5, mSeat), (0.5, 0.85, 3.0, -5.6, 0, 0.4, mWhite), (0.52, 0.03, 3.04, -5.6, 0.85, 0.4, mDark), (3.1, 0.9, 0.6, 1.62, 0, -3.5, mWhite),
                            (2.16, 0.66, 0.03, 2.55, 1.92, -3.88, mDark), (2.01, 0.66, 0.03, -4.0, 1.92, -3.88, mDark)):
    R.box(w, h, d, x, F2 + 0.02 + y, z, m, bevel=0.01)
for x, z0 in ((3.4, 0), (-0.5, 0.6)):                                          # 兩張工作台的腳
    for a in (-0.55, 0.55):
        for b in (-1.2, 1.2):
            R.box(0.05, 0.86, 0.05, x + a, F2 + 0.02, z0 + b, mDark, bevel=0)
tag(n0, 'dm_')                                                                # 真的二樓載好之後，這些替身就收起來
R.box(11.6, 0.02, 0.05, 0, F2 + 3.18, 4.5, M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0), bevel=0)   # 陽台天花板一條細燈
upper_front(R, mGlass)
hull(R, mWall, 9)                                                             # 左右、後面、屋頂、矮牆、正面上緣：同一塊


def ribbon(F, w, h, y, z, n):
    F.box(w, h, 0.05, 0, y, z, mGlass, bevel=0.006)
    for k in range(1, n):
        F.box(0.03, h, 0.07, -w / 2 + k * w / n, y, z, mFin, bevel=0.003)


for s in (1, -1):
    ribbon(R.at(0, 0, 0, s * PI / 2), 7.0, 1.6, F2 + 0.88, 6.1, 1)
# 屋頂地面：一整片，從最前面到最後面
Z0, Z1 = EDGE + 0.4, 4.14 + DEPTH - WALL
roof_floor(R, Z0 - 0.02, Z1, 6.0, TOP + 0.08, M('roof_floor', '#dfe2e6', 0.9))
# 停機坪（擁有者 2026-12-25：拿掉太陽能板改這個）：全部是平的，黑底白字，外圈一條青色光，晚上會亮（cafe/scene.js 的 light()）。
# 每一圈都在同一個高度、互不重疊，遠看才不會閃。冷氣、水塔、排煙管都收進後面的設備箱（rear()），比四周的牆低
mPad, mMark, mLight = M('pad', '#1d1d1f', 0.7), M('pad_mark', '#f4f4f2', 0.6), M('pad_light', '#3ccfd3', 0.4, emit='#3ccfd3', emit_strength=0.3)
PAD, PADZ, SEG, G = TOP + 0.15, -1.3, 128, 1.12


def flat_ring(r0, r1, mat):
    bm = bmesh.new()
    ring = lambda r: [bm.verts.new((r * math.sin(k * 2 * PI / SEG), -PADZ - r * math.cos(k * 2 * PI / SEG), PAD)) for k in range(SEG)]
    b = ring(r1)
    if r0:
        a = ring(r0)
        for k in range(SEG):
            bm.faces.new((a[k], b[k], b[(k + 1) % SEG], a[(k + 1) % SEG]))
    else:
        bm.faces.new(b)
    bm.normal_update()
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    o = _obj(bm, 'ring')
    R._place(o, (0, 0, 0), (0, 0, 0))
    return _finish(o, mat, smooth=False)


OPT['fix'] = True
R.cyl(4.0 * G, 4.0 * G, 0.045, 0, TOP + 0.1, PADZ, mPad, seg=SEG, bevel=0)
for r0, r1, m in ((0, 3.0, mPad), (3.0, 3.16, mMark), (3.16, 3.82, mPad), (3.82, 3.92, mLight), (3.92, 4.0, mPad)):
    flat_ring(r0 * G, r1 * G, m)
for x in (-0.85, 0.85):
    R.box(0.42 * G, 0.012, 2.7 * G, x * G, PAD + 0.03, PADZ, mMark, bevel=0)
R.box(1.28 * G, 0.012, 0.42 * G, 0, PAD + 0.03, PADZ, mMark, bevel=0)
OPT['fix'] = False
# 屋頂後面：右邊是設備平台；左後方是逃生梯走上來的開口，平常蓋著一片薄金屬板，有人上來才掀開（蓋子在 cafe/scene.js 的 lid，擁有者 2026-12-25）。後半段屋頂是 rear.py 的，地面高 7.42
BACK, mBlack = 7.42, M('black', '#1d1d1f', 0.45)
# 一座白色平台，靠右邊、離左邊的樓梯出口 4 公尺以上（擁有者 2026-12-26：煙囪原本在出口正前方，動線很怪）：左端兩支排煙管，右端是空調主機。
# 排煙管（擁有者 2026-12-26：屋頂要有漂亮的煙囪、會冒煙、不能比四周的牆高）：亮面不鏽鋼圓管，一支烘豆機、一支烤箱。最高 8.43，牆頂 8.52。煙由 cafe/scene.js 的 gears() 畫，機器在動才冒
OPT['fix'] = True
mPipe, mPipe2, mRing = M('chimney', '#9aa1a9', 0.32, 0.55), M('chimney_in', '#17181b', 0.9), M('cyan', '#3ccfd3', 0.5)
R.box(5.5, 0.1, 1.86, 3.95, BACK, -10.06, mWhite, bevel=0.02)
for x, r in ((1.75, 0.2), (2.43, 0.2)):
    R.cyl(r + 0.06, r + 0.06, 0.05, x, BACK + 0.1, -10.06, mBlack, seg=48, bevel=0.008)
    R.cyl(r, r, 0.62, x, BACK + 0.14, -10.06, mPipe, seg=64, bevel=0.004)
    R.cyl(r + 0.012, r + 0.012, 0.025, x, BACK + 0.6, -10.06, mRing, seg=64, bevel=0)
    R.cyl(r - 0.03, r - 0.03, 0.17, x, BACK + 0.74, -10.06, mPipe2, seg=48, bevel=0)
    for k in range(4):
        a = k * PI / 2 + PI / 4
        R.cyl(0.012, 0.012, 0.17, x + (r - 0.015) * math.cos(a), BACK + 0.75, -10.06 + (r - 0.015) * math.sin(a), mBlack, seg=10, bevel=0)
    R.cyl(r + 0.05, r + 0.05, 0.035, x, BACK + 0.92, -10.06, mBlack, seg=64, bevel=0.01)
    R.cyl(r - 0.06, r + 0.03, 0.05, x, BACK + 0.955, -10.06, mBlack, seg=64, bevel=0.01)
# 空調主機：白色機身，上面兩個圓形風扇（原本是一整片黑，擁有者 2026-12-26 看不出是什麼）
R.box(3.3, 0.72, 1.7, 4.97, BACK + 0.1, -10.06, mWhite, bevel=0.04)
mFan, mGrill = M('fan', '#3a3d42', 0.6), M('steel', '#c9cdd3', 0.35, 0.4)
for x in (4.17, 5.77):
    R.cyl(0.66, 0.66, 0.03, x, BACK + 0.82, -10.06, mGrill, seg=64, bevel=0.006)
    R.cyl(0.6, 0.6, 0.012, x, BACK + 0.846, -10.06, mFan, seg=64, bevel=0)
    for k in range(5):
        a = k * PI * 0.4 + 0.3
        R.box(0.44, 0.012, 0.2, x + 0.31 * math.cos(a), BACK + 0.858, -10.06 - 0.31 * math.sin(a), mGrill, bevel=0.004, ry=a)
    R.cyl(0.13, 0.13, 0.03, x, BACK + 0.856, -10.06, mWhite, seg=32, bevel=0.006)
for k in range(5):                                                        # 前面的進風縫
    R.box(2.9, 0.03, 0.012, 4.97, BACK + 0.26 + k * 0.1, -9.206, mFan, bevel=0)
OPT['fix'] = False
a, b, c, d = HATCH
R.box(b - a + 0.06, 0.012, 0.06, (a + b) / 2 - 0.03, BACK, d + 0.03, mBlack, bevel=0)
R.box(0.06, 0.012, d - c, a - 0.03, BACK, (c + d) / 2, mBlack, bevel=0)
# 開口四周不放玻璃護欄（擁有者 2026-12-26：加玻璃很奇怪，改回只有蓋子，兩邊油壓頂桿做粗）
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
