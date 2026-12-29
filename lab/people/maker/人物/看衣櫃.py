"""把零件疊起來看：python -X utf8 看衣櫃.py 輸出.png 縮放 "零件,零件,…" ["…"] [-r 列] [-d 方向,方向]"""
import os, sys
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)) + '/office/'; a = sys.argv[1:]; r = 0; D = range(8)
if '-r' in a: k = a.index('-r'); r = int(a[k + 1]); del a[k:k + 2]
if '-d' in a: k = a.index('-d'); D = [int(x) for x in a[k + 1].split(',')]; del a[k:k + 2]
CW, CH = 432, 700; rows = []
for combo in a[2:]:
    g = np.full((CH, CW * 8, 3), (150., 190., 170.))
    for n in combo.split(','):
        if not n: continue
        im = np.asarray(Image.open(H + n + '.webp').convert('RGBA')).astype(float); im = im[r * CH:(r + 1) * CH] if im.shape[0] > CH else im; k = im[..., 3:] / 255; g = g * (1 - k) + im[..., :3] * k
    rows.append(np.hstack([g[:, d * CW:d * CW + CW] for d in D]))
im = Image.fromarray(np.vstack(rows).astype(np.uint8)); s = float(a[1]); im.resize((int(im.width * s), int(im.height * s)), 3).save(a[0])
