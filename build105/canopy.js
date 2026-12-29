/* 105 黑色霧面金屬獨立遮雨棚：尖薄邊平板屋頂、單側細方柱斜接、細密黑格柵嵌白光帶、中段窄玻璃採光、柱內暗管排水。 */
(function () {
    'use strict';

    let metalMat = null;

    // 四邊 45 度斜接薄邊框：零重疊面、邊緣約 6.2 公分收成 1.6 公分尖薄邊
    function miterFascia(T, hw, hl, prof) {
        const pos = [];
        const quad = (a, b, c, d) => {
            pos.push(
                a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
                a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
            );
        };
        const ring = (ins, y) => {
            const x = hw - ins, z = hl - ins;
            return [[x, y, z], [x, y, -z], [-x, y, -z], [-x, y, z]];
        };
        for (let k = 0; k < prof.length - 1; k++) {
            const r0 = ring(prof[k][0], prof[k][1]);
            const r1 = ring(prof[k + 1][0], prof[k + 1][1]);
            for (let s = 0; s < 4; s++) {
                const n = (s + 1) & 3;
                quad(r0[s], r0[n], r1[n], r1[s]);
            }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        return g;
    }

    // 計算柱位 Z 座標：避開前後環店橫向步道（|Z| 約 7.8～10.45）與外帶窗正中動線
    function pickPosts(z0, z1) {
        const len = z1 - z0;
        const pad = Math.min(1.25, len * 0.18);
        let a = z0 + pad, b = z1 - pad;
        if (a > -10.45 && a < -7.6) a = Math.max(a, -7.45);
        if (b > -10.45 && b < -7.6) b = Math.min(b, -10.52);
        if (a > 7.6 && a < 10.45) a = Math.max(a, 10.52);
        if (b > 7.6 && b < 10.45) b = Math.min(b, 7.05);
        if (b - a < 1.1) {
            a = z0 + len * 0.22;
            b = z1 - len * 0.22;
        }
        const n = Math.max(1, Math.round((b - a) / 2.75));
        const list = [];
        for (let i = 0; i <= n; i++) list.push(a + (b - a) * i / n);
        return list;
    }

    window.Canopy105 = function (T, out, opt) {
        const cfg = opt || {};
        const name = cfg.name || '遮雨棚';
        const x0 = Math.min(cfg.x0, cfg.x1), x1 = Math.max(cfg.x0, cfg.x1);
        const z0 = Math.min(cfg.z0, cfg.z1), z1 = Math.max(cfg.z0, cfg.z1);
        const w = x1 - x0, len = z1 - z0;
        const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
        const hw = w * 0.5, hl = len * 0.5;
        const post = cfg.post !== undefined ? cfg.post : x1 - 0.15;
        const h = cfg.h !== undefined ? cfg.h : 2.86;
        const side = post >= cx ? 1 : -1;
        const SLOPE = 0.022; // 微傾約 1.26 度向柱側暗溝洩水

        if (!metalMat) {
            metalMat = new T.MeshStandardMaterial({
                color: 0x202327,               // 太黑會變成剪影，留一點亮度才看得出金屬
                metalness: 0.62,
                roughness: 0.4,
                envMap: out.mat.steel.envMap || null,
                envMapIntensity: 0.9
            });
            metalMat.name = 'canopyMetal';
        }

        const applyMetal = grp => {
            grp.traverse(o => {
                if (o.isMesh && o.material === out.mat.black) o.material = metalMat;
            });
            return grp;
        };

        const postZs = pickPosts(z0, z1);
        const localZs = postZs.map(z => z - cz);

        /* ---------- 1. 薄邊平板屋頂、中段窄玻璃採光、底部細格柵與細白光帶 ---------- */
        const rb = out.builder(name + '頂');

        // 外框尖薄邊（內厚 6.2cm 收至外緣 1.6cm 銳邊）
        rb.geo('black', miterFascia(T, hw, hl, [
            [0.160, 0.000],
            [0.125, 0.000],
            [0.000, 0.038],
            [0.000, 0.054],
            [0.038, 0.062],
            [0.160, 0.062],
            [0.160, 0.048],
            [0.160, 0.000]
        ]));

        // 屋頂中段窄玻璃採光區（寬 36cm，前後留實心金屬頂板）
        const skyHW = Math.min(0.18, hw * 0.18);
        const kerbT = 0.024;
        const skyOuterX = skyHW + kerbT;
        const skyHL = Math.max(0.75, hl - Math.min(1.15, len * 0.16));
        const inEdge = hw - 0.162;
        const gutterW = 0.056; // 柱側隱藏集水線溝寬

        // 左右與前後四片不重疊頂板，柱側留出隱藏集水暗溝
        const lowInner = skyOuterX, lowOuter = inEdge - gutterW;
        const highInner = -inEdge, highOuter = -skyOuterX;
        if (side > 0) {
            if (lowOuter > lowInner) rb.box('black', (lowInner + lowOuter) * 0.5, 0.034, 0, lowOuter - lowInner, 0.014, len - 0.324);
            if (highOuter > highInner) rb.box('black', (highInner + highOuter) * 0.5, 0.034, 0, highOuter - highInner, 0.014, len - 0.324);
        } else {
            if (lowOuter > lowInner) rb.box('black', -(lowInner + lowOuter) * 0.5, 0.034, 0, lowOuter - lowInner, 0.014, len - 0.324);
            if (highOuter > highInner) rb.box('black', -(highInner + highOuter) * 0.5, 0.034, 0, highOuter - highInner, 0.014, len - 0.324);
        }
        // 柱側隱藏線型集水槽底（深霧黑，雨水由此進柱內暗管）
        const gutX = side * (inEdge - gutterW * 0.5);
        rb.box('matte', gutX, 0.028, 0, gutterW - 0.004, 0.010, len - 0.33);

        const capLen = (hl - 0.162) - (skyHL + kerbT);
        if (capLen > 0.04) {
            const capZ = skyHL + kerbT + capLen * 0.5;
            rb.box('black', 0, 0.034, capZ, skyOuterX * 2, 0.014, capLen);
            rb.box('black', 0, 0.034, -capZ, skyOuterX * 2, 0.014, capLen);
        }

        // 採光天窗窄金屬框、清玻璃與對齊柱位的細橫框（高度錯開防閃爍）
        for (const s of [-1, 1]) {
            rb.box('black', s * (skyHW + kerbT * 0.5), 0.034, 0, kerbT, 0.024, (skyHL + kerbT) * 2);
            rb.box('black', 0, 0.034, s * (skyHL + kerbT * 0.5), skyHW * 2, 0.024, kerbT);
        }
        rb.box('glass', 0, 0.045, 0, skyHW * 2 - 0.004, 0.008, skyHL * 2 - 0.004);
        for (const lz of localZs) {
            if (Math.abs(lz) < skyHL - 0.08) {
                rb.box('black', 0, 0.054, lz, skyHW * 2 - 0.004, 0.004, 0.022);
            }
        }

        // 中央燈槽龍骨與細白光帶（燈面突出底面 2mm 避免共面閃爍）
        const spineHW = 0.036;
        rb.box('black', 0, 0.004, 0, spineHW * 2, 0.029, len - 0.34);
        rb.box('light', 0, -0.003, 0, 0.028, 0.006, len - 0.68);

        // 對齊各柱位的底面橫向承重細梁（與格柵分區不重疊）
        const ribSpanL = -inEdge + 0.02, ribSpanR = inEdge - 0.02;
        for (const lz of localZs) {
            const leftW = -spineHW - 0.003 - ribSpanL;
            const rightW = ribSpanR - (spineHW + 0.003);
            if (leftW > 0.05) rb.box('black', (ribSpanL - spineHW - 0.003) * 0.5, 0.002, lz, leftW, 0.031, 0.094);
            if (rightW > 0.05) rb.box('black', (ribSpanR + spineHW + 0.003) * 0.5, 0.002, lz, rightW, 0.031, 0.094);
        }

        // 底部細密黑色金屬格柵（間距 9.5cm，以 b.many 單批繪製）
        const slatSpots = [];
        const slatEnd = hl - 0.22;
        const slatPitch = 0.095;
        const slatCount = Math.floor((slatEnd * 2) / slatPitch);
        for (let i = 0; i <= slatCount; i++) {
            const sz = -slatEnd + i * (slatEnd * 2) / Math.max(1, slatCount);
            if (localZs.some(pz => Math.abs(sz - pz) < 0.074)) continue;
            slatSpots.push([0, 0, sz]);
        }
        const bladeIn = spineHW + 0.010, bladeOut = hw - 0.185;
        const bladeW = bladeOut - bladeIn, bladeMid = (bladeIn + bladeOut) * 0.5;
        if (bladeW > 0.08 && slatSpots.length) {
            rb.many(name + '格柵', c => {
                c.box('matte', -bladeMid, 0.004, 0, bladeW, 0.026, 0.015);
                c.box('matte', bladeMid, 0.004, 0, bladeW, 0.026, 0.015);
            }, slatSpots);
        }

        const roofGroup = applyMetal(rb.done());
        roofGroup.position.set(cx, h, cz);
        roofGroup.rotation.z = -side * SLOPE;

        /* ---------- 2. 外側單排細方柱與斜接支臂（內藏落水管，無外露管線） ---------- */
        const cb = out.builder(name + '柱');
        const cosS = Math.cos(SLOPE), sinS = Math.sin(SLOPE);
        const roofYAt = (wx, ly) => h + ly * cosS - side * (wx - cx) * sinS;

        const baseY = 0.022; // 高於園區鋪面頂 Y=0.02，避免底面共面閃爍
        const postTop = roofYAt(post, 0.029); // 深入暗溝底與邊框腔體，頂面仍低於屋頂 3cm
        const colH = postTop - baseY;

        // 斜接支臂：柱內側垂直切齊、頂端收斂切入橫梁底，俐落無穿出、側面退縮防閃爍
        const colInX = -side * 0.050;
        const armY0 = Math.min(h - 0.62, postTop - 0.45);
        const armSpan = Math.max(0.45, (post - cx) * side - 0.14);
        const topXOuter = -side * Math.max(0.28, armSpan - 0.115);
        const topXInner = -side * armSpan;
        const topYOuter = roofYAt(post + topXOuter, 0.006);
        const topYInner = roofYAt(post + topXInner, 0.006);

        const armShape = new T.Shape([
            new T.Vector2(colInX, armY0 - 0.042),
            new T.Vector2(colInX, armY0 + 0.042),
            new T.Vector2(topXOuter, topYOuter),
            new T.Vector2(topXInner, topYInner)
        ]);
        const armGeo = new T.ExtrudeGeometry(armShape, { depth: 0.084, bevelEnabled: false });
        armGeo.translate(0, 0, -0.042);

        cb.many(name + '立柱', c => {
            c.box('matte', 0, baseY, 0, 0.18, 0.016, 0.18);       // 貼地暗排底座
            c.box('black', 0, baseY + 0.016, 0, 0.126, 0.018, 0.126);
            c.box('black', 0, baseY + 0.034, 0, 0.104, colH - 0.034, 0.104); // 細方柱（內藏排水）
            c.geo('black', armGeo);                               // 斜接金屬支臂
        }, postZs.map(z => [post, 0, z]));

        const colGroup = applyMetal(cb.done());

        const root = new T.Group();
        root.name = name;
        root.add(roofGroup, colGroup);
        root.userData.groundItems = colGroup.userData.groundItems || [];
        return root;
    };
})();
