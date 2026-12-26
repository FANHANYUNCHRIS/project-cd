# 台灣道路常見新車種（擁有者 2026-12-26：查台灣有哪些車種都要出現，不造成網頁卡頓為前提，增加質感與美觀）。
# 15 種排成一列，間距 GAP=3.2 公尺，輸出 traffic2.glb（與舊 traffic.glb 分開，不影響原本 7 種拆車）。
# 全部為原創通用造型，不放任何真實品牌、機關徽章、字樣或可讀車牌；配色收斂不花花綠綠。
# 順序（index 0..14）：
#   0:scooter(白牌速克達)   1:moto(大型重機)        2:wagon(五門旅行車)   3:coupe(雙門跑車)
#   4:crew_pickup(雙廂皮卡) 5:box_truck(廂式貨車)   6:city_bus(低底盤公車) 7:tour_bus(高頂遊覽車)
#   8:police(通用警車)      9:ambulance(通用救護車) 10:fire(通用消防車)   11:recycle(資源回收車)
#   12:dump_truck(砂石車)   13:mixer(水泥預拌車)    14:school_van(幼童專用車)
# 重建：
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/street_cars2.py -- cafe/models 512 48
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *

OUT, RES, SAMPLES = args()
reset()
GAP = 3.2
_box = Frame.box
Frame.box = lambda self, *a, seg=1, **k: _box(self, *a, seg=min(seg, 1), **k)
_hull, _shell = hull, shell
hull = lambda *a, **k: _hull(*a, seg=14, n=2, arch_seg=12, **k)
shell = lambda F, keys, mat, e=0.34, n=1, seg=14: _shell(F, keys, mat, e=e, n=n, seg=seg)

# 共用材質（沿用規範名稱；特種車配色收斂不刺眼）
mPaint  = M('paint', '#ffffff', rough=0.18, metal=0.15)
mGlass  = M('car_glass', '#12161c', rough=0.06, metal=0.05)
mTire   = M('tire', '#1a1c1f', rough=0.88, metal=0.0)
mGloss  = M('gloss', '#121316', rough=0.15, metal=0.05)
mBlack  = M('black', '#1d1d1f', rough=0.55, metal=0.0)
mSteel  = M('steel', '#cfd4dc', rough=0.22, metal=0.82)
mLed    = M('led', '#ffffff', rough=0.3, emit='#ffffff', emit_strength=1.1)
mTail   = M('tail', '#e02d36', rough=0.3, emit='#e02d36', emit_strength=0.85)
# 特種車專用（收斂色調、低飽和）
mWhite  = M('spec_white', '#eef0f2', rough=0.20, metal=0.12)
mRed    = M('spec_red', '#a82c2c', rough=0.24, metal=0.15)
mBlue   = M('spec_blue', '#2d5c8a', rough=0.25, metal=0.15)
mYellow = M('spec_yellow', '#d9ae38', rough=0.24, metal=0.12)
mBeaconR = M('beacon_r', '#d93838', rough=0.25, emit='#d93838', emit_strength=0.7)
mBeaconB = M('beacon_b', '#3878d9', rough=0.25, emit='#3878d9', emit_strength=0.7)


def wheels(F, xs, r, z, wide=0.22, spokes=4):
    for x in xs:
        for s in (-1, 1):
            t_obj = F.cyl(r, r, wide, x, r - wide / 2, s * z, mTire, seg=12, bevel=0.02, rx=PI / 2)
            for md in t_obj.modifiers:
                if md.type == 'BEVEL':
                    md.segments = 1
            F.cyl(r * 0.66, r * 0.66, 0.012, x, r - 0.006, s * (z + wide / 2 - 0.004), mGloss, seg=10, bevel=0, rx=PI / 2)
            for k in range(spokes):
                a = k * 2 * PI / spokes
                F.box(0.032, r * 0.62, 0.010, x - r * 0.29 * math.sin(a), r + r * 0.29 * math.cos(a) - r * 0.31, s * (z + wide / 2 + 0.002), mSteel, bevel=0, rz=a)
            F.cyl(r * 0.14, r * 0.14, 0.014, x, r - 0.007, s * (z + wide / 2 + 0.004), mSteel, seg=6, bevel=0, rx=PI / 2)


def bike_wheel(F, x, r, wide=0.10):
    t_obj = F.cyl(r, r, wide, x, r - wide / 2, 0, mTire, seg=14, bevel=0.018, rx=PI / 2)
    for md in t_obj.modifiers:
        if md.type == 'BEVEL':
            md.segments = 1
    F.cyl(r * 0.60, r * 0.60, wide + 0.01, x, r - (wide + 0.01) / 2, 0, mSteel, seg=10, bevel=0, rx=PI / 2)
    F.cyl(r * 0.22, r * 0.22, wide + 0.018, x, r - (wide + 0.018) / 2, 0, mGloss, seg=8, bevel=0, rx=PI / 2)


def b_post(F, x, y0, y1, w0, w1, wide=0.085, mat=mGloss):
    lean = math.atan2(w0 - w1, y1 - y0)
    plen = (y1 - y0) / math.cos(lean)
    py = (y0 + y1) / 2 - plen / 2
    pz = (w0 + w1) / 2 - 0.002
    for s in (-1, 1):
        F.box(wide, plen, 0.024, x, py, s * pz, mat, bevel=0, rx=-s * lean)


def mirrors(F, x, y, w, mat=mPaint):
    for s in (-1, 1):
        F.box(0.06, 0.05, 0.05, x + 0.02, y - 0.04, s * (w - 0.01), mGloss, bevel=0)
        F.box(0.10, 0.085, 0.13, x, y, s * (w + 0.055), mat, bevel=0.02)


def face(F, x0, x1, y0, y1, w0, w1, y_low=0.295, lamp=0.32):
    bw_f, bw_r = w1 * 1.82, w0 * 1.84
    F.box(0.08, 0.095, bw_f, x1 - 0.035, y1, 0, mGloss, bevel=0)
    for s in (-1, 1):
        F.box(0.075, 0.048, lamp, x1 - 0.025, y1 + 0.022, s * (bw_f / 2 - lamp / 2 - 0.01), mLed, bevel=0, ry=-s * 0.16)
    F.box(0.12, 0.11, bw_f * 0.80, x1 - 0.045, y_low, 0, mGloss, bevel=0)
    F.box(0.11, 0.020, bw_f * 0.80, x1 - 0.038, y_low - 0.01, 0, mSteel, bevel=0)
    F.box(0.02, 0.11, 0.34, x1 + 0.012, (y1 + y_low) / 2, 0, mSteel, bevel=0)
    F.box(0.08, 0.10, bw_r, x0 + 0.032, y0, 0, mGloss, bevel=0)
    F.box(0.075, 0.034, bw_r - 0.06, x0 + 0.018, y0 + 0.030, 0, mTail, bevel=0)
    for s in (-1, 1):
        F.box(0.075, 0.078, lamp * 0.75, x0 + 0.024, y0 + 0.01, s * (bw_r / 2 - lamp * 0.38 - 0.01), mTail, bevel=0, ry=s * 0.14)
    F.box(0.12, 0.115, bw_r * 0.88, x0 + 0.055, y_low - 0.01, 0, mGloss, bevel=0)
    F.box(0.02, 0.11, 0.36, x0 - 0.012, y0 - 0.19, 0, mSteel, bevel=0)


# 0. 白牌速克達機車（台灣密度最高；無騎士，單車架旁停放與上路共用）
def scooter(F):
    bike_wheel(F, 0.62, 0.24, 0.10)
    bike_wheel(F, -0.60, 0.24, 0.11)
    F.box(0.76, 0.10, 0.38, 0.04, 0.28, 0, mGloss, bevel=0)                  # 踏板
    F.box(0.32, 0.66, 0.40, 0.56, 0.34, 0, mPaint, bevel=0.05, rz=0.22)       # 前斜板
    F.box(0.26, 0.12, 0.34, 0.58, 0.94, 0, mPaint, bevel=0.03)                # 龍頭外殼
    F.box(0.04, 0.14, 0.22, 0.72, 0.64, 0, mLed, bevel=0)                     # 盾牌大燈
    F.box(0.06, 0.04, 0.66, 0.50, 0.98, 0, mGloss, bevel=0)                   # 把手
    for s in (-1, 1):
        F.box(0.05, 0.14, 0.03, 0.50, 1.00, s * 0.24, mGloss, bevel=0)        # 後視鏡桿
        F.box(0.05, 0.07, 0.11, 0.50, 1.13, s * 0.28, mGloss, bevel=0)
        F.cyl(0.022, 0.022, 0.42, 0.60, 0.24, s * 0.09, mSteel, seg=8, rz=0.20)  # 前叉
    F.box(0.86, 0.34, 0.44, -0.36, 0.42, 0, mPaint, bevel=0.05)               # 後側車殼
    F.box(0.76, 0.12, 0.34, -0.32, 0.75, 0, mGloss, bevel=0.03)               # 坐墊
    F.box(0.16, 0.05, 0.36, -0.78, 0.78, 0, mSteel, bevel=0)                  # 後扶手
    F.box(0.05, 0.11, 0.24, -0.80, 0.62, 0, mTail, bevel=0)                   # 尾燈
    F.box(0.02, 0.14, 0.20, -0.82, 0.42, 0, mSteel, bevel=0)                  # 車牌
    F.cyl(0.045, 0.045, 0.52, -0.42, 0.30, -0.22, mGloss, seg=8, ry=PI / 2, rz=0.14)  # 排氣管


# 1. 大型重型機車（紅黃牌仿賽／街跑風格，跑山路常見）
def moto(F):
    bike_wheel(F, 0.74, 0.31, 0.12)
    bike_wheel(F, -0.72, 0.31, 0.15)
    F.box(0.78, 0.40, 0.34, 0.02, 0.36, 0, mGloss, bevel=0)                   # 引擎與車架
    F.box(0.56, 0.44, 0.42, 0.52, 0.52, 0, mPaint, bevel=0.05, rz=0.25)       # 前整流罩
    F.box(0.32, 0.24, 0.32, 0.46, 0.88, 0, mGlass, bevel=0, rz=0.55)          # 風鏡
    F.box(0.06, 0.10, 0.32, 0.82, 0.72, 0, mLed, bevel=0)                     # 雙眼頭燈
    F.box(0.52, 0.22, 0.38, 0.16, 0.74, 0, mPaint, bevel=0.05)                # 油箱
    F.box(0.52, 0.10, 0.28, -0.34, 0.72, 0, mGloss, bevel=0)                  # 低趴坐墊
    F.box(0.46, 0.16, 0.24, -0.68, 0.78, 0, mPaint, bevel=0.03, rz=-0.22)     # 上翹車尾
    F.box(0.06, 0.06, 0.20, -0.92, 0.86, 0, mTail, bevel=0)                   # 尾燈
    F.box(0.06, 0.04, 0.70, 0.38, 0.90, 0, mGloss, bevel=0)                   # 分離把
    for s in (-1, 1):
        F.cyl(0.025, 0.025, 0.58, 0.62, 0.32, s * 0.11, mSteel, seg=8, rz=0.35)
    F.cyl(0.055, 0.055, 0.68, -0.45, 0.42, -0.22, mSteel, seg=8, ry=PI / 2, rz=0.28)  # 上翹排氣管


# 2. 五門旅行車（Wagon）
def wagon(F):
    hull(F, [(-2.34, 0.26, 0.90, 0.75), (-2.24, 0.23, 0.97, 0.85), (-1.85, 0.21, 1.00, 0.90), (-1.38, 0.20, 0.98, 0.91),
             (-0.30, 0.19, 0.96, 0.89), (0.65, 0.19, 0.94, 0.89), (1.38, 0.20, 0.92, 0.91), (1.92, 0.22, 0.84, 0.86),
             (2.22, 0.24, 0.76, 0.79), (2.30, 0.26, 0.69, 0.71)], mPaint, mBlack, (1.38, -1.38), 0.33, 0.95)
    gk = [(0.90, -2.14, 1.18, 0.81), (1.17, -1.96, 0.74, 0.75), (1.42, -1.72, 0.34, 0.66)]
    shell(F, gk, mGlass)
    shell(F, [(1.39, -1.84, 0.40, 0.69), (1.44, -1.78, 0.32, 0.68), (1.47, -1.56, 0.14, 0.56), (1.478, -1.16, -0.08, 0.28)], mPaint, e=0.32, n=1, seg=14)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.48, 0.59, mPaint, push=0.012, n=1)
        pillar(F, gk, 0.34, s, 2.48, 2.80, mPaint, push=0.014, n=1)
        F.box(2.52, 0.022, 0.02, -0.52, 0.935, s * 0.81, mGloss, bevel=0)
        F.box(1.94, 0.055, 0.04, 0.0, 0.22, s * 0.835, mGloss, bevel=0)
        F.box(1.75, 0.025, 0.03, -0.78, 1.485, s * 0.58, mGloss, bevel=0)     # 車頂行李架
    b_post(F, -0.26, 0.93, 1.41, 0.80, 0.66)
    b_post(F, -1.14, 0.93, 1.41, 0.80, 0.66)
    mirrors(F, 0.70, 0.96, 0.825)
    face(F, -2.34, 2.30, 0.73, 0.555, 0.75, 0.71)
    wheels(F, (1.38, -1.38), 0.33, 0.77)


# 3. 雙門跑車（Coupe）
def coupe(F):
    hull(F, [(-2.14, 0.25, 0.86, 0.76), (-2.04, 0.21, 0.93, 0.87), (-1.65, 0.18, 0.95, 0.94), (-1.28, 0.17, 0.93, 0.95),
             (-0.20, 0.17, 0.88, 0.90), (0.70, 0.17, 0.87, 0.91), (1.32, 0.18, 0.87, 0.95), (1.84, 0.20, 0.78, 0.90),
             (2.10, 0.23, 0.69, 0.82), (2.18, 0.25, 0.62, 0.73)], mPaint, mBlack, (1.32, -1.28), 0.34, 0.97)
    gk = [(0.83, -1.74, 1.06, 0.81), (1.07, -1.36, 0.60, 0.73), (1.28, -0.92, 0.18, 0.62)]
    shell(F, gk, mGlass)
    shell(F, [(1.26, -1.00, 0.24, 0.65), (1.30, -0.92, 0.16, 0.64), (1.325, -0.74, 0.0, 0.52)], mPaint, e=0.34, n=1, seg=14)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.48, 0.59, mPaint, push=0.012, n=1)
        pillar(F, gk, 0.34, s, 2.34, 2.66, mPaint, push=0.014, n=1)
        F.box(1.88, 0.05, 0.045, 0.02, 0.19, s * 0.855, mGloss, bevel=0)
    F.box(0.14, 0.05, 1.38, -2.04, 0.92, 0, mGloss, bevel=0)                  # 小鴨尾
    mirrors(F, 0.58, 0.90, 0.83)
    face(F, -2.14, 2.18, 0.69, 0.50, 0.76, 0.73, y_low=0.25, lamp=0.34)
    wheels(F, (1.32, -1.28), 0.34, 0.79)


# 4. 雙廂皮卡貨卡（Crew-Cab Pickup）
def crew_pickup(F):
    hull(F, [(-2.55, 0.38, 1.12, 0.82), (-2.48, 0.34, 1.16, 0.90), (-1.50, 0.32, 1.16, 0.93), (-0.40, 0.32, 1.14, 0.94),
             (0.80, 0.32, 1.13, 0.94), (1.52, 0.32, 1.12, 0.94), (2.15, 0.34, 1.07, 0.90), (2.46, 0.36, 0.98, 0.84),
             (2.54, 0.38, 0.90, 0.78)], mPaint, mBlack, (1.52, -1.48), 0.42, 0.98, e=(0.30, 0.18))
    gk = [(1.12, -0.58, 1.32, 0.84), (1.46, -0.56, 0.92, 0.79), (1.76, -0.52, 0.54, 0.72)]
    shell(F, gk, mGlass)
    shell(F, [(1.73, -0.60, 0.60, 0.75), (1.78, -0.56, 0.52, 0.74), (1.81, -0.40, 0.34, 0.62)], mPaint, e=0.30, n=1, seg=14)
    F.box(1.80, 0.08, 1.56, -1.55, 1.12, 0, mBlack, bevel=0)                  # 貨斗內底
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.44, 0.56, mPaint, push=0.012, n=1)
        F.box(0.08, 0.55, 0.08, -0.66, 1.16, s * 0.76, mGloss, bevel=0)       # 防滾架立柱
        F.box(0.92, 0.06, 0.06, -1.06, 1.44, s * 0.76, mGloss, bevel=0, rz=0.52)
        F.box(1.96, 0.09, 0.06, 0.02, 0.34, s * 0.91, mGloss, bevel=0)        # 踏板
    F.box(0.08, 0.08, 1.56, -0.66, 1.70, 0, mGloss, bevel=0)                  # 防滾架橫桿
    b_post(F, 0.22, 1.14, 1.75, 0.83, 0.72)
    mirrors(F, 0.96, 1.18, 0.87)
    face(F, -2.55, 2.54, 0.88, 0.74, 0.81, 0.77, y_low=0.43, lamp=0.34)
    wheels(F, (1.52, -1.48), 0.42, 0.82)


# 5. 廂式物流大貨車（3.5噸以上）
def box_truck(F):
    F.box(5.8, 0.22, 1.50, -0.1, 0.46, 0, mBlack, bevel=0)
    F.box(1.55, 1.72, 1.94, 2.15, 0.52, 0, mPaint, bevel=0.10)                # 駕駛室
    F.box(0.05, 0.72, 1.66, 2.92, 1.32, 0, mGlass, bevel=0)                   # 前擋風
    F.box(0.06, 0.16, 1.50, 2.925, 0.76, 0, mGloss, bevel=0)
    F.box(4.20, 2.18, 2.08, -0.82, 0.72, 0, mWhite, bevel=0.06)               # 白色廂式貨櫃
    F.box(0.50, 0.38, 1.76, 1.95, 2.24, 0, mPaint, bevel=0.05)                # 導流罩
    for s in (-1, 1):
        F.box(0.76, 0.58, 0.025, 2.22, 1.38, s * 0.972, mGlass, bevel=0)
        F.box(0.06, 0.14, 0.30, 2.93, 0.76, s * 0.68, mLed, bevel=0)
        F.box(0.05, 0.24, 0.14, -2.93, 0.84, s * 0.82, mTail, bevel=0)
        F.box(0.10, 0.28, 0.10, 2.66, 1.48, s * 1.07, mGloss, bevel=0)
        F.box(2.10, 0.08, 0.04, 0.15, 0.44, s * 0.98, mSteel, bevel=0)        # 側面防捲入護欄
        F.box(2.10, 0.08, 0.04, 0.15, 0.60, s * 0.98, mSteel, bevel=0)
    F.box(0.08, 0.18, 1.88, 2.93, 0.48, 0, mGloss, bevel=0)
    F.box(0.04, 0.14, 1.96, -2.93, 0.56, 0, mSteel, bevel=0)                  # 後防捲桿
    wheels(F, (1.95, -1.65), 0.44, 0.88, wide=0.26)


# 6. 低底盤市區大公車
def city_bus(F):
    F.box(9.2, 2.48, 2.24, 0, 0.36, 0, mPaint, bevel=0.12)
    F.box(9.12, 0.20, 2.20, 0, 0.28, 0, mGloss, bevel=0)
    for s in (-1, 1):
        F.box(8.40, 1.06, 0.02, 0.10, 1.36, s * 1.115, mGloss, bevel=0)
        for k in range(6):
            F.box(1.16, 0.94, 0.025, -3.30 + k * 1.30, 1.42, s * 1.122, mGlass, bevel=0)
        F.box(8.80, 0.035, 0.02, 0, 1.22, s * 1.118, mSteel, bevel=0)
        F.box(0.06, 0.14, 0.36, 4.59, 0.68, s * 0.80, mLed, bevel=0)
        F.box(0.06, 0.32, 0.16, -4.59, 0.84, s * 0.90, mTail, bevel=0)
        F.box(0.08, 0.30, 0.12, 4.54, 1.80, s * 1.21, mGloss, bevel=0)
    for dx in (3.70, 0.45):                                                   # 前後雙門（靠右人行道）
        F.box(0.96, 1.76, 0.028, dx, 0.44, 1.124, mGlass, bevel=0)
    F.box(0.04, 1.28, 1.98, 4.59, 1.12, 0, mGlass, bevel=0)
    F.box(0.05, 0.26, 1.56, 4.595, 2.48, 0, mGloss, bevel=0)                  # 路線顯示黑框
    F.box(0.04, 0.88, 1.76, -4.59, 1.54, 0, mGlass, bevel=0)
    F.box(3.40, 0.18, 1.54, -0.40, 2.84, 0, mWhite, bevel=0.05)               # 車頂流線冷氣
    wheels(F, (2.75, -2.55), 0.46, 1.00, wide=0.26)


# 7. 高頂遊覽車
def tour_bus(F):
    F.box(9.6, 2.86, 2.30, 0, 0.44, 0, mPaint, bevel=0.14)
    F.box(9.50, 0.22, 2.26, 0, 0.34, 0, mGloss, bevel=0)
    for s in (-1, 1):
        F.box(8.80, 1.18, 0.02, 0.05, 1.76, s * 1.145, mGloss, bevel=0)       # 高視野全景側窗
        for k in range(6):
            F.box(1.26, 1.04, 0.025, -3.50 + k * 1.38, 1.83, s * 1.152, mGlass, bevel=0)
        for k in range(3):                                                    # 下方行李艙分格
            F.box(1.45, 0.72, 0.015, -1.60 + k * 1.55, 0.68, s * 1.150, mSteel, bevel=0)
        F.box(0.06, 0.15, 0.38, 4.79, 0.76, s * 0.82, mLed, bevel=0)
        F.box(0.06, 0.36, 0.16, -4.79, 0.92, s * 0.92, mTail, bevel=0)
        F.box(0.08, 0.32, 0.12, 4.76, 2.02, s * 1.24, mGloss, bevel=0)
    F.box(0.05, 1.56, 2.04, 4.79, 1.36, 0, mGlass, bevel=0)                   # 超大前擋風
    F.box(0.04, 0.94, 1.82, -4.79, 1.86, 0, mGlass, bevel=0)
    F.box(3.80, 0.20, 1.62, -0.50, 3.30, 0, mWhite, bevel=0.05)               # 車頂空調
    wheels(F, (2.85, -2.75), 0.48, 1.02, wide=0.26)


# 8. 通用警車（沿用轎車殼＋黑白雙色＋紅藍警示燈，無真實警徽與文字）
def police(F):
    hull(F, [(-2.26, 0.26, 0.89, 0.74), (-2.18, 0.23, 0.96, 0.84), (-1.82, 0.21, 0.99, 0.90), (-1.36, 0.20, 0.98, 0.91),
             (-0.40, 0.19, 0.95, 0.89), (0.65, 0.19, 0.93, 0.89), (1.38, 0.20, 0.92, 0.91), (1.92, 0.22, 0.84, 0.86),
             (2.20, 0.23, 0.76, 0.79), (2.28, 0.25, 0.69, 0.71)], mGloss, mBlack, (1.38, -1.36), 0.33, 0.95)
    gk = [(0.88, -1.70, 1.16, 0.81), (1.15, -1.34, 0.74, 0.745), (1.39, -0.92, 0.34, 0.65)]
    shell(F, gk, mGlass)
    shell(F, [(1.37, -1.00, 0.40, 0.68), (1.415, -0.92, 0.32, 0.67), (1.448, -0.74, 0.14, 0.56)], mWhite, e=0.32, n=1, seg=14)
    for s in (-1, 1):
        pillar(F, gk, 0.34, s, 0.52, 0.63, mWhite, push=0.012, n=1)
        pillar(F, gk, 0.34, s, 2.32, 2.66, mWhite, push=0.014, n=1)
        F.box(1.56, 0.56, 0.02, -0.18, 0.32, s * 0.892, mWhite, bevel=0)      # 白色車門雙色塗裝
    # 車頂低矮紅藍警示燈（不閃）
    F.box(0.20, 0.08, 0.38, -0.26, 1.46, 0.24, mBeaconR, bevel=0)
    F.box(0.20, 0.08, 0.38, -0.26, 1.46, -0.24, mBeaconB, bevel=0)
    F.box(0.20, 0.07, 0.16, -0.26, 1.46, 0, mWhite, bevel=0)
    mirrors(F, 0.70, 0.955, 0.825, mat=mGloss)
    face(F, -2.26, 2.28, 0.72, 0.555, 0.74, 0.71)
    wheels(F, (1.38, -1.36), 0.33, 0.77)


# 9. 通用救護車（高頂廂型車＋白底收斂紅腰帶＋警示燈，無真實字樣）
def ambulance(F):
    F.box(4.85, 1.66, 1.88, -0.05, 0.34, 0, mWhite, bevel=0.10)
    F.box(4.78, 0.16, 1.86, -0.05, 0.28, 0, mGloss, bevel=0)
    F.box(0.05, 0.72, 1.62, 2.37, 1.18, 0, mGlass, bevel=0)                   # 前擋風
    for s in (-1, 1):
        F.box(0.95, 0.60, 0.025, 1.68, 1.24, s * 0.942, mGlass, bevel=0)      # 駕駛側窗
        F.box(2.40, 0.52, 0.025, -0.50, 1.28, s * 0.942, mGlass, bevel=0)     # 醫療艙暗窗
        F.box(4.60, 0.14, 0.02, -0.05, 0.92, s * 0.944, mRed, bevel=0)        # 經典紅腰帶
        F.box(0.06, 0.13, 0.32, 2.38, 0.68, s * 0.64, mLed, bevel=0)
        F.box(0.06, 0.34, 0.14, -2.48, 0.82, s * 0.76, mTail, bevel=0)
        F.box(0.10, 0.20, 0.12, 2.08, 1.24, s * 1.02, mGloss, bevel=0)
    F.box(0.05, 0.14, 1.76, -2.48, 0.92, 0, mRed, bevel=0)
    F.box(0.22, 0.10, 0.42, 1.55, 2.00, 0.26, mBeaconR, bevel=0)
    F.box(0.22, 0.10, 0.42, 1.55, 2.00, -0.26, mBeaconB, bevel=0)
    F.box(0.22, 0.09, 0.18, 1.55, 2.00, 0, mWhite, bevel=0)
    wheels(F, (1.45, -1.45), 0.36, 0.82)


# 10. 通用消防車（收斂深紅＋金屬捲門器材櫃＋車頂伸縮雲梯，無機關字樣）
def fire(F):
    F.box(6.2, 0.22, 1.60, 0, 0.46, 0, mBlack, bevel=0)
    F.box(1.80, 1.76, 2.04, 2.20, 0.52, 0, mRed, bevel=0.10)                  # 雙排消防駕駛室
    F.box(0.05, 0.74, 1.76, 3.10, 1.38, 0, mGlass, bevel=0)
    F.box(4.20, 1.84, 2.08, -0.95, 0.56, 0, mRed, bevel=0.06)                 # 器材車廂
    F.box(3.80, 0.24, 0.56, -0.75, 2.42, 0, mSteel, bevel=0)                  # 車頂伸縮雲梯
    for s in (-1, 1):
        F.box(1.15, 0.58, 0.025, 2.24, 1.42, s * 1.022, mGlass, bevel=0)
        for k in range(3):                                                    # 三格金屬捲門器材櫃
            F.box(1.16, 1.18, 0.025, -2.30 + k * 1.32, 0.76, s * 1.045, mSteel, bevel=0)
        F.box(1.76, 0.12, 0.02, 2.20, 0.92, s * 1.024, mWhite, bevel=0)       # 白色反光腰帶
        F.box(0.06, 0.14, 0.32, 3.11, 0.74, s * 0.72, mLed, bevel=0)
        F.box(0.06, 0.26, 0.14, -3.06, 0.82, s * 0.82, mTail, bevel=0)
        F.box(0.10, 0.28, 0.10, 2.86, 1.52, s * 1.12, mGloss, bevel=0)
    F.box(0.08, 0.16, 1.90, 3.11, 0.48, 0, mSteel, bevel=0)
    F.box(0.24, 0.11, 0.52, 2.45, 2.28, 0.34, mBeaconR, bevel=0)
    F.box(0.24, 0.11, 0.52, 2.45, 2.28, -0.34, mBeaconR, bevel=0)
    wheels(F, (2.15, -1.75), 0.46, 0.92, wide=0.26)


# 11. 資源回收車（台灣特色！淺灰藍車頭＋高柵欄貨斗＋回收分類箱）
def recycle(F):
    F.box(4.4, 0.16, 0.96, -0.05, 0.42, 0, mBlack, bevel=0)
    F.box(1.36, 1.48, 1.66, 1.48, 0.44, 0, mWhite, bevel=0.08)                # 白色平頭駕駛室
    F.box(0.05, 0.60, 1.42, 2.16, 1.16, 0, mGlass, bevel=0)
    F.box(0.06, 0.12, 1.28, 2.165, 0.64, 0, mGloss, bevel=0)
    F.box(2.85, 0.10, 1.74, -0.78, 0.72, 0, mSteel, bevel=0)                  # 貨斗底板
    for s in (-1, 1):
        F.box(0.68, 0.48, 0.025, 1.54, 1.20, s * 0.832, mGlass, bevel=0)
        F.box(2.85, 0.40, 0.05, -0.78, 0.80, s * 0.85, mBlue, bevel=0)        # 淺藍側板
        for y in (1.42, 1.78):                                                # 高金屬回收柵欄橫條
            F.box(2.85, 0.04, 0.03, -0.78, y, s * 0.85, mSteel, bevel=0)
        for x in (-2.15, -1.25, -0.35, 0.55):                                 # 高柵欄立柱
            F.box(0.05, 1.05, 0.04, x, 0.80, s * 0.85, mSteel, bevel=0)
        F.box(0.05, 0.12, 0.28, 2.17, 0.76, s * 0.56, mLed, bevel=0)
        F.box(0.05, 0.16, 0.16, -2.21, 0.62, s * 0.70, mTail, bevel=0)
        F.box(0.08, 0.22, 0.09, 1.92, 1.28, s * 0.92, mGloss, bevel=0)
    for x in (-2.18, 0.60):
        F.box(0.05, 0.40, 1.74, x, 0.80, 0, mBlue, bevel=0)
    # 貨斗內回收袋與分類框（收斂色）
    F.box(0.76, 0.56, 0.64, -1.52, 0.82, 0.34, mWhite, bevel=0)
    F.box(0.72, 0.48, 0.60, -1.48, 0.82, -0.36, mBlue, bevel=0)
    F.box(0.84, 0.62, 0.70, -0.45, 0.82, 0.05, mSteel, bevel=0)
    wheels(F, (1.42, -1.32), 0.34, 0.76)


# 12. 砂石車（重型工程傾卸貨車，金屬灰貨斗＋防捲護欄）
def dump_truck(F):
    F.box(6.4, 0.24, 1.56, -0.1, 0.48, 0, mBlack, bevel=0)
    F.box(1.65, 1.78, 2.02, 2.30, 0.54, 0, mBlue, bevel=0.08)                 # 深藍平頭重車駕駛室
    F.box(0.05, 0.72, 1.74, 3.12, 1.36, 0, mGlass, bevel=0)
    F.box(0.06, 0.16, 1.56, 3.13, 0.78, 0, mGloss, bevel=0)
    F.box(4.35, 1.52, 2.08, -0.92, 0.76, 0, mSteel, bevel=0.04)               # 鋼製傾卸貨斗
    F.box(3.95, 0.35, 1.76, -0.92, 2.18, 0, mBlack, bevel=0)                  # 斗內砂石堆（深灰）
    for s in (-1, 1):
        F.box(0.78, 0.56, 0.025, 2.38, 1.40, s * 1.012, mGlass, bevel=0)
        for x in (-2.5, -1.5, -0.5, 0.5):                                     # 貨斗加強肋
            F.box(0.10, 1.46, 0.05, x, 0.78, s * 1.05, mGloss, bevel=0)
        F.box(0.06, 0.14, 0.32, 3.13, 0.78, s * 0.72, mLed, bevel=0)
        F.box(0.05, 0.22, 0.16, -3.11, 0.84, s * 0.82, mTail, bevel=0)
        F.box(0.10, 0.28, 0.10, 2.86, 1.50, s * 1.11, mGloss, bevel=0)
        F.box(1.80, 0.08, 0.04, 0.35, 0.48, s * 0.98, mSteel, bevel=0)
    F.box(0.08, 0.18, 1.94, 3.13, 0.50, 0, mGloss, bevel=0)
    wheels(F, (2.15, -1.35, -2.35), 0.46, 0.90, wide=0.26, spokes=4)


# 13. 水泥預拌車（傾斜滾筒攪拌槽＋後方卸料槽）
def mixer(F):
    F.box(6.4, 0.24, 1.56, -0.1, 0.48, 0, mBlack, bevel=0)
    F.box(1.62, 1.74, 1.98, 2.30, 0.54, 0, mWhite, bevel=0.08)                # 白色車頭
    F.box(0.05, 0.72, 1.70, 3.11, 1.36, 0, mGlass, bevel=0)
    F.box(0.06, 0.16, 1.52, 3.12, 0.78, 0, mGloss, bevel=0)
    # 傾斜圓柱＋錐形水泥攪拌滾筒（低面 seg=12）
    F.cyl(0.86, 0.68, 2.85, -0.55, 1.65, 0, mWhite, seg=12, bevel=0, rz=PI / 2 - 0.22)
    F.cyl(0.68, 0.40, 0.95, -2.25, 1.98, 0, mWhite, seg=12, bevel=0, rz=PI / 2 - 0.22)
    F.cyl(0.88, 0.88, 0.18, -0.55, 1.65, 0, mBlue, seg=12, bevel=0, rz=PI / 2 - 0.22)  # 滾筒飾環
    F.box(0.95, 0.16, 0.36, -2.85, 1.40, 0, mSteel, bevel=0, rz=0.45)         # 後方卸料滑槽
    for s in (-1, 1):
        F.box(0.76, 0.56, 0.025, 2.36, 1.40, s * 0.992, mGlass, bevel=0)
        F.box(0.06, 0.14, 0.30, 3.12, 0.78, s * 0.70, mLed, bevel=0)
        F.box(0.05, 0.22, 0.14, -3.10, 0.76, s * 0.80, mTail, bevel=0)
        F.box(0.10, 0.28, 0.10, 2.84, 1.50, s * 1.09, mGloss, bevel=0)
    F.box(0.08, 0.18, 1.90, 3.12, 0.50, 0, mGloss, bevel=0)
    wheels(F, (2.15, -1.35, -2.35), 0.46, 0.88, wide=0.26, spokes=4)


# 14. 幼童專用車（台灣經典黃身紅條小巴，收斂色調無文字）
def school_van(F):
    F.box(4.75, 1.62, 1.84, -0.05, 0.34, 0, mYellow, bevel=0.10)
    F.box(4.68, 0.16, 1.82, -0.05, 0.28, 0, mGloss, bevel=0)
    F.box(0.05, 0.70, 1.58, 2.32, 1.16, 0, mGlass, bevel=0)
    for s in (-1, 1):
        F.box(0.92, 0.58, 0.025, 1.64, 1.22, s * 0.922, mGlass, bevel=0)
        F.box(2.60, 0.56, 0.025, -0.45, 1.24, s * 0.922, mGlass, bevel=0)
        F.box(4.52, 0.16, 0.02, -0.05, 0.92, s * 0.924, mRed, bevel=0)        # 經典紅腰帶
        F.box(0.06, 0.13, 0.30, 2.33, 0.68, s * 0.62, mLed, bevel=0)
        F.box(0.06, 0.30, 0.14, -2.43, 0.82, s * 0.74, mTail, bevel=0)
        F.box(0.10, 0.20, 0.11, 2.04, 1.22, s * 1.00, mGloss, bevel=0)
    F.box(0.05, 0.16, 1.72, -2.43, 0.92, 0, mRed, bevel=0)
    wheels(F, (1.42, -1.42), 0.35, 0.80, spokes=4)


KINDS = [scooter, moto, wagon, coupe, crew_pickup, box_truck, city_bus, tour_bus, police, ambulance, fire, recycle, dump_truck, mixer, school_van]
for i, make in enumerate(KINDS):
    make(ROOT.at(0, 0, (i - (len(KINDS) - 1) / 2) * GAP))
bake_and_export('Traffic2', OUT, RES, SAMPLES, wall_z=-40)
