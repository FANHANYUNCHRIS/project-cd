"""「坐著」的桌椅和用品。原圖/桌椅＝八個方向的空桌椅（桃紅底），原圖/桌-電腦、筆電、平板、手機＝同一張加上用品。
分三層：桌後-用品（整張，墊在人後面）→ 人 → 桌前-用品（擋在人前面的部分）→ 臂-坐-袖（放在桌面上的手）→ 用品-用品（正面三個方向，用品在手前面）
桌腳壓矮，讓坐著比站著矮；人要跟著縮放平移：印出來的 SIT 抄進 index.html。
用法：python -X utf8 做桌椅.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from 做衣櫃 import CX, K, Z, CW, CH, BASE, OUT, RAW
S = .97; CUT = 56; CLIP = 468; UP = 14      # UP：整組往上提，斜前方的桌角才不會切到底
def mir(P): return [(500 - x, y) for x, y in P]
# 每個方向從哪裡開始壓矮（圖上座標：一格寬 500，y 從原圖 380 起算）
BAND = {0: 215, 1: 215, 2: 215, 3: 235, 4: 255, 5: 235, 6: 215, 7: 215}
F1 = [(88, 133), (100, 128), (390, 95), (400, 95), (498, 128), (498, 430), (102, 430), (102, 190), (88, 185)]
F2 = [(90, 80), (108, 84), (118, 100), (150, 122), (200, 140), (260, 158), (284, 172), (284, 150), (289, 80), (464, 80), (494, 165), (494, 430), (90, 430)]; D2 = [(284, 200), (284, 150), (289, 80), (464, 80), (494, 165), (494, 200)]
F3 = [(78, 108), (94, 93), (130, 94), (205, 105), (260, 124), (315, 146), (348, 164), (352, 178), (347, 245), (345, 252), (345, 430), (78, 430)]
F4 = [(128, 150), (131, 125), (144, 107), (170, 98), (250, 92), (330, 98), (356, 107), (369, 125), (373, 150), (360, 250), (364, 380), (364, 430), (136, 430), (136, 380), (144, 250)]
FRONT = {0: [(0, 110), (500, 110), (500, 430), (0, 430)], 1: F1, 2: F2, 3: F3, 4: F4, 5: mir(F3), 6: mir(F2), 7: mir(F1)}
DESK = {0: FRONT[0], 1: F1, 2: D2, 6: mir(D2), 7: FRONT[7]}      # 手可以放上去的桌面
def poly(P):
    im = Image.new('L', (576 * 4, 864 * 4)); ImageDraw.Draw(im).polygon([(x * 1.152 * 4, (380 + y * 1.152) * 4) for x, y in P], fill=255); return np.asarray(im.resize((576, 864), Image.BOX)) / 255.
def load(n):
    f = next(RAW + n + e for e in ('.png', '.jpeg') if os.path.exists(RAW + n + e)); return np.asarray(Image.open(f).convert('RGB').resize((2304, 1728), Image.LANCZOS)).astype(float)
def cellof(a, i): return a[i // 4 * 864:i // 4 * 864 + 864, i % 4 * 576:i % 4 * 576 + 576]
def matte(p):      # 桃紅底：灰白桌椅的透明度可以直接算出來
    r, g, b = p[..., 0], p[..., 1], p[..., 2]; k = np.clip(np.minimum(r, b) - g, 0, 255) / 250; a = np.clip(1 - k, 0, 1); a = np.where(a < .06, 0, np.where(a > .93, 1, a))
    c = np.clip((p - (1 - a[..., None]) * np.array([252, 2, 252.])) / np.maximum(a, .06)[..., None], 0, 255); pinkish = (np.minimum(c[..., 0], c[..., 2]) - c[..., 1]) > 6; c = np.where(pinkish[..., None], c.min(2)[..., None], c); L, n = nd.label(a > .3); s = nd.sum(a > .3, L, range(n + 1)); a = a * nd.binary_dilation((s > 400)[L] & (L > 0), iterations=2); return c, a
def cut(q, i):      # 桌腳那一段平順壓矮，上面往下移（不切，才不會有接縫）
    y0 = 380 + BAND[i] * 1.152; y1 = 838.; y = np.arange(864.); src = np.where(y < y0 + CUT, y - CUT, np.where(y < y1, y1 - (y1 - y) * (y1 - y0) / (y1 - y0 - CUT), y)); src = np.clip(src, 0, 863); a = src.astype(int); b = np.minimum(a + 1, 863); f = (src - a).reshape((-1,) + (1,) * (q.ndim - 1)); return q[a] * (1 - f) + q[b] * f
def bake(c, a, i, dx):      # 原圖格 → 成品格，整體縮 S 倍
    f = Z * S; ox = CW / 2 - CX[i] * K * f + dx; oy = BASE - 730 * K * f - UP; pm = np.dstack([c * a[..., None], a * 255]); o = []
    for k in range(4):
        q = nd.gaussian_filter(pm[..., k], .35); y, x = np.mgrid[:CH, :CW]; o.append(nd.map_coordinates(q, [(y + .5 - oy) / f - .5, (x + .5 - ox) / f - .5], order=1))
    al = np.clip(o[3], 0, 255); rgb = np.clip(np.dstack(o[:3]) / np.maximum(al / 255, 1e-3)[..., None], 0, 255); return np.dstack([rgb, al]).round().astype(np.uint8)
def save(n, cells): A = np.concatenate(cells, 1); Image.fromarray(A).save(OUT + n + '.webp', quality=90, method=4); Image.fromarray(np.zeros(A.shape[:2], np.uint8)).save(OUT + n + '.png', optimize=True)
if __name__ == '__main__':
    E = load('桌椅'); em = [matte(cellof(E, i)) for i in range(8)]; DX = []
    for i in range(8):
        x = np.where((em[i][1] > .3).any(0))[0]; f = Z * S; l, r = (np.array([x[0], x[-1] + 1]) - CX[i] * K) * f + CW / 2; DX.append(int(round(max(0, 2 - l) + min(0, CW - 2 - r)))); print(i, '寬', round(r - l), '左右', round(l), round(r), '移', DX[-1])
    print('SIT = { scale: %s, dy: %d, clip: %d, dx: %s }' % (S, round(CUT * Z * S) - UP, CLIP, DX))
    blank = np.zeros((CH, CW, 4), np.uint8)
    for t in ('電腦', '筆電', '平板', '手機'):
        if not any(os.path.exists(RAW + '桌-' + t + e) for e in ('.png', '.jpeg')): print('缺', t); continue
        T = load('桌-' + t); back, front, top = [], [], []
        for i in range(8):
            p = cellof(T, i); c, a = matte(p); c0, a0 = em[i]; d = np.abs(p - cellof(E, i)).max(2) > 34; d[620:] = 0; d &= (i not in (0, 1, 7)) | nd.binary_dilation(nd.binary_opening(d & (p.max(2) < 115), iterations=2), iterations=9); L, n = nd.label(nd.binary_closing(d, iterations=3)); s = nd.sum(L > 0, L, range(n + 1)); m = (s > 250)[L] & (L > 0); m = nd.binary_fill_holes(nd.binary_closing(m, iterations=4)); m = nd.binary_dilation(m, iterations=2); w = nd.gaussian_filter(m * 1., .7)
            c2 = c0 * (1 - w[..., None]) + c * w[..., None]; a2 = a0 * (1 - w) + a * w; g = lambda q: cut(q, i)
            back.append(bake(g(c2), g(a2), i, DX[i])); fr = poly(FRONT[i])
            front.append(bake(g(c2), g(a2 * np.maximum(fr, w)), i, DX[i]) if i in (2, 6) else bake(g(c0), g(a0 * fr), i, DX[i])); top.append(bake(g(c), g(a * w), i, DX[i]) if i in (0, 1, 7) else blank)
        save('桌後-' + t, back); save('桌前-' + t, front); save('用品-' + t, top)
    for sl in ('長袖', '短袖'):      # 桌面上的手（還沒縮放平移，跟其他人物圖一樣）
        A = np.asarray(Image.open(OUT + '臂-做-' + sl + '.webp').convert('RGBA')).copy(); B = np.asarray(Image.open(OUT + '臂-做-' + sl + '.png')).copy()
        for i in range(8):
            z = np.s_[:, i * CW:i * CW + CW]
            if i not in DESK: A[z] = 0; B[z] = 0; continue
            y, x = np.mgrid[:CH, :CW]; q = nd.map_coordinates(poly(DESK[i]), [(y + .5 - BASE) / Z + 730 * K - .5, (x + .5 - CW / 2) / Z + CX[i] * K - .5], order=1); v = A[z].copy(); v[..., 3] = (v[..., 3] * q).round(); A[z] = v; B[z] = np.where(q > .5, B[z], 0)
        Image.fromarray(A).save(OUT + '臂-坐-' + sl + '.webp', quality=92, method=4); Image.fromarray(B).save(OUT + '臂-坐-' + sl + '.png', optimize=True)
