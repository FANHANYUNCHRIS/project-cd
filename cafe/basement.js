/* 地下一樓：員工停車場（擁有者 2026-12-27：後面的停車場改到地下一樓、左下角加 B1）。
   自己一個場景，只有按 B1 才畫，平常完全不佔效能。尺寸單位公尺，和樓上同一組座標，地板 y＝0：
   室內 16 × 16；5 格車位，每格 2.5 × 5.5；車道寬 6；柱子放在車格之間；車道口在後面，直直接到店後面的下坡車道；電梯、安全梯在後面，和樓上同一個位置。
   只是示意，真的要蓋須由建築師、技師確認 */
window.cafeBasement = function (T, font) {
    const scene = new T.Scene(), PI = Math.PI, X = 8, Z0 = -10.4, Z1 = 5.56, H = 3, ZM = (Z0 + Z1) / 2; scene.background = new T.Color('#e6e9ed');
    const mat = (color, roughness = 0.7, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more }), glow = color => new T.MeshBasicMaterial({ color });
    const M = { wall: mat('#f6f7f8', 0.85), floor: mat('#cfd4d9', 0.42), lane: mat('#bcc2c9', 0.42), line: mat('#ffffff', 0.7), ink: mat('#1d1d1f', 0.5), steel: mat('#c3c8ce', 0.35), door: mat('#e9ebee', 0.45), base: mat('#aab1b9', 0.9), cyan: glow('#3ccfd3'), red: mat('#d8343c', 0.5), ramp: mat('#8f959c', 0.9) };
    const cube = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), o = new T.Object3D();
    // 一次擺好多個方塊：[x, 底的高度, z, 寬, 高, 深]
    const put = (m, list, to = scene, cast = true) => { const e = new T.InstancedMesh(cube, m, list.length); list.forEach(([x, y, z, w, h, d], i) => { o.position.set(x, y, z); o.scale.set(w, h, d); o.updateMatrix(); e.setMatrixAt(i, o.matrix); }); e.frustumCulled = false; e.castShadow = cast; e.receiveShadow = true; to.add(e); return e; };
    const sign = (w, h, x, y, z, ry, to, draw, flat) => { const c = document.createElement('canvas'); c.width = Math.round(Math.min(1024, w * 420)); c.height = Math.round(c.width * h / w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const g = c.getContext('2d'), paint = () => { g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }; paint(); document.fonts.load('700 40px "CD Sans TC"', '員工停車場安全梯電機房車道出口限高公尺').then(paint).catch(() => {}); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, z); if (flat) m.rotation.set(-PI / 2, 0, ry); else m.rotation.y = ry; to.add(m); return m; };
    const label = (text, bg, ink) => (g, w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 700, h * 0.6); g.fillText(text, w / 2, h * 0.53, w * 0.92); };

    // 地板、車道、車格線
    put(M.base, [[0, -0.5, ZM, 2 * X + 0.5, 0.48, Z1 - Z0 + 0.5]]); put(M.floor, [[0, -0.02, ZM, 2 * X, 0.02, Z1 - Z0]], scene, false); put(M.lane, [[0, 0, -3.3, 2 * X, 0.02, 6]], scene, false);
    const BAY = [-6.35, -3.85, -0.85, 1.65, 4.65], edges = [-7.6, -5.1, -2.6, -2.1, 0.4, 2.9, 3.4, 5.9, 7.4];
    put(M.line, [...edges.map(x => [x, 0.004, 2.55, 0.1, 0.03, 5.5]), ...Array.from({ length: 6 }, (_, i) => [6.65, 0.004, 0.3 + i * 0.85, 1.4, 0.03, 0.1]), ...Array.from({ length: 5 }, (_, i) => [5.62 + i * 0.52, 0.007, -7.35, 0.28, 0.03, 1.9])], scene, false);   // 最右邊那格旁邊留 1.5 公尺上下車、走到電梯的斑馬線
    BAY.forEach((x, i) => sign(0.7, 0.7, x, 0.045, -0.75, 0, scene, label(String(i + 1), null, '#ffffff'), true));
    for (const [x, r, z] of [[0.6, PI, -4.7], [-4.4, PI, -4.7], [2.6, 0, -1.9], [-4.4, 0, -1.9], [2.35, -PI / 2, -8], [4.15, PI / 2, -8]]) sign(1.9, 0.62, x, 0.045, z, r, scene, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, h * 0.4, w * 0.66, h * 0.2); g.beginPath(); g.moveTo(w * 0.62, h * 0.08); g.lineTo(w, h * 0.5); g.lineTo(w * 0.62, h * 0.92); g.fill(); }, true);
    // 柱子：在車格之間，下半截黑色防撞
    const posts = [...[-2.35, 3.15].flatMap(x => [4.95, -0.55].map(z => [x, z])), [-2.35, -6.75], [0.82, -6.75]]; put(M.wall, posts.map(([x, z]) => [x, 0, z, 0.48, H, 0.48])); put(M.ink, posts.map(([x, z]) => [x, 0, z, 0.5, 0.9, 0.5]));
    put(M.ink, [...BAY.map(x => [x, 0, 4.75, 1.7, 0.11, 0.15]), [3.25, 0.006, -10.1, 4, 0.05, 0.24], [0, 0.006, -6.42, 15.4, 0.03, 0.14]], scene, false);   // 擋輪條、車道口的截水溝、後面的排水溝
    // 四面牆：靠鏡頭的那兩面收起來，只留一截矮牆
    const wall = {}, stub = {}; for (const k of 'NSLR') { wall[k] = new T.Group(); stub[k] = new T.Group(); scene.add(wall[k], stub[k]); }
    const T0 = 0.25, long = Z1 - Z0 + 2 * T0, MOUTH = [1.22, 5.28], MC = 3.25, MW = 4.06;
    for (const [g, h] of [[wall, H], [stub, 0.16]]) {
        put(M.wall, [[(MOUTH[0] - X - T0) / 2, 0, Z0 - T0 / 2, MOUTH[0] + X + T0, h, T0], [(MOUTH[1] + X + T0) / 2, 0, Z0 - T0 / 2, X + T0 - MOUTH[1], h, T0], ...(h > 1 ? [[MC, 2.4, Z0 - T0 / 2, MW, h - 2.4, T0]] : [])], g.N); put(M.wall, [[0, 0, Z1 + T0 / 2, 2 * X + 2 * T0, h, T0]], g.S); put(M.wall, [[-X - T0 / 2, 0, ZM, T0, h, long]], g.L);
        put(M.wall, [[X + T0 / 2, 0, ZM, T0, h, long]], g.R);
    }
    put(M.ink, [[MOUTH[0], 0, Z0 + 0.02, 0.09, 2.44, 0.36], [MOUTH[1], 0, Z0 + 0.02, 0.09, 2.44, 0.36], [MC, 2.36, Z0 + 0.02, MW, 0.09, 0.36]], wall.N);
    sign(1.9, 0.3, MC, 2.7, Z0 + 0.03, 0, wall.N, label('車道出口　限高 2.1 公尺', '#1d1d1f', '#ffffff'));
    put(M.ramp, [[MC, -0.02, -12.1, MW, 0.02, 3.2]], scene, false); put(M.wall, MOUTH.map((x, i) => [x + (i ? 0.12 : -0.12), 0, -12.1, 0.24, 0.9, 3.2]));   // 出去以後接後面的坡道
    // 後面：安全梯、機房、電梯（位置對樓上）
    const rooms = new T.Group(), plan = new T.Group(); scene.add(rooms, plan);   // 從後面看的時候只留一截矮牆，才不會擋住車子
    put(M.wall, [[-5.2, 0, -9.05, 5.3, 0.16, 2.5], [-0.6, 0, -9.35, 3.3, 0.16, 1.9], [6.68, 0, -9.5, 2.44, 0.16, 1.6]], plan);
    put(M.wall, [[-5.2, 0, -9.05, 5.3, H, 2.5], [-0.6, 0, -9.35, 3.3, H, 1.9], [6.68, 0, -9.5, 2.44, H, 1.6]], rooms);
    put(M.ink, [[-3.85, 0, -7.79, 1.12, 2.2, 0.03], [-0.6, 0, -8.39, 1.3, 2.18, 0.03], [6.68, 0, -8.69, 1.62, 2.36, 0.04], [6.68, 0.05, -8.655, 0.012, 2.2, 0.02], [7.68, 1.0, -8.69, 0.12, 0.26, 0.03]], rooms);
    put(M.door, [[-3.85, 0.02, -7.775, 1.02, 2.12, 0.03], [-0.6, 0.02, -8.375, 1.2, 2.1, 0.03]], rooms); put(M.steel, [[6.31, 0.04, -8.67, 0.72, 2.24, 0.03], [7.05, 0.04, -8.67, 0.72, 2.24, 0.03], [-3.5, 1, -7.74, 0.26, 0.03, 0.05], [-0.15, 1, -8.34, 0.2, 0.03, 0.05]], rooms);
    put(M.steel, [...Array.from({ length: 8 }, (_, i) => [-0.6, 0.3 + i * 0.09, -8.35, 0.9, 0.03, 0.02]), ...[-6.6, -5.3].flatMap(x => Array.from({ length: 7 }, (_, i) => [x, 2.1 + i * 0.09, -7.78, 0.9, 0.03, 0.03]))], rooms);   // 機房的百葉、排風口（沒有會轉的風扇）
    put(M.cyan, [[6.68, 2.4, -8.67, 1.62, 0.025, 0.03]], rooms, false);
    sign(0.95, 0.27, -3.85, 2.42, -7.77, 0, rooms, label('安全梯', '#12834a', '#ffffff')); sign(0.7, 0.24, -0.6, 2.4, -8.37, 0, rooms, label('機房', '#1d1d1f', '#ffffff')); sign(0.7, 0.26, 6.68, 2.62, -8.67, 0, rooms, label('電梯', '#1d1d1f', '#ffffff'));
    put(M.red, [[0.7, 0.55, -8.2, 0.17, 0.5, 0.17]]); put(M.wall, [[0.7, 0, -8.2, 0.3, 0.52, 0.3]]);   // 滅火器
    // 充電樁、一氧化碳偵測器
    const plug = [-5.1, 0.4].map(x => [x, 0.45, Z1 - 0.12, 0.34, 0.95, 0.2]); put(M.door, plug, wall.S); put(M.cyan, plug.map(([x, , z]) => [x, 1.25, z - 0.11, 0.2, 0.03, 0.01]), wall.S, false);
    put(M.steel, [[-X + 0.05, 1.5, -3.3, 0.08, 0.2, 0.14]], wall.L); sign(3.2, 0.62, -X + 0.02, 1.9, 1.6, PI / 2, wall.L, label('員工停車場', null, '#1d1d1f'));
    scene.add(new T.HemisphereLight('#ffffff', '#d5dae0', 2.5)); const sun = new T.DirectionalLight('#ffffff', 1.2); sun.position.set(5, 16, 6); sun.target.position.set(0, 0, ZM); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 34 }); sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun, sun.target);
    const cars = [];
    return {
        scene,
        // 兩個店員的車：跟路上那兩台同一個模型，開出去的時候這裡就空著
        park(models) { models.forEach((m, i) => { const g = new T.Group(); g.add(m.clone()); g.position.set([1.65, -3.85][i], 0.01, 2.45); g.rotation.y = PI / 2; scene.add(g); cars.push(g); }); },
        update(a, parked) { const s = Math.sin(a), c = Math.cos(a), hide = { S: c > 0.12, N: c < -0.12, R: s > 0.12, L: s < -0.12 }; for (const k in hide) { wall[k].visible = !hide[k]; stub[k].visible = hide[k]; } rooms.visible = !hide.N; plan.visible = hide.N; cars.forEach((g, i) => { g.visible = parked(i); }); },
        dispose() { scene.traverse(e => { if (e.geometry) e.geometry.dispose(); if (e.material) { if (e.material.map) e.material.map.dispose(); e.material.dispose(); } }); sun.shadow.map && sun.shadow.map.dispose(); }
    };
};
