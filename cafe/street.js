/* 咖啡廳外面的街道、森林和人（擁有者 2026-12-25：正面維持人行道和馬路；左、右、後三側是森林，後方有貨車進貨區）。scene.js 呼叫。
   正面一條東西向的馬路。紅綠燈一輪 LAP 秒：前半車子走、後半行人過馬路，所以不會撞到。
   人：每個人有一串要做的事（todo），做完就決定下一步；走到店門口有機會進去排隊、結帳，外帶提袋子走，或坐下來吃完再走。
   同樣形狀的零件全部一次畫完（InstancedMesh），人和車再多也只多畫幾次。
   店是線上咖啡廳，人物只是動畫；畫面上「沒有實體門市」那塊一定要留著。 */
window.cafeStreet = ({ T, scene, low, calm }) => {
    const LAP = 26, PI = Math.PI, pick = a => a[Math.floor(Math.random() * a.length)], dice = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const free = [];   // 收拾時要一起丟掉的東西

    /* ── 路面、人行道、斑馬線 ── */
    const tile = document.createElement('canvas'); tile.width = tile.height = 128;
    { const g = tile.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#dadde3'; g.lineWidth = 6; g.strokeRect(0, 0, 128, 128); }
    const tiles = new T.CanvasTexture(tile); tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.colorSpace = T.SRGBColorSpace; tiles.anisotropy = 8;
    const M = { road: new T.MeshStandardMaterial({ roughness: 1 }), walk: new T.MeshStandardMaterial({ map: tiles, roughness: 1 }), curb: new T.MeshStandardMaterial({ roughness: 0.9 }), land: new T.MeshStandardMaterial({ roughness: 1 }), grass: new T.MeshStandardMaterial({ roughness: 1 }), line: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }) };
    const sheet = {};   // 同一種材質的平面合成一塊：[x0, x1, z0, z1, 高度]
    const lay = (k, ...r) => (sheet[k] = sheet[k] || []).push(r);
    lay('road', -320, 320, -130, 130, 0);
    [[-320, 320, 4.9, 9.5], [-320, 320, 18.5, 130], [-7.6, 7.6, -8.8, 5.2]].forEach(([x0, x1, z0, z1], i) => {   // 店前人行道、對街、店的四周
        const c = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.075, z1 - z0), M.curb); c.position.set((x0 + x1) / 2, 0.0375 - i * 0.004, (z0 + z1) / 2); c.receiveShadow = true; scene.add(c);
    });
    lay('walk', -320, 320, 5.06, 9.34, 0.094); lay('walk', -320, 320, 18.66, 130, 0.094); lay('walk', -7.44, 7.44, -8.64, 5.06, 0.094); lay('grass', -320, 320, 21.4, 130, 0.106);   // 對街也是山坡草地（擁有者 2026-12-25：周圍是山區）
    // 森林的草地；空出後面的林間道路和進貨區
    [[7.6, 320, -8.4, 4.9], [-320, -7.6, -8.4, 4.9], [-320, -13, -10.2, -8.4], [13, 320, -10.2, -8.4], [-320, 320, -130, -15.2]].forEach(r => lay('grass', ...r, 0.05));
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) lay('line', s * 7.8 - 1.3, s * 7.8 + 1.3, 10 + k * 0.96, 10.46 + k * 0.96, 0.012);   // 斑馬線
    for (let x = -150; x < 150; x += 3) if (Math.abs(Math.abs(x + 0.7) - 7.8) > 2.2) { const w = 0.05 + Math.max(0, Math.abs(x) - 40) * 0.0012; lay('line', x, x + 1.4, 15.3 - w, 15.3 + w, 0.02); lay('line', x, x + 1.4, 12.1 - w, 12.1 + w, 0.02); }
    for (const z of [-11.7, -9.15]) lay('line', 6.9, 13.3, z, z + 0.09, 0.012); for (const x of [6.9, 13.21]) lay('line', x, x + 0.09, -11.7, -9.06, 0.012);   // 卸貨車位
    for (const x of [0.21, 2.7]) lay('line', x, x + 0.09, -9.9, -8.84, 0.012); lay('line', 0.21, 2.79, -9.99, -9.9, 0.012);   // 公司車的車位：寬 2.5、深 5.5 公尺（建築技術規則第 60 條），從車庫裡面畫到外面
    for (let k = 0; k < 5; k++) lay('line', 4.0 + k * 0.52, 4.28 + k * 0.52, -9.9, -8.84, 0.012);   // 電梯到卸貨車位：給人走的斑馬線
    for (const z of [-9.9, -8.93]) lay('line', -2.35, -0.9, z, z + 0.09, 0.012); for (const x of [-2.35, -0.99]) lay('line', x, x + 0.09, -9.9, -8.84, 0.012); for (let k = 0; k < 3; k++) lay('line', -2.05 + k * 0.4, -1.95 + k * 0.4, -9.81, -8.93, 0.012);   // 逃生門前面禁止停車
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
            m.castShadow = shadow; m.userData.shadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.userData.paint = o.material.name === paint; if (m.userData.paint) for (let i = 0; i < count; i++) m.setColorAt(i, new T.Color('#ffffff'));
            batch.push(m); scene.add(m); free.push(m);
        });
        return { batch, set(i, mx) { batch.forEach(m => { m.setMatrixAt(i, mx); m.instanceMatrix.needsUpdate = true; }); }, color(i, c) { batch.forEach(m => { if (m.userData.paint) { m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } }); }, count(n) { batch.forEach(m => { m.count = n; }); } };
    }
    const obj = new T.Object3D();
    function forest(model, spots, shadow = true) {   // spots：[x, z, 轉, 大小, 葉子顏色]
        const wood = many(model, spots.length, { paint: 'leaf', shadow }), list = spots.map(([x, z, ry, s, c], i) => (c && wood.color(i, new T.Color(c)), { x, z, now: 1, set(v) { this.now = v; obj.position.set(x, 0.05, z); obj.rotation.set(0, ry, 0); obj.scale.setScalar(s * Math.max(v, 0.0001)); obj.updateMatrix(); wood.set(i, obj.matrix); } }));
        list.forEach(t => t.set(1)); return list;
    }

    /* ── 森林：兩種樹（尖的、圓的）加矮樹叢，全部用簡單形狀 ── */
    const trunk = new T.MeshStandardMaterial({ color: '#7b6350', roughness: 1 }), leaf = new T.MeshStandardMaterial({ roughness: 0.95 }); leaf.name = 'leaf';
    function woods() {
        const kind = list => { const g = new T.Group(); list.forEach(([geo, m, x, y, z]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); }); return g; };
        const pine = kind([[new T.CylinderGeometry(0.1, 0.15, 0.9, 7), trunk, 0, 0.4, 0], [new T.ConeGeometry(1.15, 1.9, 12), leaf, 0, 1.7, 0], [new T.ConeGeometry(0.92, 1.7, 12), leaf, 0, 2.7, 0], [new T.ConeGeometry(0.62, 1.5, 12), leaf, 0, 3.7, 0]]);
        const round = kind([[new T.CylinderGeometry(0.09, 0.14, 1.6, 7), trunk, 0, 0.75, 0], [new T.SphereGeometry(1.1, 14, 10), leaf, 0, 2.3, 0], [new T.SphereGeometry(0.75, 12, 9), leaf, 0.5, 3.0, 0.25]]);
        const bush = kind([[new T.SphereGeometry(0.5, 10, 7), leaf, 0, 0.22, 0], [new T.SphereGeometry(0.34, 9, 6), leaf, 0.42, 0.14, 0.1]]);
        const GREEN = ['#5f9a63', '#7db57c', '#4f8a5c', '#6ba872', '#8abf83', '#558f5f'], far = 26, spots = { pine: [[], []], round: [[], []], bush: [[], []] };
        const open = (x, z, r) => z > 3.9 - r || (Math.abs(x) < 7.9 + r && z > -9.2) || (z < -9.6 + r && z > -15.6 - r) || (Math.abs(x) < 14 + r && z > -10.4 && z < -4.6) || (Math.abs(x) < 9 + r && z > -27 && z < 0);   // 店、正後方（不要擋到車和電梯）、人行道、進貨區、林間道路不種樹
        for (let i = -21; i <= 21; i++) for (let j = 0; j < 20; j++) {
            const n = i * 53 + j * 131, x = i * 2.7 + dice(n) * 1.9 - 0.95, z = 3 - j * 2.7 + dice(n + 1) * 1.9 - 0.95, r = dice(n + 2), away = Math.hypot(x, z) > far ? 1 : 0; if (dice(n + 3) > (away ? 0.72 : 0.86)) continue;
            const k = r < 0.45 ? 'pine' : r < 0.85 ? 'round' : 'bush'; if (open(x, z, k === 'bush' ? 0.4 : 1)) continue;
            spots[k][away].push([x, z, r * 40, (k === 'pine' ? 0.85 : 0.8) + dice(n + 4) * 0.45, GREEN[Math.floor(dice(n + 5) * GREEN.length)]]);
        }
        const all = Object.entries(spots).flatMap(([k, two]) => two.flatMap((list, i) => list.length ? forest({ pine, round, bush }[k], list, !i).map(o => Object.assign(o, { wild: k !== 'bush' })) : [])); return all;
    }

    /* ── 山：店在山谷裡，前後都是長滿樹的山坡。整片合成兩塊（坡、樹），擋在鏡頭和店中間的那一塊會整棵收起來；收放都在畫面左右兩邊的外面，畫面裡的樹不會變形（擁有者 2026-12-25：左右底端綠綠的閃爍） ── */
    const ridge = { value: new T.Vector2(0, 1) }, HILL = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    HILL.onBeforeCompile = s => { s.uniforms.uSide = ridge; s.vertexShader = 'uniform vec2 uSide;\nattribute vec3 base;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = mix(transformed, base, smoothstep(0.66, 0.78, dot(base.xz, uSide) / max(length(base.xz), 1.0)));'); };
    function hills() {
        const S = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
        const high = (x, z) => { const r = Math.hypot(x, z + 3), a = Math.atan2(x, z), w = (k, p) => 1 - Math.abs(Math.sin(a * k + p)), n = 0.62 * w(6, 0.35) + 0.38 * w(11, 1.1), m = 0.6 * w(5, 1.2) + 0.4 * w(9, 0.2); return (S(40, 72, r) * (3 + 10 * n) + S(84, 114, r) * (2 + 13 * m)) * S(20, 48, Math.abs(z - 2)); };   // 馬路那一條一路留平到天邊
        const build = (pos, nor, col, base) => { const g = new T.BufferGeometry(); [['position', pos], ['normal', nor], ['color', col], ['base', base]].forEach(([k, v]) => g.setAttribute(k, new T.Float32BufferAttribute(v, 3))); const m = new T.Mesh(g, HILL); m.frustumCulled = false; scene.add(m); };
        // 坡
        const pos = [], nor = [], col = [], sink = [], A = 220, R = [38, 46, 54, 62, 70, 78, 86, 94, 104, 116, 128], c = new T.Color(), at = (i, j) => { const a = i / A * PI * 2, x = Math.sin(a) * R[j], z = Math.cos(a) * R[j] - 3; return [x, high(x, z) - 0.3, z]; }, v1 = new T.Vector3();
        const up = (x, z) => { const e = 1.5; return v1.set(high(x - e, z) - high(x + e, z), 2 * e, high(x, z - e) - high(x, z + e)).normalize(); };
        for (let i = 0; i < A; i++) for (let j = 0; j < R.length - 1; j++) for (const [p, q] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const [x, y, z] = at(i + p, j + q), n = up(x, z); pos.push(x, y, z); sink.push(x, -2, z); nor.push(n.x, n.y, n.z); c.set('#a3c795').lerp(new T.Color('#5c8f66'), S(0, 9, y)); col.push(c.r, c.g, c.b); }
        build(pos, nor, col, sink);
        // 樹：遠的樹顏色要跟山靠近，不然整片山會閃。近的多、遠的少，跟前面樹林同一組綠色
        const tp = [], tn = [], tc = [], tb = [], GREEN = ['#5f9a63', '#6ba872', '#4f8a5c', '#7db57c', '#558f5f', '#4a8156'], cone = new T.ConeGeometry(1, 1, 6, 1, true).toNonIndexed(), ball = new T.IcosahedronGeometry(1, 1), put = (g, x, y, z, w, h, stay) => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { tp.push(x + P.getX(i) * w, y + P.getY(i) * h, z + P.getZ(i) * w); v1.set(N.getX(i), N.getY(i) + 1.1, N.getZ(i)).normalize(); tn.push(v1.x, v1.y, v1.z); tc.push(c.r, c.g, c.b); if (stay) tb.push(...tp.slice(-3)); else tb.push(x, -2, z); } };
        for (let i = 0; i < 3000; i++) {
            const a = dice(i * 3) * PI * 2, r = 24 + 92 * Math.sqrt(dice(i * 3 + 1)), x = Math.sin(a) * r, z = Math.cos(a) * r - 3, k = dice(i * 3 + 2), y = high(x, z) - 0.2;
            if ((z < 23.5 && z > -53 && Math.abs(x) < 58) || (Math.abs(z - 2) < 20 && y < 0.6) || Math.hypot(x, z) < (z > 0 ? 47 : 58)) continue;   // 原本的樹林和馬路
            c.set(GREEN[Math.floor(k * 97) % 6]); c.lerp(new T.Color('#5c8f66'), 0.72 * S(34, 70, r)); const s = (0.9 + k * 0.7) * (1 - 0.32 * S(34, 62, r)); if (k < 0.62) { put(cone, x, y + 1.25 * s, z, 1.35 * s, 2.6 * s); put(cone, x, y + 2.75 * s, z, 0.95 * s, 2.3 * s); } else put(ball, x, y + 1.35 * s, z, 1.35 * s, 1.5 * s);
        }
        for (let i = 0; i < 46; i++) {   // 草地上的石頭：山區的感覺
            const x = (i % 2 ? 1 : -1) * (10 + 48 * dice(i * 7 + 900)), z = i % 3 ? -7.6 + 11 * dice(i * 7 + 901) : 23 + 9 * dice(i * 7 + 902), s = 0.22 + 0.5 * dice(i * 7 + 903) ** 2; c.set(['#a9aeb5', '#bfc3c9', '#969ca5'][i % 3]); put(ball, x, 0.05 + s * 0.2, z, s * 1.25, s * 0.75, true);
        }
        build(tp, tn, tc, tb); cone.dispose(); ball.dispose();
    }
    hills();

    /* ── 車流：正面兩條車道，靠右行駛 ── */
    const LANES = [[0, -1, 13.7], [0, 1, 16.9]];   // [0 東西向／1 南北向, 方向, 位置]
    const PAINT = ['#ffffff', '#1d1d1f', '#8e939b', '#d5d9df', '#3a3f48', '#2f4566', '#ffffff', '#7a2f35', '#b9b2a6', '#d5d9df'].map(c => new T.Color(c)); let cars = null;   // 一般的車色；青色和粉紅只留給自己的店
    // 路上的車（擁有者 2026-12-25：不要跟公司車一樣，普通的、各種類型）：轎車、掀背、休旅、廂型、小貨車、巴士、計程車。順序照 street_cars.py
    const TYPE = [0, 0, 1, 1, 2, 2, 3, 4, 5, 6], ONLY = { 4: new T.Color('#3d5a80'), 5: new T.Color('#f1f2f4'), 6: new T.Color('#f0c02e') };
    const MAXCAR = 60;
    function traffic(t) {
        if (!cars) return; let n = 0; const each = cars.kinds.map(() => 0); cars.at.length = 0; const round = Math.floor(t / LAP);
        LANES.forEach(([axis, way, at], l) => { for (let c = round - 1; c <= round + 1; c++) for (let k = 0; k < 3; k++) {
            const seed = c * 97 + l * 13 + k * 5; if (dice(seed) > 0.55 || n >= MAXCAR) continue;
            const s = way * (-18 + 9 * (t - c * LAP - axis * 13 - 0.4 - k * 2.6 - dice(seed + 0.5) * 0.7)); if (Math.abs(s) > 130) continue;   // 開到很遠才收，不然側面看車會突然不見
            obj.position.set(axis ? at : s, 0, axis ? s + 2 : at); obj.rotation.set(0, axis ? -way * PI / 2 : way > 0 ? 0 : PI, 0); obj.scale.setScalar(1); obj.updateMatrix(); const k7 = TYPE[Math.floor(dice(seed + 0.31) * TYPE.length)], g = cars.kinds[k7], i = each[k7]++; g.set(i, obj.matrix); g.color(i, ONLY[k7] || PAINT[Math.floor(dice(seed + 0.7) * PAINT.length)]); cars.at.push([s, at, k7 === 5 ? 3.75 : 2.3]); n++;
        } });
        cars.kinds.forEach((g, i) => g.count(each[i]));
    }
    // 七種車放在同一個模型檔，左右隔 2.8 公尺：照位置拆成七台，各自移到中間
    function split(model) {
        model.updateMatrixWorld(true); return Array.from({ length: 7 }, (_, k) => {
            const out = new T.Group(); model.traverse(o => {
                if (!o.isMesh) return; const src = o.geometry.clone().applyMatrix4(o.matrixWorld), P = src.attributes.position, idx = src.index.array, map = new Map(), ids = [], from = [];
                for (let i = 0; i < idx.length; i += 3) if (Math.round((P.getZ(idx[i]) + P.getZ(idx[i + 1]) + P.getZ(idx[i + 2])) / 8.4) + 3 === k) for (let j = i; j < i + 3; j++) { if (!map.has(idx[j])) { map.set(idx[j], from.length); from.push(idx[j]); } ids.push(map.get(idx[j])); }
                if (!ids.length) return; const g = new T.BufferGeometry(); for (const [n, a] of Object.entries(src.attributes)) { const A = new Float32Array(from.length * a.itemSize); from.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) A[i * a.itemSize + c] = a.getComponent(v, c); }); g.setAttribute(n, new T.BufferAttribute(A, a.itemSize)); }
                g.setIndex(ids); g.translate(0, 0, (3 - k) * 2.8); src.dispose(); out.add(new T.Mesh(g, o.material));
            }); return out;
        });
    }

    /* ── 人 ── */
    const shapes = new Map(), G = (kind, ...a) => { const k = kind + a.join(); if (!shapes.has(k)) shapes.set(k, new T[kind + 'Geometry'](...a)); return shapes.get(k); };
    function person(o) {
        const root = new T.Group(), parts = [], arms = [], legs = [], skin = o.skin || '#f0c8a4', pants = o.pants || '#3a3f4b';
        const part = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); to.add(m); parts.push({ m, geo, color }); return m; };
        const joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
        for (const s of [-1, 1]) {
            const hip = joint(root, 0.11 * s, 0.74, 0), knee = joint(hip, 0, -0.38, 0); legs.push({ hip, knee });
            part(hip, G('Box', 0.17, 0.38, 0.19), pants, 0, -0.19).scale.set(o.skirt ? 1.25 : 1, 1, o.skirt ? 1.4 : 1); part(knee, G('Box', 0.16, 0.3, 0.18), o.skirt || o.shorts ? skin : pants, 0, -0.15).scale.set(o.skirt ? 0.8 : 0.95, 1, o.skirt ? 0.8 : 0.95); part(knee, G('Box', 0.18, 0.07, 0.27), '#24262d', 0, -0.325, 0.04);
        }
        const body = joint(root, 0, 0.74, 0); part(body, G('Box', 0.48, 0.6, 0.3), o.shirt, 0, 0.3).scale.set(o.slim ? 0.9 : 1, 1, o.belly ? 1.25 : 1); if (o.skirt) part(body, G('Box', 0.44, 0.14, 0.3), pants, 0, 0.0).scale.set(1.06, 1, 1.12); if (o.apron) part(body, G('Box', 0.42, 0.66, 0.02), o.apron, 0, 0.18, 0.16);
        for (const s of [-1, 1]) {
            const sh = joint(body, 0.31 * s, 0.55, 0), el = joint(sh, 0, -0.3, 0); sh.rotation.z = 0.08 * s; arms.push({ sh, el });
            part(sh, G('Box', 0.13, 0.3, 0.15), o.shirt, 0, -0.15); part(el, G('Box', 0.12, 0.26, 0.13), o.sleeve || skin, 0, -0.13); part(el, G('Sphere', 0.075, 10, 8), skin, 0, -0.29);
        }
        const head = joint(body, 0, 0.6, 0); part(head, G('Cylinder', 0.07, 0.07, 0.1, 10), skin, 0, 0.04); part(head, G('Sphere', 0.24, 20, 14), skin, 0, 0.29);
        part(head, G('Sphere', 0.255, 20, 14, 0, PI * 2, 0, PI * 0.55), o.hair || '#2a2320', 0, 0.31).rotation.x = o.bald ? -0.85 : -0.3;
        if (o.long) part(head, G('Box', 0.38, 0.36, 0.14), o.hair, 0, 0.12, -0.17);
        for (const s of [-1, 1]) { part(head, G('Sphere', 0.03, 8, 8), '#1a1a1a', 0.085 * s, 0.29, 0.222); part(head, G('Sphere', 0.035, 8, 8), '#f2a0a0', 0.14 * s, 0.22, 0.2).scale.set(1, 0.6, 0.4); }
        // 年紀和樣子：包頭、馬尾、捲髮、短髮、鬍子、眼鏡、帽子、背包、拐杖
        if (o.bun) part(head, G('Sphere', 0.11, 12, 8), o.hair, 0, 0.5, -0.17);
        if (o.tail) part(head, G('Box', 0.11, 0.36, 0.1), o.hair, 0, 0.14, -0.29).rotation.x = 0.2;
        if (o.bob) { part(head, G('Box', 0.46, 0.2, 0.2), o.hair, 0, 0.2, -0.13); }
        if (o.curl) for (const [x, y, z] of [[0, 0.52, 0], [0.17, 0.44, 0.02], [-0.17, 0.44, 0.02], [0.2, 0.28, -0.08], [-0.2, 0.28, -0.08], [0, 0.42, -0.2], [0.1, 0.24, -0.2], [-0.1, 0.24, -0.2]]) part(head, G('Sphere', 0.11, 12, 8), o.hair, x, y, z);
        if (o.beard) part(head, G('Sphere', 0.15, 14, 10), o.hair, 0, 0.16, 0.1).scale.set(1.1, 0.8, 0.85);
        if (o.glasses) { for (const s of [-1, 1]) part(head, G('Torus', 0.052, 0.009, 6, 16), '#1d1d1f', 0.085 * s, 0.29, 0.236); part(head, G('Box', 0.06, 0.012, 0.012), '#1d1d1f', 0, 0.3, 0.245); }
        if (o.cap) { part(head, G('Sphere', 0.255, 20, 14, 0, PI * 2, 0, PI * 0.55), o.cap, 0, 0.33).scale.set(1.04, 0.95, 1.04); part(head, G('Box', 0.28, 0.025, 0.2), o.cap, 0, 0.36, 0.3); }
        if (o.pack) part(body, G('Box', 0.34, 0.4, 0.16), o.pack, 0, 0.34, -0.23);
        if (o.big) head.scale.setScalar(o.big);
        if (o.hat === 'chef') { part(head, G('Cylinder', 0.2, 0.21, 0.2, 20), '#ffffff', 0, 0.58); part(head, G('Sphere', 0.25, 18, 12), '#ffffff', 0, 0.7).scale.y = 0.62; }
        const p = { root, body, head, arms, legs, parts };
        if (o.guest) {   // 客人的東西：提袋、盤子和杯子、雨傘。不用的時候縮到看不見
            const prop = to => { const g = joint(to, 0, 0, 0); g.scale.setScalar(0.0001); return g; };
            p.bag = prop(arms[0].el); part(p.bag, G('Box', 0.3, 0.32, 0.15), '#ffffff', 0, -0.56); part(p.bag, G('Box', 0.026, 0.13, 0.026), '#1d1d1f', -0.07, -0.345); part(p.bag, G('Box', 0.026, 0.13, 0.026), '#1d1d1f', 0.07, -0.345); part(p.bag, G('Box', 0.166, 0.026, 0.026), '#1d1d1f', 0, -0.28);   // 白紙袋、黑提把（擁有者 2026-12-25 指定）
            p.meal = prop(root); part(p.meal, G('Cylinder', 0.17, 0.17, 0.02, 24), '#ffffff', 0, 0.915, 0.66); part(p.meal, G('Box', 0.13, 0.1, 0.09), o.cake, 0, 0.975, 0.66); part(p.meal, G('Cylinder', 0.055, 0.04, 0.09, 16), '#ffffff', 0.27, 0.95, 0.6);
            p.umbrella = prop(root); part(p.umbrella, G('Cylinder', 0.03, 0.66, 0.26, 10), o.umbrella, 0.2, 2.12, 0.12); part(p.umbrella, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0.2, 1.62, 0.12);
        }
        if (o.cane) { p.cane = joint(arms[1].el, 0, -0.29, 0.03); part(p.cane, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0, -0.33).scale.y = 0.68; part(p.cane, G('Box', 0.03, 0.03, 0.14), '#1d1d1f', 0, 0.01, 0.02); }
        return p;
    }
    function crowd(people, to) {   // 把一群人的零件按形狀分批
        const box = new T.Group(), group = new Map(), paper = new T.MeshStandardMaterial({ roughness: 0.8 }); people.forEach(p => { box.add(p.root); p.parts.forEach(q => { if (!group.has(q.geo)) group.set(q.geo, []); group.get(q.geo).push(q); }); });
        const batch = [...group].map(([geo, list]) => { const m = new T.InstancedMesh(geo, paper, list.length); list.forEach((q, i) => m.setColorAt(i, new T.Color(q.color))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); free.push(m); return { m, list }; });
        return { box, group: batch.map(b => b.m), sync() { box.updateMatrixWorld(true); batch.forEach(({ m, list }) => { list.forEach((q, i) => m.setMatrixAt(i, q.m.matrixWorld)); m.instanceMatrix.needsUpdate = true; }); } };
    }

    // 走路的路口。A B＝店前人行道的兩頭，S＝店門口，A2 B2＝對街，E 開頭＝很遠的地方（走到就從別的地方再出現）
    const NODE = { S: [0, 7.4], A: [-7.8, 7.4], B: [7.8, 7.4], A2: [-7.8, 20], B2: [7.8, 20], E1: [-58, 7.4], E2: [58, 7.4], E3: [-58, 20], E4: [58, 20] }, ENDS = 4;
    const LINK = {}; 'S-A S-B A2-B2 A-E1 B-E2 A2-E3 B2-E4 A-A2z B-B2z'.split(' ').forEach(s => { const gate = /z$/.test(s) ? 'z' : '', [a, b] = s.replace(/z$/, '').split('-'); (LINK[a] = LINK[a] || []).push([b, gate]); (LINK[b] = LINK[b] || []).push([a, gate]); });
    const GATE = { z: [11, 14.2] }, SIDE = 0.45;   // 可以開始過馬路的秒數；靠右走的距離
    // 位子：坐的地方、面向、從走道走進去的路
    const SEAT = [...[-0.9, 1.1, 3.1].flatMap(z => { const turn = z < 0 ? [[-2.8, -0.35]] : []; return [{ x: -3.7, z, face: -PI / 2, way: [...turn, [-2.8, z - 0.55], [-3.6, z - 0.5]] }, { x: -5.4, z, face: PI / 2, way: [...turn, [-2.8, z - 0.95], [-4.9, z - 0.95]] }]; })]   /* 最裡面那桌要先繞過櫃台的轉角 */;
    SEAT.forEach(s => { s.who = null; });
    const LINE = [0, 0.95, 1.9, 2.85], queue = []; let clock = 15, wet = 0;
    /* 營業與休息（擁有者 2026-12-25）：休息時沒有人再進店，裡面的客人吃完離開，店員下班，貨車不來；路上照常有人和車 */
    let open = window.cafeOpen(), shut = -1;
    const empty = () => !queue.length && SEAT.every(s => !s.who) && !guests.some(({ root: { position: r } }) => r.z < 5.2 && r.z > -4.2 && Math.abs(r.x) < 6.2);
    function hours(v) { if (v === open) return; open = v; shut = Math.floor((clock + 18) / ROUND); if (!v) guests.forEach(p => p.todo.forEach(s => { if (s.seat) s.time = Math.min(s.time, 4); })); }
    const go = (x, z, fast) => ({ x, z, fast });

    function street(p) {   // 決定下一段路
        const near = LINK[p.at].filter(([n]) => n !== p.from), inside = queue.length + SEAT.filter(s => s.who).length;
        if (open && p.at === 'S' && queue.length < 4 && inside < 8 && !p.done && Math.random() < 0.7) return shop(p);
        if (p.at !== 'S') p.done = false;
        const [n, gate] = near.length ? near.some(([x]) => x === 'S') && Math.random() < 0.55 ? near.find(([x]) => x === 'S') : pick(near) : LINK[p.at][0], [x0, z0] = NODE[p.at], [x1, z1] = NODE[n], d = Math.hypot(x1 - x0, z1 - z0), ox = -(z1 - z0) / d * p.side, oz = (x1 - x0) / d * p.side;
        p.todo.push(go(x0 + ox, z0 + oz)); if (gate) p.todo.push({ gate, face: Math.atan2(x1 - x0, z1 - z0) });
        p.todo.push(go(x1 + ox, z1 + oz, gate)); p.from = p.at; p.at = n;
        if (n[0] === 'E') p.todo.push({ run() { const e = 'E' + (1 + Math.floor(Math.random() * ENDS)); p.at = e; p.from = null; p.root.position.set(NODE[e][0], 0.1, NODE[e][1]); p.carry = false; } });
    }
    function shop(p) {
        const seat = !p.kid && Math.random() < 0.6 ? pick(SEAT.filter(s => !s.who)) : null; if (seat) seat.who = p; queue.push(p);
        p.todo.push(go(SIDE, 6), go(SIDE, 3.2), go(1.5, 0.7), { line: true });
        if (seat) sit(p, seat); else p.todo.push({ run() { p.carry = true; } }, go(-SIDE, 0.3));
        p.todo.push(go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; } });
    }
    function sit(p, seat) { const way = seat.way.map(([x, z]) => go(x, z)); p.todo.push(go(-0.6, 0.45), ...way, { seat, time: 50 + Math.random() * 60 }, { run() { seat.who = null; } }, ...[...way].reverse()); }

    const SHIRT = ['#ffffff', '#1d1d1f', '#8e939b', '#3ccfd3', '#ff7eb3', '#46536b', '#e4e6ea', '#5c6470'], PANTS = ['#3a3f4b', '#1d1d1f', '#5d6a80', '#c9ccd2'], HAIR = ['#2a2320', '#1a1a1c', '#4a352a', '#6e4c35'], SKIN = ['#f0c8a4', '#e8b78f', '#f5d5b8', '#c98f68'], CAKE = ['#d68a3c', '#5a3423', '#efc43f'];
    // 客人（擁有者 2026-12-25：「客人男女各種年齡都有」）：長輩、中年、年輕人、學生、帶小孩的爸媽。size＝身高，speed＝走路快慢；小孩一定跟著大人
    const GRAY = '#c4c6ca', SILVER = '#e9eaec', old = { speed: 0.68, lean: 0.13 }, teen = { size: 0.87, speed: 1.15 };
    const LOOK = [
        { size: 0.99, shirt: '#46536b' }, { size: 0.94, slim: 1, long: true, shirt: '#ffffff', pants: '#ff7eb3', skirt: 1 },
        { ...old, size: 0.93, hair: GRAY, bald: 1, glasses: 1, cane: 1, shirt: '#8e939b', pants: '#3a3f4b' }, { ...old, size: 0.87, slim: 1, hair: SILVER, bun: 1, shirt: '#ff7eb3', pants: '#5d6a80', skirt: 1 },
        { size: 0.93, slim: 1, bob: 1, shirt: '#3ccfd3', pants: '#1d1d1f', kid: { slim: 1, tail: 1, shirt: '#ff7eb3', pants: '#ffffff', skirt: 1, pack: '#3ccfd3' } }, { size: 1, beard: 1, shirt: '#e4e6ea', pants: '#3a3f4b', kid: { cap: '#3ccfd3', shirt: '#ffffff', pants: '#46536b', shorts: 1, pack: '#1d1d1f' } },
        { ...teen, slim: 1, tail: 1, shirt: '#ffffff', pants: '#46536b', skirt: 1, pack: '#ff7eb3' }, { ...teen, size: 0.91, cap: '#1d1d1f', shirt: '#3ccfd3', pants: '#5d6a80', pack: '#1d1d1f' },
        { size: 0.97, belly: 1, glasses: 1, hair: '#55565c', shirt: '#ffffff', pants: '#1d1d1f', speed: 0.9 }, { size: 0.91, belly: 1, curl: 1, hair: '#4a352a', shirt: '#5c6470', pants: '#1d1d1f', speed: 0.88 },
        { ...old, size: 0.89, slim: 1, hair: GRAY, curl: 1, glasses: 1, cane: 1, shirt: '#e4e6ea', pants: '#46536b' }, { ...old, size: 0.95, hair: SILVER, cap: '#46536b', beard: 1, shirt: '#3a3f4b', pants: '#8e939b', speed: 0.76 },
        { size: 0.95, slim: 1, bun: 1, hair: '#1a1a1c', shirt: '#1d1d1f', pants: '#c9ccd2' }, { size: 1.01, shirt: '#1d1d1f', pants: '#5d6a80', glasses: 1 },
        { size: 0.94, slim: 1, long: true, hair: '#6e4c35', glasses: 1, shirt: '#46536b', pants: '#c9ccd2', kid: { bob: 1, slim: 1, shirt: '#3ccfd3', pants: '#1d1d1f', shorts: 1 } }, { size: 0.98, belly: 1, beard: 1, hair: '#2a2320', shirt: '#ff7eb3', pants: '#1d1d1f' }
    ];
    const born = (o, i, e) => {
        const p = person({ hair: HAIR[(i * 5) % 4], skin: SKIN[(i * 7) % 4], pants: PANTS[(i * 3 + 1) % 4], sleeve: i % 3 ? o.shirt : null, ...o, guest: true, cake: CAKE[i % 3], umbrella: ['#1d1d1f', '#3ccfd3', '#ffffff', '#ff7eb3'][i % 4] });
        Object.assign(p, { todo: [], at: e, from: null, side: 0.3 + Math.random() * 0.4, speed: (o.speed || 1) * (0.95 + Math.random() * 0.25), lean: o.lean || 0, beat: Math.random() * 6, yaw: 0, sitting: 0, slow: 1, pace: 0, hold: 0, open: 0, plate: 0 }); p.root.scale.setScalar(o.size); return p;
    };
    const guests = LOOK.flatMap((o, i) => {
        const e = pick(['A', 'B', 'A2', 'B2', 'E1', 'E2', 'E3', 'E4']), p = born(o, i, e); p.root.position.set(NODE[e][0] + (e[0] === 'E' ? Math.random() * -40 * Math.sign(NODE[e][0]) : Math.random() * 4 - 2), 0.1, NODE[e][1]); if (!o.kid) return [p];
        const k = born({ size: i % 2 ? 0.66 : 0.6, big: 1.28, ...o.kid }, i, e); k.parent = p; p.kid = k; k.root.position.copy(p.root.position); return [p, k];
    });
    if (open) [[0, 0], [1, 3], [2, 4]].forEach(([i, s]) => { const p = guests[i], q = SEAT[s]; p.at = 'S'; q.who = p; p.root.position.set(q.x, 0.12, q.z); sit(p, q); p.todo.splice(0, 1 + q.way.length); p.todo.push(go(-0.6, 0.45), go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; } }); });

    const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, ease = (v, to, dt, s = 5) => calm ? to : v + (to - v) * Math.min(1, dt * s);
    function act(p, dt) {
        const r = p.root.position; let s = p.parent ? {} : p.todo[0], face = p.yaw, pace = 0, seat = 0;
        if (p.parent) {   // 小孩：在路上走大人旁邊，進店走大人後面
            const m = p.parent, o = m.root.position, inn = o.z < 6.2 && Math.abs(o.x) < 6.2, b = inn ? 0.62 : 0.12, h = inn ? 0 : 0.52, x = o.x - Math.sin(m.yaw) * b + Math.cos(m.yaw) * h, z = o.z - Math.cos(m.yaw) * b - Math.sin(m.yaw) * h, dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz);
            if (d > 4) { r.x = x; r.z = z; } else if (d > (p.moving ? 0.04 : 0.22)) { const v = Math.min(m.pace + d * 1.6, 2.2), k = Math.min(d, v * dt); r.x += dx / d * k; r.z += dz / d * k; pace = v; p.moving = true; face = m.pace && d < 0.4 ? m.yaw : Math.atan2(dx, dz); } else { p.moving = false; face = m.yaw; }
        } else while (!s || s.run) { if (s) { s.run(); p.todo.shift(); } else street(p); s = p.todo[0]; }
        const walk = (x, z, fast) => {
            const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d < 0.06) return true; let v = fast ? Math.max(1.22, p.speed * 1.3) : p.speed;
            for (const q of guests) if (q !== p && q !== p.kid && !q.sitting) { const ax = q.root.position.x - r.x, az = q.root.position.z - r.z, f = (ax * dx + az * dz) / d; if (f > 0 && f < 0.85 && Math.abs(ax * dz - az * dx) / d < 0.3 && Math.cos(q.yaw - Math.atan2(dx, dz)) > 0.3) v = Math.min(v, q.pace * 0.9); }   // 前面有同方向的人就慢下來
            if (v < 0.05) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 3) v = p.speed; } else p.stuck = 0;   // 卡住太久就直接走
            const m = Math.min(d, v * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); pace = v; return d - m < 0.06;
        };
        if (p.parent) { /* 已經走好了 */ } else if (s.x !== undefined) { if (walk(s.x, s.z, s.fast)) p.todo.shift(); }
        else if (s.gate) { const [a, b] = GATE[s.gate], now = clock % LAP; face = s.face; if (now >= a && now <= b) p.todo.shift(); }
        else if (s.line) { const i = queue.indexOf(p); if (walk(LINE[i], -0.3)) { face = PI; if (!i) { p.pay = (p.pay || 0) + dt; if (p.pay > 6.5) { p.pay = 0; queue.shift(); p.todo.shift(); } } } }
        else if (s.seat) { if (walk(s.seat.x, s.seat.z)) { face = s.seat.face; seat = 1; s.time -= dt; if (s.time <= 0) p.todo.shift(); } }
        p.pace = pace; p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw; p.sitting = seat ? Math.min(1, p.sitting + dt * 3) : Math.max(0, p.sitting - dt * 4);
        // 姿勢
        p.beat += pace * dt * 6.2; const w = pace ? Math.sin(p.beat) : 0, [L, R] = p.legs, [a, b] = p.arms, q = p.sitting;
        L.hip.rotation.x = 0.45 * w * (1 - q) - PI / 2 * q; R.hip.rotation.x = -0.45 * w * (1 - q) - PI / 2 * q; L.knee.rotation.x = Math.max(0, -w) * 0.5 + PI / 2 * q; R.knee.rotation.x = Math.max(0, w) * 0.5 + PI / 2 * q;
        const inShop = r.z < 4.3 && r.z > -4.2 && Math.abs(r.x) < 6.2, onRoad = r.z > 9.5 && r.z < 18.5;
        p.high = ease(p.high ?? 0.1, onRoad ? 0 : inShop ? 0.12 : 0.1, dt, 8); r.y = p.high + Math.abs(w) * 0.025 - 0.13 * q;
        const sheltered = r.z < 5.6 && r.z > -4.2 && Math.abs(r.x) < 6.2; p.hold = ease(p.hold, p.carry ? 1 : 0, dt); p.open = ease(p.open, wet > 0.03 && !sheltered ? 1 : 0, dt, 4); p.plate = ease(p.plate, q > 0.9 ? 1 : 0, dt, 6);
        [[p.bag, p.hold], [p.umbrella, p.open], [p.meal, p.plate]].forEach(([g, v]) => g.scale.setScalar(Math.max(0.0001, v)));
        const bite = q * Math.max(0, Math.sin(p.beat + clock * 0.9)); a.sh.rotation.x = -0.4 * w * (1 - p.hold) - 0.55 * q; a.el.rotation.x = (pace ? -0.25 : 0) * (1 - p.hold) - 0.5 * q;
        b.sh.rotation.x = 0.4 * w * (1 - p.open) - 0.9 * p.open - q * (0.6 + bite * 0.5); b.el.rotation.x = -1.3 * p.open - q * (0.6 + bite * 1.2) - (s.line && !pace ? 0.5 : 0); p.head.rotation.x = q * (0.18 - bite * 0.12) + (s.line && !pace ? 0.15 : 0) - p.lean * 0.7; p.body.rotation.x = p.lean; if (p.cane) p.cane.scale.setScalar(p.open > 0.1 || q > 0.1 ? 0.0001 : 1);
    }

    /* 店員（擁有者 2026-12-25：一樓女生、二樓男生）。一樓櫃台的女生：有客人就先拿蛋糕、再去收銀台；沒客人就煮咖啡、整理蛋糕櫃 */
    const baker = person({ shirt: '#ffffff', sleeve: '#ffffff', apron: '#ff7eb3', pants: '#1d1d1f', hair: '#3a2a22', long: true }); baker.root.scale.setScalar(0.97); baker.root.position.set(1.4, 0.12, -2.05); baker.yaw = 0; baker.beat = 0;
    function serve(dt) {
        baker.root.scale.setScalar(open || !empty() ? 0.97 : 0.0001); const r = baker.root.position, first = queue[0], waiting = first && first.todo[0].line && first.root.position.x < 0.35, [job, x, z] = waiting ? first.pay < 2.8 ? ['cake', 1.7, -2.05] : ['till', -0.3, -2.05] : clock % 18 < 9 ? ['mix', -1.35, -2.72] : ['cake', 2.6, -2.05];
        const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz), move = d > 0.05, m = Math.min(d, 1.5 * dt); if (move) { r.x += dx / d * m; r.z += dz / d * m; baker.beat += dt * 9; }
        baker.yaw = turnTo(baker.yaw, move ? Math.atan2(dx, dz) : job === 'mix' ? PI : 0, Math.min(1, dt * 8)); baker.root.rotation.y = baker.yaw;
        const w = move ? Math.sin(baker.beat) : 0, h = Math.sin(clock * 5), [A, B] = baker.arms, [L, R] = baker.legs; L.hip.rotation.x = 0.4 * w; R.hip.rotation.x = -0.4 * w; r.y = 0.12 + Math.abs(w) * 0.02;
        A.sh.rotation.x = move ? -0.4 * w : -0.75 + (job === 'mix' ? 0 : h * 0.08); B.sh.rotation.x = move ? 0.4 * w : -0.75 + (job === 'mix' ? h * 0.12 : -h * 0.08); A.el.rotation.x = B.el.rotation.x = move ? -0.25 : -0.65; baker.head.rotation.set(move ? 0 : 0.17, move ? 0 : Math.sin(clock) * 0.2, 0);
    }
    /* 照著固定路線工作的店員（二樓的男生）：steps＝[x, z, 停幾秒, 面向, 做什麼]。貓、狗、掃地機器人擁有者 2026-12-25 看過後都刪掉了 */
    function worker(look, size, y, steps) {
        const p = person(look); p.root.scale.setScalar(size); p.root.position.set(steps[0][0], y, steps[0][1]); Object.assign(p, { i: 0, left: steps[0][2] || 0, yaw: steps[0][3] || 0, beat: 0, sitting: 0, job: '' });
        p.work = dt => {
            const r = p.root.position; let s = steps[p.i], face = p.yaw; const dx = s[0] - r.x, dz = s[1] - r.z, d = Math.hypot(dx, dz), move = d > 0.03 && p.sitting < 0.1;
            if (d > 0.03) { if (move) { const m = Math.min(d, 1.05 * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); p.beat += dt * 7.5; } p.job = 'walk'; }
            else { p.job = s[4] || ''; if (s[3] !== undefined) face = s[3]; p.left -= dt; if (p.left <= 0) { p.i = (p.i + 1) % steps.length; p.left = steps[p.i][2] || 0; } }
            const sit = p.job === 'type'; p.sitting = Math.max(0, Math.min(1, p.sitting + (sit ? 3 : -4) * dt)); if (calm && sit) p.sitting = 1;
            p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw;
            const w = move ? Math.sin(p.beat) : 0, h = Math.sin(clock * 5), slow = Math.sin(clock * 0.9), q = p.sitting, [A, B] = p.arms, [L, R] = p.legs; r.y = y + Math.abs(w) * 0.02 - 0.13 * q;
            L.hip.rotation.x = 0.4 * w - PI / 2 * q; R.hip.rotation.x = -0.4 * w - PI / 2 * q; L.knee.rotation.x = R.knee.rotation.x = PI / 2 * q; p.body.rotation.y = 0;
            A.sh.rotation.set(-0.4 * w - (move ? 0 : 0.75) + (p.job === 'type' ? h * 0.03 : 0), 0, -0.08); B.sh.rotation.set(0.4 * w - (move ? 0 : 0.75) - (p.job === 'make' ? h * 0.1 : 0), 0, 0.08); A.el.rotation.x = B.el.rotation.x = move ? -0.25 : -0.6; p.head.rotation.set(move ? 0 : 0.14, move ? 0 : slow * 0.2, 0);
            if (p.job === 'taste') { const eat = Math.max(0, slow); B.sh.rotation.x = -0.6 - eat * 0.5; B.el.rotation.x = -0.6 - eat * 1.2; }
        };
        return p;
    }
    /* ── 進貨：貨車從後面的林間道路開進來、停在房子右後方的卸貨車位，再往前開走，沒有倒車。不停在車庫、逃生門、電梯和側門的正前方（擁有者 2026-12-25：停車庫前面會擋動線） ──
       送貨員（擁有者 2026-12-25）：抱著箱子搭電梯上二樓，放進走廊牆邊的金屬收納櫃，再搭電梯下來離開。秒數從車停好開始算；電梯的門和升降在 scene.js 的 ride()，照 LIFT 的秒數走 */
    const DOCK = { in: 11, stay: 41, out: 11, gap: 14 }, ROUND = DOCK.in + DOCK.stay + DOCK.out + DOCK.gap, LX = 5.1, LIFT = { up: 9.2, down: 26 }, PUT = 19.4;
    const TRIP = [[[1, 8.4], [[7.6, -10.4], [6.4, -9.1], [LX, -9.1], [LX, -7.4]]], [[13.9, 18.6], [[LX, -7.4], [LX, -5.95], [1.92, -5.95], [1.92, -5.52]]], [[20.3, 25], [[1.92, -5.52], [1.92, -5.95], [LX, -5.95], [LX, -7.4]]], [[30.4, 37.8], [[LX, -7.4], [LX, -9.1], [6.4, -9.1], [7.6, -10.4]]]];
    function supply(t) {   // 貨車現在在哪裡
        const k = !open && Math.floor((t + 18) / ROUND) > shut ? ROUND - 1 : calm ? DOCK.in + 5 : (t + 18) % ROUND, a = 1 - Math.min(1, k / DOCK.in), b = Math.max(0, (k - DOCK.in - DOCK.stay) / DOCK.out), x = k > ROUND - DOCK.gap ? 400 : -62 * Math.pow(a, 2.2) - 60 * Math.pow(a, 6) + 62 * Math.pow(b, 2.2) + 60 * Math.pow(b, 6);
        const at = x => { const s = Math.max(0, Math.min(1, (Math.abs(x) - 1.5) / 11)); return -10.4 - 2.2 * s * s * (3 - 2 * s); }; return { x: x + 10.1, z: at(x), turn: -Math.atan2(at(x + 0.1) - at(x - 0.1), 0.2), stay: k - DOCK.in, busy: k > DOCK.in && k < DOCK.in + DOCK.stay, put: k > DOCK.in + PUT };
    }
    const porter = person({ shirt: '#3ccfd3', pants: '#1d1d1f', hair: '#2a2320' }), load = new T.Group(); porter.root.add(load); for (const [g, c, y] of [[G('Box', 0.46, 0.34, 0.36), '#ffffff', 1.12], [G('Box', 0.47, 0.35, 0.07), '#3ccfd3', 1.12], [G('Box', 0.46, 0.34, 0.36), '#ffffff', 1.47], [G('Box', 0.47, 0.35, 0.07), '#ff7eb3', 1.47]]) { const m = new T.Object3D(); m.position.set(0, y, 0.42); load.add(m); porter.parts.push({ m, geo: g, color: c }); }
    const spot = { y: 0.12, low: false, out: true };   // 電梯現在的高度、是不是在看一樓（二樓那段就不畫）
    function haul(t) {
        const s = supply(t), k = s.stay, leg = TRIP.findIndex(([[a, b]]) => k >= a && k < b), show = s.busy && k > TRIP[0][0][0] && k < TRIP[3][0][1]; let x = LX, z = -7.4, dir = k < 20 ? 0 : PI, w = 0;
        if (leg >= 0) {
            const [[a, b], way] = TRIP[leg], len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])); let left = (k - a) / (b - a) * len.reduce((m, n) => m + n), i = 0; while (i < len.length - 1 && left > len[i]) left -= len[i++];
            const [p, q] = [way[i], way[i + 1]], f = Math.min(1, left / len[i]); x = p[0] + (q[0] - p[0]) * f; z = p[1] + (q[1] - p[1]) * f; dir = Math.atan2(q[0] - p[0], q[1] - p[1]); w = calm ? 0 : Math.sin(t * 7.5);
        } else if (k >= TRIP[1][0][1] && k < TRIP[2][0][0]) { [x, z] = [1.92, -5.52]; dir = 0; }
        const inside = Math.abs(x - LX) < 0.9 && z < -6.6 && z > -8.2, upper = k > LIFT.up && k < LIFT.down + 4.4, y = inside ? spot.y + 0.06 : upper ? 4.14 : z > -8.8 ? 0.1 : 0, bend = Math.max(0, 1 - Math.abs(k - PUT) / 0.7), full = k < PUT;
        porter.root.scale.setScalar(show && !(spot.low && y > 0.5) ? 0.97 : 0.0001); load.scale.setScalar(full ? 1 : 0.0001); porter.root.position.set(x, y, z); porter.root.rotation.y = porter.turn = turnTo(porter.turn || dir, dir, 0.15);
        porter.body.rotation.x = bend * 0.35; porter.legs.forEach((l, n) => { l.hip.rotation.x = 0.42 * w * (n ? -1 : 1); l.knee.rotation.x = Math.max(0, n ? w : -w) * 0.5; }); porter.arms.forEach((l, n) => { l.sh.rotation.x = full ? -0.75 : 0.4 * w * (n ? 1 : -1); l.el.rotation.x = full ? -0.75 : -0.25; });
    }

    /* 屋頂的人（擁有者 2026-12-25：開口加蓋子，人要上來會打開）：店員從二樓走逃生梯上屋頂，看一看再走下去。蓋子開多少放在 hatch.open，scene.js 照著掀 */
    const keeper = person({ shirt: '#1d1d1f', apron: '#3ccfd3', pants: '#3a3f4b', hair: '#2a2320', hat: 'chef' }), hatch = { open: 0 }, REST = 9, EVERY = 78;
    const UPWAY = [[-1.35, 4.14, -6.9], [-1.5, 4.14, -7.6], [-2, 4.14, -7.6], [-4.37, 5.79, -7.6], [-4.85, 5.79, -7.6], [-4.85, 5.79, -6.58], [-4.37, 5.79, -6.58], [-2, 7.43, -6.58], [-1.17, 7.43, -6.5], [-1.17, 7.47, -4.85]], PACE = 0.8;
    const MARK = UPWAY.reduce((m, p, i) => (m.push(i ? m[i - 1] + Math.hypot(...p.map((v, j) => v - UPWAY[i - 1][j])) / PACE : 0), m), []), UP = MARK[MARK.length - 1], RAISE = MARK[3] - 1.2;   // 走到一半的平台前就先掀開
    function climb(t, dt) {
        const k = open && !calm ? (t + 11) % EVERY : EVERY, s = k < UP ? k : k < UP + REST ? UP : 2 * UP + REST - k, show = s > 0 && spot.out, back = k > UP + REST, still = s === UP; let i = 0; while (i < MARK.length - 2 && s > MARK[i + 1]) i++;
        const want = s > RAISE ? 1 : 0; hatch.open += Math.max(-dt / 1.8, Math.min(dt / 1.8, want - hatch.open)); keeper.root.scale.setScalar(show ? 0.97 : 0.0001); if (!show) return;
        const p = UPWAY[i], q = UPWAY[i + 1], f = Math.min(1, (s - MARK[i]) / (MARK[i + 1] - MARK[i])), w = still ? 0 : Math.sin(t * 7), dir = Math.atan2(q[0] - p[0], q[2] - p[2]) + (back ? PI : 0) + (still ? Math.sin((k - UP) * 0.7) * 0.7 : 0);
        keeper.root.position.set(...p.map((v, j) => v + (q[j] - v) * f)); keeper.root.rotation.y = keeper.turn = turnTo(keeper.turn || dir, dir, Math.min(1, dt * 7));
        keeper.legs.forEach((l, n) => { l.hip.rotation.x = 0.45 * w * (n ? -1 : 1); l.knee.rotation.x = Math.max(0, n ? w : -w) * 0.6; }); keeper.arms.forEach((l, n) => { l.sh.rotation.x = 0.4 * w * (n ? 1 : -1); l.el.rotation.x = -0.25; });
    }

    /* ── 貓、狗：偶爾沿著人行道走過（擁有者 2026-12-25：路上有時候會有貓跟狗）。四隻腳、照真的貓狗比例，不是人的身體 ── */
    const L4 = [[0, 1], [PI, -1], [PI, 1], [0, -1]];   // 對角的腳一起動
    function pet(o) {
        const root = new T.Group(), parts = [], legs = [], add = (to, geo, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { const m = new T.Object3D(); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; to.add(m); parts.push({ m, geo, color: c }); return m; };
        const joint = (to, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; }, S = G('Sphere', 1, 20, 14), C = G('Cylinder', 1, 0.72, 1, 12), h = o.leg, L = o.long, w = o.wide, body = joint(root, 0, h, 0), a = o.coat, b = o.belly;
        add(body, S, a, 0, w * 0.55, L * 0.2, w * 0.92, w * 1.08, L * 0.36); add(body, S, a, 0, w * 0.6, -L * 0.16, w * 0.88, w * 0.98, L * 0.38); add(body, S, b, 0, w * 0.22, L * 0.12, w * 0.7, w * 0.75, L * 0.36);   // 胸、腰、肚子
        [[1, L * 0.34], [-1, L * 0.34], [1, -L * 0.36], [-1, -L * 0.36]].forEach(([s, z], i) => { const hip = joint(body, s * w * 0.55, w * 0.3, z), len = h + w * 0.3, knee = joint(hip, 0, -len * 0.5, 0); add(hip, S, a, 0, -len * 0.12, 0, w * 0.42, len * 0.36, w * (i > 1 ? 0.62 : 0.46)); add(hip, C, a, 0, -len * 0.32, 0, w * 0.26, len * 0.4, w * 0.27); add(knee, C, o.sock || a, 0, -len * 0.23, 0, w * 0.2, len * 0.46, w * 0.2); add(knee, S, o.sock || a, 0, -len * 0.46, w * 0.1, w * 0.23, w * 0.15, w * 0.32); legs.push({ hip, knee }); });
        const neck = joint(body, 0, w * 0.95, L * 0.44), head = joint(neck, 0, o.neck, o.neck * 0.62), r = o.head; add(neck, S, a, 0, o.neck * 0.3, o.neck * 0.2, w * 0.52, o.neck * 0.95, w * 0.55, 0.55);
        add(head, S, a, 0, 0, 0, r, r * 0.94, r); add(head, S, b, 0, -r * 0.3, r * 0.72 + o.nose * 0.35, r * 0.46, r * 0.36, o.nose); add(head, S, o.tip, 0, -r * 0.14, r * 0.72 + o.nose * 1.28, r * 0.15, r * 0.11, r * 0.11);
        for (const s of [-1, 1]) { add(head, S, '#17171a', s * r * 0.42, r * 0.2, r * 0.84, r * 0.13, r * 0.16, r * 0.1); if (o.cat) add(head, G('Cone', 1, 1, 4), a, s * r * 0.55, r * 1.02, -r * 0.05, r * 0.34, r * 0.72, r * 0.2).rotation.z = -s * 0.22; else add(head, S, o.ear, s * r * 0.92, r * 0.05, -r * 0.1, r * 0.2, r * 0.66, r * 0.4).rotation.z = s * 0.16; }
        if (o.collar) add(neck, G('Torus', 1, 0.16, 8, 24), o.collar, 0, o.neck * 0.3, o.neck * 0.26, w * 0.55, w * 0.55, w * 0.5, PI / 2 + 0.55);
        const tail = []; let to = body; for (let i = 0; i < 5; i++) { const g = joint(to, 0, i ? 0 : w * 0.85, i ? -o.tail : -L * 0.5); add(g, S, i === 4 && o.sock ? o.sock : a, 0, 0, -o.tail * 0.5, o.fur * (1 - i * 0.12), o.fur * (1 - i * 0.12), o.tail * 0.95); tail.push(g); to = g; }
        root.scale.setScalar(0.0001); return Object.assign(o, { root, parts, legs, neck, head, tails: tail, body, x: 0, beat: 0, sit: 0 });
    }
    const pets = [
        pet({ cat: 1, coat: '#e39a4f', belly: '#fbf3e6', sock: '#fbf3e6', tip: '#e58a8a', leg: 0.17, long: 0.42, wide: 0.09, head: 0.088, neck: 0.085, nose: 0.028, tail: 0.085, fur: 0.026, speed: 0.75, z: 6.5, every: 74, from: 6, way: 1, rest: [2.9, 9] }),
        pet({ coat: '#dcb27a', belly: '#f3dfbf', ear: '#b98a52', tip: '#1d1d1f', leg: 0.3, long: 0.72, wide: 0.145, head: 0.125, neck: 0.15, nose: 0.085, tail: 0.08, fur: 0.04, speed: 1.25, z: 21.1, every: 61, from: 22, way: -1, rest: [-1, 6], collar: '#3ccfd3' }),
        pet({ cat: 1, coat: '#3a3b40', belly: '#ffffff', sock: '#ffffff', tip: '#d98a8a', leg: 0.17, long: 0.4, wide: 0.088, head: 0.087, neck: 0.085, nose: 0.026, tail: 0.085, fur: 0.025, speed: 0.7, z: 21.9, every: 97, from: 50, way: 1, rest: [5.4, 8] }),
        pet({ coat: '#ffffff', belly: '#ffffff', ear: '#2a2a2e', tip: '#1d1d1f', leg: 0.2, long: 0.5, wide: 0.115, head: 0.108, neck: 0.11, nose: 0.06, tail: 0.055, fur: 0.03, speed: 1.05, z: 6.55, every: 103, from: 64, way: -1, rest: [-3.1, 5], collar: '#ff7eb3' })
    ];
    const FAR = 30;   // 從多遠走進來；前面有人就停下來讓路
    function roam(dt) {
        pets.forEach(p => {
            const k = (clock + p.from) % p.every; if (!p.on && k < 1 && dt) Object.assign(p, { on: true, x: -p.way * FAR, left: p.rest[1], sit: 0 }); const r = p.root;
            if (calm) { p.on = true; p.x = p.rest[0]; p.sit = 1; } if (!p.on) { r.scale.setScalar(0.0001); return; }
            const block = guests.some(g => { const q = g.root.position, d = (q.x - p.x) * p.way; return d > -0.3 && d < 0.95 && Math.abs(q.z - p.z) < 0.5; }), here = p.left > 0 && (p.rest[0] - p.x) * p.way < 0.05, stop = here || block; if (here) p.left -= dt;
            p.go = ease(p.go || 0, stop ? 0 : 1, dt, 5); p.sit = ease(p.sit, here && p.left > 0.6 ? 1 : 0, dt, 4); p.x += p.way * p.speed * p.go * (1 - p.sit) * dt; if (p.x * p.way > FAR) p.on = false;
            p.beat += p.speed * p.go * dt * (p.cat ? 11 : 8.5); const s = p.sit, amp = 0.5 * p.go * (1 - s);
            r.scale.setScalar(1.12); r.position.set(p.x, 0.1 + Math.abs(Math.sin(p.beat)) * 0.008 * p.go - s * p.leg * 0.1, p.z); r.rotation.y = p.way > 0 ? PI / 2 : -PI / 2;
            p.body.rotation.x = -0.62 * s; p.body.position.y = p.leg - s * p.leg * 0.42;   // 坐下：屁股往下、前腳撐直
            p.legs.forEach((l, i) => { const w = Math.sin(p.beat + L4[i][0]); l.hip.rotation.x = w * amp + (i > 1 ? -0.85 : 0.62) * s; l.knee.rotation.x = Math.max(0, -Math.cos(p.beat + L4[i][0])) * amp * 1.3 + (i > 1 ? 1.45 : 0) * s; });
            p.neck.rotation.x = 0.5 * s; p.head.rotation.set(Math.sin(clock * 1.3) * 0.06 * s, Math.sin(clock * 0.7) * 0.55 * s, 0);
            p.tails.forEach((g, i) => { g.rotation.set(p.cat ? (i ? 0.26 : 0.5) * (1 - s) - 0.05 * s : i ? 0.2 : 0.75, Math.sin(clock * (p.cat ? 2 : 9) - i * 0.5) * (p.cat ? 0.12 + s * 0.2 : i ? 0.05 : 0.45), 0); });
        });
    }
    /* ── 小鳥：白天偶爾一小群飛過去 ── */
    const FLOCK = 5, wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.2, 0.015, 0.05, 0.2, 0.015, 0.05, 0, 0, -0.09, 0.21, 0.015, -0.05, 0.2, 0.015, 0.05, 0.21, 0.015, -0.05, 0.42, 0, -0.07], 3)); wing.computeVertexNormals();
    const feather = new T.MeshStandardMaterial({ color: '#3f4652', roughness: 0.9, side: T.DoubleSide }), birdBody = new T.SphereGeometry(1, 10, 8), tailGeo = new T.ConeGeometry(0.05, 0.16, 4), sky = [[birdBody, FLOCK], [wing, FLOCK * 2], [tailGeo, FLOCK], [birdBody, FLOCK]].map(([g, n]) => { const m = new T.InstancedMesh(g, feather, n); m.frustumCulled = false; m.visible = false; scene.add(m); free.push(m); return m; });
    let daylight = true; const base = new T.Matrix4(), bit = new T.Matrix4(), put = (m, i, x, y, z, rx, ry, rz, a, b, c) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); obj.scale.set(a, b, c); obj.updateMatrix(); m.setMatrixAt(i, bit.multiplyMatrices(base, obj.matrix)); };
    function birds(t) {
        const every = 46, k = t % every, lap = Math.floor(t / every), way = dice(lap) < 0.5 ? 1 : -1, show = !calm && daylight && wet < 0.05 && k < 17 && dice(lap + 0.3) < 0.85; sky.forEach(m => { m.visible = show; }); if (!show) return;
        const z0 = -13 + dice(lap + 0.6) * 14, high = 10.6 + dice(lap + 0.8) * 2;
        for (let i = 0; i < FLOCK; i++) {
            const s = Math.ceil(i / 2), x = way * (-34 + k * 4.1 - s * 0.95 + Math.sin(t * 0.7 + i) * 0.2), z = z0 + (i % 2 ? 1 : -1) * s * 0.8 + Math.sin(k * 0.35) * 2, y = high + Math.sin(t * 0.9 + i * 1.7) * 0.25, beat = t * 11 + i * 1.9, glide = Math.sin(t * 0.8 + i) > 0.55 ? 0.15 : 1, f = Math.sin(beat) * 0.75 * glide + 0.12;
            obj.position.set(x, y, z); obj.rotation.set(0, way * PI / 2 - Math.cos(k * 0.35) * 0.17 * way, 0); obj.scale.setScalar(1.15); obj.updateMatrix(); base.copy(obj.matrix);
            put(sky[0], i, 0, 0, 0, 0, 0, 0, 0.06, 0.058, 0.17); put(sky[3], i, 0, 0.035, 0.17, 0, 0, 0, 0.045, 0.045, 0.055); put(sky[2], i, 0, 0.005, -0.21, PI / 2, 0, 0, 1, 1, 0.35);
            put(sky[1], i * 2, 0.03, 0.02, 0.02, 0, 0, f, 1, 1, 1); put(sky[1], i * 2 + 1, -0.03, 0.02, 0.02, 0, 0, -f, -1, 1, 1);
        }
        sky.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }

    /* ── 路燈（擁有者 2026-12-25：晚上周圍也要有燈光）：黑色細桿、扁的燈頭；地上的光是一片淡淡的圓，真的光源只放三盞，才不會變慢 ── */
    const LAMPS = [[7.75, 5.35, 0], [-7.75, 5.35, 0], ...[-44, -22, 22, 44].map(x => [x, 8.95, 0]), ...[-33, 33].map(x => [x, 19.05, PI]), [-7.05, -8.3, -PI / 2], [7.05, -8.3, PI / 2], [-21, -15.6, 0], [21, -15.6, 0]];
    const pole = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 }), bulb = new T.MeshStandardMaterial({ color: '#f4f4f2', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.4 });
    function lampposts() {
        const g = new T.Group(); [[new T.CylinderGeometry(0.035, 0.055, 4.4, 10), pole, 0, 2.2, 0], [new T.CylinderGeometry(0.12, 0.14, 0.12, 14), pole, 0, 0.1, 0], [new T.BoxGeometry(0.06, 0.05, 0.85), pole, 0, 4.4, 0.38], [new T.BoxGeometry(0.24, 0.07, 0.62), pole, 0, 4.42, 0.95], [new T.BoxGeometry(0.19, 0.03, 0.54), bulb, 0, 4.375, 0.95]].forEach(([geo, m, x, y, z]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); });
        return forest(g, LAMPS.map(([x, z, r]) => [x, z, r, 1]));
    }
    const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const g = halo.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.25, 0.72], [0.55, 0.28], [0.8, 0.07], [1, 0]].forEach(([k, a]) => r.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
    const glow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(halo), color: '#ffcf94', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: true }), POOL = [...LAMPS.map(([x, z, r]) => [x + Math.sin(r) * 0.95, z + Math.cos(r) * 0.95, 8.6, 8.6]), [0, 6.6, 14, 5], [7.4, -9.6, 9, 4.6]];
    const pools = new T.InstancedMesh(new T.PlaneGeometry(1, 1), glow, POOL.length); POOL.forEach(([x, z, w, d], i) => { obj.position.set(x, 0.135 + i * 0.0015, z); obj.rotation.set(-PI / 2, 0, 0); obj.scale.set(w, d, 1); obj.updateMatrix(); pools.setMatrixAt(i, obj.matrix); }); pools.frustumCulled = false; pools.visible = false; scene.add(pools); free.push(pools);
    const real = [[8.5, 3.7, 7.6], [-8.5, 3.7, 7.6], [-0.5, 5.2, -13]].map(p => { const l = new T.PointLight('#ffd9a6', 0, 15, 1.5); l.position.set(...p); scene.add(l); return l; });
    const dusk = n => { bulb.emissiveIntensity = 1.5 * n; glow.opacity = 0.5 * n; pools.visible = n > 0.02; real.forEach(l => { l.intensity = 14 * n; }); daylight = n < 0.6; };   // n＝天有多黑

    const all = crowd([...guests, baker, porter, keeper, ...pets], scene);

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
        vertexShader: 'attribute float end; uniform float time, wind; varying float show; void main(){ vec3 p = position; p.y = mod(p.y - time * 15.0, 16.0); p.x += p.y * wind; show = (abs(p.x) < 6.45 && p.z > -8.4 && p.z < 5.7) ? 0.0 : 1.0; p.y += end * 0.55; p.x += end * 0.55 * wind; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform vec3 tint; uniform float strong; varying float show; void main(){ if (show < 0.99) discard; gl_FragColor = vec4(tint, strong); }' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

    function update(t, dt) { clock = t; guests.forEach(p => act(p, dt)); serve(dt); haul(t); climb(t, dt); door(dt); roam(dt); birds(t); all.sync(); traffic(t); look.time.value = t; }
    for (let i = 0; i < 400; i++) { clock += 0.1; guests.forEach(p => act(p, 0.1)); serve(0.1); }   // 先在背後走 40 秒，一打開就有人在店裡和路上
    return {
        M, HILL, ridge, forest, woods, lampposts, dusk, pets, birds: sky, supply, porter, spot, hatch, LIFT, worker, crowd, update, girl: baker, doors, guests, queue, cars: () => cars, start: clock, LAP,
        garage(model) { const lot = many(model, 1, { paint: 'paint' }); [[1.5, '#ffffff']].forEach(([x, c], i) => { obj.position.set(x, 0.1, -6.5); obj.rotation.set(0, PI / 2, 0); obj.scale.setScalar(1); obj.updateMatrix(); lot.set(i, obj.matrix); lot.color(i, new T.Color(c)); }); },
        drive(model) { const kinds = split(model).map(m => many(m, 24, { paint: 'paint' })); kinds.forEach(g => g.count(0)); cars = { kinds, at: [], batch: kinds.flatMap(g => g.batch) }; traffic(clock); },
        shadows(on) { all.group.forEach(m => { m.castShadow = on; }); doors.forEach(({ g }) => g.children.forEach(m => { m.castShadow = on && m.material !== pane; })); if (cars) cars.batch.forEach(m => { m.castShadow = on; }); free.forEach(m => { if (m.userData.shadow !== undefined) m.castShadow = on && m.userData.shadow; }); },
        weather(amount, wind, night, level) { wet = amount; rain.visible = amount > 0; drop.setDrawRange(0, Math.round(DROPS * Math.min(1, 0.25 + amount) * (level > 1 ? 0.4 : 1)) * 2); look.wind.value = 0.03 + Math.min(wind, 14) * 0.012; look.tint.value.set(night ? '#aab8cc' : '#7f8fa6'); look.strong.value = night ? 0.4 : 0.55; if (calm) look.time.value = 1; },
        hours, closed: () => !open && empty(),
        dispose() { free.forEach(m => m.dispose()); }
    };
};
