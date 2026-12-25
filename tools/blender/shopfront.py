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
    # 後面不開門（擁有者 2026-12-25：不合邏輯，刪掉）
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
    dock(R)
    face(side(-1), -4.2, FRONT, [[-3.4, -0.3, 0.25, 3.3], [0.3, 3.55, 0.25, 3.3], up])
    face(side(1), -4.2, FRONT, [[-3.93, 3.93, 0.24, 3.26], up])
    face(lambda a, b, y0, y1: y1 > y0 and R.box(b - a, y1 - y0, 0.18, (a + b) / 2, y0, -4.11, mWall, bevel=0), -6.02, 6.02, [[-5.5, 5.5, F2 + 0.88, F2 + 2.48]])


def lift(R, h):
    """電梯井：黑框、玻璃牆，前面留給網頁做的滑門。x 4.5～5.86、z -3.84～-2.45，兩層樓同一個位置（網頁的 LIFT）"""
    mPane, mBlack = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26), M('black', '#1d1d1f', 0.45)
    for x in (4.52, 5.84):
        for z in (-3.82, -2.47):
            R.box(0.05, h, 0.05, x, 0, z, mBlack, bevel=0.005)
        R.box(0.02, h - 0.04, 1.3, x, 0.02, -3.145, mPane, bevel=0)
        for y in (0, h - 0.05):
            R.box(0.05, 0.05, 1.36, x, y, -3.145, mBlack, bevel=0.005)
    for y in (0, h - 0.05):
        R.box(1.36, 0.05, 0.05, 5.18, y, -3.82, mBlack, bevel=0.005)
    R.box(1.36, 0.32, 0.07, 5.18, 2.3, -2.47, mBlack, bevel=0.008)                       # 門楣（字由網頁畫）
    R.box(1.36, h - 2.62, 0.02, 5.18, 2.6, -2.47, mPane, bevel=0)
    R.box(1.36, 0.05, 0.05, 5.18, h - 0.05, -2.47, mBlack, bevel=0.005)
    R.box(0.05, 0.16, 0.02, 4.52, 1.05, -2.435, M('steel', '#c9cdd3', 0.25, 0.9), bevel=0.004)


def dock(R):
    """後面的卸貨口：捲門捲到一半，裡面就是電梯，貨直接上二樓"""
    mBlack, mIn, mSlat = M('black', '#1d1d1f', 0.45), M('dock_dark', '#3a3e45', 0.8), M('slat', '#cfd3d9', 0.5)
    R.box(1.5, 2.4, 0.03, 5.0, 0.1, -4.2, mIn, bevel=0)
    for k in range(7):
        R.box(1.5, 0.1, 0.05, 5.0, 1.8 + k * 0.105, -4.21, mSlat, bevel=0.012)
    for s in (-1, 1):
        R.box(0.1, 2.5, 0.14, 5.0 + s * 0.8, 0.0, -4.23, mBlack, bevel=0.008)
        R.box(0.1, 0.5, 0.12, 5.0 + s * 0.98, 0.1, -4.26, mBlack, bevel=0.03)
    R.box(1.7, 0.16, 0.2, 5.0, 2.5, -4.25, mBlack, bevel=0.01)
    R.box(2.3, 0.08, 1.1, 5.0, 2.86, -4.74, mBlack, bevel=0.01)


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
        R.box(1.96, 0.92, 0.025, -5.0 + k * 2.0, F2 + 0.02, z, mRail, bevel=0)
    R.box(12.0, 0.035, 0.05, 0, F2 + 0.95, z, mFin, bevel=0.006)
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
        R.box(0.6, 3.2, 0.18, s * 5.8, F2, 4.05, mWall, bevel=0.006)
    R.box(12.2, 0.72, 0.18, 0, F2 + 2.48, 4.05, mWall, bevel=0.008)
    R.box(11.0, 2.44, 0.03, 0, F2 + 0.04, 4.05, mGlass, bevel=0)
    for k in range(7):
        R.box(0.035, 2.44, 0.08, -5.5 + k * 11 / 6, F2 + 0.04, 4.05, mFin, bevel=0.004)
    for x in (-0.12, 0.12):
        R.box(0.03, 0.7, 0.05, x, F2 + 0.75, 4.12, mFin, bevel=0.008)
