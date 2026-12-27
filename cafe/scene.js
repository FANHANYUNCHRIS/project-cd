/* 咖啡廳立體畫面（擁有者 2026-12-25）。模型：tools/blender/cafe.py；人物、走動、讀模型的程式沿用 shop/index.html。
   電腦跑不動時自動降畫質（LEVEL），還是不行就換成照片（fail）。測試用網址：?level=0~3 固定畫質、?still=1 直接看照片。
   二樓辦公室（擁有者 2026-12-25）：模型 tools/blender/office.py，按了「二樓」才下載；一次只畫一層，所以不會多吃效能。
   操作（擁有者 2026-12-25）：左鍵只負責點；按住右鍵左右轉 360 度、上下看（貼近地面到正上方）；滾輪遠近，拉到最遠換成整棟外觀（樓層 0，模型 tools/blender/outside.py）。
   轉到牆的背面時牆會降下來（CUT），擋在鏡頭前面的樹會收起來。
   對外：window.CafeScene = { focus(name, 卡片寬), floor(0 外觀、1、2), turn(角度), mag(倍數), front(), light(), menu(商品資料) }；點到東西時呼叫 window.openPanel(name)。 */
(function () {
const stage = document.getElementById('stage'), pinsEl = document.getElementById('pins');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = !matchMedia('(hover:hover) and (pointer:fine)').matches;   // phone＝手機、平板（網址加 ?cafe=1 進來的）
// 位置要對齊 tools/blender/cafe.py。at＝標籤指的點，box＝可以點的範圍（中心、大小），look／zoom＝點了之後鏡頭看哪裡、拉多近
const F2 = 5.62, F3 = 10.32;   // 二樓、三樓地板的高度（16 公尺的正方體，擁有者 2026-12-27；平面圖在 design/plans/cube/，模型共用 tools/blender/cube.py）
const SPOT = {
    in1: { floor: 0, label: '一樓 線上咖啡廳', at: [0, 3, 4.6], box: [0, 2.8, -2.4, 16, 5.4, 16], look: [0, 1, 0], zoom: 1 },
    in2: { floor: 0, label: '二樓 製作區', at: [0, 8, 4.2], box: [0, 7.9, -2.4, 16, 4.6, 16], look: [0, 1, 0], zoom: 1 },
    in3: { floor: 0, label: '三樓 休息室・辦公室', at: [0, 12.7, 4.2], box: [0, 12.7, -2.4, 16, 4.8, 16], look: [0, 1, 0], zoom: 1 },
    // 二樓：烘豆、做甜點
    roast: { floor: 2, label: '烘豆', at: [-4.2, F2 + 2.05, -3.3], box: [-3.9, F2 + 0.95, -3.4, 1.9, 1.9, 1.7], also: [-4.6, F2 + 0.65, 0.5, 1.5, 1.3, 3.8], look: [-4, F2 + 1, -2.8], zoom: 0.56 },
    recipe: { floor: 2, label: '配方', at: [4.6, F2 + 1.6, -0.6], box: [4.6, F2 + 0.65, 0.5, 1.5, 1.3, 3.8], also: [4.1, F2 + 1, -3.8, 2.9, 2, 0.9], look: [4.3, F2 + 0.9, -1.4], zoom: 0.54 },
    blind: { floor: 2, label: '盲測', at: [0, F2 + 1.4, 1.6], box: [0, F2 + 0.65, 0.5, 1.5, 1.3, 3.8], look: [0, F2 + 0.8, 0.9], zoom: 0.46 },
    // 三樓：右邊辦公、左邊休息
    office: { floor: 5, label: '店裡的兩個角色', at: [4.6, F3 + 3.3, -4.1], box: [4.6, F3 + 2.83, -4.15, 2.6, 0.7, 0.3], look: [4.2, F3 + 1.9, -3.4], zoom: 0.52 },
    service: { floor: 5, label: '客服', at: [3.9, F3 + 1.75, -1.7], box: [3.9, F3 + 0.85, -1.6, 2, 1.7, 1.7], look: [3.9, F3 + 0.9, -1.6], zoom: 0.46 },
    ship: { floor: 5, label: '文件和出貨單', at: [5.4, F3 + 1.7, -3.7], box: [4.6, F3 + 0.75, -3.88, 3, 1.5, 0.7], look: [4.6, F3 + 0.9, -3.2], zoom: 0.5 },
    product: { label: '甜點', at: [0.28, 1.75, -1.1], box: [0.28, 0.5, -1.35, 2.76, 0.55, 0.8], look: [0.28, 1.0, -1.1], zoom: 0.5 },
    // 店裡滿滿的商品（擁有者 2026-12-28）：只有磅蛋糕真的有賣，其他點下去都寫「場景展示，目前沒有販售」
    sweets: { label: '櫃子裡的甜點', at: [0.28, 1.6, -1.1], box: [0.28, 1.1, -1.35, 2.76, 0.62, 0.8], drop: 0.27, look: [0.28, 1.05, -1.1], zoom: 0.4 },
    bread: { label: '麵包', at: [-6.5, 2.3, -3.7], box: [-6.5, 1.17, -3.95, 2, 2.1, 0.5], drop: 0.27, look: [-6.5, 1.2, -3.4], zoom: 0.44 },
    gifts: { label: '蛋糕、餅乾、伴手禮', at: [-4.5, 2.3, -3.7], box: [-4.5, 1.17, -3.95, 2, 2.1, 0.5], also: [-3.65, 0.66, -2.3, 0.5, 1.08, 2.7], drop: 0.27, look: [-4.3, 1.1, -2.85], zoom: 0.44 },
    beans: { label: '咖啡豆、濾掛、杯子', at: [-7.25, 1.4, -2.3], box: [-7.275, 0.66, -2.3, 0.45, 1.08, 2.7], drop: 0.27, look: [-6.85, 0.8, -2.3], zoom: 0.44 },
    menu: { label: '菜單', at: [-0.45, 3.95, -4.1], box: [-0.45, 3.24, -4.15, 2.45, 1.14, 0.3], look: [-0.45, 2.6, -3.4], zoom: 0.5 },
    news: { hide: true, floor: 2, drop: 0.27, look: [0, F2 + 0.9, -2.4], zoom: 0.6 }, christmas: { hide: true, floor: 2, drop: 0.27, look: [0, F2 + 0.9, -2.4], zoom: 0.6 }, flavors: { hide: true, floor: 2, drop: 0.27, look: [0, F2 + 0.9, -2.4], zoom: 0.6 },   // 公告對準烘豆區、須知對準辦公桌的電腦、產品對準蛋糕櫃、品牌是一開始的外觀（擁有者 2026-12-26）
    goods: { hide: true, drop: 0.27, look: [0.28, 1.0, -1.1], zoom: 0.5 },
    cart: { label: '結帳', at: [-1.6, 1.8, -1.3], box: [-1.6, 0.95, -1.35, 1, 1.7, 0.8], look: [-1.6, 1.2, -1.2], zoom: 0.48 },
    wc: { hide: true, label: '洗手間', box: [-4.37, 2.9, -4.17, 1.86, 0.46, 0.12], also: [-3.95, 1.22, -5.325, 0.2, 2.2, 0.95], look: [-3.35, 1.6, -4.65], zoom: 0.5 },
    ...Object.fromEntries([['lift', 1, 0.12, '搭電梯上二樓'], ['lift2', 2, F2, '搭電梯上三樓'], ['lift3', 5, F3, '搭電梯下一樓']].map(([k, floor, y, label]) => [k, { floor, label, at: [floor === 1 ? -2.75 : -1.9, y + 3.5, -4.1], box: [floor === 1 ? -2.75 : -1.9, y + (floor === 1 ? 1.55 : 1.3), -4.2, 1.2, floor === 1 ? 3.1 : 2.6, 0.5], look: [floor === 1 ? -2.75 : -1.9, y + 1.4, -3.4], zoom: 0.5 }])),
    // 跟著店員走的標籤，點了都是打開「店裡的兩個角色」
    girl: { label: '櫃台與咖啡', at: [0, 2.25, 0], who: 1 }, boy: { floor: 2, label: '甜點與烘豆', at: [0, F2 + 2.2, 0], who: 1 },
    policy: { hide: true, look: [0, 1.2, -1.6], zoom: 0.5 }, help: { hide: true, floor: 5, drop: 0.27, look: [3.9, F3 + 0.95, -1.8], zoom: 0.5 }, pickup: { hide: true, floor: 5, drop: 0.27, look: [3.9, F3 + 0.95, -1.8], zoom: 0.5 },
    account: { hide: true, look: [0, 1.2, -1.6], zoom: 0.5 }
};
const ask = new URLSearchParams(location.search);
let stopped = false;
let release = () => {};
const fail = () => { if (stopped) return; stopped = true; document.body.classList.remove('ready'); document.body.classList.add('no-3d'); stage.replaceChildren(); pinsEl.replaceChildren(); window.CafeScene = null; release(); };
// 畫質由高到低：dpr 解析度、map 影子細緻度、every 幾格更新一次影子（0＝不更新，會動的東西不投影）
const LEVEL = [{ dpr: 2, map: 4096, every: 1 }, { dpr: 1, map: 2048, every: 1 }, { dpr: 0.8, map: 1024, every: 3 }, { dpr: 0.6, map: 1024, every: 0 }];

function start() {
    if (!window.THREE || ask.has('still')) return fail();
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); } catch (e) { return fail(); }
    renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', fail);
    const off = new AbortController(), on = { signal: off.signal };
    release = () => { off.abort(); stage.style.cursor = ''; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { ['map', 'aoMap'].forEach(k => o.material[k] && o.material[k].dispose()); o.material.dispose(); } }); if (sun.shadow.map) sun.shadow.map.dispose(); if (envTex) envTex.dispose(); town.dispose(); if (deep) deep.dispose(); renderer.dispose(); };
    let chip = ''; try { chip = renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); } catch (e) { /* 查不到就從最高畫質開始量 */ }
    const fixed = ask.has('level'); let level = fixed ? Math.min(3, +ask.get('level') || 0) : phone || /intel|uhd|iris|radeon\(tm\) graphics/i.test(chip) ? 1 : 0;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 1, 320);
    const hemi = new T.HemisphereLight('#ffffff', '#e4e6ec', 1.5), sun = new T.DirectionalLight('#fffaf3', 2.0);
    sun.position.set(9, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(LEVEL[level].map, LEVEL[level].map);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 60 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(hemi, sun);
    const low = new T.Group(), up = new T.Group(), attic = new T.Group(), out = new T.Group(); up.visible = attic.visible = out.visible = false; scene.add(low, up, attic, out);   // 一樓、二樓、三樓、外觀，一次只畫一個
    const B1 = 4;   // 4＝地下一樓（擁有者 2026-12-27）；0 建築、1、2 樓層、3 全景、5 三樓
    const LAMP = { 0: [[0, 4.2, 0], [0, 9, 0], [0, 13.8, 0]], 1: [[0.28, 3.2, -1.35], [-5.5, 3, -1], [5.5, 3, -1]], 2: [[0, F2 + 2.7, -1], [-4.6, F2 + 2.6, 0], [4.6, F2 + 2.6, 0]], 5: [[0, F3 + 2.7, -1], [-4.6, F3 + 2.6, 0], [4.6, F3 + 2.6, 0]] }, lamps = LAMP[1].map(p => { const l = new T.PointLight('#fff0dc', 0, 13, 1.6); l.position.set(...p); scene.add(l); return l; });

    // 街道、行人、車、客人、雨都在 street.js
    const town = window.cafeStreet({ T, scene, low, up, attic, calm, small: phone }); if (ask.has('stats')) window.cafeTown = town;   // 測試用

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
    const tagged = { day: [], sh: [], dm: [] };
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
            const off = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), q = a.extras && a.extras.q;
            if (q) {   // 減過肥的（tools/blender/slim.py）：同一軸的數字放一起、記的是跟前一個差多少，這裡還原成一般的座標
                const src = new Uint8Array(buf, off), all = a.count * n, wide = a.componentType === 5123, out = new Float32Array(all);
                for (let c = 0, t = 0; c < n; c++) for (let i = 0, v = 0; i < a.count; i++, t++) { v = wide ? (v + src[t] + (src[t + all] << 8)) & 65535 : (v + src[t]) & 255; out[i * n + c] = q[c] + v * q[n + c]; }
                return new T.BufferAttribute(out, n);
            }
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
            if (m.doubleSided) o.side = T.DoubleSide; const tag = /^(day|sh|dm)_(?:(?:day|sh|dm)_)*/.exec(m.name || ''); o.name = (m.name || '').slice(tag ? tag[0].length : 0); o.userData.tag = tag ? tag[1] : '';   // day_ 打烊時收起來、sh_ 從外面看時收起來、dm_ 二樓載好後收起來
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
                me.userData.glb = true; if (me.material.userData.tag) tagged[me.material.userData.tag].push(me);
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
    const inner = [];   // 後牆上的門：後牆降下來時整扇收起來，不要被切一半（擁有者 2026-12-25）
    const CUT = { back: { value: 99 }, side: { value: 99 }, right: { value: 99 }, front: { value: 99 }, stair: { value: 99 } }, STUB = { back: 0.96, side: 0.14, right: 0.14, front: 0.14 }, FULL = { 1: 5.2, 2: 9.9, 5: 14.6, 4: 3.75 }, BASE = { 1: 0.1, 2: F2, 5: F3 };
    // 用 centroid：三角形邊緣的取樣點不會跑到牆外面；7.5999：窗洞側面最靠裡那 5 公釐也要一起切，窗框邊才不會留下白色虛線
    // 只切牆（cut_）、排煙罩（hood_）、樓梯（stair_）；一塊牆同時屬於兩面時，跟著比較低的那一面
    function sliced(m) {
        const thin = m.name === 'cut_fin' || m.name === 'cut_pane', kind = m.name.slice(0, 4) + (thin ? 'x' : ''), rule = thin ? 'if (abs(vCut.z - 4.07) < 0.2) c = cutFront; else if (vCut.z < -9.0) c = cutBack; else c = vCut.x < 0.0 ? cutSide : cutRight;' : kind === 'stai' ? 'c = cutStair;' : kind === 'hood' ? 'c = cutBack;' : 'bool wallIn = abs(vCut.x) > 7.605 || (abs(vCut.x) > 7.5999 && vCut.x * vOut < 1.0) || (abs(vCut.x) > 7.595 && vCut.x * vOut < -1.0); if (wallIn) c = vCut.x < 0.0 ? cutSide : cutRight; else if (vCut.z > 3.9 && vCut.z < 4.3) c = cutFront; if (vCut.z < -4.195) c = min(c, cutBack);';
        m.onBeforeCompile = sh => {
            sh.uniforms.cutBack = CUT.back; sh.uniforms.cutSide = CUT.side; sh.uniforms.cutRight = CUT.right; sh.uniforms.cutFront = CUT.front; sh.uniforms.cutStair = CUT.stair;
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\ncentroid varying vec3 vCut; centroid varying float vOut;').replace('#include <project_vertex>', '#include <project_vertex>\nvCut = (modelMatrix * vec4(transformed, 1.0)).xyz; vOut = (modelMatrix * vec4(normal, 0.0)).x;');
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\ncentroid varying vec3 vCut; centroid varying float vOut; uniform float cutBack, cutSide, cutRight, cutFront, cutStair;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat c = 99.0; ' + rule + ' if (vCut.y > c) discard;').replace('#include <aomap_fragment>', T.ShaderChunk.aomap_fragment.replace('* aoMapIntensity + 1.0;', '* aoMapIntensity + 1.0; if (abs(abs(vCut.x) - 7.6) < 0.005 && (vCut.x * vOut > 1.0 || abs(vCut.z - 4.07) < 0.09)) ambientOcclusion = max(ambientOcclusion, 0.93);'));   // 牆降下來才露出來的接觸面，烘焙時是黑的，補亮
        };
        m.customProgramCacheKey = () => 'cut-' + kind; return m;
    }
    // 貼著牆的那一面（櫃子背後）：烘焙時整片是黑的，牆降下來就露出髒髒的斑點，一律補成乾淨的亮度
    function backed(m) {
        m.onBeforeCompile = sh => {
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vFace;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz; vFace = (modelMatrix * vec4(normal, 0.0)).xyz;');
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vFace;').replace('#include <aomap_fragment>', T.ShaderChunk.aomap_fragment.replace('* aoMapIntensity + 1.0;', '* aoMapIntensity + 1.0; if ((abs(vAt.x) > 7.3 && vAt.x * vFace.x > 3.0) || (vAt.z > -4.22 && vAt.z < -3.95 && vFace.z < -0.5) || (vAt.z > -4.65 && vAt.z < -4.38 && vFace.z > 0.5)) ambientOcclusion = 0.92; else if (abs(vFace.y) < 0.3) ambientOcclusion = max(ambientOcclusion, 0.72);'));
        }; m.customProgramCacheKey = () => 'backed';
    }
    /* 牆降下來以後的斷面：每層的牆照 cube.py、cafe.py、office.py、lounge.py 的位置，合成一片平的蓋子。R＝[左, 後, 右, 前]，D＝那個高度的門窗洞 [左, 右, 後, 前] */
    const capMat = new T.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.8 }), capInk = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.45 });
    const CORE = [[-7.6, -7.3, -1.0, -7.1], [-1.2, -10, -1.0, -7.1], [-1.0, -10, -0.8, -8.2], [1.4, -10, 1.6, -4.4], [-1.0, -8.4, 1.4, -8.2], [-7.6, -4.4, 7.6, -4.2], [-1.0, -7.1, -0.8, -4.4], [-0.8, -5.25, 1.4, -5.13], [-7.6, -10.4, 7.6, -10]], CORED = floor => [[-2.35, -1.35, -7.3, -7.1], [-0.25, 0.85, -8.4, -8.2], [-1.0, -0.8, -6.6, -5.4], floor === '1' ? [-3.35, -2.15, -4.4, -4.2] : [-2.45, -1.35, -4.4, -4.2], [-7.2, -2.7, -10.4, -10], [-0.35, 0.95, -10.4, -10], [1.4, 1.6, -7.4, -6.0]];
    const WALLS = {
        1: [[[-4.0, -7.1, -3.9, -4.4], [-3.9, -6.35, -2.7, -6.27], [-2.8, -7.1, -2.7, -6.27], [5.1, -10, 5.3, -4.4], [5.3, -5.85, 7.6, -5.75]], [[-4.0, -3.9, -5.8, -4.85], [-3.7, -3.0, -6.35, -6.27], [5.1, 5.3, -7.0, -6.0], [5.9, 6.9, -5.85, -5.75], [3.6, 4.6, -4.4, -4.2], [5.75, 6.75, -4.4, -4.2], [1.7, 2.5, -4.4, -4.2], [-2.45, -1.25, -10.4, -10], [2.1, 4.5, -10.4, -10], [5.9, 7.0, -10.4, -10]]],
        2: [[[-4.0, -7.1, -3.9, -4.4], [-2.8, -7.1, -2.7, -4.4], [4.9, -7.7, 7.6, -7.6], [4.9, -10, 5.0, -7.6]], [[-4.0, -3.9, -5.4, -4.5], [-2.8, -2.7, -5.4, -4.5], [-6.6, -5.5, -4.4, -4.2], [5.8, 6.7, -7.7, -7.6], [1.7, 2.5, -4.4, -4.2], [5.6, 7.0, -4.4, -4.2]]],
        5: [[[-2.8, -7.1, -2.7, -4.4], [-7.6, -5.75, -2.8, -5.67], [-5.95, -7.1, -5.87, -5.7], [-4.4, -7.1, -4.32, -5.7], [5.3, -10, 5.4, -4.4]], [[-2.8, -2.7, -5.5, -4.6], [-7.3, -6.5, -5.75, -5.67], [-5.75, -5.0, -5.75, -5.67], [-4.25, -3.5, -5.75, -5.67], [5.3, 5.4, -6.4, -5.5], [2.4, 6.8, -10.4, -10]]]
    };
    const flat = (rects, holes, mat) => {
        const pos = [], idx = [], cutAt = (a, b, l) => [...new Set([a, b, ...l.filter(v => v > a && v < b)])].sort((p, q) => p - q);
        rects.forEach(([x0, z0, x1, z1]) => { const X = cutAt(x0, x1, holes.flatMap(h => [h[0], h[1]])), Z = cutAt(z0, z1, holes.flatMap(h => [h[2], h[3]])); for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; if (holes.some(h => x > h[0] && x < h[1] && z > h[2] && z < h[3])) continue; const n = pos.length / 3; pos.push(X[i], 0, Z[j], X[i + 1], 0, Z[j], X[i], 0, Z[j + 1], X[i + 1], 0, Z[j + 1]); idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(idx); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.visible = false; scene.add(m); return m;
    };
    const caps = { back: Object.fromEntries(Object.entries(WALLS).map(([f, [r, d]]) => [f, flat([...CORE, ...r], [...CORED(f), ...d], capMat)])), side: flat([[-8, -10.4, -7.6, 5.6]], [], capMat), right: flat([[7.6, -10.4, 8, 5.6]], [], capMat), front: { 1: flat([[-7.6, 4.02, -1.4, 4.12], [1.4, 4.02, 7.6, 4.12]], [], capInk), 2: flat([[-7.6, 4.02, 7.6, 4.12]], [], capInk) }, backL: flat([[-8, -10.4, -7.6, -4.195]], [], capMat), backR: flat([[7.6, -10.4, 8, -4.195]], [], capMat) };
    const ends = [['side', 'back', -7.6, -10.2, 0.01, 0.4], ['right', 'back', 7.6, -10.2, 0.01, 0.4], ['back', 'side', -7.8, -4.195, 0.4, 0.01], ['back', 'right', 7.8, -4.195, 0.4, 0.01]].map(([a, b, x, z, w, d]) => { const m = new T.Mesh(new T.BoxGeometry(w, 1, d), capMat); m.position.set(x, 0, z); m.receiveShadow = true; m.visible = false; scene.add(m); return { a, b, m }; });   // a 那面降得比 b 低時，b 露出來的牆頭
    const sliceShadow = Object.fromEntries(['cut_', 'hood_', 'stair_'].map(k => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.name = k; return [k.slice(0, 4), sliced(m)]; }));

    async function model(name) {
        const version = name === 'traffic2' ? 49 : (name === 'car' || name === 'suv' || name === 'trash' || name === 'traffic') ? 48 : ['cafe', 'office', 'lounge', 'outside'].includes(name) ? 55 : 46;
        const [root, ao] = await Promise.all([loadGLB('cafe/models/' + name + '.glb?v=' + version), new T.TextureLoader().loadAsync('cafe/models/' + name + '-ao.webp?v=' + version)]);
        ao.flipY = false; ao.colorSpace = T.NoColorSpace;
        const carModel = name === 'car' || name === 'suv' || name === 'trash' || name === 'traffic' || name === 'traffic2' || name === 'van';
        root.traverse(o => {
            if (!o.isMesh) return;
            const m = o.material; if (!m.transparent) m.aoMap = ao; m.envMap = studioEnv();
            m.envMapIntensity = carModel ? (m.name === 'car_glass' ? 1.15 : m.name === 'paint' || m.name === 'suv_body' ? 0.85 : m.name === 'gloss' ? 0.75 : m.metalness > 0.5 ? 1 : 0.35) : (m.metalness > 0.5 ? 1 : 0.3);
            m.needsUpdate = true;
            if (/^(cut|hood|stair)_/.test(m.name) && name !== 'outside') { sliced(m); o.customDepthMaterial = sliceShadow[m.name.slice(0, 4)]; } else if (m.aoMap && /^(cafe|office|lounge)$/.test(name)) backed(m);
            if (m.name.startsWith('bdoor_')) inner.push(o);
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
    let menu = window.cafeMenu;   // 價格和口味用正式官網的資料；還沒讀到就先不寫
    // 牆上只有這一塊菜單板（擁有者 2026-12-25）。不寫磅蛋糕，畫蛋糕造型；點了就是產品
    const board = sign(2.45, 1.14, 0, 3.24, -4.135, (c, w, h) => {
        c.fillStyle = '#1D1D1F'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; font(c, 900, 74); c.textAlign = 'left'; c.fillText('菜單', 48, 62);
        if (menu) { c.textAlign = 'right'; font(c, 700, 58); c.fillText('NT$' + menu.price.toLocaleString(), w - 48, 62); } c.fillStyle = '#3CCFD3'; c.fillRect(48, 110, w - 96, 6);
        [['#d68a3c', '#ffdc83'], ['#5a3423', '#c08a63'], ['#efc43f', '#fff0a0']].forEach(([a, b], i) => {   // 切片蛋糕
            const x = w * (0.18 + i * 0.32), y = 150; c.fillStyle = b; c.beginPath(); c.moveTo(x - 74, y + 34); c.lineTo(x + 62, y); c.lineTo(x + 80, y + 30); c.closePath(); c.fill();
            [[a, 0, 26], ['#ffffff', 26, 9], [a, 35, 26]].forEach(([k, d, t]) => { c.fillStyle = k; c.beginPath(); c.moveTo(x - 74, y + 34 + d); c.lineTo(x + 80, y + 30 + d); c.lineTo(x + 80, y + 30 + d + t); c.lineTo(x - 74, y + 34 + d + t); c.fill(); }); c.fillStyle = '#FF7EB3'; c.beginPath(); c.arc(x + 34, y + 6, 12, 0, 7); c.fill();
            c.fillStyle = '#ffffff'; c.textAlign = 'center'; font(c, 700, 50); if (menu && menu.flavors[i]) c.fillText(menu.flavors[i].name, x, 292);
        });
    });
    const plate = (text, w, h, x, y, z, to, bg = '#1D1D1F', ink = '#ffffff') => sign(w, h, x, y, z, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 900, Math.min(H * 0.72, W * 0.92 / text.length)); c.fillText(text, W / 2, H * 0.54); }, to);
    [[low, 0.12], [up, F2], [attic, F3]].forEach(([to, y]) => { const x = to === low ? -2.75 : -1.9; plate('安全出口', 0.95, 0.27, x, y + 2.92, -4.17, to, '#12834a'); plate('電梯・樓梯', 1.1, 0.24, x, y + 2.55, -4.17, to); });
    plate('防火門', 0.7, 0.2, 4.1, 2.52, -4.17, low); plate('防火門', 0.7, 0.2, 6.25, 2.52, -4.17, low);   // 後場和咖啡廳中間是防火牆（擁有者 2026-12-27）
    // 洗手間、廚餘回收（擁有者 2026-12-25：太隱密、看不出來）：門上方一塊大圖示牌、牆降下來時地板上有圖示
    const icon = { wc(c, x, y, u) { [[-1, 0], [1, 1]].forEach(([s, skirt]) => { const a = x + s * u * 0.34; c.beginPath(); c.arc(a, y - u * 0.4, u * 0.115, 0, 7); c.fill(); c.beginPath(); if (skirt) { c.moveTo(a - u * 0.08, y - u * 0.25); c.lineTo(a + u * 0.08, y - u * 0.25); c.lineTo(a + u * 0.24, y + u * 0.2); c.lineTo(a - u * 0.24, y + u * 0.2); } else c.rect(a - u * 0.16, y - u * 0.25, u * 0.32, u * 0.45); c.fill(); [-1, 1].forEach(t => c.fillRect(a + t * u * 0.075 - u * 0.055, y + u * 0.18, u * 0.11, u * 0.32)); }); c.fillRect(x - u * 0.014, y - u * 0.5, u * 0.028, u); },
        bin(c, x, y, u) { c.beginPath(); c.moveTo(x - u * 0.3, y - u * 0.2); c.lineTo(x + u * 0.3, y - u * 0.2); c.lineTo(x + u * 0.23, y + u * 0.5); c.lineTo(x - u * 0.23, y + u * 0.5); c.fill(); c.fillRect(x - u * 0.37, y - u * 0.35, u * 0.74, u * 0.09); c.fillRect(x - u * 0.11, y - u * 0.45, u * 0.22, u * 0.1); } };
    const pic = (kind, text, w, h, x, y, z, ink = '#ffffff', bg = '#1D1D1F') => sign(w, h, x, y, z, (c, W, H) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.fillStyle = ink; const tall = H > W * 0.8; icon[kind](c, tall ? W / 2 : H * 0.62, tall ? H * 0.38 : H / 2, tall ? W * 0.56 : H * 0.68); if (text) { c.textAlign = tall ? 'center' : 'left'; c.textBaseline = 'middle'; if (tall) { font(c, 900, W * 0.92 / Math.max(4, text.length)); c.fillText(text, W / 2, H * 0.84); } else { font(c, 900, Math.min(H * 0.46, (W - H * 1.32) / text.length)); c.fillText(text, H * 1.16, H * 0.54); } } });
    pic('wc', '無障礙洗手間', 1.5, 0.46, -4.55, 2.9, -4.17); sign(0.36, 0.46, -3.62, 2.9, -4.17, (c, w, h) => { c.fillStyle = '#1D1D1F'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = w * 0.1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(w * 0.1, h / 2); c.lineTo(w * 0.8, h / 2); c.moveTo(w * 0.52, h * 0.28); c.lineTo(w * 0.8, h / 2); c.lineTo(w * 0.52, h * 0.72); c.stroke(); });   // 往右的箭頭：從右邊那扇走道門進去
    ['一般', '回收', '廚餘'].forEach((t, i) => { plate(t, 0.42, 0.2, 6.972, 0.55, -7.69 + i * 0.72, low, ['#1D1D1F', '#3CCFD3', '#FF7EB3'][i], i ? '#1D1D1F' : '#ffffff').rotation.y = -Math.PI / 2; });   // 三個分類桶正面的字
    inner.push(...town.flaps.map(f => f.g), town.stock);   // 會開的門跟著後牆一起收
    const floorTag = [['wc', '洗手間', -5.4, -5.95], ['bin', '回收區', 6.25, -7.5]].map(([k, t, x, z]) => { const m = pic(k, t, 1.05, 1.05, x, 0.14, z, '#1D1D1F', null); m.rotation.set(-Math.PI / 2, 0, Math.PI); m.visible = false; return m; });
    // 洗手間、廚餘間各一台落地的空氣循環機（擁有者 2026-12-26：保持通風）：下面進風、上面出風，管子從牆裡接到屋頂設備箱排出去；會轉的風扇擁有者 2026-12-26 說刪掉，只留出風口，不要加回來
    [[-5.55, -6.98, Math.PI], [5.42, -7.45, -Math.PI / 2]].forEach(([x, z, turn]) => {
        const g = new T.Group(), mat = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r }), white = mat('#f4f4f2', 0.4), black = mat('#1d1d1f', 0.45), add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
        add(new T.BoxGeometry(0.28, 1.72, 0.2), white, 0, 0.98, 0); for (let i = 0; i < 7; i++) add(new T.BoxGeometry(0.2, 0.016, 0.006), black, 0, 0.3 + i * 0.045, -0.102);
        add(new T.BoxGeometry(0.05, 0.014, 0.006), new T.MeshBasicMaterial({ color: '#3ccfd3' }), 0, 1.37, -0.102);
        g.position.set(x, 0, z); g.rotation.y = turn; low.add(g);
    });
    // 甜點櫃：三格對應三種口味；選到哪一種，櫃子前緣就亮一條青色
    const CASE = i => 0.28 + (i - 1) * 0.9, mark = new T.Mesh(new T.BoxGeometry(0.8, 0.028, 0.016), new T.MeshBasicMaterial({ color: '#3CCFD3' })); mark.position.set(CASE(0), 0.575, -0.95); low.add(mark);
    const behind = new T.Group(), tags = new T.Group(); scene.add(behind); behind.add(tags);   // behind＝電梯車廂、背面三塊牌子
    [['逃生出口', 1.3, -1.85, '#12834a', '#ffffff'], ['收貨出貨', 1.3, 3.3, '#1d1d1f', '#ffffff'], ['廚餘', 0.72, 6.45, '#1d1d1f', '#ffffff']].forEach(([s, w, x, bg, ink]) => { plate(s, w, 0.28, x, 2.77, -11.66, tags, bg, ink).rotation.y = Math.PI; });

    /* 背面的電梯（擁有者 2026-12-25：放在建築外面、背面，載人和送貨共用一座，髒的東西錯開時間）。井在 cube.py 的 core()，B1 到 3 樓都到 */
    let clock = town.start; const roof = new T.Plane(new T.Vector3(0, -1, 0), 99), stops = [0.14, F2 - 0.01, F3 - 0.01, -3.2], LX = 0.3, LZ = -9.25, lift = { y: stops[0], goods: false, hold: 0, at: 0 };
    const crate = (x, z, list, clear) => { const g = new T.Group(); list.forEach(([w, h, d, x, y, z, k]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: k, roughness: 0.6, clippingPlanes: [roof], clipShadows: true, transparent: !!clear, opacity: clear || 1 })); m.position.set(x, y, z); m.castShadow = !clear; m.receiveShadow = true; g.add(m); }); g.position.set(x, 0, z); behind.add(g); return g; };
    const K = '#1d1d1f', W1 = '#ffffff', cab = crate(LX, LZ, [[1.7, 0.06, 1.36, 0, 0.03, 0, '#c9ced4'], [1.7, 0.1, 1.36, 0, 2.29, 0, W1], ...[-1, 1].flatMap(s => [[0.05, 2.18, 1.36, s * 0.825, 1.15, 0, W1], [0.03, 0.05, 1.1, s * 0.76, 1, 0, K], ...[-1, 1].map(t => [0.07, 2.18, 0.05, s * 0.815, 1.15, t * 0.66, K])])]);   // 完整的車廂：兩側白牆、四根黑框。不能只剩上下兩片板子，看起來像浮在半空（擁有者 2026-12-25 截圖）
    const cargo = crate(4.73, -7.62, [[0.5, 0.36, 0.4, 0, 0.18, 0, '#c8a374'], [0.06, 0.364, 0.404, 0, 0.18, 0, '#e6d6b8'], [0.15, 0.1, 0.406, -0.14, 0.13, 0, '#ffffff']]); cargo.position.y = 0.79; cargo.children.forEach(m => { m.receiveShadow = m.castShadow = false; m.material.userData.cargo = true; });   // 送貨員放在一樓收貨區推車上的箱子
    // 每層一組門，都朝電梯前室開
    const gates = stops.map((y, i) => ({ i, open: 0, pair: [-1, 1].map(s => { const g = crate(LX, i === 3 ? -8.25 : -8.3, [[0.55, i === 3 ? 2.16 : 2.28, 0.03, 0, i === 3 ? 1.08 : 1.14, 0, '#b9d3d8']], 0.5); g.position.y = y - 0.01; if (i === 3) g.visible = false; else inner.push(g); return { g, s }; }) }));
    // 平常電梯是空的、停在原地、門關著；只有送貨員、上下班的店員、或你換樓層時才動，沒有人就完全不動（擁有者 2026-12-26：不然像靈異事件；擁有者 2026-12-25：裡面不要一直站著一個人）
    const board2 = n => { lift.at = { 1: 0, 2: 1, 5: 2, 4: 3 }[n]; lift.y = stops[lift.at]; lift.hold = 7; };   // 換樓層時，電梯剛好在那層
    /* 屋頂開口的蓋子（擁有者 2026-12-25）：一片 6 公分厚的金屬板，左邊短邊是轉軸，兩側長邊各一支油壓頂桿。平常蓋著，要掀開就呼叫 hoist(0～1)；屋頂不要放人（擁有者看過後拿掉）。左鍵點一下打開、再點一下關起來 */
    const lid = { k: -1, want: 0, t: 0, g: new T.Group(), rods: [] };
    {
        const metal = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: studioEnv(), envMapIntensity: 0.9 }), plate = metal('#7d838c', 0.42, 0.6), dark = metal('#1d1d1f', 0.45, 0), chrome = metal('#e2e5e9', 0.2, 0.7), put = (to, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
        put(lid.g, new T.BoxGeometry(3.3, 0.06, 1.4), plate, 1.65, 0.03, 0); put(lid.g, new T.BoxGeometry(0.03, 0.02, 0.5), dark, 3.12, 0.068, 0);   // 板子、把手
        lid.g.position.set(-5.65, 15.055, -7.925); out.add(lid.g);
        for (const z of [-0.45, 0.45]) put(out, new T.CylinderGeometry(0.04, 0.04, 0.3, 16).rotateX(Math.PI / 2), dark, -5.65, 15.09, -7.925 + z);   // 轉軸
        for (const z of [-0.48, 0.48]) { const r = { z: -7.925 + z, tube: put(out, new T.CylinderGeometry(0.066, 0.066, 1.12, 20), dark, 0, 0, 0), rod: put(out, new T.CylinderGeometry(0.036, 0.036, 1.12, 16), chrome, 0, 0, 0) }; for (const o of [r.tube, r.rod]) put(o, new T.CylinderGeometry(0.075, 0.075, 0.13, 16).rotateX(Math.PI / 2), dark, 0, o === r.tube ? -0.56 : 0.56, 0); put(r.tube, new T.CylinderGeometry(0.074, 0.074, 0.08, 20), dark, 0, 0.53, 0); put(out, new T.BoxGeometry(0.24, 0.17, 0.24), dark, -3.55, 14.91, -7.925 + Math.sign(z) * 0.55); lid.rods.push(r); }   // 頂桿兩頭的粗接頭、筒口的一圈（擁有者 2026-12-26：做得粗壯一點）
    }
    function hoist(k) {   // 頂桿：粗的一節固定在開口邊，細的一節接在板子上，板子掀開就拉長
        lid.k = k; const a = 0.98 * k * k * (3 - 2 * k), bx = -5.65 + 0.9 * Math.cos(a) + 0.08 * Math.sin(a), by = 14.975 + 0.9 * Math.sin(a) + 0.08 * (1 - Math.cos(a)), ax = -5.65 + 2.1, ay = 14.965, d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d, turn = Math.atan2(-ux, uy); lid.g.rotation.z = a;
        // 扶手與玻璃沿用樓梯及陰影裁切，掀蓋時才逐漸露出屋面以上部分。
        lid.limit = 15.02 + 1.2 * Math.sin(a) / Math.sin(0.98);
        lid.rods.forEach(({ z, tube, rod }) => { tube.position.set(ax + ux * 0.56, ay + uy * 0.56, z); rod.position.set(bx - ux * 0.56, by - uy * 0.56, z); tube.rotation.z = rod.rotation.z = turn; }); renderer.shadowMap.needsUpdate = true;
    }
    hoist(0);
    let stage2 = '';
    function ride(dt) {
        if (roll !== shutTo) drape(Math.max(0, Math.min(1, roll + Math.sign(shutTo - roll) * dt / 2.2)));
        { const t = town.away.t, n = t === 999 ? (town.come.t > town.come.lit ? 'come' : 'gone') : t > 1 ? 'dark' : t === -1 ? 'open' : 'soon'; if (n !== stage2) { stage2 = n; light(); } }   // 關燈、車開走的那一刻馬上換光線
        if (lid.t !== lid.want) { const d = lid.want - lid.t, step = calm ? 1 : dt / 1.6; lid.t = Math.abs(d) <= step ? lid.want : lid.t + Math.sign(d) * step; hoist(lid.t); if (!floor) CUT.stair.value = lid.limit; }
        lift.hold = Math.max(0, lift.hold - dt); const home = town.away.t, going = home >= 0 && home < 20, C = town.come, early = C.t >= 0, top = early ? C.t > C.up ? 1 : C.t > C.call ? 0 : 3 : going ? home < 7.6 ? 2 : 3 : lift.at, to = stops[top], here = Math.abs(lift.y - to) < 0.005;
        if (going && home < 0.4) lift.y = to;   // 下班時電梯已經在三樓等，人才不會比車廂早進去
        lift.at = top;   // 最後停在哪層就留在哪層，不會自己跑
        gates.forEach(g => { const want = here && g.i === top && (early ? g.i ? C.t > C.up && C.t < C.done : C.t > C.call && C.t < C.up - 0.9 : going ? home < 7 : lift.hold > 0) ? 1 : 0; g.open += Math.max(-dt * 1.8, Math.min(dt * 1.8, want - g.open)); g.pair.forEach(({ g: m, s }) => { m.scale.x = 1 - g.open * 0.86; m.position.x = LX + s * (0.275 + g.open * 0.235); }); });
        if (!here && gates.every(g => g.open < 0.02)) { const d = to - lift.y; lift.y += Math.sign(d) * Math.min(Math.abs(d), dt * Math.min(1.8, 0.2 + Math.abs(d) * 2.4)); if (Math.abs(to - lift.y) < 0.008) lift.y = to; }   // 要比上面 here 的 0.005 大，不然會停在差一點點的地方卡住
        roof.constant = CUT.stair.value; tags.visible = !floor; cab.position.y = lift.y; cargo.visible = town.supply(clock).put; town.spot.y = lift.y; town.spot.top = floor ? FULL[floor] - 1 : 99;
    }

    /* 二樓的店員：男生做甜點、烘豆（擁有者 2026-12-25）。角色是虛構的，「店裡的兩個角色」那張卡有寫實際是一個人在家做 */
    let team = [], staff = null, shift = '', area = null, crewPlan = [], bench = {};
    /* 二樓跟著台北時間換工作（擁有者 2026-12-25）：桌面上的東西、店員走的路線、烤箱亮不亮、牆上的字一起換 */
    const PI = Math.PI, TABLE = [0, -1.75, 14, 0, 'make'], MAKE = [4.6, -1.75, 14, 0, 'make'], MIXER = [4.75, -3.05, 9, PI, 'make'], OVEN = [3.32, -3.1, 9, PI, 'make'], RACK = [-0.33, -3.05, 7, PI, 'make'], CHILL = [0.95, -3.1, 5, PI, 'make'], COLD = [6.45, -1, 6, PI / 2, 'make'], TO = [6.45, -1.75], BY = [-1.1, -1.75], TASTE = [-1.1, 1.5, 8, PI / 2, 'taste'], SIDE = [-1.1, 0.1, 14, PI / 2, 'make'], NEAR2 = [-3.35, -1.8], ROAST = [-3.35, -2.9, 8, -PI / 2, 'make'], BREW = [-4.6, -1.75, 8, 0, 'make'], END = [1.1, -1.75], PACKS = [1.1, 0.6, 10, -PI / 2, 'make'];
    const SHIFT = {
        prep: { word: '早上備料', steps: [MAKE, MIXER, MAKE, TO, COLD, TO, MAKE, MIXER, NEAR2, ROAST, NEAR2, BREW] },
        bake: { word: '下午出爐', steps: [OVEN, RACK, MAKE, BY, TASTE, BY, OVEN, BREW] },
        pack: { word: '晚上包裝', steps: [BY, SIDE, BY, CHILL, TABLE, END, PACKS, END, NEAR2, ROAST, NEAR2] },
        rest: { word: '收工休息', steps: [MAKE, BREW] }
    };
    /* 桌上、架上、烤箱裡、豆槽裡的東西隨時會變（擁有者 2026-12-26：看起來整個都滿的，沒有變化很無聊）：店員走到哪裡做完事，那裡的東西才會多一點或少一點；烤箱、烘豆機照機器的步驟進料、出料。
       不多載模型、不多畫一次：同一塊模型裡哪些三角形要畫，換的時候才重排一次索引 */
    const slotOf = (x, y, z) => {
        const n = (v, a, step, count) => { const i = Math.round((v - a) / step); return i >= 0 && i < count && Math.abs(v - a - i * step) <= step / 2 + 0.01 ? i : -1; }; let i, j;
        if (y < 5) { if (z < -3.5 && y > 1.3 && Math.abs(x - 0.8) < 0.2) return 'grind'; if (Math.abs(x + 0.875) < 0.2 && (i = n(-z, 3.1, 0.36, 3)) >= 0) return 'drip' + i; return ''; }
        const u = y - F2;
        if (z < -3 && x > 2.7 && x < 3.95) return u < 0.9 ? 'shelf' + (u > 0.5 ? 4 : 0) + '.' + (x < 3.095 ? 0 : x < 3.32 ? 1 : x < 3.545 ? 2 : 3) : u > 1.1 && u < 1.62 ? 'oven' + Math.max(0, Math.min(2, Math.floor((u - 1.13) / 0.16))) + '.' + n(x, 2.97, 0.16, 4) : '';
        if (Math.abs(x + 4.2) < 0.42 && z < -2.5) return z < -3.3 && u > 1.5 ? 'hopper' : z > -3.35 ? 'tray' : '';
        if (x > -5.4 && x < -3.8 && u > 0.88) { if (z > 1.15 && (i = n(x, -5.05, 0.3, 4)) >= 0) return 'bag' + (z > 1.57 ? 1 : 0) + '.' + i; if (z > 0.22 && z < 0.92 && (i = n(x, -4.96, 0.36, 3)) >= 0) return 'cup' + (z > 0.58 ? 1 : 0) + '.' + i; }
        if (Math.abs(x) < 0.7 && z > 1.1 && (i = n(x, -0.45, 0.45, 3)) >= 0) return 'plate' + i;
        if (x > -1.04 && x < 0.38 && z > -4.2 && z < -3.4 && (j = n(u, 0.33, 0.3, 4)) >= 0) return 'rack' + j + '.' + (x > 0.02 ? 3 : x > -0.33 ? 2 : x > -0.68 ? 1 : 0);
        return '';
    };
    const goods = { list: [], names: new Set(), gone: new Set(), stale: false };
    function sortGoods(root) {   // 記下每個三角形屬於哪一樣東西
        root.updateMatrixWorld(true); const v = new T.Vector3();
        root.traverse(o => { if (!o.isMesh || !o.geometry.index || !(tagged.day.includes(o) || /^loaf_/.test(o.material.name))) return; const P = o.geometry.attributes.position, full = o.geometry.index.array.slice(), ids = []; let any = false;
            for (let i = 0; i < full.length; i += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(P, full[i + j]).applyMatrix4(o.matrixWorld); x += v.x / 3; y += v.y / 3; z += v.z / 3; } let k = slotOf(x, y, z); if (k.includes('-')) k = ''; ids.push(k); if (k) { goods.names.add(k); any = true; } }
            if (any) goods.list.push({ o, full, ids }); });
    }
    const stock = (k, on) => { if (goods.names.has(k) && goods.gone.has(k) === on) { goods.gone[on ? 'delete' : 'add'](k); goods.stale = true; } }, some = (re, p) => { for (const k of goods.names) if (re.test(k)) stock(k, Math.random() < p); };
    const swap = (re, n) => { const l = [...goods.names].filter(k => re.test(k)); for (let i = 0; i < n && l.length; i++) { const k = l[Math.floor(Math.random() * l.length)]; stock(k, goods.gone.has(k)); } };
    function lay() {   // 有東西變了才重排
        if (!goods.stale) return; goods.stale = false;
        goods.list.forEach(({ o, full, ids }) => { const I = o.geometry.index, a = I.array; let n = 0; for (let i = 0; i < ids.length; i++) if (!goods.gone.has(ids[i])) for (let j = 0; j < 3; j++) a[n++] = full[i * 3 + j]; o.geometry.setDrawRange(0, n); I.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true;
    }
    const mixUp = (g, all) => { const l = g && g.userData.items; if (!l || !l.length) return; const pickOne = o => { o.visible = all ? Math.random() < 0.74 : !o.visible; const c = o.userData.loaf; if (c && o.visible) c(Math.floor(Math.random() * 3)); }; if (all) l.forEach(pickOne); else for (let i = 0; i < 2; i++) pickOne(l[Math.floor(Math.random() * l.length)]); const few = l.filter(o => !o.visible); while (l.length - few.length < Math.min(4, l.length)) few.pop().visible = true; renderer.shadowMap.needsUpdate = true; };
    function handled(x, z) {   // 店員剛在這裡做完一件事
if (x < -3 && z < -2) stock('hopper', true); else if (x < -4) { swap(/^cup/, 2); swap(/^bag/, 1); } else if (z < -2.9) { if (x < 0.5) swap(/^rack/, 3); else if (x > 3 && x < 4) swap(/^shelf/, 2); } else { mixUp((bench[shift] || []).find(g => (g.position.x > 2) === x > 2)); if (z > 0) swap(/^plate/, 1); }
    }
    let stopWas = 0, sipWas = -1;
    function tidy() { const p = team[0]; if (p && p.i !== stopWas) { const s = crewPlan[stopWas]; stopWas = p.i; if (s && s[2] && s[4] === 'make' || s && s[4] === 'taste') handled(s[0], s[1]); } const sip = Math.floor(clock / 18); if (sip !== sipWas) { if (sipWas >= 0) { if (Math.random() < 0.5) swap(/^drip/, 1); if (Math.random() < 0.3) stock('grind', goods.gone.has('grind')); } sipWas = sip; } lay(); }   // 一樓：女生去煮咖啡的時候，手沖架和磨豆機的豆子會變
    function restock() { some(/^shelf/, 0.55); some(/^bag/, 0.65); some(/^cup/, 0.7); some(/^plate/, 0.7); some(/^rack/, shift === 'prep' ? 0.35 : 0.7); some(/^oven/, 0); stock('hopper', Math.random() < 0.7); stock('tray', false); Object.values(bench).flat().forEach(g => mixUp(g, true)); stopWas = 0; }
    const phase = () => { const h = ((window.cafeSky().now + 288e5) % 864e5) / 36e5; return !window.cafeOpen() ? 'rest' : h < 12 ? 'prep' : h < 18 ? 'bake' : 'pack'; };
    function change() {
        const n = phase(); if (n === shift || !team.length) return; shift = n; restock(); Object.values(bench).flat().forEach(g => { g.visible = false; }); bench[n].forEach(g => { g.visible = true; });
        crewPlan.splice(0, crewPlan.length, ...SHIFT[n].steps); const p = team[0], s = crewPlan[0]; p.i = 0; p.left = s[2] || 0; p.yaw = s[3] || 0; p.sitting = 0; p.root.position.set(s[0], F2, s[1]);
        up.traverse(o => { const m = o.isMesh && o.material.name; if (m === 'loaf_hot' || m === 'loaf_dark') o.visible = n === 'bake' || n === 'prep'; if (m === 'oven_glow' || m === 'oven_lamp') o.material.emissiveIntensity = n === 'bake' || n === 'prep' ? 0.45 : 0; if (m === 'oven_glow') o.material.color.set(n === 'rest' ? '#3a3d42' : '#7a3c16'); });   // 打烊：爐內乾淨、沒開火
        if (area) area.userData.redraw(); renderer.shadowMap.needsUpdate = true;
    }
    function benches() {   // 右桌攪拌整型、中桌裝飾包裝，跟著時間換
        const mat = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), WHITE = mat('#fafafa', 0.5), STEEL = mat('#d3d6da', 0.35, 0.15), DEEP = mat('#a9adb3', 0.5), CYAN = mat('#3ccfd3'), PINK = mat('#ff7eb3'), DARK = mat('#1d1d1f'), BATTER = mat('#ffe3a1'), EGG = mat('#f3dfcc'), CRUST = ['#d68a3c', '#5a3423', '#efc43f'].map(c => mat(c)), INNER = ['#ffdc83', '#a26e4c', '#fff0a0'].map(c => mat(c));
        const out = new T.Shape(); out.moveTo(-0.09, 0.01); out.lineTo(0.09, 0.01); out.lineTo(0.095, 0.12); out.absarc(0, 0.12, 0.095, 0, PI); out.lineTo(-0.09, 0.01); const bread = new T.ExtrudeGeometry(out, { depth: 0.38, bevelSize: 0.01, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 14 }); bread.translate(0, 0, -0.19);
        const put = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, box = (g, w, h, d, m, x, y, z) => put(g, new T.BoxGeometry(w, h, d), m, x, y + h / 2, z), pot = (g, r0, r1, h, m, x, y, z) => put(g, new T.CylinderGeometry(r0, r1, h, 32), m, x, y + h / 2, z);
        const item = (g, f) => { const s = new T.Group(); g.add(s); (g.userData.items ??= []).push(s); return f(s); };   // 會被拿走、放回來的一樣東西
        const loaf = (to, k, x, y, z) => item(to, g => { const a = put(g, bread, CRUST[k], x, y, z), b = box(g, 0.03, 0.014, 0.28, INNER[k], x, y + 0.218, z); g.userData.loaf = i => { a.material = CRUST[i]; b.material = INNER[i]; }; }), bowl = (to, r, m, fill, x, y, z) => item(to, g => { pot(g, r, r * 0.6, r * 0.85, m, x, y, z); if (fill) pot(g, r * 0.88, r * 0.88, 0.01, fill, x, y + r * 0.85 - 0.004, z); });
        const handle = new T.TorusGeometry(0.07, 0.015, 10, 24, PI);   // 手提袋：白紙袋、黑提把
        const mold = (to, x, z) => item(to, g => { box(g, 0.25, 0.015, 0.52, DEEP, x, 0, z); [-0.119, 0.119].forEach(d => box(g, 0.012, 0.15, 0.52, STEEL, x + d, 0, z)); [-0.254, 0.254].forEach(d => box(g, 0.25, 0.15, 0.012, STEEL, x, 0, z + d)); });   // 空的長條模
        const make = (at, f) => { const g = new T.Group(); g.position.set(at, F2 + 0.9, 0.5); g.visible = false; f(g); up.add(g); return g; };
        // 中桌白天：轉台上正在裝飾的蛋糕、還沒摺的紙盒、包好的盒子；右桌晚上：洗乾淨的烤模和盆子
        const deco = make(0, g => { for (let k = 0; k < 2; k++) { const x = -0.34 + k * 0.68; pot(g, 0.09, 0.12, 0.05, DARK, x, 0, -1.4); pot(g, 0.21, 0.21, 0.018, WHITE, x, 0.05, -1.4); loaf(g, k + 1, x, 0.068, -1.4); } for (let k = 0; k < 4; k++) box(g, 0.44, 0.012, 0.34, k % 2 ? WHITE : STEEL, -0.36, k * 0.014, -0.78).rotation.y = 0.04 * k; pot(g, 0.07, 0.07, 0.05, CYAN, 0.12, 0, -0.78); pot(g, 0.07, 0.07, 0.05, PINK, 0.3, 0, -0.78); box(g, 0.24, 0.18, 0.2, DARK, 0.54, 0, -0.78);
            for (let k = 0; k < 6; k++) item(g, s => { const x = -0.42 + (k % 3) * 0.42, z = -0.2 + (k > 2 ? 0.5 : 0); box(s, 0.3, 0.13, 0.4, WHITE, x, 0, z); box(s, 0.304, 0.133, 0.05, DARK, x, 0, z); }); });
        const idle = make(4.6, g => { for (let k = 0; k < 3; k++) mold(g, -0.42 + k * 0.42, -1.3); bowl(g, 0.23, WHITE, null, -0.35, 0, -0.45); bowl(g, 0.2, STEEL, null, 0.2, 0, -0.45); });
        let raw; bench = {   // 右桌只放生的（攪拌、整型），烤好的一律放中桌
            prep: [raw = make(4.6, g => { [WHITE, CYAN].forEach((m, i) => item(g, s => box(s, 0.24, 0.38, 0.17, m, -0.5 + i * 0.29, 0, -1.45))); box(g, 0.44, 0.06, 0.38, STEEL, 0.38, 0, -1.32); bowl(g, 0.23, WHITE, BATTER, 0.38, 0.06, -1.32); [BATTER, CRUST[1], INNER[2]].forEach((m, i) => { const x = -0.42 + i * 0.42; item(g, s => { box(s, 0.25, 0.16, 0.52, STEEL, x, 0, -0.62); box(s, 0.21, 0.008, 0.48, m, x, 0.157, -0.62); }); }); bowl(g, 0.2, STEEL, INNER[2], -0.4, 0, 0.12); box(g, 0.56, 0.03, 0.3, DARK, 0.26, 0, 0.12); for (let i = 0; i < 8; i++) { const e = item(g, s => put(s, new T.SphereGeometry(0.042, 16, 12), EGG, 0.08 + (i % 4) * 0.12, 0.07, 0.05 + (i >> 2) * 0.14)); e.scale.y = 1.25; } }), deco],
            bake: [make(0, g => { for (let k = 0; k < 3; k++) mold(g, -0.42 + k * 0.42, 0.1); for (let r = 0; r < 2; r++) { box(g, 1.18, 0.02, 0.52, STEEL, 0, 0.03, -1.32 + r * 0.7); [-0.54, 0.54].forEach(x => box(g, 0.03, 0.03, 0.5, DARK, x, 0, -1.32 + r * 0.7)); for (let k = 0; k < 4; k++) loaf(g, (r + k) % 3, -0.42 + k * 0.28, 0.05, -1.32 + r * 0.7); } }), raw],
            pack: [make(0, g => { for (let k = 0; k < 3; k++) { const x = -0.42 + k * 0.42; box(g, 0.34, 0.006, 0.52, WHITE, x, 0, -1.32); loaf(g, k, x, 0.006, -1.32); box(g, 0.32, 0.012, 0.54, WHITE, x, 0, -0.62); [-0.154, 0.154].forEach(d => box(g, 0.012, 0.13, 0.54, WHITE, x + d, 0, -0.62)); [-0.264, 0.264].forEach(d => box(g, 0.32, 0.13, 0.012, WHITE, x, 0, -0.62 + d)); loaf(g, (k + 1) % 3, x, 0.012, -0.62); item(g, g => { box(g, 0.32, 0.34, 0.17, WHITE, x, 0, 0.08); [-0.06, 0.06].forEach(d => { const h = put(g, handle, DARK, x, 0.34, 0.08 + d); h.scale.y = 1.35; }); [[0.0865, 0], [-0.0865, PI]].forEach(([d, y]) => { const q = town.bagSide(); q.position.set(x, 0.17, 0.08 + d); q.rotation.y = y; g.add(q); }); }); } }), idle],
            rest: []   // 打烊：桌面清空（擁有者 2026-12-25）
        };
    }
    /* 會動的機器（擁有者 2026-12-26）：烘豆機窗裡的豆子翻滾、冷卻盤的攪拌臂帶著豆子轉、攪拌機的鉤子揉麵糰、烤箱和烘豆機冒煙往上被排煙罩吸走。
       每個角度都是慢慢加速、慢慢停；煙用同一張點雲在顯示卡上算，淡入淡出，不會一閃一閃 */
    // 什麼時候動：90 秒一輪，早上備料攪拌多、下午烤箱多、晚上烘明天的豆子和揉一次隔夜麵糰，打烊全停。烘豆開始 14 秒後熱豆子才倒進冷卻盤
    const TURNS = { prep: { mix: [[0, 28], [48, 76]], roast: [[20, 56]], oven: [[54, 88]] }, bake: { oven: [[0, 50]], mix: [[40, 62]], roast: [[58, 88]] }, pack: { roast: [[0, 40]], mix: [[54, 76]] }, rest: {} };
    const chimney = { tint: new T.Color('#eef0f3'), wind: { value: 0.4 } };
    const gearNow = { mix: 0, roast: 0, cool: 0, oven: 0 }; let gear = null;
    function gears() {
        const mat = (color, roughness = 0.6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness, envMap: studioEnv(), envMapIntensity: 0.3 }), BEAN = mat('#ffffff', 0.55), STEEL = mat('#dfe2e6', 0.4, 0.2), DOUGH = mat('#ffffff', 0.7), HOLE = mat('#aeb4bb', 0.5), o = new T.Object3D(), c = new T.Color(), dice = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
        const at = (x, y, z, ry = 0, s = 1) => { const g = new T.Group(); g.position.set(x, F2 + y, z); g.rotation.y = ry; g.scale.setScalar(s); up.add(g); return g; }, put = (g, geo, m, x = 0, y = 0, z = 0) => { const e = new T.Mesh(geo, m); e.position.set(x, y, z); g.add(e); return e; }, ovoid = new T.SphereGeometry(1, 10, 8);
        const beans = (g, n, size, place) => { const m = new T.InstancedMesh(ovoid, BEAN, n); for (let i = 0; i < n; i++) { place(i); o.scale.set(size * 1.25, size * 0.72, size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#7a4a2c', '#8a5633', '#6b3f25', '#94603a'][i % 4])); } m.frustumCulled = false; g.add(m); tagged.day.push(m); return m; };
        // 烘豆機：窗裡的豆子被滾筒帶上去再落下來
        const roaster = at(-4.2, 0, -3.72), N = 30, window_ = beans(roaster, N, 0.021, i => o.position.set(0, 1.06, 0.4)), low_ = -1.95, top_ = 0.75; let drum = 0;
        const tumble = () => { for (let i = 0; i < N; i++) { const u = (i / N + drum + dice(i) * 0.02) % 1, R = 0.118 - (i % 4) * 0.017; let x, y; if (u < 0.62) { const a = low_ + (top_ - low_) * u / 0.62; x = Math.cos(a) * R; y = Math.sin(a) * R; } else { const k = (u - 0.62) / 0.38; x = R * (Math.cos(top_) + (Math.cos(low_) - Math.cos(top_)) * k); y = R * (Math.sin(top_) + (Math.sin(low_) - Math.sin(top_)) * k * k); } o.position.set(x, 1.06 + y, 0.396 + (i % 3) * 0.006); o.rotation.set(0, 0, i + u * 6.283); o.scale.set(0.026, 0.016, 0.014); o.updateMatrix(); window_.setMatrixAt(i, o.matrix); } window_.instanceMatrix.needsUpdate = true; }; tumble();
        const tray = at(-4.2, 0.606, -2.92), rings = [[0.07, 0.2, 46], [0.21, 0.325, 110]].map(([a, b, n], k) => { const g = new T.Group(); tray.add(g); beans(g, n, 0.024, i => { const r = Math.sqrt(a * a + (b * b - a * a) * dice(i * 3 + k * 500)), w = i * 2.39996; o.position.set(Math.cos(w) * r, 0.004, Math.sin(w) * r); o.rotation.set(0, i * 1.7 + k, 0); }); return g; });
        const arms = new T.Group(); tray.add(arms); [0, PI / 2].forEach(a => { put(arms, new T.BoxGeometry(0.66, 0.022, 0.03), STEEL, 0, 0.036, 0).rotation.y = a; }); put(arms, new T.CylinderGeometry(0.045, 0.045, 0.03, 24), STEEL, 0, 0.075, 0);
        // 攪拌機：鉤子一邊自轉一邊繞圈，麵糰跟著慢慢翻
        const mixer = at(4.75, 0.91, -3.75, -0.6, 1.2), bowl = new T.Group(); bowl.position.set(0, 0.3, 0.1); mixer.add(bowl); put(bowl, new T.CylinderGeometry(0.146, 0.146, 0.004, 48), HOLE, 0, 0, 0);
        const lump = new T.SphereGeometry(0.128, 64, 24, 0, PI * 2, 0, PI / 2), P = lump.attributes.position, tint = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), f = Math.cos(3 * a + 26 * r) * Math.min(1, r / 0.03) * Math.min(1, (0.135 - r) / 0.03), k = 1 + 0.3 * f; c.set('#f2cf86').lerp(new T.Color('#fff0c4'), 0.5 + 0.5 * f); tint.push(c.r, c.g, c.b); P.setXYZ(i, x * (0.94 + 0.06 * Math.cos(2 * a)), y * 0.42 * k, z * (0.94 + 0.06 * Math.cos(2 * a))); } lump.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); DOUGH.vertexColors = true; lump.computeVertexNormals(); const dough = put(bowl, lump, DOUGH, 0, 0.003, 0); tagged.day.push(dough);
        const orbit = new T.Group(), hook = new T.Group(); hook.position.x = 0.035; orbit.add(hook); bowl.add(orbit); class Coil extends T.Curve { getPoint(t, v = new T.Vector3()) { const a = t * 7, r = 0.05 * Math.sin(Math.min(1, t * 1.3) * PI * 0.72); return v.set(Math.cos(a) * r, 0.095 - t * 0.075, Math.sin(a) * r); } } put(hook, new T.TubeGeometry(new Coil(), 40, 0.011, 8), STEEL);
        // 煙：先往外冒，越靠近排煙罩越往裡收，到罩子底下就沒了
        const start = [], end = [], seed = [], puff = (n, from, spread, to, k) => { for (let i = 0; i < n; i++) { const q = seed.length; start.push(from[0] + (dice(q) - 0.5) * spread[0], from[1], from[2] + (dice(q + 1) - 0.5) * spread[1]); end.push(to[0] + (dice(q + 2) - 0.5) * 0.35, to[1], to[2]); seed.push((i + 0.5 * dice(q + 3)) / n, dice(q + 4), k); } };
        puff(18, [-4.2, 1.62, -3.38], [0.34, 0.1], [-4.2, 2.33, -3.6], 0); puff(30, [-4.2, 0.66, -2.92], [0.44, 0.44], [-4.2, 2.33, -3.58], 1); puff(26, [3.22, 1.7, -3.36], [0.62, 0.06], [3.32, 2.33, -3.6], 2);
        const cloud = new T.BufferGeometry(); [['position', start], ['aim', end], ['seed', seed]].forEach(([n, v]) => cloud.setAttribute(n, new T.Float32BufferAttribute(v, 3)));
        const fog = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, amount: { value: new T.Vector3() }, tall: { value: 900 } },
            vertexShader: 'attribute vec3 aim, seed; uniform float t, tall; uniform vec3 amount; varying float a; varying float turn;\nvoid main(){ float far = seed.z > 0.5 && seed.z < 1.5 ? 1.0 : 0.0, u = fract(seed.x + t * mix(0.3, 0.17, far)), pull = smoothstep(0.45, 1.0, u); vec3 p = mix(position, aim, vec3(pull, u, pull)); p.x += sin(t * 0.7 + seed.y * 6.28 + u * 5.0) * 0.05 * (1.0 - pull); p.z += 0.12 * sin(u * 3.1416) * (1.0 - far);\nfloat on = seed.z < 0.5 ? amount.x : seed.z < 1.5 ? amount.y : amount.z; a = on * smoothstep(0.0, 0.22, u) * (1.0 - smoothstep(0.72, 1.0, u)); turn = seed.y * 6.28 + t * 0.25;\nfloat size = mix(0.18, mix(0.42, 0.34, far), smoothstep(0.0, 0.6, u)) * (1.0 - 0.55 * pull); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); gl_PointSize = size * projectionMatrix[1][1] * tall * 0.5 / gl_Position.w; }',
            fragmentShader: 'varying float a; varying float turn;\nvoid main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), w = atan(q.y, q.x) + turn, edge = 1.0 - smoothstep(0.1, 1.0, r * (1.0 + 0.13 * sin(w * 3.0) + 0.08 * sin(w * 5.0 + 1.7))); if (a * edge < 0.004) discard; gl_FragColor = vec4(0.63, 0.65, 0.68, a * edge * 0.62); }' });
        const smoke = new T.Points(cloud, fog); smoke.position.y = F2; smoke.frustumCulled = false; const size = new T.Vector2(); smoke.onBeforeRender = r => { fog.uniforms.tall.value = r.getDrawingBufferSize(size).y; }; up.add(smoke); smoke.visible = false;
        // 屋頂兩支煙囪的煙：一支接烘豆機、一支接烤箱；營業時一直有，機器在動時更濃（擁有者 2026-12-26：代表很認真在工作），休息後才停；慢慢往上飄、變大、變淡，順著風一點點歪（擁有者 2026-12-26）
        const flue = new T.BufferGeometry(), fs = [], fp = []; for (let i = 0; i < 56; i++) { fp.push(i % 2 ? -0.4 : 0.4, 16.82, -7.925); fs.push(((i >> 1) + 0.5 * dice(i)) / 28, dice(i + 9), i % 2); } flue.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); flue.setAttribute('seed', new T.Float32BufferAttribute(fs, 3));
        const vapor = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: fog.uniforms.t, amount: { value: new T.Vector3() }, tall: fog.uniforms.tall, tint: { value: chimney.tint }, wind: chimney.wind },
            vertexShader: 'attribute vec3 seed; uniform float t, tall, wind; uniform vec3 amount; varying float a; varying float turn;\nvoid main(){ float u = fract(seed.x + t * 0.13), w = seed.y * 6.283; vec3 p = position; p += vec3(cos(w), 0.0, sin(w)) * mix(0.2, 0.55, u); p.y += 3.7 * u; p.x += wind * u * u + 0.16 * sin(t * 0.5 + u * 4.0) * u; p.z += 0.12 * cos(t * 0.4 + w) * u;\na = (seed.z < 0.5 ? max(amount.x, amount.y * 0.7) : amount.z) * smoothstep(0.0, 0.1, u) * (1.0 - smoothstep(0.35, 1.0, u)); turn = w + t * 0.2; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); gl_PointSize = mix(0.42, 1.8, u) * projectionMatrix[1][1] * tall * 0.5 / gl_Position.w; }',
            fragmentShader: fog.fragmentShader.replace('varying float a;', 'uniform vec3 tint; varying float a;').replace('vec4(0.63, 0.65, 0.68, a * edge * 0.62)', 'vec4(tint, a * edge * 0.7)') });
        const plume = new T.Points(flue, vapor); plume.frustumCulled = false; plume.onBeforeRender = smoke.onBeforeRender; plume.visible = false; out.add(plume);
        const fire = []; up.traverse(m => { if (m.isMesh && /^oven_(glow|lamp)$/.test(m.material.name) && !fire.includes(m.material)) fire.push(m.material); });
        const chance = Math.random() * 1000, skip = { mix: 0.2, roast: 0.25, oven: 0.15 }, was = { roast: 0, cool: 0, oven: 0, mix: 0 }, wait = [], later = (s, f) => wait.push([s, f]); let started = false;
        const full = (m, on) => { m.userData.n ??= m.count; m.count = on ? m.userData.n : 0; }, tray_ = [...rings[0].children, ...rings[1].children];
        const follow = (runs, dt) => {   // 豆子和蛋糕照步驟走：豆槽 → 滾筒 → 冷卻盤 → 收走；生的進爐 → 出爐放到下面的架上
            for (let i = wait.length - 1; i >= 0; i--) if ((wait[i][0] -= dt) <= 0) wait.splice(i, 1)[0][1]();
            const now = { roast: runs('roast'), cool: runs('roast', 14), oven: runs('oven'), mix: runs('mix') }, first = !started; started = true;
            if (first) { full(window_, now.roast); tray_.forEach(m => full(m, now.cool)); stock('tray', !!now.cool); dough.scale.setScalar(now.mix || Math.random() < 0.5 ? 1 : 0.0001); if (now.oven) load(); }
            if (now.roast && !was.roast) { full(window_, 1); later(2.5, () => stock('hopper', false)); }
            if (!now.roast && was.roast) later(2, () => { if (!was.roast) full(window_, 0); });
            if (now.cool && !was.cool) { tray_.forEach(m => full(m, 1)); stock('tray', true); }
            if (!now.cool && was.cool) { later(9 + Math.random() * 12, () => { if (!was.cool && Math.random() < 0.8) { tray_.forEach(m => full(m, 0)); stock('tray', false); swap(/^bag/, 1); } }); later(8, () => stock('hopper', Math.random() < 0.8)); }
            if (now.oven && !was.oven) load(); if (!now.oven && was.oven) later(5 + Math.random() * 8, () => { if (was.oven || Math.random() < 0.25) return; some(/^oven/, 0); some(/^shelf/, 0.75); });
            if (now.mix && !was.mix) dough.scale.setScalar(1); if (!now.mix && was.mix) later(8, () => { if (!was.mix && Math.random() < 0.6) dough.scale.setScalar(0.0001); }); Object.assign(was, now);
        }, load = () => { const sure = Math.floor(Math.random() * 3); for (let n = 0; n < 3; n++) { const on = n === sure || Math.random() < 0.55, miss = Math.random() < 0.4 ? Math.floor(Math.random() * 4) : -1; for (let k = 0; k < 4; k++) stock('oven' + n + '.' + k, on && k !== miss); } };
        const ease = (k, to, dt, s) => { gearNow[k] += Math.max(-dt / s, Math.min(dt / s, to - gearNow[k])); const v = gearNow[k]; return v * v * (3 - 2 * v); }; let spin = 0, puffing = town.closed() ? 0 : 0.8;
        gear = (t, dt) => {
            const list = TURNS[shift] || {}, runs = (k, late = 0) => +(list[k] || []).some(([a, b], i) => ((t - a - late) % 90 + 90) % 90 < b - a && dice(Math.floor((t - a - late) / 90) * 7 + i * 3 + k.length + chance) > skip[k]), quiet = shift === 'rest' ? 0.5 : 1;
            const mixing = ease('mix', runs('mix'), dt, 1.6 * quiet), roasting = ease('roast', runs('roast'), dt, 2.5 * quiet), cooling = ease('cool', runs('roast', 14), dt, 2.5 * quiet), baking = ease('oven', runs('oven'), dt, 3.5 * quiet);
            follow(runs, dt);
            if (roasting) { drum = (drum + dt * 0.42 * roasting) % 1; tumble(); }
            if (cooling) { arms.rotation.y -= dt * 1.7 * cooling; rings[0].rotation.y -= dt * 0.75 * cooling; rings[1].rotation.y -= dt * 0.5 * cooling; }
            if (mixing) { spin += dt * mixing; orbit.rotation.y = spin * 3.2; hook.rotation.y = -spin * 7.4; dough.rotation.y = spin * 1.5; dough.scale.set(1 + 0.03 * Math.sin(spin * 3.2), 1 + 0.07 * Math.sin(spin * 6.4), 1 - 0.03 * Math.sin(spin * 3.2)); }
            fog.uniforms.t.value = (fog.uniforms.t.value + dt) % 25132.7; fog.uniforms.amount.value.set(roasting, cooling, baking); smoke.visible = roasting + cooling + baking > 0.002; puffing += ((town.closed() ? 0 : 0.8) - puffing) * Math.min(1, dt * 0.6);
            // 首頁正面保持無煙，轉到側後方或拉至遠景才逐漸出現。
            const showFlue = Math.max(T.MathUtils.smoothstep(1 - Math.cos(yaw - FACE), 0.38, 1.15), T.MathUtils.smoothstep(wideK, 0.22, 0.62));
            vapor.uniforms.amount.value.set(showFlue * Math.max(puffing, roasting), 0, showFlue * Math.max(puffing, baking));
            plume.visible = showFlue > 0.001 && (puffing > 0.01 || roasting + baking > 0.002);
            if (shift === 'prep' || shift === 'bake') fire.forEach(m => { m.emissiveIntensity = 0.45 + 1.05 * baking; });
        };
        if (ask.has('stats')) town.gear = { now: gearNow, TURNS };
    }
    async function furnish() {   // 第一次上二樓才做：下載模型、畫牌子、建人物
        const [room] = await Promise.all([model('office'), ...['900', '700'].map(w => document.fonts.load(w + ' 40px "CD Sans TC"', '咖啡甜點製作區早上備料下午出爐晚上包裝收工休息，極致是算出來的。').catch(() => {}))]);
        if (stopped) return;
        lit(room); boards(); benches(); room.updateMatrixWorld(true); sortGoods(room);
        crewPlan.push(...SHIFT[phase()].steps); team = [town.worker({ shirt: '#1d1d1f', apron: '#3ccfd3', pants: '#3a3f4b', hat: 'chef' }, 0.97, F2, crewPlan)];
        staff = town.crowd(team, up); up.children.forEach(cast); if (renderer.compileAsync) await renderer.compileAsync(room, camera, scene);
        if (!stopped) { up.add(room); gears(); shift = ''; change(); peek(); light(); }
    }
    async function loft() {   // 三樓：休息室、辦公室。第一次去、或店開好以後的空檔才下載
        const [room] = await Promise.all([model('lounge'), document.fonts.load('900 40px "CD Sans TC"', '員工休息室辦公').catch(() => {})]); if (stopped) return;
        lit(room); [[-4.6, '員工休息室', '#FF7EB3'], [4.6, '辦公室', '#3CCFD3']].forEach(([x, a, k]) => sign(2.5, 0.56, x, F3 + 2.83, -4.13, (c, w, h) => { c.fillStyle = k; c.fillRect(w * 0.06, h * 0.2, w * 0.014, h * 0.6); c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; font(c, 900, h * 0.56); c.fillText(a, w * 0.12, h * 0.53); }, attic)); wideScreen();
        attic.children.forEach(cast); cast(room); if (renderer.compileAsync) await renderer.compileAsync(room, camera, scene);
        if (!stopped) { attic.add(room); attic.userData.on = true; peek(); light(); }
    }
    /* 從外面看得到二樓裡面（擁有者 2026-12-25）：真的二樓放進外觀，牆和地板用外觀那一份的。不管畫質多低都放真的，簡單的替身一律不顯示（擁有者 2026-12-26 截圖：替身的椅子只剩一片板子，很怪） */
    let seen = false;
    function peek() {
        const was = seen; seen = !!team.length && up.children.length > 0 && !!tagged.sh.length; const outside = floor === 0;
        up.visible = floor === 2 || (outside && seen); tagged.sh.forEach(o => { o.visible = !outside; }); tagged.dm.forEach(o => { o.visible = false; }); attic.visible = floor === 5 || (outside && !!attic.userData.on); [up, attic].forEach(g => g.traverse(o => { if (o.isMesh) o.receiveShadow = !outside && !o.material.transparent; })); if (was !== seen && !stopped) light();
    }
    const boards = () => {
        area = sign(2.5, 0.6, 0.75, F2 + 2.83, -4.13, (c, w, h) => {
            const u = h / 246; c.fillStyle = '#FF7EB3'; c.fillRect(44 * u, 40 * u, 14 * u, h - 80 * u); c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; font(c, 900, 104 * u); c.fillText('咖啡甜點製作區', 92 * u, h * 0.36); font(c, 700, 50 * u); c.fillText(SHIFT[shift || phase()].word + '，極致是算出來的。', 96 * u, h * 0.76);
        }, up);
    }, wideScreen = () => {
        // 曲面螢幕的畫面：彎的弧度跟 lounge.py 一樣
        const c = document.createElement('canvas'); c.width = 1024; c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, 1024, 360); g.fillStyle = '#1D1D1F'; g.fillRect(0, 0, 1024, 26);
        [[24, 48, 250, 288], [298, 48, 430, 288], [752, 48, 248, 134], [752, 202, 248, 134]].forEach(r => { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(...r, 16); g.fill(); }); g.fillStyle = '#D2D2D7'; for (let i = 0; i < 6; i++) g.fillRect(48, 80 + i * 40, 200 - i * 37 % 70, 14);
        g.lineWidth = 9; g.lineJoin = 'round'; [['#3CCFD3', [260, 190, 150, 128, 112, 100]], ['#FF7EB3', [285, 262, 226, 196, 182, 150]]].forEach(([k, ys]) => { g.strokeStyle = k; g.beginPath(); ys.forEach((y, i) => g.lineTo(330 + i * 73, y)); g.stroke(); });
        ['#1D1D1F', '#3CCFD3', '#FF7EB3', '#1D1D1F'].forEach((k, i) => { g.fillStyle = k; g.fillRect(784 + i * 50, 160 - 22 * (i + 1), 32, 22 * (i + 1)); }); g.fillStyle = '#3CCFD3'; g.fillRect(776, 232, 200, 18); g.fillStyle = '#D2D2D7'; g.fillRect(776, 264, 160, 14); g.fillRect(776, 292, 120, 14);
        const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; const geo = new T.PlaneGeometry(1, 0.46, 28, 1), at = geo.attributes.position, R = 1.33; for (let i = 0; i < at.count; i++) { const a = at.getX(i) * 1.05; at.setX(i, R * Math.sin(a)); at.setZ(i, 0.02 + R - R * Math.cos(a)); }
        const screen = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex })); monitor = screen.material; screen.position.set(3.9, F3 + 1.23, -1.87); attic.add(screen);
        // 休息室的電視：一張靜態的山景（自己畫的），跟電腦螢幕一起開關。位置要對 lounge.py 的 tv
        const c2 = document.createElement('canvas'); c2.width = 768; c2.height = 432; const p = c2.getContext('2d'), hill = (k, l) => { p.fillStyle = k; p.beginPath(); p.moveTo(0, 432); l.forEach(([x, y]) => p.lineTo(x, y)); p.lineTo(768, 432); p.fill(); }; p.fillStyle = '#d5f3f6'; p.fillRect(0, 0, 768, 432); p.fillStyle = '#ffffff'; p.beginPath(); p.arc(560, 120, 46, 0, 7); p.fill();
        hill('#8fd6dc', [[0, 250], [150, 130], [270, 220], [420, 100], [590, 240], [690, 180], [768, 230]]); hill('#4fa98f', [[0, 320], [180, 240], [340, 310], [520, 230], [768, 330]]); hill('#2f7d63', [[0, 380], [230, 330], [470, 390], [768, 350]]);
        const pic = new T.CanvasTexture(c2); pic.colorSpace = T.SRGBColorSpace; const show = new T.Mesh(new T.PlaneGeometry(1.41, 0.79), new T.MeshBasicMaterial({ map: pic })); telly = show.material; show.position.set(-2.772, F3 + 1.0, 2.1); show.rotation.y = -Math.PI / 2; attic.add(show);
    };

    /* 整棟店的外觀：第一次拉遠才下載 */
    async function facade() {
        const house = await model('outside'); if (stopped) return;
        house.traverse(m => { if (!m.isMesh) return; if (m.material.name === 'pad') m.material.aoMap = null; if (m.material.name === 'pad_mark') m.material.color.set('#ff5079'); });
        const emblem = new T.TextureLoader().load('images/unicorn-logo-white.png');
        emblem.colorSpace = T.SRGBColorSpace;
        emblem.anisotropy = 4;
        const crest = new T.Mesh(new T.PlaneGeometry(4.295, 4.295), new T.MeshBasicMaterial({
            map: emblem, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        }));
        crest.rotation.x = -Math.PI / 2;
        crest.position.set(0, 15.092, -2.4);
        house.add(crest);
        sign(4.6, 0.52, 0, 3.45, 4.33, (c, w, h) => { c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 700, 88); c.fillText('Project.CD', w / 2, h * 0.5); }, out);   // 招牌只有品牌名，在大門正上方（擁有者 2026-12-25）
        house.userData.house = true; lit(house);
        if (renderer.compileAsync) await renderer.compileAsync(house, camera, scene);
        if (!stopped) out.add(house);
    }
    /* 休息時的店面：窗簾放下、燈關掉、螢幕關掉。門上不掛牌子（擁有者 2026-12-25：很土，燈暗了就代表關門） */
    const night = new T.Group(); let monitor = null, telly = null; const leds = []; night.visible = false; out.add(night);
    // 每扇窗一片：[寬, 上緣, 放下多長, x, z, 轉向]。一樓正面兩片、兩側，二、三樓正面、兩側、三樓後面（擁有者 2026-12-25：側邊和二樓也要）；從上面捲下來，底下一條黑色壓條。側邊的要緊貼玻璃，不然矮牆、層架、盆栽會穿出來（擁有者 2026-12-26）
    const blinds = [...[-4.5, 4.5].map(x => [6.18, 5.14, 4.98, x, 3.98]), ...[[4.86, 4.58], [9.66, 3.1], [14.36, 3.1]].flatMap(([top, long]) => [-7.72, 7.72].map(x => [7.18, top, long, x, 0.05, 1])), [15.1, 9.84, 4.16, 0, 3.98], [15.1, 14.54, 4.16, 0, 3.98], [4.28, 13.84, 2.56, 4.6, -10.1]].map(([w, top, long, x, z, side]) => {
        const g = new T.Group(), cloth = new T.Mesh(new T.BoxGeometry(w, 1, 0.03).translate(0, -0.5, 0), new T.MeshStandardMaterial({ color: '#f1f1ef', roughness: 0.85 })), bar = new T.Mesh(new T.BoxGeometry(w, 0.05, 0.04), new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.85 }));
        g.add(cloth, bar); g.position.set(x, top, z); if (side) g.rotation.y = Math.PI / 2; night.add(g); return { cloth, bar, long };
    });
    let roll = 0, shutTo = 0; const drape = v => { roll = v; night.visible = v > 0; const e = v * v * (3 - 2 * v); blinds.forEach(b => { b.cloth.scale.y = Math.max(0.001, b.long * e); b.bar.position.y = -b.long * e; }); renderer.shadowMap.needsUpdate = true; };
    let pad = null; const hall = [cab.children[2].material, cab.children[6].material, ...cargo.children.map(m => m.material)], glass = [], lit = o => { o.traverse(m => { if (m.isMesh && /^led/.test(m.material.name) && !leds.includes(m.material)) { m.material.userData.on = m.material.emissiveIntensity; leds.push(m.material); } if (m.isMesh && m.material.name === 'pad_light') pad = m.material; if (m.isMesh && /^hall|^deck/.test(m.material.name)) { hall.push(m.material); if (o.userData.house) { m.receiveShadow = false; m.material.aoMapIntensity = 0.35; m.material.userData.two = true; } } if (m.isMesh && /^glass_(dark|two)/.test(m.material.name)) { m.material.color.set('#a9c8cf'); glass.push(m.material); m.material.userData.two = m.material.name === 'glass_two'; } }); light(); };

    /* 光線：太陽的位置照台北現在的時間算（boot.js 的 cafeSky），雲、雨、霧照氣象署的觀測（app.js 的 cafeWeather） */
    const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k), clamp = v => Math.max(0, Math.min(1, v)); scene.fog = new T.Fog('#ffffff', 60, 120); scene.background = new T.Color(); let mist = 0, daylightHaze = 0;
    // 日系動畫感天空漸層穹頂（1 個 Draw Call，頭頂深湛藍→中段天青／黃昏紫紅→地平柔亮光暈＋太陽微光，陰雨自動融合）
    const skyU = { top: { value: new T.Color('#1e6fd9') }, mid: { value: new T.Color('#5ebbf8') }, bot: { value: new T.Color('#d6f0ff') }, sun: { value: new T.Vector3(0.4, 0.5, -0.6) }, glow: { value: new T.Color('#fff5dc') }, glare: { value: 0.45 } };
    const skyDome = new T.Mesh(new T.SphereGeometry(2250, 24, 14), new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 top, mid, bot, sun, glow; uniform float glare; varying vec3 vDir; void main(){ float h = clamp(vDir.y, 0.0, 1.0); vec3 c = mix(bot, mid, smoothstep(0.0, 0.24, h)); c = mix(c, top, smoothstep(0.18, 0.78, h)); float s = max(0.0, dot(normalize(vDir), normalize(sun))); c += glow * (pow(s, 7.0) * 0.28 + pow(s, 64.0) * 0.55) * glare; gl_FragColor = vec4(c, 1.0); }'
    })); skyDome.frustumCulled = false; skyDome.renderOrder = -10; scene.add(skyDome);
    function light() {
        const s = window.cafeSky(), w = window.cafeWeather || { cloud: 0.3, rain: 0, fog: 0, wind: 2 }, d = clamp((s.alt + 6) / 14), gold = Math.exp(-(((s.alt - 3) / 7) ** 2)) * (1 - w.cloud * 0.85), gray = w.cloud * d, wetness = Math.min(1, w.rain * 1.6);
        town.alps.month(new Date(s.now + 288e5).getUTCMonth());
        hemi.intensity = 0.5 + 1 * d + 0.75 * gray - 0.15 * wetness * d; hemi.color.copy(mix('#8fa3c8', '#ffffff', d)).lerp(new T.Color('#ffd9c2'), gold * 0.5);
        const high = Math.max(s.alt, 14) * Math.PI / 180, az = s.az * Math.PI / 180;
        if (s.alt > -4) { sun.position.set(Math.sin(az) * Math.cos(high), Math.sin(high), -Math.cos(az) * Math.cos(high)).multiplyScalar(34); sun.intensity = 0.2 + 2.1 * clamp((s.alt + 4) / 14) * (1 - 0.78 * w.cloud); sun.color.copy(mix('#fffaf3', '#ffab70', gold * 0.8)); }
        else { sun.position.set(14, 26, 20); sun.intensity = 0.5 * (1 - 0.5 * w.cloud); sun.color.set('#9fb4e0'); }
        town.hours(window.cafeOpen()); const home = town.away.t, off = town.closed() && home !== -1 && home > 1, come = town.come.t, gone = home === 999 && !(come > town.come.lit), on = off ? 0.06 : 1, back = gone ? 0.06 : 1; shutTo = off ? 1 : 0; if (calm || !openAt) drape(shutTo); leds.forEach(m => { m.emissiveIntensity = m.userData.on * (m.userData.back ? back : on); }); tagged.day.forEach(o => { if (!/^loaf_/.test(o.material.name)) o.visible = !off; }); [monitor, telly].forEach(m => { if (m) m.color.set(off ? '#1d1d1f' : '#ffffff'); }); if (team[0]) team[0].root.scale.setScalar(off ? 0.0001 : 0.97);   // 客人都走了才關燈
        if (pad) pad.emissiveIntensity = 0.15 + 1.1 * (1 - d);   // 停機坪外圈的青色光，天黑才亮
        hall.forEach(m => { m.emissive.set('#fff1dd').multiply(m.color); m.emissiveIntensity = m.userData.cargo ? 0.16 + 0.45 * (1 - d) * back : m.userData.two ? (0.12 + 0.24 * (1 - d)) * on : (m.name === 'hall' ? 0.36 : 0.28) * (1 - d) * back; });   // 二樓後面走廊的燈：兩個店員開車離開後才關
        lamps.forEach(l => { l.intensity = (7.5 * (1 - d) + 2.2 * wetness * d) * on; }); glass.forEach(m => { m.emissive.copy(d > 0.5 ? mix('#f4f4f2', '#a4c8cf', d * 2 - 1) : mix('#ffe9c8', '#f4f4f2', d * 2)); if (m.userData.two && seen) { m.opacity = 0.1; m.emissiveIntensity = 0.02 + 0.03 * d + 0.04 * (1 - d) * on; } else m.emissiveIntensity = 0.10 + 0.10 * gray * d + 0.38 * (1 - d) * on; });   // 白天淺藍、晚上柔暖白不過曝
        const dim = 1 - 0.28 * wetness; town.M.road.color.copy(mix('#50545e', '#a7a8a5', d)).multiplyScalar(dim); town.M.road.roughness = 1 - 0.6 * wetness; town.M.walk.color.copy(mix('#b9bdc9', '#d8d6ce', d)).multiplyScalar(dim); town.M.curb.color.copy(mix('#9a9aa4', '#c2c7d0', d)); town.M.grass.color.copy(mix('#1b271e', '#a3c795', d)).multiplyScalar(dim); town.HILL.color.copy(mix('#93adb8', '#ffffff', d)).multiplyScalar(dim);
        const e = Math.sqrt(d), sky = mix('#101a2c', '#eaf0f8', e).lerp(mix('#10141d', '#c9ced6', e), w.cloud * 0.9).lerp(mix('#0a0b10', '#aeb5c0', e), wetness * 0.8).lerp(new T.Color('#ffcdb0'), gold * 0.7); // 沿用原有霧與背景，天氣更新時才算晴空偏色。夜雨、濃霧維持原色。
        daylightHaze = d * (1 - w.cloud) * (1 - wetness) * (1 - w.fog) * (1 - gold);
        scene.fog.color.copy(sky).lerp(new T.Color('#a4dcfa'), daylightHaze).lerp(new T.Color('#ffb58a'), gold * 0.55);
        scene.background.copy(sky).lerp(new T.Color('#4eb4f5'), daylightHaze); mist = w.fog;
        // 同步更新日系動畫三段天空漸層（晴空鈷藍、黃昏魔幻紫紅金橘、夜晚深邃星海）
        const clearK = (1 - w.cloud * 0.82) * (1 - wetness * 0.85) * (1 - w.fog * 0.9);
        const topClear = mix('#070d1f', '#1c6bd6', e).lerp(new T.Color('#2c255e'), gold * 0.85);
        const midClear = mix('#101d3a', '#5ebbf8', e).lerp(new T.Color('#b85a82'), gold * 0.88);
        const botClear = mix('#1b2c48', '#d6f0ff', e).lerp(new T.Color('#ff9d5c'), gold * 0.92);
        skyU.top.value.copy(sky).lerp(topClear, 0.35 + 0.65 * clearK);
        skyU.mid.value.copy(sky).lerp(midClear, 0.35 + 0.65 * clearK);
        skyU.bot.value.copy(scene.fog.color).lerp(botClear, 0.45 * clearK);
        skyU.sun.value.copy(sun.position).normalize();
        skyU.glow.value.copy(mix('#fff6e0', '#ffaa5e', gold * 0.9));
        skyU.glare.value = (0.35 + 0.65 * gold) * d * clearK;
        chimney.tint.copy(mix('#ffffff', '#f3f5f7', d)); chimney.wind.value = 0.35 + Math.min(w.wind || 0, 12) * 0.12; town.dress(ask.has('temp') ? +ask.get('temp') : w.temp ?? null); change(); town.dusk(1 - d); town.weather(w.rain, w.wind, d < 0.5, level); renderer.shadowMap.needsUpdate = true;
    }

    /* 送貨車：只在後面進貨（前面那台擁有者 2026-12-25 刪掉了）。開進來、停好、再開走的時間在 street.js 的 supply() */
    const truck = new T.Group(), dust = new T.Group(); scene.add(truck, dust);
    /* 送貨車、垃圾車永遠看得到、大小永遠不變，就算擋到房子也不收起來（擁有者 2026-12-26：開到後門時會莫名其妙消失，兩台車都不能消失） */
    function drive(g, s) {
        g.visible = town.alps.ride(g, s.x, s.z, s.turn);   // 沿著環園車道開，全景也看得到
    }

    /* 標籤 */
    const pins = Object.entries(SPOT).filter(([, s]) => !s.hide && !s.quiet).map(([k, s]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.dataset.open = k; b.textContent = s.label; pinsEl.append(b);
        b.hidden = (s.floor ?? 1) !== 0; return { k, s, b, v: new T.Vector3(...s.at) };
    });
    const boxes = Object.entries(SPOT).filter(([, s]) => s.box && !s.quiet).map(([k, { box: b, floor: f = 1 }]) => ({ k, f, box: new T.Box3().setFromCenterAndSize(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])) }));
    ['roast', 'recipe', 'gifts', 'wc'].forEach(k => { const b = SPOT[k].also; boxes.push({ k, f: SPOT[k].floor || 1, box: new T.Box3().setFromCenterAndSize(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])) }); });
    boxes.push({ k: 'wc', f: 1, floorTag: true, box: new T.Box3().setFromCenterAndSize(new T.Vector3(-5.4, 0.14, -5.95), new T.Vector3(1.05, 0.04, 1.05)) });
    const crewOf = { girl: () => town.girl, boy: () => team[0] }; Object.keys(crewOf).forEach(k => boxes.push({ k, f: SPOT[k].floor || 1, box: new T.Box3() }));

    { const at = boxes.findIndex(b => b.k === 'product'), b = boxes[at].box; boxes.splice(at, 1, ...[0, 1, 2].map(i => ({ k: 'product', f: 1, pick: i, box: new T.Box3(new T.Vector3(i ? CASE(i) - 0.45 : b.min.x, b.min.y, b.min.z), new T.Vector3(i < 2 ? CASE(i) + 0.45 : b.max.x, b.max.y, b.max.z)) }))); }   // 甜點櫃分三格，點哪一格就是哪個口味
    let flavor;

    /* 鏡頭 */
    let floor = 0, pano = false; const FACE = -0.66, ready = {}, HOME = { look: [0, 1.25, 0.5], zoom: 1.04 }, TOP = { look: [0, F2 + 0.9, 0.5], zoom: 1.06 }, VIEW = [{ look: [0, 8.1, -0.6], zoom: innerWidth < innerHeight ? 1.3 : 1.95 }, HOME, TOP, null, { look: [0.1, 0.4, -2.4], zoom: 1.3 }, { look: [0, F3 + 0.9, 0.5], zoom: 1.06 }], goal = { p: new T.Vector3(...VIEW[0].look), zoom: VIEW[0].zoom, shift: 0, drop: 0 }, now = { p: goal.p.clone(), zoom: goal.zoom * 1.12, shift: 0, drop: 0 };
    const eye = new T.Vector3(); let W = 1, H = 1, base = 40, yaw = FACE, yawGoal = FACE, mag = 1, tilt = 0.2, near2 = 1, wideK = 0, roomK = 0, flown = 9, rise = 0, reach3 = 40; const slip = new T.Vector3(), slid = new T.Vector3(), held = { f: 0, rear: 0, ox: 0, oy: 0 };   // rise＝右鍵上下拖，比平常的角度高多少低多少
    const PANORAMA = 780;   // 全景：最遠距離（公尺）（擁有者 2026-12-26 晚上用截圖指定最遠就到這裡）
    const lean = () => floor ? 0.53 : T.MathUtils.lerp(Math.min(0.16, Math.asin(Math.min(1, 8 / (base * VIEW[0].zoom)))), 0.43, wideK), face = () => floor ? 0 : FACE, climb = v => { rise = Math.max(pano ? lean() - 0.02 : floor === B1 ? 0.22 : floor ? -1.3 : -0.12, Math.min(1.5, lean() + v)) - lean(); };   // 外觀的鏡頭高度剛好跟屋頂上緣一樣高，正面才是一條乾淨的直線
        // mag＝滾輪放大縮小的倍數
    const NEAR = 0.3, EDGE = 1.35, FAR = 3;   // 最近、裡面和外觀的分界、最遠
    function size() {
        W = stage.clientWidth; H = stage.clientHeight;
        renderer.setPixelRatio(phone ? Math.min(devicePixelRatio, [2, 2, 1.5, 1][level]) : level > 1 ? LEVEL[level].dpr : level ? 1 : W * H * 4 < 9.4e6 ? 2 : Math.max(1, Math.min(devicePixelRatio, Math.sqrt(9.4e6 / (W * H))))); renderer.setSize(W, H); camera.aspect = W / H;   // 最高畫質多畫一點再縮小，遠處的細線才不會閃；跑不動會自動降級
        const half = Math.tan(22 * Math.PI / 360);
        base = Math.max(10.9 * H / Math.max(H - 76, 200) / (2 * half), 20.9 / (2 * half * camera.aspect));    // 整家店剛好放進畫面
    }
    addEventListener('resize', size, on); size();

    const ray = new T.Raycaster(), hitP = new T.Vector3();
    function hit(e) {
        const r = stage.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), camera);
        let best = null, d = 1e9; flavor = undefined;
        boxes.forEach(b => { if (b.f === floor && (!b.floorTag || floorTag[0].visible) && !(lower.back > 0.5 && (b.k === 'news' || b.k === 'office')) && ray.ray.intersectBox(b.box, hitP)) { const q = hitP.distanceTo(camera.position); if (q < d) { d = q; best = b.k; flavor = b.pick; } } });
        return best;
    }
    // 游標是不是指著屋頂的蓋子（中間沒有被牆擋住）；掀開後點開口也算。hit() 已經把 ray 對好
    const hole = new T.Box3(new T.Vector3(-5.6, 14.3, -8.55), new T.Vector3(-2.4, 14.5, -7.3));
    const onLid = () => { if (floor) return false; const a = ray.intersectObject(lid.g, true)[0], b = lid.want && ray.ray.intersectBox(hole, hitP) ? hitP.distanceTo(camera.position) : 1e9, d = Math.min(a ? a.distance : 1e9, b); if (d > 1e8) return false; const wall = ray.intersectObjects(out.children.filter(o => o !== lid.g && o.visible), true)[0]; return !wall || wall.distance > d - 0.12; };
    let edge = 1e9, edgeL = 0; const cover = () => { const l = document.querySelector('.panel.dock'); edgeL = l ? l.offsetLeft + l.offsetWidth + 50 : 0; const p = document.querySelector('.panel:not([hidden],.off,.dock)'); edge = p && innerWidth > 959 ? p.offsetLeft : 1e9; };   // 被小卡蓋住的標籤要藏起來，鍵盤才不會跳進去
    if (window.cafePaint) window.cafePaint(); cover();
    let drag = null, over = null;
    let aimed = false;
    const setOver = k => { if (k === over) return; over = k; stage.style.cursor = k ? 'pointer' : ''; pins.forEach(p => p.b.classList.toggle('is-over', p.k === k)); };
    const used = kind => { document.body.classList.add('knows'); try { localStorage.setItem('cafe-knows', '1'); } catch (e) { /* 不能存就下次再提示 */ } };
    // 左鍵：點。右鍵按住（Mac 是 control＋按住；觸控螢幕是手指拖）：轉
    const turns = e => e.button === 2 || (e.button === 0 && (e.ctrlKey || e.pointerType === 'touch'));
    // 滾輪按住（手機是兩指）：移動畫面；滾輪點兩下（手機是空白處點兩下）：整個回到一開始的畫面：位置、角度、遠近（擁有者 2026-12-26：中鍵點兩下置中沒反應——原本只移位置，轉過、拉過就看不出來；兩下也要按得很快、手不能滑）。
    // slip＝鏡頭在空間裡移了多少公尺。移的是鏡頭自己，所以移完再轉，是繞著畫面正中間看的東西轉，不會飛出去（擁有者 2026-12-26：有些地方很難轉）
    const slideX = new T.Vector3(), slideY = new T.Vector3(), slideBy = (dx, dy) => {
        const m = 2 * Math.tan(camera.fov * Math.PI / 360) * reach3 / H, far = pano ? 320 : floor ? 9 : 22; slideX.setFromMatrixColumn(camera.matrixWorld, 0); slideY.setFromMatrixColumn(camera.matrixWorld, 1);
        slip.addScaledVector(slideX, -dx * m).addScaledVector(slideY, dy * m).clampLength(0, far); used('move');
    }, centre = () => { slip.set(0, 0, 0); mag = 1; window.CafeScene.front(); used('centre'); };
    let tapAt = 0, lastButton = -1, panned = -1e9;
    const twice = e => {
        const t = performance.now(), yes = lastButton === e.button && t - tapAt < 700;
        lastButton = yes ? -1 : e.button;
        tapAt = yes ? 0 : t;
        if (yes) centre();
        return yes;
    };
    const fingers = new Map(); let pinch = null; const pair = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
    const down = e => {
        if (e.pointerType === 'touch') { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { drag = null; pinch = pair(); stage.setPointerCapture(e.pointerId); return; } }
        if (e.pointerType === 'mouse') { drag = null; fingers.clear(); pinch = null; } if (drag || pinch || e.button > 2) return; if (e.currentTarget === pinsEl && !turns(e) && e.button !== 1) return; if (e.button === 1) e.preventDefault(); const pin = e.target.closest('.pin'); drag = { pin: pin && pin.dataset.open, id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawGoal, rise, turn: turns(e) || e.button === 0, pan: e.button === 1 && { x: e.clientX, y: e.clientY }, tap: e.button === 0 && !e.ctrlKey, moved: false, since: performance.now(), far: !!e.far }; if (!e.far) stage.setPointerCapture(e.pointerId); };
    [stage, pinsEl].forEach(el => {
        el.addEventListener('pointerdown', down, on); ['mousedown', 'auxclick'].forEach(k => el.addEventListener(k, e => { if (e.button === 1) e.preventDefault(); }, on)); el.addEventListener('contextmenu', e => e.preventDefault(), on);
        el.addEventListener('wheel', wheel, { passive: false, signal: off.signal });
    });
    function wheel(e) {
        e.preventDefault();
        if (drag && drag.pan || e.buttons & 4 || performance.now() - panned < 100) return;
        // 一格最多約 5%，精細滾動依比例縮小。全景同時改變視角，距離步幅再縮小。
        const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
        const step = T.MathUtils.clamp(px * (e.ctrlKey ? 0.003 : 0.0004), -0.048, 0.048);
        if (step) magnify(Math.exp(step * (pano ? 0.64 : 1)));
    }
    const move = e => {
        if (drag && e.pointerType === 'mouse' && e.buttons === 0) { drag = null; stage.style.cursor = ''; }   // 在視窗外面放開，沒收到通知：回來時不要黏著轉
        if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch) { if (fingers.size !== 2) return; const p = pair(); slideBy(p.x - pinch.x, p.y - pinch.y); if (Math.abs(p.d / pinch.d - 1) > 0.012) { magnify(pinch.d / p.d); pinch = p; } else { pinch.x = p.x; pinch.y = p.y; } return; } }
        if (e.pointerType === 'mouse' && e.buttons & 4 && !(drag && drag.pan) && !e.far) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: { x: e.clientX, y: e.clientY }, moved: true, since: performance.now() }; stage.setPointerCapture(e.pointerId); }   // 右鍵還按著就按滾輪、或按下去那一刻沒收到：照樣能移動
        if (drag && drag.pan && e.pointerType === 'mouse' && !(e.buttons & 4)) { panned = performance.now(); drag = null; stage.style.cursor = ''; }
        if (!drag) { const k = hit(e); return setOver(onLid() ? 'lid' : k); } if (e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x; if (Math.hypot(dx, e.clientY - drag.y) > 6) drag.moved = true;
        if (drag.moved && drag.pan) { stage.style.cursor = 'move'; slideBy(e.clientX - drag.pan.x, e.clientY - drag.pan.y); drag.pan.x = e.clientX; drag.pan.y = e.clientY; return; }
        if (drag.moved && drag.turn) { stage.style.cursor = 'grabbing'; yawGoal = drag.yaw - dx / Math.min(W, 1600) * Math.PI * 2; climb(drag.rise + (e.clientY - drag.y) / H * 1.9); used('turn'); }
    }; stage.addEventListener('pointermove', move, on);
    const lift2 = e => { if (!fingers.delete(e.pointerId) || !pinch) return false; if (!fingers.size) pinch = null; return true; };   // 兩指都放開才算結束，剩一指不會突然轉
    const drop = e => { if (lift2(e)) return; const d = drag; if (d && e.pointerId !== d.id) return; drag = null; if (d && d.pan) { panned = performance.now(); over = undefined; setOver(hit(e)); if (!d.moved || (performance.now() - d.since < 350 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 30)) twice(e); else { tapAt = 0; lastButton = -1; } return; } over = undefined; const k = hit(e), top = !(d && d.pin) && onLid(); setOver(top ? 'lid' : k); if (d && (d.tap || d.turn) && e.button === 0 && !d.moved && !top && !(d.pin || k) && twice(e)) return; if (d && d.tap && !d.moved && top) { lid.want = 1 - lid.want; used(); return; } if (d && d.tap && !d.moved) { const f = d.pin ? undefined : flavor; if (k === 'wc' && !d.pin) { window.openPanel(null); window.CafeScene.focus(k); return; } window.openPanel(d.pin || k); if (f !== undefined && window.cafePick) window.cafePick(f); } }; stage.addEventListener('pointerup', drop, on);
    stage.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); if (!fingers.size) pinch = null; drag = null; }, on);
    stage.addEventListener('pointerleave', () => setOver(null), on);
    // 滑鼠在導覽列、按鈕、卡片、說明牌上面時，右鍵一樣能轉、滾輪按住一樣能移動（擁有者 2026-12-26：任何地方都要可以）。打字的格子除外，要留給貼上
    const typing = e => e.target.closest && e.target.closest('input,textarea,select,[contenteditable=true]'), onUi = e => e.target.closest && !stage.contains(e.target) && !pinsEl.contains(e.target); let swung = false;
    addEventListener('pointerdown', e => { swung = false; if (e.pointerType !== 'mouse' || (e.button !== 1 && !turns(e)) || !onUi(e) || typing(e)) return; if (e.button === 0) return; down(e); }, { capture: true, signal: off.signal });
    addEventListener('mousedown', e => { if (e.button === 1 && onUi(e) && !typing(e)) e.preventDefault(); }, { capture: true, signal: off.signal }); addEventListener('auxclick', e => { if (e.button === 1 && onUi(e)) e.preventDefault(); }, { capture: true, signal: off.signal });
    addEventListener('pointermove', () => { if (drag && drag.moved) swung = true; }, on); addEventListener('contextmenu', e => { if (swung) e.preventDefault(); swung = false; }, { capture: true, signal: off.signal });
    document.querySelectorAll('.top,.corner,.online').forEach(el => el.addEventListener('wheel', wheel, { passive: false, signal: off.signal }));
    // 購物車、會員是嵌在卡片裡的另一頁，滑鼠訊號要自己轉過來
    const inside = frame => { let doc; try { doc = frame.contentDocument; } catch (e) { return; } if (!doc || doc.cafeTurns) return; doc.cafeTurns = true; let turned = false; const as = e => { const r = frame.getBoundingClientRect(); return { pointerId: e.pointerId, pointerType: 'mouse', button: e.button, buttons: e.buttons, ctrlKey: e.ctrlKey, clientX: e.clientX + r.left, clientY: e.clientY + r.top, target: stage, currentTarget: stage, far: true, preventDefault() { e.preventDefault(); } }; };
        doc.addEventListener('pointerdown', e => { turned = false; if (e.pointerType !== 'mouse' || (e.button !== 1 && e.button !== 2) || typing(e)) return; e.target.setPointerCapture(e.pointerId); down(as(e)); }, true);
        doc.addEventListener('pointermove', e => { if (drag && drag.far) { move(as(e)); if (drag.moved) turned = true; } }, true); doc.addEventListener('pointerup', e => { if (drag && drag.far) drop(as(e)); }, true); doc.addEventListener('pointercancel', () => { if (drag && drag.far) drag = null; }, true);
        doc.addEventListener('mousedown', e => { if (e.button === 1 && !typing(e)) e.preventDefault(); }, true); doc.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); }, true); doc.addEventListener('contextmenu', e => { if (turned) e.preventDefault(); turned = false; }, true); };
    document.querySelectorAll('iframe').forEach(inside); document.addEventListener('load', e => { if (e.target.tagName === 'IFRAME') inside(e.target); }, { capture: true, signal: off.signal });
    // 遠近：裡面拉到底就到外面，外面拉近就回到剛剛那層
    let moving = false, hush = 0;   // hush＝剛換完樓層，滾輪先等一下，才不會一口氣衝過頭
    // 換樓層：把現在的畫面拍一張疊在上面慢慢淡掉，底下鏡頭從原本的位置連續飛過去（擁有者 2026-12-26：遠近不要瞬間閃一下就變）
    const shade = document.createElement('canvas'); shade.className = 'shade'; stage.append(shade); let shadeT = 0;
    function hold() { if (calm) return; draw(); const s = renderer.domElement; shade.width = Math.min(s.width, 1920); shade.height = Math.round(shade.width * s.height / s.width); shade.getContext('2d').drawImage(s, 0, 0, shade.width, shade.height); shade.style.transition = 'none'; shade.style.opacity = 1; shade.style.display = 'block'; }
    function let_go() { if (calm) return; requestAnimationFrame(() => requestAnimationFrame(() => { shade.style.transition = 'opacity .5s ease-out'; shade.style.opacity = 0; clearTimeout(shadeT); shadeT = setTimeout(() => { shade.style.display = 'none'; shade.width = shade.height = 1; }, 560); })); }
    function magnify(f) {
        if (moving || performance.now() < hush) return; used('zoom'); const z = goal.zoom * mag * f;
        if (floor && z > EDGE) return window.cafeGo(0);
        if (!floor && !pano && z < VIEW[0].zoom * 0.69) return window.cafeGo(-1);
        if (!floor && ((pano && z < FAR) || (!pano && z > FAR))) {
            mag = Math.min(z, PANORAMA / base) / goal.zoom;
            return window.cafeGo(pano ? 0 : 3);
        }
        mag = Math.max(NEAR, Math.min(floor ? EDGE : pano ? PANORAMA / base : FAR, z)) / goal.zoom;
    }

    window.CafeScene = {
        menu(m) { menu = m; board.userData.redraw(); },
        flavor(i, near) { mark.position.x = CASE(i); if (near && floor === 1) { goal.p.set(CASE(i) - 0.1, 1.0, -1.1); goal.zoom = 0.34; mag = 1; aimed = true; } },
        focus(k, shift) {
            const s0 = SPOT[k], mine = s0 && (s0.floor ?? 1) === floor;   // 不看現在沒畫出來的那層
            const s = mine ? s0 : floor === 5 && s0 && (s0.hide || k === 'cart') ? SPOT.service : floor === 2 && s0 && (s0.hide || k === 'cart') ? SPOT.recipe : floor === 1 && s0 && s0.hide ? s0 : VIEW[floor];
            goal.p.set(...s.look); goal.zoom = pano ? 720 / base : s.zoom; goal.shift = shift || 0; goal.drop = mine && s0.drop && W > 959 ? s0.drop : 0; if (k || aimed) { mag = 1; slip.set(0, 0, 0); } aimed = !!k; cover(); if (['brand', 'news', 'goods', 'help', 'office'].includes(k)) window.CafeScene.front();   // 掛在牆上的要從正面看
        },
        front() { rise = 0; yawGoal = Math.round((yaw - face()) / (Math.PI * 2)) * Math.PI * 2 + face(); },
        home: centre,
        turn(a, b = 0) { yawGoal += a; if (b) climb(rise + b); used('turn'); }, magnify,
        at: () => pano ? 3 : floor,   // 3＝全景
        // 換樓層：第一次去才下載；下載時還留在原本那層，好了才換。回傳 false＝沒下載到
        async floor(to, wheel) {
            const n = to === 3 ? 0 : to, get = { 0: facade, 2: furnish, 4: dig, 5: loft }[n]; moving = true;
            try { if (get) await Promise.race([ready[n] = ready[n] || get().catch(e => { ready[n] = null; throw e; }), new Promise((_, no) => setTimeout(() => no(new Error('下載太久')), 20000))]); } catch (e) { moving = false; if (stopped) return true; console.error(e); return false; }
            if (stopped) return true;
            clearTimeout(shadeT); hold(); const from = pano ? 3 : floor;
            if (n && (floor || n === B1)) board2(n); const still = Math.abs(Math.sin((yawGoal - face()) / 2)) < 0.02; floor = n; pano = to === 3; if (still) { yawGoal = Math.round((yaw - face()) / (Math.PI * 2)) * Math.PI * 2 + face(); if (calm) yaw = yawGoal; } low.visible = n < 2; out.visible = n === 0; peek(); pins.forEach(p => { p.b.hidden = (p.s.floor ?? 1) !== n; });
            if (LAMP[n]) lamps.forEach((l, i) => l.position.set(...LAMP[n][i])); reach(); renderer.shadowMap.needsUpdate = true; over = null; walls(1);
            const crossing = wheel && (from === 3 || to === 3), distance = goal.zoom * mag;
            aimed = false; mag = 1;
            if (!crossing) { slip.set(0, 0, 0); rise = 0; }
            window.CafeScene.focus(null);
            if (wheel) mag = (crossing ? distance : n ? 0.8 : 1.6) / goal.zoom;
            if (!crossing) { flown = 0; hush = performance.now() + 420; }
            n_reset(); moving = false; let_go(); return true;
        },
        light
    };

    /* 地下一樓：自己一個場景（cafe/basement.js），第一次按 B1 才做出來 */
    let deep = null, rides = []; const dig = async () => { deep = window.cafeBasement(T, font); deep.park(rides); gates[3].pair.forEach(({ g }) => { deep.rooms.add(g); g.position.y = 0.04; g.visible = true; }); };   // 地下室另畫，地板在自己的高度 0
    const draw = () => { if (floor === B1 && deep) { deep.update(0.66 + yaw, town.parked); renderer.render(deep.scene, camera); } else renderer.render(scene, camera); };

    let trees = []; const reach = () => { const r = floor === 5 ? 25 : floor === 2 ? 22 : floor ? 19 : 32; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); }; reach();
    Promise.all([model('cafe'), model('van'), model('tree'), model('car'), model('suv'), model('trash'), ready[0] = facade(), town.alps.prep()]).then(async ([cafe, v, tree, car, suv, bin]) => {
        if (stopped) return [cafe, v, tree, car, suv, bin].forEach(m => m.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.aoMap) o.material.aoMap.dispose(); o.material.dispose(); } }));
        lit(cafe); cafe.traverse(o => { if (o.isMesh && o.material.name === 'door_black') entry.push(o); }); low.add(cafe); dust.add(bin); truck.add(v); [-1, 1].forEach(s => { const n = sign(1.9, 0.46, -0.45, 1.3, s * 0.757, (c, w, h) => { c.fillStyle = '#1D1D1F'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 900, h * 0.7); c.fillText('Project.CD', w / 2, h * 0.5); }, truck); if (s < 0) n.rotation.y = Math.PI; }); rides = [car.clone(), suv.clone()]; town.garage(car, suv);
        [-1, 1].forEach(s => { sign(1.3, 0.26, -0.05, 0.5, s * 0.895, (c, w, h) => { c.fillStyle = '#1D1D1F'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 900, h * 0.7); c.fillText('Project.CD', w / 2, h * 0.5); }, town.fleet[0].g).rotation.y = s > 0 ? 0 : Math.PI; });   // 女生那台跑車兩側的字
        const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), side = f => [-1, 1].flatMap(s => f(s));
        trees = town.forest(tree, [[-13.4, 9.2], [13.4, 9.2], [18.6, 8.9], [25.6, 8.4], [-24, 9.8]].map(([x, z], i) => [x, z, i * 1.7, 0.84 + (i * 7 % 5) * 0.05])).concat(town.woods(), town.lampposts());
        if (stopped) return; low.visible = out.visible = true; document.body.classList.remove('no-3d'); document.body.classList.add('ready'); openAt = performance.now(); setLevel(level); window.cafeReady(); town.ready(); if (ask.has('leave') || ask.has('come')) yaw = yawGoal = FACE + Math.PI + 0.25;
        ready[2] = ready[2] || furnish().catch(e => { ready[2] = null; console.error(e); }); ready[2].then(() => ready[5] = ready[5] || loft()).catch(e => { ready[5] = null; console.error(e); }); model('traffic').then(m => { if (!stopped) { town.drive(m); town.shadows(LEVEL[level].every > 0); return model('traffic2'); } }).then(m => { if (m && !stopped) { town.drive2(m); town.shadows(LEVEL[level].every > 0); } }).catch(e => console.error(e));   // 路上的車開店後才載，traffic2 空檔再載，不拖慢第一眼
    }).catch(e => { console.error(e); fail(); });

    /* 自動降畫質：每 45 格算一次平均，低於每秒 36 格就降一級；降了沒變快代表是螢幕或省電限制，退回去不再降 */
    let n = 0, sum = 0, work = 0, rest = 2, openAt = 0, before = 0, settled = 0, tick = 0;
    document.addEventListener('visibilitychange', () => { last = performance.now(); n = sum = work = 0; rest = 1; }, on);
    function cast(g) { g.traverse(o => { if (o.isMesh) { if (o.userData.cast === undefined) o.userData.cast = o.castShadow; o.castShadow = o.userData.cast && LEVEL[level].every > 0; } }); }
    function setLevel(l) {
        level = l; const L = LEVEL[l]; sun.shadow.mapSize.set(L.map, L.map); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        renderer.shadowMap.autoUpdate = L.every === 1; renderer.shadowMap.needsUpdate = true;
        [truck, dust, behind, ...town.fleet.map(c => c.g), ...up.children, ...attic.children].forEach(cast); town.shadows(L.every > 0); light();
        size(); peek(); document.body.dataset.level = l;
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
    const camAt = new T.Vector3(1e9, 0, 0);
    function behindIs(C, x, y, z, top) {   // 從鏡頭穿過這一點再往前，會不會碰到房子
        let a = 1, b = 1e9; for (const [o, d, lo, hi] of [[C.x, x - C.x, -8.15, 8.15], [C.y, y - C.y, 0, top], [C.z, z - C.z, -10.5, 5.7]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; } const p = (lo - o) / d, q = (hi - o) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a > b) return false; } return true;
    }
    function walls(k) {
        const sx = Math.sin(0.66 + yaw), sz = Math.cos(0.66 + yaw); let busy = false;
        const step = (v, to) => { const r = Math.abs(to - v) < 0.004 ? to : v + (to - v) * k; if (r !== v) busy = true; return r; };
        const near = { back: sz < 0.12, side: sx < -0.05, right: sx > -0.05, front: sz > 0.12 };
        for (const n in lower) {
            lower[n] = step(lower[n], floor && near[n] ? 1 : 0); const y1 = FULL[floor], h = floor && floor !== B1 ? y1 + (BASE[floor] + STUB[n] - y1) * lower[n] : 99;
            CUT[n].value = floor && lower[n] ? h : 99;
        }
        const cutB = CUT.back.value, on2 = floor && floor !== B1; CUT.stair.value = floor ? Math.min(cutB, FULL[floor]) : lid.limit;
        const cap = (m, y, show) => { m.visible = !!show; m.position.y = y; };
        for (const f in caps.back) cap(caps.back[f], cutB, floor === +f && lower.back > 0); cap(caps.side, CUT.side.value, on2 && lower.side > 0); cap(caps.right, CUT.right.value, on2 && lower.right > 0);
        cap(caps.backL, cutB, on2 && lower.back > 0 && CUT.side.value > cutB + 0.01); cap(caps.backR, cutB, on2 && lower.back > 0 && CUT.right.value > cutB + 0.01); cap(caps.front[1], CUT.front.value, floor === 1 && lower.front > 0); cap(caps.front[2], CUT.front.value, on2 && floor !== 1 && lower.front > 0);
        ends.forEach(({ a, b, m }) => { const y0 = CUT[a].value, y1 = Math.min(CUT[b].value, FULL[floor] || 0); m.visible = !!on2 && y1 > y0 + 0.01; if (m.visible) { m.scale.y = y1 - y0; m.position.y = (y0 + y1) / 2; } });
        floorTag.forEach(m => { m.visible = floor === 1 && lower.back > 0.5; });
        const top = { 1: 5.3, 2: 10 }[floor] || 16.2, C = camera.position, still = camAt.distanceToSquared(C) < 1e-6 && camAt.f === floor + (pano ? 9 : 0); if (!still) { camAt.copy(C); camAt.f = floor + (pano ? 9 : 0); }   // 鏡頭沒動就不用重算
        trees.forEach(t => {   // 從鏡頭看過去，樹或路燈後面就是房子的話先收起來：任何角度、遠近都不能擋到店（擁有者 2026-12-26）
            const r = t.r || 1.5, h = t.h || 5.4, l = Math.hypot(C.x - t.x, C.z - t.z) || 1, px = (C.z - t.z) / l * r, pz = -(C.x - t.x) / l * r; let block = still && t.block !== undefined ? t.block : l < Math.max(9, camera.near + 4.5) && C.y < (t.y || 0) + h + 7;   // 鏡頭鑽進樹裡：這棵也收起來，不會切成一片一片
           
            if (!still || t.block === undefined) for (let i = -1; i < 2 && !block; i++) for (let y = 0.2; y <= h; y += h / 3 - 0.07) if (behindIs(C, t.x + px * i, (t.y || 0) + y, t.z + pz * i, top)) { block = true; break; }
            t.block = block; const v = step(t.now, block ? 0 : 1); if (v !== t.now) t.set(v);
        });
        const whole = !(floor && lower.back > 0.02); inner.forEach(o => { if (o.visible !== whole) { o.visible = whole; busy = true; } });
        const shown = !(floor === 1 && lower.front > 0.3); entry.forEach(o => { if (o.visible !== shown) { o.visible = shown; busy = true; } });
        if (busy) renderer.shadowMap.needsUpdate = true;
    }
    const BODY = [-7.98, 7.98].flatMap(x => [[x, 0.1, 5.6], [x, 16.12, 5.6], [x, 0.1, -10.4], [x, 16.12, -10.4]]);   // 房子的外框：一個完整的長方形
    let touched = performance.now(); ['pointermove', 'pointerdown', 'wheel', 'keydown'].forEach(k => addEventListener(k, () => { touched = performance.now(); }, { capture: true, passive: true, signal: off.signal }));
    let last = performance.now(); const dir = new T.Vector3(), tmp = new T.Vector3();
    function frame(ms) {
        if (stopped) return; requestAnimationFrame(frame); if (ms - touched > 3000 && ms - last < 14) return;   // 沒有人在操作：高更新率的螢幕也只畫每秒 60 張左右，省電、風扇不會狂轉
        measure((ms - last) / 1000); if (stopped) return;
        const begin = performance.now(), every = LEVEL[level].every; if (every > 1 && ++tick % every === 0) renderer.shadowMap.needsUpdate = true;
        const dt = Math.min(0.05, (ms - last) / 1000); last = ms; if (!calm) clock += dt;
        flown += dt; const k = calm ? 1 : 1 - Math.exp(-dt * (flown < 2 ? 3.4 * Math.min(1, 0.15 + flown / 0.4) : 5));   // 換樓層時慢慢起步，再平順停下
        now.p.lerp(goal.p, k); now.zoom *= Math.pow(goal.zoom * mag / now.zoom, k); // 依實際距離連續展開廣角，跨過全景分界時不跳焦。
        wideK = T.MathUtils.smoothstep(Math.log(now.zoom), Math.log(FAR), Math.log(Math.max(FAR + 0.01, PANORAMA / base)));
        roomK += (+!!floor - roomK) * k; now.shift += (goal.shift - now.shift) * k; now.drop += (goal.drop - now.drop) * k; yaw += (yawGoal - yaw) * k; slid.lerp(slip, Math.min(1, k * 3)); walls(calm ? 1 : k);
        tilt += (lean() + rise - tilt) * k; const a = 0.66 + yaw, free = !slip.lengthSq(), rear = T.MathUtils.lerp(floor || pano ? 0 : Math.max(0, -Math.cos(a)), held.rear, held.f), pitch = Math.max(floor === B1 ? 0.22 : floor ? 0.06 : 0.09, Math.min(1.5, tilt + 0.06 * rear)); let d = base * now.zoom * (1 + 0.3 * rear); const whole = d; eye.set(now.p.x, now.p.y + 0.3 * rear, now.p.z - 2.6 * rear); eye.y -= 124 * wideK; eye.z += 260 * wideK;   // 外觀轉到背面：拉開一點，電梯和車都拍進來；鎖定最低仰角避免壓太低穿模
        dir.set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch));
        // 店在山腰，後面的坡比較高：沒有上下拖的時候把鏡頭抬到坡上面；自己上下拖時不抬（擁有者 2026-12-26：在電腦背後上下拖沒反應），改成鏡頭靠近一點，停在坡、地面、二樓地板的前面，視角同時放寬
        const lift = Math.max(0, 1 - Math.abs(rise) / 0.35), at = p => dir.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
        if (wideK < 0.01 && floor !== B1) { let p = pitch; for (let i = 0; i < 6; i++) {
            let up = 0; for (const f of [0.45, 0.6, 0.75, 0.88, 1]) { const u = d * f, x = eye.x + dir.x * u, z = eye.z + dir.z * u; up = Math.max(up, (town.alps.land(x, z) + 2.5 - eye.y - dir.y * u) / u); } if (up < 0.004) break; p = Math.min(1.4, Math.asin(Math.max(-1, Math.min(0.98, dir.y))) + up); at(p); }
            if (lift < 1) { at(pitch + (p - pitch) * lift); for (let u = 0.4; u < whole; u += 0.4) { const x = eye.x + dir.x * u, y = eye.y + dir.y * u, z = eye.z + dir.z * u, low2 = Math.max(town.alps.land(x, z) + (u > 14 ? 1.2 : 0.35), floor > 1 && Math.abs(x) < 8.1 && z > -10 && z < 5.7 ? BASE[floor] + 0.2 : -99); if (y < low2) { d = Math.max(floor ? 0.8 : 16, u - 0.4); break; } } } }
        if (!floor && !pano && slid.lengthSq() > 0.01) {   // 移到停車場那邊再轉：鏡頭不能轉進房子裡，停在牆外，視角同時放寬
            const inside = p => Math.abs(p.x) < 9.6 && p.z > -13.2 && p.z < 7.2 && p.y < 17.3; if (!inside(tmp.copy(eye).add(slid))) for (let u = 0.5; u < d; u += 0.5) if (inside(tmp.copy(eye).add(slid).addScaledVector(dir, u))) { d = Math.max(4, u - 0.5); break; }
        }
        near2 += (d / whole - near2) * (d / whole < near2 ? Math.max(k, 0.3) : k); d = whole * near2;
        camera.position.copy(eye).addScaledVector(dir, d); camera.lookAt(eye); camera.far = 2600; camera.fov = T.MathUtils.lerp(Math.min(62, 360 / Math.PI * Math.atan(Math.tan(11 * Math.PI / 180) / near2)), W < H ? 76 : 58, wideK);   // 全景用廣角，遠方的山稜和天空才進得來

        // 外觀：不管轉到哪一面、拉多遠，整棟房子都在導覽列的正下方、左右對齊畫面正中間（擁有者 2026-12-25）
        let ox = 0, oy = -34 - now.drop * H;   // drop＝主角往下移多少（畫面高的比例），露在正中間那排卡片的下方
        if (roomK < 0.995) { camera.clearViewOffset(); camera.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of BODY) { tmp.set(...p).project(camera); x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y); } ox = (x0 + x1) / 4 * W * (1 - roomK); oy = T.MathUtils.lerp(-(y0 + y1) / 4 * H - 38, oy, roomK); }
        ox *= 1 - wideK; oy = T.MathUtils.lerp(oy, -20, wideK); ox = T.MathUtils.lerp(ox, held.ox, held.f); oy = T.MathUtils.lerp(oy, held.oy, held.f); if (free) held.f *= 1 - k; else if (held.f < 1) held.f = 1; if (free || !held.on) Object.assign(held, free && held.f > 0.01 ? {} : { rear, ox, oy }); held.on = !free;   // 移開以後就不再自動置中，不然一轉房子又會跑位；回正時慢慢接回來
        camera.near = pano ? Math.min(12, d * 0.2) : Math.max(1, Math.min(16, d * (floor ? 0.05 : 0.2)));   // 近的那一面推遠一點，遠處的路面才不會互相穿來穿去、一直閃
        camera.setViewOffset(W, H, now.shift + ox, oy, W, H); reach3 = d; camera.position.add(slid); const minCamY = Math.max(1.35, floor === B1 ? 0 : town.alps.land(camera.position.x, camera.position.z) + 1.8); if (camera.position.y < minCamY) { camera.position.y = minCamY; camera.lookAt(eye.x + slid.x, eye.y + slid.y, eye.z + slid.z); } skyDome.position.copy(camera.position);
        if (!floor && !pano) {   // 鏡頭離地面近的時候，近的那一面要跟著收回來，不然腳下的地面會被切掉、露出天空（擁有者 2026-12-27：在停車場旋轉會破土）
            const half = camera.fov * Math.PI / 360, over = camera.position.y - Math.max(0, town.alps.land(camera.position.x, camera.position.z)), look = Math.max(0.05, Math.asin(Math.max(-1, Math.min(1, dir.y))) + half + Math.max(0, oy) / H * half * 2);
            camera.near = Math.max(0.6, Math.min(camera.near, over * Math.cos(half) / Math.sin(Math.min(1.5, look)) * 0.6, free ? 99 : 1.5)); camera.updateProjectionMatrix();
        }
        camera.updateMatrixWorld(); town.ridge.value.set(pano ? 0 : Math.sin(a), pano ? 0 : Math.cos(a));

        ride(calm ? 0 : dt); town.update(clock, calm ? 0 : dt); if (up.visible && staff) { team.forEach(p => p.work(calm ? 0 : dt)); staff.sync(); if (gear && !calm) gear(clock, dt); } if (!calm) tidy();

        boxes.forEach(b => { const p = crewOf[b.k] && crewOf[b.k](); if (p) b.box.setFromCenterAndSize(tmp.copy(p.root.position).add(dir.set(0, 0.95, 0)), dir.set(0.8, 1.9, 0.8)); });
        drive(truck, town.supply(clock)); drive(dust, town.refuse(clock));
        { const e = d * wideK; scene.fog.near = e + 520 - 440 * daylightHaze * wideK - (500 - 170 * wideK) * mist; scene.fog.far = e + 1500 - (1330 - 430 * wideK) * mist; town.alps.eye.value.set(camera.position.x, camera.position.y, camera.position.z, +!pano); }   // 外觀和全景看到的是同一片山，遠近一樣清楚

        pins.forEach(p => {
            if (p.b.hidden) return;
            if (p.s.who) { const w = crewOf[p.k](), c = w && w.root.position; if (c) p.v.set(c.x, p.s.at[1], c.z); }
            if (!floor) p.v.set(Math.sin(a) * 8.3 + Math.cos(a) * 5.4, { in1: 3, in2: 8, in3: 12.7 }[p.k], -2.4 + Math.cos(a) * 8.3 - Math.sin(a) * 5.4);   // 外觀的標籤一直在面對鏡頭那一側的右邊，不擋大門
            tmp.copy(p.v).project(camera);
            const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H;
            p.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; p.b.style.visibility = pano || y < 128 || y > H || x < (edgeL || 30) || x > Math.min(W, edge) - 30 || (lower.back > 0.5 && (p.k === 'news' || p.k === 'office')) ? 'hidden' : '';
        });
        draw(); if (ask.has('stats')) window.cafeStats = renderer.info.render; work += (performance.now() - begin) / 1000;
    }
    light();
    requestAnimationFrame(frame);
}
const fonts = Promise.all(['900 40px "CD Sans TC"', '700 40px "CD Sans TC"', '500 40px "CD Sans TC"'].map(f => document.fonts.load(f, '載貨逃生樓梯・公司車廚餘回收員工安全洗手間送置物區防火文書件菜單結帳甜點電梯進貨蛋糕原味巧克力檸檬一般回收區出口')).concat(document.fonts.load('700 40px "League Spartan"')));
Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start);
})();
