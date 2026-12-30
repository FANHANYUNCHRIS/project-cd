"""長髮上班女生的衣櫃：Gemini Pro 照同一張原圖改出來的換裝圖（標記色：綠＝上衣、藍＝下身、桃紅＝鞋、檸檬黃＝配件），
切成互不相干的零件，存到 office/，由網頁由下往上疊：
  髮後 → 膚腿 → 鞋 → 褲 → 衣 → 圍裙 → 包 → 髮（戴帽子時用 髮帽）→ 眼 → 頸 → 口罩 → 鏡 → 帽
每格 432×700、腳底在 690；膚腿／鞋／長褲有三列（站、左腳、右腳）。同名 .png 是部位圖（灰階值＝編號×20）。
用法：python -X utf8 做衣櫃.py [只做哪幾類，例 褲衣]    換裝圖放在 原圖/（檔名見下面的表）"""
import os, sys, tempfile, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from 做office import ground, ground2, cut, place, over, near, tint, CX, EYES, WALK, W8, HOLES
H = os.path.dirname(os.path.abspath(__file__)); RAW = H + '/原圖/'
OUT = H + '/office/'
CW, CH, BASE = 432, 700, 690
Z = 419 / 592 * 1.5 / 1.152          # 原圖一格 576×864 → 成品的倍率
K = 1.152                            # 500 格座標 → 原圖座標
TOPS = ['圓領上衣', 'POLO衫', '連帽衣', '針織毛衣', '開襟毛衣', '高領衫', '西裝外套', '工裝襯衫', '荷葉領上衣', '廚師服', '襯衫']
BOTS = ['直筒褲', '寬褲', '牛仔褲', '九分褲', '工作褲', '束口褲', '五分褲', 'A字裙', '長裙', '蛋糕裙', '窄裙']
SHOES = ['樂福鞋', '牛津鞋', '短靴', '長靴', '瑪莉珍鞋', '高筒帆布鞋', '涼鞋', '平底鞋', '雨靴', '穆勒鞋', '布鞋', '高跟鞋']
ACCS = ['帽-漁夫帽', '帽-廚師帽', '帽-髮帶', '帽-蝴蝶結', '鏡-方框眼鏡', '鏡-墨鏡', '頸-領帶', '頸-領結', '頸-絲巾', '包-斜背包']
SKIRTS = ('A字裙', '長裙', '蛋糕裙', '窄裙', '百褶裙')
ID = dict(hair=1, shoes=2, shirt=3, pants=4, acc=5, hat=6, mask=7, scarf=8, glasses=9, eyes=10, bag=11)
YS, XS = np.indices((864, 576)); LUM = np.array([.299, .587, .114])

_c = {}
def sheet(n):
    if n not in _c:
        f = next(RAW + n + e for e in ('.webp', '.jpeg', '.jpg') if os.path.exists(RAW + n + e))
        im = Image.open(f).convert('RGB'); _c[n] = im if im.size == (2304, 1728) else im.resize((2304, 1728), Image.LANCZOS)
    return _c[n]
def cell(n, i): return np.asarray(sheet(n).crop((i % 4 * 576, i // 4 * 864, i % 4 * 576 + 576, i // 4 * 864 + 864))).astype(float)
def small(p): return np.dstack([np.asarray(Image.fromarray(p[..., k].astype(np.float32)).resize((500, 750), Image.LANCZOS)) for k in range(3)]).astype(float)
def big(m): return np.asarray(Image.fromarray(m.astype(np.float32)).resize((576, 864), Image.BICUBIC)) > .5

_g = {}
def back(p, i, clean=False):
    """這張圖的背景（在 500 格算，用原本調好的規則），放大回原圖大小。"""
    if i not in _g:
        o = small(cell('長直髮', i)); _g[i] = (o, ground(o, i))
    o, bg0 = _g[i]; bg = big(ground2(small(p), o, bg0, i, True))
    if clean:                          # 這些圖沒有白衣服：身體範圍裡剩下的一塊塊淺灰白都是背景
        lum = p @ LUM; ch = p.max(2) - p.min(2); lite = (lum > 172) & (ch < 27) & (p[..., 0] - p[..., 2] < 9) & (YS < 600 * K) & (YS > 100 * K) & ~nd.binary_dilation(eyebox(i, 236, 296, 6), W8, iterations=2)
        lite = nd.binary_opening(lite, W8) & ~bg; L, k = nd.label(lite); n = nd.sum(lite, L, range(k + 1)); hit = (n > 40)[L] & (L > 0); bg |= nd.binary_dilation(hit, W8, iterations=2) & (lum > 135) & (ch < 34)
    return bg

def keep(m, n):
    L, k = nd.label(m, W8); return (nd.sum(m, L, range(k + 1)) > n)[L] & (L > 0)

def seeds(p, fg):
    """先認顏色：1 頭髮 2 桃紅 3 綠 4 藍 6 黃 9 皮膚；描線（太暗、顏色不明）留 0。"""
    r, g, b = p[..., 0], p[..., 1], p[..., 2]; lum = p @ LUM; s = np.zeros(lum.shape, np.uint8); mx = np.maximum(p.max(2), 1); mn = p.min(2); sat = (mx - mn) / mx
    s[(r - b > 14) & (r >= g) & (lum > 120)] = 9
    s[(lum < 105) & (mx - mn < 34) & (YS < 640)] = 1
    s[(g - r > 26) & (g - b > 22) & (sat > .3)] = 3
    s[(b - r > 30) & (b - g > 14) & (sat > .3)] = 4
    s[(r - g > 60) & (b - g > 14) & (sat > .42) & (YS > 600)] = 2
    s[(r - b > 80) & (g - b > 55) & (sat > .42)] = 6
    s[~fg] = 0
    h = s == 1; s[h & ~nd.binary_dilation(nd.binary_opening(h, np.ones((6, 6))), W8, iterations=3)] = 0      # 細的是描線，不是頭髮
    for k in (2, 3, 4, 6): s[(s == k) & ~keep(s == k, 40)] = 0
    s[(s == 9) & ~keep(s == 9, 30)] = 0
    return s

_s = {}
TMP = os.path.join(tempfile.gettempdir(), 'pcd-maker')
def seg(n, i):
    """分析一格（結果存在暫存資料夾，圖沒換就不重算）。"""
    if (n, i) in _s: return _s[n, i]
    src = next(RAW + n + e for e in ('.webp', '.jpeg', '.jpg') if os.path.exists(RAW + n + e)); f = os.path.join(TMP, 'v2-%s-%d-%d.npz' % (n, i, int(os.path.getmtime(src))))
    if os.path.exists(f):
        z = np.load(f); r = (z['q'].astype(float) / 100, z['fg'], z['al'].astype(float), z['s'], z['lab'])
    else:
        p = cell(n, i); q, fg, al = cut(p.copy(), i, back(p, i, n[0] in 'LSHRC' and n != 'S11')); s = seeds(p, fg)
        ix = nd.distance_transform_edt(s == 0, return_distances=False, return_indices=True); lab = s[ix[0], ix[1]] * fg; r = (q, fg, al, s, lab)
        os.makedirs(TMP, exist_ok=True); np.savez(f + '.%d.npz' % os.getpid(), q=np.round(np.clip(q, 0, 600) * 100).astype(np.uint16), fg=fg, al=al.astype(np.float32), s=s, lab=lab); os.replace(f + '.%d.npz' % os.getpid(), f)
    _s[n, i] = r; return r

def limbs(lab_s, p):
    """皮膚分成 臉／手臂／腿（用連通塊的高度分）。"""
    L, k = nd.label(nd.binary_opening(lab_s == 9, W8)); face, arm, leg = [np.zeros(k + 1, bool) for _ in range(3)]
    for q, b in enumerate(nd.find_objects(L), 1):
        n = (L[b] == q).sum(); t, u = b[0].start / K, b[0].stop / K
        if n < 25: continue
        if u < 345: face[q] = True
        elif t < 300 and u < 420: face[q] = True
        elif u > 600 or t > 560: leg[q] = True
        elif t > 300: arm[q] = True
    return face[L], arm[L], leg[L]

def soft(m, s=.9): return np.clip((nd.gaussian_filter(m * 1., s) - .5) * 1.8 + .5, 0, 1)

def layer(p, al, seed, ink, n=5):
    """種子＋外圈描線 → 一片零件（內部邊界用柔邊，外部邊界沿用整個人的輪廓）。"""
    m = nd.binary_closing(np.pad(seed, 8), W8, iterations=2)[8:-8, 8:-8] | seed
    core = m; m = m | (nd.binary_dilation(m, W8, iterations=n) & ink); m = nd.binary_opening(np.pad(m, 8), DISK)[8:-8, 8:-8] | nd.binary_erosion(core, W8) | seed
    r, g, b = p[..., 0], p[..., 1], p[..., 2]; edge = m & ~seed & ((b - r > 6) | (g - r > 6)) | nd.binary_dilation(~seed, W8, iterations=2) & m & (((b - r > 40) & (b - g > 20)) | ((g - r > 30) & (g - b > 25)))
    p = np.where(edge[..., None], np.minimum(p.min(2), 60)[..., None] * np.array([1, .97, 1.02]), p)      # 描線上沾到的標記色
    m = keep(nd.median_filter(m.astype(np.uint8), 5) > 0, 60)
    a = np.minimum(soft(m), np.where(nd.binary_dilation(m, W8, iterations=3), np.maximum(al, 0), 0))
    c = near(m, p)[0]; return np.where(m[..., None], p, c), a, m

def out(c, a, l, cx, dy=0):
    """原圖一格 → 成品一格。"""
    w, h = int(round(576 * Z)), int(round(864 * Z)); pm = np.dstack([c * a[..., None], a * 255])
    pm = np.dstack([np.asarray(Image.fromarray(pm[..., k].astype(np.float32)).resize((w, h), Image.LANCZOS)) for k in range(4)])
    al = np.clip(pm[..., 3], 0, 255); rgb = np.clip(pm[..., :3] / np.maximum(al / 255, 1e-3)[..., None], 0, 255); rgb[al < 2] = 0; al[al < 2] = 0
    lb = np.zeros((h, w), np.uint8); best = np.full((h, w), 1e-3)
    for k in np.unique(l):
        if k:
            q = np.asarray(Image.fromarray(((l == k) & (a > .3)).astype(np.float32)).resize((w, h), Image.BOX)); t = q > best; lb[t] = k; best = np.maximum(best, q)
    zero = np.asarray(Image.fromarray(((l == 0) & (a > .3)).astype(np.float32)).resize((w, h), Image.BOX)); lb[zero > best] = 0
    ox, oy = int(round(CW / 2 - cx * K * Z)), int(round(BASE - 730 * K * Z)) + dy
    A = np.zeros((CH, CW, 4)); B = np.zeros((CH, CW), np.uint8)
    y0, x0 = max(0, -oy), max(0, -ox); y1, x1 = min(h, CH - oy), min(w, CW - ox)
    A[y0 + oy:y1 + oy, x0 + ox:x1 + ox] = np.dstack([rgb, al])[y0:y1, x0:x1]; B[y0 + oy:y1 + oy, x0 + ox:x1 + ox] = lb[y0:y1, x0:x1]
    return np.round(A).astype(np.uint8), B

UP = 'H0'      # 盤髮那張：脖子和領口沒有被頭髮遮住
def neck(n, i, raw=False):
    """這張圖的脖子皮膚（下巴以下、不是手）。"""
    q, fg, al, s, lab = seg(n, i)
    if i == 7:                                             # 下巴線很淡，跟臉連在一起：用鏡射的右下方向來分
        m0 = neck(n, 1, True); z = np.zeros_like(m0); X = np.arange(576); src = np.round(CX[1] * K - (X - CX[7] * K)).astype(int); ok = (src >= 0) & (src < 576); z[:, ok] = m0[:, src[ok]]
        return nd.binary_dilation(z, W8, iterations=2) & (lab == 9) & (YS > 306 * K)
    L, k = nd.label(s == 9); out_ = np.zeros(k + 1, bool); t0 = {0: 300, 1: 300, 2: 283, 3: 272, 4: 283, 5: 250, 6: 283}[i]
    for j, b in enumerate(nd.find_objects(L), 1): out_[j] = b[0].start / K > t0 and 300 < b[0].stop / K < 372
    m = out_[L] & (YS > 283 * K if i == 5 else True); return nd.binary_dilation(m, W8, iterations=3) & (lab == 9) & ~(s == 9) | m

def part(n, i, k, d=7):
    q, fg, al, s, lab = seg(n, i); return (lab == k) & nd.binary_dilation(s == k, W8, iterations=d)

def armskin(n, i):
    q, fg, al, s, lab = seg(n, i); f, a, l = limbs(s, q); return a

def ink(p, fg):
    """描線：暗，而且不是衣服本身的鮮豔色。"""
    mx = p.max(2); return fg & (mx < 105) & ((mx - p.min(2) < 34) | (mx < 62))
DISK = np.hypot(*np.mgrid[-4:5, -4:5]) < 4.4

WHITE, COAL, DENIM, BLACK = (250, 248, 252), (62, 59, 65), (72, 102, 146), (52, 50, 54)
def paint(p, m, rgb, g=.85, sm=.6):
    w = nd.gaussian_filter(nd.binary_dilation(m, W8) * 1., sm)[..., None]; return p * (1 - w) + tint(p, m, rgb, g) * w

NECK = {4: [(271, 325), (271, 386), (310, 386), (310, 325)], 2: [(254, 325), (253, 366), (262, 392), (308, 392), (306, 325)], 3: [(262, 325), (261, 366), (261, 386), (304, 386), (302, 366), (302, 325)]}
def nape(i):
    """側面、後斜面的脖子：墊在領子下面，邊線自己畫。"""
    if ('nape', i) not in _s:
        j = {6: 2, 5: 3}.get(i, i); P = NECK[j]; P = P if i == j else [(CX[i] * K - (x - CX[j] * K), y) for x, y in P]; im = Image.new('1', (576, 864)); ImageDraw.Draw(im).polygon(P, fill=1)
        g = nd.gaussian_filter(np.asarray(im) * 1., 1.6) > .5; p = cell('R2', i); q = g & (p[..., 0] - p[..., 2] > 25) & (p @ LUM > 140) & (p[..., 1] < p[..., 0]); q = nd.binary_erosion(keep(q, 60), W8); c = nd.gaussian_filter(near(q, p)[0], (5, 5, 0)) if q.any() else np.full((864, 576, 3), (226, 168, 150.))
        d = nd.distance_transform_edt(~g); w = np.clip(d, 0, 1)[..., None]; _s['nape', i] = c * (1 - w) + np.array([52, 34, 38]) * w, np.clip(3 - d, 0, 1)
    return _s['nape', i]

def collar(c, a, lb, g, hid, i):
    """被頭髮蓋過的領口：碎邊抹平、邊線重畫，下面墊脖子。"""
    z = YS < 384; G = nd.binary_opening(np.pad(nd.binary_closing(np.pad(g, 20), DISK, iterations=2)[20:-20, 20:-20] & (YS < 420), 8), DISK)[8:-8, 8:-8]; G = keep(nd.gaussian_filter(G * 1., 2.2) > .5, 1500)
    lu = c @ LUM; bad = z & G & (nd.binary_dilation(hid, W8, iterations=5) | (nd.distance_transform_edt(G) < 5)); src = g & ~bad & (lu > 165) & (YS < 400); fill = nd.gaussian_filter(near(src, c)[0], (2.5, 2.5, 0)) if src.any() else c
    c2 = np.where(bad[..., None], fill, c); d = nd.distance_transform_edt(~G); w = np.clip(d, 0, 1)[..., None]; c2 = c2 * (1 - w) + np.array([44, 40, 46]) * w; t = np.clip((YS - 380) / 6., 0, 1)
    a2 = np.clip(3 - d, 0, 1) * (1 - t) + a * t; c = c2 * (1 - t)[..., None] + c * t[..., None]; lb = np.where(z, np.where(d < 3, 3, 0), lb); nc, na = nape(i); A = a2 + na * (1 - a2)
    return (c * a2[..., None] + nc * (na * (1 - a2))[..., None]) / np.maximum(A, 1e-3)[..., None], A, np.where(a2 > .4, lb, 0)

def front(c, a, lb, g, nk, i):
    """正面、前斜面的領口和肩膀：缺口補起來、碎邊抹平、外框重畫（脖子兩側也一起）。"""
    pad = lambda f, m, d: f(np.pad(m, 24), d)[24:-24, 24:-24]; D = np.hypot(*np.mgrid[-7:8, -7:8]) < 7.4; m = (a > .5) & (YS < 440)
    good = m & ~nk & (c @ LUM > 150); skin = nd.binary_erosion(nk, W8, iterations=3) & (c @ LUM > 110) & (c[..., 0] - c[..., 2] > 22)
    U = pad(nd.binary_opening, pad(nd.binary_closing, m, D) | m, DISK); U = keep(nd.gaussian_filter(U * 1., 1.8) > .5, 1500); new = U & (~m | (nd.distance_transform_edt(m) < 3))
    sk = nd.distance_transform_edt(~nk) < nd.distance_transform_edt(~g); f = np.where(sk[..., None], near(skin, c)[0], near(good, c)[0]) if skin.any() else near(good, c)[0]; f = nd.gaussian_filter(f, (1.2, 1.2, 0))
    lu = c @ LUM; stub = U & (YS < 382) & nd.binary_dilation(nk, W8, iterations=4) & (nd.distance_transform_edt(~g) > 3) & ((lu < 118) | (c[..., 0] - c[..., 2] < 14)); new |= nd.binary_dilation(stub, W8, iterations=2) & U & (nd.distance_transform_edt(~g) > 2)      # 脖子裡殘留的短線
    c2 = np.where(new[..., None], f, c); d = nd.distance_transform_edt(~U); di = nd.distance_transform_edt(U); w = np.clip(1.9 - di, 0, 1)[..., None]; c2 = c2 * (1 - w) + np.array([44, 38, 44]) * w
    a2 = np.clip(1.6 - d, 0, 1); t = np.clip((YS - 412) / 8., 0, 1); T = t[..., None]; l2 = np.where(U & (new | (lb == 3)) & ~sk, 3, np.where(U, lb, 0)); l2 = np.where(d < 2, near(U, l2)[0], 0)
    return c2 * (1 - T) + c * T, a2 * (1 - t) + a * t, np.where(YS < 416, l2, lb)

def top(i, t, sl):
    """上衣（含手臂、手、脖子）。"""
    n = ('L%d' if sl == '長袖' else 'S%d') % t; n = 'S9b' if n == 'S9' else n; p, fg, al, s, lab = seg(n, i); q = p.copy()
    g = part(n, i, 3); arm = armskin(n, i); nk = neck(n, i)
    if sl == '短袖' and (s == 6).any():                    # 配件遮住的地方，用同一件長袖那張補
        P2, F2, A2, S2, L2 = seg('L%d' % t, i); hole = nd.binary_dilation(s == 6, W8, iterations=5) & (YS > 300 * K) & fg
        low_ = YS > 405 * K; Q = seg('S0', i); qa = armskin('S0', i)      # 低處（包包）改用短袖那張補，免得帶到長袖口
        P2 = np.where(low_[..., None], Q[0], P2); L2 = np.where(low_, np.where(qa, 9, np.where(Q[4] == 3, 3, 0)), L2); S2 = np.where(low_, 0, S2)
        ok = hole & ((L2 == 3) | (L2 == 9)); a_, b_ = [np.median(x[(l == 3) & hole_][:], 0) if ((l == 3) & hole_).sum() > 50 else np.median(x[l == 3], 0) for x, l, hole_ in ((p, s, nd.binary_dilation(hole, W8, iterations=14)), (P2, S2, nd.binary_dilation(hole, W8, iterations=14)))]
        w = nd.gaussian_filter(ok * 1., 1)[..., None]; fix = np.where((L2 == 3)[..., None], np.clip(P2 * (a_ / b_), 0, 255), P2); q = q * (1 - w) + fix * w
        g = (g & ~hole) | (ok & (L2 == 3)); nk = (nk & ~hole) | (ok & (L2 == 9)); rest = hole & ~ok & (lab == 6)
        if rest.any(): f_ = near(g & ~hole, q)[0]; in_ = rest & nd.binary_erosion(nd.binary_fill_holes(g | rest | nk), W8, iterations=2); q[in_] = f_[in_]; g |= in_; hole &= ~in_
        arm |= hole & low_ & qa; out2 = nd.binary_dilation(s == 6, W8, iterations=10) & ~F2 & ~low_; al = np.where((hole & ~g & ~nk & ~arm) | out2, 0, np.where(ok, 1, al)); fg = fg & (al > 0)
    UP = 'R2' if i in (2, 3, 5, 6) else 'H0'; p0, f0, a0, s0, l0 = seg(UP, i); hid = (lab == 1) & (YS > 283 * K) & (YS < 372 * K); n0 = neck(UP, i)
    if i in (3, 5): n0 &= (XS < 303) if i == 3 else (XS > 277); nk &= (XS < 303) if i == 3 else (XS > 277)      # 旁邊是臉頰，畫在頭那一層
    g0 = (l0 == 3); hg = hid & g0; hn = hid & n0 & ~hg
    if sl == '短袖': hg &= nd.binary_dilation(nd.binary_closing(np.pad(g, 40), np.ones((41, 41)))[40:-40, 40:-40], W8, iterations=3) | (YS < 340 * K)
    if i in (0, 1, 7): hg &= nd.binary_dilation(nd.binary_closing(np.pad(g, 20), DISK, iterations=2)[20:-20, 20:-20], W8, iterations=2)
    c = paint(q, g, WHITE); body = g | arm | nk
    c = np.where((hg | hn)[..., None], np.where(hn[..., None], p0, near(g & (p @ LUM > 60), c)[0]), c); full = body | hg | hn
    al2 = np.where(hid, np.maximum(np.minimum(a0, 1), 0), al)
    dark = ink(p, fg) & (lab != 1) | (ink(p0, f0) & hid & (g0 | n0))
    c, a, m = layer(c, al2, full, dark); big = keep(m, 3000 if i in SIDE else 420); a = a * nd.binary_dilation(big, W8); m = big      # 不要零星小點
    ar = nd.binary_opening(np.pad(arm, 8), W8)[8:-8, 8:-8]; ar = nd.gaussian_filter(nd.binary_closing(np.pad(ar, 8), W8, iterations=2)[8:-8, 8:-8] * 1., 1.3) > .5      # 手臂的邊線自己畫，粗細一致
    if ar.any():
        d = nd.distance_transform_edt(~ar); cl = nd.distance_transform_edt(~(g | hg)); mine = (d < 9) & (cl > 4) & (d < cl) & ~nk; w = np.clip(d, 0, 1)[..., None]
        skin = near(ar & (p @ LUM > 120), c)[0]; c = np.where(mine[..., None], np.where(ar[..., None], c, skin) * (1 - w) + np.array([112, 62, 60]) * w, c); a = np.where(mine, np.clip(3 - d, 0, 1), a); m = m | (mine & (d < 3))
    a = a * nd.binary_dilation(keep(a > .1, 700), W8); lb = np.where(g | hg, 3, 0); lb = near(full, lb)[0] * m; big = keep(a > .1, 1500); a = a * nd.binary_dilation(big, W8)
    if i in (2, 3, 4, 5, 6): c, a, lb = collar(c, a, lb, g | hg, hid, i)
    else:
        if (t, i, sl) == (1, 1, '短袖'): a = np.where((YS > 386) & (YS < 412) & (XS < 218.5 - (YS - 395) * .68), 0, a)      # POLO 衫左肩旁的白點
        c, a, lb = front(c, a, lb, g | hg, nk | hn, i)
    return c, a, lb.astype(np.uint8)

_leg = {}
def base_legs(i):
    """兩條光腿（平底鞋那張：鞋口最低）和它們要走到的位置。"""
    if i in _leg: return _leg[i]
    p, fg, al, s, lab = seg('S7', i); L, k = nd.label((s == 9) & (YS > 520 * K)); bx = nd.find_objects(L); n = nd.sum(L > 0, L, range(k + 1)); ids = [j for j in range(1, k + 1) if n[j] > 2600 and bx[j - 1][0].stop > 640 * K]
    ids.sort(key=lambda j: XS[L == j].mean()); got = []
    own = np.dstack([nd.distance_transform_edt(L != j) for j in ids]).argmin(2)
    for j_, j in enumerate(ids):
        m = (lab == 9) & (own == j_) & (YS > 520 * K) & nd.binary_dilation(L == j, W8, iterations=8); foot = nd.binary_dilation(nd.binary_propagation(m & (YS > 640 * K), mask=((lab == 2) & (own == j_) | m) & (YS > 640 * K)), W8, iterations=1) & fg
        xs_ = XS[foot]; got.append((m, (xs_.mean(), YS[foot].max() - 14 * K)))
    _leg[i] = got; return got

SIDE = (2, 6)
def step(i, r, feet, hips, swing=None):
    """第 r 列（0 站 1 左腳 2 右腳）每條腿的新位置。"""
    (fx, fy), nr_, near_left = WALK[i]; mid = sum(h[0] for h in hips) / 2; diag = i % 2 == 1; floor = sum(f[1] for f in feet) / 2 - (9 * K if i == 4 else 0); to = []
    for j in (0, 1):
        side = -1 if j == 0 else 1; nr = j == nr_; ahead = 0 if r == 0 else (1 if (r == 1) == (nr == near_left) else -1)
        lat = 14 if diag else 29; dep = (9 if nr else -9) if diag else 0
        to.append(((mid + (side * (25 if diag else 36) + ahead * fx * .1) * K, None), (mid + (side * lat + ahead * fx) * K, floor + (dep + ahead * fy) * K)))
    return to, (1 - nr_, nr_)

def walk(i, pieces, hipy, own=False, hx=None):
    """pieces＝左右兩條（圖、柔邊、部位、腳）→ 三列。側面只有一條，前後擺。hipy＝轉動的高度；own＝腿根留在原地（長褲）。"""
    rows = []; blank = lambda: (np.zeros((864, 576, 3)), np.zeros((864, 576)), np.zeros((864, 576), np.uint8))
    for r in range(3):
        b = blank()
        if i in SIDE:
            hx_ = hx; c, a, lb, foot = pieces[0]; sd = 1 if i == 2 else -1; f = 13 * sd * (1 if r == 1 else -1); hy = 500 * K; row = a[int(hipy) + 6] > .5; hx_ = hx[0] if hx else np.where(row)[0].mean()
            if r == 0: rows.append((c, a, lb)); continue
            for ang, dim in ((f, (.94, .82, .80)), (-f, (1, 1, 1))):
                t = np.radians(ang); v = np.subtract(foot, (hx_, hy)); f2 = (hx_ + v[0] * np.cos(t) + v[1] * np.sin(t) * -1, hy + v[1] * np.cos(t) + v[0] * np.sin(t))
                q = place(c, a, lb, (hx_, hy), foot, (hx_, hy), f2); d = np.array(dim) if lb.max() == 0 else np.full(3, np.mean(dim)); b = over(b, (q[0] * d, q[1], q[2]))
        else:
            hips = [(x, hipy) for x in hx] if hx else [(np.where(a[int(hipy) + 6] > .5)[0].mean(), hipy) for c, a, lb, f in pieces]; to, order = step(i, r, [x[3] for x in pieces], hips)
            for j in order:
                c, a, lb, foot = pieces[j]; h2 = hips[j] if own else (to[j][0][0], hipy); b = over(b, place(c, a, lb, hips[j], foot, h2, to[j][1]))
        rows.append(b)
    return rows

def stretch(c, a, y0, n):
    """腿的上端順著斜度往上延伸，藏進衣服裡。"""
    c, a = c.copy(), a.copy(); y0 = int(y0); ed = [(y, *np.where(a[y] > .5)[0][[0, -1]]) for y in range(y0, y0 + 20) if (a[y] > .5).any()]; yy = [e[0] for e in ed]
    kl, kr = np.polyfit(yy, [e[1] for e in ed], 1), np.polyfit(yy, [e[2] for e in ed], 1); kl[0], kr[0] = np.clip(kl[0], -.45, .45), np.clip(kr[0], -.45, .45); l0, r0 = ed[0][1:]
    src, sa = nd.gaussian_filter1d(c[y0:y0 + 8].mean(0), 3, axis=0), a[y0:y0 + 3].mean(0)
    for y in range(y0 - n, y0):
        l, r = l0 + kl[0] * (y - y0), r0 + kr[0] * (y - y0)
        if r - l < 14: continue
        sx = l0 + (np.arange(576) - l) * (r0 - l0) / (r - l); c[y] = np.dstack([np.interp(sx, np.arange(576), src[:, k]) for k in range(3)])[0]; a[y] = np.interp(sx, np.arange(576), sa)
    a[:y0 - n] = 0; return c, a

def skinlegs(i, ankle=False):
    p, fg, al, s, lab = seg('S7', i); got = []; hipy = 555 * K; dark = nd.binary_dilation(lab == 9, W8, iterations=4) & ink(p, fg) & ~nd.binary_dilation(s == 2, W8, iterations=6)
    for m, foot in base_legs(i):
        g = nd.binary_fill_holes(nd.binary_opening(m, DISK)) & (YS > 505 * K); g = nd.gaussian_filter(g * 1., 2.4) > .5; core = nd.binary_erosion(g, W8, iterations=3) & (p @ LUM > 150); core = keep(core, 200); c = near(core, p)[0]; c = np.where(core[..., None], c, nd.gaussian_filter(c, (3, 3, 0)))
        d = nd.distance_transform_edt(~g); w = np.clip(d, 0, 1)[..., None]; c = c * (1 - w) + np.array([104, 58, 58]) * w; a = np.clip(3.2 - d, 0, 1) * (YS > 512 * K); wd = (a > .5).sum(1); ok_ = [y for y in range(int(515 * K), int(575 * K)) if wd[y] > .9 * wd[y:y + 40].max() and wd[y] == np.ptp(np.where(a[y] > .5)[0]) + 1]; y0 = max(ok_[0] + 5 if ok_ else 540 * K, 520 * K)
        c, a = stretch(c, a, y0, int(38 * K)); got.append((c, a, np.zeros(a.shape, np.uint8), foot))
    if ankle: got = [(c, a * np.clip((YS - 622 * K) / 6, 0, 1), k, foot) for c, a, k, foot in got]
    return walk(i, got, hipy, hx=[np.where(m[int(hipy) + 6])[0].mean() for m, _ in base_legs(i)])

def shoes(i, t):
    n = 'S%d' % t; p, fg, al, s, lab = seg(n, i); q = paint(p, lab == 2, BLACK, .8); got = []; B = base_legs(i)
    d = [nd.distance_transform_edt(~nd.binary_dilation(m, W8, iterations=1)) for m, _ in B]; own = np.argmin(np.dstack([x + (0) for x in d]), 2) if len(B) > 1 else np.zeros((864, 576), int)
    sh = part(n, i, 2); sh &= nd.distance_transform_edt(~nd.binary_opening(sh, DISK)) < 11; low = fg & (YS > 672 * K) & (s == 9)
    L, k = nd.label(sh, W8); cnt = nd.sum(sh, L, range(k + 1)); one = {}      # 一隻鞋整塊歸同一條腿
    for j in range(1, k + 1):
        if cnt[j] > 300: z = L == j; one[j] = np.argmin([x[z].mean() for x in d])
    for j, o in one.items(): own[nd.binary_dilation(L == j, W8, iterations=3)] = o
    for j, (m, foot) in enumerate(B):
        c, a, k = layer(q, al, (sh | low) & (own == j), ink(p, fg) & (own == j) & (nd.distance_transform_edt(~sh) < 7) & ~(nd.distance_transform_edt(~low) < nd.distance_transform_edt(~sh)), 5)
        if i in (3, 5): dk = (a > .2) & (c @ LUM < 120); a = a * ~nd.binary_dilation(dk & ~keep(dk, 420) & (YS < 700 * K), W8, iterations=2)      # 腳踝上零星的黑線
        got.append((c, a, np.where(near(sh | low, sh)[0], 2, 0).astype(np.uint8) * k, foot))
    return walk(i, got, 555 * K, hx=[np.where(m[int(555 * K) + 6])[0].mean() for m, _ in B])

def blur(m, c, sg=16):
    """用附近的布料顏色柔柔地補（不會拉出直條紋）。"""
    lu_ = c @ LUM; m = m & (lu_ > .72 * np.median(lu_[m]))
    c0 = near(m, c)[0]; w = nd.gaussian_filter(m * 1., sg) + 1e-6; q = np.dstack([nd.gaussian_filter(np.where(m, c[..., k], 0), sg) for k in range(3)]) / w[..., None]
    t = np.clip(w * 12, 0, 1)[..., None]; return q * t + nd.gaussian_filter(c0, (6, 6, 0)) * (1 - t)

def pants(i, name):
    if name in ('百褶裙', '熱褲'): n = {'百褶裙': '短髮-百褶裙', '熱褲': 'S0'}[name]
    else: n = 'L%d' % BOTS.index(name)
    p, fg, al, s, lab = seg(n, i); b = part(n, i, 4); ys_ = np.where((s == 4).sum(1) > 20)[0]; y0, y1 = ys_[0], ys_[-1]
    lo, hi = np.full(864, 999), np.full(864, -1)
    for y in range(y0, y1 + 1):
        x = np.where(b[y])[0]
        if len(x): lo[y], hi[y] = x[0], x[-1]
    wide = [y for y in range(y0, min(y0 + 40, y1)) if hi[y] - lo[y] > 40]; yt = wide[0]
    top_ = [y for y in wide[:14]]; l, r = np.median(lo[top_]), np.median(hi[top_])
    if name == '窄裙': yu, lu, ru = yt - int(26 * K), l, r
    else:                                                  # 襯衫是紮進窄裙的，腰線最高：跟它對齊
        b10 = part('L10', i, 4); y10 = [y for y in range(int(420 * K), int(560 * K)) if b10[y].sum() > 40]; w10 = [np.where(b10[y])[0][[0, -1]] for y in y10[:14]]
        yu = min(yt - int(26 * K), y10[0] - int(26 * K)); lu, ru = np.median([w[0] for w in w10]), np.median([w[1] for w in w10])
        body = {}
        for y in range(yu, yt + int(90 * K)): z = np.where(b10[max(y, y10[4])] | (part('L10', i, 9) & (XS >= lu) & (XS <= ru))[max(y, y10[4])])[0]; body[y] = (z[0], z[-1]) if len(z) else (lu, ru)
        if y10[0] >= yt - 6 * K: lu, ru = l, r; body = {}
    for y in range(yu, yt + 4):
        t = np.clip((yt - y) / 24., 0, 1); a_, b_ = body[y] if name != '窄裙' and body else (l, r); lo[y], hi[y] = l + (a_ - l) * t + 3, r + (b_ - r) * t - 3
    if name != '窄裙' and body and i in SIDE:
        for y in range(yt + 4, yt + int(90 * K)): t = 1 - (y - yt) / (90 * K); lo[y], hi[y] = min(lo[y], body[y][0] + 4 + 20 * (1 - t)), max(hi[y], body[y][1] - 4 - 20 * (1 - t))
    if name != '窄裙': z = slice(yu, yt + 60); lo[z], hi[z] = np.round(nd.gaussian_filter1d(lo[z].astype(float), 5, mode='nearest')), np.round(nd.gaussian_filter1d(hi[z].astype(float), 5, mode='nearest'))
    arm = armskin(n, i) | (lab == 3) | (lab == 1); f = fg & arm & (XS >= lo[:, None]) & (XS <= hi[:, None]) & (YS < y1 - 6) & (YS >= yu) & (YS < 640 * K)
    f = nd.binary_closing(np.pad(b | f, 9), W8, iterations=3)[9:-9, 9:-9] & (fg) & ~b & (YS < 600 * K) & ((lab != 9) | f)
    c = paint(p, b, DENIM if name == '牛仔褲' else COAL, .9); c = np.where((f | (nd.binary_dilation(f, W8, iterations=4) & ~nd.binary_erosion(b, W8, iterations=4)))[..., None], blur(nd.binary_erosion(b, W8, iterations=4) & ~nd.binary_dilation(f, W8, iterations=5), c), c)
    al2 = np.where(f, 1, al); c, a, m = layer(c, al2, b | f, ink(p, fg) & (lab != 1) & ((YS < 625 * K) | nd.binary_dilation(b, W8, iterations=3))); lb = (m * 4).astype(np.uint8)
    if name in SKIRTS or name == '熱褲': return [(c, a, lb)]
    B = base_legs(i); hipy = 512 * K
    q = fg & (YS > 640 * K) & (lab != 4) & (p @ LUM < 135) & (s != 9)      # 高跟鞋
    if i in SIDE:
        sh = keep(q, 200); piece = (c, a * np.clip((YS - hipy + 34) / 10., 0, 1), lb, (XS[sh].mean(), YS[sh].max() - 14 * K)); legs_ = [piece]
    else:
        d = np.dstack([nd.distance_transform_edt(~m_) for m_, _ in B]); own = d.argmin(2); L, k = nd.label(q, W8); legs_ = []
        for j in (0, 1):
            sh = keep(q & (own == j), 150); foot = (XS[sh].mean(), YS[sh].max() - 14 * K) if sh.any() else B[j][1]
            mj = m & (own == j); aj = np.minimum(a, soft(nd.binary_dilation(mj, W8, iterations=1), .8)) * np.clip((YS - hipy + 34) / 10., 0, 1); legs_.append((c, aj, lb, foot))
    hip = (c, a * np.clip((hipy + 12 - YS) / 12., 0, 1), lb); return [over((x[0], np.where(YS < hipy + 6, np.minimum(x[1], a), x[1]), x[2]), hip) for x in walk(i, legs_, hipy, True)]

def pre(t): seg(*t); _s.clear()

def hairmask(n, i):
    p, fg, al, s, lab = seg(n, i); mx = p.max(2); dark = fg & (p @ LUM < 100) & (mx - p.min(2) < 34); cloth = np.isin(s, (2, 3, 4, 6)) | ((s == 9) & (YS > 283 * K))
    core = keep(s == 1, 900) & (YS < 620 * K); big_ = core | nd.binary_propagation(core, mask=core | (nd.binary_opening(dark, np.ones((4, 4))) & nd.binary_dilation(core, W8, iterations=14)))
    free = (lab == 1) & (nd.distance_transform_edt(~cloth) > 6) & (YS < 560 * K)
    return keep(big_ | free, 900)

def eyebox(i, y0=246, y1=290, pad=4):
    m = np.zeros((864, 576), bool)
    for x0, x1 in EYES[i]: m[int(y0 * K):int(y1 * K), int((x0 - pad) * K):int((x1 + pad) * K)] = True
    return m

def brown(p, i):
    """左邊兩格的眼珠偏紫，改成跟正面一樣的棕色。"""
    if i not in (6, 7): return p
    lum = p @ LUM; e = eyebox(i, 240, 294, 8) & (p[..., 0] - p[..., 1] > 8) & (p[..., 2] - p[..., 1] > 2) & (lum < 175); w = nd.gaussian_filter(e * 1., .8)[..., None]
    q = p.copy(); q[..., 1] = p[..., 1] * 1.02 + 3; q[..., 2] = np.minimum(p[..., 2], p[..., 1] * .98); return p * (1 - w) + q * w

def locks(h):
    """臉旁邊一直垂到眼睛以下的髮束（用來跟眼睛分開）。"""
    t = nd.binary_opening(h & (YS > 262 * K), np.ones((42, 4))); up = t.copy()
    for _ in range(int(16 * K)): up |= np.roll(up, -1, 0)
    return nd.binary_dilation(up, W8, iterations=5) & h

def iris(p, i, h=None):
    """眼珠（含上半部深色的地方，不含眼白、睫毛外側）。"""
    lum = p @ LUM; box = eyebox(i, 251, 292, 3); rb = p[..., 0] - p[..., 2]
    m = eyebox(i, 253, 290) & (rb > 12) & (p[..., 0] - p[..., 1] > 5) & (lum > 26) & (lum < 165) & nd.binary_erosion(lum < 215, W8)
    if h is not None: m &= ~nd.binary_dilation(locks(h), W8, iterations=2)
    m = keep(nd.binary_opening(m, np.ones((2, 2))), 14); out_ = np.zeros_like(m); L, k = nd.label(nd.binary_dilation(m, W8, iterations=5))
    for q in range(1, k + 1):
        z = m & (L == q); ys_, xs_ = np.where(z)
        if len(ys_) < 40 or np.ptp(ys_) < 9: continue
        x0, x1, y1 = np.percentile(xs_, 3) - 3, np.percentile(xs_, 97) + 3, ys_.max() + 6; out_ |= (XS >= x0) & (XS <= x1) & (YS > 255 * K) & (YS <= y1) & (lum < 192) & ((rb > 12) | (lum < 95))
    out_ = nd.binary_opening(out_ & box, np.ones((3, 3))); return keep(nd.binary_closing(out_, W8, iterations=2), 80)

def iris0(i):
    """原本那雙眼睛的眼珠位置（每種髮型的臉都一樣，取幾張的聯集比較完整）。"""
    if ('iris', i) not in _s:
        r = np.zeros((864, 576), bool)
        if EYES[i]:
            for n in ('L10', 'H0', '眼-溫柔'): r |= iris(brown(seg(n, i)[0], i), i, hairmask(n, i))
        _s['iris', i] = r
    return _s['iris', i]

JAW = {0: (290, 335), 1: (300, 335), 2: (330, 335), 3: (320, 345), 5: (250, 350), 6: (240, 330), 7: (260, 335)}      # 臉頰上的一點（R2 那張）
MORE = {1: [(256, 300), (268, 300), (268, 351), (256, 343)], 2: [(296, 300), (314, 300), (314, 363), (296, 358)], 3: [(338, 300), (356, 300), (356, 341), (345, 352), (338, 354)],
        5: [(242, 300), (224, 300), (224, 335), (236, 346), (242, 351)], 6: [(262, 300), (278, 300), (278, 356), (262, 361)]}      # 被垂下的髮束遮住的部分補出來
def sdf(g, s=1.6):
    """平滑後離邊線幾像素（裡面正、外面負），放大三倍算，邊線才不會有鋸齒。"""
    r = np.full(g.shape, -20.); ys, xs = np.where(g)
    if not len(ys): return r
    z = np.s_[max(ys.min() - 14, 0):ys.max() + 15, max(xs.min() - 14, 0):xs.max() + 15]; q = nd.gaussian_filter(g * 1., s)[z]; h, w = q.shape
    b = np.asarray(Image.fromarray(q.astype(np.float32)).resize((w * 3, h * 3), Image.BICUBIC)) > .5; d = (nd.distance_transform_edt(b) - nd.distance_transform_edt(~b)) / 3; r[z] = d.reshape(h, 3, w, 3).mean((1, 3)); return r
def flip(x, i, j, fill=0):
    """方向 j 的圖照身體中線鏡射成方向 i。"""
    sh = (CX[i] + CX[j]) * K; X = np.arange(576); src = np.round(sh - X).astype(int); ok = (src >= 0) & (src < 576); r = np.full_like(x, fill); r[:, ok] = x[:, src[ok]]; return r

def jaw(i):
    """大家共用的下半臉（單馬尾那張的線條最完整）：(顏色, 柔邊, 面積)。邊線自己畫，粗細一致。"""
    if ('jaw', i) in _s: return _s['jaw', i]
    p = cell('R2', i); lum = p @ LUM; x, y = JAW[i]; f = (lum > 150) & (p[..., 1] - p[..., 0] < 12) & (YS > 290)
    if i == 3: f &= (XS > 302)
    if i == 5: f &= (XS < 278)
    g = nd.binary_dilation(nd.binary_propagation((YS == y) & (XS == x), mask=nd.binary_erosion(f, W8)), W8) & f; g = nd.binary_fill_holes(g)
    if i in MORE:
        im = Image.new('1', (576, 864)); ImageDraw.Draw(im).polygon(MORE[i], fill=1); skin = near(nd.binary_erosion(g, W8, iterations=3), p)[0]; ex = np.asarray(im) & ~g; p = np.where(ex[..., None], nd.gaussian_filter(skin, (2, 2, 0)), p); g = g | ex
    g = nd.gaussian_filter(nd.binary_dilation(g, W8) * 1., 1.6) > .5; tick = nd.binary_erosion(g, W8, iterations=5)
    if i in MORE: m_ = np.zeros(g.shape, bool); xs_ = [q[0] for q in MORE[i]]; m_[295:, max(min(xs_) - 16, 0):max(xs_) + 16] = True; tick &= ~m_      # 鬢髮旁的短線不要
    core = nd.binary_erosion(g, W8, iterations=2) & (lum > 185) | tick; c = near(core, p)[0]
    if i in MORE: z = nd.gaussian_filter(m_ * 1., 3)[..., None]; sm = nd.gaussian_filter(near(nd.binary_erosion(g, W8, iterations=3) & (lum > 205) & (p[..., 0] - p[..., 1] < 45) & ~nd.binary_dilation(g & (lum < 170), W8, iterations=3), p)[0], (4, 4, 0)); c = c * (1 - z) + sm * z
    _s['jaw', i] = r = (*line(c, g), g); return r

EAR = {1: [[(240, 293), (229, 293), (222, 295), (216, 304), (215, 314), (219, 325), (226, 333), (235, 337), (240, 334)]], 2: [[(277, 292), (270, 292), (262, 295), (257, 304), (257, 314), (261, 324), (268, 331), (277, 332)]],
       3: [[(346, 291), (336, 293), (329, 305), (326, 317), (331, 328), (340, 337), (346, 336)]], 5: [[(235, 290), (243, 292), (250, 305), (254, 320), (248, 330), (243, 336), (235, 334)]],
       6: [[(300, 292), (309, 292), (319, 302), (319, 312), (314, 327), (305, 333), (300, 333)]], 7: [[(347, 292), (355, 292), (365, 302), (366, 310), (362, 325), (350, 336), (347, 336)]],
       4: [[(209, 290), (204, 290), (202, 300), (202, 310), (207, 319), (217, 327), (229, 330), (240, 330), (230, 290)], [(372, 290), (376, 290), (378, 300), (377, 310), (371, 320), (360, 329), (351, 330), (340, 330), (350, 290)]]}
JAW4 = [(227, 300), (227, 329), (243, 345), (257, 357), (275, 365), (290, 369), (305, 365), (324, 357), (338, 345), (353, 329), (353, 300)]
def shape(P):
    im = Image.new('1', (576, 864)); ImageDraw.Draw(im).polygon(P, fill=1); return nd.gaussian_filter(np.asarray(im) * 1., 1.6) > .5
def line(c, g):
    """一塊面積＋自己畫的邊線。"""
    d = sdf(g); w = np.clip(.5 - d, 0, 1)[..., None]; return c * (1 - w) + np.array([52, 34, 38]) * w, np.clip(2.9 + d, 0, 1)
def face(i):
    """共用的下半臉＋耳朵：(顏色, 柔邊, 臉的面積, 耳朵的面積)。"""
    if i == 5 and ('face', 5) not in _s: _s['face', 5] = tuple(flip(x, 5, 3) for x in face(3))      # 左上的原圖很亂，用右上的鏡射
    if ('face', i) not in _s:
        p = cell('R2', i)
        if i == 4: g = shape(JAW4); jc, ja = line(np.ones((864, 576, 3)) * (233, 176, 158), g)
        else: jc, ja, g = jaw(i); y0 = {2: 297, 3: 308, 5: 308, 6: 297}.get(i, 329); ja = ja * np.clip((YS - y0) / 3, 0, 1)
        E = np.zeros(g.shape, bool)
        if i in (6, 7):                                    # 左邊的耳朵用右邊的鏡射，移到原來的位置
            j = 8 - i; jj, aa, gg, ee = face(j); e = flip(ee, i, j); o = shape(EAR[i][0]); v = [int(np.where(o)[k].max() - np.where(e)[k].max()) for k in (0, 1)]; mv = lambda x: np.roll(x, v, (0, 1))
            m = mv(flip(sdf(ee), i, j, -20.)); ec = mv(flip(jj, i, j)); ea = np.clip(2.9 + m, 0, 1); jc = jc * (1 - ea[..., None]) + ec * ea[..., None]; ja = np.maximum(ja, ea); E = mv(e)
        for P in EAR.get(i, []) if i not in (6, 7) else []:
            e = shape(P); E |= e; skin = nd.binary_erosion(e, W8, iterations=2) & (p @ LUM > 120) & (p[..., 0] - p[..., 2] > 4); ln = nd.binary_erosion(e, W8, iterations=4) & (hairmask('R2', i) == 0)
            ec, ea = line(near(skin | ln, p)[0] if i != 4 else nd.gaussian_filter(near(nd.binary_erosion(e, W8, iterations=3) & (p @ LUM > 165) & (p[..., 0] - p[..., 2] > 22), p)[0], (3, 3, 0)), e); jc = jc * (1 - ea[..., None]) + ec * ea[..., None]; ja = np.maximum(ja, ea)
        _s['face', i] = jc, ja, g, E
    return _s['face', i]

def calm(c, a, lb, i):
    """髮尾、髮緣的亮點：壓到和旁邊的頭髮一樣深；針孔補起來。"""
    h = (lb == 1) & (a > .05); z = (YS > 296) & (nd.distance_transform_edt((lb == 1) & (a > .6)) < 9); l = c @ LUM; ref = nd.percentile_filter(np.where(h, l, 45), 40, 9); ref = nd.gaussian_filter(ref, 1.5)
    hot = h & z & (l > ref + 5); c = np.where(hot[..., None], c * ((ref + 5) / np.maximum(l, 1))[..., None] * .35 + (ref + 5)[..., None] * np.array([1.04, .98, .98]) * .65, c)
    m = a > .5; L, k = nd.label(~m); n = nd.sum(~m, L, range(k + 1)); pin = (n[L] < 24) & (L > 0) & (YS > 225) & ~eyebox(i, 226, 298, 8); pin = nd.binary_dilation(pin, W8) & (a < .97); ne = near(m & ~nd.binary_dilation(pin, W8) & ((YS > 300) | (l > 185) | (YS < 280) & (lb == 1)), np.dstack([c, lb]))[0]; c = np.where(pin[..., None], ne[..., :3], c); lb = np.where(pin, ne[..., 3], lb)
    eye = (n[L] < 24) & (L > 0) & eyebox(i, 226, 298, 8) if EYES[i] else np.zeros(m.shape, bool); c = np.where(eye[..., None], np.array([240, 238, 240.]), c); lb = np.where(eye, 0, lb); pin = pin | eye      # 眼白的針孔
    a = np.where(pin, 1, a); a = a * nd.binary_dilation(keep(a > .3, 200), W8)
    l = c @ LUM; ash = (lb == 0) & (a > .5) & (YS > 312) & nd.binary_closing(np.pad(lb == 1, 9), W8, iterations=5)[9:-9, 9:-9] & (c[..., 0] - c[..., 2] < 14) & (l < 170); c = np.where(ash[..., None], np.array([44, 38, 40.]), c); return c, a, np.where(ash, 1, lb)      # 髮束裡沒染到的灰痕

NAPE = {4: (236, 344), 3: (222, 312), 2: (222, 300)}      # 盤起來的髮型，後頸髮際的左右範圍（原圖座標）
def withjaw(c, a, lb, h, p, i, up=False):
    """這款髮型的頭，下巴和臉頰換成共用的。"""
    if i not in JAW and i != 4: return c, a, lb
    jc, ja, g, E = face(i); y0 = {3: 338, 5: 338, 4: 326}.get(i, 333); hair = h | (nd.binary_dilation(h, W8, iterations=2) & (p @ LUM < 110)); lum = p @ LUM
    zone = (YS > 300) & (sdf(g) > -4) if i not in (3, 4, 5) else np.zeros(g.shape, bool)
    fat = nd.binary_dilation(nd.binary_opening(np.pad(hair, 8), DISK)[8:-8, 8:-8], W8, iterations=1); hair &= ~zone | fat      # 臉頰上落單的細線
    if i == 4 and up: q = nd.distance_transform_edt(~E) < 9; hair = np.where(q, nd.binary_opening(np.pad(hair & ~(q & (lum > 66)), 9), np.hypot(*np.mgrid[-3:4, -3:4]) < 3.3)[9:-9, 9:-9], hair)      # 耳朵邊的灰點
    hair = keep(hair, 150); near_ = nd.binary_dilation(g | E, W8, iterations=7) & (YS > 292); near_ &= ~(eyebox(i, 232, 298, 14) & ~locks(h) | eyebox(i, 232, 298, 5)) if EYES[i] else True; hair = np.where(near_, nd.gaussian_filter(hair * 1., 1.1) > .5, hair)
    Z = np.zeros(g.shape, bool); gone = Z
    if up and i in (2, 3, 4, 5, 6):                      # 後頸的碎髮修掉，髮際重畫成平順的一條
        j = {6: 2, 5: 3}.get(i, i); x0, x1 = NAPE[j]; x0, x1 = (x0, x1) if i == j else sorted((CX[i] + CX[j]) * K - v for v in (x0, x1)); Z = (YS > 318) & (YS < 392) & (XS > x0) & (XS < x1)
        q = nd.gaussian_filter(nd.binary_opening(np.pad(hair, 12), np.hypot(*np.mgrid[-8:9, -8:9]) < 8.4)[12:-12, 12:-12] * 1., 3) > .5; q = np.where(Z, q & (hair | nd.binary_dilation(hair, W8, iterations=2)), hair); gone = Z & ~q & (hair | (lb == 1) | (lum < 110)); gone = nd.binary_dilation(gone, W8, iterations=2) & Z & ~q; hair = q
    own = hair | ~gone & ((YS < y0) | (nd.distance_transform_edt(~g) > 8)) & (nd.distance_transform_edt(~E) > 6 if E.any() else True)
    if i == 4 and up: own &= hair | (YS < 262)                   # 背面的耳朵、脖子都用共用的
    if i == 0: gx = np.where(g)[1]; own &= hair | (YS < 304) | nd.binary_dilation(g, W8) | (XS > gx.min() + 5) & (XS < gx.max() - 5) | (XS < gx.min() - 14) | (XS > gx.max() + 14)
    if i in (2, 6): own &= hair | ~((YS > 298) & (np.abs(sdf(g)) < 4.5) & (nd.distance_transform_edt(~hair) > 3))      # 側臉的輪廓線從鼻子上方就用畫的
    if i in (0, 1, 7): gx = np.where(g)[1]; bits = own & ~hair & (YS > 304) & ((XS < gx.min() + 5) | (XS > gx.max() - 5)) & ~nd.binary_dilation(g, W8, iterations=3); own &= ~(bits & (~keep(bits, 260) | (i == 0) & (YS > 297)))      # 鬢髮和臉頰間的碎片
    ja = np.maximum(ja * np.clip((YS - {2: 297, 6: 297, 3: 308, 5: 308, 4: 300}.get(i, 326)) / 3, 0, 1), ja * nd.binary_dilation(E, W8, iterations=3))
    w = np.where(hair, 1, nd.gaussian_filter(own * 1., 1.1)) * a; hs = sdf(hair, 1.3); w = np.where(near_ & (nd.distance_transform_edt(~hair) < 3), np.clip(hs + .8, 0, 1) * a, w)
    A = w + ja * (1 - w); C = (c * w[..., None] + jc * (ja * (1 - w))[..., None]) / np.maximum(A, 1e-3)[..., None]; L = np.where(w > .5, lb, 0)
    skin = (g | E) & (A > .5) | Z & ~hair; edge = (near_ | Z) & hair & (nd.distance_transform_edt(~(skin & ~hair)) < 3.2); t = (np.clip(2.4 - hs, 0, 1) * edge)[..., None]; C = C * (1 - t) + np.array([40, 32, 36]) * t      # 頭髮和臉交界補一條邊線
    hole = nd.binary_closing(np.pad(A > .5, 20), DISK, iterations=2)[20:-20, 20:-20] & (A < .9) & ~eyebox(i, 226, 298, 8) & (YS > 300) & (YS < 344) & (nd.distance_transform_edt(~g) < 16) & (nd.distance_transform_edt(~hair) < 9)      # 臉頰和鬢髮之間透光的小縫
    if i == 0: hole |= nd.binary_closing(np.pad(hair | g, 24), np.ones((1, 37)))[24:-24, 24:-24] & (A < .97) & ~g & (YS > 303) & (YS < 346) & (XS > gx.min() - 14) & (XS < gx.max() + 14)
    if i in (0, 1, 7): C = np.where(hole[..., None], C * A[..., None] + np.array([38, 31, 35]) * (1 - A[..., None]), C); A = np.where(hole, 1, A); L = np.where(hole & (w < .5) & ~skin, 1, L)
    if i == 4 and up: q = (w > .3) & (nd.distance_transform_edt(~E) < 12) & (C @ LUM > 64) & hair; C = np.where(q[..., None], np.array([46, 39, 42.]), C); L = np.where(q, 1, L)
    return C, A, L

def head(n, i):
    """頭髮＋臉（不含脖子、衣服）。"""
    p, fg, al, s, lab = seg(n, i); p = brown(p, i); h = hairmask(n, i); f, arm, leg = limbs(s, p); nk = neck(n, i); fc = (s == 9) & ~nk & ~arm & ~leg & (YS < 345 * K)
    fc = keep(fc, 200) | (fc & nd.binary_dilation(h, W8, iterations=6)); m = h | fc
    m = m | (nd.binary_dilation(fc, W8, iterations=4) & fg & (p @ LUM < 135) & ~nk & (s != 3)); m = nd.binary_closing(np.pad(m, 8), W8, iterations=2)[8:-8, 8:-8] & ~(s == 3) & ~(s == 4) & ~nk
    m = m | (nd.binary_fill_holes(m) & (YS < 322 * K) & ~nk & ~(s == 3) & fg); w_ = (p.min(2) > 178) & ~nd.binary_dilation(nd.binary_fill_holes(fc), W8, iterations=3) & ~nd.binary_erosion(h, W8, iterations=6); w_ &= ~eyebox(i, 232, 300, 14) & ~nd.binary_erosion(nd.binary_fill_holes(nd.binary_closing(np.pad(m, 20), W8, iterations=6)[20:-20, 20:-20]), W8, iterations=16); m &= ~nd.binary_dilation(nd.binary_opening(w_, W8), W8, iterations=2) | h & (p @ LUM < 100); m = keep(m, 700)
    a = np.minimum(soft(m, .8), al); tail = h & (YS > 320 * K); green = (nd.maximum_filter(p[..., 1] - p[..., 0], 1) > 7) | (p[..., 2] - p[..., 0] > 9); inner = nd.binary_erosion(h, W8, iterations=2) & ~green
    c = np.where((m & (green | ~m) & (YS > 300 * K) & ~fc | ~m)[..., None], near(np.where(YS > 300 * K, inner, m), p)[0], p)
    lb = np.where(h, 1, 0); e = eyebox(i, 255, 292, 6) & ~locks(h); lb[e | (nd.distance_transform_edt(~fc) < 2)] = 0; lb[m & (YS < 218 * K)] = 1; l_ = p @ LUM; lb[iris0(i) & ~locks(h) & (l_ < 195) & ((p[..., 0] - p[..., 2] > 10) | (l_ < 95))] = 10
    dp = nd.distance_transform_edt(h); md = nd.median_filter(l_, 13); ey = eyebox(i, 236, 300, 16); pale = (lb == 1) & (((l_ > 118) | (l_ > 80) & (p[..., 0] - p[..., 2] > 20)) & (dp < 6) | (l_ > md + 34) & (l_ > 84) & (YS > 215 * K) | ey & (l_ > 105)); lb[pale & ey] = 0; pale &= ~ey & (YS > 215 * K)      # 髮絲邊緣沾到的白底、膚色
    c = np.where(pale[..., None], near(nd.binary_erosion(h, W8, iterations=3) & ~nd.binary_dilation(pale, W8) & (l_ < 100), c)[0], c); 
    if (n, i) == ('L10', 6): h = h & ~((XS > 300) & (XS < 312.5) & (YS > 336) & (YS < 360)); a = np.where((XS > 300) & (XS < 312.5) & (YS > 336) & (YS < 360), 0, a)      # 脖子上落單的一小撮
    l2 = c @ LUM; base = nd.percentile_filter(np.where(h, l2, 40), 35, 9); eye_ = eyebox(i, 226, 300, 16) & ~locks(h) if EYES[i] else np.zeros(h.shape, bool); spot = h & (lb == 1) & ~eye_ & (YS > 236) & (nd.distance_transform_edt(np.pad(h, 1))[1:-1, 1:-1] < 6) & (l2 > base + 14) & (l2 > 56)      # 髮緣、髮尾的亮點
    ok_ = (h & (lb == 1) & ~nd.binary_dilation(spot, W8) & (l2 < 85)) * 1.; g_ = nd.gaussian_filter(ok_, 2.5)[..., None]; c = np.where(spot[..., None], nd.gaussian_filter(c * ok_[..., None], (2.5, 2.5, 0)) / np.maximum(g_, 1e-4) * (g_ > 1e-4) + 38 * (g_ <= 1e-4), c); lb = np.where(spot, 1, lb)
    dg = c[..., 1] - c[..., 0]; grey = (lb == 0) & (a > .3) & (YS > 225 * K) & ((YS < 252 * K) & (l2 > 62) & (l2 < 205) & (dg > -6) | (YS < 262 * K) & (l2 > 32) & (l2 < 200) & (dg > 3) | (YS < 254 * K) & (l2 > 50) & (l2 < 205) & (np.abs(c[..., 0] - c[..., 2]) < 12))
    if i in EYES and EYES[i] and grey.any(): c = np.where((nd.binary_dilation(grey, W8) & (lb == 0) & (l2 > 48) | grey)[..., None], near((lb == 0) & (a > .9) & (l2 > 190) & (c[..., 0] - c[..., 2] > 8) & (YS < 345 * K), c)[0], c)
    c, a, lb = withjaw(c, a, lb, h, p, i, n in ('R1', 'R2', 'H0', 'H1')); c, a, lb = calm(c, a, lb, i); return c, a, (lb * (a > .02)).astype(np.uint8)

def behind(n, i):
    """藏在肩膀、手臂後面的頭髮（換成比較窄的袖子時才不會透底）。"""
    p, fg, al, s, lab = seg(n, i); h = hairmask(n, i); low = h & (YS > 318 * K); z = np.zeros((864, 576))
    if low.sum() < 1200: return None
    m = fg & ~h & (YS > 312 * K) & (nd.distance_transform_edt(~low) < 15) & nd.binary_dilation(nd.binary_closing(np.pad(low, 30), np.ones((9, 41)))[30:-30, 30:-30], W8, iterations=4)
    m = keep(m | low, 400) & ~low | (low & nd.binary_dilation(m, W8, iterations=6)); c = near(nd.binary_erosion(low, W8, iterations=2), p)[0] * .86
    a = np.minimum(soft(m), al); a = a * nd.binary_dilation(keep(a > .3, 400), W8); return c, a, (m * 1).astype(np.uint8)

HAIRS = {'長直髮': 'R3', '短髮': 'L10', '雙馬尾': 'R1', '單馬尾': 'R2', '丸子頭': 'H0', '雙丸子頭': 'H1', '側邊麻花辮': 'H2', '及肩捲髮': 'H3', '狼尾短髮': 'H4', '公主頭': 'H5'}

def hue(p, k):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    return {'藍': (b - r > 42) & (b - g > 20), '綠': (g - r > 34) & (g - b > 34), '黃': (r - b > 70) & (g - b > 45), '紅': (r - g > 45) & (b - g > 8), '青': (g - r > 18) & (b - r > 18), '粉': (r - g > 30) & (b - g > 4)}[k]

def item(n, k, zone, rgb, idn, i, g=.85, fill=140, n_ink=5, ring=False):
    """一件配件：用標記色找出來，外圈描線一起帶走，改成預設顏色。"""
    p, fg, al, s, lab = seg(n, i); m = keep(hue(p, k) & zone, 25)
    if not m.any(): return np.zeros_like(p), np.zeros(m.shape), np.zeros(m.shape, np.uint8)
    f = nd.binary_closing(np.pad(m, 8), W8, iterations=2)[8:-8, 8:-8]; hole = nd.binary_fill_holes(f) & ~f; L, q = nd.label(hole); f |= (nd.sum(hole, L, range(q + 1)) < fill)[L] & (L > 0)
    if ring:
        f = keep(f, 400); f = keep(nd.binary_fill_holes(nd.binary_opening(f & (p.max(2) > 125), DISK)) & f, 400) if n == 'S1' else f; f = nd.gaussian_filter(np.pad(f, 12) * 1., 2.6)[12:-12, 12:-12] > .5; d = nd.distance_transform_edt(~f)
        c = near(f, paint(p, f, rgb, g))[0]; w = np.clip(d - .3, 0, 1)[..., None]; c = c * (1 - w) + np.array([44, 40, 44]) * w; m2 = d < 3.4; return c, np.clip(3.4 - d, 0, 1) * soft(d < 3, .7), (m2 * idn).astype(np.uint8)
    m2 = f | (nd.binary_dilation(f, W8, iterations=n_ink) & ink(p, fg) & ~nd.binary_opening(ink(p, fg), np.ones((9, 9)))); m2 = nd.median_filter(m2.astype(np.uint8), 3) > 0; m2 |= f
    c = paint(p, f, rgb, g); a = np.minimum(soft(m2, .8), np.maximum(al, soft(f, .8))); c = near(m2, c)[0]; return c, a, (m2 * idn).astype(np.uint8)

def brim(i):
    """帽子下緣（每一行 x 的 y）。"""
    ed = []
    for n, k in (('S0', '黃'), ('S1', '黃'), ('C1', '藍')):
        m = item(n, k, YS < 330 * K, (200, 200, 200), 1, i)[1] > .5; xs_ = np.where(m.any(0))[0]; low = np.array([YS[:, x][m[:, x]].max() for x in xs_]); ed.append(np.interp(np.arange(576), xs_, low, left=0, right=0))
    return np.array(ed)

def inhat(i):
    """三頂帽子都蓋得到的範圍。"""
    r = np.ones((864, 576), bool)
    for n, k in (('S0', '黃'), ('S1', '黃'), ('C1', '藍')): m = item(n, k, YS < 330 * K, (200, 200, 200), 1, i)[1] > .5; r &= nd.binary_erosion(nd.binary_fill_holes(nd.binary_closing(np.pad(m, 30), np.ones((25, 25)))[30:-30, 30:-30]), W8, iterations=3)
    return r

def hathead(hair, i):
    c, a, lb = hathead0(hair, i); e = brim(i); y = np.where((e > 0).any(0), np.where(e > 0, e, 9999).min(0), np.nan); x_ = np.arange(576); ok = ~np.isnan(y); y = np.interp(x_, x_[ok], y[ok]); r = inhat(i)
    under = r | (nd.binary_dilation(r, W8, iterations=1).any(0)[None] & (YS > y[None] - 8)); d = nd.distance_transform_edt(~under) - 2 - np.maximum(YS - y[None] + 6, 0) * .55      # 帽緣兩側的頭髮順順變寬，切口補描線
    t = np.clip(.5 - d, 0, 1); ln = np.clip(d + 3, 0, 1) * (YS < y[None] + 60) * (nd.distance_transform_edt(a > .5) > 2.5); c = c * (1 - .75 * ln[..., None]); a = a * t; return c, a * nd.binary_dilation(keep(a > .3, 1500), W8, iterations=2), lb

def hathead0(hair, i):
    c, a, lb = hathead1(hair, i); a = a * nd.binary_dilation(keep(a > .3, 1500), W8, iterations=2)
    b = head('L10', i)[1] > .5; e = brim(i); y = np.where((e > 0).any(0), np.where(e > 0, e, 9999).min(0), np.nan); x_ = np.arange(576); ok = ~np.isnan(y); y = np.interp(x_, x_[ok], y[ok])
    if hair not in ('單馬尾', '雙馬尾', '丸子頭', '雙丸子頭'): a = a * np.clip((np.maximum(YS - y[None], 0) * .6 + 2.5 + np.maximum(YS - y[None] - 45, 0) * 5) - nd.distance_transform_edt(~b) + .5, 0, 1)      # 帽緣下的頭髮順順地變寬，不要一階一階
    return c, a, lb

def hathead1(hair, i):
    """戴帽子時的頭髮：帽子蓋住的地方一律換成短髮的頭形，高的馬尾、丸子收掉。"""
    c_, a_, l_ = head('L10', i); e = brim(i); y = np.where((e > 0).any(0), np.where(e > 0, e, 9999).min(0), -1); xs_ = np.where(y > 0)[0]; y = np.interp(np.arange(576), xs_, y[xs_]) - 4
    crown = np.clip((y[None] - YS) / 6., 0, 1); bob = (c_, a_ * (1 - crown * ~inhat(i)), l_)
    if hair in ('單馬尾', '雙馬尾'):
        n = {'單馬尾': 'C0', '雙馬尾': 'C1'}[hair]; p, fg, al, s, lab = seg(n, i); cap = nd.binary_dilation(hue(p, '藍') & (YS < 330 * K), W8, iterations=5); c, a, lb = head(n, i)
        w = np.maximum(soft(cap, 1.2), 0) * (YS < 320 * K); return tuple([c * (1 - w[..., None]) + bob[0] * w[..., None], a * (1 - w) + bob[1] * w, np.where(w > .5, bob[2], lb)])
    c, a, lb = head(HAIRS[hair], i); w = crown; c = c * (1 - w[..., None]) + bob[0] * w[..., None]; a = a * (1 - w) + bob[1] * w; lb = np.where(w > .5, bob[2], lb)
    if '丸子' in hair: a = a * (nd.binary_dilation(head('L10', i)[1] > .5, W8, iterations=3) | (YS > 240 * K)); a = a * (keep(a > .3, 3000) | (a <= .3))
    return c, a, lb

def eyes(name, i):
    p, fg, al, s, lab = seg('眼-' + name, i); o = brown(seg('長直髮', i)[0], i); p = brown(p, i); d = nd.gaussian_filter(np.abs(p - o).max(2), .8)
    box = eyebox(i, 238, 294, 10); m = nd.binary_dilation(keep((d > 20) & box, 12), W8, iterations=5)
    if name == '嚴肅' and i in JAW:                          # 這款連嘴巴一起換；只取臉中間，不要帶到鬢髮、脖子
        f_ = nd.binary_erosion(jaw(i)[2], W8, iterations=6); x_ = [q[0] for q in MORE.get(i, [])]; f_ &= ~((XS > min(x_) - 14) & (XS < max(x_) + 14)) if x_ else True
        m |= f_ & nd.binary_dilation((d > 22) & (YS > 292 * K) & (YS < 316 * K) & nd.binary_erosion(fg, W8, iterations=8), W8, iterations=4)
    m = nd.binary_closing(np.pad(m, 9), W8, iterations=4)[9:-9, 9:-9]; h = hairmask('眼-' + name, i); h0 = h; h = h & ~(eyebox(i, 255, 292, 6) & ~locks(h)); h = nd.binary_opening(h, np.ones((4, 4))); lb = np.where(iris(p, i, h0) & m, 10, 0); return p, np.minimum(soft(m, 1.6), al) * (1 - soft(h, 1)), lb.astype(np.uint8)

def apron(kind, sl, i):
    p, fg, al, s, lab = seg('短髮-' + kind + '圍裙', i); k = {'咖啡': '青', '烘焙': '粉'}[kind]; r, g, b = p[..., 0], p[..., 1], p[..., 2]
    m = keep(hue(p, k) & (YS > 300 * K) & (YS < 590 * K) & (p @ LUM < 226), 60); f = nd.binary_closing(np.pad(m, 9), W8, iterations=2)[9:-9, 9:-9]; hole = nd.binary_fill_holes(f) & ~f; L, q = nd.label(hole); f |= (nd.sum(hole, L, range(q + 1)) < 160)[L] & (L > 0)
    m2 = f | (nd.binary_dilation(f, W8, iterations=3) & ink(p, fg) & nd.binary_dilation(nd.binary_opening(f, W8, iterations=2), W8, iterations=5)); c = near(m2, p)[0]
    if sl == '短袖':
        s0 = seg('S0', i); arm = armskin('S0', i); arm = nd.binary_dilation(arm, W8, iterations=2) | (nd.binary_dilation(arm, W8, iterations=4) & ink(s0[0], s0[1])); m2 &= ~arm
    if i not in (3, 4, 5): wd = np.where(m2.sum(1) > 60)[0]; m2 &= YS < wd[-1] + 5
    m2 &= nd.binary_dilation(nd.binary_opening(m2, np.ones((5, 5))), W8, iterations=3); m2 = keep(nd.median_filter(m2.astype(np.uint8), 3) > 0, 200); return c, np.minimum(soft(m2, .8), al), (m2 * 5).astype(np.uint8)

CY, PK, WH = (60, 207, 211), (245, 184, 201), (250, 247, 242)
def items(i):
    up, face, nek, all_ = YS < 330 * K, (YS > 222 * K) & (YS < 335 * K), (YS > 270 * K) & (YS < 480 * K), YS < 620 * K
    yield '帽-漁夫帽', item('S0', '黃', up, (217, 199, 168), 6, i, ring=True)
    c, a, lb = item('S1', '黃', up, WH, 6, i, ring=True)      # 廚師帽太高，壓矮
    y1 = np.where((a > .5).any(1))[0][-1] - 30 * K; y = np.where(YS[:, 0] < y1, y1 - (y1 - YS[:, 0]) / .66, YS[:, 0]); yy = np.clip(y, 0, 863); k = np.floor(yy).astype(int); t = (yy - k)[:, None]; k2 = np.minimum(k + 1, 863); ok = (y >= 0)[:, None]
    yield '帽-廚師帽', (c[k] * (1 - t[..., None]) + c[k2] * t[..., None], (a[k] * (1 - t) + a[k2] * t) * ok, lb[k])
    yield '帽-髮帶', item('S2', '黃', up, PK, 6, i)
    yield '帽-蝴蝶結', item('S3', '黃', up, (242, 143, 174), 6, i)
    yield '帽-鴨舌帽', item('C1', '藍', up, CY, 6, i, ring=True)
    yield '帽-鴨舌帽-單馬尾', item('C0', '藍', up, CY, 6, i, ring=True)
    yield '帽-烘焙帽', item('烘焙帽圍巾眼鏡', '藍', up, WH, 6, i, ring=True)
    yield '口罩', item('鴨舌帽口罩', '綠', face, (246, 246, 248), 7, i, .5)
    yield '頸-圍巾', item('短髮-圍巾', '綠', nek, PK, 8, i)
    yield '頸-領帶', item('S6', '黃', nek, (52, 72, 106), 8, i, fill=60)
    yield '頸-領結', item('S7', '黃', nek, (140, 47, 57), 8, i, fill=60)
    yield '頸-絲巾', item('S8', '黃', nek, PK, 8, i, fill=60)
    yield '鏡-方框眼鏡', item('S4', '黃', face, (52, 50, 56), 9, i, fill=12, n_ink=3)
    yield '鏡-墨鏡', item('S5', '黃', face, (52, 50, 56), 9, i)
    p = seg('烘焙帽圍巾眼鏡', i)[0]; k_ = np.minimum(p[..., 0], p[..., 2]) - p[..., 1]; core = keep((k_ > 45) & face & (YS < 310 * K), 12); a = np.clip((nd.gaussian_filter(k_, .5) - 14) / 60, 0, 1) * nd.binary_dilation(core, W8, iterations=2)
    yield '鏡-眼鏡', (np.full_like(p, 1.) * (43, 42, 46), a, np.where(a > .2, 9, 0).astype(np.uint8))
    yield '包-斜背包', item('S9', '黃', all_, (138, 104, 76), 11, i, fill=80)

def job(t):
    try: return job1(t)
    except Exception as e:
        import traceback; print('出錯', t, repr(e), traceback.extract_tb(e.__traceback__)[-1], flush=True); return []

def job1(t):
    _s.clear()
    kind, i, x = t; got = []
    def put(name, rows, dy=0): got.append((name, i, [out(*r, CX[i], dy) for r in rows]))
    if kind == '衣':
        for sl in ('長袖', '短袖'): put('衣-%s-%s' % (TOPS[x], sl), [top(i, x, sl)])
    if kind == '褲': put('褲-' + x, pants(i, x))
    if kind == '腿': put('膚腿', skinlegs(i)); put('膚踝', skinlegs(i, True))
    if kind == '鞋': put('鞋-' + SHOES[x], shoes(i, x))
    if kind == '髮':
        put('髮-' + x, [head(HAIRS[x], i)]); put('髮帽-' + x, [hathead(x, i)]); b = behind(HAIRS[x], i)
        put('髮後-' + x, [b or (np.zeros((864, 576, 3)), np.zeros((864, 576)), np.zeros((864, 576), np.uint8))])
    if kind == '眼': put('眼-' + x, [eyes(x, i)])
    if kind == '圍':
        for sl in ('長袖', '短袖'): put('圍裙-%s-%s' % (x, sl), [apron(x, sl, i)])
    if kind == '配':
        for n, l in items(i): put(n, [l])
    return got

def clean_glasses(n, A, B):
    # 只清掉鏡片內孤立的眼睛殘影和遠側鏡框外的碎邊。座標為各方向格內像素。
    from scipy import ndimage as ndi
    for d in (0, 1, 2, 6, 7):
        a = A[:, d*432:(d+1)*432, 3]
        m = B[:, d*432:(d+1)*432]
        label, count = ndi.label(a > 35, np.ones((3, 3)))
        if not count:
            continue
        sizes = np.bincount(label.ravel())
        main = 1 + sizes[1:].argmax()
        keep = label == main
        if d in (1, 7):
            # 遠側鏡腳不能穿出臉部，依原圖鏡框外緣裁去多餘部分。
            if d == 1:
                keep[:, 301 if n != '鏡-方框眼鏡' else 304:] = False
            else:
                keep[:, :129 if n == '鏡-眼鏡' else 128] = False
        a[~keep] = 0
        m[a == 0] = 0

def save(t):
    n, A, B = t
    if n.startswith("鏡-"): clean_glasses(n, A, B)
    Image.fromarray(A).save(OUT + n + '.webp', quality=92, method=4); Image.fromarray(B * 20).save(OUT + n + '.png', optimize=True)

if __name__ == '__main__':
    has = lambda n: os.path.exists(RAW + n + '.jpeg') or os.path.exists(RAW + n + '.webp')
    kinds = sys.argv[1] if len(sys.argv) > 1 else '衣褲腿鞋髮眼圍配'; J = []
    for i in range(8):
        if '衣' in kinds: J += [('衣', i, t) for t in range(11) if has('L%d' % t) and has('S%d' % t)]
        if '褲' in kinds: J += [('褲', i, n) for n in BOTS + ['百褶裙', '熱褲']]
        if '腿' in kinds: J += [('腿', i, 0)]
        if '鞋' in kinds: J += [('鞋', i, t) for t in range(12) if has('S%d' % t)]
        if '髮' in kinds: J += [('髮', i, h) for h in HAIRS]
        if '眼' in kinds: J += [('眼', i, e) for e in ('溫柔', '圓眼', '閃亮', '長睫毛', '貓眼', '鳳眼', '慵懶', '嚴肅', '笑眼', '眨眼')]
        if '圍' in kinds: J += [('圍', i, e) for e in ('咖啡', '烘焙')]
        if '配' in kinds: J += [('配', i, 0)]
    if len(sys.argv) > 2: J = [j for j in J if str(j[2]) in sys.argv[2:]]      # 只重算指定的款式
    out_ = {}; T0 = time.time()
    with Pool(int(os.environ.get("N", 10))) as P:
        P.map(pre, [(n, i) for n in sorted({os.path.splitext(f)[0] for f in os.listdir(RAW)}) for i in range(8) if n != 'x'], 2); print('分析 %.0f 秒' % (time.time() - T0), flush=True)
        for got in P.imap_unordered(job, J):
            for name, i, rows in got:
                if name not in out_: out_[name] = (np.zeros((CH * len(rows), CW * 8, 4), np.uint8), np.zeros((CH * len(rows), CW * 8), np.uint8))
                for r, (A, B) in enumerate(rows): z = np.s_[r * CH:(r + 1) * CH, i * CW:(i + 1) * CW]; out_[name][0][z] = A; out_[name][1][z] = B
        print('計算 %.0f 秒' % (time.time() - T0), flush=True); P.map(save, [(n, *v) for n, v in out_.items()])
    print(len(out_), '張，共 %.0f 秒' % (time.time() - T0))
