"""把 office/ 的零件清乾淨並放大：成品/＝原尺寸（網頁顯示用，邊緣順、線條清楚），高清/＝兩倍大、一個方向一張（存圖用）。
office/ 重做過就要再跑。放大用電腦裡 ComfyUI 的 RealESRGAN（不花 AI 額度），要用它的 python：
C:/ComfyUI/ComfyUI_windows_portable/python_embeded/python.exe -X utf8 做高清.py [檔名開頭 …]"""
import glob, os, sys, time
import numpy as np, torch
from PIL import Image
from scipy import ndimage as nd
from spandrel import ModelLoader
H = os.path.dirname(os.path.abspath(__file__)); CW, CH = 432, 700
KEEP = ('鏡-', '眼-', '桌', '用品', '頸-', '口罩')      # 細線或半透明：輪廓照原樣，不磨順
net = ModelLoader().load_from_file('C:/ComfyUI/ComfyUI_windows_portable/ComfyUI/models/upscale_models/RealESRGAN_x4plus.pth').cuda().eval().half()
def up(a):
    t = torch.from_numpy(a.astype('float32') / 255).permute(2, 0, 1)[None].cuda().half()
    with torch.no_grad(): return net(t)[0].permute(1, 2, 0).float().clamp(0, 1).cpu().numpy() * 255
def zoom(a): return nd.zoom(a, 4, order=1, grid_mode=True, mode='nearest')
def box(a, k): h, w = a.shape[:2]; return a.reshape((h // k, k, w // k, k) + a.shape[2:]).mean((1, 3))
def cell(p, m, keep):      # 一格 → (原尺寸圖, 部位圖, 兩倍圖, 兩倍部位圖)
    o1, m1, o2, m2 = np.zeros((CH, CW, 4), np.uint8), m.copy(), np.zeros((CH * 2, CW * 2, 4), np.uint8), np.zeros((CH * 2, CW * 2), np.uint8); al = p[..., 3] / 255.
    if al.max() < .1: return o1, m1, o2, m2
    ys, xs = np.where(al > .02); y0, y1, x0, x1 = max(0, ys.min() - 12), min(CH, ys.max() + 13), max(0, xs.min() - 12), min(CW, xs.max() + 13); s = np.s_[y0:y1, x0:x1]; s2 = np.s_[y0 * 2:y1 * 2, x0 * 2:x1 * 2]
    al = al[s]; solid = al > (.5 if (al > .5).any() else .02); idx = nd.distance_transform_edt(~solid, return_indices=True)[1]; c = up(p[s][..., :3][idx[0], idx[1]])
    if keep: A = zoom(al)
    else:
        g = nd.gaussian_filter(al, 1.5, mode='nearest'); thin = nd.maximum_filter(g, 5) < .62; A = np.maximum(np.clip((zoom(g) - .5) * 3.2 + .5, 0, 1), zoom(al * thin))
    mm = m[s]; mm = np.where(solid, mm, mm[idx[0], idx[1]])      # 邊緣多出來的一圈跟著旁邊的部位換色
    for k, o, q, z, r in ((4, o1, m1, s, 1), (2, o2, m2, s2, 2)):
        a = box(A, k); rgb = box(c * A[..., None], k) / np.maximum(a, 1e-3)[..., None]; o[z] = np.dstack([rgb, a * 255]).round().clip(0, 255); o[z][a < .004] = 0; q[z] = np.where(a > .004, np.repeat(np.repeat(mm, r, 0), r, 1), 0)
    return o1, m1, o2, m2
if __name__ == '__main__':
    for d in ('/成品/', '/高清/'): os.makedirs(H + d, exist_ok=True)
    F = sorted(glob.glob(H + '/office/*.webp')); F = [f for f in F if len(sys.argv) < 2 or os.path.basename(f).startswith(tuple(sys.argv[1:]))]; t = time.time()
    for n, f in enumerate(F):
        b = os.path.basename(f)[:-5]; P = np.asarray(Image.open(f).convert('RGBA')); M = np.asarray(Image.open(f[:-5] + '.png').convert('L')); R = P.shape[0] // CH; keep = b.startswith(KEEP); O, Q = np.zeros_like(P), np.zeros_like(M)
        for d in range(8):
            o2, q2 = [], []
            for r in range(R): z = np.s_[r * CH:r * CH + CH, d * CW:d * CW + CW]; O[z], Q[z], a, q = cell(P[z], M[z], keep); o2.append(a); q2.append(q)
            Image.fromarray(np.concatenate(o2)).save('%s/高清/%s-%d.webp' % (H, b, d), quality=86, method=4); Image.fromarray(np.concatenate(q2)).save('%s/高清/%s-%d.png' % (H, b, d), optimize=True)
        Image.fromarray(O).save(H + '/成品/' + b + '.webp', quality=92, method=4); Image.fromarray(Q).save(H + '/成品/' + b + '.png', optimize=True); print(n + 1, '/', len(F), b, round(time.time() - t), '秒', flush=True)
