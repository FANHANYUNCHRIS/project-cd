# -*- coding: utf-8 -*-
"""一樓商品精細模型（Blender 5.3）：原點於底部中心 (x=0, z=0, y=0)，正面朝 +z。"""
import math
import random

NAMES = [
    '麵包-可頌',
    '麵包-菠蘿',
    '麵包-甜甜圈',
    '麵包-肉桂捲',
    '麵包-水果丹麥',
    '麵包-山形吐司',
    '麵包-貝果',
    '麵包-紅豆',
    '麵包-蔥花',
    '麵包-肉鬆',
    '麵包-法國長棍',
    '麵包-鄉村圓麵包',
    '麵包-扭結',
    '麵包-奶油捲',
    '麵包-磅蛋糕',
    '豆袋0',
    '豆袋1',
    '禮盒0',
    '禮盒1',
]

# 新材質（線性 RGB 與粗糙度），不覆蓋 build.py 既有材質名
COLORS = {
    'crumb':      ((0.89, 0.76, 0.49), 0.88),
    'pale':       ((0.85, 0.66, 0.33), 0.78),
    'cookie':     ((0.77, 0.48, 0.14), 0.72),
    'bread':      ((0.64, 0.29, 0.064), 0.73),
    'crust':      ((0.45, 0.145, 0.022), 0.54),
    'toast':      ((0.24, 0.055, 0.008), 0.48),
    'rye':        ((0.15, 0.042, 0.010), 0.58),
    'flour':      ((0.90, 0.87, 0.80), 0.95),
    'cinnamon':   ((0.082, 0.020, 0.006), 0.50),
    'icing':      ((0.95, 0.92, 0.86), 0.30),
    'custard':    ((0.88, 0.57, 0.085), 0.35),
    'red':        ((0.66, 0.042, 0.048), 0.34),
    'apricot':    ((0.86, 0.35, 0.038), 0.35),
    'green':      ((0.075, 0.36, 0.042), 0.40),
    'scallion':   ((0.042, 0.25, 0.035), 0.54),
    'scallion_w': ((0.78, 0.67, 0.30), 0.44),
    'floss':      ((0.45, 0.14, 0.024), 0.94),
    'floss_hi':   ((0.61, 0.24, 0.050), 0.92),
    'sesame':     ((0.015, 0.013, 0.011), 0.46),
    'salt':       ((0.94, 0.94, 0.92), 0.28),
    'kraft':      ((0.52, 0.29, 0.12), 0.85),
    'satin':      ((0.94, 0.93, 0.90), 0.26),
}

TAU = math.pi * 2.0


def _catmull(ctrl, sub, cyclic=False):
    d = len(ctrl[0])
    k = len(ctrl)
    if k == 2 and not cyclic:
        n = max(2, sub + 1)
        return [
            tuple(ctrl[0][j] * (1.0 - i / (n - 1)) + ctrl[1][j] * (i / (n - 1)) for j in range(d))
            for i in range(n)
        ]
    out = []
    if cyclic:
        for i in range(k):
            p0, p1, p2, p3 = ctrl[(i - 1) % k], ctrl[i], ctrl[(i + 1) % k], ctrl[(i + 2) % k]
            for s in range(sub):
                t = s / sub
                t2, t3 = t * t, t * t * t
                out.append(tuple(
                    0.5 * ((2.0 * p1[j]) + (-p0[j] + p2[j]) * t
                           + (2.0 * p0[j] - 5.0 * p1[j] + 4.0 * p2[j] - p3[j]) * t2
                           + (-p0[j] + 3.0 * p1[j] - 3.0 * p2[j] + p3[j]) * t3)
                    for j in range(d)
                ))
        return out
    first = tuple(2.0 * ctrl[0][j] - ctrl[1][j] for j in range(d))
    last = tuple(2.0 * ctrl[-1][j] - ctrl[-2][j] for j in range(d))
    ext = [first] + list(ctrl) + [last]
    for i in range(k - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        for s in range(sub):
            t = s / sub
            t2, t3 = t * t, t * t * t
            out.append(tuple(
                0.5 * ((2.0 * p1[j]) + (-p0[j] + p2[j]) * t
                       + (2.0 * p0[j] - 5.0 * p1[j] + 4.0 * p2[j] - p3[j]) * t2
                       + (-p0[j] + 3.0 * p1[j] - 3.0 * p2[j] + p3[j]) * t3)
                for j in range(d)
            ))
    out.append(tuple(ctrl[-1]))
    return out


def _frames(pts, api, cyclic=False, up_hint=(0.0, 1.0, 0.0)):
    Vector, Matrix = api['Vector'], api['Matrix']
    P = [Vector(p) for p in pts]
    m = len(P)
    if cyclic:
        T = [(P[(i + 1) % m] - P[(i - 1) % m]).normalized() for i in range(m)]
    else:
        T = [(P[min(i + 1, m - 1)] - P[max(i - 1, 0)]).normalized() for i in range(m)]
    for i in range(m):
        if T[i].length < 1e-6:
            T[i] = Vector((1.0, 0.0, 0.0))
    up = Vector(up_hint).normalized()
    if abs(T[0].dot(up)) > 0.92:
        up = Vector((0.0, 0.0, 1.0)) if abs(T[0].z) < 0.9 else Vector((1.0, 0.0, 0.0))
    side = T[0].cross(up).normalized()
    up = side.cross(T[0]).normalized()
    res = [(P[0], T[0], side, up)]
    for i in range(1, m):
        ax = T[i - 1].cross(T[i])
        al = ax.length
        if al > 1e-6:
            ang = math.atan2(al, max(-1.0, min(1.0, T[i - 1].dot(T[i]))))
            up = (Matrix.Rotation(ang, 3, ax / al) @ up).normalized()
        side = T[i].cross(up)
        if side.length < 1e-6:
            side = T[i].orthogonal()
        side = side.normalized()
        up = side.cross(T[i]).normalized()
        res.append((P[i], T[i], side, up))
    return res


def _loft(api, mat_name, rings, cyclic=False, cap=True, fan0=False, fan1=False,
          tip0=None, tip1=None, smooth=True):
    bmesh = api['bmesh']
    bm = bmesh.new()
    n = len(rings[0])
    vr = [[bm.verts.new((x, -z, y)) for x, y, z in r] for r in rings]
    m = len(vr)
    lim = m if cyclic else m - 1
    for k in range(lim):
        a, b = vr[k], vr[(k + 1) % m]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if not cyclic and cap:
        if tip0 is not None or fan0:
            if tip0 is None:
                r0 = rings[0]
                tip0 = (sum(p[0] for p in r0) / n, sum(p[1] for p in r0) / n, sum(p[2] for p in r0) / n)
            v0 = bm.verts.new((tip0[0], -tip0[2], tip0[1]))
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((vr[0][j], vr[0][i], v0))
        else:
            bm.faces.new(vr[0][::-1])
        if tip1 is not None or fan1:
            if tip1 is None:
                r1 = rings[-1]
                tip1 = (sum(p[0] for p in r1) / n, sum(p[1] for p in r1) / n, sum(p[2] for p in r1) / n)
            v1 = bm.verts.new((tip1[0], -tip1[2], tip1[1]))
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((vr[-1][i], vr[-1][j], v1))
        else:
            bm.faces.new(vr[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return api['put'](bm, mat_name, True, smooth)


def _sweep_data(api, ctrl, sub=3, cyclic=False, up_hint=(0.0, 1.0, 0.0)):
    smp = _catmull(ctrl, sub, cyclic=cyclic)
    pts = [(s[0], s[1], s[2]) for s in smp]
    frs = _frames(pts, api, cyclic=cyclic, up_hint=up_hint)
    return smp, frs


def _sweep(api, mat_name, ctrl, sub=3, n=12, cyclic=False, twist0=0.0, twist1=0.0,
           floor_y=None, shape_fn=None, tip_ext=0.0025, up_hint=(0.0, 1.0, 0.0), smooth=True):
    smp, frs = _sweep_data(api, ctrl, sub=sub, cyclic=cyclic, up_hint=up_hint)
    m = len(smp)
    rings = []
    for k in range(m):
        p, _, side, up = frs[k]
        rh = max(0.001, smp[k][3])
        rv = max(0.001, smp[k][4])
        u = k / max(1, m - 1)
        tw = twist0 + (twist1 - twist0) * u
        ring = []
        for i in range(n):
            ang = TAU * i / n + tw
            sh, sv, dy = shape_fn(u, ang, k) if shape_fn else (1.0, 1.0, 0.0)
            v = p + side * (rh * sh * math.cos(ang)) + up * (rv * sv * math.sin(ang))
            vy = v.y + dy
            if floor_y is not None and vy < floor_y:
                vy = floor_y
            ring.append((v.x, vy, v.z))
        rings.append(ring)
    tip0 = tip1 = None
    if not cyclic and tip_ext is not None and tip_ext > 0.0:
        p0, t0, _, _ = frs[0]
        p1, t1, _, _ = frs[-1]
        q0 = p0 - t0 * tip_ext
        q1 = p1 + t1 * tip_ext
        y0 = max(floor_y, q0.y) if floor_y is not None else q0.y
        y1 = max(floor_y, q1.y) if floor_y is not None else q1.y
        tip0 = (q0.x, y0, q0.z)
        tip1 = (q1.x, y1, q1.z)
    return _loft(api, mat_name, rings, cyclic=cyclic, fan0=(tip0 is None), fan1=(tip1 is None),
                 tip0=tip0, tip1=tip1, smooth=smooth)


def _cuff(api, mat_name, smp, frs, i0, i1, n_arc=5, a0=0.45, a1=2.69,
          thick=0.0026, sink=0.0009, floor_y=0.0):
    rings = []
    span = max(1, i1 - i0)
    for k in range(i0, i1 + 1):
        p, _, side, up = frs[k]
        rh, rv = max(0.001, smp[k][3]), max(0.001, smp[k][4])
        uk = (k - i0) / span
        env_u = 0.25 + 0.75 * math.sin(math.pi * uk)
        ring = []
        for j in range(n_arc):
            vj = j / max(1, n_arc - 1)
            ang = a0 + (a1 - a0) * vj
            env = env_u * (0.3 + 0.7 * math.sin(math.pi * vj))
            v = p + side * ((rh + thick * env) * math.cos(ang)) + up * ((rv + thick * env) * math.sin(ang))
            ring.append((v.x, max(floor_y, v.y), v.z))
        for j in range(n_arc - 1, -1, -1):
            vj = j / max(1, n_arc - 1)
            ang = a0 + (a1 - a0) * vj
            v = p + side * (max(0.0008, rh - sink) * math.cos(ang)) + up * (max(0.0008, rv - sink) * math.sin(ang))
            ring.append((v.x, max(floor_y, v.y), v.z))
        rings.append(ring)
    return _loft(api, mat_name, rings, fan0=True, fan1=True)


def _rrect(w, d, y, r, nc=4, cx=0.0, cz=0.0, pleat=0.0, pleat_n=12):
    rc = min(r, w * 0.44, d * 0.44)
    hw, hd = w * 0.5 - rc, d * 0.5 - rc
    pts = []
    signs = ((1.0, 1.0), (-1.0, 1.0), (-1.0, -1.0), (1.0, -1.0))
    for c in range(4):
        a0 = c * math.pi * 0.5
        sx, sz = signs[c]
        ox, oz = cx + sx * hw, cz + sz * hd
        for j in range(nc):
            a = a0 + (math.pi * 0.5) * (j / max(1, nc - 1))
            px = ox + rc * math.cos(a)
            pz = oz + rc * math.sin(a)
            if pleat != 0.0:
                ang = math.atan2(pz - cz, px - cx)
                sc = 1.0 + pleat * math.cos(pleat_n * ang)
                px = cx + (px - cx) * sc
                pz = cz + (pz - cz) * sc
            pts.append((px, y, pz))
    return pts


def _oval_dome(api, mat_name, rx, rz, y0, h, n=24, m=5, cx=0.0, cz=0.0,
               dimple=0.0, bump_fn=None, fan0=False):
    rings = []
    for k in range(m):
        v = k / m
        ang_p = v * math.pi * 0.46
        rad = math.cos(ang_p)
        yy = y0 + h * math.sin(ang_p)
        if dimple != 0.0 and rad < 0.55:
            yy -= dimple * (1.0 - rad / 0.55) ** 2
        ring = []
        for i in range(n):
            a = TAU * i / n
            b = bump_fn(a, v) if bump_fn else 1.0
            ring.append((cx + rx * rad * b * math.cos(a), max(0.0, yy), cz + rz * rad * b * math.sin(a)))
        rings.append(ring)
    top_y = y0 + h - dimple
    return _loft(api, mat_name, rings, fan0=fan0, tip1=(cx, top_y, cz))


def _seed_piece(api, mat_name, cx, cy, cz, yaw, pitch, lx, ly, lz, n=6):
    cy_a, sy_a = math.cos(yaw), math.sin(yaw)
    cp, sp = math.cos(pitch), math.sin(pitch)

    def tr(u, v, w):
        u1 = u * cp - v * sp
        v1 = u * sp + v * cp
        return (cx + u1 * cy_a - w * sy_a, max(0.0005, cy + v1), cz + u1 * sy_a + w * cy_a)

    rings = []
    for s, sc in ((-0.36, 0.72), (0.28, 0.80)):
        ring = []
        for i in range(n):
            a = TAU * i / n
            ring.append(tr(s * lx, ly * sc * math.sin(a), lz * sc * math.cos(a)))
        rings.append(ring)
    return _loft(api, mat_name, rings, tip0=tr(-lx, 0.0, 0.0), tip1=tr(lx, 0.0, 0.0))


def _cube_chip(api, mat_name, cx, cy, cz, sx, sy, sz, yaw=0.0, tilt=0.0):
    ca, sa = math.cos(yaw), math.sin(yaw)
    ct, st = math.cos(tilt), math.sin(tilt)

    def tr(u, v, w):
        v1 = v * ct - w * st
        w1 = v * st + w * ct
        return (cx + u * ca - w1 * sa, max(0.0004, cy + v1), cz + u * sa + w1 * ca)

    rings = []
    for vy in (-sy * 0.5, sy * 0.5):
        rings.append([
            tr(sx * 0.5, vy, sz * 0.5),
            tr(-sx * 0.5, vy, sz * 0.5),
            tr(-sx * 0.5, vy, -sz * 0.5),
            tr(sx * 0.5, vy, -sz * 0.5),
        ])
    return _loft(api, mat_name, rings, smooth=False)


# ───── 1. 麵包-可頌（外框約 0.242 × 0.088 × 0.118；Goods105: 0.254 × 0.090 × 0.123）
def _croissant(api):
    L = []
    ctrl = [
        (-0.111, 0.015, -0.049, 0.011, 0.010),
        (-0.088, 0.024, -0.022, 0.023, 0.022),
        (-0.050, 0.036, 0.005, 0.035, 0.035),
        (0.000, 0.043, 0.014, 0.042, 0.043),
        (0.050, 0.036, 0.005, 0.035, 0.035),
        (0.088, 0.024, -0.022, 0.023, 0.022),
        (0.111, 0.015, -0.049, 0.011, 0.010),
    ]

    def tier_shape(u, ang, _k):
        s = abs(u * 2.0 - 1.0)
        # 七段捲皮階梯紋與酥皮細摺
        step = 0.0
        for b in (0.16, 0.37, 0.61):
            d = s - b
            if -0.055 < d < 0.045:
                step += 0.085 * (1.0 - abs(d + 0.005) / 0.055)
        top_w = 0.45 + 0.55 * max(0.0, math.sin(ang))
        flake = 1.0 + step * top_w + 0.022 * math.cos(9.0 * ang)
        flat = 0.86 if math.sin(ang) < -0.2 else 1.0
        return (flake, flake * flat, 0.0)

    L.append(_sweep(api, 'bread', ctrl, sub=4, n=14, floor_y=0.001, shape_fn=tier_shape, tip_ext=0.006))
    # 底部淺烤色貼盤墊
    base_ctrl = [
        (-0.076, 0.006, -0.014, 0.016, 0.006),
        (-0.038, 0.006, 0.006, 0.025, 0.007),
        (0.000, 0.006, 0.014, 0.030, 0.007),
        (0.038, 0.006, 0.006, 0.025, 0.007),
        (0.076, 0.006, -0.014, 0.016, 0.006),
    ]
    L.append(_sweep(api, 'pale', base_ctrl, sub=3, n=8, floor_y=0.0, tip_ext=0.003))
    # 三道外層金褐捲皮鞍片與頂部深焦糖烤色
    smp, frs = _sweep_data(api, ctrl, sub=4)
    for i0, i1, th in ((5, 8, 0.0028), (10, 14, 0.0034), (16, 19, 0.0028)):
        L.append(_cuff(api, 'crust', smp, frs, i0, i1, n_arc=5, a0=0.22, a1=2.92, thick=th))
    L.append(_cuff(api, 'toast', smp, frs, 11, 13, n_arc=5, a0=0.55, a1=2.59, thick=0.0044))
    return L


# ───── 2. 麵包-菠蘿（外框約 0.172 × 0.084 × 0.172；Goods105: 0.176 × 0.084 × 0.176）
def _pineapple_bun(api):
    L = []
    lathe = api['lathe']
    L.append(lathe('pale', 0.0, 0.0, 0.0, [(0.064, 0.0), (0.073, 0.004), (0.076, 0.011)], n=20))
    L.append(lathe('bread', 0.0, 0.0, 0.008, [(0.074, 0.0), (0.082, 0.010), (0.083, 0.018), (0.077, 0.025)], n=22))
    L.append(_oval_dome(api, 'pale', 0.085, 0.085, 0.020, 0.059, n=24, m=5))

    def hd(x, z):
        q = max(0.0, 1.0 - (x * x + z * z) / (0.086 * 0.086))
        return 0.020 + 0.059 * math.sqrt(q)

    p = 0.0325
    hs = p * 0.42
    c45 = math.sqrt(0.5)
    r_lim = 0.0845
    offs = (
        (1.0, 0.0), (1.0, 1.0), (0.0, 1.0), (-1.0, 1.0),
        (-1.0, 0.0), (-1.0, -1.0), (0.0, -1.0), (1.0, -1.0),
    )

    def uv_xz(u, v):
        x = (u - v) * c45
        z = (u + v) * c45
        r = math.hypot(x, z)
        if r > r_lim:
            x *= r_lim / r
            z *= r_lim / r
        return x, z

    for gi in range(-2, 3):
        for gj in range(-2, 3):
            if gi * gi + gj * gj > 5:
                continue
            u0, v0 = gi * p, gj * p
            cx, cz = uv_xz(u0, v0)
            r0, r1 = [], []
            for du, dv in offs:
                k = 0.92 if (du != 0.0 and dv != 0.0) else 1.0
                bx, bz = uv_xz(u0 + du * hs * 1.04 * k, v0 + dv * hs * 1.04 * k)
                tx, tz = uv_xz(u0 + du * hs * 0.80 * k, v0 + dv * hs * 0.80 * k)
                r0.append((bx, max(0.018, hd(bx, bz) - 0.0024), bz))
                r1.append((tx, hd(tx, tz) + 0.0027, tz))
            mat_d = 'crust' if (gi * gi + gj * gj <= 1) else 'cookie'
            L.append(_loft(api, mat_d, [r0, r1], fan0=True, tip1=(cx, hd(cx, cz) + 0.0041, cz)))
    return L


# ───── 3. 麵包-甜甜圈（外框約 0.168 × 0.063 × 0.168；Goods105: 0.169 × 0.064 × 0.169）
def _donut(api):
    L = []
    R, rh, rv, yc = 0.052, 0.031, 0.028, 0.028
    # 炸麵糰本體
    rings = []
    for k in range(24):
        a = TAU * k / 24
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for j in range(10):
            b = TAU * j / 10
            rr = R + rh * math.cos(b)
            yy = max(0.0, yc + rv * math.sin(b))
            ring.append((rr * ca, yy, rr * sa))
        rings.append(ring)
    L.append(_loft(api, 'bread', rings, cyclic=True))
    # 中腰淺色炸線
    w_rings = []
    for k in range(24):
        a = TAU * k / 24
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for b, off in ((-0.19, -0.0008), (-0.08, 0.0007), (0.08, 0.0007), (0.19, -0.0008), (0.0, -0.0028)):
            rr = R + (rh + off) * math.cos(b)
            yy = yc + (rv + off) * math.sin(b)
            ring.append((rr * ca, yy, rr * sa))
        w_rings.append(ring)
    L.append(_loft(api, 'pale', w_rings, cyclic=True))
    # 草莓粉紅垂流糖霜（封閉薄殼）
    g_rings = []
    for k in range(28):
        a = TAU * k / 28
        ca, sa = math.cos(a), math.sin(a)
        drip_o = 0.14 + 0.16 * max(0.0, math.sin(5.0 * a + 0.6) * 0.65 + math.sin(8.0 * a + 1.9) * 0.45)
        drip_i = 0.08 + 0.10 * max(0.0, math.sin(6.0 * a + 2.2))
        b0 = -drip_o
        b1 = math.pi + drip_i
        ring = []
        for j in range(5):
            vj = j / 4.0
            b = b0 + (b1 - b0) * vj
            th = 0.0022 + 0.0014 * math.sin(math.pi * vj)
            rr = R + (rh + th) * math.cos(b)
            yy = yc + (rv + th) * math.sin(b)
            ring.append((rr * ca, yy, rr * sa))
        for j in range(3, 0, -1):
            vj = j / 4.0
            b = b0 + (b1 - b0) * vj
            rr = R + (rh - 0.0012) * math.cos(b)
            yy = yc + (rv - 0.0012) * math.sin(b)
            ring.append((rr * ca, yy, rr * sa))
        g_rings.append(ring)
    L.append(_loft(api, 'pink', g_rings, cyclic=True))
    # 彩色糖粒
    rng = random.Random(103)
    mats = ('white', 'choco', 'custard')
    for i in range(12):
        a = TAU * i / 12 + rng.uniform(-0.16, 0.16)
        b = math.pi * 0.5 + rng.uniform(-0.46, 0.46)
        rr = R + (rh + 0.0034) * math.cos(b)
        yy = yc + (rv + 0.0036) * math.sin(b)
        yaw = rng.uniform(0.0, TAU)
        L.append(_seed_piece(api, mats[i % 3], rr * math.cos(a), yy, rr * math.sin(a),
                             yaw, 0.08 * math.cos(b), 0.0068, 0.0023, 0.0023, n=5))
    return L


# ───── 4. 麵包-肉桂捲（外框約 0.154 × 0.069 × 0.154；Goods105: 0.154 × 0.070 × 0.154）
def _cinnamon_roll(api):
    L = []
    lathe = api['lathe']
    L.append(lathe('pale', 0.0, 0.0, 0.0, [(0.068, 0.0), (0.074, 0.004), (0.076, 0.011)], n=24))
    # 略帶收尾鼓起的外圈麵糰身
    b_rings = []
    for h, r0 in ((0.008, 0.074), (0.020, 0.0765), (0.036, 0.0755), (0.047, 0.073), (0.051, 0.066)):
        ring = []
        for i in range(24):
            a = TAU * i / 24
            tail = 1.0 + 0.022 * math.exp(-((a - 1.1) ** 2) / 0.35)
            ring.append((r0 * tail * math.cos(a), h, r0 * tail * math.sin(a)))
        b_rings.append(ring)
    L.append(_loft(api, 'bread', b_rings))
    # 頂部螺旋麵糰捲紋與肉桂黑糖溝槽
    d_ctrl, c_ctrl = [], []
    turns = 3.05
    for k in range(17):
        u = k / 16.0
        a = u * turns * TAU + 0.6
        rd = 0.065 * (1.0 - 0.87 * u)
        yd = 0.048 + 0.011 * u
        w = 0.0088 * (1.0 - 0.25 * u)
        d_ctrl.append((rd * math.cos(a), yd, rd * math.sin(a), w, 0.0068))
        if k < 15:
            rc = max(0.005, rd - 0.0058)
            c_ctrl.append((rc * math.cos(a + 0.18), yd + 0.0008, rc * math.sin(a + 0.18), 0.0046, 0.0052))
    L.append(_sweep(api, 'crust', d_ctrl, sub=2, n=7, tip_ext=0.003))
    L.append(_sweep(api, 'cinnamon', c_ctrl, sub=2, n=5, tip_ext=0.002))
    # 奶霜糖霜交錯淋醬（四道順著螺旋拱頂自然垂落）
    for zz, x_span in ((-0.032, 0.050), (-0.011, 0.060), (0.011, 0.060), (0.032, 0.050)):
        ic_ctrl = []
        for s in (-1.0, 0.0, 1.0):
            xx = s * x_span
            zz_p = zz + 0.005 * s
            rad = math.hypot(xx, zz_p)
            yy = 0.0665 - 0.0125 * min(1.0, rad / 0.066)
            ic_ctrl.append((xx, yy, zz_p, 0.0038, 0.0024))
        L.append(_sweep(api, 'icing', ic_ctrl, sub=3, n=5, tip_ext=0.002))
    return L


# ───── 5. 麵包-水果丹麥（外框約 0.146 × 0.059 × 0.146；Goods105: 0.146 × 0.060 × 0.146）
def _fruit_danish(api):
    L = []
    # 底層酥皮
    L.append(_loft(api, 'pale', [
        _rrect(0.136, 0.136, 0.000, 0.018, nc=4),
        _rrect(0.143, 0.143, 0.006, 0.020, nc=4),
        _rrect(0.142, 0.142, 0.012, 0.020, nc=4),
    ]))
    # 千層開酥側壁（三道層次凹線）
    L.append(_loft(api, 'bread', [
        _rrect(0.142, 0.142, 0.010, 0.020, nc=5),
        _rrect(0.146, 0.146, 0.016, 0.021, nc=5),
        _rrect(0.141, 0.141, 0.020, 0.020, nc=5),
        _rrect(0.146, 0.146, 0.025, 0.021, nc=5),
        _rrect(0.142, 0.142, 0.029, 0.020, nc=5),
        _rrect(0.138, 0.138, 0.032, 0.020, nc=5),
    ]))
    # 丹麥折邊酥框（四角微鼓）
    rim_ctrl = []
    for c in range(8):
        a = TAU * c / 8
        corner = (c % 2 == 1)
        rad = 0.067 if corner else 0.056
        yy = 0.037 if corner else 0.034
        rh = 0.0125 if corner else 0.011
        rv = 0.0072 if corner else 0.0060
        rim_ctrl.append((rad * math.cos(a), yy, rad * math.sin(a), rh, rv))
    L.append(_sweep(api, 'crust', rim_ctrl, sub=3, n=7, cyclic=True))
    # 中央卡士達餡
    L.append(_oval_dome(api, 'custard', 0.050, 0.050, 0.024, 0.015, n=16, m=4))
    # 兩瓣草莓
    for sx, sz, yaw in ((-0.019, -0.014, 0.55), (0.020, 0.016, -2.35)):
        sb_ctrl = [
            (sx - 0.010 * math.cos(yaw), 0.038, sz - 0.010 * math.sin(yaw), 0.007, 0.005),
            (sx, 0.044, sz, 0.013, 0.009),
            (sx + 0.012 * math.cos(yaw), 0.051, sz + 0.012 * math.sin(yaw), 0.008, 0.006),
        ]
        L.append(_sweep(api, 'red', sb_ctrl, sub=3, n=7, tip_ext=0.004))
    # 兩片水蜜桃果瓣與一片奇異果瓣
    for mat_f, cx, cz, a0, rad in (
        ('apricot', 0.020, -0.017, -0.7, 0.019),
        ('apricot', 0.025, -0.004, -0.4, 0.018),
        ('green', -0.021, 0.017, 2.2, 0.019),
    ):
        w_ctrl = []
        for s in (-0.8, 0.0, 0.8):
            aa = a0 + s * 0.65
            w_ctrl.append((cx + rad * 0.65 * math.cos(aa), 0.041 + 0.005 * (1.0 - s * s),
                           cz + rad * 0.65 * math.sin(aa), 0.0075, 0.0042))
        L.append(_sweep(api, mat_f, w_ctrl, sub=2, n=6, tip_ext=0.002))
    # 兩顆藍莓點綴
    for bx, bz in ((-0.002, 0.001), (-0.005, -0.024)):
        L.append(_oval_dome(api, 'glaze', 0.0075, 0.0075, 0.036, 0.011, n=10, m=3, cx=bx, cz=bz, dimple=0.0015))
    return L


# ───── 6. 麵包-山形吐司（外框約 0.213 × 0.138 × 0.112；Goods105: 0.214 × 0.138 × 0.114）
def _mountain_toast(api):
    L = []

    def tin_ring(w, d, y, r=0.009, indent=0.0025):
        pts = []
        # 上下長邊各 9 點（含三峰交界微縮腰線），左右短邊各 5 點，共 28 點
        for i in range(9):
            u = -1.0 + 2.0 * i / 8.0
            x = u * (w * 0.5 - r * 0.4)
            waist = indent * (math.exp(-((abs(x) - 0.034) ** 2) / 0.00018))
            pts.append((x, y, d * 0.5 - waist))
        for j in range(5):
            v = 1.0 - 2.0 * (j + 0.5) / 5.0
            pts.append((w * 0.5, y, v * (d * 0.5 - r)))
        for i in range(9):
            u = 1.0 - 2.0 * i / 8.0
            x = u * (w * 0.5 - r * 0.4)
            waist = indent * (math.exp(-((abs(x) - 0.034) ** 2) / 0.00018))
            pts.append((x, y, -d * 0.5 + waist))
        for j in range(5):
            v = -1.0 + 2.0 * (j + 0.5) / 5.0
            pts.append((-w * 0.5, y, v * (d * 0.5 - r)))
        return pts

    L.append(_loft(api, 'pale', [
        tin_ring(0.194, 0.098, 0.000, indent=0.001),
        tin_ring(0.198, 0.102, 0.005, indent=0.0015),
        tin_ring(0.199, 0.103, 0.011, indent=0.002),
    ]))
    # 烤模切邊直壁吐司身
    L.append(_loft(api, 'bread', [
        tin_ring(0.198, 0.102, 0.009),
        tin_ring(0.201, 0.104, 0.032),
        tin_ring(0.205, 0.106, 0.060),
        tin_ring(0.208, 0.108, 0.078),
        tin_ring(0.204, 0.105, 0.081),
    ]))
    # 烤模口釜伸淺色撕裂切邊帶
    L.append(_loft(api, 'crumb', [
        tin_ring(0.205, 0.106, 0.077, indent=0.003),
        tin_ring(0.210, 0.110, 0.082, indent=0.0035),
        tin_ring(0.204, 0.106, 0.087, indent=0.003),
    ]))
    # 三座相連山形圓頂（中峰略高，頂層深烤色與底層曲面無縫銜接）
    for px, rx, h_dome in ((-0.068, 0.0385, 0.052), (0.0, 0.041, 0.056), (0.068, 0.0385, 0.052)):
        L.append(_oval_dome(api, 'crust', rx, 0.0555, 0.081, h_dome, n=18, m=5, cx=px))
        L.append(_oval_dome(api, 'toast', rx * 0.78, 0.0433, 0.081 + h_dome * 0.62,
                            h_dome * 0.395, n=14, m=3, cx=px))
    return L


# ───── 7. 麵包-貝果（外框約 0.162 × 0.057 × 0.162；Goods105: 0.162 × 0.057 × 0.162）
def _bagel(api):
    L = []
    R, rh, rv, yc = 0.0495, 0.031, 0.0285, 0.0285
    # 光滑水煮烘烤環身（含揉合處些微手作胖瘦變化）
    rings = []
    for k in range(28):
        a = TAU * k / 28
        ca, sa = math.cos(a), math.sin(a)
        hand = 1.0 - 0.04 * math.cos(a - 0.8)
        ring = []
        for j in range(14):
            b = TAU * j / 14
            rr = R + rh * hand * math.cos(b)
            yy = max(0.0, yc + rv * hand * math.sin(b))
            ring.append((rr * ca, yy, rr * sa))
        rings.append(ring)
    L.append(_loft(api, 'bread', rings, cyclic=True))
    # 底部淺烤色貼盤圈
    b_rings = []
    for k in range(24):
        a = TAU * k / 24
        ca, sa = math.cos(a), math.sin(a)
        hand = 1.0 - 0.04 * math.cos(a - 0.8)
        ring = []
        for j in range(5):
            b = TAU * j / 5
            rr = R + 0.017 * hand * math.cos(b)
            yy = max(0.0, 0.0045 + 0.0045 * math.sin(b))
            ring.append((rr * ca, yy, rr * sa))
        b_rings.append(ring)
    L.append(_loft(api, 'pale', b_rings, cyclic=True))
    # 頂部光滑深金褐烤色冠面
    t_rings = []
    for k in range(28):
        a = TAU * k / 28
        ca, sa = math.cos(a), math.sin(a)
        hand = 1.0 - 0.04 * math.cos(a - 0.8)
        ring = []
        b0, b1 = 0.42, math.pi - 0.42
        for j in range(4):
            vj = j / 3.0
            b = b0 + (b1 - b0) * vj
            th = -0.0004 + 0.0018 * math.sin(math.pi * vj)
            rr = R + (rh * hand + th) * math.cos(b)
            yy = yc + (rv * hand + th) * math.sin(b)
            ring.append((rr * ca, yy, rr * sa))
        for j in range(2, 0, -1):
            vj = j / 3.0
            b = b0 + (b1 - b0) * vj
            rr = R + (rh * hand - 0.0015) * math.cos(b)
            yy = yc + (rv * hand - 0.0015) * math.sin(b)
            ring.append((rr * ca, yy, rr * sa))
        t_rings.append(ring)
    L.append(_loft(api, 'crust', t_rings, cyclic=True))
    return L


# ───── 8. 麵包-紅豆（外框約 0.162 × 0.067 × 0.162；Goods105: 0.162 × 0.068 × 0.162）
def _red_bean_bun(api):
    L = []
    lathe = api['lathe']
    L.append(lathe('pale', 0.0, 0.0, 0.0, [(0.065, 0.0), (0.074, 0.005), (0.077, 0.012)], n=24))
    L.append(lathe('bread', 0.0, 0.0, 0.010, [
        (0.076, 0.0), (0.0805, 0.010), (0.081, 0.019), (0.078, 0.026), (0.0745, 0.030)
    ], n=28))
    # 頂部蛋液金褐烤色與中央肚臍微凹
    L.append(_oval_dome(api, 'crust', 0.076, 0.076, 0.038, 0.0275, n=28, m=6, dimple=0.0058))
    # 中央凹處黑芝麻印記
    rng = random.Random(108)
    spots = [(0.0, 0.0)]
    for i in range(6):
        a = TAU * i / 6 + 0.2
        spots.append((0.0075 * math.cos(a), 0.0075 * math.sin(a)))
    for i in range(12):
        a = TAU * i / 12 + 0.1
        rad = 0.0155 + rng.uniform(-0.002, 0.0025)
        spots.append((rad * math.cos(a), rad * math.sin(a)))
    for sx, sz in spots:
        rr = math.hypot(sx, sz)
        yy = 0.0602 + 0.0046 * min(1.0, (rr / 0.022) ** 1.4)
        L.append(_seed_piece(api, 'sesame', sx, yy, sz, rng.uniform(0.0, TAU), 0.06, 0.0027, 0.0011, 0.0016, n=6))
    return L


# ───── 9. 麵包-蔥花（外框約 0.198 × 0.069 × 0.110；Goods105: 0.200 × 0.070 × 0.112）
def _scallion_bun(api):
    L = []
    # 底部淺烤色橄欖底墊
    b_ctrl = [
        (-0.082, 0.005, 0.0, 0.020, 0.005),
        (-0.045, 0.005, 0.0, 0.040, 0.006),
        (0.000, 0.005, 0.0, 0.046, 0.006),
        (0.045, 0.005, 0.0, 0.040, 0.006),
        (0.082, 0.005, 0.0, 0.020, 0.005),
    ]
    L.append(_sweep(api, 'pale', b_ctrl, sub=3, n=8, floor_y=0.0, tip_ext=0.004))
    # 橄欖形雙頰開槽麵包本體
    ctrl = [
        (-0.094, 0.020, 0.0, 0.014, 0.015),
        (-0.058, 0.027, 0.0, 0.043, 0.027),
        (0.000, 0.029, 0.0, 0.054, 0.030),
        (0.058, 0.027, 0.0, 0.043, 0.027),
        (0.094, 0.020, 0.0, 0.014, 0.015),
    ]

    def groove_shape(u, ang, _k):
        mid = math.sin(math.pi * u)
        # 頂部中央縱向開槽（ang 約 pi/2 時下凹，兩側雙頰鼓起）
        top = max(0.0, math.sin(ang))
        cleft = 1.0 - 0.24 * mid * (top ** 3)
        cheek = 1.0 + 0.07 * mid * (math.sin(2.0 * ang) ** 2) * (1.0 if math.sin(ang) > 0.0 else 0.0)
        return (cheek, cleft, 0.0)

    L.append(_sweep(api, 'bread', ctrl, sub=4, n=14, floor_y=0.001, shape_fn=groove_shape, tip_ext=0.004))
    # 前後雙頰頂層金褐烤色
    for sz in (-1.0, 1.0):
        ck_ctrl = [
            (-0.068, 0.045, sz * 0.018, 0.009, 0.005),
            (0.000, 0.053, sz * 0.026, 0.015, 0.007),
            (0.068, 0.045, sz * 0.018, 0.009, 0.005),
        ]
        L.append(_sweep(api, 'crust', ck_ctrl, sub=4, n=6, tip_ext=0.004))
    # 中央鹹香蛋油醬底
    g_ctrl = [
        (-0.068, 0.047, 0.0, 0.010, 0.004),
        (0.000, 0.052, 0.0, 0.018, 0.005),
        (0.068, 0.047, 0.0, 0.010, 0.004),
    ]
    L.append(_sweep(api, 'scallion_w', g_ctrl, sub=3, n=6, tip_ext=0.003))
    # 切段青蔥圈與蔥白粒
    rng = random.Random(109)
    for i in range(18):
        u = -0.070 + 0.140 * (i / 17.0) + rng.uniform(-0.003, 0.003)
        env = math.sqrt(max(0.15, 1.0 - (u / 0.078) ** 2))
        zz = rng.uniform(-0.017, 0.017) * env
        yy = 0.051 + 0.009 * env + rng.uniform(0.0, 0.004)
        yaw = rng.uniform(0.0, TAU)
        tilt = rng.uniform(-0.45, 0.45)
        mat_s = 'scallion_w' if (i % 5 == 2) else 'scallion'
        ca, sa = math.cos(yaw), math.sin(yaw)
        rings = []
        for s in (-0.0048, 0.0048):
            ring = []
            for j in range(6):
                a = TAU * j / 6
                ru, rv = 0.0042 * math.cos(a), 0.0034 * math.sin(a)
                px = u + s * ca - ru * sa
                pz = zz + s * sa + ru * ca
                py = yy + rv + s * math.sin(tilt) * 0.5
                ring.append((px, py, pz))
            rings.append(ring)
        L.append(_loft(api, mat_s, rings))
    return L


# ───── 10. 麵包-肉鬆（外框約 0.190 × 0.060 × 0.106；Goods105: 0.192 × 0.060 × 0.108）
def _pork_floss_bun(api):
    L = []
    L.append(_oval_dome(api, 'pale', 0.086, 0.047, 0.0, 0.011, n=20, m=2))
    L.append(_oval_dome(api, 'bread', 0.095, 0.053, 0.007, 0.033, n=22, m=4))
    L.append(_oval_dome(api, 'crust', 0.091, 0.050, 0.022, 0.020, n=20, m=3))
    # 沙拉美乃滋微露邊緣
    L.append(_oval_dome(api, 'cream', 0.086, 0.047, 0.031, 0.012, n=20, m=3))
    # 蓬鬆凹凸肉鬆團主體
    def floss_bump(a, v):
        return 1.0 + (0.065 * math.sin(5.0 * a + 4.0 * v)
                      + 0.045 * math.cos(9.0 * a - 6.0 * v)
                      + 0.030 * math.sin(13.0 * a + 2.0 * v)) * (0.35 + 0.65 * v)

    L.append(_oval_dome(api, 'floss', 0.086, 0.048, 0.032, 0.023, n=22, m=6, bump_fn=floss_bump))
    # 表面交錯捲曲肉鬆酥絲與海苔碎
    rng = random.Random(110)
    for i in range(18):
        ang = i * 2.39996 + 0.3
        rad = math.sqrt((i + 0.5) / 18.5)
        cx = 0.072 * rad * math.cos(ang)
        cz = 0.038 * rad * math.sin(ang)
        q = max(0.0, 1.0 - (cx / 0.086) ** 2 - (cz / 0.048) ** 2)
        cy = 0.033 + 0.022 * math.sqrt(q)
        yaw = rng.uniform(0.0, TAU)
        w_ctrl = []
        for s in (-1.0, 0.0, 1.0):
            aa = yaw + s * 0.75
            wx = cx + s * 0.012 * math.cos(aa)
            wz = cz + s * 0.012 * math.sin(aa)
            wy = min(0.058, cy + 0.0022 * (1.0 - 0.5 * s * s) + rng.uniform(-0.0008, 0.0012))
            w_ctrl.append((wx, wy, wz, 0.0036, 0.0022))
        L.append(_sweep(api, 'floss_hi' if (i % 2 == 0) else 'floss', w_ctrl, sub=1, n=4, tip_ext=0.002))
    for i in range(4):
        cx = -0.045 + 0.030 * i
        cz = 0.011 * math.sin(i * 2.1 + 0.5)
        q = max(0.0, 1.0 - (cx / 0.086) ** 2 - (cz / 0.048) ** 2)
        cy = 0.034 + 0.022 * math.sqrt(q)
        L.append(_cube_chip(api, 'sesame', cx, cy, cz, 0.009, 0.0012, 0.006, yaw=i * 1.1, tilt=0.18))
    return L


# ───── 11. 麵包-法國長棍（長軸沿 Z：0.073 × 0.074 × 0.496；Goods105: 0.072 × 0.075 × 0.500）
def _baguette(api):
    L = []
    # 爐底淺烤色長墊
    b_ctrl = [
        (0.0, 0.006, -0.228, 0.015, 0.006),
        (0.0, 0.006, -0.120, 0.026, 0.007),
        (0.0, 0.006, 0.000, 0.027, 0.007),
        (0.0, 0.006, 0.120, 0.026, 0.007),
        (0.0, 0.006, 0.228, 0.015, 0.006),
    ]
    L.append(_sweep(api, 'pale', b_ctrl, sub=3, n=7, floor_y=0.0, tip_ext=0.004))
    # 法國長棍主體（沿 Z 軸，兩端收尖、五處割口微鼓）
    ctrl = [
        (0.0, 0.024, -0.242, 0.013, 0.013),
        (0.0, 0.031, -0.195, 0.028, 0.027),
        (0.0, 0.034, -0.110, 0.0355, 0.0335),
        (0.0, 0.034, 0.000, 0.036, 0.034),
        (0.0, 0.034, 0.110, 0.0355, 0.0335),
        (0.0, 0.031, 0.195, 0.028, 0.027),
        (0.0, 0.024, 0.242, 0.013, 0.013),
    ]

    def bag_shape(u, ang, _k):
        swell = 1.0 + 0.028 * math.cos(10.0 * math.pi * u) * math.sin(math.pi * u)
        flat = 0.88 if math.sin(ang) < -0.25 else 1.0
        return (swell, swell * flat, 0.0)

    L.append(_sweep(api, 'crust', ctrl, sub=4, n=13, floor_y=0.001, shape_fn=bag_shape, tip_ext=0.006))
    # 五道重疊斜割口（淺色裂開內裡 + 翻起深焦耳 grigne）
    for idx in range(5):
        zc = -0.150 + 0.075 * idx
        p_ctrl, e_ctrl = [], []
        for s in (-1.0, 0.0, 1.0):
            zz = zc + s * 0.037
            xx = s * 0.0125
            yy = 0.0645 - 0.0035 * s * s
            w = 0.0095 * (1.0 - 0.42 * s * s)
            p_ctrl.append((xx - 0.0015, yy, zz, w, 0.0042))
            e_ctrl.append((xx + 0.0055, yy + 0.0038 * (1.0 - 0.35 * s * s), zz,
                           0.0048 * (1.0 - 0.38 * s * s), 0.0045))
        L.append(_sweep(api, 'pale', p_ctrl, sub=2, n=5, tip_ext=0.004))
        L.append(_sweep(api, 'toast', e_ctrl, sub=2, n=5, tip_ext=0.004))
    return L


# ───── 12. 麵包-鄉村圓麵包（外框約 0.228 × 0.097 × 0.228；Goods105: 0.228 × 0.097 × 0.228）
def _country_boule(api):
    L = []
    lathe = api['lathe']
    L.append(lathe('bread', 0.0, 0.0, 0.0, [
        (0.096, 0.0), (0.107, 0.007), (0.112, 0.016), (0.111, 0.024)
    ], n=24))

    def rustic_bump(a, v):
        return 1.0 + 0.018 * math.sin(3.0 * a + 0.7) * (1.0 - 0.5 * v) + 0.010 * math.cos(7.0 * a)

    L.append(_oval_dome(api, 'rye', 0.113, 0.113, 0.016, 0.076, n=28, m=8, bump_fn=rustic_bump))

    def hb(x, z):
        q = max(0.0, 1.0 - (x * x + z * z) / (0.113 * 0.113))
        return 0.016 + 0.076 * math.sqrt(q)

    # 四瓣撒粉斑塊（位於十字割口之間的四個象限）
    for q in range(4):
        ac = q * math.pi * 0.5
        ca, sa = math.cos(ac), math.sin(ac)
        f_ctrl = []
        for rad, ww in ((0.036, 0.013), (0.064, 0.022), (0.090, 0.015)):
            px, pz = rad * ca, rad * sa
            f_ctrl.append((px, hb(px, pz) + 0.0004, pz, ww, 0.0018))
        L.append(_sweep(api, 'flour', f_ctrl, sub=2, n=6, tip_ext=0.004))
    # 十字深割口淺色裂紋與四道翻起焦耳
    for ang in (math.pi * 0.25, -math.pi * 0.25):
        ca, sa = math.cos(ang), math.sin(ang)
        na_x, na_z = -sa, ca
        s_ctrl = []
        for s in (-0.086, -0.044, 0.0, 0.044, 0.086):
            px, pz = s * ca, s * sa
            w = 0.012 * (1.0 - 0.55 * (s / 0.092) ** 2)
            s_ctrl.append((px, hb(px, pz) + 0.0012, pz, w, 0.0038))
        L.append(_sweep(api, 'pale', s_ctrl, sub=2, n=6, tip_ext=0.005))
        for side_s in (-1.0, 1.0):
            e_ctrl = []
            for u in (0.016, 0.048, 0.080):
                px = side_s * u * ca + side_s * 0.011 * na_x
                pz = side_s * u * sa + side_s * 0.011 * na_z
                e_ctrl.append((px, hb(px, pz) + 0.0042, pz, 0.0048, 0.0044))
            L.append(_sweep(api, 'toast', e_ctrl, sub=2, n=5, tip_ext=0.004))
    return L


# ───── 13. 麵包-扭結（外框約 0.188 × 0.045 × 0.156；Goods105: 0.188 × 0.052 × 0.158）
def _pretzel(api):
    L = []
    # 真實德式鹼水麵包雙扭結單繩路徑：兩端細尖壓在肩上、雙交叉上下錯開、前側(+z)粗肚腹
    ctrl = [
        (-0.055, 0.029, 0.036, 0.0068, 0.0062),   # 左端細尾壓於左肩
        (-0.024, 0.016, 0.012, 0.0082, 0.0078),
        (0.000, 0.010, -0.006, 0.0084, 0.0080),   # 近端扭結（下層）
        (0.016, 0.019, -0.016, 0.0084, 0.0082),
        (0.000, 0.027, -0.027, 0.0086, 0.0082),   # 遠端扭結（上層）
        (-0.034, 0.018, -0.056, 0.0112, 0.0108),
        (-0.068, 0.014, -0.068, 0.0130, 0.0125),  # 左上耳圈
        (-0.079, 0.016, -0.016, 0.0148, 0.0145),  # 左頰
        (-0.052, 0.019, 0.035, 0.0175, 0.0175),
        (0.000, 0.021, 0.050, 0.0192, 0.0198),    # 前側(+z)飽滿粗肚腹
        (0.052, 0.019, 0.035, 0.0175, 0.0175),
        (0.079, 0.016, -0.016, 0.0148, 0.0145),   # 右頰
        (0.068, 0.014, -0.068, 0.0130, 0.0125),   # 右上耳圈
        (0.034, 0.013, -0.056, 0.0112, 0.0108),
        (0.000, 0.010, -0.027, 0.0086, 0.0080),   # 遠端扭結（下層）
        (-0.016, 0.019, -0.016, 0.0084, 0.0082),
        (0.000, 0.027, -0.006, 0.0084, 0.0080),   # 近端扭結（上層）
        (0.024, 0.028, 0.012, 0.0082, 0.0078),
        (0.055, 0.029, 0.036, 0.0068, 0.0062),    # 右端細尾壓於右肩
    ]
    L.append(_sweep(api, 'rye', ctrl, sub=3, n=9, floor_y=0.0, tip_ext=0.003))
    # 底部淺烤色貼盤帶
    b_ctrl = [
        (-0.068, 0.004, -0.005, 0.008, 0.004),
        (-0.042, 0.004, 0.036, 0.011, 0.0045),
        (0.000, 0.004, 0.050, 0.013, 0.005),
        (0.042, 0.004, 0.036, 0.011, 0.0045),
        (0.068, 0.004, -0.005, 0.008, 0.004),
    ]
    L.append(_sweep(api, 'bread', b_ctrl, sub=2, n=6, floor_y=0.0, tip_ext=0.002))
    # 粗肚腹正面(+z)招牌淺色裂口
    sc_ctrl = [
        (-0.038, 0.031, 0.047, 0.0045, 0.0035),
        (0.000, 0.035, 0.059, 0.0072, 0.0052),
        (0.038, 0.031, 0.047, 0.0045, 0.0035),
    ]
    L.append(_sweep(api, 'pale', sc_ctrl, sub=4, n=6, tip_ext=0.004))
    # 粗鹽結晶粒
    rng = random.Random(113)
    salt_pts = [
        (-0.028, 0.038, 0.044), (-0.012, 0.041, 0.048), (0.006, 0.041, 0.049), (0.024, 0.038, 0.045),
        (-0.048, 0.035, 0.031), (0.047, 0.035, 0.032), (-0.075, 0.030, -0.018), (0.075, 0.030, -0.017),
        (-0.066, 0.026, -0.066), (0.065, 0.026, -0.066), (-0.034, 0.028, -0.055), (0.034, 0.023, -0.055),
        (-0.002, 0.035, -0.026), (0.002, 0.035, -0.006),
    ]
    for sx, sy, sz in salt_pts:
        L.append(_cube_chip(api, 'salt', sx, sy, sz, 0.0042, 0.0032, 0.0042,
                            yaw=rng.uniform(0.0, TAU), tilt=rng.uniform(-0.25, 0.25)))
    return L


# ───── 14. 麵包-奶油捲（外框約 0.188 × 0.098 × 0.098；Goods105: 0.188 × 0.100 × 0.100）
def _butter_roll(api):
    L = []
    # 五圈半螺旋螺管麵糰（尖端在 -x，寬口在 +x，軸線微傾使各圈自然貼地）
    turns = 5.25
    h_ctrl = []
    for k in range(22):
        u = k / 21.0
        a = u * turns * TAU
        xx = -0.085 + 0.158 * u
        R = 0.005 + 0.026 * (u ** 0.92)
        rt = 0.011 + 0.0075 * u
        yc = R + rt * 0.92
        yy = yc + R * math.sin(a)
        zz = R * math.cos(a)
        h_ctrl.append((xx, yy, zz, rt * 1.12, rt))
    L.append(_sweep(api, 'bread', h_ctrl, sub=2, n=10, floor_y=0.0, tip_ext=0.004))
    # 內部封閉錐芯，避免螺旋縫隙透光
    core_rings = []
    for u in (0.05, 0.45, 0.88):
        xx = -0.085 + 0.158 * u
        rc = 0.006 + 0.022 * u
        yc = 0.015 + 0.031 * u
        core_rings.append([(xx, max(0.002, yc + rc * math.sin(TAU * i / 12)), rc * math.cos(TAU * i / 12))
                           for i in range(12)])
    L.append(_loft(api, 'bread', core_rings))
    # 底部淺烤色貼盤墊
    p_ctrl = [
        (-0.068, 0.004, 0.0, 0.010, 0.004),
        (0.000, 0.005, 0.0, 0.020, 0.005),
        (0.064, 0.005, 0.0, 0.026, 0.005),
    ]
    L.append(_sweep(api, 'pale', p_ctrl, sub=3, n=6, floor_y=0.0, tip_ext=0.003))
    # 每圈頂端蛋液深金褐烤色鞍帶
    for c in range(5):
        uc = (c + 0.75) / turns
        xx = -0.085 + 0.158 * uc
        R = 0.005 + 0.026 * (uc ** 0.92)
        rt = 0.011 + 0.0075 * uc
        yc = R + rt * 0.92
        rad = R + rt * 0.62
        cr_ctrl = []
        for s in (-0.85, 0.0, 0.85):
            ang = math.pi * 0.5 + s * 0.75
            cr_ctrl.append((xx + s * 0.0045, yc + rad * math.sin(ang), rad * math.cos(ang),
                            rt * 0.72, rt * 0.36))
        L.append(_sweep(api, 'crust', cr_ctrl, sub=2, n=5, tip_ext=0.002))
    # +x 寬口星形擠花鮮奶油餡
    c_rings = []
    for k, (xx, rr) in enumerate(((0.048, 0.028), (0.062, 0.032), (0.075, 0.031),
                                  (0.085, 0.024), (0.092, 0.013))):
        ring = []
        tw = k * 0.24
        for i in range(16):
            a = TAU * i / 16 + tw
            flute = 1.0 + 0.14 * math.cos(8.0 * (a - tw))
            ring.append((xx, 0.047 + rr * flute * math.sin(a), rr * flute * math.cos(a)))
        c_rings.append(ring)
    L.append(_loft(api, 'cream', c_rings, fan0=True, tip1=(0.097, 0.048, 0.002)))
    return L


# ───── 15. 麵包-磅蛋糕（外框約 0.208 × 0.132 × 0.142；Goods105: 0.210 × 0.133 × 0.145）
def _pound_cake(api):
    L = []
    # 牛皮紙皺摺烘焙紙模
    L.append(_loft(api, 'kraft', [
        _rrect(0.184, 0.120, 0.000, 0.016, nc=7, pleat=0.010, pleat_n=18),
        _rrect(0.190, 0.126, 0.022, 0.017, nc=7, pleat=0.014, pleat_n=18),
        _rrect(0.197, 0.133, 0.050, 0.018, nc=7, pleat=0.018, pleat_n=18),
        _rrect(0.204, 0.140, 0.073, 0.019, nc=7, pleat=0.022, pleat_n=18),
        _rrect(0.207, 0.142, 0.076, 0.020, nc=7, pleat=0.024, pleat_n=18),
    ]))
    # 紙模上方膨出金黃蛋糕肩部
    L.append(_loft(api, 'bread', [
        _rrect(0.194, 0.128, 0.068, 0.020, nc=6),
        _rrect(0.198, 0.132, 0.084, 0.024, nc=6),
        _rrect(0.190, 0.122, 0.098, 0.028, nc=6),
        _rrect(0.172, 0.102, 0.108, 0.030, nc=6),
    ]))
    # 頂部兩側焦糖深烤肩峰與翻起裂唇
    for sz in (-1.0, 1.0):
        sh_ctrl = [
            (-0.082, 0.104, sz * 0.020, 0.020, 0.011),
            (0.000, 0.114, sz * 0.026, 0.028, 0.014),
            (0.082, 0.104, sz * 0.020, 0.020, 0.011),
        ]
        L.append(_sweep(api, 'crust', sh_ctrl, sub=4, n=8, tip_ext=0.005))
        lip_ctrl = [
            (-0.074, 0.114, sz * 0.012, 0.006, 0.005),
            (0.000, 0.123, sz * 0.015, 0.009, 0.006),
            (0.074, 0.114, sz * 0.012, 0.006, 0.005),
        ]
        L.append(_sweep(api, 'toast', lip_ctrl, sub=3, n=6, tip_ext=0.004))
    # 中央火山爆裂金黃綿密蛋糕內裡
    cr_ctrl = [
        (-0.078, 0.110, 0.0, 0.008, 0.006),
        (-0.038, 0.118, 0.001, 0.014, 0.008),
        (0.000, 0.120, -0.001, 0.016, 0.009),
        (0.038, 0.118, 0.001, 0.014, 0.008),
        (0.078, 0.110, 0.0, 0.008, 0.006),
    ]

    def crag_shape(u, ang, _k):
        jag = 1.0 + 0.14 * math.sin(19.0 * u + 3.0 * ang)
        return (jag, jag, 0.0)

    L.append(_sweep(api, 'crumb', cr_ctrl, sub=3, n=6, shape_fn=crag_shape, tip_ext=0.003))
    # 檸檬糖霜淋線與烤杏仁片
    ic_ctrl = [
        (-0.056, 0.121, -0.030, 0.0032, 0.0022),
        (-0.028, 0.127, 0.028, 0.0036, 0.0024),
        (0.000, 0.128, -0.030, 0.0038, 0.0024),
        (0.028, 0.127, 0.028, 0.0036, 0.0024),
        (0.056, 0.121, -0.028, 0.0032, 0.0022),
    ]
    L.append(_sweep(api, 'icing', ic_ctrl, sub=4, n=5, tip_ext=0.002))
    rng = random.Random(115)
    for i in range(6):
        ax = -0.055 + 0.022 * i
        az = 0.010 * math.sin(i * 1.9)
        L.append(_seed_piece(api, 'cream', ax, 0.126, az, rng.uniform(0.0, TAU),
                             0.18, 0.0075, 0.0012, 0.0048, n=5))
    return L


# ───── 16–17. 豆袋0、豆袋1（站立袋、封口壓線、袋身微鼓、單向排氣閥、不加字；0.160 × 0.256 × 0.098）
def _bean_bag(api, variant):
    L = []
    body_m, seal_m, label_m, valve_m = (
        ('matte', 'black', 'white', 'black') if variant == 0
        else ('cyan', 'cyan', 'pink', 'white')
    )

    def pouch_prof(y):
        # 回傳該高度的 (寬 w, 深 d, 截面澎度指數 p, 側封邊厚 e)
        if y < 0.085:
            t = y / 0.085
            s = math.sin(t * math.pi * 0.5)
            return (0.146 + 0.010 * s, 0.082 + 0.012 * s, 0.36 + 0.36 * s, 0.012 - 0.008 * s)
        t = min(1.0, (y - 0.085) / (0.224 - 0.085))
        w = 0.156 + 0.004 * (t ** 0.8)
        d = 0.094 * ((1.0 - t) ** 1.15) + 0.009 * t
        # y=0.209 處夾鏈壓條微凸
        d += 0.0038 * math.exp(-((y - 0.209) ** 2) / 0.000018)
        p = 0.72 + 0.38 * t
        e = 0.004 * (1.0 - 0.5 * t)
        return (w, d, p, e)

    def pouch_z(x, y):
        w, d, p, e = pouch_prof(y)
        ux = min(1.0, abs(x) / (w * 0.5))
        return 0.5 * (e + (d - e) * (max(0.0, 1.0 - ux * ux) ** p))

    # 站立袋主體（底部橢圓撐開、中段微鼓、兩側封邊收薄、上端夾鏈收口）
    ys = (0.000, 0.008, 0.026, 0.055, 0.088, 0.122, 0.156, 0.186, 0.204, 0.209, 0.215, 0.224)
    p_rings = []
    for y in ys:
        w, d, p, e = pouch_prof(y)
        ring = []
        for i in range(24):
            a = TAU * i / 24
            ca, sa = math.cos(a), math.sin(a)
            xx = 0.5 * w * ca
            ux = abs(ca)
            hz = 0.5 * (e + (d - e) * (max(0.0, 1.0 - ux * ux) ** p))
            zz = hz * (1.0 if sa >= 0.0 else -1.0) * (abs(sa) ** 0.55)
            ring.append((xx, y, zz))
        p_rings.append(ring)
    # 底部外周貼齊 y=0，底心微拱還原站立袋 Doypack 折底
    L.append(_loft(api, body_m, p_rings, tip0=(0.0, 0.004, 0.0)))

    # 上緣封口壓線扁鰭（含三道橫向熱壓凹凸紋與兩側易撕小缺口，不加字）
    c_ys = (0.223, 0.226, 0.231, 0.236, 0.240, 0.244, 0.248, 0.252, 0.256)
    c_rings = []
    for idx, y in enumerate(c_ys):
        notch = 0.155 if idx == 1 else 0.160
        rib = 0.0092 if (idx in (3, 5, 7)) else 0.0068
        c_rings.append(_rrect(notch, rib, y, 0.0022, nc=4))
    L.append(_loft(api, seal_m, c_rings))

    # 貼合鼓起袋身的純色極簡標貼（完全無字，四邊形封蓋避免弧形凹多邊形）
    bm = api['bmesh'].new()
    l_vr = []
    for y, hw in ((0.052, 0.045), (0.056, 0.047), (0.098, 0.047), (0.138, 0.047), (0.142, 0.045)):
        xs = (-hw, -hw * 0.5, 0.0, hw * 0.5, hw)
        pts = [(xx, y, pouch_z(xx, y) + 0.0011) for xx in xs] + [
            (xx, y, pouch_z(xx, y) - 0.0006) for xx in reversed(xs)
        ]
        l_vr.append([bm.verts.new((px, -pz, py)) for px, py, pz in pts])
    for k in range(len(l_vr) - 1):
        a, b = l_vr[k], l_vr[k + 1]
        for i in range(10):
            j = (i + 1) % 10
            bm.faces.new((a[i], a[j], b[j], b[i]))
    for i in range(4):
        bm.faces.new((l_vr[0][9 - i], l_vr[0][8 - i], l_vr[0][i + 1], l_vr[0][i]))
        bm.faces.new((l_vr[-1][i], l_vr[-1][i + 1], l_vr[-1][8 - i], l_vr[-1][9 - i]))
    api['bmesh'].ops.recalc_face_normals(bm, faces=bm.faces)
    L.append(api['put'](bm, label_m, True, True))

    # 單向排氣閥（位於正面上方 y=0.178，貼齊袋面斜率）
    vy = 0.178
    vz = pouch_z(0.0, vy)
    dz_dy = (pouch_z(0.0, vy + 0.006) - pouch_z(0.0, vy - 0.006)) / 0.012
    tilt = math.atan2(-dz_dy, 1.0)
    T = api['Matrix'].Rotation(math.pi * 0.5 - tilt, 4, 'X')
    v_prof = [
        (0.0108, -0.0008),
        (0.0110, 0.0014),
        (0.0086, 0.0018),
        (0.0074, 0.0007),
        (0.0058, 0.0007),
        (0.0054, 0.0013),
        (0.0018, 0.0013),
        (0.0010, 0.0005),
    ]
    L.append(api['lathe'](valve_m, 0.0, vz, vy, v_prof, n=20, T=T))
    return L


# ───── 18–19. 禮盒0、禮盒1（盒蓋分件、緞帶有厚度、不加字；約 0.332 × 0.139 × 0.232）
def _ribbon_strap(api, mat_name, path_2d, width, thick, along_z=True):
    # path_2d: [(橫軸位置 u, 高度 y, 法向 nu, 法向 ny), ...]
    hw = width * 0.5
    rings = []
    for u, y, nu, ny in path_2d:
        nl = max(1e-6, math.hypot(nu, ny))
        nu, ny = nu / nl, ny / nl
        uo, yo = u + nu * thick, max(0.0, y + ny * thick)
        ui, yi = u - nu * 0.0004, max(0.0, y - ny * 0.0004)
        if along_z:
            ring = [
                (-hw, yo, uo), (0.0, yo, uo), (hw, yo, uo),
                (hw, yi, ui), (0.0, yi, ui), (-hw, yi, ui),
            ]
        else:
            ring = [
                (uo, yo, hw), (uo, yo, 0.0), (uo, yo, -hw),
                (ui, yi, -hw), (ui, yi, 0.0), (ui, yi, hw),
            ]
        rings.append(ring)
    return _loft(api, mat_name, rings)


def _gift_box(api, variant):
    L = []
    base_m, lid_m = ('white', 'black') if variant == 0 else ('pink', 'cyan')
    rib_m = 'satin'

    # 1. 下盒身（0.318 × 0.218 × 0.100）
    L.append(_loft(api, base_m, [
        _rrect(0.314, 0.214, 0.000, 0.007, nc=4),
        _rrect(0.318, 0.218, 0.002, 0.008, nc=4),
        _rrect(0.318, 0.218, 0.098, 0.008, nc=4),
        _rrect(0.315, 0.215, 0.100, 0.007, nc=4),
    ]))

    # 2. 分件盒蓋（0.328 × 0.228，蓋裙下緣 y=0.093 懸挑包覆下盒並留真實內凹陰影縫）
    L.append(_loft(api, lid_m, [
        _rrect(0.319, 0.219, 0.118, 0.007, nc=4),  # 盒蓋內腔頂緣
        _rrect(0.321, 0.221, 0.093, 0.007, nc=4),  # 蓋裙內下緣
        _rrect(0.328, 0.228, 0.093, 0.009, nc=4),  # 蓋裙外下緣
        _rrect(0.328, 0.228, 0.095, 0.009, nc=4),
        _rrect(0.328, 0.228, 0.1215, 0.009, nc=4),
        _rrect(0.3255, 0.2255, 0.124, 0.008, nc=4),
    ], tip0=(0.0, 0.118, 0.0), tip1=(0.0, 0.124, 0.0)))

    # 3. 具真實厚度的十字包覆緞帶（順著盒蓋懸挑階梯轉折，不加字）
    th = 0.0022
    z_b, z_l = 0.109, 0.114
    path_z = [
        (z_b - 0.012, 0.0005, 0.0, -1.0),
        (z_b, 0.002, 1.0, -0.4),
        (z_b, 0.091, 1.0, 0.0),
        (z_l, 0.094, 1.0, -0.3),
        (z_l, 0.1225, 1.0, 0.3),
        (z_l - 0.003, 0.124, 0.2, 1.0),
        (-z_l + 0.003, 0.124, -0.2, 1.0),
        (-z_l, 0.1225, -1.0, 0.3),
        (-z_l, 0.094, -1.0, -0.3),
        (-z_b, 0.091, -1.0, 0.0),
        (-z_b, 0.002, -1.0, -0.4),
        (-z_b + 0.012, 0.0005, 0.0, -1.0),
    ]
    L.append(_ribbon_strap(api, rib_m, path_z, 0.036, th, along_z=True))

    x_b, x_l = 0.159, 0.164
    path_x = [
        (x_b - 0.012, 0.0005, 0.0, -1.0),
        (x_b, 0.002, 1.0, -0.4),
        (x_b, 0.091, 1.0, 0.0),
        (x_l, 0.094, 1.0, -0.3),
        (x_l, 0.1228, 1.0, 0.3),
        (x_l - 0.003, 0.1243, 0.2, 1.0),
        (-x_l + 0.003, 0.1243, -0.2, 1.0),
        (-x_l, 0.1228, -1.0, 0.3),
        (-x_l, 0.094, -1.0, -0.3),
        (-x_b, 0.091, -1.0, 0.0),
        (-x_b, 0.002, -1.0, -0.4),
        (-x_b + 0.012, 0.0005, 0.0, -1.0),
    ]
    L.append(_ribbon_strap(api, rib_m, path_x, 0.036, th, along_z=False))

    # 4. 盒頂立體蝴蝶結：中央束結 + 左右中空厚緞帶耳圈 + 前向(+z)雙燕尾垂帶
    knot_ctrl = [
        (-0.012, 0.130, 0.0, 0.011, 0.0052),
        (0.000, 0.131, 0.0, 0.013, 0.0062),
        (0.012, 0.130, 0.0, 0.011, 0.0052),
    ]
    L.append(_sweep(api, rib_m, knot_ctrl, sub=3, n=10, tip_ext=0.002))

    for s in (-1.0, 1.0):
        # 中空立體蝴蝶結耳圈（具真實 2mm 緞帶壁厚）
        loop_pts = _catmull([
            (s * 0.005, 0.129, -0.002, 0.007),
            (s * 0.034, 0.138, -0.007, 0.014),
            (s * 0.062, 0.134, -0.010, 0.016),
            (s * 0.056, 0.1268, -0.007, 0.015),
            (s * 0.024, 0.1266, -0.004, 0.011),
            (s * 0.005, 0.128, -0.002, 0.007),
        ], sub=2)
        pts3 = [(p[0], p[1], p[2]) for p in loop_pts]
        frs = _frames(pts3, api, up_hint=(0.0, 0.0, 1.0))
        l_rings = []
        rt = 0.0011
        for k, (p, _, side, up) in enumerate(frs):
            hw = loop_pts[k][3]
            l_rings.append([
                tuple(p - up * hw + side * rt),
                tuple(p + side * (rt * 1.1)),
                tuple(p + up * hw + side * rt),
                tuple(p + up * hw - side * rt),
                tuple(p - side * (rt * 1.1)),
                tuple(p - up * hw - side * rt),
            ])
        L.append(_loft(api, rib_m, l_rings))

        # 朝正面(+z)自然垂落的燕尾剪口緞帶尾
        ang = s * 0.46
        ca, sa = math.cos(ang), math.sin(ang)
        bm = api['bmesh'].new()
        t_vr = []
        stations = (
            (0.006, 0.1290, 0.007, 0.0),
            (0.024, 0.1282, 0.011, 0.0),
            (0.046, 0.1264, 0.013, 0.0),
            (0.066, 0.1262, 0.014, 0.0),
            (0.078, 0.1263, 0.0145, 0.011),  # 末端中央內縮 11mm 形成立體燕尾 V 口
        )
        for dist, yy, hw, notch in stations:
            yo, yi = yy + 0.0020, yy
            pts_6 = []
            for u_lat, y_cur in ((-hw, yo), (0.0, yo), (hw, yo), (hw, yi), (0.0, yi), (-hw, yi)):
                d_eff = dist - (notch if u_lat == 0.0 else 0.0)
                px = d_eff * sa + u_lat * ca
                pz = d_eff * ca - u_lat * sa
                pts_6.append(bm.verts.new((px, -pz, y_cur)))
            t_vr.append(pts_6)
        for k in range(len(t_vr) - 1):
            a, b = t_vr[k], t_vr[k + 1]
            for i in range(6):
                j = (i + 1) % 6
                bm.faces.new((a[i], a[j], b[j], b[i]))
        # 首端封口與末端兩片平整燕尾斜切面
        a0 = t_vr[0]
        bm.faces.new((a0[5], a0[4], a0[1], a0[0]))
        bm.faces.new((a0[4], a0[3], a0[2], a0[1]))
        ae = t_vr[-1]
        bm.faces.new((ae[0], ae[1], ae[4], ae[5]))
        bm.faces.new((ae[1], ae[2], ae[3], ae[4]))
        api['bmesh'].ops.recalc_face_normals(bm, faces=bm.faces)
        L.append(api['put'](bm, rib_m, True, True))

    return L


_MAKERS = {
    '麵包-可頌': _croissant,
    '麵包-菠蘿': _pineapple_bun,
    '麵包-甜甜圈': _donut,
    '麵包-肉桂捲': _cinnamon_roll,
    '麵包-水果丹麥': _fruit_danish,
    '麵包-山形吐司': _mountain_toast,
    '麵包-貝果': _bagel,
    '麵包-紅豆': _red_bean_bun,
    '麵包-蔥花': _scallion_bun,
    '麵包-肉鬆': _pork_floss_bun,
    '麵包-法國長棍': _baguette,
    '麵包-鄉村圓麵包': _country_boule,
    '麵包-扭結': _pretzel,
    '麵包-奶油捲': _butter_roll,
    '麵包-磅蛋糕': _pound_cake,
    '豆袋0': lambda api: _bean_bag(api, 0),
    '豆袋1': lambda api: _bean_bag(api, 1),
    '禮盒0': lambda api: _gift_box(api, 0),
    '禮盒1': lambda api: _gift_box(api, 1),
}


def make(name, api):
    """建立單一商品模型零件並回傳 Blender Object 清單。"""
    if name not in _MAKERS:
        raise KeyError(f'未知商品名: {name}')
    return _MAKERS[name](api)


# ───── 各商品三角面數估算（皆控制在 400–1500 三角面區間內）
# 麵包-可頌：約 1,228 三角面
# 麵包-菠蘿：約 1,198 三角面
# 麵包-甜甜圈：約 1,408 三角面
# 麵包-肉桂捲：約 1,408 三角面
# 麵包-水果丹麥：約 1,282 三角面
# 麵包-山形吐司：約 1,384 三角面
# 麵包-貝果：約 1,360 三角面
# 麵包-紅豆：約 1,206 三角面
# 麵包-蔥花：約 1,344 三角面
# 麵包-肉鬆：約 1,230 三角面
# 麵包-法國長棍：約 1,332 三角面
# 麵包-鄉村圓麵包：約 1,290 三角面
# 麵包-扭結：約 1,374 三角面
# 麵包-奶油捲：約 1,422 三角面
# 麵包-磅蛋糕：約 1,366 三角面
# 豆袋0：約 1,270 三角面
# 豆袋1：約 1,270 三角面
# 禮盒0：約 1,104 三角面
# 禮盒1：約 1,104 三角面
