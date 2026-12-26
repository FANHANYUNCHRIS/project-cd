# 八方向圖 → 去背、頭部置中、腳底對齊，排成 8 欄 × 3 列（下、右下、右、右上、上、左上、左、左下；站、左腳、右腳）
# 用法：python -X utf8 切八方向.py 資料夾 輸出.webp　資料夾裡：k_*.png（沒有就用 g_*.png）＝五個（下→右→上）、h_*.png＝三個（左下、左、左上）；h 缺的用鏡像補
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
D, OUT = sys.argv[1:3]; HEAD = 0.36; TALL = 420   # HEAD：從頭頂算起多少比例當成頭；TALL：站姿在成品裡幾個像素高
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
def head(c): q = np.asarray(c)[: int(c.height * HEAD), :, 3] > 128; x = np.where(q.any(0))[0]; return (x[0] + x[-1]) / 2, x[-1] - x[0]
P = "k" if os.path.exists(f"{D}/k_idle.png") else "g"; rows = []   # 有新圖（k_）就用新圖
for f, (n, other) in enumerate([("idle", "idle"), ("stepA", "stepB"), ("stepB", "stepA")]):
    g = cut(f"{D}/{P}_{n}.png", 5); p = f"{D}/h_{n}.png"
    if os.path.exists(p): sw, w, nw = cut(p, 3)
    else: o = cut(f"{D}/{P}_{other}.png", 5); sw, w, nw = (o[i].transpose(Image.FLIP_LEFT_RIGHT) for i in (1, 2, 3)); print(n, "左邊三個用鏡像")
    rows.append(g + [nw, w, sw])
# 每張圖的人大小不一定一樣：用頭寬當尺，跟站姿同方向的頭一樣大
base = [head(c)[1] for c in rows[0]]; k0 = TALL / np.median([c.height for c in rows[0]]); cells = []
for r in rows:
    for d, c in enumerate(r):
        k = k0 * (np.median([c2.height for c2 in rows[0]]) / rows[0][d].height) * base[d] / head(c)[1]; cells.append(c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS))
half = max(max(head(c)[0], c.width - head(c)[0]) for c in cells); W = int(half * 2) + 8; H = max(c.height for c in cells) + 6; sheet = Image.new("RGBA", (W * 8, H * 3))
for i, c in enumerate(cells): sheet.alpha_composite(c, (i % 8 * W + round(W / 2 - head(c)[0]), i // 8 * H + H - 2 - c.height))
sheet.save(OUT, quality=90, method=6); print(sheet.size, "每格", W, H, os.path.getsize(OUT) // 1024, "KB", "高度", [c.height for c in cells])
