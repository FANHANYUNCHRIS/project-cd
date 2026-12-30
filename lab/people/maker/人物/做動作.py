"""「端東西」的零件。Gemini Pro 照同一張原圖改的四張標記圖（黃＝袖子、桃紅＝托盤、膚色＝手）：
  原圖/端L、端S＝端托盤（長袖、短袖）　原圖/臂L、臂S＝原本站姿、只把袖子塗黃，用來知道舊手臂在哪裡
手臂單獨一層，所以全部上衣共用；上衣和圍裙各存一份「去掉手臂」的：
  盤後-袖（背面三個方向的托盤，墊在身體後面）→ … → 身-上衣-袖 → 身圍-圍裙-袖 → 臂-端-袖 → 頭髮 → … → 盤前-袖（托盤、咖啡、蛋糕、手）
用法：python -X utf8 做動作.py"""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import 做衣櫃 as M
from 做衣櫃 import *
CW8 = CW * 8; BACK = (3, 4, 5)
def up(m, i):      # 原圖格的遮罩 → 成品格
    a, _ = out(np.zeros((864, 576, 3)), m.astype(float), np.zeros((864, 576), np.uint8), CX[i]); return a[..., 3] / 255.
def yellow(p, fg):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]; mx = np.maximum(p.max(2), 1); return fg & (r - b > 62) & (g - b > 42) & ((mx - p.min(2)) / mx > .45) & (r - g < 75) & (YS > 290 * K) & (YS < 520 * K)
def pink(p):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]; return (r - g > 48) & (b - g > 9) & (YS > 300 * K) & (YS < 520 * K)
def skin(p, fg, i):      # 手（和短袖的手臂）：高度在領口以下、裙襬以上
    s = seeds(p, fg) == 9; L, k = nd.label(nd.binary_opening(s, W8)); ok = np.zeros(k + 1, bool)
    for q, b in enumerate(nd.find_objects(L), 1): ok[q] = b[0].start / K > 318 and b[0].stop / K < 520 and (L[b] == q).sum() > 25
    return nd.binary_dilation(ok[L], W8, iterations=1) & s & (YS < 505 * K) & ~nd.binary_dilation(keep(pink(p), 60), W8, iterations=2)
def fgof(n, i):
    p = cell(n, i); bg = back(p, i); ye = yellow(p, np.ones(bg.shape, bool)); mk = nd.binary_dilation(pink(p) | keep(ye, 60), W8, iterations=45 if n[0] != '做' else 200); hand = (p[..., 0] - p[..., 2] > 20) & (p[..., 0] > 205) & mk & (YS > 318 * K) & (YS < 520 * K); hand = nd.binary_closing(nd.binary_opening(hand, W8), W8, iterations=2); fg = ~bg | pink(p) | ye | hand      # 手的亮面顏色淺，去背會誤刪
    L, k = nd.label(fg, W8); fg = L == nd.sum(fg, L, range(k + 1)).argmax(); return p, fg
def ringed(m, p, fg, n=4): return m | (nd.binary_dilation(m, W8, iterations=n) & ink(p, fg))
TRAY = (205, 208, 214)
def one(t):
    i, sl = t; X = 'L' if sl == '長袖' else 'S'; p, fg = fgof('端' + X, i); ye = yellow(p, fg); ye = keep(nd.binary_opening(ye, W8) | ye, 60); pk = keep(nd.binary_closing(pink(p), W8, iterations=2), 60); sk = skin(p, fg, i) & ~pk & ~ye
    sk &= nd.binary_dilation(pk | ye, W8, iterations=60)
    ex = {}; al = soft(fg, .8); dark = ink(p, fg)
    # 手臂＋手
    c = paint(p, ye, WHITE); arm = ye | sk; c, a, m = layer(c, al, arm, dark & ~nd.binary_dilation(pk, W8, iterations=1) | dark & nd.binary_dilation(arm, W8, iterations=2)); lb = near(arm, np.where(ye, 3, 0))[0] * m
    hand = nd.binary_dilation(sk, W8, iterations=5) & m & (nd.distance_transform_edt(~pk) < 26) if i not in BACK else np.zeros_like(m)
    ex['臂-端-' + sl] = (c, a, lb.astype(np.uint8))
    # 托盤：桃紅改成亮灰的鋼托盤
    tr = ringed(pk, p, fg, 4); ct = near(pk | (tr & dark), paint(p, pk, TRAY, .8))[0] if pk.sum() > 80 and i != 4 else p; tr = tr & (i != 4)
    if i in (2, 6):      # 側面的托盤會超出格子：從靠身體那端往內縮窄，手不動
        xs = np.where(tr)[1]; x0, x1 = (xs.min(), xs.max()) if i == 2 else (xs.max(), xs.min()); lim = CX[i] * K + (1 if i == 2 else -1) * (CW / 2 - 7) / Z; q = min(1, (lim - x0) / (x1 - x0)); print('托盤', i, sl, x0, x1, round(lim), round(q, 2))
        gx = np.clip(np.round(x0 + (np.arange(576) - x0) / q).astype(int), 0, 575); full = nd.binary_closing(tr | hand & (nd.distance_transform_edt(~tr) < 14), W8, iterations=6); ct = near(tr & ~hand, ct)[0]; tr = full[:, gx]; ct = ct[:, gx]; pk = pk[:, gx]
    if i in BACK:      # 被身體擋住的那半邊補成完整的橢圓
        ys, xs = np.where(tr); info = None
        if len(ys) > 80: info = (xs.max() if i == 3 else xs.min(), (ys.min() + ys.max()) / 2)
    else:
        ys, xs = np.where(tr); info = (xs.min(), xs.max(), ys.min(), ys.max(), q if i in (2, 6) else 1)
    top = tr | hand; gy = ct @ LUM; ct = np.where((pk | tr)[..., None], np.clip(gy[..., None] * np.array([.985, .995, 1.02]), 0, 255), ct); cc = np.where(hand[..., None], c, ct); ta = soft(top, .8)
    ex['盤-' + sl] = (cc, ta, np.zeros((864, 576), np.uint8)); ex['手'] = hand * a
    # 舊手臂的位置
    q, f2 = fgof('臂' + X, i); y2 = yellow(q, f2); s2 = skin(q, f2, i); old = nd.binary_dilation(nd.binary_closing(y2 | s2, W8, iterations=3), W8, iterations=1); old = ringed(old, q, f2, 5)
    green = part('端' + X, i, 3, 9) & ~arm      # 端盤圖裡看得到的身體
    return i, sl, {k: out(*v, CX[i]) for k, v in ex.items() if k != '手'}, up(ex['手'], i), up(old, i), out(paint(p, green, WHITE), green * 1., np.full((864, 576), 3, np.uint8), CX[i])[0], up(green, i), info

def work_one(t):
    """「做事」的手臂（原圖/做L、做S）：沒有托盤，手依袖子附近的膚色找。"""
    i, sl = t; p, fg = fgof('做' + ('L' if sl == '長袖' else 'S'), i); ye = yellow(p, fg); ye = keep(nd.binary_opening(ye, W8) | ye, 60)
    sk = skin(p, fg, i) & nd.binary_dilation(ye, W8, iterations=60 if sl == '長袖' else 230) & ~ye; arm = ye | sk; c, a, m = layer(paint(p, ye, WHITE), soft(fg, .8), arm, ink(p, fg) & nd.binary_dilation(arm, W8, iterations=2))
    return (i, sl) + tuple(out(c, a, (near(arm, np.where(ye, 3, 0))[0] * m).astype(np.uint8), CX[i]))

def put(name, A, B): Image.fromarray(A).save(OUT + name + '.webp', quality=92, method=4); Image.fromarray(B).save(OUT + name + '.png', optimize=True)
def cellxy(x, y, i): return CW / 2 + (x - CX[i] * K) * Z, BASE + (y - 730 * K) * Z
def body(t):
    """上衣／圍裙去掉舊手臂，露出來的地方用端盤圖的身體補，切口補描線。"""
    src, dst, E, G, GA, isap = t; A = np.asarray(Image.open(OUT + src + '.webp').convert('RGBA')).astype(float); B = np.asarray(Image.open(OUT + src + '.png')).copy(); a = A[..., 3] / 255; rgb = A[..., :3]
    cut_ = np.clip(E, 0, 1); a2 = a * (1 - cut_); lost = (cut_ > .3) & (a > .3)
    if not isap:
        old = (B < 30) & (a > .05) & (np.arange(CH)[:, None] > 322); old = nd.binary_dilation(old, iterations=5) & ~((B == 60) & (cut_ < .3) & ~nd.binary_dilation(old, iterations=1)); cut_ = np.maximum(cut_, nd.gaussian_filter(old * 1., .6) * nd.binary_dilation(old)); a2 = a * (1 - cut_); lost = (cut_ > .3) & (a > .3)
        w = np.clip(GA, 0, 1) * (cut_ > .02); w = np.where(lost | (nd.binary_dilation(a2 > .5, iterations=3)), w, 0); rgb = rgb * (1 - w[..., None]) + G[..., :3] * w[..., None]; a2 = np.maximum(a2, w); B = np.where(w > .5, 60, B)
    else:      # 圍裙被舊手蓋住的缺口：順著兩側邊界補平
        for d in range(8):
            z = np.s_[:, d * CW:d * CW + CW]; s = a[z] > .5; e = nd.binary_dilation(cut_[z] > .3, iterations=5)
            if d in BACK or not (e & nd.binary_dilation(s, iterations=6)).any(): continue
            f = nd.binary_closing(np.pad(s, 40), np.ones((45, 21)))[40:-40, 40:-40] & e & ~s; f = nd.binary_opening(f, np.ones((3, 3)))
            if d in (2, 6):      # 側邊是一條直線：上下沒被手擋到的地方連起來
                bx = {}
                for y in np.where(s.any(1))[0]:
                    x = np.where(s[y])[0]; q_ = np.where(np.diff(x) > 2)[0]; bx[y] = (x[q_[-1] + 1] if len(q_) else x[0]) if d == 2 else (x[q_[0]] if len(q_) else x[-1])
                hem = max(bx); v = int(np.median([bx[y] for y in bx if hem - 22 < y < hem - 6])); side_ = []
                for y in [y for y in bx if 392 < y <= hem - 6]:
                    if d == 2 and v < bx[y]: f[y, v:bx[y] + 4] = 1; side_.append((y, v, v + 2))
                    if d == 6 and v > bx[y]: f[y, bx[y] - 3:v + 1] = 1; side_.append((y, v - 1, v + 1))
            r = rgb[z]; good = nd.binary_erosion(s, iterations=4) & (r.max(2) > 95)
            if f.any() and good.any(): fill = nd.gaussian_filter(near(good, r)[0], (2, 2, 0)); w = nd.gaussian_filter(nd.binary_dilation(f, iterations=2) * 1., .8); r = r * (1 - w[..., None]) + fill * w[..., None]; rgb[z] = r; a2[z] = np.maximum(a[z], np.where(f, 1, 0)); B[z] = np.where(f, 100, B[z])
            if d in (2, 6):
                for y, x0, x1 in side_: rgb[z][y, x0:x1] = (24, 62, 72) if '咖啡' in src else (92, 40, 56)
            else: a2[z] = a[z]
        a2 = np.where(np.isin(np.arange(CW8) // CW, BACK)[None], a, a2)
    if not isap:      # 側面：手肘到臀部這一段原本被舊手臂擋住，照身形補畫（衣襬長的補到衣襬，紮進去的補到裙腰）
        for d in (2, 6):
            z = np.s_[:, d * CW:d * CW + CW]; fl = (lambda q: q) if d == 2 else (lambda q: q[:, ::-1]); c = fl(rgb[z]).copy(); al = fl(a2[z]).copy(); lb = fl(B[z]).copy(); s = (lb == 60) & (al > .5)
            hem = int(np.median([np.where(s[:, x])[0].max() for x in range(226, 246) if s[:, x].any()])); yb = hem if hem > 415 else 400; ys = np.arange(338, yb + 1); xb = np.interp(ys, [338, 372, 405, 440, 470], [192, 184, 168, 157, 155]).round().astype(int); X = 228 if hem > 415 else 222
            pt = c[345:yb - 14, 228:255][s[345:yb - 14, 228:255]]; base = np.median(pt[pt.min(1) > 200], 0) if (pt.min(1) > 200).sum() > 20 else np.array(WHITE, float)
            al[338:, :X] = np.where(lb[338:, :X] == 60, 0, al[338:, :X])
            for y, x in zip(ys, xb):
                xx = np.arange(x, X); row = base * (1 - .13 * np.clip(1 - (xx - x) / 16, 0, 1))[:, None]
                if y > yb - 13 and hem > 415: src_ = np.minimum(X + 3 + (X - xx) % 22, CW - 1); v = c[y, src_]; ok_ = s[y, src_]; row = np.where(ok_[:, None], v, row)
                ln = (xx - x < 2) | (y > yb - 2 and hem > 415); row = np.where(np.broadcast_to(ln, xx.shape)[:, None], (44, 40, 46), row); c[y, x:X] = row; al[y, x:X] = 1; lb[y, x:X] = 60
            rgb[z] = fl(c); a2[z] = fl(al); B[z] = fl(lb); k = fl(cut_[z]).copy(); k[338:yb + 3, 150:X + 3] = 0; cut_[z] = fl(k)
    if not isap:      # 只留身體和脖子，舊手臂剩下的描線全部拿掉
        L_, n_ = nd.label((B == 60) & (a2 > .5), np.ones((3, 3))); sz = nd.sum(L_ > 0, L_, range(n_ + 1)); a2 = a2 * (nd.binary_dilation((sz > 900)[L_] & (L_ > 0), iterations=4) | (np.arange(CH)[:, None] < 322))
    # 切口描線
    s = a2 > .5; edge = s & nd.binary_dilation(~s & (cut_ > .3), iterations=2); w = nd.gaussian_filter(edge * 1., .5)[..., None]; rgb = rgb * (1 - w) + np.array([44, 40, 46]) * w
    s = nd.label(s, np.ones((3, 3))); n = nd.sum(s[0] > 0, s[0], range(s[1] + 1)); small_ = (n < (260 if isap else 60))[s[0]] & (s[0] > 0); a2[nd.binary_dilation(small_, iterations=3) & ~(nd.binary_dilation((s[0] > 0) & ~small_, iterations=2))] = 0
    put(dst, np.dstack([np.clip(rgb, 0, 255), a2 * 255]).round().astype(np.uint8), np.where(a2 > .02, B, 0).astype(np.uint8)); return dst
LOCK = {0: [(150, 300, 118, 458, 46), (128, 300, 92, 440, 40), (165, 330, 142, 446, 40)], 1: [(150, 300, 112, 456, 52), (165, 310, 136, 462, 48), (120, 300, 88, 446, 40)]}      # 每束髮尾：起點、髮尖、寬
LOCK[0] += [(432 - a, b, 432 - c, d, w) for a, b, c, d, w in LOCK[0]]; LOCK[7] = [(432 - a, b, 432 - c, d, w) for a, b, c, d, w in LOCK[1]]
def locks(L):
    k = 4; im = Image.new('RGBA', (CW * k, CH * k)); D = ImageDraw.Draw(im); t = np.linspace(0, 1, 40)
    for x0, y0, x1, y1, w in L:
        x = x0 + (x1 - x0) * t ** 1.25; y = y0 + (y1 - y0) * t; h = w / 2 * np.clip(1 - t ** 3.2, 0, 1)
        P = [(p * k, q * k) for p, q in list(zip(x - h, y)) + list(zip(x + h, y))[::-1]]; D.polygon(P, (44, 38, 40, 255)); D.line(P + P[:1], (20, 17, 19, 255), 7, 'curve')
        for o in (-.35, .3): D.line([(p * k, q * k) for p, q in zip(x + h * o, y)][8:-4], (62, 55, 56, 255), 6, 'curve')
    return np.asarray(im.resize((CW, CH), Image.LANCZOS))
def hair(t):
    """髮後 → 髮補（端東西時整層換用這張）：原本被舊手臂擋住的髮尾補畫，碎塊拿掉。"""
    h, E = t; A = np.asarray(Image.open(OUT + '髮後-' + h + '.webp').convert('RGBA')).copy(); F = np.asarray(Image.open(OUT + '髮-' + h + '.webp').convert('RGBA'))[..., 3] > 140
    if h == '長直髮':
        A[400:, 4 * CW:5 * CW, 3] = np.where((np.abs(np.arange(CW) - 216) > 95)[None], 0, A[400:, 4 * CW:5 * CW, 3]); A[330:, 4 * CW:4 * CW + 45] = 0; A[330:, 5 * CW - 45:5 * CW] = 0
        for d, L in LOCK.items(): z = np.s_[:, d * CW:d * CW + CW]; c = A[z].copy(); c[395:, :, 3] = 0; im = Image.fromarray(c); im.alpha_composite(Image.fromarray(locks(L))); A[z] = np.asarray(im)
    else:
        a = (A[..., 3] > 140) | F
        for d in range(8):
            z = np.s_[:, d * CW:d * CW + CW]; s = a[z]; e = nd.binary_dilation(E[z] > .3, iterations=7); f = nd.binary_closing(np.pad(s, 60), np.hypot(*np.mgrid[-24:25, -24:25]) < 24.5)[60:-60, 60:-60] & e & ~s & (np.arange(CH)[:, None] > 300); f = nd.binary_opening(f, np.ones((4, 4)))
            if f.sum() < 40: continue
            f = nd.binary_dilation(f, iterations=2); c = np.dstack([np.full((CH, CW, 3), (40, 34, 36)), np.clip(nd.gaussian_filter(f * 1., .7) * 1.2, 0, 1) * 255]).round().astype(np.uint8); im = Image.fromarray(c); im.alpha_composite(Image.fromarray(A[z])); A[z] = np.asarray(im)
    put('髮補-' + h, A, np.where(A[..., 3] > 5, 20, 0).astype(np.uint8)); return h
# 褲裙側面原本藏在手後面的破圖（端東西時手移開就會露出來）：直接補在 褲-X 上，重算過 做衣櫃.py 褲 之後要再跑一次這支
HOLE = {'百褶裙': {2: (172, 222, 396, 444), 6: (206, 258, 396, 444)}, '牛仔褲': {2: (172, 235, 422, 497), 6: (192, 252, 425, 497)}, '蛋糕裙': {2: (186, 218, 430, 450)}}
def pants(k):
    A = np.asarray(Image.open(OUT + '褲-' + k + '.webp').convert('RGBA')).astype(float); B = np.asarray(Image.open(OUT + '褲-' + k + '.png')).copy()
    for d, (x0, x1, y0, y1) in HOLE[k].items():
        for o in range(0, A.shape[0], CH):
            if k == '牛仔褲':      # 只擦掉灰色的手形描線，布料照旁邊補
                z = np.s_[o + y0 - 20:o + y1 + 20, d * CW + x0 - 20:d * CW + x1 + 20]; q = A[z][..., :3]; al = A[z][..., 3] > 200; box = np.zeros(al.shape, bool); box[20:-20, 20:-20] = 1
                g_ = nd.binary_dilation((q[..., 2] - q[..., 0] < 38) & box & nd.binary_erosion(al, iterations=7, border_value=1), iterations=5) & al; f_ = nd.gaussian_filter(near(al & ~g_ & (q[..., 2] - q[..., 0] > 55), q)[0], (5, 5, 0)); m = nd.gaussian_filter(g_ * 1., 1)[..., None]; A[z] = np.dstack([q * (1 - m) + f_ * m, A[z][..., 3]]); continue
            z = np.s_[o + y0:o + y1, d * CW + x0:d * CW + x1]; h, w = y1 - y0, x1 - x0
            if k == '百褶裙': v = np.repeat(A[o + y1:o + y1 + 5, d * CW + x0:d * CW + x1, :3].mean(0)[None], h, 0)      # 褶線往上接
            else:
                l = nd.gaussian_filter1d(A[o + y0:o + y1, d * CW + x0 - 5:d * CW + x0, :3].mean(1), 5, axis=0); r = nd.gaussian_filter1d(A[o + y0:o + y1, d * CW + x1:d * CW + x1 + 5, :3].mean(1), 5, axis=0); t = np.linspace(0, 1, w)[None, :, None]; v = l[:, None] * (1 - t) + r[:, None] * t
            m = np.zeros((h, w)); m[4 if k != '百褶裙' else 0:-4, 4:-4] = 1; m = nd.gaussian_filter(m, 1.5)[..., None]; hole = (A[z][..., 3:] < 200); m = np.maximum(m, hole); A[z] = np.dstack([A[z][..., :3] * (1 - m) + v * m, np.full((h, w), 255)]); B[z] = 80
    put('褲-' + k, A.round().astype(np.uint8), B); return k
def bag():      # 斜背包側面中間原本被手擋住，補滿
    im = Image.open(OUT + '包-斜背包.webp').convert('RGBA'); B = np.asarray(Image.open(OUT + '包-斜背包.png')).copy(); A = np.asarray(im); col = tuple(int(v) for v in np.median(A[425:445, 6 * CW + 250:6 * CW + 270][A[425:445, 6 * CW + 250:6 * CW + 270, 3] > 200], 0)[:3]); k = 4
    q = Image.new('RGBA', (CW * k, CH * k)); D = ImageDraw.Draw(q); P = [((66 + x / 1.6) * k, (280 + y / 1.6) * k) for x, y in ((226, 198), (300, 185), (300, 288), (222, 262))]; D.polygon(P, col + (255,)); ln = tuple(int(v * .3) for v in col) + (255,); D.line(P[:2], ln, 7); D.line(P[2:], ln, 7)
    D.line([((66 + x / 1.6) * k, (280 + y / 1.6) * k) for x, y in ((230, 232), (255, 245), (290, 248))], ln, 6, 'curve'); q = q.resize((CW, CH), Image.LANCZOS); o = Image.new('RGBA', im.size); o.paste(q, (6 * CW, 0)); lab = int(np.bincount(B[B > 0]).argmax()); a = np.asarray(o)[..., 3] > 100; o.alpha_composite(im); put('包-斜背包-端', np.asarray(o), np.where(a & (B == 0), lab, B).astype(np.uint8)); return 1
if __name__ == '__main__':
    SL = [s for s, x in (('長袖', 'L'), ('短袖', 'S')) if os.path.exists(RAW + '端' + x + '.jpeg')]
    it = Image.open(H + '/盤上.png').convert('RGBA')
    with Pool(10) as P:
        R = P.map(one, [(i, s) for s in SL for i in range(8)], 1); J = []
        for s in SL:
            Q = [r for r in R if r[1] == s]; lay = {}
            for i, _, d, hand, old, g, ga, info in Q:
                for k, (A, B) in d.items(): lay.setdefault(k, (np.zeros((CH, CW8, 4), np.uint8), np.zeros((CH, CW8), np.uint8))); lay[k][0][:, i * CW:i * CW + CW] = A; lay[k][1][:, i * CW:i * CW + CW] = B * 20
            E, G, GA, HD = [np.concatenate([r[k] for r in Q], 1) for k in (4, 5, 6, 3)]
            put('臂-端-' + s, *lay['臂-端-' + s]); tray = lay['盤-' + s][0]; front_ = tray.copy(); behind_ = np.zeros_like(tray)
            side = next(r[7] for r in Q if r[0] == 2); W = (side[1] - side[0]) * Z / side[4]
            for i, *_, info in Q:
                z = np.s_[:, i * CW:i * CW + CW]
                if i in BACK: behind_[z] = front_[z]; front_[z] = 0
                if info is None or i == 4: continue
                if i == 3: x, y = cellxy(info[0], info[1], i); x -= W * .5
                elif i == 5: x, y = cellxy(info[0], info[1], i); x += W * .5
                else: x, y = cellxy((info[0] + info[1]) / 2, (info[2] + info[3]) / 2, i)
                T = Image.fromarray(behind_[z] if i in BACK else front_[z]); w = 64; both = it.resize((w * 2, w), Image.LANCZOS); lay_ = Image.new('RGBA', T.size); lay_.alpha_composite(both, (int(round(x - w)), int(round(y - 2 - w * .845)))); T.alpha_composite(lay_)
                if i not in BACK:      # 手在東西前面
                    h = HD[z] * (np.arange(CH)[:, None] > y - 1); o = np.asarray(T).astype(float); c = lay['臂-端-' + s][0][z].astype(float); o = o * (1 - h[..., None]) + np.dstack([c[..., :3], np.maximum(c[..., 3], o[..., 3])]) * h[..., None]; T = Image.fromarray(o.round().astype(np.uint8))
                (behind_ if i in BACK else front_)[z] = np.asarray(T)
            zero = np.zeros((CH, CW8), np.uint8); put('盤前-' + s, front_, zero); put('盤後-' + s, behind_, zero)
            J += [('衣-%s-%s' % (t, s), '身-%s-%s' % (t, s), E, G, GA, False) for t in TOPS] + [('圍裙-%s-%s' % (k, s), '身圍-%s-%s' % (k, s), E, G, GA, True) for k in ('咖啡', '烘焙')]
            EE = np.maximum(EE, E) if s != SL[0] else E
        WR = P.map(work_one, [(i, sl) for sl in SL for i in range(8)], 1)
        for sl in SL: Q = [r for r in WR if r[1] == sl]; put('臂-做-' + sl, np.concatenate([r[2] for r in Q], 1), np.concatenate([r[3] for r in Q], 1) * 20)
        print(len(P.map(body, J, 1)) + bag() + len(P.map(pants, HOLE)) + len(P.map(hair, [(h, EE) for h in HAIRS], 1)), '張')
