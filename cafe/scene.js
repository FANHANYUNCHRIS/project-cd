/* 咖啡廳立體畫面（擁有者 2026-12-25）。模型：tools/blender/cafe.py；人物、走動、讀模型的程式沿用 shop/index.html。
   電腦跑不動時自動降畫質（LEVEL），還是不行就換成照片（fail）。測試用網址：?level=0~3 固定畫質、?still=1 直接看照片。
   二樓辦公室（擁有者 2026-12-25）：模型 tools/blender/office.py，按了「二樓」才下載；一次只畫一層，所以不會多吃效能。
   操作（擁有者 2026-12-25）：左鍵只負責點；按住右鍵轉 360 度；滾輪遠近，拉到最遠換成整棟外觀（樓層 0，模型 tools/blender/outside.py）。
   轉到牆的背面時牆會降下來（CUT），擋在鏡頭前面的樹會收起來。
   對外：window.CafeScene = { focus(name, 卡片寬), floor(0 外觀、1、2), turn(角度), mag(倍數), front(), light(), menu(商品資料) }；點到東西時呼叫 window.openPanel(name)。 */
(function () {
const stage = document.getElementById('stage'), pinsEl = document.getElementById('pins');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 位置要對齊 tools/blender/cafe.py。at＝標籤指的點，box＝可以點的範圍（中心、大小），look／zoom＝點了之後鏡頭看哪裡、拉多近
const F2 = 4.14;   // 二樓地板的高度
const desk = (label, x, y, z, tz) => ({ floor: 2, label, at: [x, F2 + y, z], box: [x, F2 + 1.05, (z + tz) / 2, 3.2, 2.1, Math.abs(tz - z) + 1], look: [x, F2 + 0.8, tz - 0.3], zoom: 0.5 });
const SPOT = {
    in1: { floor: 0, label: '一樓 線上咖啡廳', at: [0, 3.0, 4.6], box: [0, 2.05, 0, 12.4, 4.1, 9.6], look: [0, 1, 0], zoom: 1 },
    in2: { floor: 0, label: '二樓 辦公室', at: [3.2, 6.3, 4.2], box: [0, 6, 0, 12.4, 3.8, 8.4], look: [0, 1, 0], zoom: 1 },
    office: { floor: 2, label: '店裡的四個角色', at: [-3.2, F2 + 2.95, -3.9], box: [-3.2, F2 + 2, -3.9, 3.5, 1.6, 0.3], look: [-2.8, F2 + 1.6, -3.2], zoom: 0.52 },
    recipe: { ...desk('配方', 3.1, 2.3, -2.4, -1.5), quiet: true }, blind: desk('盲測', 3.1, 2.2, 1.2, 2.05), ship: desk('出貨', -2.9, 2.2, 1.2, 2.05),
    service: { quiet: true, floor: 2, label: '客服', at: [-3.25, F2 + 1.95, -1.7], box: [-2.75, F2 + 0.85, -1.7, 2.1, 1.7, 2.4], look: [-2.6, F2 + 0.8, -1.5], zoom: 0.5 },
    product: { label: '磅蛋糕', at: [0.1, 2.0, -0.95], box: [1.35, 1.2, -1.15, 3.6, 2.0, 0.9], look: [1.35, 1.1, -0.8], zoom: 0.5 },
    news: { label: '公告', at: [-2.75, 2.3, -3.85], box: [-3.4, 1.95, -3.9, 2.6, 1.8, 0.3], look: [-3.2, 1.7, -3.4], zoom: 0.48 },
    cart: { label: '購物車', at: [4.95, 1.85, -1.1], box: [4.65, 1.4, -1.1, 1.3, 0.9, 0.7], look: [4.4, 1.2, -1], zoom: 0.48 },
    // 跟著店員走的標籤，點了都是打開「店裡的四個角色」
    girl: { label: '櫃台與咖啡', at: [0, 2.25, 0], who: 1 }, cat: { label: '招呼與打掃', at: [0, 1.85, 0], who: 1 }, boy: { floor: 2, label: '甜點與烘豆', at: [0, F2 + 2.2, 0], who: 1 }, dog: { floor: 2, label: '文書與打掃', at: [0, F2 + 1.85, 0], who: 1 },
    brand: { hide: true, look: [2.4, 1.3, -2.4], zoom: 0.5 },
    policy: { hide: true, look: [3.9, 1.2, -1.6], zoom: 0.5 }, help: { hide: true, look: [3.9, 1.2, -1.6], zoom: 0.5 },
    account: { hide: true, look: [3.9, 1.2, -1.6], zoom: 0.5 },
    pickup: { label: '超商取貨', at: [-1, 2.9, 10.2], box: [-0.5, 1.1, 10.8, 4.4, 2.2, 1.7], look: [-0.3, 0.6, 9.8], zoom: 0.62 }
};
const ask = new URLSearchParams(location.search);
let stopped = false;
let release = () => {};
const fail = () => { if (stopped) return; stopped = true; document.body.classList.remove('ready'); document.body.classList.add('no-3d'); stage.classList.remove('moving'); stage.replaceChildren(); pinsEl.replaceChildren(); window.CafeScene = null; release(); };
// 畫質由高到低：dpr 解析度、map 影子細緻度、every 幾格更新一次影子（0＝不更新，會動的東西不投影）
const LEVEL = [{ dpr: 2, map: 4096, every: 1 }, { dpr: 1, map: 2048, every: 1 }, { dpr: 0.8, map: 1024, every: 3 }, { dpr: 0.6, map: 1024, every: 0 }];

function start() {
    if (!window.THREE || ask.has('still')) return fail();
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); } catch (e) { return fail(); }
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', fail);
    const off = new AbortController(), on = { signal: off.signal };
    release = () => { off.abort(); stage.style.cursor = ''; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { ['map', 'aoMap'].forEach(k => o.material[k] && o.material[k].dispose()); o.material.dispose(); } }); if (sun.shadow.map) sun.shadow.map.dispose(); if (envTex) envTex.dispose(); town.dispose(); renderer.dispose(); };
    let chip = ''; try { chip = renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); } catch (e) { /* 查不到就從最高畫質開始量 */ }
    const fixed = ask.has('level'); let level = fixed ? Math.min(3, +ask.get('level') || 0) : /intel|uhd|iris|radeon\(tm\) graphics/i.test(chip) ? 1 : 0;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 1, 200);
    const hemi = new T.HemisphereLight('#ffffff', '#e4e6ec', 1.5), sun = new T.DirectionalLight('#fffaf3', 2.0);
    sun.position.set(9, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(LEVEL[level].map, LEVEL[level].map);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 60 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(hemi, sun);
    const low = new T.Group(), up = new T.Group(), out = new T.Group(); up.visible = out.visible = false; scene.add(low, up, out);   // 一樓、二樓、外觀，一次只畫一個
    const LAMP = { 0: [[1.35, 2.4, -0.7], [-3.6, 2.3, -0.4], [2.2, 2.2, 1.9]], 1: [[1.35, 2.4, -0.7], [-3.6, 2.3, -0.4], [2.2, 2.2, 1.9]], 2: [[3.1, 6.6, -1], [-3, 6.6, -1.2], [0.6, 6.6, 2.4]] }, lamps = LAMP[1].map(p => { const l = new T.PointLight('#fff0dc', 0, 13, 1.6); l.position.set(...p); scene.add(l); return l; });

    // 街道、行人、車、客人、雨都在 street.js
    const town = window.cafeStreet({ T, scene, low, calm }); if (ask.has('stats')) window.cafeTown = town;   // 測試用

    let envTex = null;
    function studioEnv() {
        if (envTex) return envTex;
        const es = new T.Scene();
        es.add(new T.Mesh(new T.BoxGeometry(20, 10, 20), new T.MeshBasicMaterial({ color: '#c9c2b8', side: T.BackSide })));
        const soft = (w, h, x, y, z, ry, rx, k) => {
            const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k * 0.95), side: T.DoubleSide }));
            m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); es.add(m);
        };
        soft(8, 3, 0, 4.9, 0, 0, Math.PI / 2, 4);
        soft(6, 4, -9.9, 2, 2, Math.PI / 2, 0, 2.2);
        soft(6, 3, 4, 2.5, 9.9, 0, 0, 1.6);
        const pm = new T.PMREMGenerator(renderer);
        envTex = pm.fromScene(es, 0.04).texture;
        pm.dispose();
        return envTex;
    }
    async function loadGLB(url) {
        const buf = await (await fetch(url)).arrayBuffer();
        const dv = new DataView(buf);
        const jl = dv.getUint32(12, true);
        const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
        const bin = 20 + jl + 8;
        const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
        const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
        const acc = i => {
            const a = json.accessors[i], bv = json.bufferViews[a.bufferView], Ty = C[a.componentType], n = N[a.type];
            const off = bin + (bv.byteOffset || 0) + (a.byteOffset || 0);
            return new T.BufferAttribute(new Ty(buf.slice(off, off + a.count * n * Ty.BYTES_PER_ELEMENT)), n, !!a.normalized);
        };
        const mats = (json.materials || []).map(m => {
            const p = m.pbrMetallicRoughness || {};
            const c = p.baseColorFactor || [1, 1, 1, 1];
            const o = new T.MeshStandardMaterial({
                color: new T.Color().setRGB(c[0], c[1], c[2], T.LinearSRGBColorSpace),
                metalness: p.metallicFactor ?? 1, roughness: p.roughnessFactor ?? 1,
            });
            if (m.alphaMode === 'BLEND') { o.transparent = true; o.opacity = c[3]; o.depthWrite = false; }
            if (m.emissiveFactor) {
                const s = (m.extensions && m.extensions.KHR_materials_emissive_strength || {}).emissiveStrength || 1;
                o.emissive.setRGB(m.emissiveFactor[0], m.emissiveFactor[1], m.emissiveFactor[2], T.LinearSRGBColorSpace);
                o.emissiveIntensity = Math.min(s, 2);
            }
            if (m.doubleSided) o.side = T.DoubleSide; o.name = m.name || '';
            return o;
        });
        const node = i => {
            const nd = json.nodes[i], g = new T.Group();
            g.name = nd.name || '';
            if (nd.matrix) new T.Matrix4().fromArray(nd.matrix).decompose(g.position, g.quaternion, g.scale);
            if (nd.translation) g.position.fromArray(nd.translation);
            if (nd.rotation) g.quaternion.fromArray(nd.rotation);
            if (nd.scale) g.scale.fromArray(nd.scale);
            if (nd.mesh !== undefined) json.meshes[nd.mesh].primitives.forEach(pr => {
                const geo = new T.BufferGeometry();
                const map = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv' };
                for (const k in map) if (pr.attributes[k] !== undefined) geo.setAttribute(map[k], acc(pr.attributes[k]));
                if (pr.indices !== undefined) geo.setIndex(acc(pr.indices));
                const me = new T.Mesh(geo, pr.material !== undefined ? mats[pr.material] : new T.MeshStandardMaterial());
                me.userData.glb = true;
                g.add(me);
            });
            (nd.children || []).forEach(c => g.add(node(c)));
            return g;
        };
        const root = new T.Group();
        json.scenes[json.scene || 0].nodes.forEach(i => root.add(node(i)));
        return root;
    }

    // 牆的剖面：四面都有牆，靠近鏡頭的那幾面降下來，才看得到裡面。back 後、side 左、right 右、front 正面，數字是現在的高度（世界座標）
    const CUT = { back: { value: 99 }, side: { value: 99 }, right: { value: 99 }, front: { value: 99 } }, STUB = { back: 0.6, side: 0.6, right: 0.14, front: 0.14 }, FULL = { 1: 3.75, 2: F2 + 3.35 };
    function sliced(m) {
        m.onBeforeCompile = sh => {
            sh.uniforms.cutBack = CUT.back; sh.uniforms.cutSide = CUT.side; sh.uniforms.cutRight = CUT.right; sh.uniforms.cutFront = CUT.front;
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut;').replace('#include <project_vertex>', '#include <project_vertex>\nvCut = (modelMatrix * vec4(transformed, 1.0)).xyz;');
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut; uniform float cutBack, cutSide, cutRight, cutFront;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ((vCut.y > cutBack && (vCut.z < -3.86 || (vCut.z < -3.55 && vCut.x < 1.95 && vCut.x > -0.6 && vCut.y > 1.62 && vCut.y < 4.0))) || (vCut.y > cutSide && vCut.x < -5.9) || (vCut.y > cutRight && vCut.x > 5.92) || (vCut.y > cutFront && vCut.z > 3.92 && vCut.z < 4.25)) discard;');
        };
        return m;
    }
    const capMat = new T.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.8 }), caps = [[[12.24, 0.24, 0, -4.05]], [[0.24, 8.14, -6.05, 0]], [[0.24, 8.14, 6.05, 0]], [[4.95, 0.24, -3.645, 4.05], [4.95, 0.24, 3.645, 4.05]]].map(list => { const g = new T.Group(); list.forEach(([w, d, x, z]) => { const c = new T.Mesh(new T.BoxGeometry(w, 0.06, d), capMat); c.position.set(x, 0, z); c.receiveShadow = true; g.add(c); }); g.visible = false; scene.add(g); return g; });   // 牆降下來時的封邊
    const sliceShadow = sliced(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));

    async function model(name) {
        const [root, ao] = await Promise.all([loadGLB('cafe/models/' + name + '.glb?v=7'), new T.TextureLoader().loadAsync('cafe/models/' + name + '-ao.webp?v=7')]);
        ao.flipY = false; ao.colorSpace = T.NoColorSpace;
        root.traverse(o => {
            if (!o.isMesh) return;
            const m = o.material; m.aoMap = ao; m.envMap = studioEnv(); m.envMapIntensity = m.metalness > 0.5 ? 1 : 0.3; m.needsUpdate = true;
            if ((name === 'cafe' || name === 'office') && !m.name.startsWith('door_')) { sliced(m); o.customDepthMaterial = sliceShadow; }
            o.castShadow = !m.transparent; o.receiveShadow = true;
        });
        return root;
    }
    // 用 canvas 畫字的牌子
    function sign(w, h, x, y, z, draw, to = low) {
        const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
        draw(c.getContext('2d'), c.width, c.height);
        const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true }));
        m.position.set(x, y, z); to.add(m); m.userData.redraw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); tex.needsUpdate = true; }; return m;
    }
    const font = (c, w, s) => { c.font = w + ' ' + s + 'px "League Spartan","CD Sans TC",sans-serif'; };
    const name = sign(2.3, 0.4, -3.4, 3.28, -3.92, (c, w, h) => { c.fillStyle = '#1D1D1F'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 700, 158); c.fillText('Project.CD', w / 2, h * 0.56); });
    sign(2.36, 1.48, -3.4, 1.98, -3.86, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D1D1F'; font(c, 900, 150); c.fillText('公告', 64, 180);
        c.fillStyle = '#3CCFD3'; c.fillRect(64, 236, w - 128, 10); c.fillStyle = '#1D1D1F'; font(c, 700, 92); c.fillText('磅蛋糕三種口味', 64, 380);
        c.fillStyle = '#6E6E73'; font(c, 500, 66); c.fillText('原味、巧克力、檸檬', 64, 500);
    });
    let menu = window.cafeMenu;   // 牆上的價格也用正式官網的資料；還沒讀到就先不寫
    const board = sign(2.7, 0.86, 3.75, 2.62, -3.84, (c, w, h) => {
        c.fillStyle = '#1D1D1F'; c.beginPath(); c.roundRect(0, 0, w, h, 36); c.fill(); c.fillStyle = '#ffffff'; font(c, 900, 122); c.textAlign = 'left'; c.fillText(menu ? menu.title : '磅蛋糕', 60, 158); if (!menu) return;
        c.textAlign = 'right'; font(c, 700, 96); c.fillText('NT$' + menu.price.toLocaleString(), w - 60, 152); c.textAlign = 'left'; c.fillStyle = '#3CCFD3'; font(c, 700, 74); c.fillText(menu.flavors.map(f => f.name).join('　'), 60, 268);
    });

    /* 二樓的店員：男生做甜點、烘豆，狗處理電腦文書和打掃（擁有者 2026-12-25）。角色是虛構的，「店裡的四個角色」那張卡有寫實際是一個人在家做 */
    let team = [], staff = null;
    async function furnish() {   // 第一次上二樓才做：下載模型、畫牌子、建人物
        const [room] = await Promise.all([model('office'), ...['900', '700'].map(w => document.fonts.load(w + ' 40px "CD Sans TC"', '二樓辦公室做甜點、烘豆，回訊息、打掃。極致是算出來的').catch(() => {}))]);
        if (stopped) return;
        lit(room); boards(); const PI = Math.PI;
        team = [town.worker({ shirt: '#1d1d1f', apron: '#3ccfd3', pants: '#3a3f4b', hat: 'chef' }, 0.97, F2, [[3.1, -2.42, 12, 0, 'make'], [0.35, -2.42, 11, PI, 'make'], [3.1, -2.42, 3, 0, 'make'], [5.15, -2.3], [5.2, 0.5], [3.1, 1.2, 9, 0, 'taste'], [5.2, 0.5], [5.15, -2.3]]),
            town.worker({ pet: 'dog', fur: '#dba768', ear: '#b98246', skin: '#dba768', shirt: '#dba768', pants: '#dba768', scarf: '#ff7eb3', apron: '#1d1d1f' }, 0.82, F2, [[-3.3, -1.7, 16, PI / 2, 'type'], [-3.4, -0.2], [-2.9, 1.2, 8, 0, 'make'], [-0.7, 0], [-0.6, 0.1, 6, 0.8, 'sweep'], [-0.5, 2.3, 6, 0.3, 'sweep'], [0.9, 0.3, 6, 1.2, 'sweep'], [-0.7, 0], [-3.4, -0.2]])];
        staff = town.crowd(team, up); up.children.forEach(cast); if (renderer.compileAsync) await renderer.compileAsync(room, camera, scene);
        if (!stopped) up.add(room);
    }
    const boards = () => {
    sign(3.4, 1.5, -3.2, F2 + 2, -3.88, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D1D1F'; font(c, 900, 112); c.fillText('二樓辦公室', 60, 140); c.fillStyle = '#3CCFD3'; c.fillRect(60, 182, w - 120, 10);
        c.fillStyle = '#1D1D1F'; font(c, 700, 70); c.fillText('做甜點、烘豆，', 60, 292); c.fillText('回訊息、打掃。', 60, 386);
    }, up);
    sign(3.4, 0.86, 2.3, F2 + 2.325, -3.88, (c, w, h) => {
        c.fillStyle = '#1D1D1F'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; font(c, 900, 104); c.fillText('極致是算出來的。', w / 2, h * 0.54);
    }, up);
    };

    /* 整棟店的外觀：第一次拉遠才下載 */
    async function facade() {
        const logo = new Image(); logo.src = 'images/unicorn-logo-256.png';
        const [house] = await Promise.all([model('outside'), logo.decode().catch(() => {})]); if (stopped) return;
        const ink = document.createElement('canvas'); ink.width = ink.height = 256;   // 標誌跟著字的顏色走
        sign(5.6, 0.63, 0, 3.79, 5.58, (c, w, h) => {   // 黑底白字，正中間、大門上面
            const color = '#ffffff', x = 34, g = ink.getContext('2d'); g.clearRect(0, 0, 256, 256); g.globalCompositeOperation = 'source-over'; if (logo.naturalWidth) g.drawImage(logo, 0, 0, 256, 256); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, 256, 256);
            c.drawImage(ink, x, 8, h - 16, h - 16); c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'middle'; font(c, 700, 88); c.fillText('Project.CD', x + h + 14, h * 0.57); c.fillStyle = '#3CCFD3'; font(c, 700, 62); c.fillText('線上咖啡廳', x + h + 540, h * 0.52);
        }, out);
        lit(house);
        if (renderer.compileAsync) await renderer.compileAsync(house, camera, scene);
        if (!stopped) out.add(house);
    }
    const glass = [], lit = o => { o.traverse(m => { if (m.isMesh && m.material.name === 'glass_dark') { m.material.emissive.set('#ffe3b8'); glass.push(m.material); } }); light(); };

    /* 光線：太陽的位置照台北現在的時間算（boot.js 的 cafeSky），雲、雨、霧照氣象署的觀測（app.js 的 cafeWeather） */
    const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k), clamp = v => Math.max(0, Math.min(1, v)); scene.fog = new T.Fog('#ffffff', 60, 120); scene.background = new T.Color(); let mist = 0;
    function light() {
        const s = window.cafeSky(), w = window.cafeWeather || { cloud: 0.3, rain: 0, fog: 0, wind: 2 }, d = clamp((s.alt + 6) / 14), gold = Math.exp(-(((s.alt - 3) / 7) ** 2)) * (1 - w.cloud * 0.85), gray = w.cloud * d, wetness = Math.min(1, w.rain * 1.6);
        hemi.intensity = 0.5 + 1 * d + 0.75 * gray - 0.15 * wetness * d; hemi.color.copy(mix('#8fa3c8', '#ffffff', d)).lerp(new T.Color('#ffd9c2'), gold * 0.5);
        const high = Math.max(s.alt, 14) * Math.PI / 180, az = s.az * Math.PI / 180;
        if (s.alt > -4) { sun.position.set(Math.sin(az) * Math.cos(high), Math.sin(high), -Math.cos(az) * Math.cos(high)).multiplyScalar(34); sun.intensity = 0.2 + 2.1 * clamp((s.alt + 4) / 14) * (1 - 0.78 * w.cloud); sun.color.copy(mix('#fffaf3', '#ffab70', gold * 0.8)); }
        else { sun.position.set(14, 26, 20); sun.intensity = 0.5 * (1 - 0.5 * w.cloud); sun.color.set('#9fb4e0'); }
        lamps.forEach(l => { l.intensity = 15 * (1 - d) + 2.5 * wetness * d; }); glass.forEach(m => { m.emissiveIntensity = 0.85 * (1 - d) + 0.05 * gray; });
        const dim = 1 - 0.28 * wetness; town.M.road.color.copy(mix('#34363c', '#8b9099', d)).multiplyScalar(dim); town.M.road.roughness = 1 - 0.6 * wetness; town.M.walk.color.copy(mix('#8a8a94', '#e6e9ee', d)).multiplyScalar(dim); town.M.curb.color.copy(mix('#9a9aa4', '#c2c7d0', d)); town.M.land.color.copy(mix('#17171a', '#f1f4f8', d)).multiplyScalar(dim);
        const e = Math.sqrt(d), sky = mix('#0a0b10', '#eaf0f8', e).lerp(mix('#0a0b10', '#c9ced6', e), w.cloud * 0.9).lerp(mix('#0a0b10', '#aeb5c0', e), wetness * 0.8).lerp(new T.Color('#ffcdb0'), gold * 0.7); scene.fog.color.copy(sky); scene.background.copy(sky); mist = w.fog;
        town.weather(w.rain, w.wind, d < 0.5, level); renderer.shadowMap.needsUpdate = true;
    }

    /* 送貨車：開進來、停在門口、再開走 */
    const van = new T.Group(); scene.add(van);
    van.rotation.y = Math.PI;   // 停在店這一側的慢車道；三輪紅綠燈跑一趟，只在東西向可以走的時候進出
    const vanX = t => { const k = t % (town.LAP * 3); return k < 1 || k >= 34 ? -0.5 : k < 7 ? -0.5 - 62 * Math.pow((k - 1) / 6, 2.5) : k < 27 ? -70 : -0.5 + 62 * Math.pow(1 - (k - 27) / 7, 3); };

    /* 標籤 */
    const pins = Object.entries(SPOT).filter(([, s]) => !s.hide && !s.quiet).map(([k, s]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.dataset.open = k; b.textContent = s.label; pinsEl.append(b);
        b.hidden = (s.floor ?? 1) !== 1; return { k, s, b, v: new T.Vector3(...s.at) };
    });
    const boxes = Object.entries(SPOT).filter(([, s]) => s.box && !s.quiet).map(([k, { box: b, floor: f = 1 }]) => ({ k, f, box: new T.Box3().setFromCenterAndSize(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])) }));
    const crewOf = { girl: () => town.girl, cat: () => town.cat, boy: () => team[0], dog: () => team[1] }; Object.keys(crewOf).forEach(k => boxes.push({ k, f: SPOT[k].floor || 1, box: new T.Box3() }));

    /* 鏡頭 */
    let floor = 1; const ready = {}, HOME = { look: [0.2, 1.05, 0.9], zoom: 1 }, TOP = { look: [0.2, F2 + 0.6, 0.9], zoom: 1.06 }, VIEW = [{ look: [0, 3.3, 0.8], zoom: 1.4 }, HOME, TOP], goal = { p: new T.Vector3(...HOME.look), zoom: 1, shift: 0 }, now = { p: goal.p.clone(), zoom: 1, shift: 0 };
    let W = 1, H = 1, base = 40, yaw = 0, yawGoal = 0, mag = 1, tilt = 0.53;   // mag＝滾輪放大縮小的倍數
    const NEAR = 0.3, EDGE = 1.35, FAR = 2.6;   // 最近、裡面和外觀的分界、最遠
    function size() {
        W = stage.clientWidth; H = stage.clientHeight;
        renderer.setPixelRatio(level > 1 ? LEVEL[level].dpr : Math.min(devicePixelRatio, W * H > 3e6 ? 1 : LEVEL[level].dpr)); renderer.setSize(W, H); camera.aspect = W / H;
        const half = Math.tan(camera.fov * Math.PI / 360);
        base = Math.max(10.9 * H / Math.max(H - 76, 200) / (2 * half), 17.5 / (2 * half * camera.aspect));    // 整家店剛好放進畫面
    }
    addEventListener('resize', size, on); size();

    const ray = new T.Raycaster(), hitP = new T.Vector3();
    function hit(e) {
        const r = stage.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), camera);
        let best = null, d = 1e9;
        boxes.forEach(b => { if (b.f === floor && !(lower.back > 0.5 && (b.k === 'news' || b.k === 'office')) && ray.ray.intersectBox(b.box, hitP)) { const q = hitP.distanceTo(camera.position); if (q < d) { d = q; best = b.k; } } });
        return best;
    }
    let edge = 1e9, edgeL = 0; const cover = () => { const l = document.querySelector('.panel.dock'); edgeL = l ? l.offsetLeft + l.offsetWidth + 50 : 0; const p = document.querySelector('.panel:not([hidden],.off,.dock)'); edge = p && innerWidth > 959 ? p.offsetLeft : 1e9; };   // 被小卡蓋住的標籤要藏起來，鍵盤才不會跳進去
    if (window.cafePaint) window.cafePaint(); cover();
    let drag = null, over = null;
    let aimed = false;
    const setOver = k => { if (k === over) return; over = k; stage.style.cursor = k ? 'pointer' : ''; pins.forEach(p => p.b.classList.toggle('is-over', p.k === k)); };
    const used = () => { document.body.classList.add('knows'); try { localStorage.setItem('cafe-knows', '1'); } catch (e) { /* 不能存就下次再提示 */ } };
    // 左鍵：點。右鍵按住（Mac 是 control＋按住；觸控螢幕是手指拖）：轉
    const turns = e => e.button === 2 || (e.button === 0 && (e.ctrlKey || e.pointerType === 'touch'));
    const down = e => { if (drag || (e.button !== 0 && e.button !== 2)) return; if (e.currentTarget === pinsEl && !turns(e)) return; const pin = e.target.closest('.pin'); drag = { pin: pin && pin.dataset.open, id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawGoal, turn: turns(e), tap: e.button === 0 && !e.ctrlKey, moved: false }; stage.setPointerCapture(e.pointerId); };
    [stage, pinsEl].forEach(el => {
        el.addEventListener('pointerdown', down, on); el.addEventListener('contextmenu', e => e.preventDefault(), on);
        el.addEventListener('wheel', e => { e.preventDefault(); const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); magnify(Math.exp(Math.max(-240, Math.min(240, px)) * (e.ctrlKey ? 0.008 : 0.0014))); }, { passive: false, signal: off.signal });
    });
    stage.addEventListener('pointermove', e => {
        if (!drag) return setOver(hit(e)); if (e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x; if (Math.hypot(dx, e.clientY - drag.y) > 6) drag.moved = true;
        if (drag.moved && drag.turn) { stage.style.cursor = 'grabbing'; yawGoal = drag.yaw - dx / Math.min(W, 1600) * Math.PI * 1.6; used(); }
    }, on);
    stage.addEventListener('pointerup', e => { const d = drag; if (d && e.pointerId !== d.id) return; drag = null; over = undefined; const k = hit(e); setOver(k); if (d && d.tap && !d.moved) window.openPanel(d.pin || k); }, on);
    stage.addEventListener('pointercancel', () => { drag = null; }, on);
    stage.addEventListener('pointerleave', () => setOver(null), on);
    // 遠近：裡面拉到底就到外面，外面拉近就回到剛剛那層
    let moving = false;
    function magnify(f) {
        if (moving) return; used(); const z = goal.zoom * mag * f;
        if (floor && z > EDGE) return window.cafeGo(0); if (!floor && z < 1.1) return window.cafeGo(-1);
        mag = Math.max(NEAR, Math.min(floor ? EDGE : FAR, z)) / goal.zoom;
    }

    window.CafeScene = {
        menu(m) { menu = m; board.userData.redraw(); },
        focus(k, shift) {
            const s0 = SPOT[k], mine = s0 && !s0.hide && (s0.floor ?? 1) === floor;   // 不看現在沒畫出來的那層
            const s = mine ? s0 : floor === 2 && s0 && (s0.hide || k === 'cart') ? SPOT.service : floor === 1 && s0 && s0.hide ? s0 : VIEW[floor];
            goal.p.set(...s.look); goal.zoom = s.zoom; goal.shift = shift || 0; if (k || aimed) mag = 1; aimed = !!k; cover(); if (k === 'news' || k === 'office') window.CafeScene.front();   // 掛在牆上的要從正面看
        },
        front() { yawGoal = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; },
        home() { mag = 1; window.CafeScene.front(); },
        turn(a) { yawGoal += a; used(); }, magnify,
        at: () => floor,
        // 換樓層：第一次去才下載；下載時還留在原本那層，好了才換。回傳 false＝沒下載到
        async floor(n, wheel) {
            const get = { 0: facade, 2: furnish }[n]; moving = true;
            try { if (get) await Promise.race([ready[n] = ready[n] || get().catch(e => { ready[n] = null; throw e; }), new Promise((_, no) => setTimeout(() => no(new Error('下載太久')), 20000))]); } catch (e) { moving = false; if (stopped) return true; console.error(e); return false; }
            if (stopped) return true;
            stage.classList.add('moving'); if (!calm) await new Promise(r => setTimeout(r, 180)); if (stopped) return true;
            floor = n; low.visible = n !== 2; up.visible = n === 2; out.visible = n === 0; pins.forEach(p => { p.b.hidden = (p.s.floor ?? 1) !== n; });
            lamps.forEach((l, i) => l.position.set(...LAMP[n][i])); reach(); renderer.shadowMap.needsUpdate = true; over = null; walls(1);
            aimed = false; mag = 1; window.CafeScene.focus(null); now.p.copy(goal.p); tilt = n ? 0.53 : 0.33; now.zoom = goal.zoom * (wheel ? (n ? 1.25 : 0.86) : 1); n_reset(); moving = false; stage.classList.remove('moving'); return true;
        },
        light
    };

    let trees = []; const reach = () => { const r = floor ? 19 : 32; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); }; reach();
    Promise.all([model('cafe'), model('van'), model('tree'), model('car')]).then(([cafe, v, tree, car]) => {
        if (stopped) return [cafe, v, tree, car].forEach(m => m.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.aoMap) o.material.aoMap.dispose(); o.material.dispose(); } }));
        cafe.traverse(o => { if (o.isMesh && o.material.name.startsWith('door_')) entry.push(o); }); low.add(cafe); van.add(v); town.garage(car);
        const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), side = f => [-1, 1].flatMap(s => f(s));
        trees = town.forest(tree, [...side(s => [[s * 5.3, 8.75], [s * 8.8, 2.4], [s * 8.8, -2.2], [s * 3.6, -6.6], [s * 3.6, 19.2], ...row(5, i => [s * (19.5 + i * 6), 8.8]), ...row(5, i => [s * (19.5 + i * 6), 19.2]), ...row(4, i => [s * (19.5 + i * 6), -6.6]), ...row(4, i => [s * 16.7, -16 - i * 7]), [s * 23, 1], [s * 30, -1.5], [s * 24, 26], [s * 33, 29], [s * 25, -21], [s * 34, -18], [s * 2.5, -20], [s * 3.5, 27]])].map(([x, z], i) => [x, z, i * 1.7, 0.84 + (i * 7 % 5) * 0.05]));
        if (stopped) return; document.body.classList.remove('no-3d'); document.body.classList.add('ready'); openAt = performance.now(); setLevel(level); window.cafeReady();
    }).catch(e => { console.error(e); fail(); });

    /* 自動降畫質：每 45 格算一次平均，低於每秒 36 格就降一級；降了沒變快代表是螢幕或省電限制，退回去不再降 */
    let n = 0, sum = 0, work = 0, rest = 2, openAt = 0, before = 0, settled = 0, tick = 0;
    document.addEventListener('visibilitychange', () => { last = performance.now(); n = sum = work = 0; rest = 1; }, on);
    function cast(g) { g.traverse(o => { if (o.isMesh) { if (o.userData.cast === undefined) o.userData.cast = o.castShadow; o.castShadow = o.userData.cast && LEVEL[level].every > 0; } }); }
    function setLevel(l) {
        level = l; const L = LEVEL[l]; sun.shadow.mapSize.set(L.map, L.map); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        renderer.shadowMap.autoUpdate = L.every === 1; renderer.shadowMap.needsUpdate = true;
        [van, ...up.children].forEach(cast); town.shadows(L.every > 0); light();
        size(); document.body.dataset.level = l;
    }
    const n_reset = () => { last = performance.now(); n = sum = work = 0; rest = 1; settled = before = 0; };   // 換樓層後重新量
    function measure(dt) {
        if (fixed || document.hidden || !openAt || (performance.now() - openAt < 5000 && !document.body.matches('.open-now,.no-site'))) return;   // 官網還在載入時不準，先不量（最多等 5 秒）
        if (rest > 0) { rest -= dt; work = 0; return; }
        sum += dt; if (++n < 45 && sum < 4) return;
        const avg = sum / n, own = work / n; n = sum = work = 0;
        if (settled) { if (avg < settled * 1.4) return; settled = before = 0; }   // 之後又變慢才重新判斷
        if (before && avg > before * 0.92 && avg < 0.05 && own < avg * 0.5) { settled = avg; return setLevel(level - 1); }
        if (avg < 0.028) { before = 0; return; }
        if (level === 3) { if (avg > 0.09) fail(); return; }
        before = avg; rest = 0.6; setLevel(level + 1);
    }

    const entry = town.doors.map(d => d.g);   // 大門：正面的牆降下來時整組收起來（擁有者 2026-12-25：近距離不要顯示門）
    const lower = { back: 0, side: 0, right: 0, front: 0 };   // 0＝牆全高，1＝降下來
    function walls(k) {
        const sx = Math.sin(0.66 + yaw), sz = Math.cos(0.66 + yaw); let busy = false;
        const step = (v, to) => { const r = Math.abs(to - v) < 0.004 ? to : v + (to - v) * k; if (r !== v) busy = true; return r; };
        const near = { back: sz < 0.12, side: sx < -0.05, right: sx > -0.05, front: sz > 0.12 };
        ['back', 'side', 'right', 'front'].forEach((n, i) => {
            lower[n] = step(lower[n], floor && near[n] ? 1 : 0); const y0 = floor === 2 ? F2 : 0.1, h = FULL[floor] + (y0 + STUB[n] - FULL[floor]) * lower[n];
            CUT[n].value = floor && lower[n] ? h : 99; caps[i].position.y = h || 0; caps[i].visible = !!floor && lower[n] > 0;
        });
        trees.forEach(t => {   // 從樹往鏡頭的反方向看過去，會碰到店就先收起來
            let block = false; for (let d = 0; d < 8.2; d += 0.9) if (Math.abs(t.x - sx * d) < 5.6 && Math.abs(t.z - sz * d) < 3.6) block = true;
            const v = step(t.now, block ? 0 : 1); if (v !== t.now) t.set(v);
        });
        const shown = !(floor === 1 && lower.front > 0.3); entry.forEach(o => { if (o.visible !== shown) { o.visible = shown; busy = true; } });
        if (busy) renderer.shadowMap.needsUpdate = true;
    }
    let last = performance.now(), clock = town.start; const dir = new T.Vector3(), tmp = new T.Vector3();
    function frame(ms) {
        if (stopped) return; requestAnimationFrame(frame);
        measure((ms - last) / 1000); if (stopped) return;
        const begin = performance.now(), every = LEVEL[level].every; if (every > 1 && ++tick % every === 0) renderer.shadowMap.needsUpdate = true;
        const dt = Math.min(0.05, (ms - last) / 1000); last = ms; if (!calm) clock += dt;
        const k = calm ? 1 : 1 - Math.exp(-dt * 5);
        now.p.lerp(goal.p, k); now.zoom += (goal.zoom * mag - now.zoom) * k; now.shift += (goal.shift - now.shift) * k; yaw += (yawGoal - yaw) * k; walls(calm ? 1 : k);
        tilt += ((floor ? 0.53 : 0.33) - tilt) * k; const a = 0.66 + yaw, pitch = tilt, d = base * now.zoom;
        dir.set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch));
        camera.position.copy(now.p).addScaledVector(dir, d); camera.lookAt(now.p);
        camera.setViewOffset(W, H, now.shift, -34, W, H); camera.updateMatrixWorld();

        town.update(clock, calm ? 0 : dt); if (floor === 2) { team.forEach(p => p.work(calm ? 0 : dt)); staff.sync(); }

        boxes.forEach(b => { const p = crewOf[b.k] && crewOf[b.k](); if (p) b.box.setFromCenterAndSize(tmp.copy(p.root.position).add(dir.set(0, 0.95, 0)), dir.set(0.8, 1.9, 0.8)); });
        van.position.set(vanX(clock), 0, 10.8); scene.fog.near = d + 14 - 22 * mist; scene.fog.far = d + 75 - 50 * mist;

        pins.forEach(p => {
            if (p.b.hidden) return;
            if (p.s.who) { const c = crewOf[p.k]().root.position; p.v.set(c.x, p.s.at[1], c.z); }
            if (!floor) p.v.set(Math.sin(a) * 5.4 + Math.cos(a) * 4.4, p.k === 'in1' ? 2.5 : 6.4, 0.7 + Math.cos(a) * 5 - Math.sin(a) * 4.4);   // 外觀的標籤一直在面對鏡頭那一側的右邊，不擋大門
            tmp.copy(p.v).project(camera);
            const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H;
            p.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; p.b.style.visibility = y < 128 || y > H || x < (edgeL || 30) || x > Math.min(W, edge) - 30 || (lower.back > 0.5 && (p.k === 'news' || p.k === 'office')) ? 'hidden' : '';
        });
        renderer.render(scene, camera); if (ask.has('stats')) window.cafeStats = renderer.info.render; work += (performance.now() - begin) / 1000;
    }
    light();
    requestAnimationFrame(frame);
}
const fonts = Promise.all(['900 40px "CD Sans TC"', '700 40px "CD Sans TC"', '500 40px "CD Sans TC"'].map(f => document.fonts.load(f, '公告磅蛋糕三種口味原巧克力檸線上咖啡廳')).concat(document.fonts.load('700 40px "League Spartan"')));
Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start);
})();
