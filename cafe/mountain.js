/* 全景專用的大山區（擁有者 2026-12-26：店在畫面正中間變成很小一點，整個畫面是山區，有好幾條山道，車子在上面互相追逐、過彎甩尾）。
   只有第一次按「全景」才做出來，平常不佔效能。五條山道都是封閉的一圈，車子不會突然不見：左山髮夾彎、右山連續彎、外圍大環線、後山山頂線、前山線。
   車是自己畫的一般車型，橘色和深灰；不做任何真實車款、車隊、店名、角色，也不放別人的音樂和字樣。單位是公尺，店在原點。 */
window.cafeAlps = function ({ T, scene, many, split, lights, glow, pole, bulb, calm, small }) {
    const PI = Math.PI, S = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, dice = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
    const STEP = 3, WIDE = 4.2, all = new T.Group(); all.visible = false; let ready = false;
    // 山的高度。離店越近越低，所以從哪個方向看，店都不會被山擋住（鏡頭最低的角度比這個坡度大）
    const fold = (x, z) => { const u = x + 26 * Math.sin(z / 71 + 1), v = z + 22 * Math.sin(x / 63); return 0.5 * (1 - Math.abs(Math.sin(u / 74 + 0.5))) + 0.3 * (1 - Math.abs(Math.sin(v / 58 + u / 160 + 1.1))) + 0.2 * (1 - Math.abs(Math.sin((u - v) / 37))); };
    const raw = (x, z) => { const r = Math.hypot(x, z), top = Math.min((0.235 + 0.105 * (1 - z / Math.max(r, 1))) * r, 112 + r * 0.12), road = Math.max(S(20, 62, Math.abs(z - 12)), S(300, 380, Math.abs(x))); return S(52, 150, r) * top * (0.3 + 0.22 * S(40, -120, z) + 0.75 * fold(x, z)) * (1 - 0.65 * S(222, 300, z)) * road + 0.6 * S(110, 135, r) * road; };

    /* 五條山道：先給幾個點，連成平順的一圈 */
    const COURSE = [
        [[-66, -44], [-120, -40], [-180, -48], [-226, -44], [-244, -60], [-226, -76], [-172, -72], [-116, -82], [-90, -78], [-76, -94], [-92, -110], [-140, -104], [-196, -114], [-224, -110], [-240, -126], [-222, -143], [-168, -138], [-116, -150], [-72, -146], [-52, -118], [-56, -78]],
        [[64, -46], [104, -54], [138, -38], [176, -56], [214, -40], [242, -58], [232, -84], [198, -80], [170, -98], [136, -80], [104, -96], [98, -118], [130, -128], [166, -122], [200, -132], [236, -118], [250, -140], [226, -164], [178, -158], [134, -168], [88, -158], [56, -132], [50, -84]],
        [[-262, -4], [-284, -70], [-276, -150], [-238, -186], [-186, -176], [-146, -204], [-92, -184], [-40, -206], [6, -178], [56, -200], [112, -206], [168, -196], [226, -200], [280, -172], [290, -100], [264, -30], [264, 34], [284, 84], [238, 118], [184, 94], [136, 126], [88, 100], [40, 132], [-14, 104], [-66, 130], [-116, 96], [-170, 124], [-220, 96], [-272, 104], [-280, 50]],
        [[-210, -250], [-160, -236], [-104, -250], [-52, -240], [0, -256], [54, -242], [110, -254], [170, -240], [226, -256], [246, -284], [216, -306], [176, -292], [140, -316], [96, -300], [66, -330], [30, -306], [-4, -334], [-44, -312], [-84, -340], [-124, -312], [-166, -330], [-210, -312], [-236, -280]],
        [[-192, 192], [-132, 166], [-72, 184], [-10, 162], [50, 184], [110, 162], [172, 176], [206, 204], [172, 232], [114, 212], [62, 236], [12, 212], [-28, 238], [-22, 270], [-80, 284], [-128, 262], [-146, 226], [-194, 224]]
    ].map((list, c) => list.map(([x, z]) => [x, c < 2 ? z - 32 : c === 3 ? z - 62 : c === 2 && z < 0 ? z - 52 * S(-20, -170, z) : z])).map(list => {   // 店後面的山道往後退（擁有者 2026-12-26）

        const line = new T.CatmullRomCurve3(list.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal'), n = Math.round(line.getLength() / STEP), P = line.getSpacedPoints(n).slice(0, n), at = i => P[(i % n + n) % n];
        let y = P.map(p => Math.max(0.5, raw(p.x, p.z))); for (let k = 0; k < 5; k++) y = y.map((_, i) => { let s = 0; for (let j = -7; j <= 7; j++) s += y[(i + j + n) % n]; return s / 15; }); P.forEach((p, i) => { p.y = y[i] + 0.5; });
        // 每一點的方向、彎的程度（正負＝往哪邊彎）、車速；彎越急開越慢，換算成跑到那一點要幾秒
        const dir = P.map((p, i) => { const a = at(i - 1), b = at(i + 1); return Math.atan2(b.z - a.z, b.x - a.x); }), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let bend = dir.map((_, i) => wrap(dir[(i + 2) % n] - dir[(i - 2 + n) % n]) / (4 * STEP)); const soft = (l, w) => l.map((_, i) => { let s = 0; for (let j = -w; j <= w; j++) s += l[(i + j + n) % n]; return s / (2 * w + 1); }); bend = soft(bend, 2);
        const speed = soft(bend.map(b => Math.max(12, Math.min(31, Math.sqrt(9 / Math.max(0.004, Math.abs(b)))))), 5), time = [0]; for (let i = 0; i < n; i++) time.push(time[i] + STEP / speed[i]);
        return { P, n, dir, bend, time, lap: time[n] };
    });
    const cells = new Map(), CELL = 32, key = (a, b) => a * 4096 + b; COURSE.forEach(c => c.P.forEach(p => { const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }));
    function near(x, z) {   // 最近的山道有多遠、那附近的路面多高
        const a = Math.floor(x / CELL), b = Math.floor(z / CELL); let best = 1e9, sum = 0, w = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of cells.get(key(a + i, b + j)) || []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; const k = 1 / (d + 4) ** 3; sum += p.y * k; w += k; } return [Math.sqrt(best), w ? sum / w : 0];
    }
    const land = (x, z) => { const [d, y] = near(x, z), h = raw(x, z); return d > 30 ? h : y - 0.9 + (h - y + 0.9) * S(8.5, 29, d); };

    const ground = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), leaf = new T.MeshStandardMaterial({ roughness: 1 }), tar = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), smoke = new T.PointsMaterial({ color: '#ffffff', map: glow.map, size: 7, transparent: true, opacity: 0.3, depthWrite: false }), obj = new T.Object3D(); obj.rotation.order = 'YZX';
    let lamps = [], rally = null, beams = [], puffs = null;
    function build() {
        ready = true; scene.add(all);
        const axis = (a, b, end) => { const l = []; for (let v = a; v <= b; v += 5) l.push(v); for (let g = 7; l[l.length - 1] < end; g *= 1.1) l.push(l[l.length - 1] + g); for (let g = 7; l[0] > -end; g *= 1.1) l.unshift(l[0] - g); return l; }, X = axis(-300, 300, 950), Z = axis(-420, 300, 950);
        const pos = [], col = [], idx = [], c = new T.Color(), low = new T.Color('#a3c795'), mid = new T.Color('#6a9f6c'), high = new T.Color('#4b7d5b');
        X.forEach(x => Z.forEach(z => { const y = land(x, z); pos.push(x, y - 0.3, z); c.copy(low).lerp(mid, S(1, 14, y)).lerp(high, S(16, 80, y)); col.push(c.r, c.g, c.b); }));
        for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const a = i * Z.length + j, b = a + Z.length; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const hill = new T.Mesh(g, ground); hill.frustumCulled = false; all.add(hill);
        // 樹：尖的和圓的兩種，離路一段距離；遠處長得疏一點、大一點
        const spots = [[], []], want = small ? 11000 : 30000; for (let i = 0, k = 0; k < want && i < want * 3; i++) { const a = dice(i * 3.1) * 2 * PI, r = 60 + 600 * Math.pow(dice(i * 3.1 + 1), 0.72), x = Math.sin(a) * r, z = Math.cos(a) * r - 40; if (Math.abs(z - 12) < 24 && Math.abs(x) < 330 || Math.hypot(x, z) < 60) continue; const d = near(x, z)[0]; if (d < 12) continue; if (dice(Math.floor(x / 26) * 7.3 + Math.floor(z / 26) * 3.7) < 0.12) continue; spots[dice(i + 0.5) < 0.68 ? 0 : 1].push([x, land(x, z) - 0.6, z, (0.85 + dice(i + 0.7) * 0.6) * (d < 24 ? 0.65 : 1) * (1 + S(250, 600, r) * 0.9), i]); k++; }
        const pine = new T.ConeGeometry(1.5, 5, 6, 1, true).translate(0, 2.6, 0), ball = new T.IcosahedronGeometry(1.7, 1).scale(1, 1.05, 1).translate(0, 1.7, 0), GREEN = ['#5f9a63', '#6ba872', '#4f8a5c', '#7db57c', '#558f5f', '#457a52'];
        [pine, ball].forEach((geo, t) => { const N = geo.attributes.normal; for (let i = 0; i < N.count; i++) { const v = new T.Vector3(N.getX(i), N.getY(i) + 0.9, N.getZ(i)).normalize(); N.setXYZ(i, v.x, v.y, v.z); } const m = new T.InstancedMesh(geo, leaf, spots[t].length); spots[t].forEach(([x, y, z, s, i], k) => { obj.position.set(x, y, z); obj.rotation.set(0, i, 0); obj.scale.set(s, s * (0.85 + dice(i + 0.2) * 0.4), s); obj.updateMatrix(); m.setMatrixAt(k, obj.matrix); m.setColorAt(k, c.set(GREEN[i % 6])); }); m.frustumCulled = false; all.add(m); });
        // 路面、白邊線、中間虛線、護欄；兩側往下包住，不會露出空隙
        const rp = [], rc = [], rn = [], strip = (k, i, a, ya, b, yb, tint, nx = 0) => { const q = [0, 1].flatMap(e => { const j = (i + e) % k.n, p = k.P[j], s = -Math.sin(k.dir[j]), t = Math.cos(k.dir[j]); return [[p.x + s * a, p.y + ya, p.z + t * a], [p.x + s * b, p.y + yb, p.z + t * b]]; }); c.set(tint); for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } };
        COURSE.forEach(k => { for (let i = 0; i < k.n; i++) { const W = WIDE; strip(k, i, -W, 0, W, 0, '#676c75'); strip(k, i, W, 0, W + 0.7, -4, '#8b9199'); strip(k, i, -W - 0.7, -4, -W, 0, '#8b9199'); for (const s of [-1, 1]) strip(k, i, s * (W - 0.45) - 0.17, 0.09, s * (W - 0.45) + 0.17, 0.09, '#ffffff'); if (i % 4 < 2) strip(k, i, -0.15, 0.09, 0.15, 0.09, '#ffffff'); if (Math.abs(k.bend[i]) > 0.012) { const s = k.bend[i] > 0 ? -1 : 1; strip(k, i, Math.min(s * W, s * (W + 0.35)), 0.9, Math.max(s * W, s * (W + 0.35)), 0.9, i % 4 < 2 ? '#d64a42' : '#ffffff'); } } });
        const r = new T.BufferGeometry(); [['position', rp], ['normal', rn], ['color', rc]].forEach(([n, v]) => r.setAttribute(n, new T.Float32BufferAttribute(v, 3))); tar.side = T.DoubleSide; const roads = new T.Mesh(r, tar); roads.frustumCulled = false; all.add(roads);
        // 路燈：每 30 公尺一盞，只在晚上畫
        const posts = COURSE.flatMap(k => { const l = []; for (let i = 0; i < k.n; i += 10) { const s = k.bend[i] > 0 ? -1 : 1, p = k.P[i]; l.push([p.x - Math.sin(k.dir[i]) * s * 5, p.y, p.z + Math.cos(k.dir[i]) * s * 5]); } return l; });
        [[new T.CylinderGeometry(0.12, 0.16, 7, 5), pole], [new T.BoxGeometry(1.1, 0.35, 1.1), bulb]].forEach(([geo, m], t) => { const e = new T.InstancedMesh(geo, m, posts.length); posts.forEach(([x, y, z], i) => { obj.position.set(x, y + [3.2, 6.8][t], z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); obj.updateMatrix(); e.setMatrixAt(i, obj.matrix); }); e.frustumCulled = false; all.add(e); lamps.push(e); });
        // 路燈照在路上的光：跟著路面一格一格由亮到暗，不會切到路面（兩側再往外淡掉）
        const lp = [], lc = [], bright = i => { const a = i % 10, d = Math.min(a, 10 - a) / 5; return 0.02 + 0.13 * (1 - d * d * (3 - 2 * d)); };
        COURSE.forEach(k => { for (let i = 0; i < k.n; i++) for (const [a, b, u, v] of [[-WIDE - 5, -WIDE, 0, 1], [-WIDE, WIDE, 1, 1], [WIDE, WIDE + 5, 1, 0]]) { const q = [0, 1].flatMap(e => { const j = (i + e) % k.n, p = k.P[j], s = -Math.sin(k.dir[j]), t = Math.cos(k.dir[j]), w = bright(i + e); return [[p.x + s * a, p.y + 0.14, p.z + t * a, w * u], [p.x + s * b, p.y + 0.14, p.z + t * b, w * v]]; }); for (const n of [0, 1, 2, 2, 1, 3]) { lp.push(q[n][0], q[n][1], q[n][2]); lc.push(q[n][3], q[n][3] * 0.72, q[n][3] * 0.42); } } });
        const l = new T.BufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); l.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); const shine = new T.Mesh(l, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); shine.frustumCulled = false; all.add(shine); lamps.push(shine);
        puffs = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(TEAM.length * 2 * PUFF * 3), 3)), smoke); puffs.frustumCulled = false; all.add(puffs);
    }

    /* 追逐：整個山區只有兩台（擁有者 2026-12-26：不要有其他的車，很危險），前後咬著跑，輪流超車；每次打開全景換一條山道；彎越急車尾甩得越開，輪胎冒白煙 */
    const TEAM = [[2, 0]], TURN = [[2, 0.63], [4, 0.03], [1, 0.02], [0, 0.02]], PUFF = 9, SIZE = 1.9, HUE = ['#e07a2c', '#4a4f57'].map(k => new T.Color(k));
    function cars(model) {
        const own = split(model); rally = [own[0], own[1]].map((m, k) => { const g = many(m, TEAM.length, { paint: 'paint', shadow: false }); TEAM.forEach((_, i) => g.color(i, HUE[(i * 2 + k) % HUE.length])); g.batch.forEach(b => { b.visible = false; }); return g; });
        beams = TEAM.flatMap(() => [0, 1]).map(() => { const b = lights(2.15, 0.62, 0.68, 0.2); b.scale.setScalar(SIZE); return b; });
    }
    const spot = {}; function where(k, t) {   // 跑了 t 秒會在哪裡
        t = (t % k.lap + k.lap) % k.lap; let a = 0, b = k.n; while (b - a > 1) { const m = (a + b) >> 1; if (k.time[m] <= t) a = m; else b = m; } const f = (t - k.time[a]) / (k.time[a + 1] - k.time[a]), p = k.P[a], q = k.P[(a + 1) % k.n], j = (a + 1) % k.n, d = Math.atan2(Math.sin(k.dir[j] - k.dir[a]), Math.cos(k.dir[j] - k.dir[a]));
        spot.x = p.x + (q.x - p.x) * f; spot.y = p.y + (q.y - p.y) * f; spot.z = p.z + (q.z - p.z) * f; spot.dir = k.dir[a] + d * f; spot.rise = Math.atan2(q.y - p.y, STEP); spot.bend = k.bend[a] + (k.bend[j] - k.bend[a]) * f; return spot;
    }
    const slide = b => Math.sign(b) * 0.75 * S(0.012, 0.055, Math.abs(b));
    let on = false;
    let trip = -1;
    function show(v) { if (v && !on) { const [c, f] = TURN[++trip % 4]; TEAM[0] = [c, 0, f]; } on = v; if (v && !ready) build(); all.visible = v; if (rally) rally.forEach(g => g.batch.forEach(b => { b.visible = v; })); if (!v) beams.forEach(b => { b.visible = false; }); }
    function run(t, night, tint) {
        if (!on) return; ground.color.copy(tint); leaf.color.copy(tint); tar.emissive.set('#4a5060'); tar.emissiveIntensity = night ? 0.45 : 0; lamps.forEach(m => { m.visible = night; }); if (!rally) return; if (!rally[0].batch[0].visible) show(true); let n = 0;
        TEAM.forEach((e, i) => { if (e[2] !== undefined) { e[1] = e[2] - t / COURSE[e[0]].lap; e.length = 2; } const [c, from] = e, k = COURSE[c],   // 一打開就從看得清楚的那一段開始跑
                 base = t + from * k.lap, swap = 0.62 * Math.sin(t * 0.13 + i * 1.9);
            for (const e of [0, 1]) {
                const mine = base + (e ? -swap : swap), w = where(k, mine), side = (e ? -1 : 1) * 1.75 * (1 - 0.55 * S(0.28, 0.5, Math.abs(swap))) + Math.max(-1, Math.min(1, w.bend * 18)), turn = slide(w.bend), sx = -Math.sin(w.dir), sz = Math.cos(w.dir);
                obj.position.set(w.x + sx * side, w.y + 0.1, w.z + sz * side); obj.rotation.set(0, -w.dir - turn, w.rise); obj.scale.setScalar(SIZE); obj.updateMatrix(); rally[e].set(i, obj.matrix); const b = beams[i * 2 + e]; b.visible = night; b.position.copy(obj.position); b.rotation.copy(obj.rotation);
                for (let j = 0; j < PUFF; j++) { const age = ((t * 9 + i) % 1 + j) / 9, q = where(k, mine - age), skid = !calm && Math.abs(slide(q.bend)) > 0.22, off = side - Math.sign(q.bend) * 1.8; puffs.geometry.attributes.position.setXYZ(n++, q.x - Math.sin(q.dir) * off - Math.cos(q.dir) * 2.6, skid ? q.y + 0.8 + age * 2.4 : -900, q.z + Math.cos(q.dir) * off - Math.sin(q.dir) * 2.6); }
            } }); puffs.geometry.attributes.position.needsUpdate = true; smoke.opacity = night ? 0.3 : 0.75;
    }
    return { show, run, cars, COURSE, land, get on() { return on; } };
};
