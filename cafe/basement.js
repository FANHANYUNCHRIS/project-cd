/* 地下一樓：員工停車場（擁有者 2026-12-27：後面的停車場改到地下一樓、左下角加 B1）。
   自己一個場景，只有按 B1 才畫，平常完全不佔效能。尺寸單位公尺，和樓上同一組座標，地板 y＝0：
   外框 16 × 16（牆厚 0.4），平面圖 design/plans/cube/0；5 格車位，每格 2.5 × 5.5，中間那格是無障礙（長 6、旁邊 1.5 下車區）；車道寬 6；
   車道口在右後方，寬 4、淨高 2.1，進來先停再開、有凸面鏡，內側轉彎半徑 5；電梯、安全梯在左後方，和樓上同一個位置；右邊還有第二座逃生梯直通戶外；機房、配電各自是一間防火的房間。
   只是示意，真的要蓋須由建築師、技師確認 */
window.cafeBasement = function (T, font) {
    const scene = new T.Scene(), PI = Math.PI, X = 7.6, Z0 = -10, Z1 = 5.2, H = 2.9, ZM = (Z0 + Z1) / 2; scene.background = new T.Color('#e6e9ed');
    const mat = (color, roughness = 0.7, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more }), glow = color => new T.MeshBasicMaterial({ color });
    const M = { wall: mat('#f6f7f8', 0.85), floor: mat('#cfd4d9', 0.42), lane: mat('#bcc2c9', 0.42), line: mat('#ffffff', 0.7), ink: mat('#1d1d1f', 0.5), steel: mat('#c3c8ce', 0.35), door: mat('#e9ebee', 0.45), base: mat('#aab1b9', 0.9), cyan: glow('#3ccfd3'), red: mat('#d8343c', 0.5), ramp: mat('#8f959c', 0.9) };
    const cube = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), o = new T.Object3D();
    // 一次擺好多個方塊：[x, 底的高度, z, 寬, 高, 深]
    const put = (m, list, to = scene, cast = true) => { const e = new T.InstancedMesh(cube, m, list.length); list.forEach(([x, y, z, w, h, d], i) => { o.position.set(x, y, z); o.scale.set(w, h, d); o.updateMatrix(); e.setMatrixAt(i, o.matrix); }); e.frustumCulled = false; e.castShadow = cast; e.receiveShadow = true; to.add(e); return e; };
    const sign = (w, h, x, y, z, ry, to, draw, flat) => { const c = document.createElement('canvas'); c.width = Math.round(Math.min(1024, w * 420)); c.height = Math.round(c.width * h / w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const g = c.getContext('2d'), paint = () => { g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }; paint(); document.fonts.load('700 40px "CD Sans TC"', '員工停車場安全出口電梯機房配電車道限高公尺再開無障礙位').then(paint).catch(() => {}); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, z); if (flat) m.rotation.set(-PI / 2, 0, ry); else m.rotation.y = ry; to.add(m); return m; };
    const label = (text, bg, ink) => (g, w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 700, h * 0.6); g.fillText(text, w / 2, h * 0.53, w * 0.92); };

    // 地板、車道、車格線
    put(M.base, [[0, -0.5, ZM, 2 * X + 0.8, 0.48, Z1 - Z0 + 0.8]]); put(M.floor, [[0, -0.02, ZM, 2 * X, 0.02, Z1 - Z0]], scene, false); put(M.lane, [[0, 0, -3.3, 2 * X, 0.02, 6]], scene, false);
    const BAY = [-6.35, -3.85, -0.85, 3.65, 6.15];
    put(M.line, [...[-7.55, -5.1, -2.65, 2.4, 4.9, 7.4].map(x => [x, 0.004, 2.45, 0.1, 0.03, 5.5]), ...[-2.05, 0.4, 1.86].map(x => [x, 0.004, 2.2, 0.1, 0.03, 6]), ...Array.from({ length: 7 }, (_, i) => [1.13, 0.004, -0.4 + i * 0.86, 1.4, 0.03, 0.1]), ...Array.from({ length: 7 }, (_, i) => [0.25, 0.007, -5.85 + i * 0.8, 1.3, 0.03, 0.4]), [5.6, 0.004, -8.75, 3.6, 0.03, 0.3]], scene, false);   // 車格、下車區、走到電梯的斑馬線、進來先停的停止線
    BAY.forEach((x, i) => sign(0.7, 0.7, x, 0.045, -0.75 - (i === 2 ? 0.45 : 0), 0, scene, label(String(i + 1), null, '#ffffff'), true));
    sign(1.7, 0.42, 5.6, 0.045, -8.2, 0, scene, label('停車再開', null, '#ffffff'), true); sign(1.5, 0.4, -0.85, 0.05, 0.2, 0, scene, label('無障礙車位', null, '#ffffff'), true);
    sign(1.5, 1.5, -0.85, 0.046, 1.75, 0, scene, (g, w, h) => {   // 地上的輪椅圖案
        const u = w / 100; g.fillStyle = '#1f6fc4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 5 * u; g.strokeRect(5 * u, 5 * u, 90 * u, 90 * u); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(42 * u, 21 * u, 7.5 * u, 0, 7); g.fill();
        g.lineCap = g.lineJoin = 'round'; g.lineWidth = 7.5 * u; g.beginPath(); g.moveTo(43 * u, 34 * u); g.lineTo(46 * u, 57 * u); g.lineTo(65 * u, 57 * u); g.lineTo(73 * u, 77 * u); g.lineTo(80 * u, 75 * u); g.stroke(); g.beginPath(); g.moveTo(45 * u, 43 * u); g.lineTo(60 * u, 43 * u); g.stroke(); g.lineWidth = 6 * u; g.beginPath(); g.arc(46 * u, 64 * u, 20 * u, 0.35, 4.0); g.stroke();
    }, true);
    for (const [x, r, z] of [[-1.6, PI, -4.7], [-5.4, PI, -4.7], [2.6, 0, -1.9], [-4.4, 0, -1.9], [6.5, PI / 2, -6.6], [4.7, -PI / 2, -6.6]]) sign(1.7, 0.56, x, 0.045, z, r, scene, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, h * 0.4, w * 0.66, h * 0.2); g.beginPath(); g.moveTo(w * 0.62, h * 0.08); g.lineTo(w, h * 0.5); g.lineTo(w * 0.62, h * 0.92); g.fill(); }, true);
    // 柱子：在車格之間，下半截黑色防撞
    const posts = [-2.35, 2.15].flatMap(x => [4.95, -0.55].map(z => [x, z])); put(M.wall, posts.map(([x, z]) => [x, 0, z, 0.48, H, 0.48])); put(M.ink, posts.map(([x, z]) => [x, 0, z, 0.5, 0.9, 0.5]));
    put(M.ink, [...BAY.map(x => [x, 0, 4.4, 1.7, 0.11, 0.15]), [5.6, 0.006, -9.85, 3.9, 0.05, 0.24], [2.9, 0.006, -6.42, 9.3, 0.03, 0.14], ...Array.from({ length: 4 }, (_, i) => [1.5, 0, -7.9 + i * 0.42, 0.13, 0.85, 0.13])], scene, false); put(M.cyan, Array.from({ length: 4 }, (_, i) => [1.5, 0.62, -7.9 + i * 0.42, 0.14, 0.08, 0.14]), scene, false);   // 擋輪條、車道口的截水溝、排水溝、電梯等候區旁的防撞柱
    // 四面牆：靠鏡頭的那兩面收起來，只留一截矮牆
    const wall = {}, stub = {}; for (const k of 'NSLR') { wall[k] = new T.Group(); stub[k] = new T.Group(); scene.add(wall[k], stub[k]); }
    const T0 = 0.4, long = Z1 - Z0 + 2 * T0, MOUTH = [3.6, 7.6], MC = 5.6, MW = 4, EXIT = [-1.65, -0.55];
    for (const [g, h] of [[wall, H], [stub, 0.16]]) {
        put(M.wall, [[(MOUTH[0] - X - T0) / 2, 0, Z0 - T0 / 2, MOUTH[0] + X + T0, h, T0], [(MOUTH[1] + X + T0) / 2, 0, Z0 - T0 / 2, X + T0 - MOUTH[1], h, T0], ...(h > 1 ? [[MC, 2.4, Z0 - T0 / 2, MW, h - 2.4, T0]] : [])], g.N); put(M.wall, [[0, 0, Z1 + T0 / 2, 2 * X + 2 * T0, h, T0]], g.S); put(M.wall, [[-X - T0 / 2, 0, ZM, T0, h, long]], g.L);
        put(M.wall, [[X + T0 / 2, 0, (Z0 - T0 + EXIT[0]) / 2, T0, h, EXIT[0] - Z0 + T0], [X + T0 / 2, 0, (Z1 + T0 + EXIT[1]) / 2, T0, h, Z1 + T0 - EXIT[1]], ...(h > 1 ? [[X + T0 / 2, 2.15, -1.1, T0, h - 2.15, 1.1]] : [])], g.R);   // 往戶外第二座逃生梯的門
    }
    put(M.ink, [[MOUTH[0], 0, Z0 + 0.02, 0.09, 2.44, 0.36], [MOUTH[1], 0, Z0 + 0.02, 0.09, 2.44, 0.36], [MC, 2.36, Z0 + 0.02, MW, 0.09, 0.36]], wall.N);
    sign(1.9, 0.3, MC, 2.7, Z0 + 0.03, 0, wall.N, label('車道出口　限高 2.1 公尺', '#1d1d1f', '#ffffff'));
    put(M.ramp, [[MC, -0.02, -12, MW, 0.02, 3.2]], scene, false); put(M.wall, MOUTH.map((x, i) => [x + (i ? 0.12 : -0.12), 0, -12, 0.24, 0.9, 3.2]));   // 出去以後接後面的坡道
    // 後面：安全梯、機房、電梯（位置對樓上）
    const rooms = new T.Group(), plan = new T.Group(); scene.add(rooms, plan);   // 從後面看的時候只留一截矮牆，才不會擋住車子
    // 牆照平面圖：機房 | 安全梯 | 電梯 | 配電。每面牆 [x, z, 寬, 深]，門洞上面另外補一塊
    const LINES = [[-7.45, -7.2, 0.3, 0.2], [-4.4, -7.2, 4.1, 0.2], [-1.125, -7.2, 0.45, 0.2], [-6.08, -8.65, 0.14, 2.7], [-1, -8.55, 0.4, 2.9], [-0.525, -8.3, 0.55, 0.2], [1.175, -8.3, 0.65, 0.2], [1.5, -8.825, 0.2, 2.35], [2.6, -8.85, 0.1, 2.3], [1.65, -7.7, 0.1, 0.1], [2.55, -7.7, 0.1, 0.1]], OVER = [[-6.9, -7.2, 0.9, 0.2], [-1.85, -7.2, 1, 0.2], [0.3, -8.3, 1.1, 0.2], [2.1, -7.7, 0.8, 0.1]];
    put(M.wall, LINES.map(([x, z, w, d]) => [x, 0, z, w, 0.16, d]), plan); put(M.wall, [...LINES.map(([x, z, w, d]) => [x, 0, z, w, H, d]), ...OVER.map(([x, z, w, d]) => [x, 2.2, z, w, H - 2.2, d])], rooms);
    put(M.door, [[-6.9, 0.02, -7.2, 0.88, 2.16, 0.06], [-1.85, 0.02, -7.2, 0.98, 2.16, 0.06], [2.1, 0.02, -7.7, 0.78, 2.16, 0.05]], rooms); put(M.steel, [[-6.6, 1, -7.15, 0.2, 0.03, 0.05], [-1.85, 1, -7.15, 0.66, 0.04, 0.05], [2.38, 1, -7.65, 0.16, 0.03, 0.05]], rooms);
    put(M.steel, Array.from({ length: 7 }, (_, i) => [-6.9, 0.3 + i * 0.09, -7.16, 0.6, 0.03, 0.02]), rooms); put(M.cyan, [[0.3, 2.22, -8.18, 1.1, 0.025, 0.03]], rooms, false); put(M.ink, [[1.12, 1, -8.18, 0.1, 0.18, 0.02]], rooms);
    // 電梯口的防火阻煙捲門：平常捲在上面的箱子裡，火警時才降下來（兩側是軌道）
    put(M.steel, [[0.36, 2.6, -8.03, 1.84, 0.26, 0.3], [-0.52, 0, -8.12, 0.07, 2.6, 0.1], [1.24, 0, -8.12, 0.07, 2.6, 0.1]], rooms); put(M.ink, [[0.3, 2.58, -8.03, 1.58, 0.02, 0.06]], rooms, false); sign(0.62, 0.23, -0.18, 2.73, -7.875, 0, rooms, label('電梯', '#1d1d1f', '#ffffff')); sign(0.8, 0.17, 0.62, 2.73, -7.875, 0, rooms, label('防火捲門', null, '#1d1d1f'));
    // 安全梯：20 階折返，往上到一樓；機房的設備、配電盤
    put(M.base, [...Array.from({ length: 9 }, (_, i) => [-2.625 - i * 0.25, i * 0.17 - 0.03, -9.375, 0.27, 0.2, 1.25]), [-5.38, 1.54, -8.65, 1.26, 0.16, 2.7], ...Array.from({ length: 9 }, (_, i) => [-4.625 + i * 0.25, 1.67 + i * 0.17, -7.925, 0.27, 0.2, 1.25])], rooms); put(M.ink, [[-3.7, 0, -8.65, 2.1, 0.9, 0.05]], rooms);
    put(M.door, [[-7.1, 0, -9.3, 0.8, 1.5, 0.9]], rooms); put(M.steel, [[-6.5, 0, -8.5, 0.5, 1, 0.7]], rooms); put(M.ink, [[2.05, 0.3, -9.85, 0.7, 1.6, 0.2]], rooms);
    [['安全出口', 0.95, -1.85, -7.08, '#12834a'], ['機房', 0.62, -6.9, -7.08, '#1d1d1f'], ['配電', 0.62, 2.1, -7.63, '#1d1d1f']].forEach(([t, w, x, z, bg]) => sign(w, 0.25, x, 2.45, z, 0, rooms, label(t, bg, '#ffffff')));
    put(M.door, [[X + 0.1, 0.02, -1.1, 0.06, 2.12, 1.08]], wall.R); put(M.steel, [[X + 0.05, 1, -1.1, 0.05, 0.04, 0.7]], wall.R); sign(0.95, 0.27, X - 0.01, 2.42, -1.1, -PI / 2, wall.R, label('安全出口', '#12834a', '#ffffff'));
    // 凸面鏡：車道口轉角，看得到對向
    put(M.ink, [[3.2, 0, -7.4, 0.06, 2.1, 0.06]]); { const m = new T.Mesh(new T.SphereGeometry(0.6, 24, 8, 0, 2 * PI, 0, 0.55).rotateX(PI / 2).translate(0, 0, -0.5), mat('#dfe9ee', 0.12, { metalness: 0.2 })); m.position.set(3.2, 2.1, -7.36); m.rotation.y = 0.5; scene.add(m); }
    // 滅火器四支：機房旁、電梯旁、車道旁、車位旁
    { const at = [[-7.35, -6.75], [-0.75, -6.95], [7.4, -5.9], [-7.4, -0.35]]; put(M.red, at.map(([x, z]) => [x, 0.52, z, 0.17, 0.5, 0.17])); put(M.wall, at.map(([x, z]) => [x, 0, z, 0.3, 0.52, 0.3])); }
    // 充電樁、一氧化碳偵測器
    const plug = [-5.1, 4.9].map(x => [x, 0.45, Z1 - 0.12, 0.34, 0.95, 0.2]); put(M.door, plug, wall.S); put(M.cyan, plug.map(([x, , z]) => [x, 1.25, z - 0.11, 0.2, 0.03, 0.01]), wall.S, false);
    put(M.steel, [[-X + 0.05, 1.5, -3.3, 0.08, 0.2, 0.14]], wall.L); sign(3.2, 0.62, -X + 0.02, 1.9, 1.6, PI / 2, wall.L, label('員工停車場', null, '#1d1d1f'));
    scene.add(new T.HemisphereLight('#ffffff', '#d5dae0', 2.5)); const sun = new T.DirectionalLight('#ffffff', 1.2); sun.position.set(5, 16, 6); sun.target.position.set(0, 0, ZM); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 34 }); sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun, sun.target);
    const cars = [];
    return {
        scene, rooms,
        // 兩個店員的車：跟路上那兩台同一個模型，開出去的時候這裡就空著
        park(models) { models.forEach((m, i) => { const g = new T.Group(); g.add(m.clone()); g.position.set([3.65, -3.85][i], 0.01, 2.3); g.rotation.y = PI / 2; scene.add(g); cars.push(g); }); },
        update(a, parked) { const s = Math.sin(a), c = Math.cos(a), hide = { S: c > 0.12, N: c < -0.12, R: s > 0.12, L: s < -0.12 }; for (const k in hide) { wall[k].visible = !hide[k]; stub[k].visible = hide[k]; } rooms.visible = !hide.N; plan.visible = hide.N; cars.forEach((g, i) => { g.visible = parked(i); }); },
        dispose() { scene.traverse(e => { if (e.geometry) e.geometry.dispose(); if (e.material) { if (e.material.map) e.material.map.dispose(); e.material.dispose(); } }); sun.shadow.map && sun.shadow.map.dispose(); }
    };
};
