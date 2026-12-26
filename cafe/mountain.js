/* 全景專用的一座山（擁有者 2026-12-26：店在山腰正中間；後面的山越來越高、前面的越來越低；看得到完整的山；路要細、只要上山跟下山，不要錯綜複雜）。
   只有第一次按「全景」才做出來，平常不佔效能。整座山只有一條路：山下的小廣場 → 繞過店的後面 → 山頂的小廣場，兩線道，車子上去再下來。
   車是自己畫的一般車型；不做任何真實車款、車隊、店名、角色，也不放別人的音樂和字樣。單位是公尺，店在原點，山頂在店的正後方。 */
window.cafeAlps = function ({ T, scene, many, split, lights, glow, pole, bulb, calm, small }) {
    const PI = Math.PI, S = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, dice = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
    const STEP = 3, WIDE = 2.7, all = new T.Group(); all.visible = false; let ready = false;
    // 平滑的隨機高低，疊三層、取稜線，像水沖出來的山脊和山溝
    const rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10); return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b; };
    const edge = v => 1 - Math.sqrt((v * 2 - 1) ** 2 + 0.006), fold = (x, z) => { const a = x + 40 * noise(x / 90 + 7, z / 90), b = z + 40 * noise(x / 90, z / 90 + 31); return 0.62 * edge(noise(a / 118, b / 150)) + 0.27 * edge(noise(a / 58 + 19, b / 70)) + 0.11 * edge(noise(a / 27, b / 30 + 5)); };
    // 山的骨架：一條連綿的主稜線（左右越遠越高），從山頂往前伸出兩道越來越低的支稜。店在正中間的山腰，高度是 0
    const SPINE = [
        [[-1500, -1250, 430], [-1050, -960, 372], [-760, -800, 268], [-540, -680, 288], [-300, -520, 176], [-120, -455, 214], [0, -430, 262], [130, -462, 206], [320, -560, 184], [560, -720, 312], [800, -850, 290], [1100, -1010, 420], [1560, -1300, 470]],
        [[-120, -455, 214], [-250, -330, 128], [-330, -190, 72], [-420, -40, 24], [-470, 130, -22], [-440, 300, -66], [-360, 470, -100]],
        [[130, -462, 206], [262, -340, 122], [352, -190, 64], [430, -30, 14], [500, 140, -30], [470, 320, -74], [380, 500, -106]],
        [[-540, -680, 288], [-640, -430, 150], [-760, -180, 60], [-860, 120, -30]], [[560, -720, 312], [680, -440, 160], [800, -170, 64], [900, 140, -34]]
    ];
    const crest = (x, z) => { let best = -999, two = -999; for (const l of SPINE) { let h = -999; for (let i = 0; i < l.length - 1; i++) { const [ax, az, ah] = l[i], [bx, bz, bh] = l[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t), y = ah + (bh - ah) * (t * t * (3 - 2 * t) * 0.5 + t * 0.5) - 0.7 * (Math.hypot(d, 10) - 10); if (y > h) h = y; } if (h > best) { two = best; best = h; } else if (h > two) two = h; } const k = Math.max(0, 26 - best + two); return best + k * k / 104; };
    const face = (x, z) => { const u = Math.hypot(x * 1.12, z + 430); return u < 430 ? 262 * (1 - u / 430) ** 1.12 : -134 * (1 - Math.exp(-(u - 430) / 290)); };   // 店這一面的山坡
    const raw = (x, z) => {
        const r = Math.hypot(x, z), a = face(x, z), b = crest(x, z), k = Math.max(0, 36 - Math.abs(a - b)), h = Math.max(a, b) + k * k / 144, calm = S(50, 210, r);
        const flat = Math.max(S(27, 74, Math.abs(x)), S(15, 60, Math.abs(z + 5)));   // 店的平台
        return Math.max(-136 + fold(x, z) * 10, h + (fold(x, z) - 0.62) * (26 + 50 * S(-60, 200, h)) * calm) * flat;
    };

    /* 唯一的一條山路：由下往上給幾個點。從左邊上來、繞過店的後面再往上，**不經過店門口**（擁有者 2026-12-26） */
    const WAY = [[-196, 316], [-120, 296], [-20, 266], [84, 236], [168, 204], [196, 176], [166, 154], [80, 146], [-30, 134], [-120, 108], [-184, 74], [-204, 40], [-184, 8], [-134, -18], [-80, -37], [0, -52], [80, -64], [150, -78], [190, -99], [186, -125], [146, -140], [76, -149], [0, -161], [-76, -181], [-122, -208], [-122, -238], [-84, -256], [-30, -270], [30, -290], [64, -316], [58, -348]], LOOP = 6.5;
    const COURSE = [WAY].map(list => {
        const line = new T.CatmullRomCurve3(list.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), m = Math.round(line.getLength() / STEP), C = line.getSpacedPoints(m), N = C.length;
        let h = C.map(p => raw(p.x, p.z)); for (let k = 0; k < 6; k++) h = h.map((_, i) => { let s = 0, w = 0; for (let j = -8; j <= 8; j++) if (h[i + j] !== undefined) { s += h[i + j]; w++; } return s / w; });
        const door = C.reduce((m, p, i) => Math.hypot(p.x, p.z) < Math.hypot(C[m].x, C[m].z) ? i : m, 0), steep = 0.42 * STEP;   // 從店後面那一點往山上、山下兩邊推，坡度最多大約 42%（誇張一點，路才會貼著山）
        for (const d of [1, -1]) for (let i = door + d, y = h[door]; i >= 0 && i < N; i += d) h[i] = y = Math.max(y - steep, Math.min(y + steep, h[i])); const even = h.map((_, i) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) if (h[i + j] !== undefined) { s += h[i + j]; w++; } return s / w; }); C.forEach((p, i) => { p.y = even[i] + 0.16; });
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
    const DRIVE = (() => { const J = COURSE[0].C.reduce((m, p) => Math.hypot(p.x + 92, p.z + 33) < Math.hypot(m.x + 92, m.z + 33) ? p : m), line = new T.CatmullRomCurve3([[-24, -14.6, 0.1], [-36, -14.6, 0.1], [-52, -16, 1], [-70, -22, J.y * 0.6], [J.x, J.z, J.y - 0.03]].map(([x, z, y]) => new T.Vector3(x, y, z)), false, 'centripetal'), N = 24, C = line.getSpacedPoints(N - 1), way = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; return Math.atan2(b.z - a.z, b.x - a.x); }); return { C, way, N }; })();   // 店後面的進貨車道接到山路，只有短短一段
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
        const axis = (a, b, end, s) => { const l = []; for (let v = a; v <= b; v += s) l.push(v); for (let g = s * 1.3; l[l.length - 1] < end; g *= 1.075) l.push(l[l.length - 1] + g); for (let g = s * 1.3; l[0] > -end; g *= 1.075) l.unshift(l[0] - g); return l; }, D = small ? 6 : 4, X = axis(-330, 330, 2300, D), Z = axis(-500, 360, 2300, D), J = Z.length;
        const pos = [], col = [], idx = [], c = new T.Color(), c2 = new T.Color(), H = []; X.forEach(x => Z.forEach(z => { const y = land(x, z) - 0.3; H.push(y); pos.push(x, y, z); }));
        for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < J - 1; j++) { const a = i * J + j, b = a + J; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        // 顏色：草坡淺、樹林深、越高越偏藍綠；再照坡面朝向和山溝深淺加明暗，稜線才看得清楚
        const N = g.attributes.normal, MEADOW = ['#9cc78a', '#86b97f', '#71a677'].map(k => new T.Color(k)), WOOD = ['#74a968', '#558f5e', '#3f7a58'].map(k => new T.Color(k)), wood = (x, z, y) => { const n = 0.6 * noise(x / 85 + 3, z / 85 + 9) + 0.4 * noise(x / 34, z / 34 + 17), r = Math.hypot(x, z * 1.1); return S(0.4, 0.52, n + 0.16 * S(-30, 120, y) + 0.12 * S(300, 520, r) - 0.5 * S(95, 48, r)); };
        const paint = (out, x, y, z, m, shade) => { const t = S(-130, 20, y), u = S(20, 230, y); out.copy(MEADOW[0]).lerp(MEADOW[1], t).lerp(MEADOW[2], u); c2.copy(WOOD[0]).lerp(WOOD[1], t).lerp(WOOD[2], u); out.lerp(c2, m).multiplyScalar(shade); };
        const tone = (i, j) => { const k = i * J + j, a = H[Math.max(0, i - 3) * J + j], b = H[Math.min(X.length - 1, i + 3) * J + j], d = H[i * J + Math.max(0, j - 3)], e = H[i * J + Math.min(J - 1, j + 3)], w = X[Math.min(X.length - 1, i + 3)] - X[Math.max(0, i - 3)], hump = (H[k] - (a + b + d + e) / 4) / w; return Math.max(0.6, Math.min(1.22, 0.7 + 0.42 * Math.max(0, N.getX(k) * -0.55 + N.getY(k) * 0.6 + N.getZ(k) * 0.42) + 1.5 * hump)); }, shades = [];
        X.forEach((x, i) => Z.forEach((z, j) => { const k = i * J + j, m = tone(i, j); shades.push(m); paint(c, x, H[k], z, wood(x, z, H[k]) * 0.9, m); col.push(c.r, c.g, c.b); }));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); const hill = new T.Mesh(g, ground); hill.frustumCulled = false; all.add(hill);
        // 樹：排得均勻、長成一片一片的樹林，中間留乾淨的草坡；顏色跟著所在的山坡走，遠看是整片柔順的綠，不會一點一點很碎（擁有者 2026-12-26：樹看起來很破爛）
        const spots = [[], []], find = (l, v) => { let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= v) a = m; else b = m; } return v - l[a] < l[b] - v ? a : b; };
        const plant = (x0, x1, z0, z1, gap, size, skip) => { for (let x = x0, i = 0; x < x1; x += gap, i++) for (let z = z0, j = 0; z < z1; z += gap, j++) { const q = i * 517 + j * 3.3 + gap, px = x + (dice(q) - 0.5) * gap * 0.8 + (j % 2) * gap * 0.5, pz = z + (dice(q + 1) - 0.5) * gap * 0.8; if (skip && skip(px, pz)) continue; const y = land(px, pz), m = wood(px, pz, y); if (m < 0.35 + 0.4 * dice(q + 2)) continue; const d = near(px, pz)[0]; if (d < 14 || Math.hypot(px / 1.35, pz) < 46 || COURSE[0].ends.some(p => Math.hypot(p.x - px, p.z - pz) < 14)) continue;
            spots[noise(px / 60 + 50, pz / 60) + 0.25 * (dice(q + 3) - 0.5) + 0.12 * S(0, 150, y) > 0.5 ? 0 : 1].push([px, y - 0.5, pz, size * (0.82 + 0.36 * dice(q + 4)) * (0.7 + 0.3 * S(0.35, 0.9, m)) * (0.6 + 0.4 * S(14, 40, d)), q, m, shades[find(X, px) * J + find(Z, pz)]]); } };
        const inner = (x, z) => Math.abs(x) < 330 && z > -500 && z < 330, G = small ? 8.4 : 6.2; plant(-330, 330, -500, 330, G, G / 5.2); plant(-820, 820, -900, 470, G * 1.8, G / 2.9, inner);
        const profile = (l, n) => { const g = new T.LatheGeometry(l.map(([r, y]) => new T.Vector2(r, y)), n); const P = g.attributes.position, N = g.attributes.normal, k = []; for (let i = 0; i < P.count; i++) { const v = new T.Vector3(N.getX(i) * 0.55, Math.abs(N.getY(i)) * 0.5 + 0.8, N.getZ(i) * 0.55).normalize(); N.setXYZ(i, v.x, v.y, v.z); const q = 0.72 + 0.36 * Math.min(1, P.getY(i) / l[l.length - 1][1]); k.push(q, q, q); } g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); return g; };
        const pine = profile([[0, -0.3], [1.75, 0.5], [1.5, 1.7], [0.95, 3.6], [0.4, 5.3], [0, 6.1]], 7), ball = profile([[0, -0.3], [1.7, 0.5], [2.15, 1.7], [1.85, 2.9], [1.05, 3.8], [0, 4.15]], 8); leaf.vertexColors = true; leaf.side = T.DoubleSide;
        [pine, ball].forEach((geo, t) => { const m = new T.InstancedMesh(geo, leaf, spots[t].length); spots[t].forEach(([x, y, z, s, i, w, k], n) => { obj.position.set(x, y, z); obj.rotation.set(0, i, 0); obj.scale.set(s, s * (0.92 + dice(i + 0.2) * 0.22), s); obj.updateMatrix(); m.setMatrixAt(n, obj.matrix); paint(c, x, y, z, 1, k * (1.02 + 0.14 * (dice(i + 0.4) - 0.5) + (t ? 0.07 : -0.03))); m.setColorAt(n, c); }); m.frustumCulled = false; all.add(m); });
        // 路面、白邊線、中間虛線、護欄；兩側往下包住，不會露出空隙
        const rp = [], rc = [], rn = [], strip = (k, i, a, ya, b, yb, tint, nx = 0) => { const q = [0, 1].flatMap(e => { const j = Math.min(i + e, k.N - 1), p = k.C[j], s = -Math.sin(k.way[j]), t = Math.cos(k.way[j]); return [[p.x + s * a, p.y + ya, p.z + t * a], [p.x + s * b, p.y + yb, p.z + t * b]]; }); c.set(tint); for (const v of [0, 1, 2, 2, 1, 3]) { rp.push(...q[v]); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } };
        for (let i = 0; i < DRIVE.N - 1; i++) strip(DRIVE, i, -2.6, -0.06, 2.6, -0.06, '#676c75');
        COURSE.forEach(k => {
            for (let i = 0; i < k.N - 1; i++) { const W = WIDE; strip(k, i, -W, 0, W, 0, '#676c75'); strip(k, i, W, 0, W + 0.5, -3, '#8b9199'); strip(k, i, -W - 0.5, -3, -W, 0, '#8b9199'); for (const s of [-1, 1]) strip(k, i, s * (W - 0.3) - 0.12, 0.07, s * (W - 0.3) + 0.12, 0.07, '#ffffff'); if (i % 4 < 2) strip(k, i, -0.11, 0.07, 0.11, 0.07, '#ffffff'); }
            c.set('#676c75'); k.ends.forEach(p => { for (let i = 0; i < 28; i++) { const [a, b] = [i, i + 1].map(v => v / 28 * 2 * PI), R = LOOP + 1.6; for (const [x, y, z] of [[0, 0.03, 0], [Math.sin(a) * R, 0.03, Math.cos(a) * R], [Math.sin(b) * R, 0.03, Math.cos(b) * R]]) { rp.push(p.x + x, p.y + y, p.z + z); rn.push(0, 1, 0); rc.push(c.r, c.g, c.b); } } });   // 山頂、山下的迴轉小廣場
        });
        const r = new T.BufferGeometry(); [['position', rp], ['normal', rn], ['color', rc]].forEach(([n, v]) => r.setAttribute(n, new T.Float32BufferAttribute(v, 3))); tar.side = T.DoubleSide; const roads = new T.Mesh(r, tar); roads.frustumCulled = false; all.add(roads);
        // 路燈：從山下到山頂每 24 公尺一盞，兩頭的小廣場和進貨車道也有；只在晚上畫
        const posts = COURSE.flatMap(k => { const l = []; for (let i = 0; i < k.N; i += 8) { const p = k.C[i]; l.push([p.x - Math.sin(k.way[i]) * 3.4, p.y, p.z + Math.cos(k.way[i]) * 3.4]); } k.ends.forEach(p => { for (let a = 0; a < 3; a++) l.push([p.x + Math.sin(a * 2.1) * 9, p.y, p.z + Math.cos(a * 2.1) * 9]); }); return l; }); for (const i of [8, 16]) { const p = DRIVE.C[i]; posts.push([p.x + 0.4, p.y, p.z - 3.4]); }
        [[new T.CylinderGeometry(0.1, 0.13, 6, 5), pole], [new T.BoxGeometry(0.9, 0.3, 0.9), bulb]].forEach(([geo, m], t) => { const e = new T.InstancedMesh(geo, m, posts.length); posts.forEach(([x, y, z], i) => { obj.position.set(x, y + [2.8, 5.8][t], z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); obj.updateMatrix(); e.setMatrixAt(i, obj.matrix); }); e.frustumCulled = false; all.add(e); lamps.push(e); });
        // 每盞燈外面一圈暖光，遠遠看得出整條山路的樣子（擁有者 2026-12-26：晚上整座山要有路燈，現在有點暗）
        const halo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(posts.flatMap(([x, y, z]) => [x, y + 5.6, z]), 3)), new T.PointsMaterial({ map: glow.map, color: '#ffb85c', size: 24, transparent: true, opacity: 1, depthWrite: false, blending: T.AdditiveBlending, fog: false })); halo.frustumCulled = false; all.add(halo); lamps.push(halo);
        // 路燈照在路上的光：跟著路面一格一格由亮到暗，不會切到路面（兩側再往外淡掉）
        const lp = [], lc = [], bright = i => { const a = i % 8, d = Math.min(a, 8 - a) / 4; return 0.13 + 0.34 * (1 - d * d * (3 - 2 * d)); };
        COURSE.forEach(k => { for (let i = 0; i < k.N - 1; i++) for (const [a, b, u, v] of [[-WIDE - 6, -WIDE, 0, 1], [-WIDE, WIDE, 1, 1], [WIDE, WIDE + 6, 1, 0]]) { const q = [0, 1].flatMap(e => { const j = Math.min(i + e, k.N - 1), p = k.C[j], s = -Math.sin(k.way[j]), t = Math.cos(k.way[j]), w = bright(i + e); return [[p.x + s * a, p.y + 0.14, p.z + t * a, w * u], [p.x + s * b, p.y + 0.14, p.z + t * b, w * v]]; }); for (const n of [0, 1, 2, 2, 1, 3]) { lp.push(q[n][0], q[n][1], q[n][2]); lc.push(q[n][3], q[n][3] * 0.72, q[n][3] * 0.42); } } });
        const l = new T.BufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); l.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); const shine = new T.Mesh(l, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); shine.frustumCulled = false; all.add(shine); lamps.push(shine);
        puffs = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(TEAM.length * 2 * PUFF * 3), 3)), smoke); puffs.frustumCulled = false; all.add(puffs);
    }

    /* 追逐：整座山只有兩台（擁有者 2026-12-26：不要有其他的車，很危險），一前一後靠右上山、繞過山頂再下山；彎越急車尾甩得越開，輪胎冒白煙 */
    const TEAM = [[0, 0]], TURN = [0.17, 0.3, 0.62, 0.05], PUFF = 9, SIZE = 1.35, HUE = ['#f4f4f2', '#1d1d1f'].map(k => new T.Color(k));
    function cars(model) {
        const own = split(model); rally = [own[0], own[1]].map((m, k) => { const g = many(m, TEAM.length, { paint: 'paint', shadow: false }); TEAM.forEach((_, i) => g.color(i, HUE[(i * 2 + k) % HUE.length])); g.batch.forEach(b => { b.visible = false; }); return g; });
        daily = own.slice(0, 3).map(m => { const g = many(m, 14, { paint: 'paint', shadow: false }); g.count(0); return g; }); beams = TEAM.flatMap(() => [0, 1]).map(() => { const b = lights(2.15, 0.62, 0.68, 0.2); b.scale.setScalar(SIZE); return b; });
    }
    const spot = {}; function where(k, t) {   // 跑了 t 秒會在哪裡
        t = (t % k.lap + k.lap) % k.lap; let a = 0, b = k.n; while (b - a > 1) { const m = (a + b) >> 1; if (k.time[m] <= t) a = m; else b = m; } const f = (t - k.time[a]) / (k.time[a + 1] - k.time[a]), p = k.P[a], q = k.P[(a + 1) % k.n], j = (a + 1) % k.n, d = Math.atan2(Math.sin(k.dir[j] - k.dir[a]), Math.cos(k.dir[j] - k.dir[a]));
        spot.x = p.x + (q.x - p.x) * f; spot.y = p.y + (q.y - p.y) * f; spot.z = p.z + (q.z - p.z) * f; spot.dir = k.dir[a] + d * f; spot.rise = Math.atan2(q.y - p.y, STEP); spot.bend = k.bend[a] + (k.bend[j] - k.bend[a]) * f; return spot;
    }
    const slide = b => Math.sign(b) * 0.75 * S(0.012, 0.055, Math.abs(b));
    let on = false, daily = null;
    let trip = -1;
    function show(v) { if (v && !on) { TEAM[0] = [0, 0, TURN[++trip % 4]]; } on = v; if (v && !ready) build(); all.visible = v; if (rally) rally.forEach(g => g.batch.forEach(b => { b.visible = v; })); if (!v) beams.forEach(b => { b.visible = false; }); if (!v && daily) daily.forEach(g => g.count(0)); }
    /* 白天：一般車流，慢慢開，台數照這個時段（擁有者 2026-12-26：飆車只有晚上） */
    const TINT = ['#ffffff', '#1d1d1f', '#8e939b', '#d5d9df', '#3a3f48', '#2f4566', '#7a2f35'].map(k => new T.Color(k));
    function usual(t, busy) {
        const k = COURSE[0], each = [0, 0, 0], many = Math.round(12 * busy), slow = 0.5;
        for (let i = 0; i < many; i++) { const w = where(k, t * slow + (i * 5 % 12 + 0.6 * dice(i)) / 12 * k.lap), g = i % 3, j = each[g]++; obj.position.set(w.x, w.y + 0.1, w.z); obj.rotation.set(0, -w.dir, w.rise); obj.scale.setScalar(SIZE); obj.updateMatrix(); daily[g].set(j, obj.matrix); daily[g].color(j, TINT[(i * 3) % TINT.length]); }
        daily.forEach((g, i) => g.count(each[i]));
    }
    function run(t, night, tint, dark = 0, busy = 0.5) {
        if (!on) return; ground.color.copy(tint).multiplyScalar(1 + 2.4 * dark); leaf.color.copy(ground.color); tar.emissive.set('#4a5060'); tar.emissiveIntensity = night ? 0.45 : 0; lamps.forEach(m => { m.visible = night; }); if (!rally) return; if (!rally[0].batch[0].visible) show(true); let n = 0; puffs.visible = night; rally.forEach(g => g.count(night ? TEAM.length : 0)); if (!night) { beams.forEach(b => { b.visible = false; }); return usual(t, busy); } daily.forEach(g => g.count(0));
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
