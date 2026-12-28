/* 預覽頁：左鍵拖曳轉、滾輪縮放、右鍵平移。網址 ?v=all|world|park|1|2|3|B1|R 直接看某一層；&az=&el=&d=&x=&y=&z= 指定鏡頭 */
(() => {
    const T = THREE, q = new URLSearchParams(location.search), R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(devicePixelRatio, 1)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .82; document.body.prepend(R.domElement);
    const S = new T.Scene(); S.background = new T.Color(0xdfe9ef); S.fog = new T.Fog(0xdfe9ef, 260, 620); const E = new T.Scene(); E.background = new T.Color(0x7f8a93); const p = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshBasicMaterial({ color: new T.Color(3, 3, 3), side: 2 })); p.position.y = 8; p.rotation.x = Math.PI / 2; E.add(p); S.environment = new T.PMREMGenerator(R).fromScene(E, .04).texture;
    const sun = new T.DirectionalLight(0xfff3e2, 2.3); sun.position.set(60, 95, 70); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = .04; S.add(sun, sun.target);
    const k = Kit105(T), G = { floors: {} }, errs = []; const run = (n, f) => { try { if (f) f(); else errs.push(n + ' 還沒做'); } catch (e) { errs.push(n + '：' + e.message); console.error(n, e); } };
    // shell.js：Shell105(T,k) 回傳 {B1,F1,F2,F3,R} 五個 Group；inside.js：Inside105(T,k) 回傳 {F1,F2,F3}；park.js：Park105(T,k) 回傳 Group
    const F = {surface:new T.Group()}; S.add(F.surface); for (const n of ['B1', 'F1', 'F2', 'F3', 'R']) S.add(F[n] = new T.Group()); let park = new T.Group(); S.add(park);
    run('外殼', window.Shell105 && (() => { const s = Shell105(T, k); for (const n in s) F[n].add(s[n]); })); run('室內', window.Inside105 && (() => { const s = Inside105(T, k); for (const n in s) F[n].add(s[n]); })); run('園區', window.Park105 && (() => park.add(Park105(T, k))));
    const C = new T.PerspectiveCamera(38, 1, .2, 900), at = new T.Vector3(); let az = .7, el = .5, d = 60; const names = ['B1', 'F1', 'F2', 'F3', 'R'], H = { B1: -3.8, F1: 0, F2: 5.5, F3: 10.2, R: 14.9 };
    const world = q.get('v') === 'world';
    let loading = world;
    if (world) {
        S.fog = new T.Fog(0xdfe9ef, 480, 1200);
        C.far = 1600;
        const load = src => new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.onload = resolve;
            script.onerror = () => reject(new Error(src + ' 載入失敗'));
            script.src = src;
            document.head.append(script);
        });
        document.getElementById('n').textContent = '正在載入山路…';
        Promise.all([load('../cafe/mountain.js'), load('world.js')])
            .then(() => World105(T, S, k))
            .catch(e => { errs.push(e.message); console.error(e); })
            .finally(() => { loading = false; t0 = performance.now(); });
    }
    function show(v) {
        const i = names.indexOf({ 1: 'F1', 2: 'F2', 3: 'F3' }[v] || v);
        names.forEach((n,j)=>{
            F[n].visible = j===0 ? v==='B1' : v!=='park' && (i<0 || j<=i);
            F[n].traverse(o=>{
                if(o.name==='ceiling') o.visible=j!==i;
                if(o.name==='客梯車廂') o.position.y=i>=1 && i<=3 ? H[names[i]] : 0;
            });
        });
        park.visible=v!=='B1';
        F.surface.traverse(o=>{ if(o.name==='ceiling') o.visible=v!=='B1'; });
        if (i < 0) { at.set(0, v === 'park' ? 0 : 6, 0); d = v === 'park' ? 230 : 46; el = v === 'park' ? 1.0 : .35; } else { at.set(0, H[names[i]] + .5, v === 'B1' ? 2 : 0); d = v === 'B1' ? 40 : 31; el = .95; az = .0; }
        if (world) { d = 410; el = .83; az = .22; }
        const w = world || v === 'park' ? 110 : 26; Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix(); document.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
    for (const [v, t] of [['all', '外觀'], ['park', '園區'], ['world', '全景'], ['B1', '地下室'], ['1', '1 樓'], ['2', '2 樓'], ['3', '3 樓'], ['R', '屋頂']]) { const b = document.createElement('button'); b.textContent = t; b.dataset.v = v; b.onclick = () => {
        if (world !== (v === 'world')) location.search = '?v=' + v;
        else show(v);
    }; nav.append(b); }
    show(q.get('v') || 'all'); for (const [n, f] of [['az', v => az = v], ['el', v => el = v], ['d', v => d = v], ['x', v => at.x = v], ['y', v => at.y = v], ['z', v => at.z = v]]) if (q.has(n)) f(+q.get(n));
    let b = -1; const c = R.domElement; c.oncontextmenu = e => e.preventDefault(); c.onpointerdown = e => { b = e.button; c.setPointerCapture(e.pointerId); }; c.onpointerup = () => b = -1; c.onpointermove = e => { if (b === 0) { az -= e.movementX * .005; el = Math.max(-.2, Math.min(1.55, el + e.movementY * .005)); } else if (b > 0) { const s = d * .0012; at.x -= (Math.cos(az) * e.movementX + Math.sin(az) * e.movementY) * s; at.z -= (-Math.sin(az) * e.movementX + Math.cos(az) * e.movementY) * s; } }; c.onwheel = e => { d = Math.max(2, Math.min(world ? 850 : 420, d * Math.exp(e.deltaY * .001))); };
    const size = () => { R.setSize(innerWidth, innerHeight); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); }; addEventListener('resize', size); size(); let t0 = performance.now(), n = 0, f = 0;
    window.count = () => R.info.render.triangles + ' 個三角形、' + R.info.render.calls + ' 批';
    (function loop() { requestAnimationFrame(loop); if (loading) return; C.position.set(at.x + d * Math.cos(el) * Math.sin(az), at.y + d * Math.sin(el), at.z + d * Math.cos(el) * Math.cos(az)); C.lookAt(at); const near = Math.max(.1, d * .03); if (Math.abs(C.near - near) > near * .1) { C.near = near; C.updateProjectionMatrix(); } R.render(S, C); n++; const t = performance.now(); if (t - t0 > 1000) { f = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t; document.getElementById('n').textContent = f + ' 張／秒　' + count() + (errs.length ? '　⚠ ' + errs.join('；') : ''); window.ready = true; } })();
})();
