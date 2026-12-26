/* 咖啡廳外面的街道、森林和人（擁有者 2026-12-25：正面維持人行道和馬路；左、右、後三側是森林，後方有貨車進貨區）。scene.js 呼叫。
   正面一條東西向的馬路。紅綠燈一輪 LAP 秒：前半車子走、後半行人過馬路，所以不會撞到。
   人：每個人有一串要做的事（todo），做完就決定下一步；走到店門口有機會進去排隊、結帳，外帶提袋子走，或坐下來吃完再走。
   同樣形狀的零件全部一次畫完（InstancedMesh），人和車再多也只多畫幾次。
   店是線上咖啡廳，人物只是動畫；畫面上「沒有實體門市」那塊一定要留著。 */
window.cafeStreet = ({ T, scene, low, calm, small }) => {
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
    [[-320, 320, 4.9, 9.5], [-320, 320, 18.5, 130], [-8.5, 8.5, -11.9, 5.2]].forEach(([x0, x1, z0, z1], i) => {   // 店前人行道、對街、店的四周
        const c = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.075, z1 - z0), M.curb); c.position.set((x0 + x1) / 2, 0.0375 - i * 0.004, (z0 + z1) / 2); c.receiveShadow = true; scene.add(c);
    });
    lay('walk', -320, 320, 5.06, 9.34, 0.094); lay('walk', -320, 320, 18.66, 130, 0.094); lay('walk', -8.34, 8.34, -11.74, 5.06, 0.094); lay('grass', -320, 320, 21.4, 130, 0.106);   // 對街也是山坡草地（擁有者 2026-12-25：周圍是山區）
    // 森林的草地；空出後面的林間道路和進貨區
    [[8.5, 320, -11.5, 4.9], [-320, -8.5, -11.5, 4.9], [-320, -16.2, -13.3, -11.5], [13.9, 320, -13.3, -11.5], [-320, 320, -130, -17.3]].forEach(r => lay('grass', ...r, 0.05));
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) lay('line', s * 7.8 - 1.3, s * 7.8 + 1.3, 10 + k * 0.96, 10.46 + k * 0.96, 0.012);   // 斑馬線
    for (let x = -150; x < 150; x += 3) if (Math.abs(Math.abs(x + 0.7) - 7.8) > 2.2) { const w = 0.05 + Math.max(0, Math.abs(x) - 40) * 0.0012; lay('line', x, x + 1.4, 15.3 - w, 15.3 + w, 0.02); lay('line', x, x + 1.4, 12.1 - w, 12.1 + w, 0.02); }
    for (const z of [-14.8, -12.25]) lay('line', 7.8, 14.2, z, z + 0.09, 0.012); for (const x of [7.8, 14.11]) lay('line', x, x + 0.09, -14.8, -12.16, 0.012);   // 卸貨車位
    for (const z of [-14.8, -12.25]) lay('line', -16, -9.7, z, z + 0.09, 0.012); for (const x of [-16, -9.79]) lay('line', x, x + 0.09, -14.8, -12.16, 0.012);   // 左後方：垃圾車的位置
    for (const x of [-1.36, 1.3, 3.76]) lay('line', x, x + 0.09, -11.4, -5.9, 0.112); lay('line', -1.36, 3.85, -5.99, -5.9, 0.112); for (let k = 0; k < 11; k++) lay('line', 3.98, 4.66, -11.3 + k * 0.56, -11.02 + k * 0.56, 0.112);   // 車庫裡兩個車位：每格寬 2.7、深 5.5 公尺（建築技術規則第 60 條）；車尾後面是走道，側門出來沿牆邊的斑馬線可以直接走到外面，車不會停到（擁有者 2026-12-26）
    for (let k = 0; k < 5; k++) lay('line', 4.9 + k * 0.52, 5.18 + k * 0.52, -13.0, -11.94, 0.012);   // 電梯到卸貨車位：給人走的斑馬線
    for (const z of [-13, -12.03]) lay('line', -3.25, -1.8, z, z + 0.09, 0.012); for (const x of [-3.25, -1.89]) lay('line', x, x + 0.09, -13, -11.94, 0.012); for (let k = 0; k < 3; k++) lay('line', -2.95 + k * 0.4, -2.85 + k * 0.4, -12.91, -12.03, 0.012);   // 逃生門前面禁止停車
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
        const open = (x, z, r) => z > 3.9 - r || (Math.abs(x) < 8.8 + r && z > -12.3) || (z < -11.7 + r && z > -17.7 - r) || (Math.abs(x) < 14.9 + r && z > -13.5 && z < -4.6) || (Math.abs(x) < 9.9 + r && z > -29 && z < 0);   // 店、正後方（不要擋到車和電梯）、人行道、進貨區、林間道路不種樹
        for (let i = -21; i <= 21; i++) for (let j = 0; j < 20; j++) {
            const n = i * 53 + j * 131, x = i * 2.7 + dice(n) * 1.9 - 0.95, z = 3 - j * 2.7 + dice(n + 1) * 1.9 - 0.95, r = dice(n + 2), away = Math.hypot(x, z) > far ? 1 : 0; if (dice(n + 3) > (away ? 0.72 : 0.86)) continue;
            const k = r < 0.45 ? 'pine' : r < 0.85 ? 'round' : 'bush'; if (open(x, z, k === 'bush' ? 0.4 : 1)) continue;
            spots[k][away].push([x, z, r * 40, (k === 'pine' ? 0.85 : 0.8) + dice(n + 4) * 0.45, GREEN[Math.floor(dice(n + 5) * GREEN.length)]]);
        }
        const all = Object.entries(spots).flatMap(([k, two]) => two.flatMap((list, i) => list.length ? forest({ pine, round, bush }[k], list, !i).map(o => Object.assign(o, { wild: k !== 'bush' })) : [])); return all;
    }

    /* ── 山：店在山谷裡，前後都是長滿樹的山坡。整片合成兩塊（坡、樹），擋在鏡頭和店中間的那一塊會整棵收起來；收放都在畫面左右兩邊的外面，畫面裡的樹不會變形（擁有者 2026-12-25：左右底端綠綠的閃爍） ── */
    const PASS = { end: 150, z: x => -112 - 7.5 * Math.sin(x / 11.5) - 2.5 * Math.sin(x / 5.3 + 1) - x * x * 0.0009, y: x => 13.5 + 3.4 * Math.sin(x / 27 + 0.6) };   // 店後面山腰上的彎路：z 位置、y 高度都照 x 算
    PASS.lean = x => (PASS.z(x + 0.2) - PASS.z(x - 0.2)) / 0.4; PASS.rise = x => (PASS.y(x + 0.2) - PASS.y(x - 0.2)) / 0.4;
    const ridge = { value: new T.Vector2(0, 1) }, HILL = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    HILL.onBeforeCompile = s => { s.uniforms.uSide = ridge; s.vertexShader = 'uniform vec2 uSide;\nattribute vec3 base;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = mix(transformed, base, smoothstep(0.25, 0.4, dot(base.xz, uSide) / max(length(base.xz), 1.0)));'); };
    const close = [];   // 店附近的山：看全景時換成 mountain.js 的大山區
    function hills() {
        const S = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
        const wild = (x, z) => { const r = Math.hypot(x, z + 3), a = Math.atan2(x, z), w = (k, p) => 1 - Math.abs(Math.sin(a * k + p)), n = 0.62 * w(6, 0.35) + 0.38 * w(11, 1.1), m = 0.6 * w(5, 1.2) + 0.4 * w(9, 0.2); return (S(40, 72, r) * (3 + 10 * n) + S(84, 114, r) * (4 + 14 * m) + S(108, 185, r) * (14 + 34 * m)) * S(20, 48, Math.abs(z - 2)); };   // 馬路那一條一路留平到天邊
        const high = (x, z) => { const h = wild(x, z), d = Math.abs(z - PASS.z(x)) / Math.hypot(1, PASS.lean(x)); return z > -30 || d > 11 ? h : PASS.y(x) - 0.25 + (h - PASS.y(x) + 0.25) * S(4.2, 11, d); };   // 山路那一條把山坡整平
        const build = (pos, nor, col, base) => { const g = new T.BufferGeometry(); [['position', pos], ['normal', nor], ['color', col], ['base', base]].forEach(([k, v]) => g.setAttribute(k, new T.Float32BufferAttribute(v, 3))); const m = new T.Mesh(g, HILL); m.frustumCulled = false; scene.add(m); close.push(m); };
        // 坡
        const pos = [], nor = [], col = [], sink = [], A = 220, R = [38, 42, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 86, 90, 95, 101, 107, 113, 120, 127, 134, 142, 150, 159, 169, 180, 192, 206], c = new T.Color(), at = (i, j) => { const a = i / A * PI * 2, x = Math.sin(a) * R[j], z = Math.cos(a) * R[j] - 3; return [x, high(x, z) - 0.3, z]; }, v1 = new T.Vector3();
        const up = (x, z) => { const e = 1.5; return v1.set(high(x - e, z) - high(x + e, z), 2 * e, high(x, z - e) - high(x, z + e)).normalize(); };
        for (let i = 0; i < A; i++) for (let j = 0; j < R.length - 1; j++) for (const [p, q] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const [x, y, z] = at(i + p, j + q), n = up(x, z); pos.push(x, y, z); sink.push(x, -2, z); nor.push(n.x, n.y, n.z); c.set('#a3c795').lerp(new T.Color('#5c8f66'), S(0, 9, y)); col.push(c.r, c.g, c.b); }
        build(pos, nor, col, sink);
        // 樹：遠的樹顏色要跟山靠近，不然整片山會閃。近的多、遠的少，跟前面樹林同一組綠色
        const tp = [], tn = [], tc = [], tb = [], GREEN = ['#5f9a63', '#6ba872', '#4f8a5c', '#7db57c', '#558f5f', '#4a8156'], cone = new T.ConeGeometry(1, 1, 6, 1, true).toNonIndexed(), ball = new T.IcosahedronGeometry(1, 1), put = (g, x, y, z, w, h, stay) => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { tp.push(x + P.getX(i) * w, y + P.getY(i) * h, z + P.getZ(i) * w); v1.set(N.getX(i), N.getY(i) + 1.1, N.getZ(i)).normalize(); tn.push(v1.x, v1.y, v1.z); tc.push(c.r, c.g, c.b); if (stay) tb.push(...tp.slice(-3)); else tb.push(x, -2, z); } };
        for (let i = 0; i < 7600; i++) {
            const a = dice(i * 3) * PI * 2, r = 24 + 172 * Math.pow(dice(i * 3 + 1), 0.62), x = Math.sin(a) * r, z = Math.cos(a) * r - 3, k = dice(i * 3 + 2), y = high(x, z) - 0.2;
            if ((z < 23.5 && z > -53 && Math.abs(x) < 58) || (Math.abs(z - 2) < 20 && y < 0.6) || Math.hypot(x, z) < (z > 0 ? 47 : 58) || (z < -30 && Math.abs(z - PASS.z(x)) < 6.5 * Math.hypot(1, PASS.lean(x)))) continue;   // 原本的樹林和馬路
            c.set(GREEN[Math.floor(k * 97) % 6]); c.lerp(new T.Color('#5c8f66'), 0.72 * S(34, 70, r)); const s = (0.9 + k * 0.7) * (1 - 0.32 * S(34, 62, r)); if (k < 0.62) { put(cone, x, y + 1.25 * s, z, 1.35 * s, 2.6 * s); put(cone, x, y + 2.75 * s, z, 0.95 * s, 2.3 * s); } else put(ball, x, y + 1.35 * s, z, 1.35 * s, 1.5 * s);
        }
        for (let i = 0; i < 46; i++) {   // 草地上的石頭：山區的感覺
            const x = (i % 2 ? 1 : -1) * (10 + 48 * dice(i * 7 + 900)), z = i % 3 ? -7.6 + 11 * dice(i * 7 + 901) : 23 + 9 * dice(i * 7 + 902), s = 0.22 + 0.5 * dice(i * 7 + 903) ** 2; c.set(['#a9aeb5', '#bfc3c9', '#969ca5'][i % 3]); put(ball, x, 0.05 + s * 0.2, z, s * 1.25, s * 0.75, true);
        }
        build(tp, tn, tc, tb); cone.dispose(); ball.dispose();
        // 山路（擁有者 2026-12-25：全景周圍要有山路）：柏油、白邊線、中間虛線、靠山谷那邊的護欄；兩側往下包住，不會露出空隙
        const rp = [], rn = [], rc = [], rb = [], P = (x, o, y) => { const l = PASS.lean(x), h = Math.hypot(1, l); return [x - l / h * o, PASS.y(x) + y, PASS.z(x) + o / h]; };
        const strip = (x0, x1, a, ya, b, yb, k, n) => { c.set(k); const q = [P(x0, a, ya), P(x0, b, yb), P(x1, a, ya), P(x1, b, yb)]; for (const i of [0, 1, 2, 2, 1, 3]) { rp.push(...q[i]); rn.push(...n); rc.push(c.r, c.g, c.b); rb.push(q[i][0], -2, q[i][2]); } };
        for (let x = -PASS.end; x < PASS.end; x += 1.2) {
            const e = x + 1.2, U = [0, 1, 0]; strip(x, e, -3.3, 0, 3.3, 0, '#6d727b', U); strip(x, e, 3.3, 0, 3.7, -2.4, '#9aa0a8', [0, 0.4, 0.9]); strip(x, e, -3.7, -2.4, -3.3, 0, '#9aa0a8', [0, 0.4, 0.9]);
            for (const s of [-1, 1]) strip(x, e, s * 2.95 - 0.09, 0.05, s * 2.95 + 0.09, 0.05, '#ffffff', U); if (Math.round(x / 1.2) % 4 < 2 && Math.round(x / 1.2) % 4 > -3) strip(x, e, -0.09, 0.05, 0.09, 0.05, '#ffffff', U);
            strip(x, e, 3.3, 0.42, 3.32, 0.8, '#ffffff', [0, 0.5, 0.86]); strip(x, e, 3.24, 0.8, 3.34, 0.8, '#ffffff', U);
        }
        build(rp, rn, rc, rb);
    }
    hills();

    /* ── 車流：正面兩條車道，靠右行駛 ── */
    const LANES = [[0, -1, 13.7], [0, 1, 16.9]];   // [0 東西向／1 南北向, 方向, 位置]
    const PAINT = ['#ffffff', '#1d1d1f', '#8e939b', '#d5d9df', '#3a3f48', '#2f4566', '#ffffff', '#7a2f35', '#b9b2a6', '#d5d9df'].map(c => new T.Color(c)); let cars = null;   // 一般的車色；青色和粉紅只留給自己的店
    // 路上的車（擁有者 2026-12-25：不要跟公司車一樣，普通的、各種類型）：轎車、掀背、休旅、廂型、小貨車、巴士、計程車。順序照 street_cars.py。廂型、小貨車、巴士太高，從正面看會遮到店，所以不放（擁有者 2026-12-26：只要看得到房子就不能被擋）
    const TYPE = [0, 0, 1, 1, 2, 2], ONLY = { 4: new T.Color('#3d5a80'), 5: new T.Color('#f1f2f4'), 6: new T.Color('#f0c02e') };
    const MAXCAR = 60;
    /* 各時段的人潮和車流（擁有者 2026-12-26：依照現實判斷）。0～23 點，最忙的時候＝100。
       尖峰照台北市政府交通調查：平日 7～9、17～19 點，假日 10～12、16～18 點；雨天行人少約 15%（國外實測）、車少約 9%。
       逐小時的完整數字沒有公開資料，尖峰以外是照這些尖峰和一般作息推估的 */
    const BUSY = {
        car: [[10, 6, 4, 4, 7, 20, 50, 90, 100, 76, 60, 58, 62, 60, 58, 62, 76, 97, 100, 76, 56, 44, 32, 19], [15, 10, 6, 5, 5, 9, 18, 32, 52, 72, 92, 96, 84, 78, 80, 86, 97, 100, 86, 70, 58, 48, 36, 24]],
        walk: [[3, 2, 1, 1, 2, 9, 34, 82, 90, 48, 38, 48, 86, 66, 40, 44, 60, 86, 94, 72, 56, 38, 20, 9], [5, 3, 2, 1, 1, 5, 14, 24, 40, 58, 76, 86, 88, 84, 88, 94, 98, 95, 82, 68, 52, 36, 22, 11]],
        shop: [[0, 0, 0, 0, 0, 0, 0, 0, 30, 45, 48, 50, 76, 82, 72, 84, 74, 56, 58, 64, 50, 26, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 30, 46, 68, 78, 80, 90, 100, 100, 92, 74, 64, 66, 54, 28, 0, 0]]
    };
    let gloom = 0;
    function busy(kind) { const n = new Date(window.cafeSky().now + 288e5), h = (n.getUTCHours() + n.getUTCMinutes() / 60 + 23.5) % 24, i = Math.floor(h), l = BUSY[kind][n.getUTCDay() % 6 ? 0 : 1], v = l[i] + (l[(i + 1) % 24] - l[i]) * (h - i); return v / 100 * (1 - Math.min(1, wet) * (kind === 'car' ? 0.09 : 0.15)); }
    const flow = new Map(), rate = c => { if (!flow.has(c)) { const h = new Date(window.cafeSky().now + 288e5).getUTCHours(); flow.set(c, [busy('car') * 0.92, h > 21 || h < 6 ? 0.4 : 0.14]); flow.forEach((_, k) => { if (Math.abs(k - c) > 3) flow.delete(k); }); } return flow.get(c); };   // 每一輪綠燈有多少車、多少計程車（深夜計程車多），決定了就不變，車才不會開到一半不見
    function traffic(t) {
        if (!cars) return; if (alps.on) { cars.at.length = 0; cars.kinds.forEach(g => g.count(0)); return; } let n = 0;   // 全景只有追逐的那兩台
        const each = cars.kinds.map(() => 0); cars.at.length = 0; const round = Math.floor(t / LAP);
        LANES.forEach(([axis, way, at], l) => { const far = 130, more = 1; for (let c = round - more; c <= round + more; c++) for (let k = 0; k < 4; k++) {
            const seed = c * 97 + l * 13 + k * 5, [many, cab] = rate(c); if (dice(seed) > many || n >= MAXCAR) continue;
            const s = way * (-18 + 9 * (t - c * LAP - axis * 13 - 0.4 - k * 2.6 - dice(seed + 0.5) * 0.7)); if (Math.abs(s) > far) continue;   // 開到很遠才收，不然側面看車會突然不見
            obj.position.set(axis ? at : s, 0, axis ? s + 2 : at); obj.rotation.set(0, axis ? -way * PI / 2 : way > 0 ? 0 : PI, 0); obj.scale.setScalar(1); obj.updateMatrix(); const k7 = dice(seed + 0.93) < cab ? 6 : TYPE[Math.floor(dice(seed + 0.31) * TYPE.length)], g = cars.kinds[k7], i = each[k7]++; g.set(i, obj.matrix); g.color(i, ONLY[k7] || PAINT[Math.floor(dice(seed + 0.7) * PAINT.length)]); cars.at.push([s, at, k7 === 5 ? 3.75 : 2.3]); n++;
        } });
        cars.kinds.forEach((g, i) => g.count(each[i]));
    }
    /* 山路上的車（擁有者 2026-12-25：到了晚上會有人在這邊飆車）：晚上兩組、每組兩台一前一後追著跑，過彎車尾甩出去；白天只有一台慢慢開。用路上一般的車，不是店裡的車 */
    let racers = null; const beam = [], sprint = [0, 0];
    const turf = new T.Color(), meadow = new T.Color();   // 全景時谷底草地的顏色跟著大山區，離開再換回來
    const LOT = [[1, 0, 0, 27], [-1, 0, 0, 27], [0, 0, 1, 19], [0, 0, -1, 9.4]].map(([x, y, z, d]) => new T.Plane(new T.Vector3(x, y, z), d));   // 全景只留店的那塊地，平常的大馬路換成山路
    const torch = [];   // 山路的路燈：只有看全景時才畫
    function race(t, dt) {
        const all = ridge.value.lengthSq() < 0.5; if (all !== alps.on) { alps.show(all); close.forEach(m => { m.visible = !all; }); rain.scale.setScalar(all ? 14 : 1); Object.values(M).forEach(m => { m.clippingPlanes = all ? LOT : null; m.needsUpdate = true; }); glow.clippingPlanes = all ? LOT : null; glow.needsUpdate = true; look.hole.value = all ? 0 : 1; if (!all) M.grass.color.copy(meadow); } if (all) { if (!M.grass.color.equals(turf)) meadow.copy(M.grass.color); turf.set('#6a9f6c').multiply(HILL.color).multiplyScalar(1 + 2.4 * gloom); M.grass.color.copy(turf); torch.forEach(m => { m.visible = false; }); torchAura.visible = false; alps.run(t, !daylight, HILL.color, gloom, busy('car')); if (racers) { racers.concat(trips).forEach(g => g.count(0)); beam.forEach(b => { b.visible = false; }); } return; } if (!racers) return; glint(); if (!daylight) trips.forEach(g => g.count(0)); else { racers.forEach(g => g.count(0)); beam.forEach(b => { b.visible = false; }); return stroll(t); } let n = 0; const night = !daylight, spec = [[0, 25, 0], [0, 25, 1]];   // 只有兩台在追（擁有者 2026-12-26：不要有其他的車，很危險）

        spec.forEach(([team, speed, rank], i) => {
            const lap = 2 * PASS.end + 24, way = team ? -1 : 1, s = ((t * speed + team * 120 - rank * (7.5 + 2.5 * Math.sin(t * 0.7 + team))) % lap + lap) % lap, x = way * (s - PASS.end); if (Math.abs(x) > PASS.end - 3) return hideBeam(i);
            const away = ridge.value.lengthSq() < 0.5 || (x * ridge.value.x + PASS.z(x) * ridge.value.y) / Math.hypot(x, PASS.z(x)) < 0.62; if (!away) return hideBeam(i);
            const l = PASS.lean(x), h = Math.hypot(1, l), bend = (PASS.lean(x + 2) - PASS.lean(x - 2)) / 4, side = (way > 0 ? 1.5 : -1.5) - Math.max(-0.9, Math.min(0.9, bend * 9)), slide = Math.max(-0.5, Math.min(0.5, bend * 5)) * way;
            obj.position.set(x - l / h * side, PASS.y(x) + 0.03, PASS.z(x) + side / h); obj.rotation.set(0, -Math.atan2(l * way, way) - slide, Math.atan(PASS.rise(x) / h) * way, 'YZX'); obj.scale.setScalar(1.12); obj.updateMatrix(); const g = racers[i % 2]; g.set(i >> 1, obj.matrix); n = Math.max(n, i + 1);
            const b = beam[i]; b.visible = night; b.position.copy(obj.position); b.rotation.copy(obj.rotation); obj.rotation.order = 'XYZ';
        });
        racers.forEach((g, k) => g.count(n > k ? (n > k + 2 ? 2 : 1) : 0));
    }
    /* 白天的山路（擁有者 2026-12-26：飆車只有晚上，白天是一般車流）：各種車慢慢開，台數跟著這個時段的車流 */
    let trips = null;
    function stroll(t) {
        const each = trips.map(() => 0), many = Math.round(9 * busy('car')), lap = 2 * PASS.end + 24;
        for (let i = 0; i < many; i++) {
            const way = i % 2 ? -1 : 1, s = ((t * 11 + (i >> 1) * lap / 5 + dice(i + 0.4) * 24 + (i % 2) * 33) % lap + lap) % lap, x = way * (s - PASS.end); if (Math.abs(x) > PASS.end - 3 || (x * ridge.value.x + PASS.z(x) * ridge.value.y) / Math.hypot(x, PASS.z(x)) >= 0.62) continue;
            const l = PASS.lean(x), h = Math.hypot(1, l), side = way * 1.7, k = TYPE[(i * 5 + 1) % TYPE.length], g = trips[k], j = each[k]++;
            obj.position.set(x - l / h * side, PASS.y(x) + 0.03, PASS.z(x) + side / h); obj.rotation.set(0, -Math.atan2(l * way, way), Math.atan(PASS.rise(x) / h) * way, 'YZX'); obj.scale.setScalar(1.05); obj.updateMatrix(); obj.rotation.order = 'XYZ'; g.set(j, obj.matrix); g.color(j, PAINT[(i * 3) % PAINT.length]);
        }
        trips.forEach((g, k) => g.count(each[k]));
    }
    const hideBeam = i => { if (beam[i]) beam[i].visible = false; obj.position.set(0, -50, 0); obj.rotation.set(0, 0, 0, 'XYZ'); obj.scale.setScalar(0.0001); obj.updateMatrix(); racers[i % 2].set(i >> 1, obj.matrix); };
    // 車燈：地上一片往前照的光、車頭兩點白、車尾兩點紅（nose＝車頭離中心多遠）
    const dots = {}, dot = c => dots[c] = dots[c] || new T.MeshBasicMaterial({ color: c, fog: false });
    function lights(nose, wide, y, size = 0.09) {
        const g = new T.Group(), ground = new T.Mesh(new T.PlaneGeometry(9, 4.4), glow.clone()); ground.material.opacity = 0.75; ground.rotation.x = -PI / 2; ground.position.set(nose + 3.9, 0.16, 0); g.add(ground); free.push(ground.geometry, ground.material);
        for (const s of [-1, 1]) for (const [x, c] of [[nose, '#fff6e0'], [-nose, '#ff3b3b']]) { const m = new T.Mesh(G('Sphere', 1, 10, 8), dot(c)); m.scale.set(size * 0.5, size, size * 1.9); m.position.set(x, y, s * wide); g.add(m); }
        g.visible = false; scene.add(g); return g;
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
        if (o.case) { root.userData.case = joint(arms[1].el, 0, 0, 0); part(root.userData.case, G('Box', 0.09, 0.26, 0.36), o.case, 0, -0.5, 0.02); part(root.userData.case, G('Box', 0.03, 0.09, 0.14), o.case, 0, -0.34, 0.02); }   // 上班族的公事包
        if (o.pack) part(body, G('Box', 0.34, 0.4, 0.16), o.pack, 0, 0.34, -0.23);
        if (o.big) head.scale.setScalar(o.big);
        if (o.hat === 'chef') { part(head, G('Cylinder', 0.2, 0.21, 0.2, 20), '#ffffff', 0, 0.58); part(head, G('Sphere', 0.25, 18, 12), '#ffffff', 0, 0.7).scale.y = 0.62; }
        const p = { root, body, head, arms, legs, parts };
        if (o.guest) {   // 客人的東西：提袋、盤子和杯子、雨傘。不用的時候縮到看不見
            const prop = to => { const g = joint(to, 0, 0, 0); g.scale.setScalar(0.0001); return g; };
            p.bag = prop(arms[0].el); part(p.bag, G('Box', 0.3, 0.32, 0.15), '#ffffff', 0, -0.56); part(p.bag, label, '#ffffff', 0, -0.56, 0.0765); part(p.bag, label, '#ffffff', 0, -0.56, -0.0765).rotation.y = PI;  part(p.bag, G('Box', 0.026, 0.13, 0.026), '#1d1d1f', -0.07, -0.345); part(p.bag, G('Box', 0.026, 0.13, 0.026), '#1d1d1f', 0.07, -0.345); part(p.bag, G('Box', 0.166, 0.026, 0.026), '#1d1d1f', 0, -0.28);   // 白紙袋、黑提把（擁有者 2026-12-25 指定）
            p.meal = prop(root); part(p.meal, G('Cylinder', 0.17, 0.17, 0.02, 24), '#ffffff', 0, 0.915, 0.66); part(p.meal, G('Box', 0.13, 0.1, 0.09), o.cake, 0, 0.975, 0.66); part(p.meal, G('Cylinder', 0.055, 0.04, 0.09, 16), '#ffffff', 0.27, 0.95, 0.6);
            if (!o.big) {   // 坐著時用的手機、筆電、書（擁有者 2026-12-26：吃東西時有時用手機、筆電、看書、聊天）
                const box = G('Box', 1, 1, 1), flat = (to, c, w, h, d, x, y, z, rx = 0) => { const m = part(to, box, c, x, y, z); m.scale.set(w, h, d); m.rotation.x = rx; return m; };
                p.phone = prop(arms[1].el); flat(p.phone, '#1d1d1f', 0.085, 0.16, 0.014, -0.02, -0.36, 0.05, -0.9); flat(p.phone, '#d8f3f5', 0.072, 0.14, 0.004, -0.02, -0.352, 0.041, -0.9);
                p.laptop = prop(root); flat(p.laptop, '#c9ccd2', 0.32, 0.014, 0.22, 0, 0.915, 0.6); flat(p.laptop, '#1d1d1f', 0.27, 0.004, 0.1, 0, 0.924, 0.62); flat(p.laptop, '#c9ccd2', 0.32, 0.21, 0.012, 0, 1.018, 0.735, 0.26); flat(p.laptop, '#eef4f6', 0.3, 0.19, 0.004, 0, 1.018, 0.727, 0.26);
                p.book = prop(root); for (const s of [-1, 1]) { const g = joint(p.book, 0, 1.1, 0.44); g.rotation.set(-0.75, 0, s * 0.16); flat(g, ['#3ccfd3', '#ff7eb3', '#46536b'][legs.length + (o.size * 100 | 0) & 1 ? 0 : o.slim ? 1 : 2], 0.135, 0.012, 0.2, s * 0.07, -0.01, 0); flat(g, '#ffffff', 0.125, 0.014, 0.185, s * 0.068, 0.004, 0); }
            }
            p.umbrella = prop(root); part(p.umbrella, G('Cylinder', 0.03, 0.66, 0.26, 10), o.umbrella, 0.2, 2.12, 0.12); part(p.umbrella, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0.2, 1.62, 0.12);
        }
        if (o.cane) { p.cane = joint(arms[1].el, 0, -0.29, 0.03); part(p.cane, G('Cylinder', 0.014, 0.014, 1, 6), '#1d1d1f', 0, -0.33).scale.y = 0.68; part(p.cane, G('Box', 0.03, 0.03, 0.14), '#1d1d1f', 0, 0.01, 0.02); }
        return p;
    }
    // 手提袋正反面印的標誌和品牌名（擁有者 2026-12-25 要的）：白底黑字，跟網站左上角同一個標誌
    const print = document.createElement('canvas'); print.width = 240; print.height = 256; const printed = new T.CanvasTexture(print); printed.colorSpace = T.SRGBColorSpace; printed.anisotropy = 8;
    { const c = print.getContext('2d'), draw = pic => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 240, 256); if (pic) c.drawImage(pic, 52, 28, 136, 136); c.fillStyle = '#1D1D1F'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 40px "League Spartan",sans-serif'; c.fillText('Project.CD', 120, 212); printed.needsUpdate = true; }; draw(); const pic = new Image(); pic.onload = () => draw(pic); pic.src = 'images/unicorn-logo-256.png'; }
    const logo = new T.MeshStandardMaterial({ map: printed, roughness: 0.8 }), label = new T.PlaneGeometry(0.29, 0.309), INK = new Map([[label, logo]]); free.push(label, logo, printed);
    function crowd(people, to) {   // 把一群人的零件按形狀分批
        const box = new T.Group(), group = new Map(), paper = new T.MeshStandardMaterial({ roughness: 0.8 }); people.forEach(p => { box.add(p.root); p.parts.forEach(q => { if (!group.has(q.geo)) group.set(q.geo, []); group.get(q.geo).push(q); }); });
        const batch = [...group].map(([geo, list]) => { const m = new T.InstancedMesh(geo, INK.get(geo) || paper, list.length); list.forEach((q, i) => m.setColorAt(i, new T.Color(q.color))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); free.push(m); return { m, list }; });
        return { box, group: batch.map(b => b.m), sync() { box.updateMatrixWorld(true); batch.forEach(({ m, list }) => { list.forEach((q, i) => m.setMatrixAt(i, q.m.matrixWorld)); m.instanceMatrix.needsUpdate = true; }); }, tint() { const c = new T.Color(); batch.forEach(({ m, list }) => { list.forEach((q, i) => m.setColorAt(i, c.set(q.color))); m.instanceColor.needsUpdate = true; }); } };
    }

    // 走路的路口。A B＝店前人行道的兩頭，S＝店門口，A2 B2＝對街，E 開頭＝很遠的地方（走到就從別的地方再出現）
    const NODE = { S: [0, 7.4], A: [-7.8, 7.4], B: [7.8, 7.4], A2: [-7.8, 20], B2: [7.8, 20], E1: [-58, 7.4], E2: [58, 7.4], E3: [-58, 20], E4: [58, 20] }, ENDS = 4;
    const LINK = {}; 'S-A S-B A2-B2 A-E1 B-E2 A2-E3 B2-E4 A-A2z B-B2z'.split(' ').forEach(s => { const gate = /z$/.test(s) ? 'z' : '', [a, b] = s.replace(/z$/, '').split('-'); (LINK[a] = LINK[a] || []).push([b, gate]); (LINK[b] = LINK[b] || []).push([a, gate]); });
    const GATE = { z: [11, 14.2] }, SIDE = 0.45;   // 可以開始過馬路的秒數；靠右走的距離
    // 位子：坐的地方、面向、從走道走進去的路
    const SEAT = [...[-0.9, 1.1, 3.1].flatMap(z => { const turn = z < 0 ? [[-3.7, -0.35]] : []; return [{ x: -4.6, z, face: -PI / 2, way: [...turn, [-3.7, z - 0.55], [-4.5, z - 0.5]] }, { x: -6.3, z, face: PI / 2, way: [...turn, [-3.7, z - 0.95], [-5.8, z - 0.95]] }]; }), ...[1.1, 3.1].flatMap(z => [{ x: 4.6, z, face: PI / 2, way: [[0.7, 1.5], [3.7, z - 0.55], [4.5, z - 0.5]] }, { x: 6.3, z, face: -PI / 2, way: [[0.7, 1.5], [3.7, z - 0.95], [5.8, z - 0.95]] }])]   /* 後面四個是右邊窗下的位子（擁有者 2026-12-26：增加座位）；*/ /* 最裡面那桌要先繞過櫃台的轉角 */;
    SEAT.forEach(s => { s.who = null; });
    const LINE = [0, 0.95, 1.9, 2.85], queue = []; let clock = 15, wet = 0;
    /* 營業與休息（擁有者 2026-12-25）：休息時沒有人再進店，裡面的客人吃完離開，店員下班，貨車不來；路上照常有人和車 */
    /* 上班（擁有者 2026-12-25）：營業時間一到，兩個店員先開車來、倒車停進後面的車庫、走進店裡，才開燈開始營業。come.t＝從開始算的秒數，-1＝沒有在演。
       剛開門十分鐘內打開網頁也看得到；網址加 ?come=1 可以直接看 */
    const come = { t: -1, lit: 1e9, call: 0, up: 0, done: 0 }, fresh = !calm && window.cafeOpen() && (/[?&]come=1/.test(location.search) || (!/[?&](open|leave)=/.test(location.search) && window.cafeFresh && window.cafeFresh()));
    let open = window.cafeOpen() && !fresh, shut = -1, hush = -1; if (fresh) come.t = 0;
    const empty = () => !queue.length && SEAT.every(s => !s.who) && !guests.some(({ rest, root: { position: r } }) => !rest && r.z < 5.2 && r.z > -8.2 && Math.abs(r.x) < 7.1);
    function hours(v) { if (come.t >= 0) { if (!v) come.t = -1; return; } if (v === open) return; if (v && !calm && away.t === 999) { come.t = 0; return; } open = v; shut = Math.floor((clock + 18) / ROUND); if (!v) guests.forEach(p => p.todo.forEach(s => { if (s.seat) s.time = Math.min(s.time, 4); })); }
    const go = (x, z, fast) => ({ x, z, fast });

    const eager = () => Math.max(0.25, busy('shop'));   // 店裡現在有多熱門
    function street(p) {   // 決定下一段路
        const near = LINK[p.at].filter(([n]) => n !== p.from), inside = queue.length + SEAT.filter(s => s.who).length;
        if (open && p.at === 'S' && queue.length < 4 && inside < 1 + Math.round(10 * eager()) && !p.done && Math.random() < 0.15 + 0.75 * eager()) return shop(p);
        if (p.at !== 'S') p.done = false;
        const [n, gate] = near.length ? near.some(([x]) => x === 'S') && Math.random() < 0.55 ? near.find(([x]) => x === 'S') : pick(near) : LINK[p.at][0], [x0, z0] = NODE[p.at], [x1, z1] = NODE[n], d = Math.hypot(x1 - x0, z1 - z0), ox = -(z1 - z0) / d * p.side, oz = (x1 - x0) / d * p.side;
        p.todo.push(go(x0 + ox, z0 + oz)); if (gate) p.todo.push({ gate, face: Math.atan2(x1 - x0, z1 - z0) });
        p.todo.push(go(x1 + ox, z1 + oz, gate)); p.from = p.at; p.at = n;
        if (n[0] === 'E') p.todo.push({ run() { const e = 'E' + (1 + Math.floor(Math.random() * ENDS)); p.rest = true; if (p.kid) p.kid.rest = true; const q = balance(p); if (q) enter(q, e); } });
    }
    function shop(p) {
        const seat = !p.kid && Math.random() < 0.6 ? pick(SEAT.filter(s => !s.who)) : null; if (seat) seat.who = p; queue.push(p);
        p.todo.push(go(SIDE, 6), go(SIDE, 3.2), go(1.5, 0.7), { line: true });
        if (seat) sit(p, seat); else p.todo.push({ run() { p.carry = true; } }, go(-SIDE, 0.3));
        p.todo.push(go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; } });
    }
    /* 吃完把盤子拿去回收區分類，有些人順便上洗手間（擁有者 2026-12-26）。一間一次只進一個人，有人就在外面等。路線要對 shopfront.py 的 restroom()、washroom() */
    const HALL = [[-3.35, -0.4], [-2.62, -3], [-2.62, -0.2]], room = { bin: null, wc: null }, wait = { bin: [], wc: [] }, SPOT = { bin: i => [-3.35, -2.6 + i * 0.75], wc: i => [-6.4 + i * 0.75, -2.7] }, toilet = { shut: false }, take = (p, k) => ({ hall: k }), give = (p, k) => ({ run() { if (room[k] === p) room[k] = null; } });
    const recycle = p => [take(p, 'bin'), go(-4.14, -3.3), go(-4.1, -4.8), go(-4.02, -6.05), { stand: 2.6, face: -PI / 2 }, { run() { p.tray = false; } }, { stand: 1.2, face: -PI / 2 }, go(-4.1, -4.8), go(-4.14, -3.3), give(p, 'bin')];
    const relieve = p => [take(p, 'wc'), go(-5.9, -3.3), go(-5.9, -4.7), go(-5.62, -5.6), go(-5.68, -6.3), go(-5.72, -7.1), { run() { toilet.shut = true; } }, { stand: 9, face: PI / 2 }, { run() { toilet.shut = false; } }, go(-5.68, -6.3), go(-5.62, -5.6), go(-5.85, -5.02), { stand: 6, face: PI / 2, wash: true }, go(-5.9, -4.5), go(-5.9, -3.3), give(p, 'wc')];
    function sit(p, seat) { const way = seat.way.map(([x, z]) => go(x, z)); p.act = null; p.turnAt = 0; p.todo.push(go(-0.6, 0.45), ...way, { seat, time: 50 + Math.random() * 60 }, { run() { seat.who = null; p.tray = true; } }, ...[...way].reverse(), ...(seat.x > 0 ? [go(0.7, 0.5), go(-2.7, 0.3)] : []), go(...HALL[0]), ...recycle(p), ...(Math.random() < 0.4 || /[?&]trash=1/.test(location.search) ? relieve(p) : []), go(...HALL[1]), go(...HALL[2])); }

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
    // 每個時段出現哪些人（擁有者 2026-12-25）：上班族 w、學生 s、一般民眾 g 的比例和同時在外面走的人數。早上上班族和學生多；中午上班族和一般民眾；放學時學生多；接著下班的上班族；晚上一般民眾多一點；深夜很少人。假日學生和上班族少
    const ROLE = ['w', 'w', 'g', 'g', 'g', 'g', 's', 's', 'w', 'g', 'g', 'g', 'w', 'w', 'g', 'w'];   // 上面 16 種人的身分
    LOOK.forEach((o, i) => { o.role = ROLE[i]; });
    LOOK.push({ size: 1, role: 'w', slim: 1, shirt: '#e4e6ea', pants: '#1d1d1f', case: '#1d1d1f' }, { size: 0.95, role: 'w', slim: 1, tail: 1, shirt: '#8e939b', pants: '#1d1d1f', skirt: 1, case: '#46536b' }, { size: 0.99, role: 'w', shirt: '#3a3f4b', pants: '#3a3f4b', glasses: 1, case: '#1d1d1f' },
        { ...teen, role: 's', slim: 1, bob: 1, shirt: '#ffffff', pants: '#1d1d1f', skirt: 1, pack: '#46536b' }, { ...teen, role: 's', size: 0.9, shirt: '#ffffff', pants: '#46536b', glasses: 1, pack: '#1d1d1f' }, { ...teen, role: 's', size: 0.89, slim: 1, long: true, shirt: '#ffffff', pants: '#46536b', skirt: 1, pack: '#3ccfd3' }, { ...teen, role: 's', size: 0.92, shirt: '#ffffff', pants: '#1d1d1f', shorts: 1, pack: '#8e939b' }, { ...teen, role: 's', size: 0.86, bun: 1, slim: 1, shirt: '#ffffff', pants: '#5d6a80', pack: '#ff7eb3' });
    LOOK.forEach(o => { if (o.role === 'w' && !o.case && !o.long) o.case = '#1d1d1f'; });
    function mixNow() {
        const n = new Date(window.cafeSky().now + 288e5), h = n.getUTCHours() + n.getUTCMinutes() / 60, off = n.getUTCDay() % 6 === 0;
        const all = 13 * busy('walk') + (open ? 5 * busy('shop') : 0), [w, s, g] = h < 6 || h >= 23 ? [25, 0, 75] : off ? [15, 20, 65] : h < 9.5 ? [48, 36, 16] : h < 11 ? [20, 5, 75] : h < 14 ? [50, 5, 45] : h < 16 ? [20, 10, 70] : h < 17.5 ? [22, 45, 33] : h < 20 ? [55, 20, 25] : [35, 15, 50]; return { w: w * all / 100, s: s * all / 100, g: g * all / 100 };
    }
    // 走到很遠的地方才換人：照現在的比例，最缺哪種身分就讓那種人走進來，多的先休息（rest）
    function balance(p) {
        const want = mixNow(), have = { w: 0, s: 0, g: 0 }; guests.forEach(q => { if (!q.parent && !q.rest && q !== p) have[q.role]++; });
        const lack = Object.keys(want).map(k => [want[k] - have[k], k]).sort((a, b) => b[0] - a[0])[0]; if (lack[0] < 0.5) return null; if (p && p.role === lack[1]) return p;
        const pool = guests.filter(q => !q.parent && q.rest && q.role === lack[1]); return pool.length ? pick(pool) : p && want[p.role] - have[p.role] >= 0.5 ? p : null;
    }
    const enter = (p, e) => { p.rest = false; if (p.kid) p.kid.rest = false; p.at = e; p.from = null; p.done = false; p.carry = false; p.root.position.set(NODE[e][0], 0.1, NODE[e][1]); if (p.kid) p.kid.root.position.copy(p.root.position); };
    const born = (o, i, e) => {
        const p = person({ hair: HAIR[(i * 5) % 4], skin: SKIN[(i * 7) % 4], pants: PANTS[(i * 3 + 1) % 4], sleeve: i % 3 ? o.shirt : null, ...o, guest: true, cake: CAKE[i % 3], umbrella: ['#1d1d1f', '#3ccfd3', '#ffffff', '#ff7eb3'][i % 4] });
        Object.assign(p, { todo: [], at: e, from: null, side: 0.3 + Math.random() * 0.4, look: o, speed: (o.speed || 1) * (0.95 + Math.random() * 0.25), lean: o.lean || 0, role: o.role, rest: false,  beat: Math.random() * 6, yaw: 0, sitting: 0, slow: 1, pace: 0, hold: 0, open: 0, plate: 0 }); p.tall = o.size; p.root.scale.setScalar(o.size); return p;
    };
    const guests = LOOK.flatMap((o, i) => {
        const e = pick(['A', 'B', 'A2', 'B2', 'E1', 'E2', 'E3', 'E4']), p = born(o, i, e); p.root.position.set(NODE[e][0] + (e[0] === 'E' ? Math.random() * -40 * Math.sign(NODE[e][0]) : Math.random() * 4 - 2), 0.1, NODE[e][1]); if (!o.kid) return [p];
        const k = born({ size: i % 2 ? 0.66 : 0.6, big: 1.28, ...o.kid }, i, e); k.parent = p; p.kid = k; k.root.position.copy(p.root.position); return [p, k];
    });
    { const want = mixNow(); guests.filter(p => !p.parent).sort(() => Math.random() - 0.5).forEach(p => { if (want[p.role] >= 0.5) want[p.role]--; else { p.rest = true; if (p.kid) p.kid.rest = true; } }); }   // 一打開就是現在這個時段的比例
    let muster = 0; const recruit = dt => { muster += dt; if (muster < 2.5) return; muster = 0; const q = balance(null); if (q && q.rest) enter(q, 'E' + (1 + Math.floor(Math.random() * ENDS))); };   // 時段換了、人不夠時從遠處補進來
    if (open) guests.filter(p => !p.rest && !p.parent && !p.kid).slice(0, Math.round(5 * eager())).map((p, i) => [p, [0, 6, 3, 9, 4][i]]).forEach(([p, s]) => { const q = SEAT[s]; p.at = 'S'; q.who = p; p.root.position.set(q.x, 0.12, q.z); sit(p, q); p.todo.splice(0, 1 + q.way.length); if (/[?&]trash=1/.test(location.search)) p.todo[0].time = 42 + s; p.todo.push(go(-0.6, 0.45), go(-SIDE, 0.75), go(-SIDE, 3.2), go(-SIDE, 6), { run() { p.at = 'S'; p.from = null; p.done = true; } }); });

    /* 坐著的時候：吃幾口、做一下別的事、再回來吃。同桌對面有人比較常聊天，一個人就用手機、筆電或看書；帶筆電來的人大多是上班族和學生 */
    const MATE = new Map(SEAT.map(s => [s, SEAT.find(q => q !== s && q.z === s.z && Math.sign(q.x) === Math.sign(s.x))])), KEEP = { phone: 0, laptop: 0, book: 0, chat: 0 };
    function pastime(p, seat, dt) {
        if (!p.act) { const r = Math.random(); p.act = { ...KEEP, now: 'eat', left: 5 + Math.random() * 8, love: r < 0.42 ? 'phone' : r < (p.role === 'g' ? 0.52 : 0.78) ? 'laptop' : 'book' }; }
        const a = p.act, mate = MATE.get(seat).who, near = mate && mate.sitting > 0.9 ? mate : null; a.left -= dt;
        if (a.now === 'chat' && !near) a.left = 0;
        if (a.left <= 0) {
            if (a.now !== 'eat') { a.now = 'eat'; a.left = 6 + Math.random() * 7; }
            else if (near && near.act && Math.random() < 0.6) { a.now = near.act.now = 'chat'; a.left = near.act.left = 10 + Math.random() * 10; a.first = 1; near.act.first = 0; }   // 兩個人一起開始聊
            else { a.now = a.love; a.left = 14 + Math.random() * 16; }
        }
        return a;
    }
    const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, ease = (v, to, dt, s = 5) => calm ? to : v + (to - v) * Math.min(1, dt * s);
    function pose(p, v, a, b) {   // 四種樣子的手和頭；v＝每一種現在的程度 0～1，慢慢換
        const small = k => Math.max(0.0001, k), to = (g, x, k) => { g.rotation.x += (x - g.rotation.x) * k; }, beat = clock + p.beat; p.phone.scale.setScalar(small(v.phone)); p.laptop.scale.setScalar(small(v.laptop)); p.book.scale.setScalar(small(v.book)); p.meal.position.x += (0.3 * Math.max(v.laptop, v.book) - p.meal.position.x) * (p.sitting > 0.5 ? 1 : 0);
        if (v.phone > 0.01) { to(b.sh, -0.85, v.phone); to(b.el, -1.15 + 0.05 * Math.sin(beat * 2.2), v.phone); to(a.sh, -0.6, v.phone); to(p.head, 0.36, v.phone); }
        if (v.laptop > 0.01) { const t = Math.sin(beat * 0.7) > -0.3 ? 0.05 : 0; to(a.sh, -0.72 + t * Math.sin(beat * 11), v.laptop); to(b.sh, -0.72 - t * Math.sin(beat * 13), v.laptop); to(a.el, -0.75, v.laptop); to(b.el, -0.75, v.laptop); to(p.head, 0.2, v.laptop); }
        if (v.book > 0.01) { const flip = Math.max(0, Math.sin(beat * 0.55) - 0.93) * 6; to(a.sh, -0.78, v.book); to(b.sh, -0.78 - flip, v.book); to(a.el, -0.95, v.book); to(b.el, -0.95 + flip, v.book); to(p.head, 0.34, v.book); }
        if (v.chat > 0.01) { const mine = Math.sin(clock * 0.8) > 0 === !!p.act.first, m = mine ? 1 : 0; to(b.sh, -0.7 - m * (0.25 + 0.2 * Math.sin(beat * 3.1)), v.chat); to(b.el, -0.7 - m * 0.35 * (1 + Math.sin(beat * 2.3)), v.chat); to(a.sh, -0.55, v.chat); to(p.head, m ? 0.04 * Math.sin(beat * 4) : 0.07 * Math.max(0, Math.sin(beat * 3)), v.chat); }
        p.head.rotation.y = v.chat * 0.12 * Math.sin(beat * 0.9);
    }
    function act(p, dt) {
        if (p.rest) { p.root.scale.setScalar(0.0001); return; } p.root.scale.setScalar(p.tall);
        const r = p.root.position; let s = p.parent ? {} : p.todo[0], face = p.yaw, pace = 0, seat = 0;
        if (p.parent) {   // 小孩：在路上走大人旁邊，進店走大人後面
            const m = p.parent, o = m.root.position, inn = o.z < 6.2 && Math.abs(o.x) < 6.2, b = inn ? 0.62 : 0.12, h = inn ? 0 : 0.52, x = o.x - Math.sin(m.yaw) * b + Math.cos(m.yaw) * h, z = o.z - Math.cos(m.yaw) * b - Math.sin(m.yaw) * h, dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz);
            if (d > 4) { r.x = x; r.z = z; } else if (d > (p.moving ? 0.04 : 0.22)) { const v = Math.min(m.pace + d * 1.6, 2.2), k = Math.min(d, v * dt); r.x += dx / d * k; r.z += dz / d * k; pace = v; p.moving = true; face = m.pace && d < 0.4 ? m.yaw : Math.atan2(dx, dz); } else { p.moving = false; face = m.yaw; }
        } else while (!s || s.run) { if (s) { s.run(); p.todo.shift(); } else street(p); s = p.todo[0]; }
        const walk = (x, z, fast) => {
            const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d < 0.06) return true; let v = fast ? Math.max(1.22, p.speed * 1.3) : p.speed;
            for (const q of guests) if (q !== p && q !== p.kid && !q.sitting && !q.rest) { const ax = q.root.position.x - r.x, az = q.root.position.z - r.z, f = (ax * dx + az * dz) / d; if (f > 0 && f < 0.85 && Math.abs(ax * dz - az * dx) / d < 0.3 && Math.cos(q.yaw - Math.atan2(dx, dz)) > 0.3) v = Math.min(v, q.pace * 0.9); }   // 前面有同方向的人就慢下來
            if (v < 0.05) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 3) v = p.speed; } else p.stuck = 0;   // 卡住太久就直接走
            const m = Math.min(d, v * dt); r.x += dx / d * m; r.z += dz / d * m; face = Math.atan2(dx, dz); pace = v; return d - m < 0.06;
        };
        if (p.parent) { /* 已經走好了 */ } else if (s.x !== undefined) { if (walk(s.x, s.z, s.fast)) p.todo.shift(); }
        else if (s.gate) { const [a, b] = GATE[s.gate], now = clock % LAP; face = s.face; if (now >= a && now <= b) p.todo.shift(); }
        else if (s.line) { const i = queue.indexOf(p); if (walk(LINE[i], -0.3)) { face = PI; if (!i) { p.pay = (p.pay || 0) + dt; if (p.pay > 6.5) { p.pay = 0; queue.shift(); p.todo.shift(); } } } }
        else if (s.seat) { if (walk(s.seat.x, s.seat.z)) { face = s.seat.face; seat = 1; pastime(p, s.seat, dt); s.time -= dt; if (s.time <= 0) p.todo.shift(); } }
        else if (s.stand) { face = s.face; s.stand -= dt; if (s.stand <= 0) p.todo.shift(); }
        else if (s.hall) { const l = wait[s.hall]; if (!l.includes(p)) l.push(p); const i = l.indexOf(p); if (walk(...SPOT[s.hall](i))) { face = PI; if (!i && !room[s.hall]) { room[s.hall] = p; l.shift(); p.todo.shift(); } } }
        p.pace = pace; p.yaw = turnTo(p.yaw, face, Math.min(1, dt * 8)); p.root.rotation.y = p.yaw; p.sitting = seat ? Math.min(1, p.sitting + dt * 3) : Math.max(0, p.sitting - dt * 4);
        // 姿勢
        p.beat += pace * dt * 6.2; const w = pace ? Math.sin(p.beat) : 0, [L, R] = p.legs, [a, b] = p.arms, q = p.sitting;
        L.hip.rotation.x = 0.45 * w * (1 - q) - PI / 2 * q; R.hip.rotation.x = -0.45 * w * (1 - q) - PI / 2 * q; L.knee.rotation.x = Math.max(0, -w) * 0.5 + PI / 2 * q; R.knee.rotation.x = Math.max(0, w) * 0.5 + PI / 2 * q;
        const wash = s && s.wash, inShop = r.z < 4.3 && r.z > -8.2 && Math.abs(r.x) < 7.1, onRoad = r.z > 9.5 && r.z < 18.5;
        p.high = ease(p.high ?? 0.1, onRoad ? 0 : inShop ? 0.12 : 0.1, dt, 8); r.y = p.high + Math.abs(w) * 0.025 - 0.13 * q;
        const sheltered = r.z < 5.6 && r.z > -8.2 && Math.abs(r.x) < 7.1; p.hold = ease(p.hold, p.carry ? 1 : 0, dt); p.open = ease(p.open, wet > 0.03 && !sheltered ? 1 : 0, dt, 4); p.plate = ease(p.plate, q > 0.9 || p.tray ? 1 : 0, dt, 6); p.serve = ease(p.serve || 0, p.tray && q < 0.1 ? 1 : 0, dt, 6); p.meal.position.set(0, 0.14 * p.serve, -0.2 * p.serve); p.meal.children[1].scale.setScalar(p.tray ? 0.0001 : 1);
        [[p.bag, p.hold], [p.umbrella, p.open], [p.meal, p.plate]].forEach(([g, v]) => g.scale.setScalar(Math.max(0.0001, v)));
        const do_ = p.act, idle = {}; if (do_) { for (const k in KEEP) idle[k] = do_[k] = ease(do_[k], q > 0.9 && do_.now === k ? 1 : 0, dt, 5); } const busyHand = do_ ? Math.max(idle.phone, idle.laptop, idle.book, idle.chat) : 0, bite = q * (1 - busyHand) * Math.max(0, Math.sin(p.beat + clock * 0.9)); a.sh.rotation.x = -0.4 * w * (1 - p.hold) - 0.55 * q; a.el.rotation.x = (pace ? -0.25 : 0) * (1 - p.hold) - 0.5 * q;
        b.sh.rotation.x = 0.4 * w * (1 - p.open) - 0.9 * p.open - q * (0.6 + bite * 0.5); b.el.rotation.x = -1.3 * p.open - q * (0.6 + bite * 1.2) - (s.line && !pace ? 0.5 : 0); p.head.rotation.x = q * (0.18 - bite * 0.12) + (s.line && !pace ? 0.15 : 0) - p.lean * 0.7; p.body.rotation.x = p.lean; if (p.root.userData.case) p.root.userData.case.scale.setScalar(q > 0.1 || p.open > 0.1 ? 0.0001 : 1); if (p.serve > 0.01 || wash) { const v = wash ? 1 : p.serve, m = wash ? Math.sin(clock * 7) * 0.08 : 0; a.sh.rotation.x += (-0.75 + m - a.sh.rotation.x) * v; b.sh.rotation.x += (-0.75 - m - b.sh.rotation.x) * v; a.el.rotation.x += (-0.6 - a.el.rotation.x) * v; b.el.rotation.x += (-0.6 - b.el.rotation.x) * v; if (wash) p.head.rotation.x = 0.25; } if (do_ && p.phone) pose(p, idle, a, b); if (p.cane) p.cane.scale.setScalar(p.serve > 0.05 || p.open > 0.1 || q > 0.1 ? 0.0001 : 1);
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
    const DOCK = { in: 11, stay: 41, out: 11, gap: 14 }, ROUND = DOCK.in + DOCK.stay + DOCK.out + DOCK.gap, LX = 6, LIFT = { up: 9.2, down: 26 }, PUT = 19.4;
    const TRIP = [[[1, 8.4], [[8.5, -13.5], [7.3, -12.2], [LX, -12.2], [LX, -10.5]]], [[13.9, 18.6], [[LX, -10.5], [LX, -5.95], [1.12, -5.95], [1.12, -5.52]]], [[20.3, 25], [[1.12, -5.52], [1.12, -5.95], [LX, -5.95], [LX, -10.5]]], [[30.4, 37.8], [[LX, -10.5], [LX, -12.2], [7.3, -12.2], [8.5, -13.5]]]];
    function supply(t) {   // 貨車現在在哪裡
        const turn = Math.floor((t + 18) / ROUND), k = (!open && turn > shut) || turn <= hush ? ROUND - 1 : calm ? DOCK.in + 5 : (t + 18) % ROUND, a = 1 - Math.min(1, k / DOCK.in), b = Math.max(0, (k - DOCK.in - DOCK.stay) / DOCK.out), x = k > ROUND - DOCK.gap ? 400 : -62 * Math.pow(a, 2.2) - 60 * Math.pow(a, 6) + 62 * Math.pow(b, 2.2) + 60 * Math.pow(b, 6);
        const at = x => { const s = Math.max(0, Math.min(1, (Math.abs(x) - 1.5) / 11)); return -13.5 - 1.2 * s * s * (3 - 2 * s); }; return { x: x + 11, z: at(x), turn: -Math.atan2(at(x + 0.1) - at(x - 0.1), 0.2), stay: k - DOCK.in, busy: k > DOCK.in && k < DOCK.in + DOCK.stay, put: k > DOCK.in + PUT };
    }
    const porter = person({ shirt: '#3ccfd3', pants: '#1d1d1f', hair: '#2a2320' }), load = new T.Group(); porter.root.add(load); for (const [g, c, y] of [[G('Box', 0.5, 0.36, 0.4), '#c8a374', 1.12], [G('Box', 0.06, 0.364, 0.404), '#e6d6b8', 1.12]]) { const m = new T.Object3D(); m.position.set(0, y, 0.42); load.add(m); porter.parts.push({ m, geo: g, color: c }); }
    const spot = { y: 0.12, low: false };   // 電梯現在的高度、是不是在看一樓（二樓那段就不畫）
    function haul(t) {
        const s = supply(t), k = s.stay, leg = TRIP.findIndex(([[a, b]]) => k >= a && k < b), show = s.busy && k > TRIP[0][0][0] && k < TRIP[3][0][1]; let x = LX, z = -10.5, dir = k < 20 ? 0 : PI, w = 0;
        if (leg >= 0) {
            const [[a, b], way] = TRIP[leg], len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])); let left = (k - a) / (b - a) * len.reduce((m, n) => m + n), i = 0; while (i < len.length - 1 && left > len[i]) left -= len[i++];
            const [p, q] = [way[i], way[i + 1]], f = Math.min(1, left / len[i]); x = p[0] + (q[0] - p[0]) * f; z = p[1] + (q[1] - p[1]) * f; dir = Math.atan2(q[0] - p[0], q[1] - p[1]); w = calm ? 0 : Math.sin(t * 7.5);
        } else if (k >= TRIP[1][0][1] && k < TRIP[2][0][0]) { [x, z] = [1.12, -5.52]; dir = 0; }
        const inside = Math.abs(x - LX) < 0.9 && z < -9.7 && z > -11.3, upper = k > LIFT.up && k < LIFT.down + 4.4, y = inside ? spot.y + 0.06 : upper ? 4.14 : z > -11.9 ? 0.1 : 0, bend = Math.max(0, 1 - Math.abs(k - PUT) / 0.7), full = k < PUT;
        porter.root.scale.setScalar(show && !(spot.low && y > 0.5) ? 0.97 : 0.0001); load.scale.setScalar(full ? 1 : 0.0001); porter.root.position.set(x, y, z); porter.root.rotation.y = porter.turn = turnTo(porter.turn || dir, dir, 0.15);
        porter.body.rotation.x = bend * 0.35; porter.legs.forEach((l, n) => { l.hip.rotation.x = 0.42 * w * (n ? -1 : 1); l.knee.rotation.x = Math.max(0, n ? w : -w) * 0.5; }); porter.arms.forEach((l, n) => { l.sh.rotation.x = full ? -0.75 : 0.4 * w * (n ? 1 : -1); l.el.rotation.x = full ? -0.75 : -0.25; });
    }

    /* ── 垃圾車（擁有者 2026-12-26）：營業時定時來，停在左後方的車位，不擋逃生門、車庫和電梯；清潔員從逃生門進去、經過樓梯間到回收間的後門，提兩袋垃圾出來，丟進車尾再開走。
       兩趟送貨車來一趟垃圾車，兩台錯開。網址加 ?trash=1 可以馬上看 ── */
    const HAUL = { in: 11, stay: 37, out: 11 }, WEEK = ROUND * 2, SOON = /[?&]trash=1/.test(location.search) ? 0 : 1, BAY = -12.8, FETCH = [[-10.2, -12.5], [-3.2, -12.6], [-2.62, -12.2], [-2.62, -11], [-2.72, -8.75], [-4.05, -8.65], [-4.05, -7.1]], DUMP = [...[...FETCH].reverse().slice(0, -1), [-10.4, -12.3], [-15.7, -12.3], [-15.7, -13.4]], walkLen = way => way.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0), STEPS = 1.45; let shift0 = null, turnOn = -1;
    function refuse(t) {
        if (shift0 === null) shift0 = SOON ? 4 : -t - 2; const u = t + shift0, c = Math.floor(u / WEEK), k = u - c * WEEK; if (calm) return { x: 400, z: -14.7, turn: 0, stay: -9, busy: false }; if (k < 0.5 && open && come.t < 0) turnOn = c;
        const a = 1 - Math.min(1, k / HAUL.in), b = Math.max(0, (k - HAUL.in - HAUL.stay) / HAUL.out), x = turnOn !== c || b > 1 ? 400 : -62 * Math.pow(a, 2.2) - 60 * Math.pow(a, 6) + 62 * Math.pow(b, 2.2) + 60 * Math.pow(b, 6), at = x => { const s = Math.max(0, Math.min(1, (Math.abs(x) - 1.5) / 11)); return -13.5 - 1.2 * s * s * (3 - 2 * s); };
        return { x: x + BAY, z: at(x), turn: -Math.atan2(at(x + 0.1) - at(x - 0.1), 0.2), stay: k - HAUL.in, busy: turnOn === c && k > HAUL.in && k < HAUL.in + HAUL.stay };
    }
    const cleaner = person({ shirt: '#d9e85a', sleeve: '#3a3f4b', pants: '#3a3f4b', hair: '#2a2320', cap: '#1d1d1f' }), sacks = cleaner.arms.map(l => { const g = new T.Group(); l.el.add(g); for (const [geo, y, w, h] of [[G('Sphere', 1, 16, 12), -0.56, 0.17, 0.21], [G('Sphere', 1, 10, 8), -0.35, 0.04, 0.05]]) { const m = new T.Object3D(); m.position.set(0, y, 0); m.scale.set(w, h, w); g.add(m); cleaner.parts.push({ m, geo, color: '#3b3e46' }); } return g; });
    function collect(t) {
        const s = refuse(t), k = s.stay, t1 = 1 + walkLen(FETCH) / STEPS, t2 = t1 + 2.5, t3 = t2 + walkLen(DUMP) / STEPS, t4 = t3 + 1.2, show = s.busy && k > 1 && k < t4 + 0.8 + 5.2 / STEPS; let x = 0, z = 0, dir = 0, w = 0, full = 0, toss = 0;
        cleaner.root.scale.setScalar(show ? 0.98 : 0.0001); if (!show) { cleaner.root.position.set(-10, 0, -12.5); return; }
        if (k < t1) { [x, z, dir] = along(FETCH, (k - 1) * STEPS); w = 1; } else if (k < t2) { [x, z] = FETCH[FETCH.length - 1]; dir = -PI / 2; } else if (k < t3) { [x, z, dir] = along(DUMP, (k - t2) * STEPS); w = full = 1; } else if (k < t4) { [x, z] = DUMP[DUMP.length - 1]; dir = PI / 2; toss = Math.min(1, (k - t3) / 0.7); full = +(toss < 0.95); } else { [x, z, dir] = along([[-15.7, -13.4], [-15.7, -12.3], [-11.2, -12.3]], Math.max(0, k - t4 - 0.2) * STEPS); w = 1; }
        const r = cleaner.root.position, inn = z > -11.6, b = w * Math.sin(t * 8.5), [L, R] = cleaner.legs; r.set(x, (inn ? z > -8.2 ? 0.12 : 0.09 : 0) + Math.abs(b) * 0.02, z); cleaner.root.rotation.y = cleaner.turn = turnTo(cleaner.turn ?? dir, dir, 0.16);
        L.hip.rotation.x = 0.42 * b; R.hip.rotation.x = -0.42 * b; L.knee.rotation.x = Math.max(0, -b) * 0.5; R.knee.rotation.x = Math.max(0, b) * 0.5; cleaner.body.rotation.x = k > t1 && k < t2 ? 0.35 : 0;
        cleaner.arms.forEach((l, i) => { l.sh.rotation.x = toss ? -1.25 * Math.sin(toss * PI / 2) : full ? 0 : k > t1 && k < t2 ? -0.8 : 0.4 * b * (i ? 1 : -1); l.sh.rotation.z = (i ? 1 : -1) * (full ? 0.2 : 0.08); l.el.rotation.x = full || toss ? 0 : -0.2; sacks[i].scale.setScalar(full ? 1 : 0.0001); });
    }

    /* ── 衣服跟著台北現在的氣溫換（擁有者 2026-12-26：天氣熱穿得少、天氣冷穿得多）：26 度以上短袖短褲、20～26 度一般、14～20 度長袖長褲、14 度以下外套圍巾毛帽。
       每個人怕冷的程度差一點，長輩多穿一件，所以同一天路上不會穿得一模一樣。只換顏色和加減配件，人的長相（person）不動 ── */
    const COAT = ['#2f3440', '#8d7f70', '#46536b', '#d8d3ca', '#1d1d1f', '#6b7480'], WOOL = ['#3ccfd3', '#ff7eb3', '#f4f4f2', '#8e939b', '#c9ccd2']; let felt = null;
    function dress(temp) {
        const n = new Date(window.cafeSky().now + 288e5), h = n.getUTCHours(), feel = temp ?? [16, 17, 19, 23, 26, 29, 31, 30, 28, 25, 22, 18][n.getUTCMonth()] - (h < 7 || h > 19 ? 2 : 0), key = Math.round(feel * 2); if (key === felt) return; felt = key;
        guests.forEach((p, i) => {
            const o = p.look, w = p.wear, t = feel + ((i * 7) % 5 - 2) * 1.1 - (o.lean ? 2.5 : 0) - (p.parent ? 1 : 0), v = t >= 26 ? 0 : t >= 20 ? 1 : t >= 14 ? 2 : 3, coat = COAT[(i * 5) % COAT.length]; p.warm = v;
            const top = v === 3 ? coat : w.torso.was, leg = v > 1 ? (o.skirt ? '#2b2d33' : w.thigh.was) : v === 0 && !o.skirt && o.role !== 'w' && !o.lean && i % 2 ? w.hand.color : null;
            w.torso.color = top; w.torso.m.scale.set((o.slim ? 0.9 : 1) * (v === 3 ? 1.1 : 1), 1, (o.belly ? 1.25 : 1) * (v === 3 ? 1.18 : 1)); w.upper.forEach(q => { q.color = top; q.m.scale.set(v === 3 ? 1.18 : 1, 1, v === 3 ? 1.18 : 1); }); w.lower.forEach(q => { q.color = v === 0 ? w.hand.color : v > 1 ? top : q.was; q.m.scale.set(v === 3 ? 1.15 : 1, 1, v === 3 ? 1.15 : 1); }); w.shin.forEach(q => { q.color = leg || q.was; });
            w.hem.scale.setScalar(v === 3 ? 1 : 0.0001); w.scarf.scale.setScalar(v === 3 && i % 3 ? 1 : 0.0001); w.hat.scale.setScalar(v === 3 && i % 3 === 1 && !o.cap && !o.bun && !o.curl ? 1 : 0.0001); w.hemPart.color = coat;
        }); all.tint();
    }
    function wardrobe(p, i) {   // 先把會換的零件記下來、把外套下擺、圍巾、毛帽掛好（平常縮到看不見）
        const of = m => { const q = p.parts.find(q => q.m === m); q.was = q.color; return q; }, add = (to, geo, color, x, y, z) => { const g = new T.Group(), m = new T.Object3D(); g.position.set(x, y, z); to.add(g); g.add(m); const q = { m, geo, color }; p.parts.push(q); return [g, q]; }, wool = WOOL[i % WOOL.length];
        const [hem, hemPart] = add(p.body, G('Box', 0.5, 0.26, 0.36), '#2f3440', 0, -0.06, 0), [scarf, sq] = add(p.body, G('Torus', 0.12, 0.055, 8, 20), wool, 0, 0.62, 0), [hat, hq] = add(p.head, G('Sphere', 0.262, 20, 14, 0, PI * 2, 0, PI * 0.5), wool, 0, 0.34, -0.01); sq.m.rotation.x = PI / 2; hq.m.rotation.x = -0.12;
        p.wear = { torso: of(p.body.children[0]), upper: p.arms.map(l => of(l.sh.children.find(c => c.type === 'Object3D'))), lower: p.arms.map(l => of(l.el.children.find(c => c.type === 'Object3D'))), hand: p.parts.find(q => q.m === p.arms[0].el.children.filter(c => c.type === 'Object3D')[1]), thigh: of(p.legs[0].hip.children.find(c => c.type === 'Object3D')), shin: p.legs.map(l => of(l.knee.children.find(c => c.type === 'Object3D'))), hem, hemPart, scarf, hat };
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
            const block = guests.some(g => { if (g.rest) return false; const q = g.root.position, d = (q.x - p.x) * p.way; return d > -0.3 && d < 0.95 && Math.abs(q.z - p.z) < 0.5; }), here = p.left > 0 && (p.rest[0] - p.x) * p.way < 0.05, stop = here || block; if (here) p.left -= dt;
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
    const LAMPS = [[8.65, 5.35, 0], [-8.65, 5.35, 0], ...[-55, -44, -33, -22, 22, 33, 44, 55].map(x => [x, 8.95, 0]), ...[-49, -38, -27, -16, 16, 27, 38, 49].map(x => [x, 19.05, PI]), [-7.95, -11.4, -PI / 2], [7.95, -11.4, PI / 2], ...[-56, -44, -32, -20, 20, 32, 44, 56].map(x => [x, -17.7, 0])];
    const pole = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 }), bulb = new T.MeshStandardMaterial({ color: '#f4f4f2', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.4 });
    function lampposts() {
        const g = new T.Group(); [[new T.CylinderGeometry(0.035, 0.055, 4.4, 10), pole, 0, 2.2, 0], [new T.CylinderGeometry(0.12, 0.14, 0.12, 14), pole, 0, 0.1, 0], [new T.BoxGeometry(0.06, 0.05, 0.85), pole, 0, 4.4, 0.38], [new T.BoxGeometry(0.24, 0.07, 0.62), pole, 0, 4.42, 0.95], [new T.BoxGeometry(0.19, 0.03, 0.54), bulb, 0, 4.375, 0.95]].forEach(([geo, m, x, y, z]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); });
        return forest(g, LAMPS.map(([x, z, r]) => [x, z, r, 1])).map(o => Object.assign(o, { r: 0.3, h: 4.6 })).map((o, i) => { const set = o.set; o.set = function (v) { set.call(this, v); const c = aura.geometry.attributes.color; c.setXYZ(i, v, v, v); c.needsUpdate = true; }; return o; });
    }
    const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const g = halo.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.25, 0.72], [0.55, 0.28], [0.8, 0.07], [1, 0]].forEach(([k, a]) => r.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
    const glow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(halo), color: '#ffcf94', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: true }), POOL = [...LAMPS.map(([x, z, r]) => [x + Math.sin(r) * 0.95, z + Math.cos(r) * 0.95, 8.6, 8.6]), [0, 6.6, 14, 5], [8.3, -12.7, 9, 4.6]];
    const pools = new T.InstancedMesh(new T.PlaneGeometry(1, 1), glow, POOL.length); POOL.forEach(([x, z, w, d], i) => { obj.position.set(x, 0.135 + i * 0.0015, z); obj.rotation.set(-PI / 2, 0, 0); obj.scale.set(w, d, 1); obj.updateMatrix(); pools.setMatrixAt(i, obj.matrix); }); pools.frustumCulled = false; pools.visible = false; scene.add(pools); free.push(pools);
    // 每盞燈頭外面一圈光暈，遠遠就看得出燈是亮的（擁有者 2026-12-26：晚上路燈很不亮）；燈收起來時光暈跟著收
    const halos = (at, size) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at.flat(), 3)); g.setAttribute('color', new T.Float32BufferAttribute(at.flatMap(() => [1, 1, 1]), 3)); const m = new T.Points(g, new T.PointsMaterial({ map: glow.map, color: '#ffc26e', size, transparent: true, opacity: 0, depthWrite: false, vertexColors: true, blending: T.AdditiveBlending, fog: false })); m.frustumCulled = false; m.visible = false; scene.add(m); free.push(m.geometry, m.material); return m; };
    const aura = halos(LAMPS.map(([x, z, r]) => [x + Math.sin(r) * 0.95, 4.4, z + Math.cos(r) * 0.95]), 3.2);
    const real = [[8.5, 3.7, 7.6], [-8.5, 3.7, 7.6], [-0.5, 5.2, -15.1]].map(p => { const l = new T.PointLight('#ffd9a6', 0, 24, 1.4); l.position.set(...p); scene.add(l); return l; });
    const crest = [];   // 山路每盞燈的位置
    let torchAura; {   // 山路靠山那側的路燈，每 9 公尺一盞；平常看外觀時後山也亮著（擁有者 2026-12-26：後山都沒有燈）；晚上路面有光，山路的彎才看得出來
        const at = []; for (let x = -144; x <= 144; x += 9) at.push(x); const stick = new T.CylinderGeometry(0.07, 0.09, 5, 6), arm = new T.BoxGeometry(0.4, 0.14, 1.3), pool = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
        for (const [geo, m] of [[stick, pole], [arm, bulb], [pool, glow]]) { const k = new T.InstancedMesh(geo, m, at.length); at.forEach((x, i) => { const l = PASS.lean(x), h = Math.hypot(1, l), o = geo === stick ? -4.1 : geo === arm ? -3.5 : -0.8; obj.position.set(x - l / h * o, PASS.y(x) + (geo === stick ? 2.3 : geo === arm ? 4.8 : 0.16 + i * 0.002), PASS.z(x) + o / h); obj.rotation.set(0, -Math.atan(l), geo === pool ? Math.atan(PASS.rise(x) / h) : 0, 'YZX'); obj.scale.set(...geo === pool ? [22, 1, 8] : [1, 1, 1]); obj.updateMatrix(); k.setMatrixAt(i, obj.matrix); if (geo === arm) crest.push(obj.position.toArray()); }); obj.rotation.order = 'XYZ'; k.frustumCulled = false; k.visible = false; k.userData.all = k.instanceMatrix.array.slice(); scene.add(k); free.push(k); torch.push(k); }
        torchAura = halos(crest, 7);
    }
    // 鏡頭那一側的山會沉下去，那幾盞燈也要跟著收，不然會浮在半空
    const facing = new T.Vector2(9, 9);
    function glint() {
        const lit = gloom > 0.02; torch.forEach((m, k) => { m.visible = !k || lit; }); torchAura.visible = lit; if (facing.equals(ridge.value)) return; facing.copy(ridge.value); const p = torchAura.geometry.attributes.position;
        crest.forEach(([x, y, z], i) => { const on = (x * facing.x + z * facing.y) / Math.hypot(x, z) < 0.26; p.setY(i, on ? y : -900); torch.forEach(m => { const a = m.instanceMatrix.array, b = m.userData.all; for (let j = 0; j < 16; j++) a[i * 16 + j] = on || j > 14 ? b[i * 16 + j] : 0; }); }); p.needsUpdate = true; torch.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }
    const dusk = n => { gloom = n; bulb.emissiveIntensity = 3 * n; glow.opacity = 0.85 * n; [aura, torchAura].forEach(m => { m.material.opacity = 0.9 * n; m.visible = n > 0.02; }); pools.visible = n > 0.02; real.forEach(l => { l.intensity = 24 * n; }); daylight = n < 0.6; };   // n＝天有多黑

    /* ── 下班（擁有者 2026-12-25）：客人走光、關燈後，兩個店員從二樓走廊搭電梯下來，走側門進車庫，各自開車回家；男生開休旅車、女生開跑車。隔天開店車才會在。
       away.t＝從關店開始算的秒數：-1 還沒下班、999 已經回家了。網址加 ?leave=1 可以直接看這一段 */
    const show = /[?&]leave=1/.test(location.search), away = { t: open ? -1 : show && !calm ? -5 : 999, ready: false }, fleet = [];
    const mate = [person({ shirt: '#ffffff', sleeve: '#ffffff', pants: '#1d1d1f', hair: '#3a2a22', long: true }), person({ shirt: '#1d1d1f', sleeve: '#1d1d1f', pants: '#3a3f4b' })], HOMEWARD = [
        { up: 1.2, down: 11, way: [[6, -4.7], [6, -9.2], [5.55, -10.5]], out: [[5.55, -10.5], [6, -9.2], [6, -5.45], [4.3, -5.2], [1.4, -4.9], [1.4, -8.6]] },
        { up: 2.3, down: 12.3, way: [[6, -4.7], [6, -9.2], [6.45, -10.5]], out: [[6.45, -10.5], [6, -9.2], [6, -5.45], [4.3, -5.2], [-1.45, -4.9], [-1.45, -8.4]] }];
    const far = way => way.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0), PACE = 1.45;
    function along(way, d) { let i = 0, l = 0; for (; i < way.length - 1; i++) { l = Math.hypot(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]); if (d <= l || i === way.length - 2) break; d -= l; } const [p, q] = [way[i], way[i + 1]], f = Math.max(0, Math.min(1, d / l)); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, Math.atan2(q[0] - p[0], q[1] - p[1])]; }
    // 車庫側門的玻璃門片：往車庫那邊開
    const side = new T.Group(); side.position.set(4.8, 0.1, -4.8); { const bar = (w, h, d, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(0, y, z); side.add(b); return b; }, ink = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 }); bar(0.02, 2.1, 1.16, 1.12, -0.64, new T.MeshStandardMaterial({ color: '#bfe3e8', roughness: 0.3, transparent: true, opacity: 0.26, depthWrite: false })); for (const z of [-0.05, -1.23]) bar(0.04, 2.18, 0.05, 1.1, z, ink); for (const y of [0.035, 2.165]) bar(0.04, 0.05, 1.23, y, -0.64, ink); bar(0.09, 0.7, 0.03, 1.15, -1.1, ink); } side.visible = false; scene.add(side);
    let swing = 0;
    function leave(dt) {
        if (open) { if (away.t !== -1) { away.t = -1; fleet.forEach(c => { c.s = c.v = 0; }); } } else if (away.t === -1 && come.t < 0) { if (calm) away.t = 999; else if (empty() && supply(clock).x > 300 && refuse(clock).x > 300) away.t = 0; }
        if (away.t !== -1 && away.t < 999 && away.ready) away.t += dt; const t = away.t; let near = 0;
        mate.forEach((p, i) => {
            const plan = HOMEWARD[i], r = p.root.position, end = plan.down + far(plan.out) / PACE; let x, z, dir, move = 0, y = 4.14, k = 0;
            if (t < plan.up || t > end + 0.9) { p.root.scale.setScalar(0.0001); return; } p.root.scale.setScalar(0.97);
            if (t < plan.down) { const d = (t - plan.up) * PACE, L = far(plan.way); [x, z, dir] = along(plan.way, d); move = +(d < L); if (!move) dir = 0; if (z < -9.75) y = spot.y + 0.06; }
            else { const d = (t - plan.down) * PACE; [x, z, dir] = along(plan.out, d); move = +(t < end); y = z < -9.75 ? spot.y + 0.06 : 0.1; k = Math.max(0, Math.min(1, (t - end) / 0.8)); if (k) { x += k * 0.75; dir = PI / 2; y -= k * 0.62; } if (t < end && x < 6.4 && x > 3.6 && z > -7.2 && z < -4.6) near = 1; }
            p.beat = (p.beat || 0) + dt * (move ? 9 : 0); const w = move ? Math.sin(p.beat) : 0, [L, R] = p.legs, [A, B] = p.arms; r.set(x, y + Math.abs(w) * 0.02, z); p.turn = turnTo(p.turn ?? dir, dir, Math.min(1, dt * 8)); p.root.rotation.y = p.turn;
            L.hip.rotation.x = 0.42 * w - k * 1.2; R.hip.rotation.x = -0.42 * w - k * 1.2; L.knee.rotation.x = Math.max(0, -w) * 0.5 + k; R.knee.rotation.x = Math.max(0, w) * 0.5 + k; A.sh.rotation.x = -0.4 * w; B.sh.rotation.x = 0.4 * w; A.el.rotation.x = B.el.rotation.x = -0.25; p.body.rotation.x = 0.3 * k;
        });
        swing += ((near ? 1 : 0) - swing) * Math.min(1, dt * 4); side.rotation.y = -1.5 * swing;
        // 車：直直開出車庫，左轉進林間道路，再加速開走
        fleet.forEach((c, i) => {
            const plan = HOMEWARD[i], ready = plan.down + far(plan.out) / PACE + 1.6, L = c.z + 11.9, bend = 4 * PI / 2; if (t === 999) { c.g.visible = c.lamp.visible = false; return; }
            if (t > ready) { const want = c.s < L + bend ? 2.7 : 12; c.v += Math.max(-3 * dt, Math.min(1.7 * dt, want - c.v)); c.s += c.v * dt; } let x = c.x, z = c.z, a = 0; if (c.s < L) z -= c.s; else if (c.s < L + bend) { a = (c.s - L) / 4; x = c.x - 4 + 4 * Math.cos(a); z = -11.9 - 4 * Math.sin(a); } else { a = PI / 2; x = c.x - 4 - (c.s - L - bend); z = -15.9; }
            const out = Math.max(0, Math.min(1, (c.z - 2.4 - z) / 0.6)); c.g.position.set(x, 0.1 * (1 - out), z); c.g.rotation.y = PI / 2 + a; c.g.visible = x > -125; c.lamp.visible = c.g.visible && !daylight && t > ready - 1; c.lamp.position.copy(c.g.position); c.lamp.rotation.y = c.g.rotation.y;
        });
        if (t < 999 && t > 40 && fleet.length && fleet.every(c => !c.g.visible)) away.t = 999;
    }

    /* 上班：車從右邊沿林間道路開來，開過車庫一點再倒車進去，所以車頭朝外；男生搭電梯上二樓，女生從一樓的門進店裡 */
    const DRIVE = 9, WAIT = 0.7, BACK = 7, PARK = DRIVE + WAIT + BACK, START = [8, 0], INN = [{ way: [[1.4, -8.6], [1.4, -4.9], [4.3, -5.2], [6, -5.45], [6, -4.35]] }, { way: [...HOMEWARD[1].out].reverse(), up: [...HOMEWARD[1].way].reverse() }];
    INN.forEach((q, i) => { q.out = START[i] + PARK + 1; q.end = q.out + far(q.way) / PACE; }); come.lit = START[1] + PARK; come.call = INN[1].end - 3.2; come.up = INN[1].end + 1.6; come.off = come.up + 4.4; come.done = come.off + far(INN[1].up) / PACE; come.over = Math.max(come.done, INN[0].end) + 0.8;
    function arrive(dt) {
        if (come.t < 0 || !away.ready || !fleet.length) return; come.t += dt; const t = come.t; let near = 0;
        fleet.forEach((c, i) => {
            const u = t - START[i], L = c.z + 11.9, bend = 2 * PI, stop = L + bend + 1.2; let s = stop, x, z, a;
            if (u > DRIVE + WAIT) { const f = Math.min(1, (u - DRIVE - WAIT) / BACK); s = stop * (1 - f * f * (3 - 2 * f)); }
            if (s < L) { x = c.x; z = c.z - s; a = 0; } else if (s < L + bend) { a = (s - L) / 4; x = c.x - 4 + 4 * Math.cos(a); z = -11.9 - 4 * Math.sin(a); } else { a = PI / 2; x = c.x - 4 - (s - L - bend) + 125 * Math.pow(1 - Math.max(0, Math.min(1, u / DRIVE)), 2.2); z = -15.9; }
            const out = Math.max(0, Math.min(1, (c.z - 2.4 - z) / 0.6)); c.g.position.set(x, 0.1 * (1 - out), z); c.g.rotation.y = PI / 2 + a; c.g.visible = u > 0; c.lamp.visible = u > 0 && u < PARK + 0.6 && !daylight; c.lamp.position.copy(c.g.position); c.lamp.rotation.y = c.g.rotation.y;
        });
        mate.forEach((p, i) => {
            const q = INN[i], r = p.root.position; let x, z, dir, move = 1, y = 0.1, k = 0;
            if (t < q.out - 0.8 || t > (q.up ? come.done : q.end)) { p.root.scale.setScalar(0.0001); return; } p.root.scale.setScalar(0.97);
            if (q.up && t > q.end) { const d = Math.max(0, t - come.off) * PACE; [x, z, dir] = along(q.up, d); move = +(t > come.off); if (!move) dir = 0; y = z < -9.75 ? spot.y + 0.06 : 4.14; }
            else { [x, z, dir] = along(q.way, Math.max(0, t - q.out) * PACE); if (z < -9.75) y = spot.y + 0.06; k = Math.max(0, (q.out - t) / 0.8); if (k) { x += k * 0.75; y -= k * 0.62; dir = PI / 2; move = 0; } if (x < 6.4 && x > 3.6 && z > -7.2 && z < -4.6) near = 1; }
            p.beat = (p.beat || 0) + dt * (move ? 9 : 0); const w = move ? Math.sin(p.beat) : 0, [L, R] = p.legs, [A, B] = p.arms; r.set(x, y + Math.abs(w) * 0.02, z); p.turn = turnTo(p.turn ?? dir, dir, Math.min(1, dt * 8)); p.root.rotation.y = p.turn;
            L.hip.rotation.x = 0.42 * w - k * 1.2; R.hip.rotation.x = -0.42 * w - k * 1.2; L.knee.rotation.x = Math.max(0, -w) * 0.5 + k; R.knee.rotation.x = Math.max(0, w) * 0.5 + k; A.sh.rotation.x = -0.4 * w; B.sh.rotation.x = 0.4 * w; A.el.rotation.x = B.el.rotation.x = -0.25; p.body.rotation.x = 0.3 * k;
        });
        swing += ((near ? 1 : 0) - swing) * Math.min(1, dt * 4); side.rotation.y = -1.5 * swing;
        if (t > come.over) { come.t = -1; open = true; hush = Math.floor((clock + 18) / ROUND); }
    }

    const alps = window.cafeAlps({ T, scene, many, split, lights, glow, pole, bulb, calm, small });
    guests.forEach(wardrobe); const all = crowd([...guests, baker, porter, cleaner, ...mate, ...pets], scene);
    // 會開的四扇門：洗手間、裡面的小間、回收間的後門、一樓逃生門。有人靠近才開
    const flaps = [[0.9, 2.17, -6.35, 0.13, -4.06, 1.4, low, p => Math.abs(p.x + 5.9) < 0.5 && p.z < -2.9 && p.z > -5.3], [0.8, 1.95, -6.09, 0.17, -6.47, -1.5, low, p => !toilet.shut && Math.abs(p.x + 5.7) < 0.5 && p.z < -5.75 && p.z > -7.6], [0.94, 2.1, -4.52, 0.13, -8.05, 1.5, low, p => Math.abs(p.x + 4.05) < 0.6 && p.z < -7 && p.z > -9.2], [1.1, 2.12, -3.17, 0.1, -11.33, 1.5, scene, p => Math.abs(p.x + 2.6) < 0.8 && p.z < -10.2 && p.z > -13]].map(([w, h, x, y, z, turn, to, near]) => {
        const g = new T.Group(), white = new T.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.4 }), dark = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.45 }), leaf = new T.Mesh(new T.BoxGeometry(w, h, 0.04).translate(w / 2, h / 2, 0), white); leaf.castShadow = leaf.receiveShadow = true; g.add(leaf); for (const s of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(w > 1 ? 0.34 : 0.14, 0.03, 0.04), dark); b.position.set(w - (w > 1 ? 0.27 : 0.15), 0.98, s * 0.035); g.add(b); } g.position.set(x, y, z); to.add(g); return { g, near, turn, k: 0 };
    });
    function swingers(dt) { const who = [...guests.filter(p => !p.rest), cleaner].map(p => p.root.position); flaps.forEach(f => { f.k = ease(f.k, who.some(f.near) ? 1 : 0, dt, 5); f.g.rotation.y = f.turn * f.k; }); }

    /* ── 自動玻璃門：左邊藍色把手、右邊粉紅色把手 ── */
    const pane = new T.MeshStandardMaterial({ color: '#bfe3e8', roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false }), black = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.45 }); let gap = 0;
    const doors = [-1, 1].map(s => {
        const g = new T.Group(), bar = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = m !== pane; g.add(b); };
        bar(1, 2.5, 0.02, 0, 1.38, 0, pane); bar(0.08, 2.55, 0.05, s * 0.495, 1.375, 0, black); bar(0.05, 2.55, 0.05, -s * 0.48, 1.375, 0, black); bar(1, 0.09, 0.05, 0, 2.61, 0, black); bar(1, 0.14, 0.05, 0, 0.17, 0, black);
        bar(0.07, 1.5, 0.07, -s * 0.36, 1.35, 0.08, new T.MeshStandardMaterial({ color: s < 0 ? '#3ccfd3' : '#ff7eb3', emissive: s < 0 ? '#3ccfd3' : '#ff7eb3', emissiveIntensity: 0.25, roughness: 0.4 })); low.add(g); return { g, s };
    });
    function door(dt) { const near = guests.some(p => !p.rest && Math.abs(p.root.position.x) < 1 && p.root.position.z > 2.4 && p.root.position.z < 5.8); gap = ease(gap, near ? 0.86 : 0, dt, 4); doors.forEach(({ g, s }) => g.position.set(s * (0.505 + gap), 0, 4.0)); }

    /* ── 雨 ── */
    const DROPS = 2600, drop = new T.BufferGeometry(), look = { time: { value: 0 }, wind: { value: 0.1 }, tint: { value: new T.Color('#8fa0b5') }, strong: { value: 0.5 }, hole: { value: 1 } };
    { const at = [], end = []; for (let i = 0; i < DROPS; i++) { const x = Math.random() * 56 - 28, y = Math.random() * 16, z = Math.random() * 56 - 26; for (const e of [0, 1]) { at.push(x, y, z); end.push(e); } } drop.setAttribute('position', new T.Float32BufferAttribute(at, 3)); drop.setAttribute('end', new T.Float32BufferAttribute(end, 1)); }
    const rain = new T.LineSegments(drop, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: look,
        vertexShader: 'attribute float end; uniform float time, wind, hole; varying float show; void main(){ vec3 p = position; p.y = mod(p.y - time * 15.0, 16.0); p.x += p.y * wind; show = (hole > 0.5 && abs(p.x) < 7.35 && p.z > -11.5 && p.z < 5.7) ? 0.0 : 1.0; p.y += end * 0.55; p.x += end * 0.55 * wind; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform vec3 tint; uniform float strong; varying float show; void main(){ if (show < 0.99) discard; gl_FragColor = vec4(tint, strong); }' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

    let idled = 0;
    function update(t, dt) { clock = t; if ((idled += dt) > 8) alps.prep(); guests.forEach(p => act(p, dt)); serve(dt); haul(t); collect(t); leave(dt); arrive(dt); recruit(dt); race(t, dt); door(dt); swingers(dt); roam(dt); birds(t); const off = alps.on ? all.box.children.filter(o => Math.abs(o.position.x) > 26 || o.position.z > 9.3) : []; off.forEach(o => { o.position.y -= 900; }); all.sync(); off.forEach(o => { o.position.y += 900; }); traffic(t); look.time.value = t; }
    for (let i = 0; i < 400; i++) { clock += 0.1; guests.forEach(p => act(p, 0.1)); serve(0.1); }   dress(null);   // 先在背後走 40 秒，一打開就有人在店裡和路上
    return {
        M, HILL, ridge, forest, woods, lampposts, dusk, pets, birds: sky, supply, refuse, cleaner, dress, flaps, room, porter, spot, LIFT, worker, crowd, update, girl: baker, doors, guests, queue, cars: () => cars, start: clock, LAP,
        /* 車庫的兩台車：女生的跑車在靠側門那格、男生的休旅車在另一格，車頭都朝外 */
        garage(sport, suv) { [[sport, 2.67, -8.85, 2.2, 0.62, 0.62], [suv, 0, -8.7, 2.36, 0.66, 0.79]].forEach(([m, x, z, nose, wide, y]) => { const g = new T.Group(); g.add(m); g.position.set(x, 0.1, z); g.rotation.y = PI / 2; scene.add(g); m.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent; }); fleet.push({ g, x, z, s: 0, v: 0, lamp: lights(nose, wide, y, 0.075) }); }); side.visible = true; leave(0); },
        fleet, side, away, come, alps, bagSide: () => new T.Mesh(label, logo), ready() { away.ready = true; }, crowdMix: () => guests.filter(p => !p.parent && !p.rest).reduce((m, p) => (m[p.role]++, m), { w: 0, s: 0, g: 0 }),
        drive(model) { const kinds = split(model).map(m => many(m, 24, { paint: 'paint' })); kinds.forEach(g => g.count(0)); const own = split(model); racers = [own[0], own[1]].map((m, k) => { const g = many(m, 2, { paint: 'paint', shadow: false }); [0, 1].forEach(i => g.color(i, new T.Color(['#f4f4f2', '#1d1d1f'][k]))); return g; }); for (let i = 0; i < 4; i++) beam.push(lights(2.15, 0.62, 0.68, 0.17)); trips = own.slice(0, 3).map(m => many(m, 10, { paint: 'paint', shadow: false })); trips.forEach(g => g.count(0)); alps.cars(model); cars = { kinds, at: [], batch: kinds.flatMap(g => g.batch) }; traffic(clock); },
        shadows(on) { all.group.forEach(m => { m.castShadow = on; }); doors.forEach(({ g }) => g.children.forEach(m => { m.castShadow = on && m.material !== pane; })); if (cars) cars.batch.forEach(m => { m.castShadow = on; }); free.forEach(m => { if (m.userData.shadow !== undefined) m.castShadow = on && m.userData.shadow; }); },
        weather(amount, wind, night, level) { wet = amount; rain.visible = amount > 0; drop.setDrawRange(0, Math.round(DROPS * Math.min(1, 0.25 + amount) * (level > 1 ? 0.4 : 1)) * 2); look.wind.value = 0.03 + Math.min(wind, 14) * 0.012; look.tint.value.set(night ? '#aab8cc' : '#7f8fa6'); look.strong.value = night ? 0.4 : 0.55; if (calm) look.time.value = 1; },
        hours, closed: () => !open && empty(),
        dispose() { free.forEach(m => m.dispose()); }
    };
};
