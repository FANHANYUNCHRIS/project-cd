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
from shopfront import shell, skin, upper_front, F2, DEPTH, CROWN, WALL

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
skin(R, TOP, CROWN)                                                          # 側牆一路到最高處，跟屋頂的矮牆是同一片


def ribbon(F, w, h, y, z, n):
    F.box(w, h, 0.05, 0, y, z, mGlass, bevel=0.006)
    for k in range(1, n):
        F.box(0.03, h, 0.07, -w / 2 + k * w / n, y, z, mFin, bevel=0.003)


for s in (1, -1):
    ribbon(R.at(0, 0, 0, s * PI / 2), 7.0, 1.6, F2 + 0.88, 6.1, 1)
# 屋頂：跟牆切齊的一片平板（天窗擁有者不要，刪掉了）
Z0, Z1 = -4.4, 4.14 + DEPTH
R.box(12.0, 0.08, Z1 - Z0, 0, TOP, (Z0 + Z1) / 2, mWall, bevel=0)
# 屋頂（擁有者 2026-12-25 問正常會有什麼）：一圈矮牆、冷氣室外機、排煙管、水塔。設備都靠後面，從正面看不到
mGrey = M('roof_floor', '#dfe2e6', 0.9)
R.box(12.0, 0.02, Z1 - Z0 - 0.4, 0, TOP + 0.08, (Z0 + Z1) / 2, mGrey, bevel=0)
R.box(12.0, CROWN - TOP, WALL, 0, TOP, 4.09 + DEPTH + 0.05 - WALL / 2, mWall, bevel=0)     # 正面上緣：一整片，跟兩側的牆切齊
# 四周的牆 1.1 公尺，本身就擋得住人，不用再加玻璃欄杆（擁有者 2026-12-25）。後面接 rear.py 同高的牆
# 停機坪（擁有者 2026-12-25：拿掉太陽能板改這個）：全部是平的，黑底白字，外圈一條青色光，晚上會亮（cafe/scene.js 的 light()）。
# 每一圈都在同一個高度、互不重疊，遠看才不會閃。冷氣、水塔、排煙管都收進後面的設備箱（rear()），比四周的牆低
mPad, mMark, mLight = M('pad', '#1d1d1f', 0.7), M('pad_mark', '#f4f4f2', 0.6), M('pad_light', '#3ccfd3', 0.4, emit='#3ccfd3', emit_strength=0.3)
PAD, PADZ, SEG = TOP + 0.15, -0.35, 128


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


R.cyl(4.0, 4.0, 0.045, 0, TOP + 0.1, PADZ, mPad, seg=SEG, bevel=0)
for r0, r1, m in ((0, 3.0, mPad), (3.0, 3.16, mMark), (3.16, 3.82, mPad), (3.82, 3.92, mLight), (3.92, 4.0, mPad)):
    flat_ring(r0, r1, m)
for x in (-0.85, 0.85):
    R.box(0.42, 0.012, 2.7, x, PAD + 0.03, PADZ, mMark, bevel=0)
R.box(1.28, 0.012, 0.42, 0, PAD + 0.03, PADZ, mMark, bevel=0)
# 屋頂後面：設備箱（冷氣、水塔、排煙管都在裡面）和平的維修口（從樓梯間爬上來）。後半段屋頂是 rear.py 的，地面高 7.42
BACK, mBlack = 7.42, M('black', '#1d1d1f', 0.45)
R.box(6.0, 0.82, 1.5, 1.6, BACK, -6.9, mWhite, bevel=0.02)
R.box(5.6, 0.02, 1.1, 1.6, BACK + 0.82, -6.9, mBlack, bevel=0)
R.box(1.1, 0.16, 1.1, -4.4, BACK, -6.9, mBlack, bevel=0.01)
R.box(1.0, 0.03, 1.0, -4.4, BACK + 0.16, -6.9, mWhite, bevel=0.006)
bake_and_export('Outside', OUT, RES, SAMPLES, wall_z=-40)
