# 只有站姿時的過渡版：左邊三個用鏡像（髮夾改到正確那側），腿用變形做出踏步。用法：python -X utf8 踏步版.py 輸出.webp
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from 去背 import cut
im = [np.asarray(c).astype(float) for c in cut(f"{H}/八方向/g_idle.png", 5)]
def pink(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; y = np.arange(len(a))[:, None] / len(a); return (r - g > 45) & (r > 170) & (b > 120) & (y > 0.1) & (y < 0.19) & (a[..., 3] > 0)
def clipmask(a): L, k = nd.label(nd.binary_dilation(pink(a), iterations=2)); n = nd.sum(pink(a), L, range(1, k + 1)); return nd.binary_dilation(L == np.argmax(n) + 1, iterations=1)
m = clipmask(im[0]); ys, xs = np.where(m); print("髮夾", xs.min(), xs.max(), ys.min(), ys.max()); box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)); clip = np.dstack([im[0][box][..., :3], nd.gaussian_filter(m[box].astype(float), 0.6) * 255])
def paste(a, fx, fy):   # 把髮夾貼到（寬、高的比例）位置
    a = a.copy(); h, w = clip.shape[:2]; x, y = int(fx * a.shape[1] - w / 2), int(fy * len(a) - h / 2); al = clip[..., 3:] / 255; a[y:y + h, x:x + w, :3] = a[y:y + h, x:x + w, :3] * (1 - al) + clip[..., :3] * al; return a
def erase(a):   # SE 圖的髮夾在畫面右緣
    m = pink(a); m[:, :int(a.shape[1] * .8)] = False; print('擦掉', int(m.sum())); m = nd.binary_dilation(m, iterations=4) & (np.arange(a.shape[1]) > a.shape[1] * .8); a = a.copy(); i = nd.distance_transform_edt(m | (a[..., 3] < 250) | (a[..., :3].sum(2) < 150), return_indices=True)[1]; a[m, :3] = a[i[0], i[1]][m, :3]; return a
sw = paste(erase(im[1])[:, ::-1], *map(float, os.environ.get("SW", "0.64,0.15").split(","))); w = paste(im[2][:, ::-1], *map(float, os.environ.get("W", "0.30,0.145").split(","))); nw = paste(im[3][:, ::-1], *map(float, os.environ.get("NW", "0.22,0.145").split(",")))
idle = im + [nw, w, sw]; PAD = 60
LINE = {1: [(612, 108), (630, 113.5), (643, 117), (650, 122), (665, 130)], 3: [(611, 96), (620, 102), (630, 103), (640, 102), (650, 101.5), (661, 102)]}   # 兩腿分界（看圖量的）
def parts(a, d):   # 回傳 [畫面左邊那條腿, 右邊那條腿]
    e = d if d < 4 else 8 - d; q = a if d < 4 else a[:, ::-1]; h, W = q.shape[:2]; ys, xs = zip(*LINE[e]); cut_ = np.interp(np.arange(h), ys, xs)[:, None] + PAD; x = np.arange(W)[None]
    l, r = q.copy(), q.copy(); l[x >= cut_] = 0; r[x < cut_] = 0
    if e == 3:   # 左邊鞋頭被擋住：借右邊的鞋（往左 51、往上 8）
        shoe = r.copy(); shoe[:622] = 0; shoe = np.roll(shoe, (-8, -51), (0, 1)); l[632:] = 0; k = shoe[..., 3:] / 255; l = np.dstack([shoe[..., :3] * k + l[..., :3] * (1 - k), np.maximum(l[..., 3], shoe[..., 3])])
    return [l, r] if d < 4 else [r[:, ::-1], l[:, ::-1]]
def warp(a, y0, dx, dy, x0=0, x1=1e9, part=None):   # y0 以下的部分：腳底位移 (dx, dy)，越往上越少
    h, W = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:W].astype(float); sy = np.where(yy > y0, y0 + (yy - y0) * (h - y0) / (h - y0 + dy), yy); t = np.clip((sy - y0) / (h * 0.94 - y0), 0, 1); sx = xx - dx * t
    p = a.copy(); p[..., :3] *= p[..., 3:] / 255; col = (np.arange(W) >= x0) & (np.arange(W) < x1); p[:, ~col] = 0
    if part is not None: p[~part] = 0
    out = np.dstack([nd.map_coordinates(p[..., c], [sy, sx], order=1) for c in range(4)]); out[yy[:, 0] <= y0] = 0; return out   # 預乘
def over(b, t): return t + b * (1 - t[..., 3:] / 255)
def clean(legs):   # 去掉褲襠變形留下的細刺
    al = legs[..., 3] > 100; ok = nd.binary_dilation(nd.binary_opening(al, np.ones((1, 25))), iterations=2); h = 670; legs[~ok & (np.arange(len(legs)) < h * .9)[:, None]] = 0; return legs
SP = 17   # 正面背面兩腳往外多少
def step(d, f):
    a = np.pad(idle[d], ((0, 24), (PAD, PAD), (0, 0))); h = len(idle[d]); a = a[:h]; W = a.shape[1]; hem = {0: .735, 1: .735, 7: .735, 2: .735, 6: .735, 3: .70, 5: .70, 4: .70}[d]; y0 = hem * h; k = 1 if d < 4 else -1
    band = a[int(h * .86):int(h * .92), :, 3].mean(0) > 60; cx = np.where(band)[0]; mid = (cx[0] + cx[-1]) / 2
    gap = np.where(~band[cx[0]:cx[-1]])[0]; mid = cx[0] + gap.mean() if len(gap) else mid
    body = a.copy(); body[..., :3] *= body[..., 3:] / 255; body[int(y0) + 1:] = 0
    if d in (0, 4): lift = (f == 1) == (d == 0); z = f == 0; legs = over(warp(a, y0, -SP, 0 if z else -30 if lift else 0, 0, mid), warp(a, y0, SP, 0 if z or lift else -30, mid)); return un(over(legs, body))
    if f == 0: P = parts(a, d) if d in LINE or 8 - d in LINE else None; legs = over(warp(P[0], y0, -11, 0), warp(P[1], y0, 11, 0)) if P else warp(a, y0, 0, 0); return un(over(clean(legs), body))
    if d in (2, 6):
        far = warp(a, y0, (-52 if f == 1 else 48) * k * (1 if d == 2 else 1), -14 if f == 1 else -4); far[..., :3] *= 0.78; near = warp(a, y0, (48 if f == 1 else -52) * k, -4 if f == 1 else -14)
        if d == 2: far, near = warp(a, y0, (48 if f == 1 else -52), -4 if f == 1 else -14), warp(a, y0, (-52 if f == 1 else 48), -14 if f == 1 else -4); far[..., :3] *= 0.78
        return un(over(over(far, near), body))
    up = -1 if d in (3, 5) else 1; L = {1: 1, 3: 0, 5: 0, 7: 1}[d]   # 她的左腳在畫面右半(1)還是左半(0)
    fwd = L if f == 1 else 1 - L; P = parts(a, d); mv = lambda half: warp(P[half], y0, (26 if half == fwd else -26) * k, ((0 if half == fwd else -26) if up > 0 else (-26 if half == fwd else -4)))
    front = fwd if up > 0 else 1 - fwd; legs = over(mv(1 - front), mv(front)); al = legs[..., 3] > 100; ok = nd.binary_dilation(nd.binary_opening(al, np.ones((1, 17))), iterations=2); legs[~ok & (np.arange(h) < h * .9)[:, None]] = 0; return un(over(legs, body))
def un(p): p = p.copy(); a = np.maximum(p[..., 3:], 1) / 255; p[..., :3] /= a; return np.clip(p, 0, 255)
def head2(a): x = np.where((a[:int(len(a) * .45), :, 3] > 128).any(0))[0]; return (x[0] + x[-1]) / 2
def head(a): x = np.where((a[:int(len(a) * .36), :, 3] > 128).any(0))[0]; return (x[0] + x[-1]) / 2
def chibi(a, d):   # 頭不動、身體縮短變窄 → 約 3.1 頭身（下巴在 32%，照擁有者 12-26 給的圖量的），收腰、下襬外擴；顏色調沉一點、暖一點
    h, W = a.shape[:2]; ny = int(h * .352); a = a.copy(); a[..., :3] *= a[..., 3:] / 255; hx = head(a); KY = .85; H2 = int(ny + (h - ny) * KY)
    yy, xx = np.mgrid[0:H2, 0:W].astype(float); KX = np.interp((ny + (yy - ny) / KY) / h, [.35, .40, .50, .56, .72, .80, .90, 1], [.98, .97, .88, .92, 1.06, 1.02, .95, .86]); body = np.dstack([nd.map_coordinates(nd.gaussian_filter(a[..., c], (.5, .3)), [ny + (yy - ny) / KY, hx + (xx - hx) / KX], order=1) for c in range(4)]); body[:int(ny - 14)] = 0
    top = a[:H2].copy(); lim = int(h * .374); top[lim:] = 0; dark = top[..., :3].sum(2) < 1.6 * top[..., 3]; hair = nd.binary_opening((top[..., 0] < 150) & (top[..., 3] > 0) & (top[..., 0] - top[..., 2] > 14), np.ones((3, 3))); low = np.arange(H2)[:, None] > ny; top[low & ~(nd.binary_dilation(hair, iterations=2) & (top[..., 0] < 1.0 * np.maximum(top[..., 3], 1) * .66))] = 0
    p = un(over(body, top)); c = p[..., :3]; g = c.mean(2, keepdims=True); c = g + (c - g) * .92; c = 255 * (c / 255) ** 1.12 * np.array([1.0, .975, .93]); p[..., :3] = np.clip(c, 0, 255); return p
rows = [[chibi(step(d, f), d) for d in range(8)] for f in (0, 1, 2)]; idle = rows[0]
cells = [Image.fromarray(a.astype(np.uint8)) for r in rows for a in r]; hc = [head2(a) for r in rows for a in r]
K = 420 / np.median([len(a) for a in idle]); half = max(max(x - np.where((np.asarray(c)[..., 3] > 9).any(0))[0][0], np.where((np.asarray(c)[..., 3] > 9).any(0))[0][-1] - x) for c, x in zip(cells, hc)); W = int(half * 2 * K) + 8; HH = 426; out = Image.new("RGBA", (W * 8, HH * 3))
for i, (c, x) in enumerate(zip(cells, hc)):
    k = 420 / len(idle[i % 8]); c = c.resize((round(c.width * k), 420), Image.LANCZOS); b = Image.new("RGBA", (W, HH)); b.paste(c, (round(W / 2 - x * k), 4)); out.paste(b, (i % 8 * W, i // 8 * HH))
out.save(sys.argv[1], quality=90, method=6); print(out.size, os.path.getsize(sys.argv[1]) // 1024, "KB")
b = Image.new("RGBA", out.size, (150, 175, 205, 255)); b.alpha_composite(out); b.convert("RGB").save(sys.argv[1] + ".jpg", quality=90)
