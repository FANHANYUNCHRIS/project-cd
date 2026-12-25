/* 店裡店外的小人物造型（擁有者 2026-12-26：要重新設計小人物）。
   只管長相；走路、坐下、拿東西還是 street.js 在做，所以關節（hip、knee、sh、el、head）的位置和名字不能改。
   一種形狀只做一次，全部的人共用，street.js 的 crowd() 會一次畫完。預覽：lab/people/ */
window.cafePeople = ({ T, low }) => {
    const PI = Math.PI, N = low ? 8 : 12, made = new Map(), once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); };
    const S = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

    /* 一圈一圈往下疊成一塊：rings＝[高度, 左右半徑, 前後半徑, 前後偏移]；sq 越大越方；a0 a1＝只做一部分（圍裙） */
    function loft(rings, sq = 2.3, n = N, a0 = 0, a1 = PI * 2) {
        const pos = [], idx = [], whole = a1 - a0 > 6.2, e = 2 / sq, p = (c) => Math.sign(c) * Math.abs(c) ** e;
        rings.forEach(([y, rx, rz, z = 0]) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pos.push(p(Math.sin(a)) * rx, y, p(Math.cos(a)) * rz + z); } });
        for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        return finish(pos, idx, n + 1, whole);
    }
    function finish(pos, idx, row, whole) {   // 算光影；繞一圈的接縫要抹平
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        if (whole) { const n = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < n.count; i += row) { const j = i + row - 1; v.set(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize(); n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(j, v.x, v.y, v.z); } }
        return g;
    }
    const cap = (y, rx, rz, z, up, h) => [0.02, 0.55, 0.86].map(k => [y + up * h * Math.sqrt(1 - k * k), rx * k, rz * k, z]);   // 圓頭收尾
    const tube = (top, mid, end, sq) => loft([...cap(top[0], top[1], top[2], top[3], 1, top[4]), top, ...mid, end, ...cap(end[0], end[1], end[2], end[3], -1, end[4]).reverse()], sq);

    /* ── 頭：臉頰有肉、下巴收小 ── */
    const HR = 0.235, slim = y => 1 - 0.13 * S(-0.1, -0.95, y), skinZ = (x, y) => { const v = y / HR, k = slim(v) * 0.97; return Math.sqrt(Math.max(0, 1 - v * v - (x / HR / k) ** 2)) * HR * k + 0.03 * S(0, -1, v); };
    const face = () => once('face', () => { const g = new T.SphereGeometry(HR, low ? 14 : 22, low ? 10 : 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / HR, k = slim(y); p.setXYZ(i, p.getX(i) * k * 0.97, p.getY(i), p.getZ(i) * k * 0.97 + 0.03 * S(0, -1, y)); } g.computeVertexNormals(); return g; });

    /* ── 頭髮：從頭頂往下蓋。end＝每個方向蓋到哪裡（度，0 頭頂、90 耳朵），fall＝再往下垂多長 ── */
    const deg = PI / 180, mir = a => Math.abs(a);   // a：0 正面、±180 後腦
    const HAIR = {
        short: { end: a => 62 - 6 * Math.cos((a - 25) * deg * 2.2) * (1 - S(35, 60, mir(a))) + 26 * S(48, 70, mir(a)) + 42 * S(95, 150, mir(a)), fall: () => 0, puff: a => 0.022 + 0.016 * (1 - S(20, 70, mir(a))) },
        side: { end: a => 66 - 22 * S(8, 34, a) * (1 - S(36, 62, a)) + 24 * S(52, 72, mir(a)) + 42 * S(95, 150, mir(a)), fall: () => 0, puff: a => 0.03 + 0.02 * (1 - S(20, 80, mir(a))) },
        bald: { end: a => 14 + 78 * S(62, 84, mir(a)) + 36 * S(95, 150, mir(a)), fall: () => 0, puff: a => 0.004 + 0.012 * S(60, 90, mir(a)) },
        bob: { end: a => 63 + 5 * Math.cos(a * deg * 1.8) * (1 - S(40, 60, mir(a))) + 27 * S(42, 60, mir(a)), fall: a => 0.185 * S(46, 64, mir(a)) + 0.02 * S(120, 180, mir(a)), puff: a => 0.034, flare: 0.012, tuck: 0.04 },
        long: { end: a => 60 + 5 * Math.sin((a + 20) * deg * 2) + 30 * S(44, 62, mir(a)), fall: a => 0.3 * S(38, 50, mir(a)) + 0.08 * S(80, 150, mir(a)), puff: a => 0.03, tuck: 0.015 },
        tied: { end: a => 58 + 7 * Math.cos((a - 20) * deg * 2) * (1 - S(30, 60, mir(a))) + 32 * S(50, 78, mir(a)) + 26 * S(100, 150, mir(a)), fall: a => 0.13 * S(46, 56, mir(a)) * (1 - S(64, 76, mir(a))), puff: a => 0.022, tuck: 0.01 },
        curl: { end: a => 60 + 26 * S(44, 62, mir(a)) + 34 * S(90, 150, mir(a)), fall: () => 0, puff: a => 0.05, wave: 0.018 }
    };
    const mane = kind => once('hair' + kind, () => {
        const h = HAIR[kind], n = low ? 22 : 34, m = low ? 7 : 10, pos = [], idx = [];
        for (let j = 0; j <= m + 2; j++) for (let i = 0; i <= n; i++) {
            const a = -180 + 360 * i / n, A = a * deg, end = h.end(a), fall = h.fall(a), v = Math.min(1, j / m), arc = end * deg * HR, len = v * (arc + fall), th = Math.min(len, arc) / HR, down = Math.max(0, len - arc);
            const lock = Math.cos(a * deg * 11) * 0.0045 * S(0.25, 0.9, v) + (h.wave ? h.wave * Math.sin(A * 6 + v * 3) * Math.sin(v * 13 + Math.cos(A * 3)) * S(0, 0.25, v) : 0);
            let r = HR + h.puff(a) * S(0, 0.35, v) + 0.012 + lock; if (h.tuck === undefined) r -= S(0.72, 1, v) * h.puff(a) * 0.55; if (j > m) r -= (j - m) * 0.03;   // 最下面往內翻，看起來有厚度
            const t = down / (0.4), out = (h.flare || 0) * Math.sin(Math.min(1, t * 2.2) * PI) - (h.tuck || 0) * S(0.3, 1, down / (fall || 1));
            pos.push(Math.sin(th) * Math.sin(A) * (r + out), Math.cos(th) * (r + 0.004) - down + (j > m ? (j - m) * 0.006 : 0), Math.sin(th) * Math.cos(A) * (r + out) - 0.004);
        }
        for (let j = 0; j < m + 2; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        return finish(pos, idx, n + 1, true);
    });

    /* ── 身體的每一塊 ── */
    const BODY = {
        man: [[0.0, 0.17, 0.115], [0.1, 0.176, 0.118], [0.24, 0.186, 0.122, 0.004], [0.4, 0.215, 0.13, 0.006], [0.48, 0.226, 0.122], [0.53, 0.2, 0.108], [0.565, 0.145, 0.092], [0.592, 0.092, 0.08], [0.615, 0.08, 0.076]],
        slim: [[0.0, 0.174, 0.118], [0.08, 0.166, 0.112], [0.2, 0.138, 0.098], [0.3, 0.156, 0.112, 0.006], [0.4, 0.178, 0.128, 0.012], [0.48, 0.188, 0.11], [0.53, 0.166, 0.096], [0.565, 0.12, 0.082], [0.592, 0.08, 0.072], [0.615, 0.072, 0.07]],
        belly: [[0.0, 0.196, 0.15, 0.01], [0.1, 0.216, 0.182, 0.024], [0.22, 0.222, 0.186, 0.026], [0.38, 0.222, 0.156, 0.012], [0.48, 0.228, 0.132], [0.53, 0.2, 0.114], [0.565, 0.148, 0.096], [0.592, 0.096, 0.083], [0.615, 0.082, 0.078]]
    };
    const at = (k, y) => { const r = BODY[k]; let i = 0; while (i < r.length - 2 && r[i + 1][0] < y) i++; const a = r[i], b = r[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * t); };
    const torso = k => once('torso' + k, () => loft([[-0.065, BODY[k][0][1] * 0.8, BODY[k][0][2] * 0.8, BODY[k][0][3]], [-0.07, BODY[k][0][1] * 1.05, BODY[k][0][2] * (k === 'belly' ? 1.08 : 1.24), BODY[k][0][3]], ...BODY[k]].reverse(), 2.5, low ? 12 : 18));
    const pelvis = k => once('hips' + k, () => { const [x, z, c] = at(k, 0); return loft([[0.0, x * 0.9, z * 0.88, c], [-0.08, x * 0.94, z * 0.92, c], [-0.115, x * 0.7, z * 0.78, c], [-0.135, x * 0.3, z * 0.4, c]], 2.6); });
    const skirt = k => once('skirt' + k, () => { const [x, z, c] = at(k, 0); return loft([[0.0, x * 0.9, z * 0.9, c], [-0.075, x * 0.99, z * 1.02, c], [-0.2, x * 1.17, z * 1.66, c], [-0.33, x * 1.3, z * 2.08, c], [-0.335, x * 1.22, z * 1.94, c], [-0.2, x * 1.08, z * 1.55, c]], 2.2, low ? 14 : 22); });
    const apron = k => once('apron' + k, () => { const row = y => { const [x, z, c] = at(k, Math.max(0, y)); const f = y < 0 ? 1 + -y * 0.5 : 1; return [y, (x + 0.012) * f, (z + 0.012) * (y < 0 ? 1 + Math.min(0.32, -y * 5) + Math.max(0, -y - 0.065) * 2.7 : 1), c]; }; return loft([0.4, 0.3, 0.2, 0.1, 0.03, 0, -0.065, -0.14, -0.26, -0.27].map(row), 2.5, 14, -1.02, 1.02); });
    const strip = (k, a, half, y0, y1, off = 0.008) => once(['strip', k, a, half, y0].join(), () => loft([0, 1, 2, 3, 4, 5].map(i => { const y = y1 + (y0 - y1) * i / 5, [x, z, c] = at(k, y); return [y, x + off, z + off, c]; }), 2.5, half > 1 ? 18 : 3, a - half, a + half));   // a＝0 正面、PI 背後
    const collar = () => once('collar', () => loft([[0.645, 0.07, 0.07], [0.655, 0.082, 0.08], [0.62, 0.094, 0.09], [0.585, 0.112, 0.094]], 2.1));
    const thigh = w => once('thigh' + w, () => tube([-0.03, 0.08 * w, 0.08 * w, 0, 0.03], [[-0.2, 0.08 * w, 0.086 * w]], [-0.38, 0.066 * w, 0.07 * w, 0, 0.03], 2.2));
    const calf = w => once('calf' + w, () => tube([0, 0.066 * w, 0.07 * w, 0, 0.03], [[-0.1, 0.064 * w, 0.072 * w, -0.006]], [-0.285, 0.052 * w, 0.056 * w, 0, 0.01], 2.2));
    const shoe = () => once('shoe', () => loft([[-0.255, 0.045, 0.05, -0.005], [-0.272, 0.06, 0.068, 0.004], [-0.305, 0.066, 0.108, 0.036], [-0.335, 0.07, 0.128, 0.05], [-0.345, 0.07, 0.128, 0.05]], 2.5));
    const sole = () => once('sole', () => loft([[-0.337, 0.03, 0.05, 0.05], [-0.337, 0.075, 0.134, 0.05], [-0.36, 0.074, 0.132, 0.05], [-0.36, 0.01, 0.02, 0.05]], 2.5));
    const upper = w => once('upper' + w, () => tube([-0.012, 0.062 * w, 0.074 * w, 0, 0.058], [[-0.15, 0.055 * w, 0.062 * w]], [-0.3, 0.05 * w, 0.054 * w, 0, 0.03], 2.05));
    const sleeve = w => once('sleeve' + w, () => loft([...cap(-0.012, 0.068 * w, 0.08 * w, 0, 1, 0.062), [-0.012, 0.068 * w, 0.08 * w], [-0.09, 0.07 * w, 0.08 * w], [-0.19, 0.073 * w, 0.082 * w], [-0.193, 0.056 * w, 0.062 * w]], 2.05));
    const fore = () => once('fore', () => tube([0, 0.05, 0.054, 0, 0.03], [[-0.12, 0.046, 0.05]], [-0.25, 0.04, 0.043, 0, 0.012], 2.1));
    const cuff = () => once('cuff', () => loft([[-0.215, 0.047, 0.05], [-0.255, 0.048, 0.051], [-0.256, 0.034, 0.037]], 2.1));
    const palm = () => once('palm', () => loft([[-0.245, 0.026, 0.03], [-0.275, 0.034, 0.046, 0.004], [-0.315, 0.031, 0.047, 0.008], [-0.35, 0.02, 0.032, 0.01], [-0.36, 0.004, 0.006, 0.01]], 2.2, 10));
    const ball = (a = 8, b = 6) => once('ball' + a, () => new T.SphereGeometry(1, a, b));
    const tail = () => once('tail', () => loft([[0.05, 0.004, 0.004, -0.01], [0.035, 0.045, 0.045, -0.02], [-0.04, 0.066, 0.06, -0.045], [-0.17, 0.06, 0.054, -0.05], [-0.28, 0.036, 0.034, -0.025], [-0.34, 0.004, 0.004, 0.01]], 2, 12));
    const smile = () => once('smile', () => new T.TorusGeometry(0.03, 0.0052, 5, 10, PI * 0.62).rotateZ(PI * 1.19));
    const brow = () => once('brow', () => new T.CapsuleGeometry(0.0062, 0.036, 3, 6).rotateZ(PI / 2));
    const ring = () => once('ring', () => new T.TorusGeometry(0.05, 0.0065, 6, 20));
    const bar = () => once('bar', () => new T.BoxGeometry(1, 1, 1));
    const beard = () => once('beard', () => { const pos = [], idx = [], n = 18, m = 6; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (-88 + 176 * i / n) * deg, t0 = 92 + 36 * S(75, 22, Math.abs(a / deg)), t = t0 + (165 - t0) * j / m, r = HR * slim(Math.cos(t * deg)) * 0.97 + 0.02 * Math.sin(Math.min(1, j / 2) * PI / 2); pos.push(Math.sin(t * deg) * Math.sin(a) * r, Math.cos(t * deg) * (HR + 0.014), Math.sin(t * deg) * Math.cos(a) * r + 0.03 * S(0, -1, Math.cos(t * deg))); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } return finish(pos, idx, n + 1, false); });
    const hood = () => once('hat', () => loft([[0.268, 0.004, 0.004], [0.262, 0.08, 0.08], [0.225, 0.17, 0.17], [0.15, 0.24, 0.24], [0.075, 0.266, 0.268], [0.06, 0.268, 0.27], [0.06, 0.25, 0.25]], 2, low ? 16 : 26));
    const peak = () => once('peak', () => { const g = new T.CylinderGeometry(0.2, 0.2, 0.016, 24, 1, false, -PI / 2, PI); g.scale(0.92, 1, 0.92); return g; });
    const toque = () => once('toque', () => loft([[0.42, 0.004, 0.004], [0.415, 0.1, 0.1], [0.385, 0.185, 0.18], [0.33, 0.225, 0.22], [0.27, 0.215, 0.21], [0.235, 0.18, 0.18], [0.225, 0.185, 0.185], [0.09, 0.225, 0.23], [0.085, 0.2, 0.2]], 2, low ? 16 : 24));
    const satchel = () => once('pack', () => loft([[0.5, 0.02, 0.02, -0.19], [0.49, 0.1, 0.04, -0.19], [0.44, 0.145, 0.07, -0.195], [0.28, 0.155, 0.085, -0.2], [0.12, 0.15, 0.08, -0.195], [0.09, 0.12, 0.05, -0.19], [0.09, 0.02, 0.02, -0.19]], 3.2));

    /* 一個人。o 的寫法跟以前一樣：size speed（street.js 用）、skin hair shirt pants sleeve apron skirt shorts slim belly long bob bun tail curl bald beard glasses cap pack case cane big
       新加的：cut＝髮型（short side）、collar＝襯衫領的顏色、shoes、tie、band＝髮帶 */
    return function person(o) {
        const root = new T.Group(), parts = [], arms = [], legs = [], skin = o.skin || '#f0c8a4', pants = o.pants || '#3a3f4b', hair = o.hair || '#2a2320', shape = o.belly ? 'belly' : o.slim ? 'slim' : 'man', w = o.belly ? 1.12 : o.slim ? 0.9 : 1;
        const part = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); to.add(m); parts.push({ m, geo, color }); return m; };
        const joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
        const shoes = o.shoes || (pants === '#1d1d1f' ? '#f4f5f7' : '#24262d');
        for (const s of [-1, 1]) {
            const hip = joint(root, (o.skirt ? 0.07 : o.slim ? 0.078 : o.belly ? 0.098 : 0.08) * s, 0.74, 0), knee = joint(hip, 0, -0.38, 0), bare = o.skirt || o.shorts; legs.push({ hip, knee });
            part(hip, thigh(o.skirt ? 0.72 : w), o.skirt ? skin : pants); part(knee, calf(o.skirt ? 0.78 : w), bare ? skin : pants);
            part(knee, shoe(), shoes); part(knee, sole(), shoes === '#f4f5f7' ? '#c9ccd2' : '#f4f5f7');
        }
        const body = joint(root, 0, 0.74, 0); part(body, torso(shape), o.shirt); part(body, o.skirt ? skirt(shape) : pelvis(shape), pants);
        if (o.apron) { part(body, apron(shape), o.apron); part(body, strip(shape, PI, 2.13, 0.12, 0.155), o.apron); for (const s of [-1, 1]) for (const a of [0.62, PI - 0.62]) part(body, strip(shape, a * s, 0.075, a < 1 ? 0.39 : 0.14, 0.566), o.apron); }
        if (o.collar) part(body, collar(), o.collar); if (o.tie) part(body, strip(shape, 0, 0.13, 0.13, 0.566), o.tie);
        for (const s of [-1, 1]) {
            const sh = joint(body, (shape === 'slim' ? 0.178 : 0.218) * s, 0.485, 0), el = joint(sh, 0, -0.3, 0); sh.rotation.z = 0.1 * s; arms.push({ sh, el });
            part(sh, upper(w), o.sleeve ? o.shirt : skin); if (!o.sleeve) part(sh, sleeve(w), o.shirt);
            part(el, fore(), o.sleeve || skin); if (o.sleeve) part(el, cuff(), o.sleeve);
            part(el, palm(), skin); part(el, ball(), skin, -0.012 * s, -0.285, 0.046).scale.set(0.014, 0.03, 0.016);
        }
        const head = joint(body, 0, 0.6, 0), top = joint(head, 0, 0.27, 0); part(head, once('neck', () => loft([[0.1, 0.055, 0.056], [0.0, 0.06, 0.062], [-0.03, 0.07, 0.07]], 2)), skin);
        part(top, face(), skin);
        const style = o.bald ? 'bald' : o.curl ? 'curl' : o.bob ? 'bob' : o.long ? 'long' : o.bun || o.tail ? 'tied' : o.cut || (o.glasses || o.beard ? 'side' : 'short');
        { const m = part(top, mane(style), hair); if (o.cap) m.scale.set(0.95, 0.88, 0.95); }
        for (const s of [-1, 1]) {
            if (style !== 'bob' && style !== 'long' && style !== 'curl') part(top, ball(), skin, 0.232 * s, -0.022, 0.0).scale.set(0.022, 0.042, 0.032);
            const e = part(top, ball(), '#23211f', 0.083 * s, -0.02, skinZ(0.083, -0.02) - 0.003); e.scale.set(0.0195, 0.0285, 0.01); e.rotation.y = 0.36 * s;
            part(top, ball(), '#ffffff', 0.083 * s + 0.007, -0.009, skinZ(0.083, -0.009) + 0.0065).scale.setScalar(0.006);
            const b = part(top, brow(), o.bald || /^#[c-f]/.test(hair) ? '#a3a5aa' : hair, 0.085 * s, 0.043, skinZ(0.085, 0.043)); b.rotation.set(-0.15, 0.38 * s, (o.slim ? -0.12 : -0.06) * s);
            const c = part(top, ball(), '#f2b09a', 0.13 * s, -0.076, skinZ(0.13, -0.076) - 0.004); c.scale.set(0.03, 0.018, 0.006); c.rotation.set(0.3, 0.66 * s, 0);
        }
        part(top, ball(), skin, 0, -0.055, skinZ(0, -0.055)).scale.set(0.014, 0.012, 0.012); part(top, smile(), '#9c4f47', 0, -0.083, skinZ(0, -0.108) + 0.0125).rotation.x = 0.36;
        if (o.bun) { part(top, ball(14, 10), hair, 0, 0.275, -0.085).scale.set(0.095, 0.085, 0.092); part(top, ring(), o.band || hair, 0, 0.225, -0.07).rotation.x = 1.27; }
        if (o.tail) { part(top, tail(), hair, 0, 0.09, -0.235); part(top, ring(), o.band || '#1d1d1f', 0, 0.105, -0.245).scale.setScalar(0.72); }
        if (o.beard) part(top, beard(), hair);
        if (o.glasses) { for (const s of [-1, 1]) { const r = part(top, ring(), '#1d1d1f', 0.084 * s, -0.018, 0.228); r.rotation.y = 0.26 * s; const l = part(top, bar(), '#1d1d1f', 0.19 * s, -0.006, 0.12); l.scale.set(0.007, 0.007, 0.2); l.rotation.y = -0.52 * s; } part(top, bar(), '#1d1d1f', 0, -0.012, 0.24).scale.set(0.06, 0.007, 0.007); }
        if (o.cap) { part(top, hood(), o.cap).scale.set(1.045, 1.03, 1.045); const k = part(top, peak(), o.cap, 0, 0.072, 0.235); k.rotation.x = 0.16; }
        if (o.hat === 'chef') part(top, toque(), '#ffffff', 0, 0.015, -0.03).rotation.x = -0.12;
        if (o.pack) { part(body, satchel(), o.pack); for (const s of [-1, 1]) part(body, strip(shape, 0.85 * s, 0.1, 0.24, 0.55), o.pack); }
        if (o.big) head.scale.setScalar(o.big);
        return { root, body, head, arms, legs, parts, part, joint };
    };
};
