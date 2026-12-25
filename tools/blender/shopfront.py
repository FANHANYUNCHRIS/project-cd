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
ROOF = F2 + 3.3  # 屋頂地面


def glazing(R, mPane):
    mSteel = M('fin', '#1d1d1f', 0.45)
    # 正面、右面：一整片落地玻璃，只留細細的直線
    H = SLAB - 0.12
    for s in (-1, 1):
        R.box(4.86, H, 0.03, s * 3.59, 0.12, 4.07, mPane, bevel=0)
    R.box(2.32, SLAB - 2.76, 0.03, 0, 2.76, 4.07, mPane, bevel=0)
    # 大門（擁有者 2026-12-25：大門要明顯）：正中間的黑色門框。材質叫 door_ 開頭的，牆降下來時不會被切掉。玻璃門會自動開，由網頁做
    mDoor = M('door_black', '#1d1d1f', 0.45)
    for s in (-1, 1):
        R.box(0.14, 2.7, 0.2, s * 1.1, 0.1, 4.07, mDoor, bevel=0.01)
    R.box(2.34, 0.16, 0.2, 0, 2.64, 4.07, mDoor, bevel=0.01)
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
        for z, w in ((-1.85, 3.1), (1.925, 3.25)):                       # 左面兩扇窗，位置跟咖啡廳一樣
            R.box(0.05, 3.05, w, -6.06, 0.25, z, mGlassD, bevel=0.006)
    if solid:
        glazing(R, mGlassD)
        for s in (-1, 1):
            R.box(0.98, 2.52, 0.03, s * 0.5, 0.12, 4.09, mGlassD, bevel=0)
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


def skin(R, top):
    """外牆（擁有者 2026-12-25：一二樓建築一體成形）：左、右、後三面各是一整片從地面到屋頂的平牆，只在窗戶的位置挖洞，沒有腰線和接縫。top＝蓋到多高"""
    mWall = M('wall', '#fbfbfa', 0.8)
    FRONT = 4.09 + DEPTH + 0.05

    def face(put, a0, a1, holes):                                       # holes：[左, 右, 下, 上]，同一層的洞高度一樣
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
    up = [-3.5, 3.5, F2 + 0.88, F2 + 2.48]
    face(side(-1), -4.4, FRONT, [[-3.4, -0.3, 0.25, 3.3], [0.3, 3.55, 0.25, 3.3], up])
    face(side(1), -4.4, FRONT, [[-3.93, 3.93, 0.24, 3.26], up])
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


def washroom(R, inside):
    """後面一樓的附屬空間：左半是洗手間、右半是清潔回收間（擁有者 2026-12-25 問原本的方盒子怎麼設計比較好）。
    外牆跟整棟切齊，上緣和二樓走廊的黑色樓板同一條線，頂上種綠籬。inside＝裡面也要做（看一樓背面時後牆會降下來）"""
    mWall, mWhite, mBlack = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('black', '#1d1d1f', 0.45)
    H, Z, X0, X1 = 2.95, -6.03, -6.37, -2.08     # 縮 3 公分，跟外面樓梯間的牆疊在一起才不會閃
    D, CZ, CX, W = -4.38 - Z, (Z - 4.38) / 2, (X0 + X1) / 2, X1 - X0
    if inside:
        R.box(0.2, H, D - 0.1, -4.1, 0, CZ + 0.05, mWall, bevel=0)                     # 隔間牆：不要碰到外牆的外表面，會閃
    for x in (X0 + 0.1, X1 - 0.1):
        R.box(0.2, H, D, x, 0, CZ, mWall, bevel=0)
    R.box(W - 0.4, H, 0.2, CX, 0, Z + 0.1, mWall, bevel=0)
    mSteel = M('steel', '#c9cdd3', 0.25, 0.9)
    R.box(2.0, 0.12, 1.5, -5.2, 0, -5.12, M('floor', '#ffffff', 0.6), bevel=0)
    t = R.at(-5.7, 0.12, -5.32)                                                         # 馬桶
    t.box(0.4, 0.42, 0.18, 0, 0.36, -0.26, mWhite, bevel=0.03, seg=3)
    t.box(0.24, 0.36, 0.44, 0, 0, 0.02, mWhite, bevel=0.06, seg=3)
    t.box(0.38, 0.07, 0.52, 0, 0.36, 0.08, mWhite, bevel=0.03, seg=3)
    t.box(0.05, 0.6, 0.05, -0.33, 0.3, 0.1, mSteel, bevel=0.01)
    R.box(1.86, 0.12, D - 0.2, -3.08, 0, CZ + 0.1, M('floor', '#ffffff', 0.6), bevel=0)      # 清潔回收間：三個分類桶、層架
    for k, m in enumerate((mWhite, M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5))):
        R.box(0.42, 0.56, 0.4, -3.66 + k * 0.52, 0.12, -5.58, mWhite, bevel=0.03, seg=3)
        R.box(0.44, 0.06, 0.42, -3.66 + k * 0.52, 0.68, -5.58, mBlack if k == 0 else m, bevel=0.015)
    b = R.at(-4.62, 0.12, -5.3)                                                         # 洗手台、鏡子
    b.box(0.74, 0.08, 0.5, 0, 0.72, 0, mWhite, bevel=0.02)
    b.cyl(0.17, 0.12, 0.1, 0, 0.78, 0, M('ceramic', '#ffffff', 0.2), seg=28)
    b.box(0.1, 0.7, 0.1, 0, 0, -0.1, mWhite, bevel=0.015)
    b.tube([(0.24, 0.8, 0), (0.24, 1.05, 0), (0.16, 1.07, 0), (0.08, 1.02, 0)], 0.014, mBlack)


# 背面（擁有者 2026-12-25：電梯放在建築外面、背面；一座客貨共用的電梯、逃生樓梯）。網頁的車廂和門照這些數字放
GAL = -6.6                                   # 二樓後走廊的外緣；走廊從牆 -4.4 到這裡，寬 2.2 公尺
PLANE, EDGE = -8.16, -8.3                    # 背面玻璃的面、白牆的外緣：整個背面切齊成一個方盒（擁有者 2026-12-25：後面太複雜，要簡單）
SHAFT = (DOOR, 2.3)                          # 電梯的中心 x、寬；深度是 GAL 往後 1.6
TURN, LAND, RUN = 2.11, -4.9, -2.0           # 樓梯：一樓半的平台高度、平台的右緣、樓梯口
OUTER, INNER, STEP = -7.6, -6.58, 2.9 / 11    # 樓梯外側、內側兩段的中線（收在白牆裡，洗手間在它和房子中間）；每階深 26.4 公分
TOWER = -0.9                                 # 樓梯間右邊那面牆的外緣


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
    # 屋頂後緣是同樣高的一整條白色量體，樓梯間、設備、電梯都收在裡面，不再是一個個方塊
    mWall, mWhite, mCy, mPk = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    mGlassD = M('glass_dark', '#3f545c', 0.12)
    TOP, L, FRONT = ROOF - 0.02, SHAFT[0] - SHAFT[1] / 2, -6.0
    H = TOP + 2.5                                                                          # 最高處：電梯到屋頂要這麼高
    SLABB, P0, P1 = F2 - 0.16, 4.02, 6.18                                                   # 走廊底、電梯直窗的左右
    hole = lambda x, y: (TOWER < x < L and (y < SLABB or F2 < y < CEIL)) or (P0 < x < P1 and y < H - 0.32)
    sheet(R, 'z', EDGE + 0.1, 0.2, (-6.4, TOWER, L, P0, P1, 6.4), (0, SLABB, F2, CEIL, H - 0.32, H), lambda x, y: not hole(x, y), mWall)
    for s in (-1, 1):
        sheet(R, 'x', s * 6.3, 0.2, (EDGE + 0.2, FRONT - 0.2, HOUSE), (0, TOP, H), lambda z, y: z < FRONT - 0.2 or y < TOP, mWall)
    # 屋頂那一條的正面：只有兩扇門。右邊電梯（門由網頁畫，往內縮），左邊樓梯
    E0, E1, EH = DOOR - 1.05, DOOR + 1.05, ROOF + 2.3
    sheet(R, 'z', FRONT - 0.1, 0.2, (-6.4, E0, E1, 6.4), (TOP, EH, H), lambda x, y: not (E0 < x < E1 and y < EH), mWall)
    for x in (E0 + 0.01, E1 - 0.01):                                                       # 電梯門口的兩側
        up(0.06, FRONT - GAL - 0.24, x, (GAL + FRONT) / 2 - 0.07, ROOF, EH + 0.1, mWall, 0)
    flat(E1 - E0 - 0.02, 0.08, FRONT - GAL - 0.24, DOOR, EH - 0.03, (GAL + FRONT) / 2 - 0.07, mWall, 0)
    for x in (E0 + 0.03, E1 - 0.03):
        up(0.06, 0.22, x, FRONT - 0.08, ROOF, EH, mBlack, 0)
    flat(E1 - E0, 0.06, 0.22, DOOR, EH - 0.06, FRONT - 0.08, mBlack, 0)
    flat(0.12, 0.26, 0.02, E0 - 0.3, ROOF + 1.0, FRONT + 0.005, mBlack, 0)                   # 電梯按鈕
    flat(0.05, 0.05, 0.012, E0 - 0.3, ROOF + 1.13, FRONT + 0.018, mCy, 0)
    up(1.0, 0.04, -2.1, FRONT + 0.01, ROOF + 0.007, ROOF + 2.2, mBlack, 0)                   # 樓梯的門
    up(0.9, 0.04, -2.1, FRONT + 0.02, ROOF + 0.007, ROOF + 2.14, mWhite, 0)
    flat(0.3, 0.04, 0.05, -1.86, ROOF + 1.0, FRONT + 0.06, mBlack, 0)
    # 電梯井的左牆、樓梯間的右牆（二樓走廊進樓梯間的門開在這面）
    sheet(R, 'x', L - 0.05, 0.1, (EDGE + 0.2, GAL, HOUSE), (0, SLABB, H), lambda z, y: z < GAL or y < SLABB, mWall)
    sheet(R, 'x', TOWER - 0.1, 0.2, (EDGE + 0.2, HOUSE), (0, CEIL), lambda z, y: True, mWall)
    up(0.04, 1.0, TOWER + 0.01, -6.9, F2 + 0.02, F2 + 2.2, dBlack, 0)
    up(0.04, 0.9, TOWER + 0.02, -6.9, F2 + 0.02, F2 + 2.14, M('bdoor_white', '#f4f4f2', 0.4), 0)
    up(0.05, 0.3, TOWER + 0.05, -7.15, F2 + 1.0, F2 + 1.04, dBlack, 0)
    up(0.42, 0.03, -3.5, EDGE - 0.005, 0.9, H - 0.32, mGlassD, 0)                              # 樓梯間的直窗：一條到頂，跟電梯那條對稱
    up(1.0, 0.03, -1.6, EDGE - 0.005, 0.09, 2.3, mBlack, 0)                                   # 一樓逃生門
    up(0.9, 0.03, -1.6, EDGE - 0.015, 0.09, 2.24, mWhite, 0)
    up(0.3, 0.05, -1.36, EDGE - 0.04, 1.0, 1.04, mBlack, 0)
    flat(0.05, 0.46, 1.2, -6.4, 2.35, -5.25, mBlack)                                      # 洗手間的高窗
    flat(0.05, 0.38, 1.12, -6.412, 2.39, -5.25, mFrost, 0.004)
    flat(TOWER - RUN, 0.16, OUTER * -1 - 0.49 - 6.09 + 0.98, (RUN + TOWER) / 2 - 0.1, F2 - 0.14, (OUTER + INNER) / 2, mTread)      # 樓梯間裡的二樓平台
    # 屋頂：跟房子的屋頂同一片
    for x0, x1, z0, z1 in ((-6.2, L - 0.1, EDGE + 0.2, HOUSE), (L - 0.1, 6.2, GAL + 0.02, HOUSE)):
        flat(x1 - x0, 0.38, z1 - z0, (x0 + x1) / 2, TOP - 0.38, (z0 + z1) / 2, mWall, 0)
    flat(12.4, 0.02, HOUSE + 0.2 - FRONT, 0, TOP, (FRONT + HOUSE + 0.2) / 2, mGrey, 0)
    flat(10.1, 0.02, FRONT - EDGE - 0.4, -1.15, TOP, (FRONT + EDGE) / 2, mGrey, 0)
    for x in (-6.3, 6.3):                                                                  # 兩側矮牆和玻璃欄杆，接到白色量體為止
        flat(0.2, 0.5, HOUSE - FRONT, x, TOP, (HOUSE + FRONT) / 2, mWall, 0)
        up(0.016, HOUSE - FRONT + 0.1, x, (HOUSE + FRONT) / 2 + 0.05, TOP + 0.5, TOP + 1.12, mPane, 0)
        flat(0.045, 0.035, HOUSE - FRONT + 0.1, x, TOP + 1.12, (HOUSE + FRONT) / 2 + 0.05, mBlack, 0)
    # 整條一片頂蓋。設備（冷氣、水塔、排煙管）都在裡面，上面只留一道散熱格柵
    flat(12.4, 0.1, FRONT - EDGE - 0.4, 0, H - 0.1, (FRONT + EDGE) / 2, mWall, 0)
    flat(6.0, 0.02, 0.5, -0.5, H, (FRONT + EDGE) / 2, mBlack, 0)
    # 二樓走廊：外面是一整條玻璃，沒有柱子、沒有直框
    flat(L - TOWER, 0.15, HOUSE - EDGE - 0.22, (TOWER + L) / 2, F2 - 0.155, (HOUSE + EDGE + 0.2) / 2, mWall, 0)
    flat(L - TOWER, 0.02, HOUSE - PLANE - 0.03, (TOWER + L) / 2, F2, (HOUSE + PLANE) / 2 + 0.03, mDeck, 0)
    flat(6.2 - L, 0.15, GD + 0.02, (L + 6.2) / 2, F2 - 0.155, GZ + 0.01, mWall, 0)
    flat(6.2 - L, 0.02, GD, (L + 6.2) / 2, F2, GZ, mDeck, 0)
    up(L - TOWER, 0.02, (TOWER + L) / 2, PLANE, F2, CEIL, mPane, 0)
    for x, w, y, z in ((DOOR, 1.5, F2 - 0.185, GZ), (1.5, 3.4, F2 - 0.185, -4.9), (1.5, 3.4, CEIL - 0.025, -6.0), (DOOR, 1.5, CEIL - 0.025, GZ)):
        flat(w, 0.03, 0.08, x, y, z, mLed, 0)
    # 一樓走廊下面是空地，停一台公司車（擁有者 2026-12-25；車由網頁放）
    # 送貨置物區：靠玻璃的一排層架，離走道遠遠的；中間空著，送貨員把箱子放在那裡（網頁做）
    SH = -7.8
    for y in (0.12, 0.66):
        R.box(2.74, 0.04, 0.5, 1.6, F2 + y, SH, mSteel, bevel=0.006)
    for x in (0.26, 1.6, 2.94):
        for z in (-0.22, 0.22):
            R.box(0.04, 0.7, 0.04, x, F2 + 0.02, SH + z, mBlack, bevel=0.004)
    for x, y, w, h, m in ((0.57, 0.16, 0.5, 0.36, mCy), (1.14, 0.16, 0.5, 0.3, mPk), (2.04, 0.16, 0.5, 0.38, mCy), (2.62, 0.16, 0.46, 0.32, mPk), (0.59, 0.7, 0.52, 0.34, mPk), (2.6, 0.7, 0.54, 0.36, mCy)):
        R.box(w, h, 0.42, x, F2 + y, SH, mWhite, bevel=0.008)
        R.box(0.08, h + 0.012, 0.432, x, F2 + y, SH, m, bevel=0)

    # 電梯井：三面白牆，只有背面是一整條玻璃，看得到車廂上下。靠房子那面和一樓靠停車那面有門（網頁做）
    cx, w = DOOR, P1 - P0
    flat(w, 0.03, 1.7, cx, 0.09, MID, mSteel, 0)
    up(w, 0.02, cx, PLANE, 3.08, H - 0.32, mPane, 0)
    flat(w, 0.46, 0.08, cx, 2.62, PLANE, mWall, 0)                       # 招牌底（字由網頁畫）
    for y0, y1, e in ((0.09, SLABB, 2.35), (F2, CEIL, F2 + 2.3)):               # 一、二樓靠房子那面：門以外都是白牆
        sheet(R, 'z', GAL - 0.02, 0.08, (L, E0, E1, 6.2), (y0, e, y1), lambda x, y, e=e: not (E0 < x < E1 and y < e), mWall)
    # 逃生樓梯：折返兩段到二樓，再折返兩段到屋頂（擁有者 2026-12-25：人要上得去屋頂）。級高 18.3、級深 26.4 公分
    x2 = RUN - 9 * STEP
    for z, x0, x1, y0, y1, n in ((OUTER, RUN, LAND, 0.09, TURN, 11), (INNER, LAND, RUN, TURN, F2 + 0.02, 11), (OUTER, RUN, x2, F2 + 0.02, (F2 + ROOF) / 2 + 0.02, 9), (INNER, x2, RUN, (F2 + ROOF) / 2 + 0.02, ROOF + 0.02, 9)):
        rise, go = (y1 - y0) / n, (x1 - x0) / n
        for k in range(n):
            flat(abs(go) + 0.03, 0.05, 0.94, x0 + go * (k + 0.5), y0 + rise * (k + 1) - 0.05, z, mTread, 0.006)
        for s in (-1, 1):
            zz = z + s * 0.485
            slope(x0, y0 + 0.02, x1, y1 - 0.02, zz, 0.2, 0.035, mBlack)
            if y1 > ROOF - 0.5:                                                  # 最上面一段在屋頂小屋裡，扶手會穿出屋頂，看不到就不做
                continue
            slope(x0, y0 + 1.31, x1, y1 + 1.31, zz, 0.05, 0.05, mBlack)                # 扶手從踏階前緣量 1.1 公尺以上（踏階比斜線高一級，所以加 18 公分），下面整片玻璃（細直桿遠看會閃，擁有者 2026-12-25 反映）
            slope(x0, y0 + 1.27, x1, y1 + 1.27, zz, 1.1 * math.cos(math.atan2(abs(y1 - y0), abs(x1 - x0))), 0.02, mPane)
            for k in (0, n // 2, n):
                y = y0 + (y1 - y0) * k / n
                up(0.045, 0.045, x0 + go * k, zz, y, y + 1.29, mBlack, 0.004)
    MIDZ, XL = (OUTER + INNER) / 2, LAND - 0.97
    for x1, y in ((LAND, TURN), (x2, (F2 + ROOF) / 2 + 0.02)):              # 兩個轉角平台
        flat(x1 - XL, 0.1, 2.0, (XL + x1) / 2, y - 0.1, MIDZ, mTread)
        for h in (0.08, 1.12):
            flat(0.05, 0.05, 2.0, XL + 0.02, y + h - 0.03, MIDZ, mBlack)
            for z in (OUTER - 0.45, INNER + 0.46):
                flat(x1 - XL, 0.05, 0.05, (XL + x1) / 2, y + h - 0.03, z, mBlack)
        up(0.02, 1.9, XL + 0.02, MIDZ, y + 0.1, y + 1.09, mPane, 0)
        for z in (OUTER - 0.45, INNER + 0.46):
            up(x1 - XL - 0.08, 0.02, (XL + x1) / 2, z, y + 0.1, y + 1.09, mPane, 0)


def balcony(R):
    """二樓陽台（擁有者 2026-12-25）：整棟是一個方正的盒子，陽台收在盒子正面裡，底下剛好是店門口的屋簷"""
    mWall, mWhite, mFin = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('fin', '#1d1d1f', 0.45)
    mRail, mBlack = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26), M('black', '#1d1d1f', 0.45)
    mCyan, mPink = M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    mPot, mGreen, mGreen2 = M('pot', '#f1efea', 0.7), M('green', '#5f9a63', 0.8), M('green2', '#7db57c', 0.8)
    mLed = M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    R.box(12.28, F2 - SLAB, 8.28, 0, SLAB, 0, mWall, bevel=0.012)                      # 樓板
    R.box(12.04, F2 - 3.46, DEPTH + 0.1, 0, 3.46, 4.09 + DEPTH / 2, mBlack, bevel=0.012)     # 陽台（正面是黑色招牌）
    R.box(11.6, 0.02, 0.06, 0, 3.445, 4.09 + DEPTH / 2, mLed, bevel=0)
    R.box(11.9, 0.02, 1.36, 0, F2, 4.84, mWhite, bevel=0.004)                            # 白色地面
    z = 4.09 + DEPTH - 0.02
    for k in range(6):                                                                  # 玻璃欄杆
        R.box(1.96, 1.05, 0.025, -5.0 + k * 2.0, F2 + 0.02, z, mRail, bevel=0)
    R.box(12.0, 0.035, 0.05, 0, F2 + 1.08, z, mFin, bevel=0.006)
    t = R.at(-3.4, F2 + 0.02, 4.85)                                                     # 小圓桌、兩張椅子
    t.cyl(0.2, 0.22, 0.02, 0, 0, 0, mBlack)
    t.cyl(0.022, 0.022, 0.66, 0, 0.02, 0, mBlack, seg=12)
    t.cyl(0.34, 0.34, 0.035, 0, 0.68, 0, mWhite, seg=40, bevel=0.01)
    for sx in (-1, 1):
        t.box(0.4, 0.05, 0.4, sx * 0.72, 0.42, 0, mCyan if sx < 0 else mPink, bevel=0.015)
        t.box(0.04, 0.36, 0.4, sx * 0.9, 0.5, 0, mCyan if sx < 0 else mPink, bevel=0.012)
        for a in (-0.16, 0.16):
            for b in (-0.16, 0.16):
                t.cyl(0.014, 0.012, 0.42, sx * 0.72 + a, 0, b, mBlack, seg=8, bevel=0)
    for x, sc in ((-5.35, 0.9), (5.3, 1.0), (4.6, 0.7)):
        p = R.at(x, F2 + 0.02, 4.95, 0, sc)
        p.cyl(0.24, 0.19, 0.42, 0, 0, 0, mPot, bevel=0.012)
        p.ball(0.33, 0, 0.68, 0, mGreen, seg=16)
        p.ball(0.22, 0.16, 0.9, 0.06, mGreen2, seg=14)


def upper_front(R, mGlass):
    """二樓正面：落地窗，走出去就是陽台"""
    mWall, mFin = M('wall', '#fbfbfa', 0.8), M('fin', '#1d1d1f', 0.45)
    for s in (-1, 1):
        R.box(0.6, 2.48, 0.3, s * 5.8, F2, 4.08, mWall, bevel=0)
    R.box(12.2, 0.72, 0.3, 0, F2 + 2.48, 4.08, mWall, bevel=0)
    R.box(11.0, 2.44, 0.03, 0, F2 + 0.04, 4.05, mGlass, bevel=0)
    R.box(11.0, 0.13, 0.09, 0, F2 - 0.04, 4.05, mFin, bevel=0.004)       # 底框
    for x in (-5.5, -1.0, 1.0, 5.5):                                        # 只留門的兩邊
        R.box(0.035, 2.44, 0.08, x, F2 + 0.04, 4.05, mFin, bevel=0.004)
    for x in (-0.12, 0.12):
        R.box(0.03, 0.7, 0.05, x, F2 + 0.75, 4.12, mFin, bevel=0.008)
