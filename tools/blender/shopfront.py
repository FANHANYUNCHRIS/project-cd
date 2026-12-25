# 店面外殼：外觀（outside.py）和二樓辦公室的樓下（office.py）共用，兩邊才會長得一樣。
# 擁有者 2026-12-25：店面照蘋果、特斯拉展示店那種極簡風格。只取方向（落地玻璃、薄平簷、白牆、少裝飾），不照抄任何一家店。
# solid=False：玻璃是透明的，裡面由網頁放真的咖啡廳模型；solid=True：實心、深色玻璃，省效能。
import math
from shoplib import *

PI = math.pi
SLAB = 3.66      # 樓板的高度（咖啡廳牆頂 3.66）
F2 = 4.12        # 二樓地板
DEPTH = 1.42     # 陽台深度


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
    R.box(0.03, H, 8.1, 6.07, 0.12, 0, mPane, bevel=0)
    for x in (-6.02, -4.4, -2.75, 2.75, 4.4, 6.02):
        R.box(0.035, H, 0.09, x, 0.12, 4.1, mSteel, bevel=0.004)
    for z in (-4.05, -2.05, 0, 2.05):
        R.box(0.09, H, 0.035, 6.1, 0.12, z, mSteel, bevel=0.004)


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
        return lambda a, b, y0, y1: y1 > y0 and R.box(0.18, y1 - y0, b - a, s * 6.11, y0, (a + b) / 2, mWall, bevel=0)
    up = [-3.5, 3.5, F2 + 0.88, F2 + 2.48]
    face(side(-1), -4.2, FRONT, [[-3.4, -0.3, 0.25, 3.3], [0.3, 3.55, 0.25, 3.3], up])
    face(side(1), -4.2, FRONT, [[-3.93, 3.93, 0.24, 3.26], up])
    face(lambda a, b, y0, y1: y1 > y0 and R.box(b - a, y1 - y0, 0.18, (a + b) / 2, y0, -4.11, mWall, bevel=0), -6.02, 6.02, [[-5.5, 4.1, F2 + 0.88, F2 + 2.48]])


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


# 背面（擁有者 2026-12-25：電梯放在建築外面、背面；一座客貨共用的電梯、逃生樓梯）。網頁的車廂和門照這些數字放
GAL = -6.4                                   # 二樓後走廊的外緣；走廊從牆 -4.2 到這裡（擁有者 2026-12-25：要寬敞）
BAY = (0.1, 3.1, -7.25)                       # 走廊外側放貨的平台：左、右、外緣
SHAFT = (DOOR, 2.3)                          # 電梯的中心 x、寬；深度是 GAL 往後 1.6
TURN, LAND, RUN = 2.11, -4.9, -2.0           # 樓梯：轉角平台高度、平台的右緣、樓梯口


def rear(R, top):
    """top＝蓋到多高"""
    mBlack, mSteel, mPane = M('black', '#1d1d1f', 0.45), M('steel', '#c9cdd3', 0.25, 0.9), M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26)
    mTread, mFrost, mDeck = M('tread', '#8e939b', 0.7), M('frost', '#b9cdd1', 0.3), M('deck', '#d9dce0', 0.8)
    full = top > F2 + 2
    MID, BACK, GZ, GD = GAL - 0.8, GAL - 1.56, (GAL - 4.2) / 2, -4.2 - GAL     # 電梯井中間、後緣；走廊中線、寬度

    def up(w, d, x, z, y0, y1, m, bevel=0.006):                         # 直的東西，超過 top 就切掉
        if min(y1, top) > y0:
            R.box(w, min(y1, top) - y0, d, x, y0, z, m, bevel=bevel)

    def flat(w, h, d, x, y, z, m, bevel=0.006):                          # 橫的東西，超過 top 就不做
        if y + h <= top:
            R.box(w, h, d, x, y, z, m, bevel=bevel)

    def slope(x0, y0, x1, y1, z, h, d, m):                               # 斜的扶手、側板
        if y0 >= top:
            return
        if y1 > top:
            x1, y1 = x0 + (x1 - x0) * (top - y0) / (y1 - y0), top
        a = math.atan2(y1 - y0, x1 - x0)
        if abs(a) > PI / 2:
            a -= math.copysign(PI, a)
        R.box(math.hypot(x1 - x0, y1 - y0), h, d, (x0 + x1) / 2, (y0 + y1) / 2 - h / 2, z, m, bevel=0.006, rz=a)

    # 兩扇通往室內的門（外面這一側）
    for y in (0.1, F2):
        if y == 0.1 or full:
            for s in (-1, 1):
                R.box(0.08, 2.24, 0.08, DOOR + s * 0.66, y, -4.22, mBlack, bevel=0.006)
                R.box(0.6, 2.18, 0.04, DOOR + s * 0.305, y + 0.02, -4.215, mFrost, bevel=0.004)
                R.box(0.03, 0.7, 0.05, DOOR + s * 0.07, y + 0.75, -4.25, mBlack, bevel=0.008)
            R.box(1.4, 0.1, 0.08, DOOR, y + 2.22, -4.22, mBlack, bevel=0.006)
    # 二樓後走廊：從樓梯口通到電梯和二樓的門，底下有柱子
    flat(8.3, 0.16, GD, 2.15, F2 - 0.16, GZ, mBlack)
    flat(8.2, 0.02, GD - 0.1, 2.15, F2, GZ, mDeck, 0)
    flat(BAY[1] - BAY[0], 0.16, GAL - BAY[2] + 0.02, (BAY[0] + BAY[1]) / 2, F2 - 0.16, (GAL + BAY[2]) / 2 + 0.01, mBlack)
    flat(BAY[1] - BAY[0] - 0.1, 0.02, GAL - BAY[2] + 0.1, (BAY[0] + BAY[1]) / 2, F2, (GAL + BAY[2]) / 2 + 0.05, mDeck, 0)
    for x in (BAY[0] + 0.07, BAY[1] - 0.07):
        up(0.1, 0.1, x, BAY[2] + 0.07, 0.09, F2 - 0.16, mBlack)
    for x in (-1.92, 3.8):
        up(0.1, 0.1, x, GAL + 0.06, 0.09, F2 - 0.16, mBlack)

    def rail(x0, x1, z, y):                                              # 玻璃欄杆
        flat(x1 - x0, 0.045, 0.05, (x0 + x1) / 2, y + 1.08, z, mBlack)
        flat(x1 - x0 - 0.06, 0.96, 0.02, (x0 + x1) / 2, y + 0.1, z, mPane, 0)
        for x in (x0 + 0.02, x1 - 0.02):
            up(0.04, 0.05, x, z, y, y + 1.09, mBlack)
    if full:
        rail(-2.0, BAY[0], GAL + 0.03, F2)
        rail(BAY[0], BAY[1], BAY[2] + 0.03, F2)
        rail(BAY[1], SHAFT[0] - SHAFT[1] / 2, GAL + 0.03, F2)
        for x, z0, z1 in ((6.27, GAL, -4.24), (-1.97, GAL, -5.32), (BAY[0] + 0.03, BAY[2], GAL + 0.03), (BAY[1] - 0.03, BAY[2], GAL + 0.03)):          # 走廊兩頭；左邊留樓梯口
            R.box(0.05, 0.045, z1 - z0, x, F2 + 1.08, (z0 + z1) / 2, mBlack, bevel=0.006)
            R.box(0.02, 0.96, z1 - z0 - 0.06, x, F2 + 0.1, (z0 + z1) / 2, mPane, bevel=0)
            up(0.05, 0.04, x, z1 - 0.02, F2, F2 + 1.09, mBlack)
        # 送貨置物區（擁有者 2026-12-25）：走廊外側凸出去的一塊平台。走廊是逃生的路，東西不能擺在上面。中間空著，送貨員把箱子放在那裡（網頁做）
        for y in (0.12, 0.66):
            R.box(2.8, 0.04, 0.5, 1.6, F2 + y, BAY[2] + 0.36, mSteel, bevel=0.006)
        for x in (0.24, 1.6, 2.96):
            for z in (-0.22, 0.22):
                R.box(0.04, 0.7, 0.04, x, F2 + 0.02, BAY[2] + 0.36 + z, mBlack, bevel=0.004)
        mBox, mTapeA, mTapeB = M('white', '#f4f4f2', 0.4), M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
        for x, y, w, h, m in ((0.56, 0.16, 0.5, 0.36, mTapeA), (1.14, 0.16, 0.5, 0.3, mTapeB), (2.04, 0.16, 0.5, 0.38, mTapeA), (2.62, 0.16, 0.46, 0.32, mTapeB), (0.58, 0.7, 0.52, 0.34, mTapeB), (2.6, 0.7, 0.54, 0.36, mTapeA)):
            R.box(w, h, 0.42, x, F2 + y, BAY[2] + 0.36, mBox, bevel=0.008)
            R.box(0.08, h + 0.012, 0.432, x, F2 + y, BAY[2] + 0.36, m, bevel=0)

    # 電梯井：黑框、玻璃。靠房子那面和一樓靠停車場那面都有門（網頁做）
    H = F2 + 2.62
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
    flat(w, 0.46, 0.08, cx, 2.62, BACK, mBlack)                           # 招牌底（字由網頁畫）
    up(w - 0.1, 0.02, cx, BACK, 3.08, H - 0.08, mPane, 0)
    flat(w + 0.16, 0.1, 1.76, cx, H, MID, mBlack, 0.01)
    # 逃生樓梯：靠牆折返兩段，外側那段先上到轉角平台，再沿牆走上二樓走廊
    n = 11
    for z, x0, x1, y0 in ((-5.83, RUN, LAND, 0.09), (-4.78, LAND, RUN, TURN)):
        rise, go = (F2 - 0.09) / 2 / n, (x1 - x0) / n
        for k in range(n):
            flat(abs(go) + 0.03, 0.05, 0.94, x0 + go * (k + 0.5), y0 + rise * (k + 1) - 0.05, z, mTread, 0.006)
        y1 = y0 + rise * n
        for s in (-1, 1):
            zz = z + s * 0.485
            slope(x0, y0 + 0.02, x1, y1 - 0.02, zz, 0.2, 0.035, mBlack)
            slope(x0, y0 + 1.14, x1, y1 + 1.14, zz, 0.05, 0.05, mBlack)                # 欄杆 1.1 公尺以上，直桿間隔不到 10 公分
            for k in range(n * 3 + 1):
                y = y0 + (y1 - y0) * k / n / 3
                up(0.018, 0.018, x0 + go * k / 3, zz, y, y + 1.12, mBlack, 0)
    flat(0.97, 0.1, 2.05, LAND - 0.48, TURN - 0.1, -5.3, mTread)
    for x in (LAND - 0.96, LAND - 0.06):
        for z in (-6.28, -4.32):
            up(0.08, 0.08, x, z, 0.09, TURN + (1.12 if x < LAND - 0.5 else -0.1), mBlack)
    for h in (0.08, 1.12):
        flat(0.05, 0.05, 2.0, LAND - 0.95, TURN + h - 0.03, -5.3, mBlack)
        for z in (-6.28, -4.32):
            flat(0.96, 0.05, 0.05, LAND - 0.48, TURN + h - 0.03, z, mBlack)
    for k in range(21):
        up(0.018, 0.018, LAND - 0.95, -6.26 + k * 0.096, TURN, TURN + 1.1, mBlack, 0)
    for k in range(10):
        for z in (-6.28, -4.32):
            up(0.018, 0.018, LAND - 0.92 + k * 0.096, z, TURN, TURN + 1.1, mBlack, 0)
    if full:                                                              # 上屋頂維修的爬梯
        for s in (-1, 1):
            R.box(0.035, 4.1, 0.035, 6.0 + s * 0.17, F2, -4.36, mBlack, bevel=0)
        for k in range(13):
            R.box(0.34, 0.025, 0.025, 6.0, F2 + 0.3 + k * 0.29, -4.36, mBlack, bevel=0)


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
        R.box(0.6, 2.48, 0.18, s * 5.8, F2, 4.05, mWall, bevel=0)
    R.box(12.2, 0.72, 0.18, 0, F2 + 2.48, 4.05, mWall, bevel=0)
    R.box(11.0, 2.44, 0.03, 0, F2 + 0.04, 4.05, mGlass, bevel=0)
    for k in range(7):
        R.box(0.035, 2.44, 0.08, -5.5 + k * 11 / 6, F2 + 0.04, 4.05, mFin, bevel=0.004)
    for x in (-0.12, 0.12):
        R.box(0.03, 0.7, 0.05, x, F2 + 0.75, 4.12, mFin, bevel=0.008)
