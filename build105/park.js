/* 105 圓形園區立體模型（第二輪修正）：依 full11.py、site.png 與 4-修正.md 製作，店中心為 (0,0) */
window.Park105 = function (T, k) {
    const b = k.builder('park');
    const D = Math.PI / 180;

    // 確定性亂數（固定種子，確保每次載入一致且左右對稱）
    let seed = 7105;
    const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const rng = (a, c) => a + (c - a) * rnd();

    // full11.py 極座標換算：0 度在 +Z（店正前方），90 度在 +X（右），180 度在 -Z（店正後方）
    const P = (r, deg, cx = 0, cz = 0) => [cx + r * Math.sin(deg * D), cz + r * Math.cos(deg * D)];
    const pArc = (m, r0, r1, degA, degB, y, h, cx = 0, cz = 0) => {
        const a0 = (90 - degB) * D, a1 = (90 - degA) * D;
        b.arc(m, cx, cz, r0, r1, Math.min(a0, a1), Math.max(a0, a1), y, h);
    };
    const pArcSym = (m, r0, r1, degA, degB, y, h, cx = 0, cz = 0) => {
        pArc(m, r0, r1, degA, degB, y, h, cx, cz);
        pArc(m, r0, r1, -degB, -degA, y, h, -cx, cz);
    };
    // 左右對稱方塊與平板工具
    const boxSym = (m, x, y, z, w, h, d, ry = 0) => {
        b.box(m, x, y, z, w, h, d, ry);
        b.box(m, -x, y, z, w, h, d, -ry);
    };
    const slabSym = (m, pts, y, h) => {
        b.slab(m, pts, y, h);
        b.slab(m, pts.slice().reverse().map(p => [-p[0], p[1]]), y, h);
    };
    // 兩點間直線鋪面帶（預設頂面 Y=0.01，與 Y=0.02 主廣場錯開 0.01 防閃爍）
    const strip = (m, x0, z0, x1, z1, w, y = -0.085, h = 0.095) => {
        const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
        if (L < 0.01) return;
        b.box(m, (x0 + x1) / 2, y, (z0 + z1) / 2, w, h, L, Math.atan2(dx, dz));
    };
    const stripSym = (m, x0, z0, x1, z1, w, y = -0.085, h = 0.095) => {
        strip(m, x0, z0, x1, z1, w, y, h);
        strip(m, -x0, z0, -x1, z1, w, y, h);
    };
    // 二階貝茲曲線採樣
    const qBez = (p0, p1, p2, n) => {
        const out = [];
        for (let i = 0; i <= n; i++) {
            const t = i / n, u = 1 - t;
            out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
        }
        return out;
    };
    // 加入對稱實例點位（單元模型皆以 +Z 為正面、自身左右對稱）
    const pushSym = (arr, x, y, z, ry = 0, s = 1) => {
        arr.push([x, y, z, ry, s]);
        if (Math.abs(x) > 0.001) arr.push([-x, y, z, -ry, s]);
    };
    // 局部座標旋轉繪製至主 builder（將少量結構件同材質合併進靜態批次，不額外增加批數）
    const at = (px, py, pz, ry = 0) => {
        const co = Math.cos(ry), si = Math.sin(ry);
        const W = (lx, lz) => [px + lx * co + lz * si, pz - lx * si + lz * co];
        return {
            box: (m, lx, ly, lz, w, h, d, lry = 0) => {
                const [wx, wz] = W(lx, lz);
                b.box(m, wx, py + ly, wz, w, h, d, ry + lry);
            },
            round: (m, lx, ly, lz, w, h, d, r, lry = 0) => {
                const [wx, wz] = W(lx, lz);
                b.round(m, wx, py + ly, wz, w, h, d, r, ry + lry);
            },
            cyl: (m, lx, ly, lz, r, h, r2, seg) => {
                const [wx, wz] = W(lx, lz);
                b.cyl(m, wx, py + ly, wz, r, h, r2, seg);
            },
            tube: (m, pts, r, straight) => b.tube(m, pts.map(([lx, ly, lz]) => {
                const [wx, wz] = W(lx, lz);
                return [wx, py + ly, wz];
            }), r, straight)
        };
    };
    const many = (label, draw, spots) => {
        if (spots.length) b.many(label, draw, spots);
    };

    /* ==================== 1. 河流（半徑 84.5～91.5）、兩岸石頭、外綠帶 ==================== */
    pArcSym('stone', 84.2, 91.5, 0, 180, -0.45, 0.10);
    pArcSym('paving', 91.1, 91.5, 0, 86.8, -0.34, 0.33);
    pArcSym('paving', 91.1, 91.5, 93.2, 174.98, -0.34, 0.33);
    {   // 12 點鐘河口：岸邊石順著喇叭口往瀑布彎進去，瀑布和環河是同一片水
        const near = [], far = [];
        for (let i = 0; i <= 14; i++) { const z = -91.0 - 6.4*i/14, w = k.inlet(z), s = (k.inlet(z + .05) - k.inlet(z - .05))/.1, l = Math.hypot(1, s); near.push([w, z]); far.unshift([w + .42/l, z - .42*s/l]); }
        slabSym('paving', [...near, ...far], -0.34, 0.33);
    }
    pArcSym('paving', 84.15, 84.55, 0, 86.5, -0.34, 0.33);
    pArcSym('paving', 84.15, 84.55, 93.5, 180, -0.34, 0.33);

    // 環道與河流間的外圈草地（頂面 Y=-0.02）
    pArcSym('grass', 79.5, 84.2, 0, 85.0, -0.12, 0.10);
    pArcSym('grass', 79.5, 84.2, 95.0, 180, -0.12, 0.10);

    // 兩岸石頭點位（合併為單一 stone 雙石塊實例群，靠隨機轉向與縮放自然變化）
    const rockSpots = [];
    for (let deg = 4; deg <= 176; deg += 7.5) {
        if (Math.abs(deg - 90) < 6) continue;
        const [ix, iz] = P(rng(84.35, 84.7), deg + rng(-1.8, 1.8));
        pushSym(rockSpots, ix, -0.08, iz, rng(0, 6.28), rng(0.75, 1.25));
        const [ox, oz] = P(91.05, deg + rng(-1.8, 1.8));
        pushSym(rockSpots, ox, -0.08, oz, rng(0, 6.28), rng(0.65, 1.02));
    }

    /* ==================== 2. 圓圈車道（中線 76、寬 7）與左右隧道口道路（x=±110） ==================== */
    pArcSym('asphalt', 72.5, 79.5, 0, 180, -0.10, 0.10);
    boxSym('asphalt', 102.0, -0.10, 0, 16.0, 0.10, 7.0);
    const flareN = qBez(P(79.5, 75), [82.5, 4.3], [94.0, 3.5], 10);
    const flareS = qBez([94.0, -3.5], [82.5, -4.3], P(79.5, 105), 10);
    {
        const fN = flareN, fS = flareS;
        const inner = [];
        for (let i = 1; i < 10; i++) inner.push(P(79.5, 105 - 30 * i / 10));
        slabSym('asphalt', [...fN, ...fS, ...inner], -0.10, 0.10);

        const cNo = qBez(P(79.85, 75), [82.7, 4.65], [94.0, 3.85], 10);
        const cNi = qBez(P(79.5, 75), [82.5, 4.3], [94.0, 3.5], 10).reverse();
        slabSym('curb', [...cNo, ...cNi], 0.0, 0.10);
        const cSo = qBez(P(79.85, 105), [82.7, -4.65], [94.0, -3.85], 10);
        const cSi = qBez(P(79.5, 105), [82.5, -4.3], [94.0, -3.5], 10).reverse();
        slabSym('curb', [...cSo, ...cSi], 0.0, 0.10);
    }
    boxSym('curb', 102.0, 0.0, 3.675, 16.0, 0.10, 0.35);
    boxSym('curb', 102.0, 0.0, -3.675, 16.0, 0.10, 0.35);
    // 橋面跟隨兩側喇叭口收束，覆蓋河岸至河心的實際車道寬度。
    const bridgeNorth = flareN.filter(p => p[0] >= 83.7 && p[0] <= 91.9).map(([x,z]) => [x,z + 0.25]);
    const bridgeSouth = flareS.filter(p => p[0] >= 83.7 && p[0] <= 91.9).map(([x,z]) => [x,z - 0.25]);
    slabSym('curb', [...bridgeNorth, ...bridgeSouth.reverse()], -0.22, 0.14);
    for (const side of [bridgeNorth, bridgeSouth]) {
        for (let j = 1; j < side.length; j++) {
            const [x0,z0] = side[j - 1], [x1,z1] = side[j];
            const x = (x0+x1)/2, z = (z0+z1)/2, len = Math.hypot(x1-x0,z1-z0), yaw = -Math.atan2(z1-z0,x1-x0);
            b.box('white', x, 0.58, z, len, 0.32, 0.32, yaw);
            b.box('steel', x, 0.91, z, len, 0.07, 0.14, yaw);
        }
        for (const i of [...new Set([1, Math.floor(side.length / 3), Math.floor(side.length * 2 / 3), side.length - 2])]) {
            const [px, pz] = side[i];
            b.box('black', px, 0.27, pz, 0.10, 0.62, 0.10);
        }
    }
    boxSym('lineY', 96.0, 0.01, 0, 28.0, 0.012, 0.24);
    boxSym('lineW', 97.5, 0.01, 3.25, 25.0, 0.012, 0.14);
    boxSym('lineW', 97.5, 0.01, -3.25, 25.0, 0.012, 0.14);

    pArcSym('curb', 79.5, 79.85, 2.2, 16.0, 0.0, 0.10);
    pArcSym('curb', 79.5, 79.85, 40.0, 75.0, 0.0, 0.10);
    pArcSym('curb', 79.5, 79.85, 105.0, 180.0, 0.0, 0.10);
    pArcSym('curb', 72.15, 72.5, 2.5, 16.0, 0.0, 0.10);
    // 6m rounded corners connect the straight approach to the half-ring.
    const mouth = (z, side) => {
        const r = 6, cz = z + side * r, angle = Math.acos(cz / (72.5 - r)) / D;
        const cx = Math.sqrt((72.5 - r) ** 2 - cz ** 2);
        const start = side > 0 ? 180 : 0;
        const curve = radius => Array.from({length: 17}, (_, i) =>
            P(radius, start + (angle - start) * i / 16, cx, cz));
        const edge = curve(r);
        slabSym('curb', [[48, z], ...edge, ...curve(r - 0.35).reverse(), [48, z + side * 0.35]], 0, 0.10);
        return { angle, edge };
    };
    const south = mouth(37.6, 1), north = mouth(30.6, -1);
    pArcSym('curb', 72.15, 72.5, 40, south.angle, 0, 0.10);
    pArc('curb', 72.15, 72.5, north.angle, 170.4, 0, 0.10);
    pArc('curb', 72.15, 72.5, -173.7, -north.angle, 0, 0.10);
    const ringEdge = Array.from({length: 11}, (_, i) =>
        P(72.5, south.angle + (north.angle - south.angle) * (i + 1) / 12));
    slabSym('asphalt', [[48, 37.6], ...south.edge, ...ringEdge, ...north.edge.reverse(), [48, 30.6]], -0.10, 0.10);

    for (let deg = 7; deg <= 79; deg += 4.5) pArcSym('lineY', 75.88, 76.12, deg, deg + 2.4, 0.01, 0.012);
    for (let deg = 101; deg <= 173; deg += 4.5) pArcSym('lineY', 75.88, 76.12, deg, deg + 2.4, 0.01, 0.012);

    /* ==================== 3. 園區主草地（挖除店鋪、坡道、第二逃生梯三個洞）與植草溝 ==================== */
    {
        const outerGrass = [];
        for (let i = 0; i < 96; i++) {
            const a = (i / 96) * Math.PI * 2;
            outerGrass.push([72.2 * Math.cos(a), 72.2 * Math.sin(a)]);
        }
        const storeHoles = [[
            [-8.0, 8.0], [8.0, 8.0], [8.0, -8.0],
            [5.25, -8.0], [5.25, -36.0], [-1.02, -36.0], [-1.02, -8.0],      // 雙線坡道
            [-8.0, -8.0]
        ], [[-11.5, -2.8], [-9.5, -2.8], [-9.5, -9.05], [-11.5, -9.05]]];     // 第二座逃生梯
        b.slab('grass', outerGrass, -0.12, 0.10, storeHoles);
    }

    pArcSym('grass2', 69.8, 71.3, 47, 54, -0.10, 0.09);
    pArcSym('grass2', 69.8, 71.3, 66, 87, -0.10, 0.09);
    pArcSym('grass2', 69.8, 71.3, 94, 167, -0.10, 0.09);

    /* ==================== 4. 後面閘門兩座（左右對稱，設於 ±128 度處） ==================== */
    for (const sgn of [1, -1]) {
        const deg = sgn * 128, ry = deg * D;
        const [xIn, zIn] = P(71.75, deg);
        const [xOut, zOut] = P(80.25, deg);
        const [xMid, zMid] = P(76.0, deg);
        const [xStop, zStop] = P(76.0, deg - sgn * 1.4);
        b.round('black', xIn, 0.0, zIn, 0.55, 1.18, 0.55, 0.12, ry);
        b.box('steel', xIn, 1.18, zIn, 0.58, 0.05, 0.58, ry);
        b.box('light', xIn, 0.85, zIn, 0.57, 0.06, 0.18, ry);
        b.round('black', xOut, 0.0, zOut, 0.55, 1.18, 0.55, 0.12, ry);
        b.box('steel', xOut, 1.18, zOut, 0.58, 0.05, 0.58, ry);
        // 欄杆會升降，在 life.js
        b.box('lineW', xStop, 0.01, zStop, 0.32, 0.012, 6.6, ry + Math.PI / 2);
        b.box('black', xMid, 0.0, zMid, 0.45, 0.025, 6.8, ry + Math.PI / 2);
    }

    /* ==================== 5. 店外圍鋪面、右側外帶排隊區（x:8～14, z:-3～3）與退開 6m 外之分界綠籬 ==================== */
    // 店前廣場（X: -14.2～14.2, Z: 8.0～14.0，頂面 Y=0.02，與兩側消防步道切齊不重疊）
    b.box('paving', 0, -0.08, 11.0, 28.4, 0.10, 6.0);
    // 店左右各一條 1.4 公尺淺灰邊，只在圍牆後面
    boxSym('paving', 8.7, -0.08, -4.1, 1.4, 0.10, 7.8);
    // 店後步道（避開坡道和左後方的逃生梯洞）
    b.box('paving', 10.93, -0.08, -9.15, 11.36, 0.10, 2.3);
    b.box('paving', -5.26, -0.08, -9.15, 8.48, 0.10, 2.3);
    b.box('paving', -14.05, -0.08, -9.15, 5.1, 0.10, 2.3);
    b.box('paving', -10.5, -0.08, -10.4, 4.2, 0.10, 2.7);           // 逃生梯出口平台

    /* 左右圍牆（擁有者 2027-01-01：「左右的牆都要依直線，另外我希望是樹與牆壁，避免讓人看到後面」）
       從店牆到環道旁同一條直線 z=0，2.2 公尺高，只在 ±15.6 各留一扇實心小門給員工和逃生用；牆前綠籬、牆後一排柳杉 */
    const GATE = 15.6;
    for (const [xA, xB] of [[8.02, GATE - 1], [GATE + 1, 71.3]]) {
        const cx = (xA + xB) / 2, w = xB - xA;
        boxSym('white', cx, 0.0, 0.0, w, 2.2, 0.24);
        boxSym('curb', cx, 2.2, 0.0, w, 0.06, 0.32);
        boxSym('hedge', cx + .1, -0.02, 0.62, w - .3, 0.85, 0.85);
    }
    boxSym('paving', GATE, -0.08, 0.0, 2.0, 0.10, 4.2);
    boxSym('paving', GATE, -0.08, 5.05, 1.8, 0.10, 5.9);
    boxSym('paving', GATE, -0.08, -5.05, 1.8, 0.10, 5.9);
    for (const u of [-0.93, 0.93]) boxSym('black', GATE + u, 0.0, 0.0, 0.14, 2.26, 0.28);
    boxSym('black', GATE, 2.12, 0.0, 1.72, 0.14, 0.28);
    for (const u of [-0.435, 0.435]) boxSym('white', GATE + u, 0.05, 0.0, 0.85, 2.05, 0.07);
    boxSym('steel', GATE + 0.09, 1.0, 0.05, 0.04, 0.32, 0.05);
    boxSym('steel', GATE - 0.09, 1.0, 0.05, 0.04, 0.32, 0.05);
    for (const gx of [-GATE, GATE]) for (const u of [-0.44, 0.44]) {        // 禁止進入圓牌，只掛在客人這一面
        b.box('red', gx + u, 1.42, 0.045, 0.30, 0.30, 0.02); b.box('white', gx + u, 1.54, 0.06, 0.22, 0.06, 0.02);
    }

    /* ==================== 6. 店後專業車道（擁有者 2027-01-01：「後半部我只希望有專業的車道，(包含送貨，)收垃圾，員工車隊進出，我希望車庫是雙線道，其他都先改森林」）
       環道 → 7 公尺雙線道 → 中間接雙線坡道；右邊一圈給送貨車、左邊一圈給收運車（擁有者 2027-01-01：「動線都要很符合現實」，三個 AI 查過）。靠右行駛：進場 x=0.6、出場 x=3.65 ==================== */
    const RCX = 2.125, EL = RCX - 3.5, ER = RCX + 3.5, DOCK = [[-5, -1], [10.2, 1]];
    {
        const mouthR = qBez([ER, -65], [ER, -72.2], [12, -71.4], 12), mouthL = qBez([EL, -65], [EL, -72.2], [-7.9, -71.85], 12);
        // 左右各一圈單行道：右邊送貨、左邊收運。彎道中心線半徑 7.6、車道寬 4.6（內側半徑 5.3），繞一圈車頭就朝外，直線倒車約 11.5 公尺到門前
        const LOOP = DOCK.map(([x, s]) => {
            const cx = x + s * 7.6, q = (r, z, a0, a1) => Array.from({ length: 33 }, (_, i) => { const d = (a0 + (a1 - a0) * i / 32) * D; return [cx + s * r * Math.sin(d), z + r * Math.cos(d)]; });
            const edge = s > 0 ? ER : EL, side = x - s * 2.3, far = x + s * 2.3, cut = -Math.asin(5.3 / 9.9) / D;
            const pts = [...qBez([edge, -57], [edge, -49.3], [edge + s * 7.7, -49.3], 10), ...q(9.9, -39.4, 180, 90), ...q(9.9, -27, 90, cut + 14), ...qBez([cx + s * 9.9 * Math.sin((cut + 14) * D), -27 + 9.9 * Math.cos((cut + 14) * D)], [far, -27 + 9.9 * Math.cos(cut * D)], [far, -15.6], 8), [far, -12.9], [side, -12.9], ...qBez([side, -41], [side, -42.2], [edge + s * .9, -42.2], 5), [edge, -42.2]];
            return { x, s, cx, pts, isle: [...q(5.3, -39.4, 270, 90), ...q(5.3, -27, 90, -90)] };
        });
        const [padL, padR] = LOOP.map(l => l.pts);
        const ringBack = Array.from({ length: 7 }, (_, i) => P(72.6, 170.5 + 15.75 * i / 6));
        b.slab('asphalt', [[RCX, -36], [ER - .35, -36], [ER, -42], [ER, -65], ...mouthR, ...ringBack, ...mouthL.slice().reverse(), [EL, -65], [EL, -42], [EL + .35, -36]], -0.10, 0.10);
        b.slab('asphalt', padR, -0.10, 0.10); b.slab('asphalt', padL, -0.10, 0.10);
        // 路緣石沿著外緣走，跟柏油接在一起
        const kerb = (pts, side) => { for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < .02 || z0 === -12.9 && z1 === -12.9) continue;      // 裝卸位跟門口步道齊平，推車才過得去
           
            const nx = -dz / L * .15 * side, nz = dx / L * .15 * side; b.box('curb', (x0 + x1) / 2 + nx, 0, (z0 + z1) / 2 + nz, .3, .10, L + .06, Math.atan2(dx, dz)); } };
        kerb([...mouthR.slice().reverse(), ...padR.slice(0, -1)], -1); kerb([...mouthL.slice().reverse(), ...padL.slice(0, -1)], 1);
        for (const l of LOOP) { b.slab('grass2', l.isle, -0.02, 0.10); kerb([...l.isle, l.isle[0]], l.s); }      // 中島只種矮的，不擋駕駛視線
        // 標線：雙黃中線、白邊線、停止線、方向箭頭
        for (const u of [-.11, .11]) b.box('lineY', RCX + u, 0.01, -60.6, .1, .012, 17.6);
        for (const u of [-.11, .11]) b.box('lineY', RCX + u, 0.01, -39.2, .1, .012, 6.4);
        for (const u of [-3.2, 3.2]) b.box('lineW', RCX + u, 0.01, -59.8, .12, .012, 9.6);
        for (const u of [-2.9, 2.9]) b.box('lineW', RCX + u, 0.01, -39.2, .12, .012, 6.4);
        b.box('lineW', 3.7, 0.01, -70.4, 2.9, .012, .4);           // 出去讓環道先走
        b.box('lineW', .55, 0.01, -42.6, 2.9, .012, .4);           // 進坡道前先停
        const arrow = (x, z, a) => { const c = Math.cos(a), n = Math.sin(a); b.slab('lineW', [[-.16, -1.7], [.16, -1.7], [.16, .3], [.48, .3], [0, 1.7], [-.48, .3], [-.16, .3]].map(([u, v]) => [x + u * c + v * n, z - u * n + v * c]), .01, .012); };      // a：朝哪邊，0 是朝店
        arrow(.55, -59, 0); arrow(3.7, -59, Math.PI); arrow(.55, -45.5, 0); arrow(3.7, -45.5, Math.PI);
        for (const { x, s, cx } of LOOP) {                            // 單行箭頭、裝卸位（7.5 × 3.5）、車尾擋輪座、門口黃斜線、人車分開的短柱
            arrow(cx, -47, s * Math.PI / 2); arrow(cx + s * 7.6, -33.2, 0); arrow(cx, -19.4, -s * Math.PI / 2); arrow(x, -33.2, Math.PI);
            for (const u of [-1.75, 1.75]) b.box('lineW', x + u, 0.01, -17.75, .12, .012, 7.5);
            b.box('lineW', x, 0.01, -21.5, 3.62, .012, .12);
            for (const u of [-.72, .72]) b.round('curb', x + u, 0, -14.97, .62, .14, .2, .04);
            for (let i = 0; i < 6; i++) b.box('lineY', x - 1.45 + i * .58, 0.01, -13.45, .12, .012, .9, .6);
            b.box('paving', x, -0.08, -11.65, 4.4, 0.10, 2.7);
            for (const u of [-2, -.95, .95, 2]) { b.cyl('black', x + u, 0, -12.5, .09, .95, .09, 12); b.cyl('white', x + u, .72, -12.5, .094, .12, .094, 12); }
        }
        for (const [x, m] of [[EL - .75, 'red'], [ER + .75, 'green']]) { b.cyl('black', x, 0, -37.2, .12, 1.05, .12, 12); b.cyl(m, x, .85, -37.2, .125, .14, .125, 12); }
    }
    // 坡道兩側矮牆，接店後蓋板的護欄
    for (const x of [-1.13, 5.38]) b.round('curb', x, 0, -27.05, 0.20, 1.05, 17.9, 0.10);

    /* ==================== 9. 前面客人活動區：噴水池、弧形雨水花園、看山階梯座、戶外座位 ==================== */
    const FZ = 40.0;

    // 中央南北步道與等候廣場（X:-11～11、Z:8～45 範圍內除噴水池外全部低於 1.2m）
    b.box('paving', 0.0, -0.08, 21.0, 6.0, 0.10, 14.0);
    b.box('paving', 0.0, -0.08, 58.25, 6.0, 0.10, 12.5);
    b.round('paving', 0.0, -0.08, 68.3, 18.0, 0.10, 7.6, 0.8);
    b.box('paving', 0.0, -0.08, 72.3, 6.0, 0.10, 0.4);
    b.round('paving', 0.0, -0.08, 82.0, 12.0, 0.10, 4.3, 0.6);
    for (const bx of [4.0, 6.0, 8.0]) {
        b.cyl('black', bx, 0.02, 70.6, 0.14, 0.78, 0.14, 12);
        b.cyl('black', -bx, 0.02, 70.6, 0.14, 0.78, 0.14, 12);
        b.cyl('light', bx, 0.74, 70.6, 0.145, 0.05, 0.145, 12);
        b.cyl('light', -bx, 0.74, 70.6, 0.145, 0.05, 0.145, 12);
    }

    boxSym('paving', 16.75, -0.08, 25.0, 27.5, 0.10, 2.2);
    pArcSym('paving', 24.0, 26.0, 7.2, 143, -0.08, 0.10, 0, FZ);

    for (const sx of [-1, 1]) {
        b.cyl('paving', sx * 19.0, -0.08, 20.6, 6.2, 0.10, 6.2, 24);
        b.cyl('deck', sx * 19.0, 0.02, 20.6, 5.4, 0.03, 5.4, 24);
    }
    stripSym('paving', 14.0, 13.4, 16.5, 16.8, 2.2);

    // 噴水池廣場與池體（Z=40，依規範保留）
    b.cyl('paving', 0.0, -0.08, FZ, 12.0, 0.10, 12.0, 24);
    pArcSym('curb', 10.88, 11.12, 0, 180, 0.02, 0.012, 0, FZ);
    pArcSym('curb', 9.08, 9.32, 0, 180, 0.02, 0.012, 0, FZ);

    // 池體、水面和噴水在 fountain.js（Antigravity 做的）

    // 弧形雨水花園（左右對稱，|X|>=13.6）
    {
        const capArc = (rMid, hw, degA, degB) => {
            const pts = [], end = (deg, from) => { const [x, z] = P(rMid, deg, 0, FZ); for (let i = 1; i < 16; i++) { const a = from - Math.PI * i / 16; pts.push([x + hw * Math.cos(a), z + hw * Math.sin(a)]); } };
            for (let i = 0; i <= 28; i++) pts.push(P(rMid + hw, degA + (degB - degA) * i / 28, 0, FZ));
            end(degB, (90 - degB) * D);
            for (let i = 28; i >= 0; i--) pts.push(P(rMid - hw, degA + (degB - degA) * i / 28, 0, FZ));
            end(degA, (270 - degA) * D);                             // 兩頭都往外圓，不再凹進去
            return pts;
        };
        // 靜水鏡池：深色石緣高出地面 34 公分，水面離石緣 5 公分（擁有者 2027-01-01：「左右兩邊水道很假」）
        const flip = p => p.map(([x, z]) => [-x, z]).reverse(), outer = capArc(17.6, 1.62, 66, 114), inner = capArc(17.6, 1.3, 66, 114);
        slabSym('grass2', capArc(17.6, 3.1, 63, 117), -0.07, 0.10);
        slabSym('curb', capArc(17.6, 1.92, 66, 114), 0.02, 0.03);
        for (const f of [p => p, flip]) b.slab('dark', f(outer), 0.03, 0.34, [f(inner)]);
        slabSym('water', capArc(17.6, 1.32, 66, 114), 0.28, 0.04);
    }

    // 看山弧形階梯座（Z>=50.7，最高 0.84m）
    pArcSym('grass2', 15.6, 22.3, 16, 49, -0.08, 0.11, 0, FZ);
    const tiers = [
        [16.0, 17.2, 0.84],
        [17.2, 18.5, 0.68],
        [18.5, 19.7, 0.56],
        [19.7, 21.0, 0.40],
        [21.0, 22.2, 0.28]
    ];
    for (let i = 0; i < tiers.length; i++) {
        const [rA, rB, hTop] = tiers[i];
        const isSeat = i % 2 === 0;
        pArcSym(isSeat ? 'white' : 'paving', rA, rB, 17, 48, 0.03, hTop - 0.03, 0, FZ);
        if (isSeat) {
            pArcSym('stone', rB - 0.08, rB + 0.06, 17, 48, hTop - 0.06, 0.07, 0, FZ);
            pArcSym('light', rB + 0.01, rB + 0.05, 17.5, 47.5, hTop - 0.10, 0.03, 0, FZ);
        }
    }

    /* ==================== 10. 左右綜合停車場（畫線、充電柱、無障礙車位、樹、綠籬、消防切角） ==================== */
    boxSym('curb', 39.075, -0.10, 29.0, 17.85, 0.09, 30.8);
    boxSym('paving', 33.5, -0.07, 29.0, 6.0, 0.08, 30.0);
    boxSym('paving', 45.25, -0.07, 23.0, 5.5, 0.08, 15.0);
    boxSym('paving', 45.25, -0.07, 40.2, 5.5, 0.08, 5.2);
    for (const gz of [16.75, 19.25, 21.75, 29.25, 38.95, 41.45]) {
        boxSym('turf', 45.05, 0.010, gz, 4.9, 0.008, 2.3);
    }
    for (const gz of [27.75, 30.25, 32.75]) {
        boxSym('turf', 33.7, 0.010, gz, 5.3, 0.008, 2.3);
    }

    boxSym('parking', 39.5, -0.08, 25.8, 6.0, 0.08, 36.4);
    boxSym('parking', 45.25, -0.08, 11.55, 5.5, 0.08, 7.9);
    boxSym('parking', 45.25, -0.08, 34.1, 5.5, 0.08, 7.0);
    slabSym('parking', [[42.5, 28.0], [45.4, 30.6], [42.5, 30.6]], -0.08, 0.08);

    // 北側消防車直通店前廣場之鋪面通道（X:14.2～36.5, Z:8.0～14.0，與店前廣場切齊不重疊）
    boxSym('paving', 25.35, -0.08, 11.0, 22.3, 0.10, 6.0);
    for (const bz of [8.8, 11.0, 13.2]) {
        b.cyl('black', 30.0, 0.02, bz, 0.13, 0.72, 0.13, 12);
        b.cyl('black', -30.0, 0.02, bz, 0.13, 0.72, 0.13, 12);
        b.cyl('lineY', 30.0, 0.62, bz, 0.135, 0.08, 0.135, 12);
        b.cyl('lineY', -30.0, 0.62, bz, 0.135, 0.08, 0.135, 12);
    }

    boxSym('paving', 33.5, 0.010, 25.1, 6.0, 0.010, 2.4);
    boxSym('paving', 43.75, 0.010, 25.1, 2.5, 0.010, 2.4);
    for (let k = 0; k < 6; k++) {
        boxSym('lineW', 36.95 + k * 0.95, 0.010, 25.1, 0.50, 0.012, 2.1);
    }
    // 兩端警示帶與斑馬線同寬，貼齊人行鋪面並低於標線頂面。
    boxSym('tactile', 35.85, 0.012, 25.1, 0.60, 0.012, 2.1);
    boxSym('tactile', 43.15, 0.012, 25.1, 0.60, 0.012, 2.1);

    for (const lz of [15.5, 18.0, 20.5, 23.0, 28.0, 30.5, 37.6, 40.1, 42.6]) {
        boxSym('lineW', 45.25, 0.012, lz, 5.4, 0.012, 0.16);
    }
    const evSpots = [];
    for (const cz of [16.75, 19.25, 21.75, 24.25, 26.75, 29.25, 38.85, 41.35]) {
        boxSym('curb', 47.1, 0.02, cz, 0.18, 0.10, 1.6);
        pushSym(evSpots, 47.85, 0.01, cz, -Math.PI / 2, 1);
    }

    boxSym('blue', 33.5, 0.010, 19.65, 5.9, 0.012, 3.4);
    boxSym('lineW', 33.5, 0.022, 17.9, 5.9, 0.012, 0.16);
    boxSym('lineW', 33.5, 0.022, 21.4, 5.9, 0.012, 0.16);
    boxSym('lineW', 30.6, 0.022, 19.65, 0.16, 0.012, 3.5);
    for (const sgn of [1, -1]) {
        const wx = sgn * 33.5;
        pArc('lineW', 0.16, 0.28, 0, 360, 0.022, 0.012, wx - 0.34, 20.03);
        b.cyl('lineW', wx + 0.24, 0.022, 19.22, 0.10, 0.012, 0.10, 12);
        b.box('lineW', wx + 0.12, 0.022, 19.58, 0.12, 0.012, 0.58);
        b.box('lineW', wx + 0.16, 0.022, 19.94, 0.48, 0.012, 0.12);
        b.box('lineW', wx - 0.08, 0.022, 20.28, 0.54, 0.012, 0.12, -0.48);
    }
    boxSym('lineY', 33.5, 0.012, 23.85, 5.9, 0.012, 0.14);
    for (let k = 0; k < 6; k++) {
        boxSym('lineW', 31.1 + k * 0.95, 0.012, 22.65, 0.10, 0.012, 2.0, 0.35);
    }
    boxSym('blue', 30.8, 0.02, 19.65, 0.22, 1.25, 0.28);
    boxSym('white', 30.8, 0.95, 19.65, 0.24, 0.24, 0.24);
    pushSym(evSpots, 30.8, 0.01, 18.4, Math.PI / 2, 1);

    for (const lz of [26.5, 29.0, 31.5, 34.0]) {
        boxSym('lineW', 33.5, 0.012, lz, 5.9, 0.012, 0.16);
    }
    for (const cz of [27.75, 30.25, 32.75]) {
        boxSym('curb', 31.3, 0.02, cz, 0.18, 0.10, 1.6);
        pushSym(evSpots, 30.7, 0.01, cz, Math.PI / 2, 1);
    }
    for (let mz = 35.0; mz <= 41.0; mz += 1.2) {
        boxSym('lineW', 31.6, 0.012, mz, 2.1, 0.012, 0.10);
        boxSym('lineW', 35.3, 0.012, mz, 2.1, 0.012, 0.10);
    }
    for (let bz = 41.8; bz <= 43.6; bz += 0.6) {
        boxSym('steel', 31.6, 0.02, bz, 0.9, 0.65, 0.05);
        boxSym('steel', 31.6, 0.62, bz, 0.9, 0.05, 0.05);
    }

    boxSym('hedge', 29.0, -0.02, 18.75, 1.3, 0.95, 8.9);
    boxSym('hedge', 29.0, -0.02, 35.5, 1.3, 0.95, 17.0);
    boxSym('hedge', 39.5, -0.02, 45.8, 19.0, 0.95, 1.3);
    boxSym('hedge', 39.0, -0.02, 6.8, 18.0, 0.95, 1.2);

    /* ==================== 11. 公車站四個（內圈兩站、外圈兩站，完全左右對稱，候車亭合併進靜態材質） ==================== */
    const shelterSpots = [];
    // 月台兩端接人行步道的 1.5m 緩坡，底部與周圍鋪面齊平。
    const stopRamp = (radius, deg, mirror, extend) => {
        const a = deg * D, endpoint = P(radius, deg), tx = Math.cos(a) * extend * 0.75 * mirror, tz = -Math.sin(a) * extend * 0.75;
        const rx = Math.sin(a) * mirror, rz = Math.cos(a), half = 0.75, rise = 0.12;
        const pos = [];
        for (const along of [-1, 1]) for (const across of [-half, half]) {
            const x = endpoint[0] * mirror + tx * (along + 1) + rx * across, z = endpoint[1] + tz * (along + 1) + rz * across;
            const h = along < 0 ? rise : 0;
            pos.push(x, 0.02, z, x, 0.02 + h, z);
        }
        const idx = [1,3,7,1,7,5, 0,6,4,0,4,2, 0,1,5,0,5,4, 2,6,7,2,7,3, 0,2,3,0,3,1, 4,5,7,4,7,6];
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.geo('deck', g);
    };
    {
        const bayInPts = [
            P(72.5, 16), P(69.5, 22),
            ...Array.from({ length: 9 }, (_, i) => P(69.5, 22 + 12 * i / 8)),
            P(72.5, 40),
            ...Array.from({ length: 9 }, (_, i) => P(72.5, 40 - 24 * i / 8))
        ];
        slabSym('asphalt', bayInPts, -0.10, 0.10);
        pArcSym('lineY', 69.52, 69.82, 22, 34, 0.01, 0.012);
        pArcSym('paving', 66.8, 69.5, 6.5, 41.5, -0.08, 0.10);
        pArcSym('deck', 67.1, 69.25, 21.5, 34.5, 0.02, 0.12);
        pArcSym('curb', 69.25, 69.5, 21.5, 34.5, 0.02, 0.125);
        pArcSym('lineY', 68.95, 69.20, 22, 34, 0.14, 0.012);
        const [sx, sz] = P(67.95, 28);
        pushSym(shelterSpots, sx, 0.14, sz, 28 * D, 1);
        for (const mirror of [-1, 1]) for (const end of [21.5, 34.5]) stopRamp(68.175, end, mirror, end === 21.5 ? -1 : 1);
    }
    {
        const bayOutPts = [
            P(79.5, 16), P(82.3, 22),
            ...Array.from({ length: 9 }, (_, i) => P(82.3, 22 + 12 * i / 8)),
            P(79.5, 40),
            ...Array.from({ length: 9 }, (_, i) => P(79.5, 40 - 24 * i / 8))
        ];
        slabSym('asphalt', bayOutPts, -0.10, 0.10);
        pArcSym('lineY', 81.98, 82.28, 22, 34, 0.01, 0.012);
        pArcSym('paving', 82.3, 84.15, 3.8, 41.5, -0.08, 0.10);
        pArcSym('deck', 82.55, 84.10, 21.5, 34.5, 0.02, 0.12);
        pArcSym('curb', 82.3, 82.55, 21.5, 34.5, 0.02, 0.125);
        pArcSym('lineY', 82.60, 82.85, 22, 34, 0.14, 0.012);
        const [sx, sz] = P(83.35, 28);
        pushSym(shelterSpots, sx, 0.14, sz, (28 + 180) * D, 1);
        for (const mirror of [-1, 1]) for (const end of [21.5, 34.5]) stopRamp(83.325, end, mirror, end === 21.5 ? -1 : 1);
    }
    for (const [sx, sy, sz, sry] of shelterSpots) {
        const q = at(sx, sy, sz, sry);
        q.box('black', -3.2, 0, -0.55, 0.12, 2.65, 0.12);
        q.box('black', 3.2, 0, -0.55, 0.12, 2.65, 0.12);
        q.box('black', 0, 0, -0.55, 0.10, 2.65, 0.10);
        q.round('black', 0, 2.65, 0.10, 7.0, 0.10, 1.85, 0.08);
        q.box('glass', 0, 2.75, 0.10, 6.7, 0.03, 1.65);
        q.box('light', 0, 2.62, 0.25, 5.8, 0.03, 0.12);
        q.box('glass', -1.6, 0.15, -0.55, 2.95, 2.40, 0.04);
        q.box('glass', 1.6, 0.15, -0.55, 2.95, 2.40, 0.04);
        q.box('black', -3.05, 0.20, -0.20, 0.12, 2.25, 0.65);
        q.box('glass', -2.98, 0.75, -0.20, 0.02, 1.35, 0.54);
        q.box('light', -2.97, 2.02, -0.20, 0.02, 0.08, 0.48);
        q.box('black', 3.05, 0.20, -0.20, 0.12, 2.25, 0.65);
        q.box('glass', 2.98, 0.75, -0.20, 0.02, 1.35, 0.54);
        q.box('light', 2.97, 2.02, -0.20, 0.02, 0.08, 0.48);
        q.round('white', 0, 0.42, -0.22, 4.4, 0.06, 0.44, 0.05);
        q.box('steel', -1.6, 0, -0.22, 0.08, 0.42, 0.34);
        q.box('steel', 1.6, 0, -0.22, 0.08, 0.42, 0.34);
    }

    /* ==================== 12. 斑馬線、減速標線、雙閃黃燈與當心行人警示標誌 ==================== */
    b.box('stone', 0.0, -0.05, 76.0, 6.4, 0.058, 6.8);
    boxSym('lineW', 3.35, 0.01, 76.0, 0.24, 0.012, 6.8);
    for (let kz = 73.1; kz <= 79.0; kz += 0.96) {
        b.box('lineW', 0.0, 0.01, kz, 4.8, 0.014, 0.52);
    }
    // 警示帶順著圓弧，離降緣約 30 公分，與斑馬線等寬。
    pArc('tactile', 71.55, 72.15, -2.4, 2.4, 0.012, 0.012, 0, 0);
    pArc('tactile', 79.85, 80.45, -2.4, 2.4, 0.012, 0.012, 0, 0);
    for (const deg of [4.2, 6.2, 8.2]) {
        const [ix, iz] = P(72.05, deg), [ox, oz] = P(79.95, deg);
        boxSym('black', ix, 0.02, iz, 0.08, 0.88, 0.08);
        boxSym('black', ox, 0.02, oz, 0.08, 0.88, 0.08);
    }
    pArcSym('black', 71.98, 72.10, 4.1, 8.3, 0.86, 0.06);
    pArcSym('black', 79.90, 80.02, 4.1, 8.3, 0.86, 0.06);

    for (const deg of [11.5, 13.0, 14.5]) {
        pArcSym('lineW', 73.0, 75.4, deg, deg + 0.35, 0.01, 0.012);
        pArcSym('lineW', 76.6, 79.0, deg, deg + 0.35, 0.01, 0.012);
    }
    for (const sgn of [1, -1]) {
        for (const [rA, dir] of [[74.2, -sgn], [77.8, sgn]]) {
            const [ax, az] = P(rA, sgn * 18.5);
            const ry = (sgn * 18.5 + (dir > 0 ? 90 : -90)) * D;
            b.box('lineW', ax, 0.01, az, 0.28, 0.012, 2.2, ry);
            b.box('lineW', ax + Math.sin(ry) * 1.1, 0.01, az + Math.cos(ry) * 1.1, 0.85, 0.012, 0.65, ry);
        }
    }

    // 雙閃黃燈柱移至等候廣場兩側 |X|=11.5（連遠端正視店面也不遮擋），並與警示牌合併至靜態批次
    const beaconSpots = [], signSpots = [];
    pushSym(beaconSpots, 11.5, 0.0, 71.2, 0, 1);
    pushSym(beaconSpots, 11.5, 0.0, 80.6, Math.PI, 1);
    {
        const [sx1, sz1] = P(71.5, 42.5);
        const [sx2, sz2] = P(80.5, 42.5);
        pushSym(signSpots, sx1, 0.0, sz1, (42.5 + 90) * D, 1);
        pushSym(signSpots, sx2, 0.0, sz2, (42.5 - 90) * D, 1);
    }
    for (const [bx, by, bz, bry] of beaconSpots) {
        const q = at(bx, by, bz, bry);
        q.cyl('black', 0, 0, 0, 0.07, 2.85, 0.06, 10);
        q.round('black', 0, 2.65, 0.08, 0.92, 0.38, 0.18, 0.06);
        q.cyl('lineY', -0.24, 2.84, 0.17, 0.13, 0.03, 0.13, 12);
        q.cyl('lineY', 0.24, 2.84, 0.17, 0.13, 0.03, 0.13, 12);
    }
    for (const [sx, sy, sz, sry] of signSpots) {
        const q = at(sx, sy, sz, sry);
        q.cyl('steel', 0, 0, 0, 0.045, 2.35, 0.045, 8);
        q.tube('red', [[-0.38, 2.12, 0.04], [0.38, 2.12, 0.04], [0.0, 2.78, 0.04], [-0.38, 2.12, 0.04]], 0.042, true);
        for (let i = 0; i < 5; i++) {
            q.box('white', 0, 2.14 + i * 0.11, 0.035, 0.62 - i * 0.125, 0.115, 0.025);
        }
        q.cyl('black', 0, 2.48, 0.052, 0.04, 0.07, 0.04, 8);
        q.box('black', 0, 2.31, 0.052, 0.07, 0.15, 0.02);
        q.tube('black', [[-0.06, 2.18, 0.052], [0.0, 2.32, 0.052], [0.06, 2.18, 0.052]], 0.016, true);
    }

    /* ==================== 13. 重複物件點位收集（傘、戶外桌椅、車、路燈、長椅、垃圾桶、灌木） ==================== */
    const umbCyan = [], umbPink = [], umbMono = [], cafeSpots = [];
    // 前區左右對稱戶外座位（圓心 ±19, 20.6，全部在 |X|>15）
    pushSym(umbCyan, 17.0, 0.05, 18.8, 0, 1);
    pushSym(umbPink, 21.3, 0.05, 19.2, 0.4, 1);
    umbMono.push(['white', 20.2, 0.05, 23.4], ['white', -20.2, 0.05, 23.4]);
    pushSym(cafeSpots, 17.0, 0.05, 18.8, 0.2, 1);
    pushSym(cafeSpots, 21.3, 0.05, 19.2, -0.4, 1);
    pushSym(cafeSpots, 20.2, 0.05, 23.4, 0.5, 1);
    // 白／黑傘面直接併入靜態 white/black 批次，傘柱已含於 cafe-set
    for (const [m, ux, uy, uz] of umbMono) {
        b.cyl(m, ux, uy + 2.08, uz, 1.82, 0.38, 0.10, 8);
    }

    // 停放車輛（共用底盤與車輪減少重複材質批次，車窗與車燈併入靜態批次）
    const carWhite = [], carGrey = [], carBlack = [], truckSpots = [];
    // 只留最外側這兩台固定的，其他車格由 life.js 的車進進出出；兩台貨車也改成會動的
    pushSym(carWhite, 45.1, 0.015, 38.85, -Math.PI / 2, 1);
    const allCars = [...carWhite, ...carGrey, ...carBlack];
    for (const [cx, cy, cz, cry] of allCars) {
        const q = at(cx, cy, cz, cry);
        if (T.Shape && T.ExtrudeGeometry) {
            const glass = new T.Shape();
            glass.moveTo(-1.55, 0.78); glass.lineTo(-1.12, 1.08); glass.quadraticCurveTo(-0.96, 1.27, -0.64, 1.27);
            glass.lineTo(0.56, 1.27); glass.quadraticCurveTo(0.86, 1.27, 1.10, 1.08); glass.lineTo(1.55, 0.80); glass.closePath();
            const pane = new T.ExtrudeGeometry(glass, { depth: 1.48, bevelEnabled: false, curveSegments: 5 });
            pane.translate(0, 0, -0.74); pane.rotateY(Math.PI / 2); pane.rotateY(cry); pane.translate(cx, cy, cz);
            b.geo('glass', pane);
        } else q.box('glass', 0, 0.73, -0.15, 1.56, 0.36, 1.80);
        q.box('light', 0, 0.46, 2.24, 1.42, 0.06, 0.06);
        q.box('red', 0, 0.52, -2.24, 1.46, 0.06, 0.06);
        for (const wx of [-0.84, 0.84]) {
            for (const wz of [-1.42, 1.40]) {
                if (T.CylinderGeometry) {
                    const hub = new T.CylinderGeometry(0.18, 0.18, 0.24, 10).rotateZ(Math.PI / 2).rotateY(cry);
                    hub.translate(cx + wx * Math.cos(cry) + wz * Math.sin(cry), cy + 0.33, cz - wx * Math.sin(cry) + wz * Math.cos(cry));
                    b.geo('steel', hub);
                } else q.box('steel', wx * 1.02, 0.09, wz, 0.23, 0.20, 0.36);
            }
        }
    }

    // 【修正 3】送貨車輛移至兩旁卸貨格（X=-17.75 與 X=+18.15, Z=-32.0，完全遠離 x:-11～11、z:-30～-8 視線廊道）
    for (const [tx, ty, tz, try0] of truckSpots) {
        const q = at(tx, ty, tz, try0);
        q.box('black', 0, 0.26, -0.2, 2.20, 0.18, 6.40);
        q.box('glass', 0, 1.22, 2.96, 1.92, 0.62, 0.06);
        q.box('light', 0, 0.58, 2.97, 1.75, 0.08, 0.05);
        q.box('red', 0, 0.52, -3.10, 1.95, 0.08, 0.05);
        for (const wx of [-1.02, 1.02]) {
            for (const wz of [-1.95, 2.10]) {
                q.box('black', wx, 0.0, wz, 0.26, 0.52, 0.76);
            }
        }
    }


    // 【修正 1 & 2】路燈：移開中央大道（x:-11～11）至兩旁（|X|>=12.8），且店四周 6m 內無燈桿
    // 位置在 lamp-spots.js，亮度照法規算好（lamps.js）；這裡只畫燈桿和矮柱
    const lampSpots = window.LampSpots105 ? LampSpots105() : [], lightSpots = lampSpots.filter(l => /road|path|lot/.test(l.kind)).map(l => [l.x, 0, l.z, l.ry, l.scale]);
    const lowSpots = lampSpots.filter(l => /low|plaza/.test(l.kind) && !(Math.abs(l.z - 71.2) < .1)).map(l => [l.x, 0, l.z, 0, 1]);      // 斑馬線那幾支原本就有矮柱

    // 長椅（高 0.80m < 1.2m，皆在店外 12m 以上）與垃圾桶（全部移出 x:-11～11 與店四周 6m 外）
    const benchSpots = [], binSpots = [];
    for (const deg of [75, 105, 132]) {
        const [bx, bz] = P(23.4, deg, 0, FZ);
        pushSym(benchSpots, bx, 0.02, bz, (deg + 180) * D, 1);
    }
    pushSym(benchSpots, 3.65, 0.02, 20.5, -Math.PI / 2, 1);
    pushSym(benchSpots, 3.65, 0.02, 58.5, -Math.PI / 2, 1);
    pushSym(benchSpots, 24.5, 0.02, 26.5, Math.PI, 1);


    {
        const [b1x, b1z] = P(67.9, 21.0);
        const [b2x, b2z] = P(83.4, 21.0);
        pushSym(binSpots, b1x, 0.02, b1z, 21 * D, 1);
        pushSym(binSpots, b2x, 0.02, b2z, (21 + 180) * D, 1);
    }
    pushSym(binSpots, 15.2, 0.02, 14.8, -Math.PI / 2, 1);
    pushSym(binSpots, 14.8, 0.02, 23.8, 0, 1);
    pushSym(binSpots, 12.2, 0.02, 66.8, -Math.PI / 2, 1);
    pushSym(binSpots, 29.8, 0.02, 26.4, Math.PI, 1);

    // 充電柱、路燈、長椅、垃圾桶之黑鋁／燈片／綠標小零件併入靜態批次，主體維持 many()
    for (const [lx, ly, lz, lry, ls = 1] of lightSpots) {
        at(lx, ly, lz, lry).box('light', 0, 4.51 * ls, 0.48 * ls, 0.13 * ls, 0.03 * ls, 0.62 * ls);
    }
    for (const [lx, ly, lz] of lowSpots) b.cyl('light', lx, .80, lz, .066, .07, .066, 10);
    for (const [ex, ey, ez, ery] of evSpots) {
        const q = at(ex, ey, ez, ery);
        q.box('black', 0, 0, 0, 0.28, 0.06, 0.22);
        q.box('black', 0, 0.28, 0.065, 0.14, 0.82, 0.02);
        q.box('green', 0, 1.02, 0.075, 0.10, 0.05, 0.02);
    }
    for (const [bx, by, bz, bry] of benchSpots) {
        const q = at(bx, by, bz, bry);
        q.box('black', -0.68, 0, 0, 0.08, 0.40, 0.46);
        q.box('black', 0.68, 0, 0, 0.08, 0.40, 0.46);
        q.box('black', -0.68, 0.47, -0.22, 0.06, 0.32, 0.06);
        q.box('black', 0.68, 0.47, -0.22, 0.06, 0.32, 0.06);
    }
    for (const [bx, by, bz, bry] of binSpots) {
        const q = at(bx, by, bz, bry);
        q.round('black', 0, 0.86, 0, 0.64, 0.05, 0.36, 0.10);
        q.box('black', -0.15, 0.91, 0, 0.20, 0.015, 0.16);
        q.box('green', 0.15, 0.91, 0, 0.20, 0.015, 0.16);
    }

    // 花灌木叢（最高約 0.85m < 1.2m，並於店左右 20m 內側面綠地替換原本高針葉樹）
    const shrubGreen = [], shrubPink = [], shrubWhite = [];
    // 【修正 4】店左右 20m 內（|X|=18～27）側面綠帶改配置對稱矮灌木群，不遮擋側面寬窗視線
    for (const [sx, sz, arr] of [
        [18.5, 4.8, shrubGreen], [21.2, 5.6, shrubWhite], [24.0, 4.6, shrubPink], [26.8, 5.5, shrubGreen],
        [27.0, 18.2, shrubPink]
    ]) pushSym(arr, sx, -0.02, sz, sx * 0.4, 0.95);
    // 連續低花草帶：步道兩側、噴水池外圈、兩座弧形雨水花園外緣、店後半圓車道外側。
    const edgeGrassSpots = [], edgeFlowerSpots = [];
    const addGrass = (x, z, ry, flower) => { const p = [x, -0.02, z, ry, 1]; edgeGrassSpots.push(p); if (flower) edgeFlowerSpots.push(p); };
    const lineBand = (ax, az, bx, bz, spacing = 0.44) => {
        const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.max(1,Math.floor(len/spacing));
        const nx=-dz/len,nz=dx/len;
        for(let row=0;row<2;row++) for(let i=0;i<=n;i++) {
            const t=(i+(row?0.5:0))/n,off=row?0.19:-0.19,x=ax+dx*t+nx*off,z=az+dz*t+nz*off;
            addGrass(x,z,Math.atan2(dx,dz),((i+row*2)%3)===0);
        }
    };
    // Front walk beds in two rows.
    for(const side of [-1,1]) {
        lineBand(side*26.5,14.9,side*26.5,23.0);
    }
    // Fountain outer edge, leaving the entry open.
    for(let a=20;a<=340;a+=1.95){if(a>158&&a<202)continue;const q=P(13.10,a,0,FZ);addGrass(q[0],q[1],a*D,Math.round(a/1.95)%3===0);}
    // Both rain-garden outer arcs, two staggered rows.
    for(const side of [-1,1]) lineBand(...P(23.00,side*65,0,FZ),...P(23.00,side*115,0,FZ),0.44);
    /* ==================== 14. 園區喬木配置（6 種造型大小顏色，店的左右 20m 內絕不放針葉樹） ==================== */
    const treeBroad = [], treeBright = [], treeConifer = [], treeTier = [], treeMaple = [], treeLiquidambar = [], treeFringe = [];
    // 【修正 4】店左右 20m 內（|X|<=28，加安全餘裕至 |X|<=30）絕不配置大針葉樹；若落於此區改為矮灌木或中矮闊葉樹
    const addParkTree = (kind, x, y, z, ry, s, sym) => {
        const put = (arr, px, pry) => {
            arr.push([px, y, z, pry, s]);
            if (sym && Math.abs(px) > 0.001) arr.push([-px, y, z, -pry, s]);
        };
        if (kind === 2 && Math.abs(x) <= 30.0) {
            // 店左右 20m 內原本的針葉樹點位一律改為矮灌木
            put(z >= 0 ? shrubGreen : shrubPink, x, ry);
            return;
        }
        const buckets = [treeBroad, treeBright, treeConifer, treeTier, treeMaple, treeLiquidambar, treeFringe];
        put(buckets[kind % buckets.length], x, ry);
    };

    // (A) 外綠帶對稱行道樹（r=82.0，停在 <=170 度使 |X|>14，不進後視線廊道）
    let idx = 0;
    for (const deg of [47, 54, 61, 68, 74, 107, 114, 121, 133, 141, 149, 157, 165, 170]) {
        const [tx, tz] = P(82.0, deg);
        addParkTree(idx % 7, tx, -0.02, tz, (idx * 1.3) % 6.28, rng(0.88, 1.08), true);
        idx++;
    }
    // (B) 後區內圈植草溝旁對稱林帶（r=66.3，100～168 度使 |X|>13.7，完全避開背面 x:-11～11）
    for (let deg = 100; deg <= 168; deg += 5.5) {
        const [tx, tz] = P(66.3, deg);
        addParkTree(idx % 7, tx, -0.02, tz, (idx * 1.7) % 6.28, rng(0.92, 1.15), true);
        idx++;
    }
    // (C) 前區客人綠地與停車場外圍對稱自然錯落樹群（店左右 20m 內側面走廊不放高樹，且針葉樹全在 |X|>30）
    {
        const placedF = [];
        const okFront = (x, z, r) => {
            if (x < 16.5 + r) return false;
            if (z < 3.5 + r) return false;
            if (x < 29.0 && z < 16.0 + r) return false;                    // 店側面 20m 內留給矮灌木與通透視線
            const d0 = Math.hypot(x, z);
            if (d0 > 67.8 - r) return false;
            if (z > 41.0 && d0 > 64.2 - r) return false;
            if (z > 29.8 - r && z < 38.4 + r && x > 27.0) return false;
            if (x > 28.0 - r && x < 49.5 + r && z > 5.8 - r && z < 47.0 + r) return false;
            if (z > 7.2 - r && z < 14.5 + r && x < 38.0) return false;
            if (Math.hypot(x, z - FZ) < 26.8 + r) return false;
            if (Math.hypot(x - 19.0, z - 20.6) < 7.0 + r) return false;
            if (Math.abs(z - 25.0) < 1.8 + r && x < 32.0) return false;
            return placedF.every(p => Math.hypot(x - p[0], z - p[1]) > (r + p[2]) * 0.92);
        };
        for (let tries = 0; tries < 1800 && placedF.length < 25; tries++) {
            const x = rng(17.0, 67.0), z = rng(4.0, 64.0), r = rng(1.7, 2.5);
            if (okFront(x, z, r)) {
                placedF.push([x, z, r]);
                addParkTree(placedF.length % 7, x, -0.02, z, rng(0, 6.28), r / 2.05, true);
            }
        }
    }
    // (D) 牆後一排柳杉，跟牆同一直線；小門後面留一條走道
    const screen = [];
    for (const x of [11.4, 13.3, ...Array.from({ length: 18 }, (_, i) => 18.3 + i * 2.7)]) if (Math.abs(x - GATE) > 1.9) for (const s of [-1, 1]) screen.push([s * x, -0.02, x < 14 ? -1.85 : -2.4, x * 1.7 + s, x < 14 ? .56 : rng(.76, .92)]);      // 枝葉不能穿過圍牆
    // (E) 後半部全部是森林，只讓開車道、坡道、店後步道和逃生梯出口
    {
        const placed = [], keep = [[-5.2, 9.4, -73, -34], [-2.5, 6.8, -37, -8], [-7.4, -1, -30, -8], [6, 12.6, -30, -8], [-12.6, 17.8, -51, -38], [-18.2, 18.2, -12.8, 0], [13.9, 17.3, -9, 0], [-17.3, -13.9, -9, 0], [-13.4, -7.6, -13.4, 0]];
        const ok = (x, z, r) => {
            if (z > -3.9 - r * .6 || Math.hypot(x, z) > 65.6 - r) return false;
            for (const [a, c, d, e] of keep) if (x > a - r * .75 && x < c + r * .75 && z > d - r * .75 && z < e + r * .75) return false;
            for (const cx of [17.8, -12.6]) if (Math.hypot(x - cx, z - Math.max(-39.4, Math.min(-27, z))) < 10.3 + r * 1.15) return false;      // 兩圈單行道
            return placed.every(p => Math.hypot(x - p[0], z - p[1]) > (r + p[2]) * 0.98);
        };
        for (let tries = 0; tries < 9000 && placed.length < 230; tries++) {
            const x = rng(-64, 64), z = rng(-64, -4), r = rng(1.9, 2.7);
            if (ok(x, z, r)) { placed.push([x, z, r]); [treeBroad, treeConifer, treeBright, treeConifer, treeTier, treeBroad, treeLiquidambar][placed.length % 7].push([x, -0.02, z, rng(0, 6.28), r / 1.95]); }
        }
        for (const cx of [17.8, -12.6]) for (let i = 0; i < 30; i++) shrubGreen.push([cx + (i % 3 - 1) * 1.55 + (i % 2 ? .3 : -.3), -0.02, -25.2 - Math.floor(i / 3) * 1.78 - (i % 2) * .5, i * 1.9, .72 + .07 * (i % 4)]);      // 中島矮灌木
        // 林下灌木，靠車道那一側看起來不會只有樹幹
        for (let tries = 0, n = 0; tries < 3000 && n < 120; tries++) { const x = rng(-40, 44), z = rng(-66, -13); if (ok(x, z, .35) ) { n++; shrubGreen.push([x, -0.02, z, rng(0, 6.28), rng(.9, 1.3)]); } }
    }

    // 九種樹形由 trees.js 畫（Gemini 設計）；allTrunks 只給檢查程式確認樹沒長在路上
    const fit = (a, n) => a.map(s => [s[0], s[1], s[2], s[3], s[4]*n]), odd = (a, r) => a.filter((s, i) => i % 2 === r);
    const treeSpots = {
        camphor: fit([...treeBroad, ...odd(treeMaple, 0)], 1), koelreuteria: fit([...treeBright, ...odd(treeMaple, 1)], 1), liquidambar: fit(treeLiquidambar, 1),
        ash: fit(treeTier, 1), cedar: [...screen, ...odd(treeConifer, 0)], bald: fit(odd(treeConifer, 1), 1), fringe: [...treeFringe],
        shrub: [...fit([...shrubGreen, ...shrubPink, ...shrubWhite], 1.0)], grass: edgeGrassSpots
    };
    const allTrunks = Object.entries(treeSpots).filter(e => e[0] !== 'shrub' && e[0] !== 'grass').flatMap(e => e[1]);
    // road-test.cjs 以縮放後冠幅半徑檢查灌木、咖啡樹與新花草帶。
    allTrunks.push(...[...shrubGreen, ...shrubPink, ...shrubWhite].map(s => [s[0], s[1], s[2], s[3], s[4], 1.05 * s[4]]));
    allTrunks.push(...edgeGrassSpots.map(s => [s[0], s[1], s[2], s[3], s[4], -1]));

    /* ==================== 15. b.many 實例模型繪製（共 29 個實例批＋20 個靜態合併批＝49 批 < 60 批） ==================== */
    // 河岸石頭（單一 stone 雙石塊造型，1 批）
    many('river-rock', c => {
        c.cyl('stone', 0, -0.08, 0, 0.42, 0.42, 0.21, 7);
        c.cyl('stone', 0.12, -0.05, 0.18, 0.28, 0.24, 0.18, 7);
    }, rockSpots);

    // 青色與粉紅陽傘傘面（各 1 批；傘柱與頂珠整合於同座標 cafe-set）
    many('umb-cyan', c => c.cyl('cyan', 0, 2.08, 0, 1.82, 0.38, 0.10, 8), umbCyan);
    many('umb-pink', c => c.cyl('pink', 0, 2.08, 0, 1.82, 0.38, 0.10, 8), umbPink);

    // 戶外圓桌＋四張極簡單椅＋傘柱＋青色外帶杯＋粉紅小蛋糕點綴（4 批）
    many('cafe-set', c => {
        c.cyl('black', 0, 0, 0, 0.28, 0.04, 0.26, 12);
        c.cyl('black', 0, 0.04, 0, 0.04, 2.40, 0.04, 8);
        c.cyl('white', 0, 2.44, 0, 0.08, 0.06, 0.02, 8);
        c.cyl('white', 0, 0.72, 0, 0.56, 0.04, 0.56, 16);
        c.cyl('cyan', -0.18, 0.76, 0.12, 0.038, 0.11, 0.046, 8);
        c.cyl('white', -0.18, 0.87, 0.12, 0.048, 0.018, 0.046, 8);
        c.cyl('white', 0.16, 0.76, -0.14, 0.09, 0.015, 0.09, 10);
        c.box('pink', 0.16, 0.775, -0.14, 0.08, 0.055, 0.08, 0.3);
        for (const [cx, cz, cry] of [[0, 0.88, Math.PI], [0, -0.88, 0], [0.88, 0, -Math.PI / 2], [-0.88, 0, Math.PI / 2]]) {
            const s = Math.sin(cry), co = Math.cos(cry);
            c.box('black', cx, 0.43, cz, 0.42, 0.04, 0.42, cry);
            c.box('black', cx - s * 0.18, 0.47, cz - co * 0.18, 0.40, 0.34, 0.04, cry);
            c.box('black', cx, 0, cz, 0.36, 0.43, 0.04, cry);
            c.box('black', cx, 0, cz, 0.04, 0.43, 0.36, cry);
        }
    }, cafeSpots);

    // 電動車充電柱（1 批，黑底座螢幕與綠燈已併入靜態批次）
    many('ev-charger', c => {
        c.box('white', 0, 0.06, 0, 0.22, 1.22, 0.14);
    }, evSpots);

    // 極簡電動轎車：固定車與 life.js 共用同一套尺寸輪廓；原有底盤／車身批次不變。

    const carProfile = (glass = false) => {
        const s = new T.Shape();
        if (glass) {
            s.moveTo(-1.55, 0.79); s.lineTo(-1.10, 1.08); s.quadraticCurveTo(-0.92, 1.29, -0.60, 1.29);
            s.lineTo(0.58, 1.29); s.quadraticCurveTo(0.88, 1.28, 1.10, 1.08); s.lineTo(1.55, 0.79); s.closePath();
        } else {
            s.moveTo(-2.22, 0.24); s.lineTo(-1.85, 0.24); s.lineTo(-1.85, 0.34); s.absarc(-1.42, 0.34, 0.43, Math.PI, 0, true);
            s.lineTo(0.97, 0.34); s.absarc(1.40, 0.34, 0.43, Math.PI, 0, true);
            s.lineTo(2.22, 0.26); s.lineTo(2.08, 0.62); s.lineTo(1.55, 0.79); s.lineTo(-1.55, 0.79); s.lineTo(-2.10, 0.60); s.closePath();
        }
        const width = glass ? 1.62 : 1.84;
        const g = new T.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 5 });
        g.translate(0, 0, -width / 2); g.rotateY(Math.PI / 2); return g;
    };
    many('car-base', c => {
        c.box('black', 0, 0.24, 0, 1.46, 0.18, 3.10);
        if (T.Shape && T.ExtrudeGeometry) c.geo('black', carProfile(true));
        else c.box('black', 0, 1.0, 0, 1.62, 0.42, 2.85);
        for (const wx of [-0.84, 0.84]) for (const wz of [-1.42, 1.40]) {
            if (T.CylinderGeometry) c.geo('black', new T.CylinderGeometry(0.30, 0.30, 0.22, 14).rotateZ(Math.PI/2).translate(wx, 0.30, wz));
            else c.box('black', wx, 0.0, wz, 0.22, 0.36, 0.60);
        }
    }, allCars);
    const makeCarBody = bodyMat => c => {
        if (!T.Shape || !T.ExtrudeGeometry) { c.round(bodyMat, 0, 0.18, 0, 1.84, 0.54, 4.52, 0.32); c.box('glass', 0, 0.98, -0.03, 1.62, 0.42, 2.85); c.box(bodyMat, 0, 1.31, -0.03, 1.68, 0.06, 1.18); return; }
        c.geo(bodyMat, carProfile(false));
        c.box(bodyMat, 0, 1.31, -0.03, 1.68, 0.06, 1.18);
        for (const x of [-0.80, 0.80]) for (const z of [-1.15, 1.12]) c.box(bodyMat, x, 1.03, z, 0.055, 0.48, 0.07);
    };
    many('car-white', makeCarBody('white'), carWhite);
    for (const [x, y, z, yaw] of carWhite) at(x, y, z, yaw).box('red', 0, 0.59, -2.211, 1.22, 0.045, 0.018);

    // 後勤電動廂型貨車（1 批，底盤輪胎與玻璃燈具併入靜態批次）


    // 園區路燈（1 批，發光燈片併入靜態 light）
    many('street-light', c => {
        c.cyl('black', 0, 0, 0, 0.13, 0.12, 0.11, 10);
        c.cyl('black', 0, 0.12, 0, 0.075, 4.48, 0.055, 10);
        c.box('black', 0, 4.54, 0.38, 0.18, 0.08, 0.92);
    }, lightSpots);

    many('矮柱燈', c => { c.cyl('black', 0, 0, 0, .07, .80, .07, 10); c.cyl('black', 0, .87, 0, .075, .03, .075, 10); }, lowSpots);

    // 園區長椅（無木紋：白石座面靠背 1 批，黑鋁腳架併入靜態 black）
    many('park-bench', c => {
        c.box('white', 0, 0.40, 0, 1.82, 0.07, 0.54);
        c.box('white', 0, 0.62, -0.22, 1.76, 0.16, 0.05);
    }, benchSpots);

    // 雙分類不鏽鋼垃圾桶（1 批，上蓋與綠標併入靜態批次）
    many('trash-bin', c => {
        c.box('steel', 0, 0, 0, 0.62, 0.86, 0.34);
    }, binSpots);

    // 三種矮花灌木叢（共 4 批）
    many('shrub-flower', c => {
        for (const [x,y,z] of [[.389,.565,.038],[.271,.503,.479],[-.312,.585,.422],[-.439,.528,.333],[-.341,.554,-.221],[-.116,.549,-.548],[.058,.590,-.376],[.404,.537,-.329]]) c.cyl('flowerW',x,y,z,.035,.06,.022,5);
    }, [...shrubPink, ...shrubWhite]);
    many('tree-trunk', () => {}, allTrunks);
    // 白色小花穗約占三分之一叢；葉片已交給 Trees105 共用風擺批次。
    many('grass-band-flowers', c => {
        const pos=[]; for(let i=0;i<4;i++){const a=i*Math.PI/2+0.2,x=Math.cos(a)*0.07,z=Math.sin(a)*0.07;pos.push(x-0.035,0.30,z,x+0.035,0.30,z,x,0.40,z+0.015);}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();c.geo('flowerW',g);
    }, edgeFlowerSpots);

    // 噴水池水下燈的光暈；步道和停車場改由 lamps.js 真的照亮
    const pools = [];
    for (let i=0;i<8;i++) pools.push([5*Math.cos(i*Math.PI/4),.32,FZ+5*Math.sin(i*Math.PI/4),0,4]);
    b.many('園區柔光', c=>c.ring('pool',0,0,0,0,1), pools);
    const all = b.done();
    {   // 環河水面：flow105 記每一點離源頭多遠（公尺）、離河心多遠，水紋才會順著河道轉彎
        const N = 120, G = [], F = [], add = (side, i, r) => { const d = Math.PI*i/N; G.push(side*r*Math.sin(d), -.075, -r*Math.cos(d)); F.push(88*d, (r - 87.93)*side); };
        for (const side of [1, -1]) for (let i = 0; i < N; i++) {
            const q = [[i, 84.5], [i + 1, 84.5], [i + 1, 91.36], [i, 84.5], [i + 1, 91.36], [i, 91.36]];
            for (const [n, r] of side > 0 ? q : q.reverse()) add(side, n, r);
        }
        const C = 16, L = 12, spot = (i, j) => { const t = i/C*2 - 1, s = j/L, z = -101.2 + (101.2 - Math.sqrt(91.31*91.31 - 64*t*t))*s; return [t*k.inlet(-101.2 + 10.2*s), z]; };     // 河口：從瀑布腳接到環河外緣
        for (let i = 0; i < C; i++) for (let j = 0; j < L; j++) for (const [p, q] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) { const [x, z] = spot(p, q); G.push(x, -.075, z); F.push(0, 0); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(G, 3)); g.setAttribute('flow105', new T.Float32BufferAttribute(F, 2)); g.computeVertexNormals();
        const m = new T.Mesh(g, k.mat.river); m.name = '環河水面'; m.receiveShadow = true; all.add(m);
    }
    if (window.Ground105 && window.GroundData105) Ground105(T, k, all);
    if (window.Trees105) all.add(Trees105(T, k, treeSpots));
    if (window.Fountain105) { const f = Fountain105(T, k, {}); all.add(f.group); all.userData.fountain = f; }
    return all;
};
