/* 全景專用的一座山（擁有者 2026-12-26：店在山腰正中間；後面的山越來越高、前面的越來越低；看得到完整的山；路要細、只要上山跟下山，不要錯綜複雜）。
   只有第一次按「全景」才做出來，平常不佔效能。整座山只有一條路：山下的小廣場 → 店門口 → 山頂的小廣場，兩線道，車子上去再下來。
   車是自己畫的一般車型；不做任何真實車款、車隊、店名、角色，也不放別人的音樂和字樣。單位是公尺，店在原點，山頂在店的正後方。 */
window.cafeAlps = function ({ T, scene, many, split, lights, glow, pole, bulb, calm, small }) {
    const PI = Math.PI, S = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, dice = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
    const STEP = 3, WIDE = 2.7, all = new T.Group(); all.visible = false; let ready = false;
    const fold = (x, z) => { const u = x + 26 * Math.sin(z / 71 + 1), v = z + 22 * Math.sin(x / 63); return 0.5 * (1 - Math.abs(Math.sin(u / 74 + 0.5))) + 0.3 * (1 - Math.abs(Math.sin(v / 58 + u / 160 + 1.1))) + 0.2 * (1 - Math.abs(Math.sin((u - v) / 37))); };
    // 山的高度：一座主峰，店的高度是 0，山頂 250，山腳負 128。後面兩側的遠山更高，前面的小山一座比一座低
    const TOP = -430, cone = u => u < 430 ? 250 - 0.611 * (Math.hypot(u, 26) - 25.4) + 34 * Math.sin(u / 430 * PI) * -1 : -132 * (1 - Math.exp(-(u - 430) / 300)), peak = (x, z, px, pz, h, slope) => h - slope * Math.hypot(x - px, z - pz, 26);
    const PEAKS = [[-600, -700, 262, 0.5], [610, -780, 300, 0.5], [-1080, -960, 380, 0.46], [1120, -1040, 430, 0.46], [-330, 70, -14, 0.42], [350, 110, -26, 0.42], [-290, 215, -48, 0.4], [300, 250, -62, 0.4], [-150, 390, -84, 0.32], [190, 440, -94, 0.32], [-30, 600, -106, 0.28]];
    const raw = (x, z) => {
        const r = Math.hypot(x, z), f = fold(x, z) - 0.55; let h = cone(Math.hypot(x, z - TOP)) + f * (62 - 26 * S(-20, -120, z)) * S(70, 230, r) * S(20, 150, Math.hypot(x, z - TOP));
        for (const [px, pz, t, k] of PEAKS) { const p = peak(x, z, px, pz, t, k) + f * 46, d = h - p; h = d > 24 ? h : d < -24 ? p : Math.max(h, p) + (24 - Math.abs(d)) ** 2 / 96; }
        const flat = Math.max(S(27, 74, Math.abs(x)), S(15, 62, Math.abs(z + 5)));   // 店的平台
        return Math.max(-134 + f * 8, h) * flat;
    };

    /* 唯一的一條山路：由下往上給幾個點。店門口那一段是平的，從左邊來、往右邊上去 */
    const WAY = [[-196, 316], [-120, 296], [-20, 266], [84, 236], [168, 204], [196, 176], [166, 154], [80, 146], [-30, 134], [-120, 108], [-184, 74], [-200, 44], [-172, 24], [-110, 18], [-50, 13], [0, 12.4], [50, 11], [112, 0], [172, -28], [196, -62], [166, -92], [90, -106], [0, -122], [-84, -146], [-138, -180], [-140, -214], [-98, -234], [-36, -248], [34, -270], [74, -302], [66, -340]], LOOP = 6.5;
    const COURSE = [WAY].map(list => {
        const line = new T.CatmullRomCurve3(list.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), m = Math.round(line.getLength() / STEP), C = line.getSpacedPoints(m), N = C.length;
        let h = C.map(p => raw(p.x, p.z)); for (let k = 0; k < 6; k++) h = h.map((_, i) => { let s = 0, w = 0; for (let j = -8; j <= 8; j++) if (h[i + j] !== undefined) { s += h[i + j]; w++; } return s / w; }); h = h.map((v, i) => v * S(36, 80, Math.hypot(C[i].x, C[i].z)));
        const door = C.reduce((m, p, i) => Math.hypot(p.x, p.z) < Math.hypot(C[m].x, C[m].z) ? i : m, 0), steep = 0.42 * STEP;   // 從店門口（高度 0）往山上、山下兩邊推，坡度最多大約 42%（誇張一點，路才會貼著山）
        for (const d of [1, -1]) for (let i = door + d, y = 0; i >= 0 && i < N; i += d) h[i] = y = Math.hypot(C[i].x, C[i].z) < 58 ? 0 : Math.max(y - steep, Math.min(y + steep, h[i])); h[door] = 0; const even = h.map((_, i) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) if (h[i + j] !== undefined) { s += h[i + j]; w++; } return s / w; }); C.forEach((p, i) => { p.y = (Math.hypot(p.x, p.z) < 40 ? 0 : even[i]) + 0.16; });
        const way = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); });
        // 車子走的一圈：靠右上山 → 山頂廣場繞一圈 → 靠右下山 → 山下廣場繞一圈
        const side = 1.3, lane = (i, s) => new T.Vector3(C[i].x - Math.sin(way[i]) * s, C[i].y, C[i].z + Math.cos(way[i]) * s), round = (i, back) => { const d = way[i] + (back ? PI : 0), cx = C[i].x + Math.cos(d) * LOOP, cz = C[i].z + Math.sin(d) * LOOP, l = []; for (let a = 150; a >= -150; a -= 25) { const t = d + a * PI / 180; l.push(new T.Vector3(cx + Math.cos(t) * LOOP * 0.68, C[i].y, cz + Math.sin(t) * LOOP * 0.68)); } return l; };
        const ring = new T.CatmullRomCurve3([...C.map((_, i) => i).filter(i => i % 3 === 0 && i < N - 4).map(i => lane(i, side)), ...round(N - 1), ...C.map((_, i) => N - 1 - i).filter(i => i % 3 === 0 && i > 3 && i < N - 4).map(i => lane(i, -side)), ...round(0, true)], true, 'centripetal'); ring.arcLengthDivisions = 4000;
        const n = Math.round(ring.getLength() / STEP), P = ring.getSpacedPoints(n).slice(0, n), at = i => P[(i % n + n) % n];
        // 每一點的方向、彎的程度（正負＝往哪邊彎）、車速；彎越急開越慢，換算成跑到那一點要幾秒
        const dir = P.map((p, i) => { const a = at(i - 1), b = at(i + 1); return Math.atan2(b.z - a.z, b.x - a.x); }), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let bend = dir.map((_, i) => wrap(dir[(i + 2) % n] - dir[(i - 2 + n) % n]) / (4 * STEP)); const soft = (l, w) => l.map((_, i) => { let s = 0; for (let j = -w; j <= w; j++) s += l[(i + j + n) % n]; return s / (2 * w + 1); }); bend = soft(bend, 1);
        const speed = soft(bend.map(b => Math.max(8, Math.min(27, Math.sqrt(8 / Math.max(0.004, Math.abs(b)))))), 4), time = [0]; for (let i = 0; i < n; i++) time.push(time[i] + STEP / speed[i]);
        return { C, way, N, P, n, dir, bend, time, lap: time[n], ends: [[C[0], way[0] + PI], [C[N - 1], way[N - 1]]].map(([p, d]) => new T.Vector3(p.x + Math.cos(d) * LOOP, p.y, p.z + Math.sin(d) * LOOP)) };
    });
    const DRIVE = (() => { const line = new T.CatmullRomCurve3([[-24, -14.6], [-34, -14.2], [-43, -9], [-47, 1], [-50, 12.6]].map(([x, z]) => new T.Vector3(x, 0.1, z)), false, 'centripetal'), N = 20, C = line.getSpacedPoints(N - 1), way = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); }); return { C, way, N }; })();   // 店後面的進貨車道接到山路，只有短短一段
    const cells = new Map(), CELL = 32, key = (a, b) => a * 4096 + b; [...COURSE, { ...DRIVE, ends: [] }].forEach(c => [...c.C, ...c.ends].forEach(p => { const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }));
    function near(x, z) {   // 最近的山道有多遠、那附近的路面多高
        const a = Math.floor(x / CELL), b = Math.floor(z / CELL); let best = 1e9, sum = 0, w = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of cells.get(key(a + i, b + j)) || []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; const k = 1 / (d + 4) ** 3; sum += p.y * k; w += k; } return [Math.sqrt(best), w ? sum / w : 0];
    }
    const land = (x, z) => { const [d, y] = near(x, z), h = raw(x, z); return d > 26 ? h : y - 0.55 + (h - y + 0.55) * S(LOOP + 3, 25, d); };

    const ground = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), leaf = new T.MeshStandardMaterial({ roughness: 1 }), tar = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), smoke = new T.PointsMaterial({ color: '#ffffff', map: glow.map, size: 5, transparent: true, opacity: 0.3, depthWrite: false }), obj = new T.Object3D(); obj.rotation.order = 'YZX';
    let lamps = [], rally = null, beams = [], puffs = null;
    function build() {
        ready = true; scene.add(all);
        const axis = (a, b, end) => { const l = []; for (let v = a; v <= b; v += 5) l.push(v); for (let g = 7; l[l.length - 1] < end; g *= 1.1) l.push(l[l.length - 1] + g); for (let g = 7; l[0] > -end; g *= 1.1) l.unshift(l[0] - g); return l; }, X = axis(-300, 300, 2300), Z = axis(-460, 380, 2300);
        const pos = [], col = [], idx = [], c = new T.Color(), low = new T.Color('#a3c795'), mid = new T.Color('#6a9f6c'), high = new T.Color('#4b7d5b');
        X.forEach(x => Z.forEach(z => { const y = land(x, z); pos.push(x, y - 0.3, z); c.copy(low).lerp(mid, S(-120, 10, y)).lerp(high, S(10, 190, y)); col.push(c.r, c.g, c.b); }));
        for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const a = i * Z.length + j, b = a + Z.length; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const hill = new T.Mesh(g, ground); hill.frustumCulled = false; all.add(hill);
        // 樹：尖的和圓的兩種，離路一段距離；遠處長得疏一點、大一點
        const spots = [[], []], want = small ? 11000 : 30000; for (let i = 0, k = 0; k < want && i < want * 3; i++) { const a = dice(i * 3.1) * 2 * PI, r = 34 + 760 * Math.pow(dice(i * 3.1 + 1), 0.7), x = Math.sin(a) * r, z = Math.cos(a) * r - 60; if (Math.abs(x) < 38 && z > -26 && z < 46) continue; const d = near(x, z)[0]; if (d < 15 || Math.hypot(x / 1.3, z) < 50 || COURSE[0].ends.some(p => Math.hypot(p.x - x, p.z - z) < 13)) continue; if (dice(Math.floor(x / 26) * 7.3 + Math.floor(z / 26) * 3.7) < 0.12) continue; spots[dice(i + 0.5) < 0.68 ? 0 : 1].push([x, land(x, z) - 0.6, z, (0.85 + dice(i + 0.7) * 0.6) * (d < 16 ? 0.65 : 1) * (1 + S(250, 700, r) * 0.9), i]); k++; }
        const pine = new T.ConeGeometry(1.5, 5, 6, 1, true).translate(0, 2.6, 0), ball = new T.IcosahedronGeometry(1.7, 1).scale(1, 1.05, 1).translate(0, 1.7, 0), GREEN = ['#5f9a63', '#6ba872', '#4f8a5c', '#7db57c', '#558f5f', '#457a52'];
        [pine, ball].forEach((geo, t) => { const N = geo.attributes.normal; for (let i = 0; i < N.count; i++) { const v = new T.Vector3(N.getX(i), N.getY(i) + 0.9, N.getZ(i)).normalize(); N.setXYZ(i, v.x, v.y, v.z); } const m = new T.InstancedMesh(geo, leaf, spots[t].length); spots[t].forEach(([x, y, z, s, i], k) => { obj.position.set(x, y, z); obj.rotation.set(0, i, 0); obj.scale.set(s, s * (0.85 + dice(i + 0.2) * 0.4), s); obj.updateMatrix(); m.setMatrixAt(k, obj.matrix); m.setColorAt(k, c.set(GREEN[i % 6])); }); m.frustumCulled = false; all.add(m); });
        // 路面、白邊線、中間虛線、護欄；兩側往下包住，不會露出空隙
        const rp = [], rc = [], rn = [], strip = (k, i, a, ya, b, yb, tint, nx = 0) => { const q = [0, 1].flatMap(e => { const j = Math.min(i + e, k.N - 1), p = k.C[j], s = -Math.sin(k.way[j]), t = Math.cos(k.way[j]); return [[p.x + s * a, p.y + ya, p.z + t * a], [p.x + s * b, p.y + yb, p.z + t * b]]; }); c.set(tint); for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } };
        for (let i = 0; i < DRIVE.N - 1; i++) strip(DRIVE, i, -2.6, -0.06, 2.6, -0.06, '#676c75');
        COURSE.forEach(k => {
            for (let i = 0; i < k.N - 1; i++) { const W = WIDE; strip(k, i, -W, 0, W, 0, '#676c75'); strip(k, i, W, 0, W + 0.5, -3, '#8b9199'); strip(k, i, -W - 0.5, -3, -W, 0, '#8b9199'); for (const s of [-1, 1]) strip(k, i, s * (W - 0.3) - 0.12, 0.07, s * (W - 0.3) + 0.12, 0.07, '#ffffff'); if (i % 4 < 2) strip(k, i, -0.11, 0.07, 0.11, 0.07, '#ffffff'); }
            c.set('#676c75'); k.ends.forEach(p => { for (let i = 0; i < 28; i++) { const [a, b] = [i, i + 1].map(v => v / 28 * 2 * PI), R = LOOP + 1.6; for (const [x, y, z] of [[0, 0.03, 0], [Math.sin(a) * R, 0.03, Math.cos(a) * R], [Math.sin(b) * R, 0.03, Math.cos(b) * R]]) { rp.push(p.x + x, p.y + y, p.z + z); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } } });   // 山頂、山下的迴轉小廣場
        });
        const r = new T.BufferGeometry(); [['position', rp], ['normal', rn], ['color', rc]].forEach(([n, v]) => r.setAttribute(n, new T.Float32BufferAttribute(v, 3))); tar.side = T.DoubleSide; const roads = new T.Mesh(r, tar); roads.frustumCulled = false; all.add(roads);
        // 路燈：每 30 公尺一盞，只在晚上畫
        const posts = COURSE.flatMap(k => { const l = []; for (let i = 0; i < k.N; i += 10) { const p = k.C[i]; l.push([p.x - Math.sin(k.way[i]) * 3.4, p.y, p.z + Math.cos(k.way[i]) * 3.4]); } return l; });
        [[new T.CylinderGeometry(0.1, 0.13, 6, 5), pole], [new T.BoxGeometry(0.9, 0.3, 0.9), bulb]].forEach(([geo, m], t) => { const e = new T.InstancedMesh(geo, m, posts.length); posts.forEach(([x, y, z], i) => { obj.position.set(x, y + [2.8, 5.8][t], z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); obj.updateMatrix(); e.setMatrixAt(i, obj.matrix); }); e.frustumCulled = false; all.add(e); lamps.push(e); });
        // 路燈照在路上的光：跟著路面一格一格由亮到暗，不會切到路面（兩側再往外淡掉）
        const lp = [], lc = [], bright = i => { const a = i % 10, d = Math.min(a, 10 - a) / 5; return 0.02 + 0.13 * (1 - d * d * (3 - 2 * d)); };
        COURSE.forEach(k => { for (let i = 0; i < k.N - 1; i++) for (const [a, b, u, v] of [[-WIDE - 3, -WIDE, 0, 1], [-WIDE, WIDE, 1, 1], [WIDE, WIDE + 3, 1, 0]]) { const q = [0, 1].flatMap(e => { const j = Math.min(i + e, k.N - 1), p = k.C[j], s = -Math.sin(k.way[j]), t = Math.cos(k.way[j]), w = bright(i + e); return [[p.x + s * a, p.y + 0.14, p.z + t * a, w * u], [p.x + s * b, p.y + 0.14, p.z + t * b, w * v]]; }); for (const n of [0, 1, 2, 2, 1, 3]) { lp.push(q[n][0], q[n][1], q[n][2]); lc.push(q[n][3], q[n][3] * 0.72, q[n][3] * 0.42); } } });
        const l = new T.BufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); l.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); const shine = new T.Mesh(l, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); shine.frustumCulled = false; all.add(shine); lamps.push(shine);
        puffs = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(TEAM.length * 2 * PUFF * 3), 3)), smoke); puffs.frustumCulled = false; all.add(puffs);
    }

    /* 追逐：整座山只有兩台（擁有者 2026-12-26：不要有其他的車，很危險），一前一後靠右上山、繞過山頂再下山；彎越急車尾甩得越開，輪胎冒白煙 */
    const TEAM = [[0, 0]], TURN = [0.17, 0.3, 0.62, 0.05], PUFF = 9, SIZE = 1.35, HUE = ['#f4f4f2', '#1d1d1f'].map(k => new T.Color(k));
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
    function show(v) { if (v && !on) { TEAM[0] = [0, 0, TURN[++trip % 4]]; } on = v; if (v && !ready) build(); all.visible = v; if (rally) rally.forEach(g => g.batch.forEach(b => { b.visible = v; })); if (!v) beams.forEach(b => { b.visible = false; }); }
    function run(t, night, tint) {
        if (!on) return; ground.color.copy(tint); leaf.color.copy(tint); tar.emissive.set('#4a5060'); tar.emissiveIntensity = night ? 0.45 : 0; lamps.forEach(m => { m.visible = night; }); if (!rally) return; if (!rally[0].batch[0].visible) show(true); let n = 0;
        TEAM.forEach((e, i) => { if (e[2] !== undefined) { e[1] = e[2] - t / COURSE[e[0]].lap; e.length = 2; } const [c, from] = e, k = COURSE[c],   // 一打開就從看得清楚的那一段開始跑
                 base = t + from * k.lap, gap = 1 + 0.18 * Math.sin(t * 0.23 + i);
            for (const e of [0, 1]) {
                const mine = base - e * gap, w = where(k, mine), side = 0, turn = slide(w.bend), sx = -Math.sin(w.dir), sz = Math.cos(w.dir);
                obj.position.set(w.x + sx * side, w.y + 0.1, w.z + sz * side); obj.rotation.set(0, -w.dir - turn, w.rise); obj.scale.setScalar(SIZE); obj.updateMatrix(); rally[e].set(i, obj.matrix); const b = beams[i * 2 + e]; b.visible = night; b.position.copy(obj.position); b.rotation.copy(obj.rotation);
                for (let j = 0; j < PUFF; j++) { const age = ((t * 9 + i) % 1 + j) / 9, q = where(k, mine - age), skid = !calm && Math.abs(slide(q.bend)) > 0.22, off = side - Math.sign(q.bend) * 1.2; puffs.geometry.attributes.position.setXYZ(n++, q.x - Math.sin(q.dir) * off - Math.cos(q.dir) * 1.9, skid ? q.y + 0.8 + age * 2.4 : -900, q.z + Math.cos(q.dir) * off - Math.sin(q.dir) * 1.9); }
            } }); puffs.geometry.attributes.position.needsUpdate = true; smoke.opacity = night ? 0.3 : 0.75;
    }
    return { show, run, cars, COURSE, land, where, get on() { return on; } };
};
