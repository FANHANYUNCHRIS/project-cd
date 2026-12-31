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
    pArcSym('curb', 72.15, 72.5, north.angle, 175.5, 0, 0.10);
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
            [5.25, -8.0], [5.25, -14.55], [3.2, -14.55],      // 比樓梯洞大 5 公分，側面不跟鋪面重疊
            [3.2, -36.0], [-1.02, -36.0], [-1.02, -8.0],
            [-8.0, -8.0]
        ]];
        b.slab('grass', outerGrass, -0.12, 0.10, storeHoles);
    }

    pArcSym('grass2', 69.8, 71.3, 47, 54, -0.10, 0.09);
    pArcSym('grass2', 69.8, 71.3, 66, 87, -0.10, 0.09);
    pArcSym('grass2', 69.8, 71.3, 94, 174, -0.10, 0.09);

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
    // 店左側 2.2m 步道（X: -10.2～-8.0, Z: -8.0～8.0）
    b.box('paving', -9.1, -0.08, -4.3, 2.2, 0.10, 7.4);   // 只留圍牆後面給員工走

    // 【修正 1】店右側外帶排隊區（X: 8.0～14.2, Z: -3.2～3.2）：移開樹籬，改為乾淨淺灰鋪面（deck 頂面 Y=0.02）並順接園區步道
    b.box('deck', 11.1, -0.08, 0.0, 6.2, 0.10, 6.4);      // 外帶排隊淺灰鋪面 X:8～14.2, Z:-3.2～3.2
    b.box('paving', 11.1, -0.08, 5.6, 6.2, 0.10, 4.8);    // 往南直通店前園區主步道 X:8～14.2, Z:3.2～8.0
    b.box('deck', 11.22, -0.08, -3.28, 6.44, 0.10, 0.16);    // 鋪到圍牆腳，不留細草皮
    b.box('deck', 14.32, -0.08, -2.65, 0.24, 0.10, 1.1);
    b.box('paving', 9.1, -0.08, -5.68, 2.2, 0.10, 4.64);    // 往北接店後環店步道 X:8～10.2, Z:-8.0～-3.2
    b.box('paving', 14.4, -0.08, 0.0, 0.4, 0.10, 4.2);    // 往東銜接 X=15.6 穿越步道口 X:14.2～14.6

    // 店後步道（避開坡道洞 X:-0.95～3.2 與第二支逃生梯洞 X:3.4～5.2）
    b.box('paving', -12.475, -0.08, -9.15, 23.05, 0.10, 2.3);
    b.box('paving', 14.6, -0.08, -9.15, 18.8, 0.10, 2.3);
    b.box('paving', 6.5, -0.08, -12.4, 2.6, 0.10, 4.2);
    // 出口後方留 3.4 × 3.3 公尺，右側沿原步道回到店旁。
    b.box('deck', 5.6, -0.08, -16.15, 4.4, 0.10, 3.3);
    many('出口防撞柱', c => c.cyl('black', 0, 0, 0, 0.09, 0.9, 0.09, 12),
        [3.65, 4.6, 5.55, 6.5].map(x => [x, 0.02, -17.65]));

    // 【修正 1】前後分界綠籬與矮牆全部退至 |X|>=16.6（距店牆 >8.6m，店四周 6m 內完全無樹籬）
    for (const [xA, xB] of [[16.6, 48.5], [50.5, 71.3]]) {
        const cx = (xA + xB) / 2, w = xB - xA;
        boxSym('white', cx, 0.0, 0.0, w, 1.15, 0.28);
        boxSym('curb', cx, 1.15, 0.0, w, 0.05, 0.34);
        boxSym('hedge', cx, -0.02, -0.82, w, 1.02, 1.15);
        boxSym('hedge', cx, -0.02, 0.82, w, 1.02, 1.15);
    }
    // 後場封閉（擁有者 2026-12-29）：圍牆一路接到店牆，客人走不到店後面；兩側小門平常關著，只給員工和緊急逃生用
    const seal = (x0, z0, x1, z1, hedges) => {
        const w = Math.abs(x1 - x0) || 0.28, d = Math.abs(z1 - z0) || 0.28, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, along = w > d;
        b.box('white', cx, 0.0, cz, w, 1.15, d);
        b.box('curb', cx, 1.15, cz, along ? w : 0.34, 0.05, along ? 0.34 : d);
        for (const s of hedges) b.box('hedge', cx + (along ? 0 : s * 0.6), -0.02, cz + (along ? s * 0.6 : 0), along ? w - 0.1 : 0.8, 1.02, along ? 0.8 : d - 0.1);
    };
    seal(-14.58, 0, -8.02, 0, [-1, 1]);
    seal(8.02, -3.5, 14.72, -3.5, [-1]);
    seal(14.58, -3.36, 14.58, -0.14, []);
    for (const gx of [-15.6, 15.6]) {                    // 禁止進入圓牌，只掛在客人這一面
        for (const u of [-0.44, 0.44]) { b.box('white', gx + u, 0.46, 0.055, 0.44, 0.44, 0.02); b.box('red', gx + u, 0.62, 0.07, 0.34, 0.11, 0.02); }
    }
    // 四扇對稱緊急小門與南北聯絡步道（內門移至 X=±15.6，距店牆 >6.6m；外門於 X=±49.5）
    for (const gx of [15.6, 49.5]) {
        boxSym('paving', gx, -0.08, 0.0, 2.0, 0.10, 4.2);
        if (gx < 20) {
            boxSym('paving', gx, -0.08, 5.05, 1.8, 0.10, 5.9);   // 往南接店前園區步道 Z:2.1～8.0
            boxSym('paving', gx, -0.08, -5.05, 1.8, 0.10, 5.9);  // 往北接店後步道 Z:-8.0～-2.1
        }
        boxSym('black', gx - 0.92, 0.0, 0.0, 0.14, 1.25, 0.28);
        boxSym('black', gx + 0.92, 0.0, 0.0, 0.14, 1.25, 0.28);
        boxSym('steel', gx - 0.44, 0.08, 0.0, 0.80, 1.04, 0.06);
        boxSym('steel', gx + 0.44, 0.08, 0.0, 0.80, 1.04, 0.06);
        boxSym('glass', gx - 0.44, 0.20, 0.0, 0.64, 0.80, 0.08);
        boxSym('glass', gx + 0.44, 0.20, 0.0, 0.64, 0.80, 0.08);
        boxSym('green', gx, 1.22, 0.0, 0.36, 0.08, 0.16);
    }

    /* ==================== 6. 店後環形車道、坡道引道與外移兩旁之卸貨車位 ==================== */
    const RCX = 1.125; // 坡道洞 X:-0.95～3.2 中心
    const LCX = 0.20;  // 環形車道幾何中心（使左右車道與送貨停車格對店對稱外移至 |X|>16）
    // 北段進出幹道（Z:-72.5～-62.45）
    b.box('asphalt', LCX, -0.10, -67.20, 7.2, 0.10, 10.6);
    b.box('curb', LCX - 3.75, 0.0, -67.4, 0.30, 0.10, 9.8);
    b.box('curb', LCX + 3.75, 0.0, -67.4, 0.30, 0.10, 9.8);
    // 坡道直線引道（Z:-57.7～-36.0，對準坡道洞口不侵入洞內）
    b.box('asphalt', RCX, -0.10, -46.85, 4.75, 0.10, 21.7);
    b.box('lineW', -1.10, 0.01, -51.15, 0.22, 0.012, 12.3);
    b.box('lineW', 3.35, 0.01, -51.15, 0.22, 0.012, 12.3);
    b.box('lineW', RCX, 0.01, -36.8, 4.15, 0.012, 0.35);
    // 坡道口紅綠號誌矮柱（Z=-36.6，高 1.05m < 1.2m）
    b.cyl('black', -1.65, 0.0, -36.6, 0.12, 1.05, 0.12, 12);
    b.cyl('red', -1.65, 0.85, -36.48, 0.10, 0.14, 0.10, 12);
    b.cyl('black', 3.90, 0.0, -36.6, 0.12, 1.05, 0.12, 12);
    b.cyl('green', 3.90, 0.85, -36.48, 0.10, 0.14, 0.10, 12);

    // 環形車道北半圓（圓心 (0.20, -46.5)，內徑 11.2、外徑 16.0，寬 4.8m）
    pArc('asphalt', 11.2, 16.0, 90, 270, -0.10, 0.10, LCX, -46.5);
    pArc('curb', 10.9, 11.2, 90, 163, 0.0, 0.10, LCX, -46.5);
    pArc('curb', 10.9, 11.2, 190, 270, 0.0, 0.10, LCX, -46.5);
    pArc('curb', 16.0, 16.3, 90, 165, 0.0, 0.10, LCX, -46.5);
    pArc('curb', 16.0, 16.3, 194, 270, 0.0, 0.10, LCX, -46.5);

    // 【修正 3】左右直線車道與送貨車輛停車格移至兩旁（車道 LX=-13.4、RX=+13.8；貨車格中心 X=-17.75、+18.15，遠離 x:-11～11）
    const LX = LCX - 13.6, RX = LCX + 13.6;
    b.box('asphalt', LX, -0.10, -37.15, 4.8, 0.10, 18.7);
    b.box('asphalt', RX, -0.10, -37.15, 4.8, 0.10, 18.7);
    // 坡道兩側矮牆止於入口，後方橫向車道沿用引道中央鋪面。
    for (const x of [-1.13, 3.38])
        b.round('curb', x, 0, -27, 0.20, 1.05, 18, 0.10);

    for (const [lane, side] of [[LX, -1], [RX, 1]]) {
        const outer = lane + side * 2.4, bay = lane + side * 6.5;
        const mid = [(outer + bay) / 2, -41.85];
        const entry = [...qBez([outer, -44.5], [outer, -43], mid, 6),
            ...qBez(mid, [bay, -40.7], [bay, -39.2], 6).slice(1)];
        const inside = lane - side * 2.4, approach = RCX + side * 2.375;
        // 卸貨灣末端各自迴轉，外緣以半圓接回橫向車道。
        const r = 7.4, cx = bay - side * r, tip = cx - side * r;
        const arc = Array.from({length: 33}, (_, i) => P(r, side * (90 - i * 180 / 32), cx, -24.8));
        b.slab('asphalt', [...entry, ...arc,
            ...qBez([tip, -24.8], [tip, -38], [approach, -38], 16).slice(1),
            [approach, -45], [inside, -45], [inside, -27.8], [outer, -27.8]], -0.10, 0.10);
        pArc('curb', r, r + 0.2, -90, 90, 0, 0.10, cx, -24.8);
    }
    for (const [ux, sgn] of [[LX - 4.35, -1], [RX + 4.35, 1]]) {
        b.box('lineW', ux, 0.01, -39.0, 3.3, 0.012, 0.20);
        b.box('lineW', ux, 0.01, -25.0, 3.3, 0.012, 0.20);
        b.box('lineW', ux + sgn * 1.65, 0.01, -32.0, 0.20, 0.012, 14.2);
        b.box('curb', ux + sgn * 2.25, 0.0, -32.0, 0.20, 0.10, 14.4);
        b.box('paving', ux + sgn * 3.10, -0.08, -30.5, 1.4, 0.10, 18.2);
        strip('paving', ux + sgn * 3.10, -21.6, ux + sgn * 1.15, -9.8, 1.5);
    }

    const roadArrow = (x, z, dirZ) => {
        const s = dirZ;
        b.slab('lineW', [
            [x - 0.18, z - s * 3.5], [x + 0.18, z - s * 3.5],
            [x + 0.18, z + s * 0.4], [x + 0.55, z + s * 0.4],
            [x, z + s * 1.5],
            [x - 0.55, z + s * 0.4], [x - 0.18, z + s * 0.4]
        ], 0.01, 0.012);
    };
    roadArrow(LX, -42.5, 1);
    roadArrow(RX, -42.5, -1);


    /* ==================== 7. 左上分區：日曬平台 (-28,-14)、咖啡樹與果樹圓弧果園 ==================== */
    for (const sx of [-1, 1]) {
        b.cyl('paving', sx * 28.0, -0.08, -14.0, 6.9, 0.10, 6.9, 24);
        b.cyl('curb', sx * 28.0, 0.02, -14.0, 6.35, 0.06, 6.35, 24);
        b.cyl('white', sx * 28.0, 0.08, -14.0, 6.1, 0.06, 6.1, 24);
        strip('paving', sx * 22.8, -9.2, sx * 26.5, -10.5, 2.0);
    }

    // 左平台 (-28, -14)：四座高架咖啡豆日曬床（共用園區既有黑白灰材質減少批數，無木紋）
    const beanMats = ['black', 'white', 'curb', 'deck'];
    for (let i = 0; i < 4; i++) {
        const bx = -31.45 + i * 2.30, bz = -14.0;
        b.box('white', bx, 0.72, bz, 1.62, 0.10, 6.0);
        b.box('steel', bx, 0.78, bz, 1.46, 0.06, 5.84);
        b.box(beanMats[i], bx, 0.84, bz, 1.38, 0.04, 5.74);
        for (const lx of [-0.72, 0.72]) {
            for (const lz of [-2.75, 0.0, 2.75]) {
                b.box('steel', bx + lx, 0.14, bz + lz, 0.07, 0.58, 0.07);
            }
        }
    }

    strip('paving', -28.0, -20.2, -28.0, -28.2, 1.9);
    strip('paving', -28.0, -28.0, -43.5, -43.5, 1.9);
    pArc('paving', 49.6, 51.4, 206, 263, -0.08, 0.10);

    const coffeeSpots = [], fruitSpots = [];
    const freeOrchard = (x, z, m) => {
        if (Math.hypot(x + 28.0, z + 14.0) < 7.5 + m) return false;
        if (x > -22.2 - m || z > -4.8 - m) return false;
        if (Math.abs(x + 28.0) < 1.5 + m && z > -29.2 && z < -19.0) return false;
        if (x < -27.0 && x > -45.0 && Math.abs(z - x) / 1.414 < 1.4 + m) return false;
        return true;
    };
    for (const r of [26.5, 31.0, 35.5, 40.0, 44.5, 47.8]) {
        const stepDeg = (4.1 / r) * (180 / Math.PI);
        for (let deg = 186; deg < 266; deg += stepDeg) {
            const [x, z] = P(r, deg);
            if (freeOrchard(x, z, 0.8)) {
                coffeeSpots.push([x, -0.02, z, rng(0, 6.28), rng(0.92, 1.08)]);
            }
        }
    }
    for (const r of [54.5, 60.2]) {
        const stepDeg = (6.4 / r) * (180 / Math.PI);
        for (let deg = 196; deg < 265; deg += stepDeg) {
            const [x, z] = P(r, deg);
            if (freeOrchard(x, z, 1.2)) {
                fruitSpots.push([x, -0.02, z, rng(0, 6.28), rng(0.92, 1.10)]);
            }
        }
    }

    /* ==================== 8. 右上分區：員工休息平台、雨水花園與小橋、安靜長椅、緊急集合草坪 ==================== */
    const EX = 40.0, EZ = -33.0;
    pArc('paving', 10.0, 11.9, 0, 180, -0.08, 0.10, EX, EZ);
    pArc('paving', 10.0, 11.9, 180, 360, -0.08, 0.10, EX, EZ);
    b.cyl('grass2', EX, -0.10, EZ, 10.0, 0.09, 10.0, 24);

    {
        const bankPts = [
            [EX - 7.0, EZ + 1.4], [EX - 6.6, EZ - 3.6], [EX - 3.0, EZ - 5.6],
            [EX + 0.4, EZ - 4.1], [EX + 4.8, EZ - 5.3], [EX + 7.4, EZ - 1.8],
            [EX + 7.6, EZ + 2.4], [EX + 4.4, EZ + 5.4], [EX + 0.8, EZ + 4.2],
            [EX - 3.8, EZ + 5.3]
        ];
        const pondPts = [
            [EX - 5.9, EZ + 1.1], [EX - 5.5, EZ - 2.8], [EX - 2.6, EZ - 4.5],
            [EX + 0.4, EZ - 3.2], [EX + 4.3, EZ - 4.2], [EX + 6.3, EZ - 1.4],
            [EX + 6.5, EZ + 1.9], [EX + 3.8, EZ + 4.3], [EX + 0.8, EZ + 3.3],
            [EX - 3.2, EZ + 4.2]
        ];
        b.slab('stone', bankPts, -0.01, 0.022);
        b.slab('water', pondPts, 0.024, 0.026);
    }

    b.box('white', 39.0, 0.02, EZ, 2.1, 0.16, 17.0);
    b.box('deck', 39.0, 0.02, EZ - 9.5, 2.1, 0.08, 2.0);
    b.box('deck', 39.0, 0.02, EZ + 9.5, 2.1, 0.08, 2.0);
    b.cyl('black', 38.3, -0.20, EZ - 3.5, 0.16, 0.24, 0.16, 10);
    b.cyl('black', 39.7, -0.20, EZ - 3.5, 0.16, 0.24, 0.16, 10);
    b.cyl('black', 38.3, -0.20, EZ + 3.5, 0.16, 0.24, 0.16, 10);
    b.cyl('black', 39.7, -0.20, EZ + 3.5, 0.16, 0.24, 0.16, 10);
    for (const rx of [38.02, 39.98]) {
        b.box('steel', rx, 1.24, EZ, 0.07, 0.05, 20.6);
        b.box('glass', rx, 0.26, EZ, 0.03, 0.94, 16.8);
        for (let pz = -8.4; pz <= 8.5; pz += 2.8) {
            b.box('black', rx, 0.18, EZ + pz, 0.08, 1.06, 0.08);
        }
    }

    b.cyl('grass2', 49.5, -0.10, -13.0, 6.2, 0.09, 6.2, 24);
    for (let deg = 0; deg < 360; deg += 18) {
        pArc('lineW', 6.05, 6.32, deg, deg + 10, 0.01, 0.012, 49.5, -13.0);
    }

    b.cyl('paving', 26.8, -0.08, -49.0, 3.9, 0.10, 3.9, 20);
    strip('paving', 34.2, -13.2, 43.6, -13.2, 1.9);
    strip('paving', 30.8, -19.2, 33.6, -24.2, 1.9);
    strip('paving', 49.5, -19.0, 47.8, -24.6, 1.9);
    strip('paving', 33.2, -41.8, 29.2, -46.4, 1.9);
    strip('paving', 49.5, -6.8, 49.5, -1.8, 1.8);
    strip('paving', -50.15, -6.4, -49.5, -1.8, 1.9);
    for (const x of [-49.2, 49.2]) strip('paving', x, 1.6, x, 15.2, 2.0);      // 小門往前接到停車場旁，步道不斷在草皮中間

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
            const pts = [];
            for (let i = 0; i <= 14; i++) pts.push(P(rMid + hw, degA + (degB - degA) * i / 14, 0, FZ));
            const [cB0, cB1] = P(rMid, degB, 0, FZ), aB = (90 - degB) * D;
            for (let i = 1; i < 8; i++) {
                const a = aB - Math.PI * i / 8;
                pts.push([cB0 + hw * Math.cos(a), cB1 + hw * Math.sin(a)]);
            }
            for (let i = 14; i >= 0; i--) pts.push(P(rMid - hw, degA + (degB - degA) * i / 14, 0, FZ));
            const [cA0, cA1] = P(rMid, degA, 0, FZ), aA = (90 - degA) * D;
            for (let i = 1; i < 8; i++) {
                const a = aA + Math.PI + Math.PI * i / 8;
                pts.push([cA0 + hw * Math.cos(a), cA1 + hw * Math.sin(a)]);
            }
            return pts;
        };
        slabSym('grass2', capArc(17.6, 3.1, 63, 117), -0.07, 0.10);
        slabSym('stone', capArc(17.6, 1.5, 66, 114), 0.032, 0.024);
        slabSym('water', capArc(17.6, 1.25, 66, 114), 0.068, 0.024);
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
    // 右上員工休息平台 (28, -14) 三把傘與桌椅
    umbCyan.push([25.4, 0.14, -15.8, 0.1, 1]);
    umbPink.push([30.6, 0.14, -15.8, -0.2, 1]);
    umbMono.push(['black', 28.0, 0.14, -11.4]);
    cafeSpots.push([25.4, 0.14, -15.8, 0.3, 1], [30.6, 0.14, -15.8, -0.3, 1], [28.0, 0.14, -11.4, 0.0, 1]);
    // 白／黑傘面直接併入靜態 white/black 批次，傘柱已含於 cafe-set
    for (const [m, ux, uy, uz] of umbMono) {
        b.cyl(m, ux, uy + 2.08, uz, 1.82, 0.38, 0.10, 8);
    }

    // 停放車輛（共用底盤與車輪減少重複材質批次，車窗與車燈併入靜態批次）
    const carWhite = [], carGrey = [], carBlack = [], truckSpots = [], motoSpots = [];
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

    for (const mz of [35.6, 38.0, 40.4]) pushSym(motoSpots, 31.6, 0.015, mz, Math.PI / 2, 1);
    for (const mz of [36.8, 39.2]) pushSym(motoSpots, 35.3, 0.015, mz, Math.PI / 2, 1);
    for (const [mx, my, mz, mry] of motoSpots) {
        const q = at(mx, my, mz, mry);
        q.box('black', 0, 0.58, 0.52, 0.14, 0.44, 0.14);
        q.box('black', 0, 0.98, 0.50, 0.62, 0.05, 0.06);
        q.round('black', 0, 0.67, -0.43, 0.28, 0.12, 0.56, 0.05);
        b.box('light', mx + 0.78 * Math.sin(mry), my + 0.91, mz + 0.78 * Math.cos(mry), 0.20, 0.09, 0.06, mry);
        for (const wz of [-0.62, 0.62]) {
            if (T.CylinderGeometry) {
                const wheel = new T.CylinderGeometry(0.31, 0.31, 0.13, 12);
                wheel.rotateZ(Math.PI / 2); wheel.rotateY(mry);
                wheel.translate(mx + wz * Math.sin(mry), my + 0.31, mz + wz * Math.cos(mry));
                b.geo('black', wheel);
            } else q.box('black', 0, 0.0, wz, 0.16, 0.36, 0.42);
        }
    }

    // 【修正 1 & 2】路燈：移開中央大道（x:-11～11）至兩旁（|X|>=12.8），且店四周 6m 內無燈桿
    const lightSpots = [];
    for (const deg of [11, 44, 52, 55, 68, 76, 83, 98, 110, 122, 136, 148, 160, 168]) {
        const [lx, lz] = P(69.1, deg);
        pushSym(lightSpots, lx, -0.02, lz, deg * D, 1);
    }
    for (const tx of [91.5, 104.0]) {
        pushSym(lightSpots, tx, 0.0, 4.05, Math.PI, 0.9);
        pushSym(lightSpots, tx, 0.0, -4.05, 0, 0.9);
    }
    // 店前區域路燈全部移至兩側外緣（|X|>=12.8，避開正面 x:-11～11 與店四周 6m）
    pushSym(lightSpots, 15.0, 0.0, 15.2, -Math.PI / 2, 0.84);
    pushSym(lightSpots, 25.6, 0.0, 29.0, -Math.PI / 2, 0.84);
    pushSym(lightSpots, 25.6, 0.0, 48.5, -Math.PI / 2, 0.84);
    pushSym(lightSpots, 13.6, 0.0, 57.5, -Math.PI / 2, 0.84);
    pushSym(lightSpots, 12.8, 0.0, 67.5, -Math.PI / 2, 0.84);
    for (const pz of [15.2, 29.5, 43.2]) {
        pushSym(lightSpots, 36.2, 0.01, pz, Math.PI / 2, 0.82);
    }

    // 長椅（高 0.80m < 1.2m，皆在店外 12m 以上）與垃圾桶（全部移出 x:-11～11 與店四周 6m 外）
    const benchSpots = [], binSpots = [];
    for (const deg of [75, 105, 132]) {
        const [bx, bz] = P(23.4, deg, 0, FZ);
        pushSym(benchSpots, bx, 0.02, bz, (deg + 180) * D, 1);
    }
    pushSym(benchSpots, 3.65, 0.02, 20.5, -Math.PI / 2, 1);
    pushSym(benchSpots, 3.65, 0.02, 58.5, -Math.PI / 2, 1);
    pushSym(benchSpots, 24.5, 0.02, 26.5, Math.PI, 1);
    benchSpots.push([25.2, 0.02, -50.6, 0.55, 1], [28.4, 0.02, -50.6, -0.55, 1]);
    benchSpots.push([-28.0, 0.02, -21.4, 0, 1], [28.0, 0.02, -21.4, 0, 1]);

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
    pushSym(binSpots, 21.8, 0.02, -10.5, 0, 1);

    // 充電柱、路燈、長椅、垃圾桶之黑鋁／燈片／綠標小零件併入靜態批次，主體維持 many()
    for (const [lx, ly, lz, lry, ls = 1] of lightSpots) {
        at(lx, ly, lz, lry).box('light', 0, 4.51 * ls, 0.48 * ls, 0.13 * ls, 0.03 * ls, 0.62 * ls);
    }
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
    shrubGreen.push([23.2, -0.02, -5.2, 0.4, 0.95], [26.0, -0.02, -4.6, 1.5, 0.95]);
    shrubWhite.push([24.6, -0.02, -6.4, 2.2, 0.92]);

    for (let k = 0; k < 16; k++) {
        const q = (k / 16) * Math.PI * 2 + 0.15;
        const dx = 8.4 * Math.cos(q), dz = 8.4 * Math.sin(q);
        if (Math.abs((EX + dx) - 39.0) < 1.9) continue;
        const arr = k % 3 === 0 ? shrubPink : (k % 3 === 1 ? shrubGreen : shrubWhite);
        arr.push([EX + dx, -0.01, EZ + dz, q, rng(0.85, 1.15)]);
    }
    for (let k = 0; k < 4; k++) {
        const sx = 35.8 + k * 1.8;
        (k % 2 ? shrubPink : shrubGreen).push([sx, -0.02, -15.2, k, 0.85]);
        (k % 2 ? shrubGreen : shrubWhite).push([sx, -0.02, -11.2, k, 0.85]);
    }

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
    // 調整其他花帶的間距換取草島內圈，仍共用原有葉片與花穗批次。
    const rearIslandShrubs=[];
    for(const side of [-1,1]) {
        const cx=side*10.0,cz=-52.0;
        const a0=side===1?96:224,a1=side===1?140:264,n=Math.floor(10.7*Math.abs(a1-a0)*D/0.40);
        for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,q=P(10.4,a,LCX,-46.5);addGrass(q[0],q[1],a*D,i%3===0);}
        for(let i=0;i<16;i++){
            const a=a0+(a1-a0)*(i+.5)/16, q=P(9.995,a,LCX,-46.5);
            addGrass(q[0],q[1],a*D+0.37,i%3===1);
        }
        for(const [ox,oz,ry] of [[-3.0,1.5,0.2],[-2.2,1.0,1.3],[-2.8,0.5,2.2],[-2.0,0.2,3.1]]) rearIslandShrubs.push([cx+side*ox,-0.02,cz+oz,side*ry,0.65]);
    }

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
    // (D) 右上員工生態公園遮蔭樹（店側面 X<29、Z>-16 不放高樹，|X|<=30 不放針葉樹）
    {
        const placedE = [];
        const okEco = (x, z, r) => {
            if (x < 22.5 + r || z > -3.8 - r) return false;
            if (x < 29.0 && z > -16.0 - r) return false;
            if (Math.hypot(x, z) > 62.5 - r) return false;
            if (Math.hypot(x - EX, z - EZ) < 12.6 + r) return false;
            if (Math.hypot(x - 28.0, z + 14.0) < 7.6 + r) return false;
            if (Math.hypot(x - 49.5, z + 13.0) < 7.0 + r) return false;
            if (Math.hypot(x - 26.8, z + 49.0) < 4.6 + r) return false;
            if (z > -16.5 && z < -10.0 && x > 33.0 && x < 45.0) return false;
            if (x > 46.5 && x < 52.0 && z > -26.0 && z < -1.5) return false;
            if (x > 29.0 && x < 35.0 && z > -25.5 && z < -18.0) return false;
            if (x > 28.0 && x < 34.5 && z > -47.5 && z < -40.5) return false;
            return placedE.every(p => Math.hypot(x - p[0], z - p[1]) > (r + p[2]) * 0.92);
        };
        for (let tries = 0; tries < 1500 && placedE.length < 21; tries++) {
            const x = rng(23.0, 61.5), z = rng(-59.0, -4.5), r = rng(1.6, 2.5);
            if (okEco(x, z, r)) {
                placedE.push([x, z, r]);
                addParkTree(placedE.length % 7, x, -0.02, z, rng(0, 6.28), r / 2.05, false);
            }
        }
    }

    // 九種樹形由 trees.js 畫（Gemini 設計）；allTrunks 只給檢查程式確認樹沒長在路上
    const fit = (a, n) => a.map(s => [s[0], s[1], s[2], s[3], s[4]*n]), odd = (a, r) => a.filter((s, i) => i % 2 === r);
    const treeSpots = {
        camphor: fit([...treeBroad, ...odd(treeMaple, 0)], 1), koelreuteria: fit([...treeBright, ...odd(treeMaple, 1)], 1), liquidambar: fit(treeLiquidambar, 1),
        ash: fit(treeTier, 1), cedar: fit(odd(treeConifer, 0), 1), bald: fit(odd(treeConifer, 1), 1), fringe: [...treeFringe, ...fit(fruitSpots, .8)],
        shrub: [...fit([...shrubGreen, ...shrubPink, ...shrubWhite, ...rearIslandShrubs], 1.0), ...fit(coffeeSpots, 1.0)], grass: edgeGrassSpots
    };
    const allTrunks = Object.entries(treeSpots).filter(e => e[0] !== 'shrub' && e[0] !== 'grass').flatMap(e => e[1]);
    // road-test.cjs 以縮放後冠幅半徑檢查灌木、咖啡樹與新花草帶。
    allTrunks.push(...[...shrubGreen, ...shrubPink, ...shrubWhite].map(s => [s[0], s[1], s[2], s[3], s[4], 1.05 * s[4]]));
    allTrunks.push(...coffeeSpots.map(s => [s[0], s[1], s[2], s[3], s[4], 1.25 * s[4]]));
    allTrunks.push(...edgeGrassSpots.map(s => [s[0], s[1], s[2], s[3], s[4], -1]));
    allTrunks.push(...rearIslandShrubs.map(s => [s[0], s[1], s[2], s[3], s[4], 0.55]));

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

    // Integrated step-through scooter with a low saddle and a rounded shell.
    many('scooter', c => {
        if (T.Shape && T.ExtrudeGeometry) {
            const s = new T.Shape();
            s.moveTo(-0.84, 0.27); s.quadraticCurveTo(-0.68, 0.31, -0.55, 0.46);
            s.lineTo(-0.48, 0.83); s.quadraticCurveTo(-0.42, 0.94, -0.31, 0.90);
            s.lineTo(-0.23, 0.48); s.lineTo(0.24, 0.42); s.quadraticCurveTo(0.42, 0.43, 0.55, 0.52);
            s.quadraticCurveTo(0.79, 0.56, 0.84, 0.38); s.quadraticCurveTo(0.82, 0.27, 0.70, 0.27); s.closePath();
            const shell = new T.ExtrudeGeometry(s, {depth:0.42, bevelEnabled:false, curveSegments:5});
            shell.translate(0, 0, -0.21); shell.rotateY(Math.PI / 2); c.geo('white', shell);
        } else c.box('white', 0, 0.28, 0, 0.42, 0.38, 1.62);
        c.box('white', 0, 0.482, -0.30, 0.34, 0.10, 0.76);
        for (const z of [-0.72, 0.72]) {
            if (T.CylinderGeometry) c.geo('white', new T.CylinderGeometry(0.21, 0.21, 0.12, 14).rotateZ(Math.PI/2).translate(0, 0.21, z));
            else c.box('white', 0, 0.21, z, 0.12, 0.42, 0.42);
        }
        c.box('white', 0, 0.98, -0.48, 0.48, 0.045, 0.045);
    }, motoSpots);

    // 園區路燈（1 批，發光燈片併入靜態 light）
    many('street-light', c => {
        c.cyl('black', 0, 0, 0, 0.13, 0.12, 0.11, 10);
        c.cyl('black', 0, 0.12, 0, 0.075, 4.48, 0.055, 10);
        c.box('black', 0, 4.54, 0.38, 0.18, 0.08, 0.92);
    }, lightSpots);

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
    many('tree-coffee', c => {
        // 錯開兩圈五邊形、收攏兩極，平滑法線的二十面體與原五邊圓柱同為 20 面。
        const pos=[], idx=[], r=.054, h=.057, ring=r*2/Math.sqrt(5);
        for (const [x,y,z] of [[.389,.565,.038],[.271,.503,.479],[-.312,.585,.422],[-.341,.554,-.221],[.058,.590,-.376],[.404,.537,-.329]]) {
            const n=pos.length/3;
            pos.push(x,y+h,z,x,y-h,z);
            for(let i=0;i<10;i++){
                const a=i*Math.PI/5;
                pos.push(x+ring*Math.sin(a),y+(i%2?-1:1)*h/Math.sqrt(5),z+ring*Math.cos(a));
            }
            for(let i=0;i<10;i+=2){
                const u=n+2+i, v=n+2+(i+2)%10;
                idx.push(n,u,v,n+1,v+1,u+1,u,u+1,v,v,u+1,v+1);
            }
        }
        const berries=new T.BufferGeometry();
        berries.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        berries.setIndex(idx);
        berries.computeVertexNormals();
        c.geo('red',berries);
    }, coffeeSpots);
    many('fruit-orange', c => {
        for (const [x, y, z] of [[2.085,2.807,1.265],[1.235,2.875,1.905],[-1.089,2.796,1.86],[-1.952,2.812,1.101],[-2.362,2.872,-.401],[-.796,2.811,-2.069],[.215,2.758,-2.383],[2.138,2.799,-.153]]) { c.cyl('orange', x, y - .05, z, .055, .1, .11, 7); c.cyl('orange', x, y + .045, z, .11, .09, .05, 7); }
    }, fit(fruitSpots,.8));
    many('tree-trunk', () => {}, allTrunks);
    // 白色小花穗約占三分之一叢；葉片已交給 Trees105 共用風擺批次。
    many('grass-band-flowers', c => {
        const pos=[]; for(let i=0;i<4;i++){const a=i*Math.PI/2+0.2,x=Math.cos(a)*0.07,z=Math.sin(a)*0.07;pos.push(x-0.035,0.30,z,x+0.035,0.30,z,x,0.40,z+0.015);}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();c.geo('flowerW',g);
    }, edgeFlowerSpots);

    // 步道、停車場和噴水池共用一批貼地柔光。
    const pools = [];
    for (const side of [-1,1]) {
        for (const z of [13,23,31,49,59,68]) pools.push([side*5,.055,z,0,6]);
        for (const z of [15,26,37,48,59]) pools.push([side*36,.06,z,0,9]);
        for (const z of [19,32,45]) pools.push([side*46,.06,z,0,8]);
    }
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
