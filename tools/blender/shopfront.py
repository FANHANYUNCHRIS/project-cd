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
    # 後門（擁有者 2026-12-25：原本只是一塊板子，很怪）：黑門框、玻璃門片、藍色長把手、小雨遮、壁燈
    d = R.at(3.6, 0.1, -4.14, PI)
    d.box(1.12, 2.4, 0.04, 0, 0, 0.0, mGlassD, bevel=0)
    for sx in (-1, 1):
        d.box(0.1, 2.5, 0.14, sx * 0.61, 0, 0.03, mSteel, bevel=0.008)
        d.box(0.09, 2.36, 0.05, sx * 0.5, 0.02, 0.035, mWhite, bevel=0.004)
    d.box(1.32, 0.1, 0.14, 0, 2.4, 0.03, mSteel, bevel=0.008)
    for y, h in ((0.02, 0.3), (1.02, 0.09), (2.29, 0.1)):
        d.box(0.92, h, 0.05, 0, y, 0.035, mWhite, bevel=0.004)
    d.box(0.05, 0.8, 0.05, -0.38, 0.72, 0.1, M('cyan', '#3ccfd3', 0.5), bevel=0.012)
    d.box(1.9, 0.1, 0.85, 0, 2.72, 0.4, mSteel, bevel=0.012)
    d.box(1.2, 0.02, 0.1, 0, 2.705, 0.5, mLed, bevel=0)
    balcony(R)


def balcony(R):
    """二樓陽台（擁有者 2026-12-25）：整棟是一個方正的盒子，陽台收在盒子正面裡，底下剛好是店門口的屋簷"""
    mWall, mWhite, mFin = M('wall', '#fbfbfa', 0.8), M('white', '#f4f4f2', 0.4), M('fin', '#1d1d1f', 0.45)
    mRail, mBlack = M('pane', '#bfe3e8', 0.06, 0.0, alpha=0.26), M('black', '#1d1d1f', 0.45)
    mCyan, mPink = M('cyan', '#3ccfd3', 0.5), M('pink', '#ff7eb3', 0.5)
    mPot, mGreen, mGreen2 = M('pot', '#f1efea', 0.7), M('green', '#5f9a63', 0.8), M('green2', '#7db57c', 0.8)
    mLed = M('led_soffit', '#fff3dc', 0.5, emit='#ffe7c0', emit_strength=1.0)
    R.box(12.28, F2 - SLAB, 8.28, 0, SLAB, 0, mWall, bevel=0.012)                      # 樓板
    R.box(12.28, F2 - 3.46, DEPTH + 0.1, 0, 3.46, 4.09 + DEPTH / 2, mBlack, bevel=0.012)     # 陽台（正面是黑色招牌）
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
