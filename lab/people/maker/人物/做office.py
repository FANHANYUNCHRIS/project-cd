"""長髮上班女生：擁有者給的八方向原圖 → 走路圖 office8.webp（8 欄方向 × 3 列 站/左腳/右腳）＋部位圖 office-parts.png。
部位（灰階值＝編號×60）：1 頭髮 2 鞋子 3 襯衫 4 裙子。用法：python -X utf8 做office.py [檢查圖.png]"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__))
SRC = np.asarray(Image.open(H + '/office-原圖.jpg').convert('RGB')).astype(float)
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
CH, CW, BASE = 431, 288, 424   # 輸出每格大小、腳底位置（高度跟店員那張一樣）

def cut(p, i):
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
    return col * np.array(dim), al, l

def over(base, top):
    (c, a, l), (c2, a2, l2) = base, top; k = a2[..., None]
    na = a2 + a * (1 - a2)
    return (c2 * k + c * a[..., None] * (1 - k)) / np.maximum(na, 1e-3)[..., None], na, np.where(a2 > .5, l2, l)

def legs(p, fg, lab, i):
    """腿從裙襬切開；上緣往上補一段藏在裙子裡，轉動時才不會露出縫。"""
    ys, xs = np.indices(fg.shape)
    skirt = lab == 4; low = np.array([ys[:, x][skirt[:, x]].max() if skirt[:, x].any() else 0 for x in range(500)])
    cols = np.where(low > 540)[0]; hem = np.interp(np.arange(500), cols, low[cols])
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

def cellimg(c, a, l, cx):
    s = (BASE - 5) / 592.0; w, h = int(round(500 * s)), int(round(750 * s))
    pm = np.dstack([c * a[..., None], a * 255])
    im = [Image.fromarray(pm[..., k].astype(np.float32)).resize((w, h), Image.LANCZOS) for k in range(4)]
    pm = np.dstack([np.asarray(x) for x in im]); al = np.clip(pm[..., 3], 0, 255)
    rgb = np.clip(pm[..., :3] / np.maximum(al / 255, 1e-3)[..., None], 0, 255)
    pr = [np.asarray(Image.fromarray(((l == k) & (a > .4)).astype(np.float32)).resize((w, h), Image.BOX)) for k in range(5)]
    lb = np.argmax(np.dstack([pr[0] + 1e-3] + pr[1:]), 2); lb[al < 8] = 0
    ox, oy = int(round(CW / 2 - cx * s)), int(round(BASE - 730 * s))
    A = np.zeros((CH, CW, 4)); B = np.zeros((CH, CW), np.uint8)
    y0, x0 = max(0, -oy), max(0, -ox); y1, x1 = min(h, CH - oy), min(w, CW - ox)
    A[y0 + oy:y1 + oy, x0 + ox:x1 + ox] = np.dstack([rgb, al])[y0:y1, x0:x1]; B[y0 + oy:y1 + oy, x0 + ox:x1 + ox] = lb[y0:y1, x0:x1]
    return A, B

sheet = np.zeros((CH * 3, CW * 8, 4), np.uint8); pmap = np.zeros((CH * 3, CW * 8), np.uint8)
CX = [252, 250, 244, 256, 252, 252, 256, 258]   # 每格的身體中線
# 每一格兩步的腿：(角度, 上下伸縮) 依「畫面左邊的腿、右邊的腿」；角度正值＝腳往畫面左
STEP = {0: [((-7, 1), (7, .90)), ((-7, .90), (7, 1))], 4: [((0, .90), (0, 1)), ((0, 1), (0, .90))],
        1: [((7, 1), (-9, 1)), ((-15, .97), (15, 1))], 7: [((9, 1), (-7, 1)), ((-15, 1), (15, .97))],
        3: [((7, 1), (-7, 1)), ((-15, 1), (14, .97))], 5: [((7, 1), (-7, 1)), ((-14, .97), (15, 1))]}
FRONT = {1: 0, 7: 1, 3: 1, 5: 0, 0: 0, 4: 0}      # 靠近鏡頭的那條腿後畫
for i in range(8):
    p = SRC[(i // 4) * 750:(i // 4) * 750 + 750, (i % 4) * 500:(i % 4) * 500 + 500].copy()
    p, fg, soft = cut(p, i); lab = parts(p, fg, i)
    leg, L, hem = legs(p, fg, lab, i); assert len(L) == (1 if i in (2, 6) else 2), (i, len(L))
    ys, xs = np.indices(fg.shape)
    body = fg & ~leg; q, k = nd.label(body); body = q == nd.sum(body, q, range(k + 1)).argmax()
    if i == 4: body &= ~((ys > 555) & (xs > 238) & (xs < 266) & (lab != 4)) | (ys < 556)
    def al(m, cut_=None):            # 外緣用原本的半透明，切開的地方照切
        z = nd.binary_dilation(m, W8, iterations=2) & (soft > 0) & ~(cut_ if cut_ is not None else np.zeros_like(m))
        return np.where(z, soft, 0)
    for j, (c, m, lb, cx, cy) in enumerate(L):
        L[j] = (c, np.where(m & fg, soft, nd.gaussian_filter(m.astype(float), .6)) * nd.binary_dilation(m, W8), lb, cx, cy)
    sd = 1 if i == 2 else -1
    for r in range(3):
        base = (np.zeros_like(p), np.zeros(fg.shape), np.zeros(fg.shape, np.uint8))
        if r == 0: base = (p, al(fg if i != 4 else (body | leg), fg & ~(body | leg) if i == 4 else None), lab)
        else:
            if len(L) == 1:
                c, m, lb, cx, cy = L[0]; f = 19 * sd * (1 if r == 1 else -1)   # 側面：同一條腿複製成前後兩條
                todo = [(c, m, lb, cx, cy, f, 1, (.94, .82, .80)), (c, m, lb, cx, cy, -f, 1, (1, 1, 1))]
            else:
                st = STEP[i][r - 1]; order = [1 - FRONT[i], FRONT[i]]
                todo = [(*L[j], st[j][0], st[j][1], (1, 1, 1)) for j in order]
            for c, m, lb, cx, cy, ang, sy, dim in todo:
                q = warp(c, m, lb, ang, cx, cy, sy=sy, dim=dim)
                base = over(base, (q[0], q[1] * (ys > hem - 3), q[2]))
            base = over(base, (p, al(body, fg & ~body), lab))
        A, B = cellimg(*base, CX[i])
        sheet[r * CH:(r + 1) * CH, i * CW:(i + 1) * CW] = np.round(A); pmap[r * CH:(r + 1) * CH, i * CW:(i + 1) * CW] = B
Image.fromarray(sheet).save(H + '/office8.webp', quality=92, method=6)
Image.fromarray(pmap * 60).save(H + '/office-parts.png', optimize=True)
if len(sys.argv) > 1 and sys.argv[1] != '-v':
    a = sheet[..., 3:] / 255.; g = sheet[..., :3] * a + np.array([120, 190, 150]) * (1 - a)
    col = np.array([[0, 0, 0], [0, 255, 0], [0, 120, 255], [255, 230, 0], [255, 0, 220]])
    v = np.where(pmap[..., None] > 0, g * .4 + col[pmap] * .6, g)
    Image.fromarray(np.vstack([g, v[:CH]]).astype(np.uint8)).save(sys.argv[1])
