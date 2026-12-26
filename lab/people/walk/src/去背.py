# 切八方向.py 的去背部分，給其他程式共用
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
def cut(path, want):
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    near = a.min(2) > 238; lab, _ = nd.label(near); e = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.isin(lab, e[e > 0])
    fg = nd.binary_opening(~bg, iterations=1); L, k = nd.label(fg); size = nd.sum(fg, L, range(1, k + 1)); keep = np.argsort(size)[-want:] + 1
    big = sorted(size[keep - 1].astype(int)); rest = sorted(size)[-want - 1] if k > want else 0
    print(os.path.basename(path), big, "剩下最大", int(rest)); assert k >= want and big[0] > big[-1] * 0.45, f"{path} 找不到 {want} 個人"
    # 兩腿、手臂中間被圍住的白底也挖掉：純白、夠大、在腰以下、不是鞋子
    flat = a.min(2) > 250; fl, q = nd.label(nd.binary_opening(flat & ~bg)); y0 = min(nd.find_objects(L)[x - 1][0].start for x in keep); y1 = max(nd.find_objects(L)[x - 1][0].stop for x in keep); hole = np.zeros_like(bg)
    for x, b in enumerate(nd.find_objects(fl), 1):
        z = fl[b] == x; mid = ((b[0].start + b[0].stop) / 2 - y0) / (y1 - y0)
        if z.sum() > 150 and 0.5 < mid < 0.95 and a[b][z].mean() > 253.5: hole[b] |= z; print("  挖洞", b[1].start, b[0].start, int(z.sum()))
    hole = nd.binary_propagation(hole, mask=near & ~bg) if hole.any() else hole
    m = np.isin(L, keep) & ~nd.binary_dilation(hole, iterations=1); out_ = ~m; band = nd.binary_dilation(out_, iterations=2) & nd.binary_dilation(m, iterations=1)
    # 邊緣：顏色取附近最深的描邊色，透明度用「離白色多遠」算，才不會有白邊和鋸齒
    lum = a.sum(2); best = lum.copy(); col = a.copy()
    for dy in range(-2, 3):
        for dx in range(-2, 3): q2 = np.roll(lum, (dy, dx), (0, 1)); t = q2 < best; best = np.where(t, q2, best); col[t] = np.roll(a, (dy, dx), (0, 1))[t]
    v = 255 - col; al = np.clip(((255 - a) * v).sum(2) / np.maximum((v * v).sum(2), 1), 0, 1); al = np.where(band, np.where(best < 480, al, m), m)
    im = np.dstack([np.where((band & (best < 480))[..., None], col, a), al * 255]).astype(np.uint8); L = np.where(m | band, nd.grey_dilation(np.where(np.isin(L, keep), L, 0), size=5), 0)
    out = []
    for j, s in sorted(((j, nd.find_objects(np.where(L == j, 1, 0))[0]) for j in keep), key=lambda t: t[1][1].start):
        c = im[s].copy(); c[..., 3] = np.where(L[s] == j, c[..., 3], 0); out.append(Image.fromarray(c))
    return out
