# 新版排圖：站姿 k_idle＋走路 k_A1/A2/B1/B2（Antigravity 畫，每個角度挑手腳正確的那張）→ 八欄三列
# 左邊三面＝右邊翻面、左右腳對調、髮夾搬到正確那側。用法：python -X utf8 排新圖.py 輸出.webp
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from 去背 import cut
sheet = {n: cut(f"{H}/八方向/k_{n}.png", 5) for n in ("idle", "A1", "A2", "B1", "B2")}; one = f"{H}/八方向/k_SE_A.png"
arr = lambda n, i: np.asarray(sheet[n][i]).astype(float)
I = [arr("idle", i) for i in range(5)]
B = [arr("B2", 0), arr("B1", 1), arr("B1", 2), arr("B1", 3), arr("B2", 4)]
def head(a): x = np.where((a[:int(len(a) * .34), :, 3] > 128).any(0))[0]; return (x[0] + x[-1]) / 2, x[-1] - x[0]
def mix(top, leg):   # 上半身用站姿（手在中間）、裙襬以下用補畫的腿
    k = head(top)[1] / head(leg)[1]; leg = np.asarray(Image.fromarray(leg.astype(np.uint8)).resize((round(leg.shape[1] * k), round(leg.shape[0] * k)), Image.LANCZOS)).astype(float)
    ap = lambda a: (a[..., 0] - a[..., 1] > 45) & (a[..., 0] > 170) & (a[..., 3] > 200) & (np.arange(len(a))[:, None] > len(a) * .5) & (np.arange(len(a))[:, None] < len(a) * .8)
    def box(m): y = np.where(m.sum(1) > 40)[0][-1]; return y, np.median(np.where(m[y - 12])[0])
    (ty, tx), (ly, lx) = box(ap(top)), box(ap(leg)); dy, dx = ty - ly, int(tx - lx); P = 80; W = top.shape[1] + 2 * P; HH = max(len(leg) + dy, ty + 10); out = np.zeros((HH, W, 4)); y0 = ly - 14
    src = leg[y0:]; out[y0 + dy:y0 + dy + len(src), P + dx:P + dx + leg.shape[1]] = src[:HH - y0 - dy]; out[ap(out)] = 0; L, n = nd.label(nd.binary_opening(out[..., 3] > 60, iterations=2)); z = nd.sum(L > 0, L, range(1, n + 1)); out[~nd.binary_dilation(np.isin(L, np.where(z > 900)[0] + 1), iterations=3)] = 0
    t = np.zeros((HH, W, 4)); n = min(HH, len(top)); t[:n, P:-P] = top[:n]; dark = (np.arange(HH)[:, None] > ty - 30) & (t[..., 0] - t[..., 1] < 25) & (np.abs(np.arange(W) - P - tx) < 95); t[dark & (np.arange(HH)[:, None] > ty - 2)] = 0; t[ty + 5:] = 0
    k = t[..., 3:] / 255; return np.dstack([t[..., :3] * k + out[..., :3] * (1 - k), np.maximum(t[..., 3], out[..., 3])])
def pink(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; y = np.arange(len(a))[:, None] / len(a); return (r - g > 45) & (r > 170) & (b > 110) & (y > .09) & (y < .2) & (a[..., 3] > 0)
A = [arr("A2", 0), mix(arr("idle", 1), np.asarray(cut(one, 1)[0]).astype(float)) if os.path.exists(one) else arr("idle", 1), arr("A2", 2), arr("A1", 3), arr("A2", 4)]
def clipof(a): q = pink(a) & (np.arange(a.shape[1]) > head(a)[0] + head(a)[1] * .27); L, k = nd.label(nd.binary_dilation(q, iterations=2)); n = nd.sum(q, L, range(1, k + 1)); m = nd.binary_dilation(L == np.argmax(n) + 1); y, x = np.where(m); s = (slice(y.min(), y.max() + 1), slice(x.min(), x.max() + 1)); return np.dstack([a[s][..., :3], nd.gaussian_filter(m[s].astype(float), .6)])
clip = clipof(I[0])
def left(a, d):   # d：1 右前→左前、2 右→左、3 右後→左後
    a = a.copy(); W = a.shape[1]; hx, hw = head(a)
    if d == 1: m = pink(a) & (np.arange(W) > hx + hw * .28); m = nd.binary_dilation(m, iterations=4) & (np.arange(W) > hx + hw * .25); i = nd.distance_transform_edt(m | (a[..., 3] < 250) | (a[..., :3].sum(2) < 150), return_indices=True)[1]; a[m, :3] = a[i[0], i[1]][m, :3]
    a = a[:, ::-1].copy(); hx, hw = head(a); fx = {1: .14, 2: -.20, 3: -.28}[d]; h, w = clip.shape[:2]; x, y = int(hx + fx * hw - w / 2), int(.148 * len(a) - h / 2); k = clip[..., 3:]; a[y:y + h, x:x + w, :3] = a[y:y + h, x:x + w, :3] * (1 - k) + clip[..., :3] * k; return a
rows = [I + [left(I[3], 3), left(I[2], 2), left(I[1], 1)], A + [left(B[3], 3), left(B[2], 2), left(B[1], 1)], B + [left(A[3], 3), left(A[2], 2), left(A[1], 1)]]
KY, NECK, TALL = .88, .355, 420   # 脖子以下縮短：下巴從 29% 變成約 32%（擁有者指定的比例）
def body(a):
    h = len(a); n = int(h * NECK); H2 = int(n + (h - n) * KY); y = np.arange(H2); sy = np.where(y > n, n + (y - n) / KY, y); p = a.copy(); p[..., :3] *= p[..., 3:] / 255; yy, xx = np.meshgrid(sy, np.arange(a.shape[1]), indexing="ij"); p = np.dstack([nd.map_coordinates(p[..., c], [yy, xx], order=1) for c in range(4)]); p[..., :3] /= np.maximum(p[..., 3:], 1) / 255; return np.clip(p, 0, 255).astype(np.uint8)
ref = [head(a)[1] for a in rows[0]]; k0 = TALL / np.median([len(body(a)) for a in rows[0]]); cells = []
for r in rows:
    for d, a in enumerate(r): k = k0 * ref[d] / head(a)[1]; c = Image.fromarray(body(a)); cells.append((c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS), head(a)[0] * k))
crop = lambda c, x: (c.crop((c.getbbox()[0], 0, c.getbbox()[2], c.height)), x - c.getbbox()[0]); cells = [crop(*q) for q in cells]
half = max(max(x, c.width - x) for c, x in cells); W = int(half * 2) + 8; HH = max(c.height for c, _ in cells) + 6; out = Image.new("RGBA", (W * 8, HH * 3))
for i, (c, x) in enumerate(cells): b = Image.new("RGBA", (W, HH)); b.paste(c, (round(W / 2 - x), HH - 3 - c.height)); out.paste(b, (i % 8 * W, i // 8 * HH))
out.save(sys.argv[1], quality=90, method=6); print(out.size, os.path.getsize(sys.argv[1]) // 1024, "KB", "有補圖" if os.path.exists(one) else "右前左腳那格先用站姿")
if len(sys.argv) > 2: b = Image.new("RGBA", out.size, (150, 175, 205, 255)); b.alpha_composite(out); b.convert("RGB").save(sys.argv[2])
