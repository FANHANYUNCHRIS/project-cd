"""模型減肥（擁有者 2026-12-25 問網頁會不會很重）：把座標、方向、貼圖位置從 4 位元組改成 1～2 位元組，肉眼看不出差別，檔案約剩四成。
用法：python tools/blender/slim.py cafe/models/*.glb。做過的會跳過；cafe/scene.js 的 loadGLB 會還原（accessor 的 extras.q＝[起點…, 每一格多大…]）。Blender 重新輸出後要再跑一次。"""
import array, glob, json, struct, sys
for path in [q for a in sys.argv[1:] for q in glob.glob(a)]:
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    if j['asset'].get('extras', {}).get('slim'): print(path, '已經減過'); continue
    kind = {a: k for m in j['meshes'] for p in m['primitives'] for k, a in p['attributes'].items()}; views, blob = [], bytearray(); worst = 0
    for i, a in enumerate(j['accessors']):
        v = j['bufferViews'][a['bufferView']]; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = kind.get(i); w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        size = {5126: 4, 5125: 4, 5123: 2, 5121: 1}[a['componentType']]; raw = data[at:at + a['count'] * w * size]
        if k in ('POSITION', 'TEXCOORD_0', 'NORMAL'):
            f = array.array('f', raw); lo = [min(f[c::w]) for c in range(w)]; hi = [max(f[c::w]) for c in range(w)]
            if k == 'NORMAL': lo, step, code, a['componentType'] = [-1.0] * w, [1 / 127] * w, 'B', 5121
            else: step, code, a['componentType'] = [max((h - l) / 65535, 1e-12) for l, h in zip(lo, hi)], 'H', 5123
            q = array.array(code, [max(0, min(65535, round((x - lo[t % w]) / step[t % w]))) for t, x in enumerate(f)])
            if k == 'POSITION': worst = max(worst, max(abs(lo[t % w] + y * step[t % w] - x) for t, (x, y) in enumerate(zip(f, q))))
            # 同一軸的數字放一起、只記跟前一個差多少，網站傳輸時壓得更小
            mask = 255 if code == 'B' else 65535; q = array.array(code, [(ch[t] - (ch[t - 1] if t else 0)) & mask for ch in (q[c::w] for c in range(w)) for t in range(len(ch))]); raw = q.tobytes()
            if code == 'H': raw = raw[0::2] + raw[1::2]
            a['extras'] = {'q': [*lo, *step]}; a.pop('min', None); a.pop('max', None)
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw)}); a['bufferView'] = i; a.pop('byteOffset', None); blob += raw
    while len(blob) % 4: blob.append(0)
    j['bufferViews'], j['buffers'] = views, [{'byteLength': len(blob)}]; j['asset']['extras'] = {'slim': 1}; t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    out = struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + blob
    open(path, 'wb').write(out); print(path, len(b), '->', len(out), '最大誤差', round(worst * 1000, 3), '公釐')
