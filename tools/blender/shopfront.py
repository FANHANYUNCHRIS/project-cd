# 店面外殼：外觀（outside.py）和二樓辦公室的樓下（office.py）共用，兩邊才會長得一樣。
# 擁有者 2026-12-25：店面照蘋果、特斯拉展示店那種極簡風格。只取方向（落地玻璃、薄平簷、白牆、少裝飾），不照抄任何一家店。
# solid=False：玻璃是透明的，裡面由網頁放真的咖啡廳模型；solid=True：實心、深色玻璃，省效能。
import math
from shoplib import *
from shoplib import _finish, _obj

PI = math.pi
SLAB = 3.66      # 樓板的高度（咖啡廳牆頂 3.66）
F2 = 4.12        # 二樓地板
DEPTH = 1.42     # 陽台深度
WALL = 0.4       # 外牆厚度（擁有者 2026-12-25：牆太薄、像空心）；外緣在 x ±6.4、z -4.4
ROOF = F2 + 4.0  # 屋頂地面（擁有者 2026-12-27：二樓改成 4 公尺；一樓地板面到二樓地板面本來就是 4 公尺，從一樓地板到最高處 9.1 公尺）
HEADW = F2 + 3.08  # 二樓側窗的上緣
CROWN = ROOF - 0.02 + 1.12   # 整棟的最高處：平屋頂四周 1.1 公尺高的牆，跟外牆是同一片（擁有者 2026-12-25：完整的長方形，屋頂不要多一節）


# 整棟放大（擁有者 2026-12-25：車頭凸出來、車庫要停兩台車）：左右各加寬 WIDE、後面加深 DEEP；高度、家具、門的大小不變，只有牆、地板、櫃台在切線的地方拉長。
# 下面所有尺寸都還是放大前的數字，烘焙前才由 grow() 一次搬過去；網頁（scene.js、street.js）寫的是放大後的位置
WIDE, DEEP = 1.58, 2.1
WIDER = WIDE - 0.9    # 2026-12-27 改成正方形時，左右各再加寬多少；直接寫放大後位置的零件（OPT['fix']）跟著牆搬這麼多
AISLE = 0.0       # 車子搬到地下一樓以後，後面不用再加深（擁有者 2026-12-27：店面改成正方形，四邊約 16 公尺）


def grow(left, right):
    """left、right：室內的切線（那條線上不能有家具）。背面的切線固定：車庫左右 -0.7、3.7"""
    def f(x, y, z):
        rear = z < -4.3
        a, b = (-0.7, 3.7) if rear else (left(z), right(z))
        cut = -5.95 if y > ROOF - 0.12 else -4.6 if x < -0.7 else -6.2
        far = AISLE if z < (cut if cut < -5 else -6.06) else 0          # 左半邊：洗手間（後牆 -6.03）不動，後面的樓梯才搬
        return x - WIDE if x < a else x + WIDE if x > b else x, y, z - DEEP - far if z < cut else z
    return f


def glazing(R, mPane):
    mSteel = M('fin', '#1d1d1f', 0.45)
    # 正面、右面：一整片落地玻璃，只留細細的直線
    H = SLAB - 0.12
    for s in (-1, 1):
        R.box(4.86, H, 0.03, s * 3.59, 0.12, 4.07, mPane, bevel=0)
    # 大門（擁有者 2026-12-25：大門要明顯）：正中間的黑色門框。材質叫 door_ 開頭的，牆降下來時不會被切掉。玻璃門會自動開，由網頁做
    mDoor = M('door_black', '#1d1d1f', 0.45)
    for s in (-1, 1):
        R.box(0.26, 2.7, 0.2, s * 1.16, 0.1, 4.07, mDoor, bevel=0)          # 外側要貼到門廊的黑柱（1.26），中間不能留縫（擁有者 2026-12-25 截圖）
    R.box(2.58, 0.16, 0.2, 0, 2.64, 4.07, mDoor, bevel=0.01)
    R.box(2.58, SLAB - 2.76, 0.36, 0, 2.76, 4.08, mDoor, bevel=0)              # 門框上面到招牌：整片黑色實板，不要露出玻璃和白牆（擁有者 2026-12-25 截圖：大門上方還有空隙）
    R.box(2.56, 0.1, 0.32, 0, 0.012, 4.08, mDoor, bevel=0)                    # 門底的黑色收邊，跟地板平（只高 1 公分）；沒有的話白地板的邊會像一條縫
    R.box(0.03, H, 8.1, 6.16, 0.12, 0, mPane, bevel=0)
    for x in (-6.02, 6.02):                                                # 每邊一整片大玻璃，中間不切（擁有者 2026-12-25：極簡，像蘋果、特斯拉）
        R.box(0.035, H, 0.09, x, 0.12, 4.1, mSteel, bevel=0.004)
    for s in (-1, 1):                                                    # 玻璃的底框：沒有的話會留一條縫，遠看一閃一閃
        R.box(4.86, 0.1, 0.09, s * 3.59, 0.08, 4.07, mSteel, bevel=0.004)
    R.box(0.09, 0.1, 8.1, 6.16, 0.08, 0, mSteel, bevel=0.004)
    for z in (-4.05,):
        R.box(0.09, H, 0.035, 6.16, 0.12, z, mSteel, bevel=0.004)


def shell(R, solid):
    mWall = M('wall', '#fbfbfa', 0.8)
    mWhite = M('white', '#f4f4f2', 0.4)
    mSteel = M('fin', '#1d1d1f', 0.45)
    mGlassD = M('glass_dark', '#3f545c', 0.12)
    mLed = M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    if solid:
        R.box(12.3, 0.1, 8.3, 0, 0, 0, mWhite, bevel=0.03)
        R.box(12.1, SLAB - 0.05, 8.1, 0, 0.05, 0, mWall, bevel=0.02)
        R.box(0.05, 3.02, 7.86, -6.06, 0.24, 0, mGlassD, bevel=0.006)          # 左面跟右面一樣，一整片
    if solid:
        glazing(R, mGlassD)
        for s in (-1, 1):
            R.box(1.03, 2.54, 0.03, s * 0.515, 0.1, 4.09, mGlassD, bevel=0)
            R.box(0.06, 1.5, 0.06, s * 0.14, 0.6, 4.15, M('cyan', '#3ccfd3', 0.5) if s < 0 else M('pink', '#ff7eb3', 0.5), bevel=0.012)
    # 門廊：從店門一直到陽台前緣的黑色框，兩側各一條藍、粉燈
    mBlack = M('black', '#1d1d1f', 0.45)
    for s in (-1, 1):
        R.box(0.2, 3.5, DEPTH + 0.05, s * 1.36, 0, 4.12 + DEPTH / 2, mBlack, bevel=0.012)
        R.box(0.05, 3.2, 0.03, s * 1.3, 0.14, 4.16 + DEPTH, M('led_cyan', '#3ccfd3', 0.5, emit='#3ccfd3', emit_strength=0.8) if s < 0 else M('led_pink', '#ff7eb3', 0.5, emit='#ff7eb3', emit_strength=0.8), bevel=0)
    R.box(2.56, 0.1, DEPTH + 0.02, 0, 3.38, 4.11 + DEPTH / 2, mBlack, bevel=0.006)
    R.box(1.9, 0.02, 0.8, 0, 3.365, 4.85, mLed, bevel=0)
    balcony(R)
    if solid:
        skin(R, F2)


def skin(R, top, side_top=None):
    """外牆（擁有者 2026-12-25：一二樓建築一體成形）：左、右、後三面各是一整片從地面到屋頂的平牆，只在窗戶的位置挖洞，沒有腰線和接縫。top＝蓋到多高"""
    mWall = M('wall', '#fbfbfa', 0.8)
    FRONT = 4.09 + DEPTH + 0.05

    def face(put, a0, a1, holes, top=top):                                       # holes：[左, 右, 下, 上]，同一層的洞高度一樣
        rows = sorted({(h[2], h[3]) for h in holes if h[3] < top})
        y = 0
        for lo, hi in rows + [(top, top)]:
            if lo > y:
                put(a0, a1, y, lo)
            x = a0
            for h in sorted(h for h in holes if h[2] == lo and h[3] == hi) + [[a1, a1]]:
                if h[0] > x:
                    put(x, h[0], lo, hi)
                x = h[1]
            y = hi

    def side(s):
        return lambda a, b, y0, y1: y1 > y0 and R.box(WALL, y1 - y0, b - a, s * 6.2, y0, (a + b) / 2, mWall, bevel=0)
    up, tall = [-3.5, 3.5, F2 + 0.88, HEADW], side_top or top
    face(side(-1), -4.4, FRONT, [[-3.93, 3.93, 0.24, 3.26], up], tall)
    face(side(1), -4.4, FRONT, [[-3.93, 3.93, 0.24, 3.26], up], tall)
    face(lambda a, b, y0, y1: y1 > y0 and R.box(b - a, y1 - y0, WALL, (a + b) / 2, y0, -4.2, mWall, bevel=0), -6.0, 6.0, [])


def sheet(R, axis, at, thick, us, ys, solid, mat):
    """一整片牆，只在洞的地方留空，沒有任何接縫。axis='z'：牆面朝前後（us 是 x）；'x'：朝左右（us 是 z）。solid(u, y) 回傳那一格有沒有牆"""
    us, ys = sorted(us), sorted(ys); bm = bmesh.new(); V = {}
    def v(i, j, k):
        if (i, j, k) not in V:
            t = at + (k - 0.5) * thick
            V[i, j, k] = bm.verts.new(B @ R.pt((us[i], ys[j], t) if axis == 'z' else (t, ys[j], us[i])))
        return V[i, j, k]
    on = lambda i, j: 0 <= i < len(us) - 1 and 0 <= j < len(ys) - 1 and solid((us[i] + us[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)
    for i in range(len(us) - 1):
        for j in range(len(ys) - 1):
            if not on(i, j):
                continue
            for k in (0, 1):
                bm.faces.new([v(i, j, k), v(i + 1, j, k), v(i + 1, j + 1, k), v(i, j + 1, k)])
            for (a, b), (di, dj) in ((((i, j), (i, j + 1)), (-1, 0)), (((i + 1, j), (i + 1, j + 1)), (1, 0)), (((i, j), (i + 1, j)), (0, -1)), (((i, j + 1), (i + 1, j + 1)), (0, 1))):
                if not on(i + di, j + dj):
                    bm.faces.new([v(*a, 0), v(*b, 0), v(*b, 1), v(*a, 1)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(_obj(bm, 'sheet'), mat, 0, smooth=False)


def block(R, xs, ys, zs, solid, mat):
    """一整塊量體：格子裡有東西的地方連成同一塊，只留外表面，角落共用同一個點，所以完全沒有接縫。solid(x, y, z) 回傳那一格是不是實心"""
    xs, ys, zs = sorted(set(xs)), sorted(set(ys)), sorted(set(zs)); bm = bmesh.new(); V = {}; n = (len(xs) - 1, len(ys) - 1, len(zs) - 1)
    def v(c):
        if c not in V:
            V[c] = bm.verts.new(B @ R.pt((xs[c[0]], ys[c[1]], zs[c[2]])))
        return V[c]
    full = {(i, j, k) for i in range(n[0]) for j in range(n[1]) for k in range(n[2]) if solid((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, (zs[k] + zs[k + 1]) / 2)}
    for c in full:
        for ax in range(3):
            for d in (0, 1):
                o = list(c); o[ax] += 1 if d else -1
                if tuple(o) in full:
                    continue
                a, b = [q for q in range(3) if q != ax]; f = []
                for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    e = list(c); e[ax] += d; e[a] += p; e[b] += q; f.append(v(tuple(e)))
                bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(_obj(bm, 'block'), mat, 0, smooth=False)


def roof_floor(R, z0, z1, w, y, mat):
    """屋頂地面：一整片，只留樓梯的開口"""
    a, b, c, d = HATCH
    return block(R, [-w, a, b, w], [y, y + 0.02], [z0, c, d, z1], lambda x, _, z: not (a < x < b and z < d), mat)   # 開口後面到矮牆那一小條也不鋪，不然會看到一條細線


WCWIN = (-5.6, -4.55, 1.3, 2.7)              # 洗手間外牆的長窗（後、前、下、上）
BACKDOOR = (-3.63, -2.67, 2.25)               # 回收間通往樓梯間的後門（左、右、高）
ESCAPE = (-2.31, -1.12, 2.36)                 # 一樓逃生門的洞（左、右、高）
INSIDE = ((-5.45, -4.55), (-3.69, -2.79), 2.32)    # 店裡通往洗手間、回收區的兩個門洞


GOODS, HEAD = (-0.4, 3.6), 2.6                  # 出貨區的門（左、右）和背面所有門共用的上緣：雨庇的底（擁有者 2026-12-27：後方重新設計）


def rear_hole(x, y):
    """背面那片牆的洞：停車的空地、二樓走廊的玻璃、電梯的直窗、樓梯間的大玻璃"""
    L, ceil = SHAFT[0] - SHAFT[1] / 2, ROOF - 0.4
    return (GOODS[0] < x < GOODS[1] and y < HEAD) or (TOWER < x < L and F2 < y < ceil) or (4.02 < x < 6.18 and y < ceil) or (GLASS[0] < x < GLASS[1] and y < ceil) or (GLASS[0] < x < LANDING and F2 - 0.16 < y < ceil) or (ESCAPE[0] < x < ESCAPE[1] and y < ESCAPE[2])


def hull(R, mat, z1):
    """整棟的白色外殼：左右、後面、屋頂、四周矮牆、正面上緣，全部是同一塊（擁有者 2026-12-25：不要有縫隙）。z1＝做到多前面；-4.4 只做後半段（看二樓時用）"""
    L, front, deck, ceil = SHAFT[0] - SHAFT[1] / 2, 4.09 + DEPTH + 0.05, ROOF - 0.02, ROOF - 0.4
    left = right = [(-3.93, 3.93, 0.24, 3.26), (-3.5, 3.5, F2 + 0.88, HEADW)]             # 左右一樣，中間沒有柱子（擁有者 2026-12-26）
    def solid(x, y, z):
        if y > deck:                                                                         # 四周矮牆
            return abs(x) > 6 or z < EDGE + 0.4 or z > front - WALL
        if z < EDGE + 0.2:
            return not rear_hole(x, y)
        if z < -4.4:
            if x < -6.2 and WCWIN[0] < z < WCWIN[1] and WCWIN[2] < y < WCWIN[3]:
                return False
            return abs(x) > 6.2 or (y > ceil and not (HATCH[0] < x < HATCH[1] and HATCH[2] < z < HATCH[3]))
        if abs(x) > 6:
            return not any(a < z < b and lo < y < hi for a, b, lo, hi in (left if x < 0 else right))
        return y > F2 + 3.9 or (z < -4.0 and not (y < INSIDE[2] and any(a < x < b for a, b in INSIDE[:2])))
    zs = [EDGE, EDGE + 0.2, EDGE + 0.4, HATCH[3], -4.4, -4.0, front - WALL, front, WCWIN[0], WCWIN[1]] + [q for w in left + right for q in w[:2]]
    ys = [0, F2 - 0.16, F2, ceil, F2 + 3.9, deck, CROWN, WCWIN[2], WCWIN[3], ESCAPE[2], HEAD, INSIDE[2]] + [q for w in left + right for q in w[2:]]
    return block(R, [-6.4, -6.2, -6, *INSIDE[0], *INSIDE[1], ESCAPE[0], ESCAPE[1], *GLASS, LANDING, HATCH[0], HATCH[1], TOWER, *GOODS, L, 4.02, 6, 6.18, 6.2, 6.4], ys, [z for z in zs if z <= z1], solid, mat)


DOOR = 5.1                                   # 通往電梯的門，一二樓和電梯對齊同一個 x


def indoor(R, plain=False):
    """通往後面電梯的室內門（在後牆右邊），一二樓各一扇。plain＝跟牆一樣白、沒有黑框和字（擁有者 2026-12-25：一樓的電梯不要讓客人注意到）"""
    mBlack, mFrost, mWall = M('bdoor_black', '#1d1d1f', 0.45), M('bdoor_frost', '#b9cdd1', 0.3), M('bdoor_wall', '#fbfbfa', 0.8)   # bdoor_ 開頭：後牆降下來時整扇收起來，不會被切一半
    for s in (-1, 1):
        if not plain:
            R.box(0.08, 2.24, 0.14, DOOR + s * 0.66, 0, -3.95, mBlack, bevel=0.008)
        R.box(0.6, 2.2, 0.05, DOOR + s * 0.305, 0.02, -3.945 if plain else -3.96, mWall if plain else mFrost, bevel=0.006)
        R.box(0.02 if plain else 0.03, 0.5 if plain else 0.7, 0.05, DOOR + s * 0.07, 0.85 if plain else 0.75, -3.91, M('bdoor_steel', '#c9cdd3', 0.25, 0.9) if plain else mBlack, bevel=0.008)
    if not plain:
        R.box(1.4, 0.36, 0.14, DOOR, 2.22, -3.95, mBlack, bevel=0.008)                   # 門楣（字由網頁畫）


def restroom(R):
    """洗手間裡面和兩間的空氣循環機（擁有者 2026-12-26：加小便斗、洗手台要鏡子、排合理的動線、兩間都要通風）。
    直接寫放大後的位置：洗手間室內 x -7.09～-5.11、z -4.38～-7.95。小便斗和馬桶靠外牆（左邊）；洗手台靠隔間牆（右邊），外牆那一段是透明窗，從外面只看得到有人在洗手（擁有者 2026-12-26：看得到裡面、看不到隱私）。
    一次一個人用的無障礙洗手間（2026-12-26 照建築物無障礙設施設計規範）：門口是洗手台和鏡子，隔板後面是小便斗和馬桶，中間留直徑 1.5 公尺給輪椅迴轉，馬桶兩側有扶手和求助鈴；不要再隔成小間。door_ 開頭的材質牆降下來時不會被切掉"""
    OPT['fix'] = True
    mW, mB, mS = M('door_white', '#f4f4f2', 0.4), M('door_dark', '#1d1d1f', 0.45), M('door_chrome', '#c9cdd3', 0.25, 0.9)
    mC, mMir, mPart = M('door_ceramic', '#ffffff', 0.18), M('door_mirror', '#d9e9ee', 0.1), M('wall', '#fbfbfa', 0.8)
    XW, Y = -7.09, 0.12
    # 洗手台＋鏡子：靠隔間牆，面向外牆的窗
    XR, ZB = -5.1, -4.92
    R.box(0.42, 0.09, 0.8, XR - 0.21, Y + 0.72, ZB, mW, bevel=0.012)                       # 懸空的檯面，下面淨空給輪椅的膝蓋
    R.cyl(0.16, 0.12, 0.1, XR - 0.24, Y + 0.81, ZB, mC, seg=28)
    R.box(0.026, 0.28, 0.026, XR - 0.05, Y + 0.8, ZB, mB, bevel=0.004)                      # 水龍頭（彎管不吃 fix，所以用直的）
    R.box(0.16, 0.022, 0.026, XR - 0.117, Y + 1.058, ZB, mB, bevel=0.004)
    R.box(0.02, 0.04, 0.02, XR - 0.185, Y + 1.02, ZB, mB, bevel=0.003)
    R.cyl(0.03, 0.03, 0.14, XR - 0.12, Y + 0.81, ZB + 0.34, M('door_pink', '#ff7eb3', 0.5), seg=16)
    R.box(0.03, 1.25, 0.8, XR - 0.02, Y + 0.98, ZB, mB, bevel=0.004)
    R.box(0.012, 1.21, 0.76, XR - 0.041, Y + 1.0, ZB, mMir, bevel=0)
    for dz, w in ((0.12, 0.09), (-0.05, 0.03)):                                             # 鏡面的反光線
        R.box(0.004, 0.72, w, XR - 0.049, Y + 1.34, ZB + dz, M('door_shine', '#ffffff', 0.2), bevel=0, rx=0.42)
    R.box(0.03, 0.025, 0.8, XR - 0.05, Y + 2.26, ZB, M('led_wc', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0), bevel=0)
    # 裡面的牆：晚上跟走廊一起亮，窗裡才看得清楚。不做天花板，看一樓時才看得到裡面（擁有者 2026-12-26）
    mLit = M('hall_wc', '#ffffff', 0.8)
    R.box(0.006, 2.7, 1.2, XR - 0.003, Y, -5.0, mLit, bevel=0)
    # 洗手區和裡面之間一片到頂的隔板，右邊留走道（跟洗手台的角最窄 91 公分，輪椅過得去）：站在窗外任何角度都看不到小便斗
    R.box(0.68, 2.3, 0.05, XW + 0.34, Y, -5.56, mLit, bevel=0)
    # 小便斗：壁掛、感應沖水，兩邊有擋板
    R.box(0.05, 0.86, 0.38, XW + 0.025, Y + 0.38, -5.98, mC, bevel=0.012)
    R.box(0.3, 0.5, 0.36, XW + 0.17, Y + 0.38, -5.98, mC, bevel=0.07, seg=4)
    R.box(0.2, 0.012, 0.24, XW + 0.17, Y + 0.876, -5.98, M('door_bowl', '#b9c2c8', 0.3), bevel=0.004)
    R.box(0.012, 0.09, 0.13, XW + 0.055, Y + 1.08, -5.98, mB, bevel=0)
    # 馬桶靠最裡面的牆、面向門口，中心離右邊的牆 44 公分；右牆 L 型扶手、左邊可以掀起來的扶手
    XT, ZT = -5.54, -7.95
    R.box(0.42, 0.44, 0.17, XT, Y + 0.36, ZT + 0.1, mC, bevel=0.03, seg=3)
    R.box(0.24, 0.36, 0.44, XT, Y, ZT + 0.38, mC, bevel=0.06, seg=3)
    R.box(0.38, 0.07, 0.52, XT, Y + 0.36, ZT + 0.43, mC, bevel=0.03, seg=3)
    R.box(0.08, 0.03, 0.04, XT, Y + 0.81, ZT + 0.1, mS, bevel=0.004)
    R.box(0.035, 0.035, 0.72, XR - 0.06, Y + 0.7, ZT + 0.6, mS, bevel=0.012)
    R.box(0.035, 0.68, 0.035, XR - 0.06, Y + 0.7, ZT + 0.95, mS, bevel=0.012)
    for y, z in ((0.7, 0.26), (1.35, 0.95)):
        R.box(0.06, 0.05, 0.05, XR - 0.03, Y + y, ZT + z, mS, bevel=0.008)
    for y in (0.5, 0.7):
        R.box(0.035, 0.035, 0.72, XT - 0.36, Y + y, ZT + 0.37, mS, bevel=0.012)
    R.box(0.035, 0.235, 0.035, XT - 0.36, Y + 0.5, ZT + 0.73, mS, bevel=0.012)
    R.box(0.07, 0.34, 0.03, XT - 0.36, Y + 0.45, ZT + 0.015, mS, bevel=0.006)
    R.cyl(0.055, 0.055, 0.1, XR - 0.06, Y + 0.55, ZT + 1.08, mW, seg=18, rz=0)
    for y in (0.95, 0.25):                                                                   # 求助鈴：坐著按得到、跌倒在地上也按得到
        R.box(0.02, 0.12, 0.12, XR - 0.01, Y + y, ZT + 0.78, mW, bevel=0.004)
        R.cyl(0.035, 0.035, 0.02, XR - 0.03, Y + y + 0.05, ZT + 0.78, M('door_red', '#e0333c', 0.4), seg=18)
    for z in (-0.17, 0.17):                                                                  # 小便斗兩側的扶手
        R.box(0.42, 0.035, 0.035, XW + 0.21, Y + 1.0, -5.98 + z * 1.55, mS, bevel=0.012)
    # 空氣循環機在 scene.js 畫：貼著牆烘影子會變成一塊黑
    OPT['fix'] = False


def washroom(R, inside):
    """後面一樓的附屬空間：左半是洗手間、右半是清潔回收間（擁有者 2026-12-25 問原本的方盒子怎麼設計比較好）。
    外牆跟整棟切齊，上緣和二樓走廊的黑色樓板同一條線，頂上種綠籬。inside＝裡面也要做（看一樓背面時後牆會降下來）"""
    mWall, mWhite, mBlack = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('black', '#1d1d1f', 0.45)
    H, Z, X0, X1 = 2.95, -6.03, -6.37, -2.08     # 縮 3 公分，跟外面樓梯間的牆疊在一起才不會閃
    D, CZ, CX, W = -4.38 - Z, (Z - 4.38) / 2, (X0 + X1) / 2, X1 - X0
    if inside:
        R.box(0.2, H, D - 0.1, -4.1, 0, CZ + 0.05, mWall, bevel=0)                     # 隔間牆：不要碰到外牆的外表面，會閃
    R.box(0.2, H, D, X1 - 0.1, 0, CZ, mWall, bevel=0)
    sheet(R, 'x', X0 + 0.1, 0.2, (Z, WCWIN[0], WCWIN[1], -4.38), (0, WCWIN[2], WCWIN[3], H), lambda z, y: not (WCWIN[0] < z < WCWIN[1] and WCWIN[2] < y < WCWIN[3]), mWall)
    sheet(R, 'z', Z + 0.1, 0.2, (X0 + 0.2, BACKDOOR[0], BACKDOOR[1], X1 - 0.2), (0, BACKDOOR[2], H), lambda x, y: not (BACKDOOR[0] < x < BACKDOOR[1] and y < BACKDOOR[2]), mWall)
    mSteel = M('steel', '#c9cdd3', 0.25, 0.9)
    R.box(2.0, 0.12, 1.5, -5.2, 0, -5.12, M('floor', '#ffffff', 0.6), bevel=0)
    R.box(1.86, 0.12, D - 0.2, -3.08, 0, CZ + 0.1, M('floor', '#ffffff', 0.6), bevel=0)      # 清潔回收間：三個分類桶、層架
    OPT['fix'] = True
    for k, m in enumerate((mWhite, M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5))):
        z = -5.45 - k * 0.6                                                     # 靠左牆一排，中間的走道從店裡直通後門（擁有者 2026-12-26：客人進來回收、垃圾從後門出去）
        R.box(0.4, 0.86, 0.52, -4.69, 0.12, z, mWhite, bevel=0.03, seg=3)
        R.box(0.42, 0.06, 0.54, -4.69, 0.98, z, mBlack if k == 0 else m, bevel=0.015)
        R.box(0.012, 0.16, 0.3, -4.486, 0.76, z, mBlack, bevel=0.01)                  # 投入口
    OPT['fix'] = False
    if inside:
        restroom(R)


# 背面（擁有者 2026-12-25：電梯放在建築外面、背面；一座客貨共用的電梯、逃生樓梯）。網頁的車廂和門照這些數字放
GAL = -6.6                                   # 二樓後走廊的外緣；走廊從牆 -4.4 到這裡，寬 2.2 公尺
PLANE, EDGE = -8.16, -8.3                    # 背面玻璃的面、白牆的外緣：整個背面切齊成一個方盒（擁有者 2026-12-25：後面太複雜，要簡單）
SHAFT = (DOOR, 2.3)                          # 電梯的中心 x、寬；深度是 GAL 往後 1.6
TURN, LAND, RUN, FOOT = 2.11, -5.18, -2.0, -2.54   # 樓梯：一樓半的平台高度、平台的右緣、二樓以上的樓梯口、一樓的樓梯口。一樓那段往左收（每階深 24 公分，直通樓梯的下限），右邊留 1.4 公尺的直通走道：回收間後門 → 逃生門，樓梯不擋路（擁有者 2026-12-26）
OUTER, INNER, STEP = -7.6, -6.58, 2.9 / 11    # 樓梯外側、內側兩段的中線（收在白牆裡，洗手間在它和房子中間）；每階深 26.4 公分
TOWER = -0.9                                 # 樓梯間右邊那面牆的外緣
HATCH = (-5.4, RUN, EDGE + 0.4, INNER + 0.49)  # 屋頂地板的開口（左、右、後、前）：逃生梯從這裡走上停機坪，跟地板齊平、不加高（擁有者 2026-12-25）
EXIT = (-6.12, -4.74)                        # 一樓電梯前通到車子旁邊的安全出口（後、前）
GLASS = (-5.8, -2.35)                         # 樓梯間背面的大片玻璃（左、右），從地面到二樓天花板，看得到裡面的樓梯（擁有者 2026-12-25）

LANDING = TOWER - 0.2                         # 二樓那一段玻璃往右開到走廊旁邊，看得到走廊的門接到樓梯平台（擁有者 2026-12-25）


def rear(R, top):
    """top＝蓋到多高"""
    mBlack, mSteel, mPane = M('black', '#1d1d1f', 0.45), M('steel', '#c9cdd3', 0.25, 0.9), M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
    mTread, mFrost, mDeck = M('tread', '#8e939b', 0.7), M('frost', '#b9cdd1', 0.3), M('deck', '#d9dce0', 0.8)
    mGrey, mLed = M('roof_floor', '#dfe2e6', 0.9), M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    HOUSE = -4.4
    MID, BACK, GZ, GD = GAL - 0.8, GAL - 1.56, (GAL + HOUSE) / 2, HOUSE - GAL     # 電梯井中間、後緣；走廊中線、寬度
    CEIL = ROOF - 0.4                                                           # 走廊天花板：上面是一整片白色厚屋頂

    def up(w, d, x, z, y0, y1, m, bevel=0.006):                         # 直的東西
        R.box(w, y1 - y0, d, x, y0, z, m, bevel=bevel)

    def flat(w, h, d, x, y, z, m, bevel=0.006):
        R.box(w, h, d, x, y, z, m, bevel=bevel)

    def slope(x0, y0, x1, y1, z, h, d, m):                               # 斜的扶手、側板
        a = math.atan2(y1 - y0, x1 - x0)
        if abs(a) > PI / 2:
            a -= math.copysign(PI, a)
        R.box(math.hypot(x1 - x0, y1 - y0), h, d, (x0 + x1) / 2, (y0 + y1) / 2 - h / 2, z, m, bevel=0.006, rz=a)

    # 兩扇通往室內的門（外面這一側）
    dBlack, dFrost = M('bdoor_black', '#1d1d1f', 0.45), M('bdoor_frost', '#b9cdd1', 0.3)
    for y in (0.1, F2):
        for s in (-1, 1):
            R.box(0.08, 2.24, 0.08, DOOR + s * 0.66, y, HOUSE - 0.02, dBlack, bevel=0.006)
            R.box(0.6, 2.18, 0.04, DOOR + s * 0.305, y + 0.02, HOUSE - 0.015, dFrost, bevel=0.004)
            R.box(0.03, 0.7, 0.05, DOOR + s * 0.07, y + 0.75, HOUSE - 0.05, dBlack, bevel=0.008)
        R.box(1.4, 0.1, 0.08, DOOR, y + 2.22, HOUSE - 0.02, dBlack, bevel=0.006)
    # 外牆（擁有者 2026-12-25 重新設計：極簡、像蘋果和特斯拉的店）：左、後、右三面各是從地面到最高處的一整片白牆，中間沒有接縫。
    # 電梯和樓梯只到二樓，屋頂是平的，只留維修口和一座矮設備箱，都比四周的牆低，平常看不到（擁有者 2026-12-25）
    mWall, mWhite, mCy, mPk = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    mGlassD = M('glass_dark', '#3f545c', 0.12)
    TOP, L, FRONT = ROOF - 0.02, SHAFT[0] - SHAFT[1] / 2, -6.0
    SLABB, P0, P1 = F2 - 0.16, 4.02, 6.18                                                   # 走廊底、電梯直窗的左右
    hull(R, M('shell', '#fbfbfa', 0.8), -4.4)                                                # 看外觀時收起來，換成 outside.py 的整塊外殼
    E0, E1 = DOOR - 1.05, DOOR + 1.05                                                       # 電梯門口的左右
    # 電梯井的左牆、樓梯間的右牆（二樓走廊進樓梯間的門開在這面）
    sheet(R, 'x', L - 0.05, 0.1, (EDGE + 0.2, GAL, *EXIT, HOUSE), (0, 2.36, SLABB, TOP - 0.02), lambda z, y: z < GAL or (y < SLABB and not (EXIT[0] < z < EXIT[1] and y < 2.36)), mWall)
    # 電梯前的安全出口（擁有者 2026-12-25：從店裡出來沒注意往前走會走進電梯）：出店門後左手邊、靠車子這面牆開一扇玻璃門，不必經過電梯就能到外面；電梯門前地上一條青色警示線
    ez = sum(EXIT) / 2
    for z in EXIT:
        up(0.14, 0.05, L - 0.05, z + (0.025 if z < ez else -0.025), 0.09, 2.36, mBlack, 0)
    flat(0.14, 0.05, EXIT[1] - EXIT[0], L - 0.05, 2.31, ez, mBlack, 0)
    flat(2.1, 0.012, 0.07, DOOR, 0.09, GAL + 0.3, mCy, 0)             # 玻璃門片由網頁做（下班時會打開）
    sheet(R, 'x', TOWER - 0.1, 0.2, (EDGE + 0.2, HOUSE), (0, CEIL), lambda z, y: True, mWall)
    up(0.012, 1.0, TOWER + 0.012, -6.9, F2 + 0.02, F2 + 2.2, dBlack, 0)
    up(0.012, 0.9, TOWER + 0.02, -6.9, F2 + 0.02, F2 + 2.14, M('bdoor_white', '#f4f4f2', 0.4), 0)
    up(0.03, 0.3, TOWER + 0.035, -7.15, F2 + 1.0, F2 + 1.04, dBlack, 0)
    # 同一扇門的樓梯那一側：走廊 → 門 → 平台 → 逃生梯（擁有者 2026-12-25：背面也要有出口連接樓梯）
    up(0.012, 1.0, LANDING - 0.022, -6.9, F2 + 0.02, F2 + 2.2, mBlack, 0)
    up(0.012, 0.9, LANDING - 0.03, -6.9, F2 + 0.02, F2 + 2.14, mWhite, 0)
    up(0.03, 0.3, LANDING - 0.045, -7.15, F2 + 1.0, F2 + 1.04, mBlack, 0)
    # 樓梯間：固定式膠合安全玻璃，打不開，看得到裡面的樓梯；加黑框和看得出來的顏色，才不會像沒裝玻璃（擁有者 2026-12-25：鏤空會有壞人進來）
    def framed(x0, x1, y0, y1, cols=1, bars=(), F=0.07):                                     # 有黑框的固定玻璃：背面三處都用同一種（擁有者 2026-12-25：全透明看起來像沒裝）
        up(x1 - x0, 0.02, (x0 + x1) / 2, PLANE, y0, y1, M('stair_glass', '#a9d0d8', 0.3, 0.0, alpha=0.34), 0)
        xs = cols if isinstance(cols, list) else [x0 + F / 2 + k * (x1 - x0 - F) / cols for k in range(cols + 1)]
        for x in xs:
            up(F, 0.07, x, PLANE, y0, y1, mBlack, 0)
        for y in (y0, *bars, y1 - F):
            for a, b in zip(xs, xs[1:]):
                up(b - a - F, 0.07, (a + b) / 2, PLANE, y, y + F, mBlack, 0)
    g0, g1 = GLASS[0] + 0.035, GLASS[1] - 0.035
    framed(*GLASS, 0.1, F2 - 0.16, 2)
    framed(GLASS[0], LANDING, F2 - 0.16, CEIL, [g0, (g0 + g1) / 2, g1, LANDING - 0.035])
    mStair = M('hall', '#ffffff', 0.8)                                                       # 裡面的牆，晚上跟二樓走廊一起亮
    up(TOWER + 5.98, 0.01, (TOWER - 6.4) / 2, HOUSE - 0.025, 2.96, CEIL, mStair, 0)
    sheet(R, 'z', -6.05, 0.012, (-6.19, BACKDOOR[0], BACKDOOR[1], -1.11), (0.1, BACKDOOR[2], 2.95), lambda x, y: not (BACKDOOR[0] < x < BACKDOOR[1] and y < BACKDOOR[2]), mStair)
    OPT['fix'] = True
    for x in (BACKDOOR[0] - WIDE, BACKDOOR[1] - WIDE):                                                                    # 回收間的後門：垃圾從這裡經過樓梯間、從逃生門出去（擁有者 2026-12-26）。門片由網頁做，會開
        up(0.06, 0.05, x, -6.07 - DEEP, 0.09, BACKDOOR[2], dBlack, 0)
    flat(BACKDOOR[1] - BACKDOOR[0] + 0.06, 0.06, 0.05, (BACKDOOR[0] + BACKDOOR[1]) / 2 - WIDE, BACKDOOR[2], -6.07 - DEEP, dBlack, 0)
    OPT['fix'] = False
    flat(TOWER + 5.98, 0.02, HOUSE + 6.05, (TOWER - 6.4) / 2, 2.94, (HOUSE - 6.05) / 2, mDeck, 0)
    up(0.01, HOUSE - PLANE - 0.06, TOWER - 0.21, (HOUSE + PLANE) / 2, 0.1, CEIL, mStair, 0)
    sheet(R, 'x', -6.19, 0.01, (PLANE + 0.03, -6.05, HOUSE - 0.03), (0.1, 2.95, CEIL), lambda z, y: y > 2.95 or z < -6.05, mStair)      # 一樓洗手間那段不做，不然會擋住窗
    for x in (ESCAPE[0] + 0.02, ESCAPE[1] - 0.02):                                              # 一樓逃生門：淨寬 1.2 公尺（建築技術規則第 90 條）；門片由網頁做，會開
        up(0.04, 0.24, x, EDGE + 0.1, 0.09, ESCAPE[2], mBlack, 0)
    flat(ESCAPE[1] - ESCAPE[0] - 0.08, 0.04, 0.24, (ESCAPE[0] + ESCAPE[1]) / 2, ESCAPE[2] - 0.04, EDGE + 0.1, mBlack, 0)
    # 洗手間的長窗（擁有者 2026-12-26：漂亮一點、看得到裡面、看不到隱私）：跟二樓側窗同一種細黑框。前段洗手台是透明玻璃，後段小便斗和馬桶是不透明的霧白玻璃
    OPT['fix'] = True
    (z0, z1, y0, y1), zm, xw = (WCWIN[0] - DEEP, WCWIN[1], WCWIN[2], WCWIN[3]), -5.56, -6.4 - WIDE
    flat(0.02, y1 - y0, z1 - zm, xw + 0.1, y0, (z1 + zm) / 2, M('wc_glass', '#a9d0d8', 0.15, 0.0, alpha=0.2), 0)
    flat(0.03, y1 - y0, zm - z0, xw + 0.06, y0, (z0 + zm) / 2, M('hall_frost', '#e3eef0', 0.55), 0)
    for z in (z0 + 0.02, zm, z1 - 0.02):
        flat(0.13, y1 - y0, 0.04, xw + 0.06, y0, z, mBlack, 0)
    for y in (y0, y1 - 0.04):
        flat(0.13, 0.04, z1 - z0 - 0.08, xw + 0.06, y, (z0 + z1) / 2, mBlack, 0)
    OPT['fix'] = False
    flat(TOWER - FOOT, 0.16, OUTER * -1 - 0.49 - 6.09 + 0.98, (FOOT + TOWER) / 2 - 0.1, F2 - 0.14, (OUTER + INNER) / 2, mTread)      # 樓梯間裡的二樓平台
    roof_floor(R, EDGE + 0.01, HOUSE - 0.01, 6.39, TOP, M('shell_floor', '#dfe2e6', 0.9))
    flat(3.2, 0.03, 0.04, (HATCH[0] + HATCH[1]) / 2, TOP - 0.2, HATCH[3] - 0.02, mLed, 0)                      # 開口內側的燈，晚上看得到樓梯
    # 屋頂上的設備箱和維修口在 outside.py：放這裡的話，看二樓時會留下一塊黑影
    # 背面一整條黑色雨庇（擁有者 2026-12-27：後方請建築師、土木、室內一起重新設計）：從左到右同一條線，蓋住電梯、出貨門、逃生門，搬貨不淋雨；底下一條暖白燈。小字和標示由網頁貼在前緣
    OPT['fix'] = True
    BZ = EDGE - DEEP
    flat(2 * (6.4 + WIDE) - 0.02, 0.2, 1.25, 0, HEAD + 0.02, BZ - 0.62, mBlack, 0.006)
    flat(2 * (6.4 + WIDE) - 0.5, 0.014, 0.05, 0, HEAD + 0.008, BZ - 0.95, mLed, 0)
    for x in (GOODS[0] + 0.03, GOODS[1] - 0.03):                                               # 出貨門的細黑框
        up(0.06, 0.24, x, BZ + 0.1, 0.09, HEAD, mBlack, 0)
    OPT['fix'] = False
    # 二樓走廊：外面是一整條玻璃，沒有柱子、沒有直框
    flat(L - TOWER, 0.15, HOUSE - EDGE - 0.22, (TOWER + L) / 2, F2 - 0.155, (HOUSE + EDGE + 0.2) / 2, mWall, 0)
    flat(L - TOWER, 0.02, HOUSE - PLANE - 0.03, (TOWER + L) / 2, F2, (HOUSE + PLANE) / 2 + 0.03, mDeck, 0)
    flat(6.2 - L, 0.15, GD + 0.02, (L + 6.2) / 2, F2 - 0.155, GZ + 0.01, mWall, 0)
    flat(6.2 - L, 0.02, GD, (L + 6.2) / 2, F2, GZ, mDeck, 0)
    framed(TOWER, L, F2, CEIL, [TOWER + 0.035, 0.42, 2.63, L - 0.035])
    for x, w, y, z in ((DOOR, 1.5, F2 - 0.185, GZ), (1.5, 3.4, F2 - 0.185, -4.9), (1.5, 3.4, F2 - 0.185, -6.9), (1.5, 3.4, CEIL - 0.025, -6.0), (DOOR, 1.5, CEIL - 0.025, GZ)):
        flat(w, 0.03, 0.08, x, y, z, mLed, 0)
    # 走廊裡面的牆和天花板另外一層，晚上網頁會打亮（擁有者 2026-12-25 截圖：燈亮著裡面卻灰灰髒髒）
    mHall, mBox = M('hall', '#ffffff', 0.8), None
    for x0, x1, y in ((TOWER, DOOR - 0.72, F2 + 0.02), (DOOR - 0.72, DOOR + 0.72, F2 + 2.34), (DOOR + 0.72, 6.19, F2 + 0.02)):
        up(x1 - x0, 0.01, (x0 + x1) / 2, HOUSE - 0.025, y, CEIL, mHall, 0)
    flat(6.19 - L, 0.01, HOUSE - GAL - 0.06, (L + 6.19) / 2, CEIL - 0.012, (HOUSE + GAL) / 2, mHall, 0)
    flat(L - TOWER, 0.01, HOUSE - PLANE - 0.06, (TOWER + L) / 2, CEIL - 0.012, (HOUSE + PLANE) / 2, mHall, 0)
    up(0.01, GAL - PLANE - 0.06, L - 0.115, (GAL + PLANE) / 2, F2 + 0.02, CEIL, mHall, 0)
    for z0, z1 in ((PLANE + 0.03, -7.42), (-6.38, HOUSE - 0.03)):
        up(0.01, z1 - z0, TOWER + 0.007, (z0 + z1) / 2, F2 + 0.02, CEIL, mHall, 0)
    up(0.01, 1.04, TOWER + 0.007, -6.9, F2 + 2.2, CEIL, mHall, 0)
    # 一樓走廊下面是空地，停一台公司車（擁有者 2026-12-25；車由網頁放）
    # 送貨收納櫃（擁有者 2026-12-25：貨物不要放在玻璃這邊，改成牆上的金屬收納櫃）：靠房子那面牆，從左到右、從地面到天花板一整座，嵌進牆裡。
    # 下排和上排是沒有把手的門，中間兩排開放格放箱子。第二層層板的高度（0.975）對齊看二樓時牆切掉的高度，切開後剛好是一座矮櫃
    mLock, mGap = M('locker', '#c4c9d0', 0.32, 0.35), M('locker_gap', '#6f757d', 0.6)
    OPT['fix'] = True                                                                         # 收納櫃直接用放大後的位置，格子才會一樣寬
    X0, X1, Z0, Z1, N, T = TOWER - WIDE + 0.012, L + WIDE, HOUSE - 0.56, HOUSE - 0.03, 8, 0.03
    W = (X1 - X0 - T) / N
    rows, top = ((0.45, 0.945), (0.975, 1.7)), CEIL - 0.014
    xs, inside = [X0, X1], []
    for k in range(N):
        a = X0 + T + k * W
        xs += [a, a + W - T]
        inside.append((a, a + W - T))
    ys = [F2 + 0.02, top] + [F2 + y for r in rows for y in r]
    block(R, xs, ys, [Z0, Z1 - 0.03, Z1], lambda x, y, z: z > Z1 - 0.03 or not (any(a < x < b for a, b in inside) and any(F2 + a < y < F2 + b for a, b in rows)), mLock)
    for a, b in inside:
        for lo, hi in rows:
            up(b - a, 0.006, (a + b) / 2, Z1 - 0.036, F2 + lo, F2 + hi, mHall, 0)             # 格子裡面是白的，晚上會亮
    for k in range(1, N):                                                                     # 門縫
        for lo, hi in ((F2 + 0.1, F2 + 0.42), (F2 + 1.76, top - 0.03)):
            up(0.008, 0.004, X0 + T / 2 + k * W, Z0 - 0.001, lo, hi, mGap, 0)
    flat(X1 - X0, 0.008, 0.004, (X0 + X1) / 2, F2 + 0.1, Z0 - 0.001, mGap, 0)
    # 進貨的紙箱（擁有者 2026-12-26：不是禮物，是快遞送來的訂貨物資）：牛皮紙箱、封箱膠帶、寄件單。第四格上層留空，送貨員把新的箱子放那裡（網頁做）
    mKraft, mTape, mSlip, mInk = [M('hall_kraft', '#c8a374', 0.8), M('hall_kraft2', '#b98f5e', 0.8), M('hall_kraft3', '#d6b78d', 0.8)], M('hall_tape', '#e6d6b8', 0.5), M('hall_slip', '#ffffff', 0.7), M('hall_ink', '#1d1d1f', 0.7)
    def carton(x, y, w, h, i):
        z = Z0 + 0.25
        R.box(w, h, 0.4, x, y, z, mKraft[i % 3], bevel=0.006)
        R.box(0.055, h + 0.004, 0.404, x, y, z, mTape, bevel=0)
        a, b, sx, sy = 0.13, min(0.1, h * 0.5), x + (0.5 if i % 2 else -0.5) * (w / 2 + 0.03), y + h * 0.16
        R.box(a, b, 0.004, sx, sy, Z0 + 0.047, mSlip, bevel=0)
        for q in range(4):                                                                    # 寄件單上的條碼
            R.box((0.012, 0.006, 0.016, 0.008)[q], b * 0.42, 0.002, sx - 0.036 + q * 0.024, sy + b * 0.12, Z0 + 0.044, mInk, bevel=0)
    for i, (k, r, dx, w, h, lift) in enumerate(((0, 0, 0, 0.5, 0.36, 0), (1, 0, -0.13, 0.27, 0.3, 0), (1, 0, 0.15, 0.25, 0.2, 0), (2, 0, 0, 0.54, 0.22, 0), (2, 0, -0.06, 0.38, 0.17, 0.222), (3, 0, 0, 0.46, 0.38, 0), (4, 0, 0, 0.52, 0.3, 0), (5, 0, 0.13, 0.28, 0.36, 0), (5, 0, -0.15, 0.24, 0.24, 0), (6, 0, 0, 0.5, 0.34, 0), (7, 0, 0, 0.44, 0.26, 0),
                                                 (0, 1, 0, 0.54, 0.26, 0), (0, 1, 0.05, 0.4, 0.22, 0.262), (1, 1, 0, 0.48, 0.42, 0), (2, 1, 0, 0.52, 0.34, 0), (4, 1, -0.14, 0.26, 0.46, 0), (4, 1, 0.14, 0.26, 0.3, 0), (5, 1, 0, 0.54, 0.38, 0), (6, 1, 0, 0.46, 0.24, 0), (6, 1, 0, 0.42, 0.24, 0.242), (7, 1, 0, 0.5, 0.44, 0))):
        carton(X0 + T / 2 + (k + 0.5) * W + dx, F2 + rows[r][0] + (0.01 if r else 0.002) + lift, w, h, i)
    OPT['fix'] = False

    # 電梯井：三面白牆，只有背面是一整條玻璃，看得到車廂上下。靠房子那面和一樓靠停車那面有門（網頁做）
    cx, w = DOOR, P1 - P0
    flat(w, 0.03, 1.7, cx, 0.09, MID, mSteel, 0)
    framed(cx - w / 2, cx + w / 2, 3.08, CEIL)
    for x in (P0 + 0.04, P1 - 0.04):                                         # 一樓電梯外門的黑框，貼滿洞口，門邊和門上才沒有縫
        up(0.08, 0.12, x, PLANE, 0.09, 2.36, mBlack, 0)
    flat(w, 0.28, 0.12, cx, 2.35, PLANE, mBlack, 0)
    flat(w, 0.46, 0.08, cx, 2.62, PLANE, mWall, 0)                       # 招牌底（字由網頁畫）
    for y0, y1, e in ((0.09, SLABB, 2.35), (F2, CEIL, F2 + 2.3)):               # 一、二樓靠房子那面：門以外都是白牆
        sheet(R, 'z', GAL - 0.02, 0.08, (L, E0, E1, 6.2), (y0, e, y1), lambda x, y, e=e: not (E0 < x < E1 and y < e), mWall)
    # 逃生樓梯：折返兩段到二樓，再折返兩段從屋頂地板的開口走上停機坪（不加高，最上面一段不做扶手，才不會高出地板）。級高 18.3、級深 26.4 公分
    low = (mTread, mBlack, mPane)
    high = (M('bdoor_tread', '#8e939b', 0.7), M('bdoor_rail', '#1d1d1f', 0.45), M('bdoor_pane', '#bfe3e8', 0.06, 0.0, alpha=0.26))   # 二樓以上那兩段：看二樓時牆會切開，bdoor_ 開頭的整段收起來
    x2, half = RUN - 11 * STEP, (F2 + TOP) / 2 + 0.02
    for z, x0, x1, y0, y1, n in ((OUTER, FOOT, LAND, 0.09, TURN, 11), (INNER, LAND, FOOT, TURN, F2 + 0.02, 11), (OUTER, RUN, x2, F2 + 0.02, half, 11), (INNER, x2, RUN, half, TOP + 0.02, 11)):
        rise, go = (y1 - y0) / n, (x1 - x0) / n
        tread, rail, pane = low if y0 < F2 else high
        for k in range(n):
            flat(abs(go) + 0.03, 0.05, 0.94, x0 + go * (k + 0.5), y0 + rise * (k + 1) - 0.05, z, tread, 0.006)
        for s in (-1, 1):
            zz = z + s * 0.485
            e = 0.9 if y1 > TOP else 1                             # 最上面一段的側板收短，尖角才不會露出開口
            slope(x0, y0 + 0.02, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - 0.02 * (1 if e == 1 else 3), zz, 0.2, 0.035, rail)
            if y1 > TOP:                                          # 最上面一段（擁有者 2026-12-25：要有扶手）：固定的扶手做到蓋子底下，露出屋頂的那一截由網頁跟著蓋子伸出來（scene.js 的 lid.grips）
                k = (TOP - 0.12 - y0 - 0.9) / (y1 - y0)
                slope(x0, y0 + 0.9, x0 + (x1 - x0) * k, TOP - 0.12, zz, 0.05, 0.05, rail)
                for q in (0.03, k):
                    up(0.04, 0.04, x0 + (x1 - x0) * q, zz, y0 + (y1 - y0) * q, y0 + (y1 - y0) * q + 0.86, rail, 0)
                continue
            slope(x0, y0 + 1.31, x1, y1 + 1.31, zz, 0.05, 0.05, rail)                #  扶手從踏階前緣量 1.1 公尺以上（踏階比斜線高一級，所以加 18 公分），下面整片玻璃（細直桿遠看會閃，擁有者 2026-12-25 反映）
            slope(x0, y0 + 1.27, x1, y1 + 1.27, zz, 1.1 * math.cos(math.atan2(abs(y1 - y0), abs(x1 - x0))), 0.02, pane)
            for k in (0, n // 2, n):
                y = y0 + (y1 - y0) * k / n
                up(0.045, 0.045, x0 + go * k, zz, y, y + 1.29, rail, 0.004)
    MIDZ = (OUTER + INNER) / 2
    for x1, y in ((LAND, TURN), (x2, half)):
        tread, rail, pane = low if y < F2 else high
        #                                           # 轉角平台
        XL = x1 - 0.97
        flat(x1 - XL, 0.1, 2.0, (XL + x1) / 2, y - 0.1, MIDZ, tread)
        for h in (0.08, 1.12):
            flat(0.05, 0.05, 2.0, XL + 0.02, y + h - 0.03, MIDZ, rail)
            for z in (OUTER - 0.45, INNER + 0.46):
                flat(x1 - XL, 0.05, 0.05, (XL + x1) / 2, y + h - 0.03, z, rail)
        up(0.02, 1.9, XL + 0.02, MIDZ, y + 0.1, y + 1.09, pane, 0)
        for z in (OUTER - 0.45, INNER + 0.46):
            up(x1 - XL - 0.08, 0.02, (XL + x1) / 2, z, y + 0.1, y + 1.09, pane, 0)


def balcony(R):
    """二樓陽台（擁有者 2026-12-25）：整棟是一個方正的盒子，陽台收在盒子正面裡，底下剛好是店門口的屋簷"""
    mWall, mWhite, mFin = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('fin', '#1d1d1f', 0.45)
    mRail, mBlack = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26), M('black', '#1d1d1f', 0.45)
    mCyan, mPink = M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    mGreen, mLed = M('green', '#5f9a63', 0.8), M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    R.box(12.28, F2 - SLAB, 8.28, 0, SLAB, 0, mWall, bevel=0.012)                      # 樓板
    R.box(12.04, F2 - 3.46, DEPTH + 0.1, 0, 3.46, 4.09 + DEPTH / 2, mBlack, bevel=0.012)     # 陽台（正面是黑色招牌）
    R.box(11.6, 0.02, 0.06, 0, 3.445, 4.09 + DEPTH / 2, mLed, bevel=0)
    R.box(11.9, 0.02, 1.36, 0, F2, 4.84, mWhite, bevel=0.004)                            # 白色地面
    z = 4.09 + DEPTH - 0.02
    # 欄杆：一整片玻璃，上緣一條細金屬（高 1.13 公尺，法規要 1.1 以上）
    R.box(11.96, 1.1, 0.025, 0, F2 + 0.02, z, mRail, bevel=0)
    R.box(12.0, 0.022, 0.04, 0, F2 + 1.12, z, M('rail', '#c9cdd3', 0.35, 0.4), bevel=0.004)
    # 左右對稱（擁有者 2026-12-25 問陽台怎麼改善，三個 AI 都說左重右空、彩色椅子像玩具）：靠玻璃各一張白色長椅、一顆品牌色靠枕、一張小圓几，兩端跟大門口同款的黑盆圓球
    for s, accent in ((-1, mCyan), (1, mPink)):
        R.box(2.9, 0.08, 0.34, s * 3.4, F2 + 0.02, 4.42, mBlack, bevel=0)
        R.box(3.0, 0.3, 0.46, s * 3.4, F2 + 0.1, 4.42, mWhite, bevel=0.012)
        R.box(2.96, 0.06, 0.44, s * 3.4, F2 + 0.4, 4.42, M('seat', '#e4e6ea', 0.85), bevel=0.02, seg=3)
        R.box(0.42, 0.36, 0.1, s * 4.6, F2 + 0.46, 4.3, accent, bevel=0.04, seg=3, rx=-0.16)
        R.cyl(0.19, 0.19, 0.44, s * 1.58, F2 + 0.02, 4.44, mWhite, seg=40, bevel=0.012)
        R.box(0.46, 0.46, 0.46, s * 5.5, F2 + 0.02, 4.72, mBlack, bevel=0.016)
        R.ball(0.32, s * 5.5, F2 + 0.75, 4.72, mGreen, seg=24)


def upper_front(R, mGlass):
    """二樓正面：落地窗，走出去就是陽台"""
    mWall, mFin = M('wall', '#fbfbfa', 0.8), M('fin', '#1d1d1f', 0.45)
    sheet(R, 'z', 4.08, 0.3, (-6.05, -5.5, 5.5, 6.05), (F2, F2 + 3.7, F2 + 3.95), lambda x, y: abs(x) > 5.5 or y > F2 + 3.7, mWall)   # 玻璃一路到天花板（擁有者 2026-12-25：從外面看二樓要跟裡面一樣，牆上的牌子才不會被擋掉）
    R.box(11.0, 3.66, 0.03, 0, F2 + 0.04, 4.05, mGlass, bevel=0)
    R.box(11.0, 0.13, 0.09, 0, F2 - 0.04, 4.05, mFin, bevel=0.004)       # 底框
    for x in (-5.5, -1.0, 1.0, 5.5):                                        # 只留門的兩邊
        R.box(0.035, 3.66, 0.08, x, F2 + 0.04, 4.05, mFin, bevel=0.004)
    for x in (-0.12, 0.12):
        R.box(0.03, 0.7, 0.05, x, F2 + 0.75, 4.12, mFin, bevel=0.008)
