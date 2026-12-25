/* 咖啡廳外面的街道和人（擁有者 2026-12-25：店的四周人行道、外圈車道，有路人和車，客人會進店買東西和用餐，天氣跟現實一致）。scene.js 呼叫。
   街道：店在一個街廓中間，四面都是馬路。紅綠燈一輪 LAP 秒：前半東西向的車走、後半南北向的車走，行人過馬路的時間錯開，所以不會撞到。
   人：每個人有一串要做的事（todo），做完就決定下一步；走到店門口有機會進去排隊、結帳，外帶提袋子走，或坐下來吃完再走。
   同樣形狀的零件全部一次畫完（InstancedMesh），人和車再多也只多畫幾次。
   店是線上咖啡廳，人物只是動畫；畫面上「沒有實體門市」那塊一定要留著。 */
window.cafeStreet = ({ T, scene, low, calm }) => {
    const LAP = 26, PI = Math.PI, pick = a => a[Math.floor(Math.random() * a.length)], dice = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const free = [];   // 收拾時要一起丟掉的東西

    /* ── 路面、人行道、斑馬線 ── */
    const tile = document.createElement('canvas'); tile.width = tile.height = 128;
    { const g = tile.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#c3c7cf'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128); }
    const tiles = new T.CanvasTexture(tile); tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.colorSpace = T.SRGBColorSpace; tiles.anisotropy = 8;
    const M = { road: new T.MeshStandardMaterial({ roughness: 1 }), walk: new T.MeshStandardMaterial({ map: tiles, roughness: 1 }), curb: new T.MeshStandardMaterial({ roughness: 0.9 }), land: new T.MeshStandardMaterial({ roughness: 1 }), line: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }) };
    const sheet = {};   // 同一種材質的平面合成一塊：[x0, x1, z0, z1, 高度]
    const lay = (k, ...r) => (sheet[k] = sheet[k] || []).push(r);
    const XB = [[-130, -16], [-9.5, 9.5], [16, 130]], ZB = [[-130, -13.7], [-7.3, 9.5], [18.5, 130]];   // 九個街廓，中間那個是店
    lay('road', -130, 130, -130, 130, 0);
    XB.forEach(([x0, x1], i) => ZB.forEach(([z0, z1], j) => {
        const c = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.09, z1 - z0), M.curb); c.position.set((x0 + x1) / 2, 0.045, (z0 + z1) / 2); c.receiveShadow = true; scene.add(c);
        lay('walk', x0 + 0.16, x1 - 0.16, z0 + 0.16, z1 - 0.16, 0.094);
        if (i !== 1 || j !== 1) lay('land', x0 + 2.9, x1 - 2.9, z0 + 2.9, z1 - 2.9, 0.106);
    }));
    for (const s of [-1, 1]) {   // 店四個角的斑馬線、車道線
        for (let k = 0; k < 9; k++) lay('line', s * 7.8 - 1.3, s * 7.8 + 1.3, 10 + k * 0.96, 10.46 + k * 0.96, 0.012);
        for (let k = 0; k < 7; k++) lay('line', s * 7.8 - 1.3, s * 7.8 + 1.3, -13.3 + k * 0.9, -12.88 + k * 0.9, 0.012);
        for (const z of [7.4, -5.6]) for (let k = 0; k < 7; k++) { const x = s * 12.75 - 2.9 + k * 0.9; lay('line', x, x + 0.44, z - 1.3, z + 1.3, 0.012); }
        for (const [a, b] of [[-5.9, 5.9], [17, 60]]) for (let x = a; x < b; x += 3) { const d = s < 0 ? -x - 1.4 : x; if (a > 0 || s > 0) { lay('line', d, d + 1.4, 15.25, 15.35, 0.012); lay('line', d, d + 1.4, -10.55, -10.45, 0.012); lay('line', d, d + 1.4, 12.06, 12.14, 0.012); } }
        for (const [a, b] of [[-3.6, 5.4], [19.5, 60], [-60, -15]]) for (let z = a; z < b; z += 3) lay('line', s * 12.75 - 0.05, s * 12.75 + 0.05, z, z + 1.4, 0.012);
    }
    for (const [k, list] of Object.entries(sheet)) {
        const pos = [], nor = [], uv = [], idx = [];
        list.forEach(([x0, x1, z0, z1, y], i) => { for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, y, z); nor.push(0, 1, 0); uv.push(x / 0.75, z / 0.75); } idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        const m = new T.Mesh(g, M[k]); m.receiveShadow = true; scene.add(m);
    }

    /* ── 一次畫很多個：把模型的每種材質做成一批 ── */
    function many(model, count, { paint, shadow = true } = {}) {
        const batch = []; model.updateMatrixWorld(true);
        model.traverse(o => {
            if (!o.isMesh) return; const m = new T.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, count);
            m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.userData.paint = o.material.name === paint; if (m.userData.paint) for (let i = 0; i < count; i++) m.setColorAt(i, new T.Color('#ffffff'));
            batch.push(m); scene.add(m); free.push(m);
        });
        return { batch, set(i, mx) { batch.forEach(m => { m.setMatrixAt(i, mx); m.instanceMatrix.needsUpdate = true; }); }, color(i, c) { batch.forEach(m => { if (m.userData.paint) { m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } }); }, count(n) { batch.forEach(m => { m.count = n; }); } };
    }
    const obj = new T.Object3D();
    function forest(model, spots) {   // spots：[x, z, 轉, 大小]
        const wood = many(model, spots.length), list = spots.map(([x, z, ry, s], i) => ({ x, z, now: 1, set(v) { this.now = v; obj.position.set(x, 0.05, z); obj.rotation.set(0, ry, 0); obj.scale.setScalar(s * Math.max(v, 0.0001)); obj.updateMatrix(); wood.set(i, obj.matrix); } }));
        list.forEach(t => t.set(1)); return list;
    }

    /* ── 車流：八條車道，靠右行駛 ── */
    const LANES = [[0, -1, 13.7], [0, 1, 16.9], [0, -1, -12.1], [0, 1, -8.9], [1, 1, -14.4], [1, -1, -11.1], [1, -1, 14.4], [1, 1, 11.1]];   // [0 東西向／1 南北向, 方向, 位置]
    const PAINT = ['#ffffff', '#1d1d1f', '#8e939b', '#d5d9df', '#3a3f48', '#3ccfd3', '#ffffff', '#ff7eb3'].map(c => new T.Color(c)); let cars = null;
    const MAXCAR = 60;
    function traffic(t) {
        if (!cars) return; let n = 0; const round = Math.floor(t / LAP);
        LANES.forEach(([axis, way, at], l) => { for (let c = round - 1; c <= round + 1; c++) for (let k = 0; k < 3; k++) {
            const seed = c * 97 + l * 13 + k * 5; if (dice(seed) > 0.55 || n >= MAXCAR) continue;
            const s = way * (-18 + 9 * (t - c * LAP - axis * 13 - 0.4 - k * 2.6 - dice(seed + 0.5) * 0.7)); if (Math.abs(s) > 62) continue;
            obj.position.set(axis ? at : s, 0, axis ? s + 2 : at); obj.rotation.set(0, axis ? -way * PI / 2 : way > 0 ? 0 : PI, 0); obj.scale.setScalar(1); obj.updateMatrix(); cars.set(n, obj.matrix); cars.color(n, PAINT[Math.floor(dice(seed + 0.7) * PAINT.length)]); n++;
        } });
        cars.count(n);
    }

    /* ── 人 ── */
    const shapes = new Map(), G = (kind, ...a) => { const k = kind + a.join(); if (!shapes.has(k)) shapes.set(k, new T[kind + 'Geometry'](...a)); return shapes.get(k); };
    function person(o) {
        const root = new T.Group(), parts = [], arms = [], legs = [], skin = o.skin || '#f0c8a4', pants = o.pants || '#3a3f4b';
        const part = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); to.add(m); parts.push({ m, geo, color }); return m; };
        const joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
        for (const s of [-1, 1]) {
            const hip = joint(root, 0.11 * s, 0.74, 0), knee = joint(hip, 0, -0.38, 0); legs.push({ hip, knee });
            part(hip, G('Box', 0.17, 0.38, 0.19), pants, 0, -0.19); part(knee, G('Box', 0.16, 0.3, 0.18), pants, 0, -0.15); part(knee, G('Box', 0.18, 0.07, 0.27), '#24262d', 0, -0.325, 0.04);
        }
        const body = joint(root, 0, 0.74, 0); part(body, G('Box', 0.48, 0.6, 0.3), o.shirt, 0, 0.3); if (o.apron) part(body, G('Box', 0.42, 0.66, 0.02), o.apron, 0, 0.18, 0.16);
        for (const s of [-1, 1]) {
            const sh = joint(body, 0.31 * s, 0.55, 0), el = joint(sh, 0, -0.3, 0); sh.rotation.z = 0.08 * s; arms.push({ sh, el });
            part(sh, G('Box', 0.13, 0.3, 0.15), o.shirt, 0, -0.15); part(el, G('Box', 0.12, 0.26, 0.13), o.sleeve || skin, 0, -0.13); part(el, G('Sphere', 0.075, 10, 8), skin, 0, -0.29);
        }
        const head = joint(body, 0, 0.6, 0); part(head, G('Cylinder', 0.07, 0.07, 0.1, 10), skin, 0, 0.04); part(head, G('Sphere', 0.24, 20, 14), skin, 0, 0.29);
        part(head, G('Sphere', 0.255, 20, 14, 0, PI * 2, 0, PI * 0.55), o.hair || '#2a2320', 0, 0.31).rotation.x = -0.3;
        if (o.long) part(head, G('Box', 0.38, 0.36, 0.14), o.hair, 0, 0.12, -0.17);
        for (const s of [-1, 1]) { part(head, G('Sphere', 0.03, 8, 8), '#1a1a1a', 0.085 * s, 0.29, 0.222); part(head, G('Sphere', 0.035, 8, 8), '#f2a0a0', 0.14 * s, 0.22, 0.2).scale.set(1, 0.6, 0.4); }
        if (o.hat === 'chef') { part(head, G('Cylinder', 0.2, 0.21, 0.2, 20), '#ffffff', 0, 0.58); part(head, G('Sphere', 0.25, 18, 12), '#ffffff', 0, 0.7).scale.y = 0.62; }
        const p = { root, body, head, arms, legs, parts };
        if (o.guest) {   // 客人的東西：提袋、盤子和杯子、雨傘。不用的時候縮到看不見
            const prop = to => { const g = joint(to, 0, 0, 0); g.scale.setScalar(0.0001); return g; };
            p.bag = prop(arms[0].el); part(p.bag, G('Box', 0.3, 0.32, 0.15), '#3ccfd3', 0, -0.56); part(p.bag, G('Box', 0.02, 0.12, 0.02), '#1d1d1f', -0.07, -0.35); part(p.bag, G('Box', 0.02, 0.12, 0.02), '#1d1d1f', 0.07, -0.35);
            p.meal = prop(root); part(p.meal, G('Cylinder', 0.17, 0.17, 0.02, 24), '#ffffff', 0, 0.915, 0.66); part(p.meal, G('Box', 0.13, 0.1, 0.09), o.cake, 0, 0.975, 0.66); part(p.meal, G('Cylinder', 0.055, 0.04, 0.09, 16), '#ffffff', 0.27, 0.95, 0.6);
            p.umbrella = prop(root); part(p.umbrella, G('Cylinder', 0.03, 0.66, 0.26, 10), o.umbrella, 0.2, 2.12, 0.12); part(p.umbrella, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0.2, 1.62, 0.12);
        }
        return p;
    }
    /* 真的四隻腳的貓和狗（擁有者 2026-12-25：不要人的身體配貓狗的頭）。身體從屁股往前長，坐下時屁股著地、上半身抬起來 */
    function animal(o) {
        const root = new T.Group(), parts = [], cat = o.pet === 'cat', [H, N, R, K] = cat ? [0.34, 0.4, 0.115, 0.145] : [0.47, 0.52, 0.16, 0.175], paw = R * 0.36;
        const part = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); to.add(m); parts.push({ m, geo, color }); return m; }, joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
        const ball = (to, color, x, y, z, a, b, c) => { const m = part(to, G('Sphere', 1, 20, 14), color, x, y, z); m.scale.set(a, b, c); return m; }, limb = (to, color, r, l) => part(to, G('Capsule', r, l, 4, 10), color, 0, -l / 2);
        const hips = joint(root, 0, H, -N / 2), spine = joint(hips, 0, 0, 0), white = '#ffffff';
        ball(spine, o.fur, 0, 0, N * 0.5, R, R * 1.02, N * 0.5 + R * 0.75); ball(spine, o.fur, 0, 0.01, N * 0.95, R * 1.02, R * 1.12, R * 1.15); ball(spine, white, 0, -R * 0.28, N + R * 0.12, R * 0.78, R * 0.95, R * 1.08);
        if (cat) for (const [z, r] of [[0.02, 0.98], [0.3, 1.01], [0.58, 1.01]]) ball(spine, o.dark, 0, R * 0.09, N * z, R * r, R * r * 0.98, 0.022);   // 背上的虎斑
        ball(spine, o.fur, 0, R * 0.85, N + R * 0.45, R * 0.66, R * 1.0, R * 0.66).rotation.x = 0.5;
        const head = joint(spine, 0, R * 1.35 + K * 0.45, N + R * 0.95), band = part(spine, G('Torus', R * 0.7, 0.02, 8, 24), o.scarf, 0, R * 0.98, N + R * 0.55); band.rotation.x = PI / 2 + 0.5; ball(spine, '#ffd54a', 0, R * 0.62, N + R * 1.28, 0.022, 0.022, 0.022);
        ball(head, o.fur, 0, 0, 0, K * 1.05, K * 0.93, K * 0.95);
        if (cat) {
            for (const s of [-1, 1]) {
                const e = part(head, G('Cone', K * 0.44, K * 0.85, 4), o.fur, K * 0.58 * s, K * 0.95, -0.01); e.rotation.set(0, PI / 4, 0); const ear = part(head, G('Cone', K * 0.27, K * 0.56, 4), '#f5b8c9', K * 0.58 * s, K * 0.9, K * 0.14); ear.rotation.set(0, PI / 4, 0);
                ball(head, white, K * 0.2 * s, -K * 0.34, K * 0.82, K * 0.27, K * 0.21, K * 0.22); ball(head, '#ffffff', K * 0.4 * s, K * 0.08, K * 0.8, K * 0.2, K * 0.22, K * 0.13); ball(head, '#1a1a1a', K * 0.4 * s, K * 0.08, K * 0.89, K * 0.12, K * 0.18, K * 0.08);
                for (const v of [-1, 0, 1]) { const w = part(head, G('Cylinder', 0.0025, 0.0025, K * 0.75, 4), '#f4f4f4', K * 0.72 * s, -K * (0.3 - v * 0.09), K * 0.8); w.rotation.set(0, -0.35 * s, PI / 2 + v * 0.16 * s); }
            }
            ball(head, '#f08aa5', 0, -K * 0.2, K * 1.0, K * 0.09, K * 0.065, K * 0.06); for (const x of [-0.24, 0, 0.24]) ball(head, o.dark, K * x, K * 0.64, K * 0.52, K * 0.05, K * 0.26, K * 0.2).rotation.x = -0.75;
        } else {
            ball(head, o.fur, 0, -K * 0.18, K * 0.85, K * 0.5, K * 0.42, K * 0.75); ball(head, white, 0, -K * 0.32, K * 0.95, K * 0.47, K * 0.34, K * 0.74); ball(head, white, 0, K * 0.28, K * 0.68, K * 0.17, K * 0.5, K * 0.32); ball(head, '#1a1a1a', 0, K * 0.02, K * 1.56, K * 0.17, K * 0.13, K * 0.12);
            ball(head, '#ff7f96', 0, -K * 0.66, K * 1.1, K * 0.17, K * 0.05, K * 0.36);
            for (const s of [-1, 1]) { ball(head, o.ear, K * 1.0 * s, -K * 0.06, -K * 0.05, K * 0.2, K * 0.72, K * 0.42).rotation.z = 0.2 * s; ball(head, '#1a1a1a', K * 0.42 * s, K * 0.22, K * 0.84, K * 0.13, K * 0.15, K * 0.09); ball(head, '#ffffff', K * 0.39 * s, K * 0.28, K * 0.92, K * 0.04, K * 0.04, K * 0.03); }
        }
        const FL = H - R * 0.35, front = [-1, 1].map(s => { const sh = joint(spine, R * 0.55 * s, -R * 0.35, N + R * 0.05), el = joint(sh, 0, -FL * 0.5, 0); limb(sh, o.fur, R * 0.36, FL * 0.5); limb(el, white, R * 0.27, FL * 0.5 - paw); ball(el, white, 0, -FL * 0.5 + paw * 0.75, R * 0.14, R * 0.34, paw * 0.75, R * 0.46); return { sh, el }; });
        const A = H * 0.5, back = [-1, 1].map(s => { const hip = joint(hips, R * 0.6 * s, 0, 0), knee = joint(hip, 0, -A, 0), foot = joint(knee, 0, -A + paw * 0.75, 0); ball(hip, o.fur, 0, -A * 0.35, 0, R * 0.5, A * 0.78, R * 0.75); limb(knee, o.fur, R * 0.28, A - paw); ball(foot, white, 0, 0, R * 0.16, R * 0.34, paw * 0.75, R * 0.5); return { hip, knee, foot }; });
        const TL = cat ? 0.085 : 0.07, tail = []; for (let i = 0, to = hips; i < 6; i++) { to = joint(to, 0, i ? TL : R * 0.35, i ? 0 : -R * 0.55); tail.push(to); part(to, G('Capsule', cat ? 0.024 : 0.034 - i * 0.003, TL, 4, 8), cat ? i % 2 ? o.dark : o.fur : i > 3 ? white : o.fur, 0, TL / 2); }
        const vac = { root: new T.Group(), parts: [] }, disc = (r, h, y, color) => { const m = new T.Object3D(); m.position.y = y; vac.root.add(m); vac.parts.push({ m, geo: G('Cylinder', r, r, h, 28), color }); }; disc(0.27, 0.07, 0.05, '#1d1d1f'); disc(0.2, 0.012, 0.088, '#3a3a3e'); disc(0.05, 0.014, 0.094, o.scarf);   // 掃地機器人
        /* q＝坐下的程度，w＝走路擺動，type＝前腳放在鍵盤上，wave＝舉起右前腳打招呼 */
        function pose({ q, beat, move, type, wave, low: nose, t }) {
            const mix = (a, b, k) => a + (b - a) * k, y = mix(H, R * 0.95, q), pitch = mix(0, 0.92, q), w = move ? Math.sin(beat) : 0, bend = move ? Math.cos(beat) : 0, alpha = Math.acos(Math.min(1, (R * 0.95 - paw * 0.75) / (A - paw * 0.75)));
            hips.position.y = y; spine.rotation.x = -pitch; head.rotation.set(pitch + nose * 0.55 + (type ? 0.12 : 0), Math.sin(t * 0.8) * (move ? 0.06 : 0.22), type || move ? 0 : Math.sin(t * 0.5) * 0.09); head.position.y = R * 1.35 + K * 0.45 - nose * R * 0.7;
            const tall = y + Math.sin(pitch) * (N + R * 0.05) - Math.cos(pitch) * R * 0.35;
            front.forEach(({ sh, el }, i) => { const f = i ? -1 : 1; sh.scale.y = q > 0 && !type ? tall / FL : 1; sh.rotation.set(pitch - 0.5 * w * f, 0, 0); el.rotation.x = move ? Math.max(0, bend * f) * 0.7 : 0; if (type) { sh.rotation.x = pitch - 1.15 * q + Math.sin(t * 11 + i * 2.4) * 0.05; el.rotation.x = -0.25 * q; } });
            if (wave > 0) { const { sh, el } = front[1]; sh.scale.y = mix(tall / FL, 1, wave); sh.rotation.x = pitch - wave * 1.9; el.rotation.x = -wave * (0.75 + Math.sin(t * 7) * 0.4); }
            back.forEach(({ hip, knee, foot }, i) => { const f = i ? 1 : -1, a = mix(-0.22 - 0.45 * w * f, -PI / 2 + 0.1, q), b = mix(0.4 + (move ? Math.max(0, bend * f) * 0.6 : 0), PI / 2 - 0.1 + alpha, q); hip.rotation.x = a; knee.rotation.x = b; foot.rotation.x = -a - b; });
            tail.forEach((j, i) => { const s = cat ? Math.sin(t * 1.6 - i * 0.7) * 0.16 : i ? 0 : Math.sin(t * 9) * 0.4; j.rotation.set(i ? mix(cat ? 0.24 : 0.3, cat ? 0.02 : 0.22, q) : mix(cat ? -1.5 : -0.95, cat ? -1.62 : -1.3, q), 0, s + (cat && i ? 0.3 * q : 0)); });
        }
        return { root, parts, vac, pose, cat };
    }
    function crowd(people, to) {   // 把一群人的零件按形狀分批
        const box = new T.Group(), group = new Map(), paper = new T.MeshStandardMaterial({ roughness: 0.8 }); people = people.flatMap(p => p.vac ? [p, p.vac] : [p]); people.forEach(p => { box.add(p.root); p.parts.forEach(q => { if (!group.has(q.geo)) group.set(q.geo, []); group.get(q.geo).push(q); }); });
        const batch = [...group].map(([geo, list]) => { const m = new T.InstancedMesh(geo, paper, list.length); list.forEach((q, i) => m.setColorAt(i, new T.Color(q.color))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); free.push(m); return { m, list }; });
        return { box, group: batch.map(b => b.m), sync() { box.updateMatrixWorld(true); batch.forEach(({ m, list }) => { list.forEach((q, i) => m.setMatrixAt(i, q.m.matrixWorld)); m.instanceMatrix.needsUpdate = true; }); } };
    }

    // 走路的路口。A B C D＝店這個街廓的四個角，S＝店門口，2、3 結尾＝對街，E 開頭＝很遠的地方（走到就從別的地方再出現）
    const NODE = { S: [0, 7.4], A: [-7.8, 7.4], B: [7.8, 7.4], C: [7.8, -5.6], D: [-7.8, -5.6], A2: [-7.8, 20], B2: [7.8, 20], C2: [7.8, -15.1], D2: [-7.8, -15.1], A3: [-17.5, 7.4], B3: [17.5, 7.4], C3: [17.5, -5.6], D3: [-17.5, -5.6],
        E1: [-58, 7.4], E2: [58, 7.4], E3: [-7.8, 58], E4: [7.8, 58], E5: [-7.8, -58], E6: [7.8, -58], E7: [-58, -5.6], E8: [58, -5.6] };
    const LINK = {}; 'S-A S-B B-C C-D D-A A2-B2 C2-D2 A3-D3 B3-C3 A3-E1 B3-E2 A2-E3 B2-E4 D2-E5 C2-E6 D3-E7 C3-E8 A-A3x B-B3x C-C3x D-D3x A-A2z B-B2z C-C2z D-D2z'.split(' ').forEach(s => { const gate = /[xz]$/.test(s) ? s.slice(-1) : '', [a, b] = s.replace(/[xz]$/, '').split('-'); (LINK[a] = LINK[a] || []).push([b, gate]); (LINK[b] = LINK[b] || []).push([a, gate]); });
    const GATE = { x: [0, 4.2], z: [11, 14.2] }, SIDE = 0.45;   // 可以開始過馬路的秒數；靠右走的距離
    // 位子：坐的地方、面向、從走道走進去的路
    const SEAT = [...[-1.5, 0.6, 2.7].flatMap(z => [{ x: -3.7, z, face: -PI / 2, way: [[-2.8, z - 0.55], [-3.6, z - 0.5]] }, { x: -5.4, z, face: PI / 2, way: [[-2.8, z - 1.05], [-4.9, z - 1.05]] }])];
    SEAT.forEach(s => { s.who = null; });
    const LINE = [4.25, 3.3, 2.35, 1.4], queue = []; let clock = 15, wet = 0;
    const go = (x, z, fast) => ({ x, z, fast });

    function street(p) {   // 決定下一段路
        const near = LINK[p.at].filter(([n]) => n !== p.from), inside = queue.length + SEAT.filter(s => s.who).length;
        if (p.at === 'S' && queue.length < 4 && inside < 8 && !p.done && Math.random() < 0.7) return shop(p);
        if (p.at !== 'S') p.done = false;
        const [n, gate] = near.length ? near.some(([x]) => x === 'S') && Math.random() < 0.55 ? near.find(([x]) => x === 'S') : pick(near) : LINK[p.at][0], [x0, z0] = NODE[p.at], [x1, z1] = NODE[n], d = Math.hypot(x1 - x0, z1 - z0), ox = -(z1 - z0) / d * p.side, oz = (x1 - x0) / d * p.side;
        p.todo.push(go(x0 + ox, z0 + oz)); if (gate) p.todo.push({ gate, face: Math.atan2(x1 - x0, z1 - z0) });
        p.todo.push(go(x1 + ox, z1 + oz, gate)); p.from = p.at; p.at = n;
        if (n[0] === 'E') p.todo.push({ run() { const e = 'E' + (1 + Math.floor(Math.random() * 8)); p.at = e; p.from = null; p.root.position.set(NODE[e][0], 0.1, NODE[e][1]); p.carry = false; } });
    }
    function shop(p) {
        const seat = Math.random() < 0.6 ? pick(SEAT.filter(s => !s.who)) : null; if (seat) seat.who = p; queue.push(p);
        p.todo.push(go(SIDE, 6), go(SIDE, 3.2), go(SIDE, 0.4), { line: true });
        if (seat) sit(p, seat); else p.todo.push({ run() { p.carry = true; } }, go(3.9, 0.45));
        p.todo.push(go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; } });
    }
    function sit(p, seat) { const way = seat.way.map(([x, z]) => go(x, z)); p.todo.push(go(3.9, 0.45), go(-0.6, 0.45), ...way, { seat, time: 50 + Math.random() * 60 }, { run() { seat.who = null; } }, ...[...way].reverse()); }

    const SHIRT = ['#ffffff', '#1d1d1f', '#8e939b', '#3ccfd3', '#ff7eb3', '#46536b', '#e4e6ea', '#5c6470'], PANTS = ['#3a3f4b', '#1d1d1f', '#5d6a80', '#c9ccd2'], HAIR = ['#2a2320', '#1a1a1c', '#4a352a', '#6e4c35'], SKIN = ['#f0c8a4', '#e8b78f', '#f5d5b8', '#c98f68'], CAKE = ['#d68a3c', '#5a3423', '#efc43f'];
    const guests = Array.from({ length: 18 }, (_, i) => {
        const p = person({ guest: true, shirt: SHIRT[i % 8], sleeve: i % 3 ? SHIRT[i % 8] : null, pants: PANTS[(i * 3 + 1) % 4], hair: HAIR[(i * 5) % 4], long: i % 2 === 1, skin: SKIN[(i * 7) % 4], cake: CAKE[i % 3], umbrella: ['#1d1d1f', '#3ccfd3', '#ffffff', '#ff7eb3'][i % 4] });
        const e = pick(['A', 'B', 'C', 'D', 'A2', 'B2', 'A3', 'B3', 'D2', 'C3']); Object.assign(p, { todo: [], at: e, from: null, side: 0.3 + Math.random() * 0.4, speed: 0.95 + Math.random() * 0.35, beat: Math.random() * 6, yaw: 0, sitting: 0, slow: 1, pace: 0, hold: 0, open: 0, plate: 0 });
        p.root.scale.setScalar(0.92 + Math.random() * 0.08); p.root.position.set(NODE[e][0] + Math.random() * 4 - 2, 0.1, NODE[e][1]); return p;
    });
    [[0, 0], [1, 3], [2, 4]].forEach(([i, s]) => { const p = guests[i], q = SEAT[s]; p.at = 'S'; q.who = p; p.root.position.set(q.x, 0.12, q.z); sit(p, q); p.todo.splice(0, 2 + q.way.length); p.todo.push(go(-0.6, 0.45), go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; } }); });

    const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, ease = (v, to, dt, s = 5) => calm ? to : v + (to - v) * Math.min(1, dt * s);
    function act(p, dt) {
        const r = p.root.position; let s = p.todo[0], face = p.yaw, pace = 0, seat = 0;
        while (!s || s.run) { if (s) { s.run(); p.todo.shift(); } else street(p); s = p.todo[0]; }
        const walk = (x, z, fast) => {
            const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d < 0.06) return true; let v = p.speed * (fast ? 1.3 : 1);
            for (const q of guests) if (q !== p && !q.sitting) { const ax = q.root.position.x - r.x, az = q.root.position.z - r.z, f = (ax * dx + az * dz) / d; if (f > 0 && f < 0.85 && Math.abs(ax * dz - az * dx) / d < 0.3 && Math.cos(q.yaw - Math.atan2(dx, dz)) > 0.3) v = Math.min(v, q.pace * 0.9); }   // 前面有同方向的人就慢下來
            if (v < 0.05) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 3) v = p.speed; } else p.stuck = 0;   // 卡住太久就直接走
            const m = Math.min(d, v * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); pace = v; return d - m < 0.06;
        };
        if (s.x !== undefined) { if (walk(s.x, s.z, s.fast)) p.todo.shift(); }
        else if (s.gate) { const [a, b] = GATE[s.gate], now = clock % LAP; face = s.face; if (now >= a && now <= b) p.todo.shift(); }
        else if (s.line) { const i = queue.indexOf(p); if (walk(LINE[i], -0.3)) { face = PI; if (!i) { p.pay = (p.pay || 0) + dt; if (p.pay > 6.5) { p.pay = 0; queue.shift(); p.todo.shift(); } } } }
        else if (s.seat) { if (walk(s.seat.x, s.seat.z)) { face = s.seat.face; seat = 1; s.time -= dt; if (s.time <= 0) p.todo.shift(); } }
        p.pace = pace; p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw; p.sitting = seat ? Math.min(1, p.sitting + dt * 3) : Math.max(0, p.sitting - dt * 4);
        // 姿勢
        p.beat += pace * dt * 6.2; const w = pace ? Math.sin(p.beat) : 0, [L, R] = p.legs, [a, b] = p.arms, q = p.sitting;
        L.hip.rotation.x = 0.45 * w * (1 - q) - PI / 2 * q; R.hip.rotation.x = -0.45 * w * (1 - q) - PI / 2 * q; L.knee.rotation.x = Math.max(0, -w) * 0.5 + PI / 2 * q; R.knee.rotation.x = Math.max(0, w) * 0.5 + PI / 2 * q;
        const inShop = r.z < 4.3 && r.z > -4.2 && Math.abs(r.x) < 6.2, onRoad = Math.abs(r.x) > 9.5 && Math.abs(r.x) < 16 || r.z > 9.5 && r.z < 18.5 || r.z < -7.3 && r.z > -13.7;
        p.high = ease(p.high ?? 0.1, onRoad ? 0 : inShop ? 0.12 : 0.1, dt, 8); r.y = p.high + Math.abs(w) * 0.025 - 0.13 * q;
        const sheltered = r.z < 5.6 && r.z > -4.2 && Math.abs(r.x) < 6.2; p.hold = ease(p.hold, p.carry ? 1 : 0, dt); p.open = ease(p.open, wet > 0.03 && !sheltered ? 1 : 0, dt, 4); p.plate = ease(p.plate, q > 0.9 ? 1 : 0, dt, 6);
        [[p.bag, p.hold], [p.umbrella, p.open], [p.meal, p.plate]].forEach(([g, v]) => g.scale.setScalar(Math.max(0.0001, v)));
        const bite = q * Math.max(0, Math.sin(p.beat + clock * 0.9)); a.sh.rotation.x = -0.4 * w * (1 - p.hold) - 0.55 * q; a.el.rotation.x = (pace ? -0.25 : 0) * (1 - p.hold) - 0.5 * q;
        b.sh.rotation.x = 0.4 * w * (1 - p.open) - 0.9 * p.open - q * (0.6 + bite * 0.5); b.el.rotation.x = -1.3 * p.open - q * (0.6 + bite * 1.2) - (s.line && !pace ? 0.5 : 0); p.head.rotation.x = q * (0.18 - bite * 0.12) + (s.line && !pace ? 0.15 : 0);
    }

    /* 店員（擁有者 2026-12-25：總共四位）。一樓櫃台的女生：有客人就先拿蛋糕、再去收銀台；沒客人就煮咖啡、整理蛋糕櫃 */
    const baker = person({ shirt: '#ffffff', sleeve: '#ffffff', apron: '#ff7eb3', pants: '#1d1d1f', hair: '#3a2a22', long: true }); baker.root.scale.setScalar(0.97); baker.root.position.set(1.4, 0.12, -2.05); baker.yaw = 0; baker.beat = 0;
    function serve(dt) {
        const r = baker.root.position, first = queue[0], waiting = first && first.todo[0].line && first.root.position.x > 3.9, [job, x, z] = waiting ? first.pay < 2.8 ? ['cake', 2.5, -2.05] : ['till', 3.95, -2.05] : clock % 18 < 9 ? ['mix', 0.6, -2.72] : ['cake', 1.4, -2.05];
        const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz), move = d > 0.05, m = Math.min(d, 1.5 * dt); if (move) { r.x += dx / d * m; r.z += dz / d * m; baker.beat += dt * 9; }
        baker.yaw = turnTo(baker.yaw, move ? Math.atan2(dx, dz) : job === 'mix' ? PI : 0, Math.min(1, dt * 8)); baker.root.rotation.y = baker.yaw;
        const w = move ? Math.sin(baker.beat) : 0, h = Math.sin(clock * 5), [A, B] = baker.arms, [L, R] = baker.legs; L.hip.rotation.x = 0.4 * w; R.hip.rotation.x = -0.4 * w; r.y = 0.12 + Math.abs(w) * 0.02;
        A.sh.rotation.x = move ? -0.4 * w : -0.75 + (job === 'mix' ? 0 : h * 0.08); B.sh.rotation.x = move ? 0.4 * w : -0.75 + (job === 'mix' ? h * 0.12 : -h * 0.08); A.el.rotation.x = B.el.rotation.x = move ? -0.25 : -0.65; baker.head.rotation.set(move ? 0 : 0.17, move ? 0 : Math.sin(clock) * 0.2, 0);
    }
    /* 照著固定路線工作的店員（貓、二樓的男生和狗）。貓狗的工作：greet 坐著打招呼、ride 坐掃地機器人、type 坐椅子打電腦、push 用鼻子推掃地機器人、look 坐著看。steps＝[x, z, 停幾秒, 面向, 做什麼] */
    function worker(look, size, y, steps) {
        const p = look.pet ? animal(look) : person(look); p.root.scale.setScalar(size); p.root.position.set(steps[0][0], y, steps[0][1]); Object.assign(p, { i: 0, left: steps[0][2] || 0, yaw: steps[0][3] || 0, beat: 0, sitting: 0, job: '' }); if (p.vac) { const v = steps.find(s => s[4] === 'ride' || s[4] === 'push'); p.vac.root.position.set(v[0], y, v[1]); }
        p.work = dt => {
            const r = p.root.position; let s = steps[p.i], face = p.yaw; const dx = s[0] - r.x, dz = s[1] - r.z, d = Math.hypot(dx, dz), ride = s[4] === 'ride', move = d > 0.03 && (ride ? p.sitting > 0.9 : p.sitting < 0.1);
            if (d > 0.03) { if (move) { const m = Math.min(d, (ride ? 0.6 : 1.05) * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); p.beat += dt * 7.5; } p.job = 'walk'; }
            else { p.job = s[4] || ''; if (s[3] !== undefined) face = s[3]; p.left -= dt; if (p.left <= 0) { p.i = (p.i + 1) % steps.length; p.left = steps[p.i][2] || 0; } }
            if (p.pose) {   // 貓和狗
                const job = s[4] || '', ride = job === 'ride', push = job === 'push', type = p.job === 'type', near = calm || guests.some(g => Math.abs(g.root.position.x) < 1.2 && g.root.position.z > 1.5 && g.root.position.z < 7), v = p.vac.root;
                p.sitting = Math.max(0, Math.min(1, p.sitting + (ride || ['type', 'greet', 'look'].includes(p.job) ? 2.6 : -3.2) * dt)); if (calm && p.job) p.sitting = 1;
                if (ride && !move) p.yaw += dt * 1.4; else p.yaw = turnTo(p.yaw, face, Math.min(1, dt * (ride ? 4 : 8))); p.root.rotation.y = p.yaw;
                p.up = ease(p.up || 0, type ? 0.47 : ride ? 0.09 : 0, dt, 6); p.wave = ease(p.wave || 0, p.job === 'greet' && near ? 1 : 0, dt, 6); p.nose = ease(p.nose || 0, push ? 1 : 0, dt, 4); r.y = y + p.up;
                if (ride) v.position.set(r.x, y, r.z); else if (push) { const gx = r.x + Math.sin(p.yaw) * 0.86 - v.position.x, gz = r.z + Math.cos(p.yaw) * 0.86 - v.position.z, g = Math.hypot(gx, gz), k = g ? Math.min(1, 2 * dt / g) : 0; v.position.x += gx * k; v.position.z += gz * k; }   // 貓坐在掃地機器人上；狗用鼻子推
                return p.pose({ q: p.sitting, beat: p.beat, move: move && !ride, type, wave: p.wave, low: p.nose, t: calm ? 1 : clock });
            }
            const sit = p.job === 'type'; p.sitting = Math.max(0, Math.min(1, p.sitting + (sit ? 3 : -4) * dt)); if (calm && sit) p.sitting = 1;
            p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw;
            const w = move ? Math.sin(p.beat) : 0, h = Math.sin(clock * 5), slow = Math.sin(clock * 0.9), q = p.sitting, [A, B] = p.arms, [L, R] = p.legs; r.y = y + Math.abs(w) * 0.02 - 0.13 * q;
            L.hip.rotation.x = 0.4 * w - PI / 2 * q; R.hip.rotation.x = -0.4 * w - PI / 2 * q; L.knee.rotation.x = R.knee.rotation.x = PI / 2 * q; p.body.rotation.y = 0;
            A.sh.rotation.set(-0.4 * w - (move ? 0 : 0.75) + (p.job === 'type' ? h * 0.03 : 0), 0, -0.08); B.sh.rotation.set(0.4 * w - (move ? 0 : 0.75) - (p.job === 'make' ? h * 0.1 : 0), 0, 0.08); A.el.rotation.x = B.el.rotation.x = move ? -0.25 : -0.6; p.head.rotation.set(move ? 0 : 0.14, move ? 0 : slow * 0.2, 0);
            if (p.job === 'taste') { const eat = Math.max(0, slow); B.sh.rotation.x = -0.6 - eat * 0.5; B.el.rotation.x = -0.6 - eat * 1.2; }
        };
        return p;
    }
    const cat = worker({ pet: 'cat', fur: '#9aa0a9', dark: '#6d737d', scarf: '#3ccfd3' }, 1.2, 0.12, [[1.45, 1.35, 18, -0.35, 'greet'], [1.35, 2.7], [1.55, 3.2], [1.55, 3.2, 1, undefined, 'ride'], [4.6, 2.8, 3, undefined, 'ride'], [4.8, 1.2, 3, undefined, 'ride'], [2.4, 1.9, 3, undefined, 'ride'], [1.55, 3.2, 0.5, undefined, 'ride'], [1.35, 2.7]]);
    const all = crowd([...guests, baker, cat], scene);

    /* ── 自動玻璃門：左邊藍色把手、右邊粉紅色把手 ── */
    const pane = new T.MeshStandardMaterial({ color: '#bfe3e8', roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false }), black = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.45 }); let gap = 0;
    const doors = [-1, 1].map(s => {
        const g = new T.Group(), bar = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = m !== pane; g.add(b); };
        bar(1, 2.5, 0.02, 0, 1.38, 0, pane); bar(0.05, 2.5, 0.05, 0.48, 1.38, 0, black); bar(0.05, 2.5, 0.05, -0.48, 1.38, 0, black); bar(1, 0.06, 0.05, 0, 2.6, 0, black); bar(1, 0.1, 0.05, 0, 0.19, 0, black);
        bar(0.07, 1.5, 0.07, -s * 0.36, 1.35, 0.08, new T.MeshStandardMaterial({ color: s < 0 ? '#3ccfd3' : '#ff7eb3', emissive: s < 0 ? '#3ccfd3' : '#ff7eb3', emissiveIntensity: 0.25, roughness: 0.4 })); low.add(g); return { g, s };
    });
    function door(dt) { const near = guests.some(p => Math.abs(p.root.position.x) < 1 && p.root.position.z > 2.4 && p.root.position.z < 5.8); gap = ease(gap, near ? 0.86 : 0, dt, 4); doors.forEach(({ g, s }) => g.position.set(s * (0.51 + gap), 0, 4.0)); }

    /* ── 雨 ── */
    const DROPS = 2600, drop = new T.BufferGeometry(), look = { time: { value: 0 }, wind: { value: 0.1 }, tint: { value: new T.Color('#8fa0b5') }, strong: { value: 0.5 } };
    { const at = [], end = []; for (let i = 0; i < DROPS; i++) { const x = Math.random() * 56 - 28, y = Math.random() * 16, z = Math.random() * 56 - 26; for (const e of [0, 1]) { at.push(x, y, z); end.push(e); } } drop.setAttribute('position', new T.Float32BufferAttribute(at, 3)); drop.setAttribute('end', new T.Float32BufferAttribute(end, 1)); }
    const rain = new T.LineSegments(drop, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: look,
        vertexShader: 'attribute float end; uniform float time, wind; varying float show; void main(){ vec3 p = position; p.y = mod(p.y - time * 15.0, 16.0); p.x += p.y * wind; show = (abs(p.x) < 6.3 && p.z > -4.4 && p.z < 5.7) ? 0.0 : 1.0; p.y += end * 0.55; p.x += end * 0.55 * wind; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform vec3 tint; uniform float strong; varying float show; void main(){ if (show < 0.99) discard; gl_FragColor = vec4(tint, strong); }' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

    function update(t, dt) { clock = t; guests.forEach(p => act(p, dt)); serve(dt); cat.work(dt); door(dt); all.sync(); traffic(t); look.time.value = t; }
    for (let i = 0; i < 400; i++) { clock += 0.1; guests.forEach(p => act(p, 0.1)); serve(0.1); } cat.work(calm ? 0 : 0.01);   // 先在背後走 40 秒，一打開就有人在店裡和路上
    return {
        M, forest, worker, crowd, update, girl: baker, cat, doors, guests, queue, cars: () => cars, start: clock, LAP,
        garage(model) { cars = many(model, MAXCAR, { paint: 'paint' }); cars.count(0); traffic(clock); },
        shadows(on) { all.group.forEach(m => { m.castShadow = on; }); doors.forEach(({ g }) => g.children.forEach(m => { m.castShadow = on && m.material !== pane; })); if (cars) cars.batch.forEach(m => { m.castShadow = on; }); },
        weather(amount, wind, night, level) { wet = amount; rain.visible = amount > 0; drop.setDrawRange(0, Math.round(DROPS * Math.min(1, 0.25 + amount) * (level > 1 ? 0.4 : 1)) * 2); look.wind.value = 0.03 + Math.min(wind, 14) * 0.012; look.tint.value.set(night ? '#aab8cc' : '#7f8fa6'); look.strong.value = night ? 0.4 : 0.55; if (calm) look.time.value = 1; },
        dispose() { free.forEach(m => m.dispose()); }
    };
};
