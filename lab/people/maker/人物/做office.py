"""長髮上班女生：八方向原圖＋四張換裝圖（Gemini Pro 照原圖改的，位置完全對齊）→ 可以互相搭配的三層圖，存在 office/：
  腿-下身-鞋子（8 方向 × 3 列 站/左腳/右腳）→ 身-下身-上衣（8 × 1）→ 圍裙-種類-上衣（8 × 1）。網頁照這個順序疊。
每張圖旁邊有同名的 .png 部位圖（灰階值＝編號×25）：1 頭髮 2 鞋子 3 上衣 4 下身 5 圍裙。
用法：python -X utf8 做office.py [檢查圖資料夾]"""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__))
def pic(n): return np.asarray(Image.open(H + '/office-%s.jpg' % n).convert('RGB').resize((2000, 1500), Image.LANCZOS)).astype(float)
SRC, SHORT, PLEAT, COFFEE, BAKE = [pic(n) for n in ('原圖', '短袖熱褲布鞋', '百褶裙', '咖啡圍裙', '烘焙圍裙')]
BOB = [pic(n) for n in ('短髮', '短髮-短袖熱褲布鞋', '短髮-百褶裙', '短髮-咖啡圍裙', '短髮-烘焙圍裙')]
HAIR = {n: pic(n) for n in ('雙馬尾', '單馬尾')}; HAIR['短髮'] = BOB[0]
CAP, BERET = pic('鴨舌帽口罩'), pic('烘焙帽圍巾眼鏡')
SCARF = {n: pic(n + '-圍巾') for n in ('短髮', '雙馬尾', '單馬尾') if os.path.exists(H + '/office-%s-圍巾.jpg' % n)}
W8 = np.ones((3, 3))
# 頭髮縫隙、手臂和身體之間該透明的地方（格內座標 x,y；看圖點出來的）
HOLES = [
 [(352,343),(141,384),(375,432),(132,450),(329,478),(175,483)],
 [(229,308),(292,327),(123,384),(116,440),(173,510)],
 [(121,388),(201,444),(111,460),(185,500),(160,480),(149,513)],
 [(292,325),(128,385),(319,376),(112,463),(318,467),(126,495),(152,522)],
 [(356,410),(137,424),(167,487),(330,490)],
 [(210,321),(374,385),(186,384),(391,461),(376,494),(351,520),(325,532)],
 [(376,388),(295,434),(388,465),(319,470),(350,514)],
 [(201,336),(379,382),(182,366),(388,444),(369,481),(328,508)]]
# 裙子大概範圍（分開裙子和後面同色的頭髮）
SKIRT = [
 [(199,430),(304,430),(331,500),(331,566),(172,566),(172,500)],
 [(213,430),(309,430),(327,490),(323,568),(178,568),(182,490)],
 [(236,430),(298,430),(297,490),(291,568),(197,568),(191,490)],
 [(262,430),(299,430),(322,480),(331,568),(181,568),(186,480)],
 [(199,430),(304,430),(331,500),(329,568),(176,568),(172,500)],
 [(208,430),(245,430),(325,480),(328,566),(181,566),(182,480)],
 [(203,430),(258,430),(305,490),(294,566),(213,566),(205,490)],
 [(195,430),(296,430),(325,500),(324,564),(191,564),(186,500)]]
EYES = [[(200, 238), (269, 306)], [(229, 264), (294, 313)], [(269, 303)], [], [], [], [(200, 231)], [(195, 214), (240, 274)]]
CH, CW, BASE = 451, 288, 444   # 輸出每格大小、腳底位置（頭上多留 20 給帽子）

def ground(p, i):
    """原圖的背景在哪裡。"""
    lum = p @ [.299, .587, .114]; sat = p.max(2) - p.min(2)
    g = nd.maximum_filter(lum, 3) - nd.minimum_filter(lum, 3)
    ok = (g < 26) & (sat < 22) & (lum > 36); ok[:100] = True
    L, k = nd.label(ok); e = np.unique(np.r_[L[0], L[:, 0], L[:, -1], L[-1]]); bg = np.isin(L, e[e > 0])
    light = (lum > 185) & (sat < 24); L, k = nd.label(light & ~bg)
    ys, xs = np.indices(lum.shape); near_dark = nd.minimum_filter(lum, 3)
    for x, y in HOLES[i]:
        d = np.where(L > 0, (xs - x) ** 2 + (ys - y) ** 2, 1e9); q = L.flat[d.argmin()]
        assert d.min() < 400, (i, x, y); bg |= L == q
    if i == 3: bg |= nd.binary_propagation(bg & (ys > 300) & (ys < 345) & (xs > 270) & (xs < 305), mask=(lum > 170) & (ys > 283) & (ys < 345) & (xs > 270) & (xs < 305))
    if i == 5: bg |= nd.binary_propagation(bg & (ys > 300) & (ys < 345) & (xs > 200) & (xs < 230), mask=(lum > 170) & (ys > 288) & (ys < 345) & (xs > 200) & (xs < 230))
    for q, b in enumerate(nd.find_objects(L), 1):                             # 髮尾之間的小白點
        n = (L[b] == q).sum()
        if 5 < n < 60 and b[0].start > 330:
            z = L == q; ring = nd.binary_dilation(z, W8, iterations=3) & ~z & ~bg
            if ring.any() and lum[ring].mean() < 105 and (nd.binary_dilation(z, W8, iterations=4) & bg).any(): bg |= z
    return bg

def ground2(p, o, bg0, i, short=False):
    """換裝圖的背景：原圖是背景、顏色也沒變的地方，再往旁邊同樣淺色的地方長（手臂變細露出來的背景）。"""
    lum = p @ [.299, .587, .114]; sat = p.max(2) - p.min(2)
    g = nd.maximum_filter(lum, 3) - nd.minimum_filter(lum, 3)
    same = bg0 & (nd.gaussian_filter(np.abs(p - o).max(2), 1) < 16)
    same = nd.binary_opening(same, W8)
    ys = np.indices(lum.shape)[0]; cold = nd.gaussian_filter(p[..., 0] - p[..., 2], 1) < 7      # 背景不偏膚色
    floor = (ys > 640) & (sat < 16) & (g < 22) & (((lum > 52) & (lum < 150)) | (nd.gaussian_filter(lum, 2) < 150) & (lum > 40))      # 腳下的影子
    bg = nd.binary_propagation(same, mask=same | ((lum > 185) & (sat < 24) & (g < 26) & cold) | floor)
    bg |= bg0 & (np.abs(p - o).max(2) < 45) & (lum > 165)       # 髮絲之間的小縫
    if short:                                                                # 短袖沒有袖口，腰以下的白色都是背景
        L, k = nd.label((lum > 175) & (sat < 26) & cold & ~bg)
        for q, b in enumerate(nd.find_objects(L), 1):
            if b[0].start > 440 and b[0].stop < 600: bg |= L == q
        for lim in (150, 175, 195, 210):      # 描線圍住的白色是袖子，不是背景（袖口比原本的長袖寬，會被誤認）；門檻一路往上，描線淡的地方也擋得住
            L, k = nd.label((lum > lim) & (ys > 300) & (ys < 480)); n_ = np.bincount(L.ravel(), minlength=k + 1); b_ = np.bincount(L.ravel(), weights=bg.ravel() * 1., minlength=k + 1)
            cloth = (n_ > 700) & (b_ < n_ * .5); cloth[0] = False; bg &= ~cloth[L]
    return bg

def cut(p, i, bg):
    lum = p @ [.299, .587, .114]
    # 邊緣：剝掉描線外側的淺色 → 輪廓抹平 → 沿輪廓鋪一圈描線色（不會有白邊、鋸齒）
    L, k = nd.label(~bg, W8); core = L == nd.sum(~bg, L, range(k + 1)).argmax()
    d, ix = nd.distance_transform_cdt(core, 'chessboard', return_indices=True)
    B = lum[ix[0], ix[1]]; D = nd.minimum_filter(np.where(core, lum, 999), 5)
    m = core & ~((d <= 2) & (lum > (B + D) / 2) & (B - D > 25))
    m = (nd.median_filter(m.astype(np.uint8), 5) > 0) | (m & (lum < 80))
    L, k = nd.label(m, W8); m = L == nd.sum(m, L, range(k + 1)).argmax()
    al = np.clip((nd.gaussian_filter(m.astype(float), .9) - .5) * 1.8 + .5, 0, 1)
    best = np.full(lum.shape, 999.); col = p.copy(); src = np.where(core, lum, 999)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            q = np.roll(src, (dy, dx), (0, 1)); t = q < best; best = np.where(t, q, best); col[t] = np.roll(p, (dy, dx), (0, 1))[t]
    col = np.dstack([nd.gaussian_filter(np.where(core, col[..., c], 0), 1.2) / np.maximum(nd.gaussian_filter(core * 1., 1.2), 1e-3) for c in range(3)])
    e = nd.distance_transform_edt(al > .5); w = np.clip(2.4 - e, 0, 1)[..., None]      # 描線約 2 格寬
    w = w * (lum > best + 12)[..., None]
    return p * (1 - w) + col * w, al > .5, al

def parts(p, fg, i):
    lum = p @ [.299, .587, .114]; sat = p.max(2) - p.min(2); ys, xs = np.indices(lum.shape)
    im = Image.new('1', (500, 750)); ImageDraw.Draw(im).polygon(SKIRT[i], fill=1); poly = np.asarray(im)
    skin = fg & (sat > 24) & (lum > 120) & (p[..., 0] > p[..., 2] + 20)
    dark = fg & (lum < 135) & (sat < 34) & ~skin
    out = np.zeros(lum.shape, np.uint8)
    shoe = fg & (ys > 640) & (sat < 34) & ~skin
    L, k = nd.label(shoe, W8); shoe = (nd.sum(shoe, L, range(k + 1)) > 200)[L] & (L > 0)
    # 裙子和頭髮：先用描線隔成一塊一塊，再看偏黃（頭髮）還是偏紫（裙子）
    cell = dark & (lum > 31) & (ys < 575); L, k = nd.label(cell)
    n = np.maximum(nd.sum(cell, L, range(k + 1)), 1)
    rb = nd.sum(p[..., 0] - p[..., 2], L, range(k + 1)) / n; ins = nd.sum(poly, L, range(k + 1)) / n
    if '-v' in sys.argv: print(i, [(q, int(n[q]), round(rb[q], 1), round(ins[q], 2)) for q in range(1, k + 1) if n[q] > 60 and ins[q] > .3])
    sk = (ins > .6) & (rb < 2.6); sk[0] = False
    d, ix = nd.distance_transform_edt(~(cell & (n >= 12)[L]), return_indices=True)
    lab = np.where(sk[L], 4, np.where(L > 0, 1, 0)); lab = lab[ix[0], ix[1]]
    if i in (3, 4, 5):                       # 背面：長髮蓋在裙子上，沿描線分
        from skimage.segmentation import watershed
        w = dark & (lum > 28); m = nd.gaussian_filter((p[..., 0] - p[..., 2]) * w, 2.2) / np.maximum(nd.gaussian_filter(w * 1., 2.2), 1e-3)
        mk = np.zeros(lum.shape, int); wide = nd.binary_erosion(w & (lum > 33), W8, iterations=1)
        a4 = wide & poly & ((m < .1) | (ys > 548)); a1 = wide & (((m > 1.7) & (ys < 540)) | (ys < 428) | ~poly)
        for z, t in ((4, a4), (1, a1)):
            L, k = nd.label(t); mk[(nd.sum(t, L, range(k + 1)) > 25)[L] & (L > 0)] = z
        lab = watershed(-nd.gaussian_filter(lum, .7), mk, mask=dark)
        q, k = nd.label(lab == 4); lab[(nd.sum(lab == 4, q, range(k + 1)) < 150)[q] & (q > 0)] = 1
    dk = dark & (ys < 575); out[dk] = lab[dk]; out[dk & ~poly] = 1
    thick = nd.binary_opening(out == 1, np.ones((5, 5))) | (nd.binary_opening(out == 1, W8) & (ys > 430)); L, k = nd.label(thick)      # 細描線不算頭髮
    thick = (nd.sum(thick, L, range(k + 1)) > 60)[L] & (L > 0)
    out[(out == 1) & ~nd.binary_dilation(thick, W8, iterations=5)] = 0
    if i == 2: out[(out == 1) & (ys > 252) & (xs > 303)] = 0
    if i == 6: out[(out == 1) & (ys > 252) & (xs < 196)] = 0
    for x0, x1 in EYES[i]: out[253:286, x0:x1] = 0          # 眼睛不換色
    sh = fg & (sat < 30) & (lum > 95) & (ys > 312) & (ys < 505) & ~skin & (out == 0) & (nd.gaussian_filter(p[..., 0] - p[..., 2], 1.2) < 9)
    L, k = nd.label(sh, W8); sh = (nd.sum(sh, L, range(k + 1)) > 60)[L] & (L > 0)
    out[sh] = 3
    out[(ys >= 575)] = 0; out[shoe] = 2
    # 左邊兩格的眼珠偏紫，改成跟正面一樣的棕色
    if i in (6, 7):
        e = fg & (ys > 245) & (ys < 292) & (p[..., 0] - p[..., 1] > 8) & (p[..., 2] - p[..., 1] > 2) & (lum < 175)
        s = nd.gaussian_filter(e.astype(float), .7)[..., None]
        brown = p.copy(); brown[..., 1] = p[..., 1] * 1.02 + 3; brown[..., 2] = np.minimum(p[..., 2], p[..., 1] * .98)
        p[:] = p * (1 - s) + brown * s
    return out

def warp(rgb, m, lab, ang, cx, cy, dx=0, dy=0, sy=1.0, dim=(1, 1, 1)):
    """把一條腿繞著裙襬轉一個角度。"""
    t = np.radians(ang); c, s = np.cos(t), np.sin(t)
    ys, xs = np.indices(m.shape).astype(float); X, Y = xs - cx - dx, (ys - cy - dy)
    qx = c * X + s * Y + cx; qy = (-s * X + c * Y) / sy + cy
    pm = np.dstack([rgb * m[..., None], m.astype(float)])
    o = np.dstack([nd.map_coordinates(pm[..., k], [qy, qx], order=1) for k in range(4)])
    l = nd.map_coordinates(lab, [qy, qx], order=0)
    al = o[..., 3]; col = o[..., :3] / np.maximum(al, 1e-3)[..., None]
    return col * np.where((l == 2)[..., None], sum(dim) / 3, np.array(dim)), al, l

def place(rgb, m, lab, hip, foot, hip2, foot2):
    """把一條腿從（腿根、腳）搬到新的（腿根、腳）：轉方向，長度跟著伸縮，粗細不變。"""
    u = np.subtract(foot, hip).astype(float); v = np.subtract(foot2, hip2).astype(float)
    lu, lv = np.hypot(*u), np.hypot(*v); u /= lu; v /= lv
    ys, xs = np.indices(m.shape).astype(float); X, Y = xs - hip2[0], ys - hip2[1]
    a = (X * v[0] + Y * v[1]) * lu / lv; b = -X * v[1] + Y * v[0]
    qx = hip[0] + a * u[0] - b * u[1]; qy = hip[1] + a * u[1] + b * u[0]
    pm = np.dstack([rgb * m[..., None], m.astype(float)])
    o = np.dstack([nd.map_coordinates(pm[..., k], [qy, qx], order=1) for k in range(4)])
    return o[..., :3] / np.maximum(o[..., 3], 1e-3)[..., None], o[..., 3], nd.map_coordinates(lab, [qy, qx], order=0)

def over(base, top):
    (c, a, l), (c2, a2, l2) = base, top; k = a2[..., None]
    na = a2 + a * (1 - a2)
    return (c2 * k + c * a[..., None] * (1 - k)) / np.maximum(na, 1e-3)[..., None], na, np.where(a2 > .5, l2, l)

def legs(p, fg, lab, i, hem=None):
    """腿從裙襬切開；上緣往上補一段藏在裙子裡，轉動時才不會露出縫。"""
    ys, xs = np.indices(fg.shape)
    skirt = lab == 4; low = np.array([ys[:, x][skirt[:, x]].max() if skirt[:, x].any() else 0 for x in range(500)])
    if hem is None: cols = np.where(low > 540)[0]; hem = np.interp(np.arange(500), cols, low[cols])
    leg = fg & (ys > hem + 1) & (ys > 545)
    L, k = nd.label(leg); n = nd.sum(leg, L, range(k + 1)); ids = [q for q in range(1, k + 1) if n[q] > 2500]
    ids.sort(key=lambda q: xs[L == q].mean()); out = []
    for q in ids:
        m = L == q; c = p.copy(); top = int(np.median([ys[:, x][m[:, x]].min() for x in np.where(m.any(0))[0]])) + 4
        row = m[top]; x0, x1 = np.where(row)[0][[0, -1]]
        for y in range(top - 45, top):
            c[y, x0:x1 + 1] = p[top, x0:x1 + 1]; m[y] = False; m[y, x0:x1 + 1] = True
        out.append((c, m, lab * m, (x0 + x1) / 2, top - 8))
    return leg, out, hem

def cv_poly(pts):
    im = Image.new('1', (500, 750)); ImageDraw.Draw(im).polygon(pts, fill=1); return nd.binary_dilation(np.asarray(im), W8, iterations=5)

def thigh(L, ps, fs, blue, i):
    """大腿上端接上熱褲那張圖畫好的皮膚，再順著腿的斜度往上延伸藏進衣服裡（不能直直往上補，褲口會像貼了一塊布）。"""
    ys, xs = np.indices(fs.shape); cc = np.where(blue.any(0))[0]
    low = np.array([ys[:, x][blue[:, x]].max() for x in cc]).astype(float)
    hs = np.interp(np.arange(500), cc, nd.gaussian_filter1d(low, 2)) + 6
    lum = ps @ [.299, .587, .114]; warm = (ps[..., 0] - ps[..., 2] > 16) | (lum < 110)
    tops = [cy + 8 for *_, cy in L]; own = np.dstack([nd.distance_transform_edt(~(m & (ys >= t) & (ys < t + 12))) for (c, m, lb, cx, cy), t in zip(L, tops)]).argmin(2)
    out = []
    for j, ((c, m, lb, cx, cy), t) in enumerate(zip(L, tops)):
        m = m & (ys >= t); up = fs & warm & (ys > hs) & (ys < t) & (own == j); up &= nd.binary_dilation(m[t], iterations=12)[None]
        w = np.clip((t + 22 - ys) / 20., 0, 1)[..., None] * nd.binary_erosion(fs & warm, W8, iterations=1)[..., None]
        c = np.where((ys < t)[..., None], ps, c * (1 - w) + ps * w); m = m | up
        q, k = nd.label(m, W8); m = q == nd.sum(m, q, range(k + 1)).argmax()
        ed = {y: np.where(m[y])[0][[0, -1]] for y in range(t - 40, t + 22) if m[y].any()}
        wide = [y for y in ed if np.ptp(ed[y]) > .85 * np.ptp(ed[t])]; t2 = min(wide) + 3
        yy = np.arange(t2, t2 + 16); a0 = np.polyfit(yy, [ed[y][0] for y in yy], 1); a1 = np.polyfit(yy, [ed[y][1] for y in yy], 1)
        a0[0], a1[0] = np.clip(a0[0], -.5, .5), np.clip(a1[0], -.5, .5); l0, r0 = ed[t2]
        for y in range(t2 - 60, t2):
            l, r = l0 + a0[0] * (y - t2), r0 + a1[0] * (y - t2)
            if r - l < 12: l, r = l0, r0
            X = np.arange(int(round(l)), int(round(r)) + 1); sx = np.interp(X, [l, r], [l0, r0])
            m[y] = False; m[y, X] = True
            for k_ in range(3): c[y, X, k_] = np.interp(sx, np.arange(500), c[t2:t2 + 3, :, k_].mean(0))
        out.append((c, m, lb * m, cx, cy))
    return out

def cellimg(c, a, l, cx):
    s = 419 / 592.0; w, h = int(round(500 * s)), int(round(750 * s))
    pm = np.dstack([c * a[..., None], a * 255])
    im = [Image.fromarray(pm[..., k].astype(np.float32)).resize((w, h), Image.LANCZOS) for k in range(4)]
    pm = np.dstack([np.asarray(x) for x in im]); al = np.clip(pm[..., 3], 0, 255)
    rgb = np.clip(pm[..., :3] / np.maximum(al / 255, 1e-3)[..., None], 0, 255)
    pr = [np.asarray(Image.fromarray(((l == k) & (a > .4)).astype(np.float32)).resize((w, h), Image.BOX)) for k in range(10)]
    lb = np.argmax(np.dstack([pr[0] + 1e-3] + pr[1:]), 2); lb[al < 8] = 0
    ox, oy = int(round(CW / 2 - cx * s)), int(round(BASE - 730 * s))
    A = np.zeros((CH, CW, 4)); B = np.zeros((CH, CW), np.uint8)
    y0, x0 = max(0, -oy), max(0, -ox); y1, x1 = min(h, CH - oy), min(w, CW - ox)
    A[y0 + oy:y1 + oy, x0 + ox:x1 + ox] = np.dstack([rgb, al])[y0:y1, x0:x1]; B[y0 + oy:y1 + oy, x0 + ox:x1 + ox] = lb[y0:y1, x0:x1]
    return A, B

CX = [252, 250, 244, 256, 252, 252, 256, 258]   # 每格的身體中線
# 走路：兩腳收在身體下面，一前一後沿著面對的方向邁步（擁有者 12-29：斜方向不能像左右開合）
# 每個方向：往前一步在畫面上的位移、靠近鏡頭那條腿在畫面左(0)或右(1)、她的左腳是不是靠近鏡頭那條
WALK = {0: ((0, 9), 0, False), 1: ((36, 8), 0, False), 7: ((-36, 8), 1, True),
        3: ((36, -8), 1, False), 5: ((-36, -8), 0, True), 4: ((0, -9), 0, True)}

def skin(p, y1=548):
    """手臂和手（不含臉和腿）。"""
    ys = np.indices(p.shape[:2])[0]; lum = p @ [.299, .587, .114]
    m = (p.max(2) - p.min(2) > 24) & (lum > 95) & (p[..., 0] > p[..., 2] + 16) & (ys > 318) & (ys < 640)
    L, k = nd.label(nd.binary_opening(m, W8)); ok = np.zeros(k + 1, bool)
    for q, b in enumerate(nd.find_objects(L), 1): ok[q] = b[0].stop < y1 and (L[b] == q).sum() > 60
    return ok[L]

def tone(p, name):
    """用顏色找出新畫的衣服（藍＝下身、青＝咖啡圍裙、粉紅＝烘焙圍裙），連同外圈描線。"""
    ys = np.indices(p.shape[:2])[0]; r, g, b = p[..., 0], p[..., 1], p[..., 2]; lum = p @ [.299, .587, .114]
    if name == '藍': m = (b - r > 22) & (b - g > 8) & (ys > 405) & (ys < 590) & (lum < 200)
    elif name == '青': m = (g - r > 18) & (b - r > 18) & (ys > 300) & (ys < 590) & (lum < 215)
    else: m = (r - g > 34) & (b - g > 4) & (ys > 300) & (ys < 590)
    m = nd.binary_opening(m, np.ones((2, 2))); L, k = nd.label(m, W8); m = (nd.sum(m, L, range(k + 1)) > 40)[L] & (L > 0)
    if name != '藍':      # 圍裙的描線收細：換淺色裙子時，旁邊的黑布才不會跟著跑出來
        body = nd.binary_closing(m, W8) & ((lum > 60) | nd.binary_erosion(nd.binary_closing(m, np.ones((5, 5))), W8, iterations=3))
        return m, body | m | (nd.binary_dilation(m, W8, iterations=2) & (lum < 78) & nd.binary_dilation(nd.binary_opening(m, W8, iterations=2), W8, iterations=4))
    m = nd.binary_closing(m, W8, iterations=2)
    return m, m | (nd.binary_dilation(m, W8, iterations=3) & (lum < 78))

def near(m, *arr):
    ix = nd.distance_transform_edt(~m, return_distances=False, return_indices=True)
    return [a[ix[0], ix[1]] for a in arr]

def grow(m, p, n=3): return m | (nd.binary_dilation(m, W8, iterations=n) & (p @ [.299, .587, .114] < 95))

def charcoal(p, m):
    """藍色下身改成跟窄裙一樣的炭黑色，摺線保留。"""
    lum = p @ [.299, .587, .114]; q = np.clip(8 + 46 * (lum / 112) ** 1.25, 8, 96)
    w = nd.gaussian_filter(m * 1., .6)[..., None]
    return p * (1 - w) + np.dstack([q * 1.0, q * .95, q * 1.03]) * w

BOT, TOP, SHOE, ACC = ['窄裙', '百褶裙', '熱褲'], ['長袖', '短袖'], ['高跟鞋', '布鞋'], ['咖啡', '烘焙']
def parts2(p, fg, i):
    """短髮的身體：沒有長髮蓋住，頭髮在上、下身在下，照高度分就行。"""
    lum = p @ [.299, .587, .114]; sat = p.max(2) - p.min(2); ys, xs = np.indices(lum.shape)
    skin_ = fg & (sat > 24) & (lum > 120) & (p[..., 0] > p[..., 2] + 20); dark = fg & (lum < 135) & (sat < 40) & ~skin_
    out = np.zeros(lum.shape, np.uint8)
    for z, zone in ((1, ys < 345), (4, (ys > 405) & (ys < 575))):
        d = dark & zone; t = nd.binary_opening(d, np.ones((5, 5))); L, k = nd.label(t); t = (nd.sum(t, L, range(k + 1)) > (60 if z == 1 else 900))[L] & (L > 0)
        out[d & nd.binary_dilation(t, W8, iterations=4)] = z
    if i == 2: out[(out == 1) & (ys > 252) & (xs > 303)] = 0
    if i == 6: out[(out == 1) & (ys > 252) & (xs < 196)] = 0
    for x0, x1 in EYES[i]: out[253:286, x0:x1] = 0
    sh = fg & (sat < 30) & (lum > 95) & (ys > 312) & (ys < 505) & ~skin_ & (out == 0) & (nd.gaussian_filter(p[..., 0] - p[..., 2], 1.2) < 9)
    L, k = nd.label(sh, W8); sh = (nd.sum(sh, L, range(k + 1)) > 60)[L] & (L > 0); out[sh] = 3
    shoe = fg & (ys > 640) & (sat < 34) & ~skin_; out[shoe] = 2
    return out

NECK = 326       # 這條線以上是頭（含領子上緣），跟著髮型換；以下是身體
def tint(p, m, rgb, g=.85):
    """把鮮豔的標記色換成預設顏色，明暗和描線保留。"""
    lum = p @ [.299, .587, .114]; q = nd.binary_erosion(m, W8, iterations=2); L = lum / np.percentile(lum[q if q.sum() > 50 else m], 60)
    lo = np.clip(L, 0, 1) ** g; hi = np.clip((L - 1) * .8, 0, .5); lo = np.where(L < .45, lo * np.clip(L / .45, .45, 1), lo)
    return (np.array(rgb, float) * lo[..., None]) * (1 - hi[..., None]) + 255 * hi[..., None]

def extra(i):
    """髮型（連頭）和帽子、口罩、圍巾、眼鏡。"""
    got = []
    def put(name, layer): got.append((name, 0, 1) + cellimg(*layer, CX[i]))
    z = np.s_[(i // 4) * 750:(i // 4) * 750 + 750, (i % 4) * 500:(i % 4) * 500 + 500]
    o, B = SRC[z].copy(), BOB[0][z].copy(); ys, xs = np.indices(o.shape[:2]); bg0 = ground(o, i); lumB = B @ [.299, .587, .114]
    bgB = ground2(B, o, bg0, i)
    for n, src in HAIR.items():
        q = src[z]; bgH = ground2(q, o, bg0, i); lq = q @ [.299, .587, .114]      # 頭和馬尾之間圍起來的背景
        gq = nd.maximum_filter(lq, 3) - nd.minimum_filter(lq, 3); light = (lq > 200) & (q.max(2) - q.min(2) < 18) & (gq < 24) & (ys < NECK + 6)
        sure = bgB & (nd.gaussian_filter(np.abs(q - B).max(2), 1) < 14); seed = nd.binary_opening(light & (ys < 305), W8); L, k = nd.label(seed); seed = (nd.sum(seed, L, range(k + 1)) > 220)[L] & (L > 0)
        bgH |= nd.binary_propagation(nd.binary_opening(sure, W8) | seed, mask=sure | light)
        p, fg, al = cut(q.copy(), i, bgH); lum = p @ [.299, .587, .114]; lab = parts2(p, fg, i)
        diff = nd.gaussian_filter(np.abs(src[z] - B).max(2), 1)
        d = fg & (lum < 120) & (p.max(2) - p.min(2) < 40) & (ys >= 345) & (ys < 480) & (diff > 7)       # 垂到身上的馬尾
        t = nd.binary_opening(nd.binary_closing(d, W8), np.ones((3, 3))) | (lab == 1); L, k = nd.label(t, W8)
        keep = np.unique(L[(lab == 1) & (ys < 344)]); t = np.isin(L, keep[keep > 0]) & (L > 0); tail = t & (ys >= NECK - 4)
        disk = np.hypot(*np.mgrid[-2:3, -2:3]) < 2.3; low = ys >= NECK - 4
        big = nd.binary_opening(t, disk); t = np.where(low, nd.binary_dilation(big, W8, iterations=3) & t, t)      # 去掉黏在髮絲旁的上衣描線
        bodyline = nd.maximum_filter(lumB, 9) > 150; q = src[z]; lq = nd.gaussian_filter(q @ [.299, .587, .114], .5); ref = nd.percentile_filter(lumB, 60, 5)
        core = nd.binary_erosion(t, W8, iterations=2) & (lq < 95); hc = near(core, q)[0]
        mat = np.clip((ref - 40 - lq) / np.maximum(ref - 40 - 78, 20), 0, 1) * nd.binary_dilation(t, W8, iterations=2)      # 照原圖明暗算柔邊，不用硬邊的遮罩
        mat = np.where(ref > 135, np.maximum(mat, nd.binary_erosion(t, W8, iterations=2)), np.clip((nd.gaussian_filter(t * 1., 1) - .5) * 1.8 + .5, 0, 1))
        line = nd.binary_dilation(lumB < 140, W8) & ~nd.binary_dilation(big, W8, iterations=1) & (lumB > 60) | (nd.minimum_filter(lumB, 5) < 110) & ~nd.binary_dilation(big, W8, iterations=1) & bodyline
        mat = np.where(line, 0, mat)      # 上衣自己的描線不算頭髮
        w = np.clip((ys - (NECK - 4)) / 4., 0, 1) * (nd.binary_dilation(t, W8, iterations=3) | (ys >= NECK)); a = al * (1 - w) + mat * w
        lab[(mat > .05) & (ys >= NECK)] = 1; lab[(ys >= NECK) & (mat <= .05)] = 0
        col = np.where(((mat < .9) & ((ys >= NECK) | (ys >= NECK - 2) & t))[..., None], hc, np.where((ys >= NECK - 2)[..., None], q, p))
        if i in (6, 7):
            e = fg & (ys > 245) & (ys < 292) & (p[..., 0] - p[..., 1] > 8) & (p[..., 2] - p[..., 1] > 2) & (lum < 175); w = nd.gaussian_filter(e * 1., .7)[..., None]
            br = p.copy(); br[..., 1] = p[..., 1] * 1.02 + 3; br[..., 2] = np.minimum(p[..., 2], p[..., 1] * .98); col = col * (1 - w) + br * w
        for x0, x1 in EYES[i]: lab[253:286, x0:x1] = 0
        L, k = nd.label(a > .3, W8); a = a * ((nd.sum(a > .3, L, range(k + 1)) > 400)[L] | (a <= .3)); a = a * nd.binary_dilation(a > .3, W8, iterations=2)
        put('髮-' + n, (col, a, lab))
    fO = cut(o.copy(), i, bg0)[1]
    def item(name, src, hue, rgb, idn, zone, g=.85, tight=False):
        q = src[z].copy(); r, gr, b = q[..., 0], q[..., 1], q[..., 2]; lum = q @ [.299, .587, .114]
        m = {'藍': (b - r > 45) & (b - gr > 25), '綠': (gr - r > 40) & (gr - b > 40)}[hue] & zone
        L, k = nd.label(m, W8); m = (nd.sum(m, L, range(k + 1)) > 12)[L] & (L > 0)
        if not m.any(): put(name, (q, m * 1., m.astype(np.uint8))); return m
        f = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 6), W8, iterations=2)[6:-6, 6:-6]); L, k = nd.label(f & ~m); big = nd.sum(f & ~m, L, range(k + 1)) > (900 if hue == '藍' else 60)
        hole = big[L] & (L > 0); f &= ~hole if hue == '綠' else True
        out_ = nd.binary_dilation(f, W8, iterations=3) & (lum < 110) & ~fO & zone; f = f | out_ | (nd.binary_dilation(f, W8, iterations=1) & (lum < 120))
        c = tint(q, m, rgb, g); lb = np.where(f, idn, 0)
        if hue == '藍':
            h_ = nd.binary_dilation(nd.binary_opening(hole & (lum < 85), np.ones((5, 5))), W8, iterations=1) & hole      # 帽子後面的洞看得到頭髮
            c[h_] = q[h_]; lb[h_] = 1
        a = np.clip((nd.gaussian_filter(f * 1., .8) - .5) * 1.8 + .5, 0, 1); c = near(f, c)[0]
        put(name, (c, a, lb.astype(np.uint8))); return f
    up, face, neck = ys < 330, (ys > 225) & (ys < 335), (ys > 270) & (ys < 470)
    for n, src, rgb in (('鴨舌帽', CAP, (60, 207, 211)), ('烘焙帽', BERET, (250, 247, 242))):
        f = item('帽-' + n, src, '藍', rgb, 6, up)
        top = np.array([ys[:, x][f[:, x]].min() if f[:, x].any() else -1 for x in range(500)]); cutm = (ys < top + 4) & (top >= 0) & (i in (0, 4))     # 帽子上方不能有頭髮冒出來
        put('蓋-' + n, (np.zeros_like(o), cutm * 1., cutm * 0))
    item('口罩', CAP, '綠', (246, 246, 248), 7, face, .5)
    item('圍巾-長直髮', BERET, '綠', (245, 184, 201), 8, neck)
    for n, src in SCARF.items(): item('圍巾-' + n, src, '綠', (245, 184, 201), 8, neck)
    q = BERET[z]; k_ = np.minimum(q[..., 0], q[..., 2]) - q[..., 1]; core = (k_ > 45) & (ys > 215) & (ys < 310); L, k = nd.label(core, W8); core = (nd.sum(core, L, range(k + 1)) > 10)[L] & (L > 0)
    a = np.clip((nd.gaussian_filter(k_, .4) - 14) / 60, 0, 1) * nd.binary_dilation(core, W8, iterations=2)
    put('眼鏡', (np.full_like(o, 1.) * (43, 42, 46), a, np.where(a > .2, 9, 0).astype(np.uint8)))
    return i, got

def one(job):
    """一個方向的全部零件（bob＝短髮那組圖做的身體，給短髮、馬尾用）。"""
    if job[1] == '配': return extra(job[0])
    i, bob = job[0], job[1] == '短'
    got = []
    def put(name, i, r, layer, rows):
        if bob:
            c, a, lb = layer; h = nd.binary_dilation((lb == 1) & (ys < 350), W8, iterations=2) & (lb != 3) if name[0] == '身' else np.zeros_like(fg0)
            layer = (c, np.where((ys < NECK - 6) | h | (fg0 & (ys < 352) if name[0] == '圍' else False), 0, a), np.where(lb == 1, 0, lb))
            if name[0] == '身': L, k = nd.label(layer[1] > .02, W8); layer = (c, layer[1] * (nd.sum(layer[1], L, range(k + 1)) > 300)[L], layer[2])
            name = name.replace('-', '短-', 1)
        got.append((name, r, rows) + cellimg(*layer, CX[i]))
    z = np.s_[(i // 4) * 750:(i // 4) * 750 + 750, (i % 4) * 500:(i % 4) * 500 + 500]
    o, sh, pl, cof, bak = [a[z].copy() for a in (SRC, SHORT, PLEAT, COFFEE, BAKE)]; parts_ = parts
    ys, xs = np.indices(o.shape[:2]); bg0 = ground(o, i)
    if bob:
        O = o; o, sh, pl, cof, bak = [a[z].copy() for a in BOB]; bg0 = ground2(o, O, bg0, i); parts_ = parts2
    po, fo, so = cut(o, i, bg0); lo = parts_(po, fo, i); fg0 = lo == 1
    if i == 4 and not bob:       # Gemini 在背面留了長袖口，改成手臂的膚色
        l_ = sh @ [.299, .587, .114]; cuff = (l_ > 120) & (sh.max(2) - sh.min(2) < 34) & ~nd.binary_dilation(ground2(sh, o, bg0, i), W8) & (ys > 330) & (ys < 494) & (((xs > 126) & (xs < 190)) | ((xs > 315) & (xs < 378)))
        full = nd.binary_closing(cuff, np.ones((9, 9))) & ~((lo == 1) & ~nd.binary_dilation(cuff, W8, iterations=2)) & ~((lo == 1) & nd.binary_opening(lo == 1, np.ones((4, 4))))
        l_ = np.where(cuff & ~nd.binary_dilation(~cuff & full, W8, iterations=1), l_, 222); cuff = full
        w = nd.gaussian_filter(cuff * 1., .7)[..., None]; k_ = np.clip(nd.gaussian_filter(l_, 2) / 235, 0, 1)[..., None] ** .8
        sh = sh * (1 - w) + np.array([252., 216., 200.]) * k_ * w
    legO, LO, hemO = legs(po, fo, lo, i); assert bob or len(LO) == (1 if i in (2, 6) else 2), (i, len(LO))
    ps, fs, ss = cut(sh, i, ground2(sh, o, bg0, i, True)); ls = parts_(ps, fs, i)
    if not bob: _, LS, _ = legs(ps, fs, ls, i, hemO); assert len(LS) == len(LO), (i, len(LS))
    blueS, blueS2 = tone(sh, '藍'); blueP, blueP2 = tone(pl, '藍')
    if not bob: LO = thigh(LO, ps, fs, blueS, i); LS = thigh(LS, ps, fs, blueS, i)
    # 每件下身：來源圖、範圍（含描線）
    botm = {'窄裙': (o, nd.binary_dilation(lo == 4, W8, iterations=1) & (ys > 425)), '百褶裙': (pl, blueP2), '熱褲': (sh, blueS2)}
    armO = skin(o) | (lo == 3); armS = skin(sh) | (ls == 3); armsrc = {'長袖': grow(armO, o), '短袖': grow(armS, sh, 2)}
    hems = {}
    for b in BOT:
        q, mb = botm[b]
        for t in TOP:
            T, own, arm = (o, '窄裙', armsrc[t]) if t == '長袖' else (sh, '熱褲', armsrc[t])
            armB = armsrc['短袖' if b == '熱褲' else '長袖']
            p = T.copy(); m = mb.copy()
            if b != own:
                mt = botm[own][1] & ~arm
                gap = armB & ~arm & (mt | (nd.binary_dilation(mb, W8, iterations=2) & (ys > 430)))       # 袖子變細後露出來的下身，用旁邊的布補
                src = mb & ~nd.binary_dilation(armB, W8, iterations=2)
                fill = near(src, q)[0]; qq = np.where((nd.binary_dilation(armB, W8, iterations=2) & nd.binary_dilation(mt, W8, iterations=1) & ~arm)[..., None], fill, q)
                m = ((mb | gap) & ~arm); keep = (mt | m) & ~arm
                w = nd.gaussian_filter(keep * 1., .5)[..., None]; p = p * (1 - w) + qq * w
            else: m = mb & (~arm if b != '窄裙' else True)
            bg = bg0 if (b, t) == ('窄裙', '長袖') else ground2(p, o, bg0, i, t == '短袖')
            p, fg, soft = cut(p, i, bg); lab = parts_(p, fg, i)
            if (b, t) != ('窄裙', '長袖'):
                if b == '窄裙': m = m & (nd.binary_dilation(lo == 4, W8, iterations=1) | (lab == 4))
                thick = nd.binary_dilation(nd.binary_opening((lab == 4) & ~m, np.ones((3, 3))), W8) ; was = lab == 4
                lab[was & ~m] = np.where(thick, 1, 0)[was & ~m]; lab[m & fg] = 4
                if b != '窄裙': p = charcoal(p, m & fg)
                l_ = p @ [.299, .587, .114]; left = (p[..., 2] - p[..., 0] > 8) & (p[..., 2] - p[..., 1] > 3) & (ys > 400) & (ys < 600) & (l_ < 150) & nd.binary_dilation(m | botm[own][1], W8, iterations=4)
                p[left] = (l_[..., None] * .55 * np.array([1, .96, 1.02]))[left]      # 剩下的藍色邊
            if b != '窄裙':      # 下襬抹平，去掉腿的描線留下的小尖角
                core = (blueP if b == '百褶裙' else blueS) & m; cc = np.where(core.any(0))[0]; lw = np.array([ys[:, x][core[:, x]].max() for x in cc]).astype(float)
                ok = lw > (535 if b == '百褶裙' else 480); hs = np.interp(np.arange(500), cc[ok], nd.gaussian_filter1d(nd.median_filter(lw[ok], 9, mode='nearest'), 1.2)) + 2
                over_ = (lab == 4) & (ys > hs) & (ys > 480); lab[over_] = 0; trim = over_ | ((ys > hs) & (ys < hs + 8) & nd.binary_dilation(m, W8, iterations=2) & (lab != 1))
                rim = (lab == 4) & (ys > hs - 2.2) & (ys > 480); p[rim] = (22, 20, 23)
            else: trim = np.zeros_like(fg)
            # 腿以外的身體
            sk = lab == 4; low = np.array([ys[:, x][sk[:, x]].max() if sk[:, x].any() else 0 for x in range(500)])
            cols = np.where(low > (540 if b != '熱褲' else 490))[0]; hem = np.interp(np.arange(500), cols, low[cols]) if b != '窄裙' else hemO.copy()
            handy = nd.binary_dilation(skin(p), W8, iterations=3)
            leg = fg & (ys > hem + 1) & (ys > (545 if b != '熱褲' else 490)) & (lab != 1) & ~handy
            body = fg & ~leg & (ys < 600) & ~(trim & ~handy); q_, k = nd.label(body, W8); body = q_ == nd.sum(body, q_, range(k + 1)).argmax()
            if b == '窄裙':      # 腿收進來後，兩側開衩會剩細條：把開衩補成裙子、裙襬抹平
                sk = (lab == 4) & (ys > 470); full = nd.binary_closing(np.pad(sk, 20), np.ones((3, 27)))[20:-20, 20:-20] & (ys > 505)
                cols = np.where(full.any(0))[0]; low = np.array([ys[:, x][full[:, x]].max() for x in cols]).astype(float)
                hm = np.interp(np.arange(500), cols, nd.gaussian_filter1d(nd.median_filter(low, 41, mode='nearest'), 6)) - 1
                L_, k = nd.label(skin(p)); hand = nd.binary_dilation((nd.sum(L_ > 0, L_, range(k + 1)) > 500)[L_] & (L_ > 0), W8, iterations=4)
                full &= (ys <= hm) & ~hand; hole = full & (lab != 4) & ~((lab == 0) & (ys < hm - 48)) & ~((lab == 1) & (p[..., 0] - p[..., 2] < 14))
                l_ = p @ [.299, .587, .114]; white = fg & (l_ > 105) & (p.max(2) - p.min(2) < 34) & (ys > 440) & (ys < 552); L_, k = nd.label(white, W8)
                cuff_ = np.isin(L_, np.unique(L_[nd.binary_dilation(hand, W8, iterations=3) & white])) & (L_ > 0); cuff_ = nd.binary_dilation(cuff_, W8, iterations=4)      # 袖口不是開衩
                hole &= ~cuff_; full &= ~cuff_
                hole = nd.binary_dilation(hole & (p[..., 0] - p[..., 2] > 14), W8, iterations=3) & full & ((lab != 1) | (p[..., 0] - p[..., 2] > 9)) | hole
                k_ = nd.binary_erosion(sk, W8, iterations=3) * 1.; ink = [nd.gaussian_filter(p[..., c] * k_, 6) / np.maximum(nd.gaussian_filter(k_, 6), 1e-3) for c in range(3)]
                p[hole] = np.dstack(ink)[hole]; lab[hole] = 4; soft[hole] = 1
                body = (body | hole) & ((ys <= hm) | (lab == 1))
                solid = nd.binary_opening((body & (lab == 4)) & (ys > 440), np.ones((13, 13)))      # 開衩外側的細條
                if i == 0: body &= ~((ys > 525) & (xs > 165) & (xs < 340) & ~nd.binary_dilation(solid, W8, iterations=2))
                r_b = p[..., 0] - p[..., 2]; area = cv_poly(SKIRT[i]); bit = body & ~nd.binary_erosion(hand, W8, iterations=3) & ((r_b > 14) | (p @ [.299, .587, .114] > 95)) & (ys > hm - 80) & (ys <= hm) & area & (lab != 1)
                bit = nd.binary_dilation(bit, W8, iterations=2) & body & ~nd.binary_erosion(hand, W8, iterations=3) & area & (ys <= hm) & (lab != 1)      # 開衩旁剩下的膚色小塊
                bit &= ~cuff_
                k_ = nd.binary_erosion((lab == 4) & (r_b < 12) & ~bit, W8, iterations=2) * 1.; ink = [nd.gaussian_filter(p[..., c] * k_, 9) / np.maximum(nd.gaussian_filter(k_, 9), 1e-3) for c in range(3)]
                p[bit] = np.dstack(ink)[bit]; lab[bit] = 4
                rim = full & (ys > hm - 2.2) & (lab == 4); p[rim] = (22, 20, 23)
                hem = hm
            if b == '窄裙' and i == 4: body &= ~((ys > 555) & (xs > 238) & (xs < 266) & (lab != 4)) | (ys < 556)
            L_, k = nd.label(skin(p)); hand = nd.binary_dilation((nd.sum(L_ > 0, L_, range(k + 1)) > 500)[L_] & (L_ > 0), W8, iterations=4)
            L_, k = nd.label(skin(p)); far = nd.binary_dilation((nd.sum(L_ > 0, L_, range(k + 1)) > 100)[L_] & (L_ > 0), W8, iterations=6)
            if b != '窄裙': body &= ~(~far & (p[..., 0] - p[..., 2] > 14) & (lab != 1) & ~hand & (ys > hem - 60) & (ys > 470))      # 衣服旁邊剩下的腿描線
            pit = nd.binary_fill_holes(body) & ~body; L_, k = nd.label(pit, W8); pit = (nd.sum(pit, L_, range(k + 1)) < 90)[L_] & (L_ > 0) & (ys > 440)
            keepoff = nd.binary_dilation((lab == 3) | skin(p), W8, iterations=5)      # 白上衣、袖口、手旁邊不補，免得腰線和袖口變髒
            pit = (pit | (body & (p @ [.299, .587, .114] > 110) & (lab == 4))) & ~keepoff & (ys > hem - 75) & (ys > 470)
            L_, k = nd.label(pit, W8); pit &= ~np.isin(L_, np.unique(L_[pit & nd.binary_dilation(skin(p) | (lab == 3), W8, iterations=6)]))      # 碰到手的是指縫，不是破洞
            if pit.any():      # 衣服上的小破洞補滿
                pit = nd.binary_dilation(pit, W8, iterations=2) & (nd.binary_fill_holes(body)) & ~nd.binary_dilation((lab == 3) | skin(p), W8, iterations=2) & (lab != 1)
                k_ = nd.binary_erosion((lab == 4) & body & ~pit, W8) * 1.; ink = [nd.gaussian_filter(p[..., c] * k_, 6) / np.maximum(nd.gaussian_filter(k_, 6), 1e-3) for c in range(3)]
                p[pit] = np.dstack(ink)[pit]; lab[pit] = 4; soft[pit] = 1; body |= pit
            nick = nd.binary_closing(body, W8, iterations=2) & ~body & (ys > 440) & (ys < 560) & nd.binary_dilation(skin(p), W8, iterations=3); L_, k = nd.label(nick, W8)
            nick = (nd.sum(nick, L_, range(k + 1)) < 40)[L_] & (L_ > 0) & (ys < hem - 4)      # 手腕邊緣的小缺口
            nc = near(body, p)[0]; p[nick] = nc[nick]; soft[nick] = 1; fg = fg | nick; body |= nick
            zone = nd.binary_dilation(body, W8, iterations=2) & (soft > 0) & ~(fg & ~body)
            put('身-%s-%s' % (b, t), i, 0, (p, np.where(zone, soft, 0), lab), 1)
            if t == '長袖': 
                g4 = body & (lab == 4); lo4 = np.array([ys[:, x][g4[:, x]].max() if g4[:, x].any() else 0 for x in range(500)]); mx = np.percentile(lo4[lo4 > 480], 70)
                gc = np.where(lo4 > mx - 25)[0]; out_ = (np.arange(500) < gc.min()) | (np.arange(500) > gc.max())
                hems[b] = (np.where(out_, np.maximum(hem, mx), hem), nd.binary_erosion(body, W8), ~out_[None])
    # 圍裙：蓋在衣服上面，但在手臂、手和頭髮後面
    for a, q, c in (('咖啡', cof, '青'), ('烘焙', bak, '粉')):
        core, m0 = tone(q, c); armA = armsrc['長袖']
        if bob: m0 = m0 & ~nd.binary_dilation(lo == 1, W8, iterations=1)
        elif i in (3, 4, 5): m0 = m0 & ~nd.binary_dilation(lo == 1, W8, iterations=1)
        if i in (3, 4, 5) and not bob:      # 長髮蓋住的蝴蝶結只剩碎片，拿掉
            m0 = nd.binary_opening(m0, np.ones((4, 4)))
            m0 &= {3: xs > 276, 4: xs < 0, 5: xs < 236}[i]      # 只留身側的裙片；正背面看不到圍裙
            if not m0.any():
                for t in TOP: put('圍裙-%s-%s' % (a, t), i, 0, (q, m0 * 1., m0.astype(np.uint8)), 1)
                continue
        for t in TOP:
            m = m0.copy(); col = q.copy(); arm = np.zeros_like(m)
            if t == '短袖':
                arm = grow(skin(sh), sh, 2); sl = nd.binary_dilation(lo == 3, W8, iterations=3) & (np.abs(o - sh).max(2) > 22) & (ys > 330) & ~m0 & ~nd.binary_dilation(ls == 3, W8, iterations=3)
                isap, fil = near(~sl & ~(nd.binary_dilation(lo == 3, W8, iterations=2) & ~m0), nd.binary_erosion(m0, W8, iterations=2) | m0, q)
                gap = sl & ~arm & isap & (nd.distance_transform_edt(~m0) < 26) & (ys < 552)
                col[gap] = fil[gap]; m = m | gap
            m &= ~arm; L, k = nd.label(m, W8); m = (nd.sum(m, L, range(k + 1)) > (160 if i in (3, 4, 5) else 60))[L] & (L > 0)
            m = nd.median_filter(m.astype(np.uint8), 3) > 0
            col = near(m, col)[0]
            al = np.clip((nd.gaussian_filter(m * 1., .8) - .5) * 1.8 + .5, 0, 1)
            put('圍裙-%s-%s' % (a, t), i, 0, (col, al, np.where(m, 5, 0).astype(np.uint8)), 1)
    if bob: return i, got
    # 腿和鞋子
    sd = 1 if i == 2 else -1
    for shoe, L, c_, f_, s_ in (('高跟鞋', LO, po, fo, so), ('布鞋', LS, ps, fs, ss)):
        L = [(c, np.where(m & f_ & (ys >= cy + 8), s_, nd.gaussian_filter(m.astype(float), .6)) * nd.binary_dilation(m, W8), lb, cx, cy) for c, m, lb, cx, cy in L]
        for b in BOT:
            hem, inside, gate = hems[b]; show = (ys > hem) | ((ys > hem - 60) & inside) | gate & (ys > hem - 5)      # 腿的上端只能藏在衣服後面，不能從旁邊冒出來
            for r in range(3):
                base = (np.zeros_like(o), np.zeros(xs.shape), np.zeros(xs.shape, np.uint8))
                if len(L) == 1:
                    c, m, lb, cx, cy = L[0]; f = 13 * sd * (1 if r == 1 else -1); cy = cy - 55      # 側面：同一條腿複製成前後兩條，從髖部擺動
                    if r == 0: base = (c, m * show, lb)
                    else:
                        for ang, dim in ((f, (.94, .82, .80)), (-f, (1, 1, 1))):
                            q = warp(c, m, lb, ang, cx, cy, dx=-4 if i == 2 else 1.5, dim=dim); base = over(base, (q[0], q[1] * show, q[2]))
                else:
                    (fx, fy), nr_, near_left = WALK[i]; mid = sum(t[3] for t in L) / 2; feet = []
                    for t in L:
                        sy_, sx_ = np.where((t[2] == 2) & (t[1] > .5)); feet.append((sx_.mean(), sy_.max() - 14))
                    diag = i % 2 == 1; floor = sum(f[1] for f in feet) / 2 - (9 if i == 4 else 0)
                    for j in (1 - nr_, nr_):                       # 遠的先畫
                        side = -1 if j == 0 else 1; nr = j == nr_
                        ahead = 0 if r == 0 else (1 if (r == 1) == (nr == near_left) else -1)
                        lat = 14 if diag else 29; dep = (9 if nr else -9) if diag else 0
                        f2 = (mid + side * lat + ahead * fx, floor + dep + ahead * fy)
                        h2 = (mid + side * (25 if diag else 36) + ahead * fx * .1, L[j][4])
                        q = place(L[j][0], L[j][1], L[j][2], (L[j][3], L[j][4]), feet[j], h2, f2)
                        base = over(base, (q[0], q[1] * show, q[2]))
                put('腿-%s-%s' % (b, shoe), i, r, base, 3)
    return i, got

# 馬尾蓋在腰上的三格：裙頭以下（y 229 起，成品座標）每一束髮尾的形狀，照原圖描的；形狀外的是裙頭，不是頭髮
TAIL = {('髮-雙馬尾', 3): ((92, 192), [[(139, 228), (137.5, 232), (134.5, 241), (128.5, 250), (131, 250), (141, 245.5), (149, 238), (154, 231), (155.5, 228)], [(159.5, 228), (158, 232), (155, 241), (160, 238), (163.5, 232), (165.5, 228)]]),
        ('髮-雙馬尾', 5): ((108, 206), [[(121, 228), (122.5, 232), (127, 238), (131, 242.5), (137.5, 248), (131.5, 240), (128.5, 234), (127, 228)], [(130, 228), (132, 232), (138, 239), (146, 245.3), (155, 249.8), (161.5, 251), (156, 246), (152, 239), (149.5, 232), (148.5, 228)], [(157, 228), (164, 231), (164, 228)]]),
        ('髮-單馬尾', 4): ((80, 205), [[(121, 228), (123, 232), (128, 239), (133, 244), (130.5, 238), (128, 232), (126.7, 228)], [(133.5, 228), (135.5, 232), (139, 237.3), (145, 244.8), (153, 250.5), (160, 252), (155, 247), (151.5, 241), (149, 235), (150, 231), (151, 228)], [(168, 228), (166.5, 232), (163, 237), (157, 242), (153, 244), (157, 237), (160, 232), (161.5, 228)]])}

def tidy(n, a, m, i):
    """最後收尾（直接改一格成品）：手心裡孤立的小黑點、大腿接縫的細小透底。"""
    if n[0] == '身':
        q = a[..., :3].astype(float); warm = (a[..., 3] > 200) & (q @ [.299, .587, .114] > 130) & (q[..., 0] - q[..., 2] > 8) & (m == 0)
        L, k = nd.label(m == 4, W8)
        for j, o in enumerate(nd.find_objects(L)):
            d = L == j + 1
            if d.sum() > 30: continue
            big = nd.binary_dilation(d, W8, iterations=2); ring = nd.binary_dilation(d, W8, iterations=4) & ~big
            if warm[ring].mean() < .75: continue
            a[big, :3] = near(ring & warm, a)[0][big][:, :3]; a[big, 3] = 255; m[big] = 0
    if n[0] == '髮':
        lum = a[..., :3] @ [.299, .587, .114]; bad = (lum > 135) & (m == 1); bad[:166] = False; a[bad, 3] = 0      # 髮絲間夾到的白上衣
        if (n, i) in TAIL:
            from PIL import ImageDraw
            (x0, x1), polys = TAIL[n, i]; k = Image.new('L', (CW * 4, CH * 4))
            for pts in polys: ImageDraw.Draw(k).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
            k = np.array(k.resize((CW, CH), Image.BOX)) / 255.; z = np.s_[229:, x0:x1]; a[..., 3][z] = (255 * k)[z].astype(np.uint8); m[z] = np.where(k[z] > .3, 1, 0)
    if n[0] == '髮':      # 離開頭髮的碎點
        L, k = nd.label(a[..., 3] > 60, W8); keep = (nd.sum(a[..., 3] > 60, L, range(k + 1)) > 60)[L] & (L > 0); a[~nd.binary_dilation(keep, W8, iterations=2), 3] = 0
    if n[0] == '腿':
        s = a[..., 3] > 215; h = nd.binary_fill_holes(s) & ~s; h[:300] = 0; h[336:] = 0; L, k = nd.label(h, W8)
        h = (nd.sum(h, L, range(k + 1)) < 60)[L] & (L > 0)
        if h.any(): a[h, :3] = near(s, a)[0][h][:, :3]; a[h, 3] = 255

def save(t):
    n, A, B = t
    Image.fromarray(A).save(H + '/office/%s.webp' % n, quality=90, method=6)
    Image.fromarray(B * 25).save(H + '/office/%s.png' % n, optimize=True)

if __name__ == '__main__':
    KIND = sys.argv[2] if len(sys.argv) > 2 else '長短配'      # 只重算一部分：長＝長髮、短＝短髮身體、配＝髮型和配件
    os.makedirs(H + '/office', exist_ok=True); out = {}
    with Pool(min(16, os.cpu_count())) as pool:
        for i, got in pool.imap_unordered(one, [(i, k) for k in KIND for i in range(8)]):
            for name, r, rows, A, B in got:
                if name not in out: out[name] = (np.zeros((CH * rows, CW * 8, 4), np.uint8), np.zeros((CH * rows, CW * 8), np.uint8))
                z = np.s_[r * CH:(r + 1) * CH, i * CW:(i + 1) * CW]; out[name][0][z] = np.round(A); out[name][1][z] = B
        for n, (A, B) in out.items():
            for y0 in range(0, A.shape[0], CH):
                for x0 in range(0, CW * 8, CW): tidy(n, A[y0:y0 + CH, x0:x0 + CW], B[y0:y0 + CH, x0:x0 + CW], x0 // CW)
        pool.map(save, [(n, A, B) for n, (A, B) in out.items()])
    if len(sys.argv) > 1 and '長' in KIND:
        def lay(a, b):
            k = b[..., 3:] / 255.; return a * (1 - k) + b[..., :3] * k
        for b in BOT:
            rows = []
            for t, sh_, a in (('長袖', '高跟鞋', None), ('短袖', '布鞋', None), ('長袖', '布鞋', '咖啡'), ('短袖', '高跟鞋', '烘焙')):
                for r in ((0, 1) if a is None else (0,)):
                    g = np.full((CH, CW * 8, 3), (120., 190., 150.)); g = lay(g, out['腿-%s-%s' % (b, sh_)][0][r * CH:(r + 1) * CH]); g = lay(g, out['身-%s-%s' % (b, t)][0])
                    if a: g = lay(g, out['圍裙-%s-%s' % (a, t)][0])
                    rows.append(g)
            Image.fromarray(np.vstack(rows).astype(np.uint8)).save(sys.argv[1] + '/檢查-%s.png' % b)
