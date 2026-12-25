# 店面外殼：外觀（outside.py）和二樓辦公室的樓下（office.py）共用，兩邊才會長得一樣。
# 擁有者 2026-12-25：店面照蘋果、特斯拉展示店那種極簡風格。只取方向（落地玻璃、薄平簷、白牆、少裝飾），不照抄任何一家店。
# solid=False：玻璃是透明的，裡面由網頁放真的咖啡廳模型；solid=True：實心、深色玻璃，省效能。
import math
from shoplib import *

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
    for x in (-6.02, -4.4, -2.75, 2.75, 4.4, 6.02):
        R.box(0.035, H, 0.09, x, 0.12, 4.1, mSteel, bevel=0.004)
    for s in (-1, 1):                                                    # 玻璃的底框：沒有的話會留一條縫，遠看一閃一閃
        R.box(4.86, 0.1, 0.09, s * 3.59, 0.08, 4.07, mSteel, bevel=0.004)
    R.box(0.09, 0.1, 8.1, 6.16, 0.08, 0, mSteel, bevel=0.004)
    for z in (-4.05, -2.05, 0, 2.05):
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
    face(lambda a, b, y0, y1: y1 > y0 and R.box(b - a, y1 - y0, WALL, (a + b) / 2, y0, -4.2, mWall, bevel=0), -6.0, 6.0, [[-5.5, 4.1, F2 + 0.88, F2 + 2.48]])


DOOR = 5.1                                   # 通往電梯的門，一二樓和電梯對齊同一個 x


def indoor(R, plain=False):
    """通往後面電梯的室內門（在後牆右邊），一二樓各一扇。plain＝跟牆一樣白、沒有黑框和字（擁有者 2026-12-25：一樓的電梯不要讓客人注意到）"""
    mBlack, mFrost, mWall = M('black', '#1d1d1f', 0.45), M('frost', '#b9cdd1', 0.3), M('wall', '#fbfbfa', 0.8)
    for s in (-1, 1):
        if not plain:
            R.box(0.08, 2.24, 0.14, DOOR + s * 0.66, 0, -3.95, mBlack, bevel=0.008)
        R.box(0.6, 2.2, 0.05, DOOR + s * 0.305, 0.02, -3.945 if plain else -3.96, mWall if plain else mFrost, bevel=0.006)
        R.box(0.02 if plain else 0.03, 0.5 if plain else 0.7, 0.05, DOOR + s * 0.07, 0.85 if plain else 0.75, -3.91, M('steel', '#c9cdd3', 0.25, 0.9) if plain else mBlack, bevel=0.008)
    if not plain:
        R.box(1.4, 0.36, 0.14, DOOR, 2.22, -3.95, mBlack, bevel=0.008)                   # 門楣（字由網頁畫）


def washroom(R, inside):
    """後面一樓的附屬空間：左半是洗手間、右半是清潔回收間（擁有者 2026-12-25 問原本的方盒子怎麼設計比較好）。
    外牆跟整棟切齊，上緣和二樓走廊的黑色樓板同一條線，頂上種綠籬。inside＝裡面也要做（看一樓背面時後牆會降下來）"""
    mWall, mWhite, mBlack = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('black', '#1d1d1f', 0.45)
    H, Z, X0, X1 = (2.95, -6.33, -6.37, -2.08) if inside else (F2 - 0.16, -6.36, -6.4, -2.05)     # 裡面那份縮 3 公分，兩份疊在一起才不會閃
    D, CZ, CX, W = -4.38 - Z, (Z - 4.38) / 2, (X0 + X1) / 2, X1 - X0
    if inside:
        R.box(0.2, H, D - 0.1, -4.1, 0, CZ + 0.05, mWall, bevel=0)                     # 隔間牆：不要碰到外牆的外表面，會閃
    for x in (X0 + 0.1, X1 - 0.1):
        R.box(0.2, H, D, x, 0, CZ, mWall, bevel=0)
    R.box(W - 0.4, H, 0.2, CX, 0, Z + 0.1, mWall, bevel=0)
    if not inside:
        R.box(0.05, 0.46, 1.2, X0 - 0.005, 2.35, -5.36, mBlack, bevel=0.006)                 # 洗手間的高窗，開在側面，不對著逃生樓梯
        R.box(0.05, 0.38, 1.12, X0 - 0.02, 2.39, -5.36, M('frost', '#b9cdd1', 0.3), bevel=0.004)
        R.box(0.05, 2.2, 0.98, X1 + 0.005, 0.09, -5.4, mBlack, bevel=0.006)                # 清潔回收間的門，開在走廊底下
        R.box(0.05, 2.12, 0.88, X1 + 0.02, 0.09, -5.4, mWhite, bevel=0.004)
        R.box(0.05, 0.4, 0.03, X1 + 0.05, 0.95, -5.08, mBlack, bevel=0.006)
        R.box(W, 0.16, D, CX, F2 - 0.16, CZ, mBlack, bevel=0.006)                         # 跟二樓走廊同一條黑色樓板線
        for w, d, x, z in ((W - 0.06, 0.1, CX, Z + 0.08), (0.1, D - 0.1, X0 + 0.08, CZ), (0.1, D - 0.1, X1 - 0.08, CZ)):
            R.box(w, 0.2, d, x, F2, z, mWhite, bevel=0.01)                              # 花台的邊
        R.box(W - 0.24, 0.06, D - 0.14, CX, F2, CZ + 0.07, M('soil', '#4b4f4a', 0.95), bevel=0)
        g1, g2 = M('green', '#5f9a63', 0.8), M('green2', '#7db57c', 0.8)
        for k in range(4):                                                             # 兩排修剪過的矮籬
            for r in range(2):
                R.box(0.94, 0.34 + 0.1 * r, 0.62, X0 + 0.68 + k * 0.995, F2 + 0.04, Z + 0.55 + r * 0.86, g1 if (k + r) % 2 else g2, bevel=0.09, seg=4)
        return
    mSteel = M('steel', '#c9cdd3', 0.25, 0.9)
    R.box(2.0, 0.12, 1.78, -5.2, 0, -5.27, M('floor', '#ffffff', 0.6), bevel=0)
    t = R.at(-5.7, 0.12, -5.62)                                                         # 馬桶
    t.box(0.4, 0.42, 0.18, 0, 0.36, -0.26, mWhite, bevel=0.03, seg=3)
    t.box(0.24, 0.36, 0.44, 0, 0, 0.02, mWhite, bevel=0.06, seg=3)
    t.box(0.38, 0.07, 0.52, 0, 0.36, 0.08, mWhite, bevel=0.03, seg=3)
    t.box(0.05, 0.6, 0.05, -0.33, 0.3, 0.1, mSteel, bevel=0.01)
    R.box(1.86, 0.12, D - 0.2, -3.08, 0, CZ + 0.1, M('floor', '#ffffff', 0.6), bevel=0)      # 清潔回收間：三個分類桶、層架
    for k, m in enumerate((mWhite, M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5))):
        R.box(0.42, 0.56, 0.4, -3.66 + k * 0.52, 0.12, -5.86, mWhite, bevel=0.03, seg=3)
        R.box(0.44, 0.06, 0.42, -3.66 + k * 0.52, 0.68, -5.86, mBlack if k == 0 else m, bevel=0.015)
    b = R.at(-4.62, 0.12, -5.5)                                                         # 洗手台、鏡子
    b.box(0.74, 0.08, 0.5, 0, 0.72, 0, mWhite, bevel=0.02)
    b.cyl(0.17, 0.12, 0.1, 0, 0.78, 0, M('ceramic', '#ffffff', 0.2), seg=28)
    b.box(0.1, 0.7, 0.1, 0, 0, -0.1, mWhite, bevel=0.015)
    b.tube([(0.24, 0.8, 0), (0.24, 1.05, 0), (0.16, 1.07, 0), (0.08, 1.02, 0)], 0.014, mBlack)


# 背面（擁有者 2026-12-25：電梯放在建築外面、背面；一座客貨共用的電梯、逃生樓梯）。網頁的車廂和門照這些數字放
GAL = -6.6                                   # 二樓後走廊的外緣；走廊從牆 -4.4 到這裡，寬 2.2 公尺
BAY = (0.1, 3.1, -7.45)                       # 走廊外側放貨的平台：左、右、外緣
SHAFT = (DOOR, 2.3)                          # 電梯的中心 x、寬；深度是 GAL 往後 1.6
TURN, LAND, RUN = 2.11, -4.9, -2.0           # 樓梯：一樓半的平台高度、平台的右緣、樓梯口
OUTER, INNER, STEP = -7.98, -6.93, 2.9 / 11   # 樓梯外側、內側兩段的中線（洗手間和清潔間在它和房子中間）；每階深 26.4 公分
DECK = -0.9                                  # 樓梯口平台的右緣


def rear(R, top):
    """top＝蓋到多高"""
    mBlack, mSteel, mPane = M('black', '#1d1d1f', 0.45), M('steel', '#c9cdd3', 0.25, 0.9), M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
    mTread, mFrost, mDeck = M('tread', '#8e939b', 0.7), M('frost', '#b9cdd1', 0.3), M('deck', '#d9dce0', 0.8)
    mGrey, mLed = M('roof_floor', '#dfe2e6', 0.9), M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    HOUSE = -4.4
    MID, BACK, GZ, GD = GAL - 0.8, GAL - 1.56, (GAL + HOUSE) / 2, HOUSE - GAL     # 電梯井中間、後緣；走廊中線、寬度
    CEIL = ROOF - 0.14                                                          # 走廊雨遮的底

    def up(w, d, x, z, y0, y1, m, bevel=0.006):                         # 直的東西
        R.box(w, y1 - y0, d, x, y0, z, m, bevel=bevel)

    def flat(w, h, d, x, y, z, m, bevel=0.006):
        R.box(w, h, d, x, y, z, m, bevel=bevel)

    def slope(x0, y0, x1, y1, z, h, d, m):                               # 斜的扶手、側板
        a = math.atan2(y1 - y0, x1 - x0)
        if abs(a) > PI / 2:
            a -= math.copysign(PI, a)
        R.box(math.hypot(x1 - x0, y1 - y0), h, d, (x0 + x1) / 2, (y0 + y1) / 2 - h / 2, z, m, bevel=0.006, rz=a)

    def run(a, b, at, along):                                            # 沿著 x 或 z 的一段：回傳放東西的函式
        def put(p, w, y, h, t, m, bevel=0.0):                              # p＝中心、w＝長、t＝厚
            R.box(w, h, t, p, y, at, m, bevel=bevel) if along == 'x' else R.box(t, h, w, at, y, p, m, bevel=bevel)
        return put

    def rail(a, b, at, y, along='x'):                                     # 1.1 公尺以上的玻璃欄杆
        a, b = sorted((a, b)); put = run(a, b, at, along)
        put((a + b) / 2, b - a, y + 1.08, 0.045, 0.05, mBlack, 0.006)
        put((a + b) / 2, b - a - 0.06, y + 0.1, 0.96, 0.02, mPane)
        for p in (a + 0.02, b - 0.02):
            put(p, 0.04, y, 1.09, 0.045, mBlack, 0.004)

    def screen(a, b, at, y0, y1, along='x'):                              # 整片玻璃：擋雨（擁有者 2026-12-25：走去搭電梯不要淋到雨）
        a, b = sorted((a, b)); put = run(a, b, at, along); n = max(1, round((b - a) / 1.15))
        put((a + b) / 2, b - a - 0.06, y0 + 0.06, y1 - y0 - 0.12, 0.02, mPane)
        for y in (y0, y0 + 1.1, y1 - 0.06):
            put((a + b) / 2, b - a, y, 0.06, 0.055, mBlack, 0.004)
        for k in range(n + 1):
            put(a + 0.03 + (b - a - 0.06) * k / n, 0.05, y0, y1 - y0, 0.06, mBlack, 0.004)

    # 兩扇通往室內的門（外面這一側）
    for y in (0.1, F2):
        for s in (-1, 1):
            R.box(0.08, 2.24, 0.08, DOOR + s * 0.66, y, HOUSE - 0.02, mBlack, bevel=0.006)
            R.box(0.6, 2.18, 0.04, DOOR + s * 0.305, y + 0.02, HOUSE - 0.015, mFrost, bevel=0.004)
            R.box(0.03, 0.7, 0.05, DOOR + s * 0.07, y + 0.75, HOUSE - 0.05, mBlack, bevel=0.008)
        R.box(1.4, 0.1, 0.08, DOOR, y + 2.22, HOUSE - 0.02, mBlack, bevel=0.006)
    washroom(R, False)
    # 一樓後牆（擁有者 2026-12-25 問正常後面放什麼）：寄件櫃、水電表箱、員工休息的長椅、盆栽、壁燈。都貼著牆，前面留給逃生和送貨
    mWhite, mCy, mPk = M('white', '#f4f4f2', 0.4), M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    k0 = R.at(2.45, 0.09, HOUSE - 0.27)                                       # 寄件櫃：四直排，做好的包裹等物流來收
    k0.box(2.06, 0.08, 0.46, 0, 0, 0, mBlack, bevel=0.006)
    k0.box(2.1, 1.92, 0.5, 0, 0.08, 0, mBlack, bevel=0.012)
    k0.box(2.2, 0.06, 0.62, 0, 2.0, -0.03, mWhite, bevel=0.01)
    for c, hs in enumerate(((0.44, 0.44, 0.92), (0.92, 0.44, 0.44), (0.44, 0.92, 0.44), (0.44, 0.44, 0.92))):
        y = 0.11
        for n, h in enumerate(hs):
            m = mCy if (c, n) == (1, 1) else mPk if (c, n) == (3, 0) else mWhite
            k0.box(0.49, h, 0.03, -0.77 + c * 0.513, y, -0.255, m, bevel=0.008)
            k0.box(0.03, 0.12, 0.025, -0.77 + c * 0.513 - 0.18, y + h / 2 - 0.06, -0.28, mBlack, bevel=0.005)
            y += h + 0.025
    e = R.at(0.72, 1.0, HOUSE - 0.09)                                         # 水電表箱
    for x, w, h in ((-0.24, 0.42, 0.66), (0.24, 0.42, 0.66)):
        e.box(w, h, 0.16, x, 0, 0, mSteel, bevel=0.012)
        e.box(0.18, 0.14, 0.01, x, 0.4, -0.084, mFrost, bevel=0)
    e.box(0.05, 1.0, 0.05, 0.24, -0.91, 0.03, mSteel, bevel=0.006)
    s = R.at(-0.75, 0.09, HOUSE - 0.3)                                        # 長椅
    s.box(1.5, 0.07, 0.42, 0, 0.4, 0, mWhite, bevel=0.012)
    for x in (-0.62, 0.62):
        s.box(0.06, 0.4, 0.38, x, 0, 0, mBlack, bevel=0.006)
    g = R.at(0.32, 0.09, HOUSE - 0.36)                                        # 盆栽
    g.box(0.46, 0.46, 0.46, 0, 0, 0, mBlack, bevel=0.015)
    g.ball(0.33, 0, 0.72, 0, M('green', '#5f9a63', 0.8), seg=24)
    for x in (-0.75, 0.72):                                                   # 壁燈
        flat(0.5, 0.05, 0.1, x, 2.42, HOUSE - 0.05, mBlack)
        flat(0.44, 0.012, 0.07, x, 2.408, HOUSE - 0.055, mLed, 0)
    # 二樓後走廊、放貨平台、樓梯口平台
    XR = 6.38
    for x0, x1, z0, z1 in ((RUN, XR, GAL, HOUSE + 0.02), (BAY[0], BAY[1], BAY[2], GAL + 0.02), (RUN, DECK, OUTER - 0.5, GAL + 0.02)):
        flat(x1 - x0, 0.16, z1 - z0, (x0 + x1) / 2, F2 - 0.16, (z0 + z1) / 2, mBlack)
        flat(x1 - x0 - 0.06, 0.02, z1 - z0, (x0 + x1) / 2, F2, (z0 + z1) / 2, mDeck, 0)
    for x, z in ((BAY[0] + 0.07, BAY[2] + 0.07), (BAY[1] - 0.07, BAY[2] + 0.07), (RUN + 0.06, GAL + 0.06), (DECK - 0.06, OUTER - 0.44)):
        up(0.1, 0.1, x, z, 0.09, F2 - 0.16, mBlack)
    # 一樓：門到電梯之間左右都有玻璃牆，上面就是二樓走廊
    for x in (DOOR - SHAFT[1] / 2 - 0.03, XR - 0.04):
        screen(GAL, HOUSE, x, 0.09, F2 - 0.16, 'z')
    flat(1.5, 0.03, 0.1, DOOR, F2 - 0.185, GZ, mLed, 0)
    # 二樓：走廊和放貨平台外面整片玻璃，從地板到雨遮；只有樓梯口是開的
    L = SHAFT[0] - SHAFT[1] / 2
    screen(DECK, BAY[0], GAL + 0.03, F2, CEIL)
    screen(BAY[0], BAY[1], BAY[2] + 0.03, F2, CEIL)
    screen(BAY[1], L, GAL + 0.03, F2, CEIL)
    for x in (BAY[0] + 0.03, BAY[1] - 0.03):
        screen(BAY[2] + 0.03, GAL + 0.03, x, F2, CEIL, 'z')
    screen(GAL, HOUSE, XR - 0.04, F2, CEIL, 'z')
    screen(INNER + 0.5, HOUSE, RUN + 0.03, F2, CEIL, 'z')
    rail(OUTER - 0.47, GAL, DECK - 0.03, F2, 'z')
    rail(RUN, DECK, OUTER - 0.47, F2)
    # 雨遮：跟屋頂接在一起；左邊那一條同時是上屋頂的走道
    for x0, x1, z0, z1 in ((RUN - 0.05, XR + 0.02, BAY[2] - 0.05, HOUSE + 0.02), (L - 0.1, XR + 0.02, BACK - 0.14, BAY[2] - 0.05)):
        flat(x1 - x0, 0.14, z1 - z0, (x0 + x1) / 2, CEIL, (z0 + z1) / 2, mBlack, 0)
        flat(x1 - x0 - 0.12, 0.02, z1 - z0 - (0.06 if z0 > -8 else 0), (x0 + x1) / 2, ROOF, (z0 + z1) / 2 + (0.03 if z0 > -8 else 0.06), mGrey, 0)      # 兩片的灰色地面要剛好接上，中間不能露出黑底
    for x in (0.4, 2.9):
        flat(1.6, 0.03, 0.1, x, CEIL - 0.025, GZ, mLed, 0)
    rail(BAY[2], HOUSE, -0.8, ROOF + 0.02, 'z')
    rail(RUN, -0.8, BAY[2], ROOF + 0.02)
    rail(INNER + 0.5, HOUSE, RUN, ROOF + 0.02, 'z')
    # 送貨置物區（擁有者 2026-12-25）：走廊外側凸出去的一塊平台。走廊是逃生的路，東西不能擺在上面。中間空著，送貨員把箱子放在那裡（網頁做）
    for y in (0.12, 0.66):
        R.box(2.74, 0.04, 0.5, 1.6, F2 + y, BAY[2] + 0.36, mSteel, bevel=0.006)
    for x in (0.26, 1.6, 2.94):
        for z in (-0.22, 0.22):
            R.box(0.04, 0.7, 0.04, x, F2 + 0.02, BAY[2] + 0.36 + z, mBlack, bevel=0.004)
    mBox, mTapeA, mTapeB = M('white', '#f4f4f2', 0.4), M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    for x, y, w, h, m in ((0.57, 0.16, 0.5, 0.36, mTapeA), (1.14, 0.16, 0.5, 0.3, mTapeB), (2.04, 0.16, 0.5, 0.38, mTapeA), (2.62, 0.16, 0.46, 0.32, mTapeB), (0.59, 0.7, 0.52, 0.34, mTapeB), (2.6, 0.7, 0.54, 0.36, mTapeA)):
        R.box(w, h, 0.42, x, F2 + y, BAY[2] + 0.36, mBox, bevel=0.008)
        R.box(0.08, h + 0.012, 0.432, x, F2 + y, BAY[2] + 0.36, m, bevel=0)

    # 電梯井：黑框、玻璃，頂到雨遮。靠房子那面和一樓靠停車場那面都有門（網頁做）
    H = CEIL
    cx, w = SHAFT
    flat(w + 0.1, 0.03, 1.7, cx, 0.09, MID, mSteel, 0.004)
    for s in (-1, 1):
        x = cx + s * (w / 2 - 0.04)
        for z in (GAL - 0.04, BACK):
            up(0.08, 0.08, x, z, 0.09, H, mBlack)
        for y in (0.12, F2 - 0.14, H - 0.08):
            flat(0.07, 0.08, 1.5, x, y, MID, mBlack)
        up(0.02, 1.46, x, MID, 0.2, H - 0.08, mPane, 0)
    for z in (GAL - 0.04, BACK):
        flat(w, 0.08, 0.08, cx, H - 0.08, z, mBlack)
        flat(w, 0.14, 0.07, cx, F2 - 0.16, z, mBlack)
    flat(w, 0.08, 0.07, cx, F2 + 2.3, GAL - 0.04, mBlack)                  # 二樓電梯門的上框
    up(w - 0.1, 0.02, cx, GAL - 0.04, F2 + 2.38, H - 0.08, mPane, 0)
    flat(w, 0.46, 0.08, cx, 2.62, BACK, mBlack)                           # 招牌底（字由網頁畫）
    up(w - 0.1, 0.02, cx, BACK, 3.08, H - 0.08, mPane, 0)
    # 逃生樓梯：折返兩段到二樓，再折返兩段到屋頂（擁有者 2026-12-25：人要上得去屋頂）。級高 18.3、級深 26.4 公分
    x2 = RUN - 9 * STEP
    for z, x0, x1, y0, y1, n in ((OUTER, RUN, LAND, 0.09, TURN, 11), (INNER, LAND, RUN, TURN, F2 + 0.02, 11), (OUTER, RUN, x2, F2 + 0.02, (F2 + ROOF) / 2 + 0.02, 9), (INNER, x2, RUN, (F2 + ROOF) / 2 + 0.02, ROOF + 0.02, 9)):
        rise, go = (y1 - y0) / n, (x1 - x0) / n
        for k in range(n):
            flat(abs(go) + 0.03, 0.05, 0.94, x0 + go * (k + 0.5), y0 + rise * (k + 1) - 0.05, z, mTread, 0.006)
        for s in (-1, 1):
            zz = z + s * 0.485
            slope(x0, y0 + 0.02, x1, y1 - 0.02, zz, 0.2, 0.035, mBlack)
            slope(x0, y0 + 1.31, x1, y1 + 1.31, zz, 0.05, 0.05, mBlack)                # 扶手從踏階前緣量 1.1 公尺以上（踏階比斜線高一級，所以加 18 公分），下面整片玻璃（細直桿遠看會閃，擁有者 2026-12-25 反映）
            slope(x0, y0 + 1.27, x1, y1 + 1.27, zz, 1.1 * math.cos(math.atan2(abs(y1 - y0), abs(x1 - x0))), 0.02, mPane)
            for k in (0, n // 2, n):
                y = y0 + (y1 - y0) * k / n
                up(0.045, 0.045, x0 + go * k, zz, y, y + 1.29, mBlack, 0.004)
    MIDZ, XL = (OUTER + INNER) / 2, LAND - 0.97
    for x1, y in ((LAND, TURN), (x2, (F2 + ROOF) / 2 + 0.02)):              # 兩個轉角平台
        flat(x1 - XL, 0.1, 2.05, (XL + x1) / 2, y - 0.1, MIDZ, mTread)
        for h in (0.08, 1.12):
            flat(0.05, 0.05, 2.0, XL + 0.02, y + h - 0.03, MIDZ, mBlack)
            for z in (OUTER - 0.45, INNER + 0.46):
                flat(x1 - XL, 0.05, 0.05, (XL + x1) / 2, y + h - 0.03, z, mBlack)
        up(0.02, 1.9, XL + 0.02, MIDZ, y + 0.1, y + 1.09, mPane, 0)
        for z in (OUTER - 0.45, INNER + 0.46):
            up(x1 - XL - 0.08, 0.02, (XL + x1) / 2, z, y + 0.1, y + 1.09, mPane, 0)
    for z in (OUTER - 0.45, INNER + 0.46):                                  # 平台的柱子，從地面直通上面那個平台
        up(0.08, 0.08, XL + 0.02, z, 0.09, (F2 + ROOF) / 2 + 1.14, mBlack)
        up(0.08, 0.08, LAND - 0.06, z, 0.09, (F2 + ROOF) / 2 - 0.08, mBlack)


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
    for k in range(7):
        R.box(0.035, 2.44, 0.08, -5.5 + k * 11 / 6, F2 + 0.04, 4.05, mFin, bevel=0.004)
    for x in (-0.12, 0.12):
        R.box(0.03, 0.7, 0.05, x, F2 + 0.75, 4.12, mFin, bevel=0.008)
