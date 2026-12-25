/* 咖啡廳立體畫面（擁有者 2026-12-25）。模型：tools/blender/cafe.py；人物、走動、讀模型的程式沿用 shop/index.html。
   電腦跑不動時自動降畫質（LEVEL），還是不行就換成照片（fail）。測試用網址：?level=0~3 固定畫質、?still=1 直接看照片。
   二樓辦公室（擁有者 2026-12-25）：模型 tools/blender/office.py，按了「二樓」才下載；一次只畫一層，所以不會多吃效能。
   對外：window.CafeScene = { focus(name, 卡片寬), floor(1 或 2), dark(bool), menu(商品資料) }；點到東西時呼叫 window.openPanel(name)。 */
(function () {
const stage = document.getElementById('stage'), pinsEl = document.getElementById('pins');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 位置要對齊 tools/blender/cafe.py。at＝標籤指的點，box＝可以點的範圍（中心、大小），look／zoom＝點了之後鏡頭看哪裡、拉多近
const F2 = 4.14;   // 二樓地板的高度
const desk = (label, x, y, z, tz) => ({ floor: 2, label, at: [x, F2 + y, z], box: [x, F2 + 1.05, (z + tz) / 2, 3.2, 2.1, Math.abs(tz - z) + 1], look: [x, F2 + 0.8, tz - 0.3], zoom: 0.5 });
const SPOT = {
    office: { floor: 2, label: '一人工作室', at: [-3.2, F2 + 2.95, -3.9], box: [-3.2, F2 + 2, -3.9, 3.5, 1.6, 0.3], look: [-2.8, F2 + 1.6, -3.2], zoom: 0.52 },
    recipe: desk('配方', 3.1, 2.3, -2.4, -1.5), blind: desk('盲測', 3.1, 2.2, 1.2, 2.05), ship: desk('出貨', -2.9, 2.2, 1.2, 2.05),
    service: { floor: 2, label: '客服', at: [-3.25, F2 + 1.95, -1.7], box: [-2.75, F2 + 0.85, -1.7, 2.1, 1.7, 2.4], look: [-2.6, F2 + 0.8, -1.5], zoom: 0.5 },
    product: { label: '磅蛋糕', at: [0.1, 2.0, -0.95], box: [1.35, 1.2, -1.15, 3.6, 2.0, 0.9], look: [1.35, 1.1, -0.8], zoom: 0.5 },
    news: { label: '公告', at: [-2.75, 2.3, -3.85], box: [-3.4, 1.95, -3.9, 2.6, 1.8, 0.3], look: [-3.2, 1.7, -3.4], zoom: 0.48 },
    cart: { label: '購物車', at: [4.95, 1.85, -1.1], box: [4.65, 1.4, -1.1, 1.3, 0.9, 0.7], look: [4.4, 1.2, -1], zoom: 0.48 },
    brand: { label: '品牌', at: [0, 2.25, 0], box: null, look: [2.4, 1.3, -2.4], zoom: 0.5 },
    policy: { hide: true, look: [3.9, 1.2, -1.6], zoom: 0.5 }, help: { hide: true, look: [3.9, 1.2, -1.6], zoom: 0.5 },
    account: { hide: true, look: [3.9, 1.2, -1.6], zoom: 0.5 },
    pickup: { label: '超商取貨', at: [-2.2, 2.3, 7.3], box: [-2.2, 1.1, 7.3, 4.4, 2.2, 1.7], look: [-1.6, 0.6, 6.6], zoom: 0.62 }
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
    release = () => { off.abort(); stage.style.cursor = ''; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { ['map', 'aoMap'].forEach(k => o.material[k] && o.material[k].dispose()); o.material.dispose(); } }); if (sun.shadow.map) sun.shadow.map.dispose(); if (envTex) envTex.dispose(); renderer.dispose(); };
    let chip = ''; try { chip = renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); } catch (e) { /* 查不到就從最高畫質開始量 */ }
    const fixed = ask.has('level'); let level = fixed ? Math.min(3, +ask.get('level') || 0) : /intel|uhd|iris|radeon\(tm\) graphics/i.test(chip) ? 1 : 0;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 1, 200);
    const hemi = new T.HemisphereLight('#ffffff', '#e4e6ec', 1.5), sun = new T.DirectionalLight('#fffaf3', 2.0);
    sun.position.set(9, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(LEVEL[level].map, LEVEL[level].map);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 60 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(hemi, sun);
    const low = new T.Group(), up = new T.Group(); up.visible = false; scene.add(low, up);   // 一樓、二樓，一次只畫一層
    const LAMP = { 1: [[1.35, 2.4, -0.7], [-3.6, 2.3, -0.4], [2.2, 2.2, 1.9]], 2: [[3.1, 6.6, -1], [-3, 6.6, -1.2], [0.6, 6.6, 2.4]] }, lamps = LAMP[1].map(p => { const l = new T.PointLight('#ffd49a', 0, 13, 1.6); l.position.set(...p); scene.add(l); return l; });

    const mats = new Map();
    function mat(color, o) {
        const k = color + (o ? JSON.stringify(o) : '');
        if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.8 }, o)));
        return mats.get(k);
    }
    const flat = (w, d, color, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
    const ground = flat(260, 260, '#f4f7fc', 0, 0, 0), road = flat(260, 3.4, '#cdd3dc', 0, 0.012, 7.4), dash = [];
    for (let i = -22; i <= 22; i++) dash.push(flat(1.3, 0.1, '#ffffff', i * 3, 0.02, 7.4));
    [5.62, 9.18].forEach(z => dash.push(flat(260, 0.12, '#ffffff', 0, 0.022, z)));

    function person(o) {
        const root = new T.Group();
        const part = (geo, color) => { const m = new T.Mesh(geo, mat(color)); m.castShadow = true; return m; };
        const skin = o.skin || '#f0c8a4';
        const pants = o.pants || '#3a3f4b';
        const legs = [];
        for (const s of [-1, 1]) {
            const hip = new T.Group(); hip.position.set(0.11 * s, 0.74, 0); root.add(hip);
            const thigh = part(new T.BoxGeometry(0.17, 0.38, 0.19), pants); thigh.position.y = -0.19; hip.add(thigh);
            const knee = new T.Group(); knee.position.y = -0.38; hip.add(knee);
            const shin = part(new T.BoxGeometry(0.16, 0.3, 0.18), pants); shin.position.y = -0.15; knee.add(shin);
            const shoe = part(new T.BoxGeometry(0.18, 0.07, 0.27), '#24262d'); shoe.position.set(0, -0.325, 0.04); knee.add(shoe);
            legs.push({ hip, knee });
        }
        const body = new T.Group(); body.position.y = 0.74; root.add(body);
        const torso = part(new T.BoxGeometry(0.48, 0.6, 0.3), o.shirt); torso.position.y = 0.3; body.add(torso);
        if (o.apron) { const a = part(new T.BoxGeometry(0.42, 0.66, 0.02), o.apron); a.position.set(0, 0.18, 0.16); body.add(a); }
        const arms = [];
        for (const s of [-1, 1]) {
            const sh = new T.Group(); sh.position.set(0.31 * s, 0.55, 0); body.add(sh);
            const up = part(new T.BoxGeometry(0.13, 0.3, 0.15), o.shirt); up.position.y = -0.15; sh.add(up);
            const el = new T.Group(); el.position.y = -0.3; sh.add(el);
            const fo = part(new T.BoxGeometry(0.12, 0.26, 0.13), o.sleeve || skin); fo.position.y = -0.13; el.add(fo);
            const hand = part(new T.SphereGeometry(0.075, 12, 10), skin); hand.position.y = -0.29; el.add(hand);
            sh.rotation.z = 0.08 * s;
            arms.push({ sh, el });
        }
        const head = new T.Group(); head.position.y = 0.6; body.add(head);
        const neck = part(new T.CylinderGeometry(0.07, 0.07, 0.1, 10), skin); neck.position.y = 0.04; head.add(neck);
        const skull = part(new T.SphereGeometry(0.24, 24, 18), skin); skull.position.y = 0.29; head.add(skull);
        const hair = part(new T.SphereGeometry(0.255, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), o.hair || '#2a2320');
        hair.position.y = 0.31; hair.rotation.x = -0.3; head.add(hair);
        for (const s of [-1, 1]) {
            const eye = part(new T.SphereGeometry(0.03, 8, 8), '#1a1a1a'); eye.position.set(0.085 * s, 0.29, 0.222); head.add(eye);
            const cheek = new T.Mesh(new T.SphereGeometry(0.035, 8, 8), mat('#f2a0a0')); cheek.position.set(0.14 * s, 0.22, 0.2); cheek.scale.set(1, 0.6, 0.4); head.add(cheek);
        }
        if (o.hat === 'chef') {
            const h1 = part(new T.CylinderGeometry(0.2, 0.21, 0.2, 20), '#ffffff'); h1.position.y = 0.58; head.add(h1);
            const h2 = part(new T.SphereGeometry(0.25, 18, 12), '#ffffff'); h2.position.y = 0.7; h2.scale.y = 0.62; head.add(h2);
        }
        if (o.hat === 'cap') {
            const c1 = part(new T.SphereGeometry(0.265, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), o.capColor); c1.position.y = 0.33; head.add(c1);
            const c2 = part(new T.BoxGeometry(0.3, 0.025, 0.18), o.capColor); c2.position.set(0, 0.45, 0.25); head.add(c2);
        }
        if (o.sit) legs.forEach(l => { l.hip.rotation.x = -Math.PI / 2; l.knee.rotation.x = Math.PI / 2; });
        return { root, body, head, arms, legs };
    }
    // 把一個人身上不會各自動的零件合成一塊（顏色記在頂點上），少畫很多次；keep＝還要能單獨轉動的關節
    const paintMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    function fuse(node, keep) {
        keep.filter(j => !keep.some(q => q !== j && isIn(j, q))).forEach(j => fuse(j, keep.filter(q => q !== j && isIn(q, j))));
        node.updateWorldMatrix(true, true);
        const back = node.matrixWorld.clone().invert(), found = [], pos = [], nor = [], col = [];
        (function walk(o) { o.children.forEach(c => { if (keep.includes(c)) return; if (c.isMesh) found.push(c); walk(c); }); })(node);
        found.forEach(m => {
            const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(back.clone().multiply(m.matrixWorld)), a = g.attributes, c = m.material.color;
            for (let i = 0; i < a.position.count; i++) { pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); col.push(c.r, c.g, c.b); }
            m.removeFromParent(); m.geometry.dispose(); g.dispose();
        });
        if (!pos.length) return;
        const geo = new T.BufferGeometry(); [['position', pos], ['normal', nor], ['color', col]].forEach(([k, v]) => geo.setAttribute(k, new T.Float32BufferAttribute(v, 3)));
        const one = new T.Mesh(geo, paintMat); one.castShadow = true; node.add(one);
    }
    const isIn = (o, top) => { while (o) { if (o === top) return true; o = o.parent; } return false; };
    function walker(b, spots, speed) {
        const legs = [];
        spots.forEach((sp, i) => {
            const n = spots[(i + 1) % spots.length];
            if (sp.stay > 0) legs.push({ stay: sp });
            legs.push({ from: sp, to: n, d: Math.max(0.01, Math.hypot(n.x - sp.x, n.z - sp.z) / speed) });
        });
        const dur = l => l.stay ? l.stay.stay : l.d;
        const CYCLE = legs.reduce((a2, l) => a2 + dur(l), 0);
        const angTo = (a2, b2, k) => { let d = b2 - a2; d = Math.atan2(Math.sin(d), Math.cos(d)); return a2 + d * k; };
        const smooth = u => u * u * (3 - 2 * u);
        let yaw = spots[0].face;
        b.root.position.set(spots[0].x, 0, spots[0].z);
        return (t, dt) => {
            let tt = t % CYCLE, leg = legs[0];
            for (const l of legs) { if (tt < dur(l)) { leg = l; break; } tt -= dur(l); }
            let wantYaw, walking = false;
            if (leg.stay) {
                b.root.position.x = leg.stay.x; b.root.position.z = leg.stay.z;
                wantYaw = leg.stay.face;
            } else {
                const u = smooth(Math.min(1, tt / leg.d));
                b.root.position.x = leg.from.x + (leg.to.x - leg.from.x) * u;
                b.root.position.z = leg.from.z + (leg.to.z - leg.from.z) * u;
                wantYaw = Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
                walking = true;
            }
            yaw = angTo(yaw, wantYaw, Math.min(1, (dt || 0.016) * 7));
            b.root.rotation.y = yaw;
            const sw = walking ? Math.sin(t * 8) : 0;
            b.legs[0].hip.rotation.x = 0.45 * sw; b.legs[1].hip.rotation.x = -0.45 * sw;
            b.legs[0].knee.rotation.x = walking ? Math.max(0, -sw) * 0.5 : 0;
            b.legs[1].knee.rotation.x = walking ? Math.max(0, sw) * 0.5 : 0;
            b.root.position.y = walking ? Math.abs(Math.sin(t * 8)) * 0.025 : 0;
            const A0 = b.arms[0], A1 = b.arms[1];
            A0.sh.rotation.set(walking ? -0.4 * sw : 0, 0, -0.08);
            A1.sh.rotation.set(walking ? 0.4 * sw : 0, 0, 0.08);
            A0.el.rotation.x = A1.el.rotation.x = walking ? -0.25 : 0;
            b.body.rotation.y = 0;
            b.head.rotation.set(walking ? 0.05 : 0, 0, 0);
            return { act: leg.stay ? leg.stay.act : null, walking, tIn: leg.stay ? tt : 0, stay: leg.stay ? leg.stay.stay : 0 };
        };
    }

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
            if (m.doubleSided) o.side = T.DoubleSide;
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
                const me = new T.Mesh(geo, pr.material !== undefined ? mats[pr.material] : mat('#cccccc'));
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

    async function model(name) {
        const [root, ao] = await Promise.all([loadGLB('cafe/models/' + name + '.glb?v=2'), new T.TextureLoader().loadAsync('cafe/models/' + name + '-ao.webp?v=2')]);
        ao.flipY = false; ao.colorSpace = T.NoColorSpace;
        root.traverse(o => {
            if (!o.isMesh) return;
            const m = o.material; m.aoMap = ao; m.envMap = studioEnv(); m.envMapIntensity = m.metalness > 0.5 ? 1 : 0.3; m.needsUpdate = true;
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

    /* 店員：在蛋糕櫃、攪拌機、收銀台之間走 */
    const baker = person({ shirt: '#1D1D1F', apron: '#3CCFD3', pants: '#3a3f4b', hat: 'chef' });
    baker.root.scale.setScalar(0.97); fuse(baker.root, [baker.body, baker.head, ...baker.arms.flatMap(a => [a.sh, a.el]), ...baker.legs.flatMap(l => [l.hip, l.knee])]);
    const crew = new T.Group(); crew.position.y = 0.12; crew.add(baker.root); low.add(crew);
    const walk = walker(baker, [{ x: 1.4, z: -2.05, face: 0, stay: 6, act: 'cake' }, { x: 3.75, z: -2.7, face: Math.PI, stay: 6, act: 'mix' }, { x: 3.45, z: -2.05, face: 0, stay: 5, act: 'till' }], 0.95);

    /* 二樓辦公室：四個位子都是同一個人（一人工作室，不能讓客人以為有很多員工） */
    const staff = new T.Group(); staff.position.y = F2; let team = [];
    async function furnish() {   // 第一次上二樓才做：下載模型、畫牌子、建人物
        const [room] = await Promise.all([model('office'), ...['900', '700'].map(w => document.fonts.load(w + ' 40px "CD Sans TC"', '一人工作室每個位子，都是同極致算出來的。').catch(() => {}))]);
        if (stopped) return;
        boards(); team = [['recipe', 3.1, -2.42, 0], ['blind', 3.1, 1.2, 0], ['ship', -2.9, 1.2, 0], ['service', -3.3, -1.7, Math.PI / 2]].map(([k, x, z, face]) => {
        const p = person({ shirt: '#1D1D1F', apron: '#3CCFD3', pants: '#3a3f4b', hat: 'chef', sit: k === 'service' });
        p.root.scale.setScalar(0.97); p.root.position.set(x, k === 'service' ? -0.12 : 0, z); p.root.rotation.y = face; fuse(p.root, [p.head, ...p.arms.flatMap(a => [a.sh, a.el])]); staff.add(p.root); return Object.assign(p, { k });
    });
        cast(staff); if (renderer.compileAsync) await renderer.compileAsync(room, camera, scene);
        if (!stopped) up.add(room, staff);
    }
    function office(t) {
        team.forEach((p, i) => {
            const [A, B] = p.arms, w = Math.sin(t * 5 + i * 2), slow = Math.sin(t * 0.9 + i * 1.7); let tilt = 0.16;
            if (p.k === 'recipe') { A.sh.rotation.x = -0.75; B.sh.rotation.x = -0.9 + w * 0.07; }                         // 看磅秤、寫紀錄
            else if (p.k === 'blind') { const eat = Math.max(0, slow); A.sh.rotation.x = -0.6; B.sh.rotation.x = -0.6 - eat * 0.5; B.el.rotation.x = -0.6 - eat * 1.2; tilt = 0.2 - eat * 0.15; }   // 試吃
            else if (p.k === 'ship') { A.sh.rotation.x = -0.8 + w * 0.08; B.sh.rotation.x = -0.8 - w * 0.08; }           // 包裝
            else { A.sh.rotation.x = -0.85 + w * 0.03; B.sh.rotation.x = -0.85 - w * 0.03; tilt = 0.1; }                 // 打字
            A.el.rotation.x = -0.6; if (p.k !== 'blind') B.el.rotation.x = -0.6; p.head.rotation.set(tilt, slow * 0.22, 0);
        });
    }
    const boards = () => {
    sign(3.4, 1.5, -3.2, F2 + 2, -3.88, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D1D1F'; font(c, 900, 112); c.fillText('一人工作室', 60, 140); c.fillStyle = '#3CCFD3'; c.fillRect(60, 182, w - 120, 10);
        c.fillStyle = '#1D1D1F'; font(c, 700, 70); c.fillText('每一個位子，', 60, 292); c.fillText('都是同一個人。', 60, 386);
    }, up);
    sign(3.4, 0.86, 2.3, F2 + 2.325, -3.88, (c, w, h) => {
        c.fillStyle = '#1D1D1F'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; font(c, 900, 104); c.fillText('極致是算出來的。', w / 2, h * 0.54);
    }, up);
    };

    /* 送貨車：開進來、停在門口、再開走 */
    const van = new T.Group(); scene.add(van);
    const LOOP = 34, ease = u => 1 - Math.pow(1 - u, 3);
    const vanX = t => { const k = t % LOOP; return k < 22 ? -2.2 : k < 27 ? -2.2 + 34 * Math.pow((k - 22) / 5, 3) : k < 28 ? -36 : -36 + 33.8 * ease((k - 28) / 6); };

    /* 標籤 */
    const pins = Object.entries(SPOT).filter(([, s]) => !s.hide).map(([k, s]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.dataset.open = k; b.textContent = s.label; pinsEl.append(b);
        b.hidden = s.floor === 2; return { k, s, b, v: new T.Vector3(...s.at) };
    });
    const boxes = Object.entries(SPOT).filter(([, s]) => s.box).map(([k, { box: b, floor: f = 1 }]) => ({ k, f, box: new T.Box3().setFromCenterAndSize(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])) }));
    const bakerBox = new T.Box3(); boxes.push({ k: 'brand', f: 1, box: bakerBox });

    /* 鏡頭 */
    let floor = 1, upstairs = null; const HOME = { look: [0.2, 1.05, 0.9], zoom: 1 }, TOP = { look: [0.2, F2 + 0.75, 0.6], zoom: 1.02 }, goal = { p: new T.Vector3(...HOME.look), zoom: 1, shift: 0 }, now = { p: goal.p.clone(), zoom: 1, shift: 0 };
    let W = 1, H = 1, base = 40, yaw = 0, yawGoal = 0;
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
        boxes.forEach(b => { if (b.f === floor && ray.ray.intersectBox(b.box, hitP)) { const q = hitP.distanceTo(camera.position); if (q < d) { d = q; best = b.k; } } });
        return best;
    }
    let edge = 1e9; const cover = () => { const p = document.querySelector('.panel:not([hidden],.off,.dock)'); edge = p && innerWidth > 959 ? p.offsetLeft : 1e9; };   // 被小卡蓋住的標籤要藏起來，鍵盤才不會跳進去
    if (window.cafePaint) window.cafePaint(); cover();
    let drag = null, over = null;
    const setOver = k => { if (k === over) return; over = k; stage.style.cursor = k ? 'pointer' : 'grab'; pins.forEach(p => p.b.classList.toggle('is-over', p.k === k)); };
    stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: yawGoal, moved: false }; stage.setPointerCapture(e.pointerId); }, on);
    stage.addEventListener('pointermove', e => {
        if (!drag) return setOver(hit(e));
        const dx = e.clientX - drag.x; if (Math.hypot(dx, e.clientY - drag.y) > 6) drag.moved = true;
        if (drag.moved) { stage.style.cursor = 'grabbing'; yawGoal = Math.max(-0.5, Math.min(0.55, drag.yaw - dx / W * 2)); }
    }, on);
    stage.addEventListener('pointerup', e => { const d = drag; drag = null; over = undefined; const k = hit(e); setOver(k); if (d && !d.moved) window.openPanel(k); }, on);
    stage.addEventListener('pointercancel', () => { drag = null; }, on);
    stage.addEventListener('pointerleave', () => setOver(null), on);

    window.CafeScene = {
        menu(m) { menu = m; board.userData.redraw(); },
        focus(k, shift) { let s = SPOT[k]; if (floor === 2) s = !s ? TOP : s.floor === 2 ? s : s.hide || k === 'cart' ? SPOT.service : TOP; else if (!s || s.floor === 2) s = HOME;   // 不看現在沒畫出來的那層
             goal.p.set(...s.look); goal.zoom = s.zoom; goal.shift = shift || 0; cover(); if (!k) yawGoal = 0; },
        // 換樓層：第一次上二樓才下載模型；下載時還留在原本那層，好了才換。回傳 false＝沒下載到
        at: () => floor,
        async floor(n) {
            if (n === 2 && !upstairs) upstairs = furnish();
            try { if (n === 2) await upstairs; } catch (e) { if (stopped) return true; console.error(e); upstairs = null; return false; }
            if (stopped) return true;
            stage.classList.add('moving'); if (!calm) await new Promise(r => setTimeout(r, 180)); if (stopped) return true;
            floor = n; low.visible = n === 1; up.visible = n === 2; pins.forEach(p => { p.b.hidden = (p.s.floor || 1) !== n; });
            lamps.forEach((l, i) => l.position.set(...LAMP[n][i])); renderer.shadowMap.needsUpdate = true; over = null; yaw = yawGoal = 0;
            window.CafeScene.focus(null); now.p.copy(goal.p); now.zoom = goal.zoom; n_reset(); stage.classList.remove('moving'); return true;
        },
        dark(on) {
            hemi.intensity = on ? 0.32 : 1.5; hemi.color.set(on ? '#8fa3c8' : '#ffffff'); sun.intensity = on ? 0.28 : 2.0; sun.color.set(on ? '#9fb4e0' : '#fffaf3');
            lamps.forEach(l => { l.intensity = on ? 14 : 0; }); ground.material.color.set(on ? '#17171a' : '#f4f7fc'); road.material.color.set(on ? '#2a2a2f' : '#cdd3dc');
            scene.background = new T.Color(on ? '#000000' : '#ffffff');
        }
    };

    Promise.all([model('cafe'), model('van'), model('tree')]).then(([cafe, v, tree]) => {
        low.add(cafe); van.add(v);
        for (let i = -9; i <= 9; i++) [[5.1, 0], [10.2, 1.5]].forEach(([z, o]) => { const x = i * 4.6 + o; if (Math.abs(x) < (z < 6 ? 7.4 : 19)) return; const t = tree.clone(); t.position.set(x, 0, z + (z < 6 ? -0.2 : 0)); t.rotation.y = i * 1.7; t.scale.setScalar(0.86 + (i * i % 5) * 0.05); if (z > 6) t.scale.multiplyScalar(0.8); scene.add(t); });
        for (const [x, z] of [[-9.5, -1], [-10.5, -6.5], [-14.5, -3], [-16, -8.5], [10, -2], [9.2, -7.5], [14.5, -5], [4, -9.5], [-3, -9.8], [-20, -5], [19.5, -3], [15.5, -10.5], [0.5, -14], [8.5, -14.5], [-8, -13.5]]) { const t = tree.clone(); t.position.set(x, 0, z); t.rotation.y = x; t.scale.setScalar(0.95 + Math.abs(x * z) % 5 * 0.06); scene.add(t); }
        if (stopped) return; document.body.classList.remove('no-3d'); document.body.classList.add('ready'); openAt = performance.now(); setLevel(level); window.cafeReady();
    }).catch(e => { console.error(e); fail(); });

    /* 自動降畫質：每 45 格算一次平均，低於每秒 36 格就降一級；降了沒變快代表是螢幕或省電限制，退回去不再降 */
    let n = 0, sum = 0, work = 0, rest = 2, openAt = 0, before = 0, settled = 0, tick = 0;
    document.addEventListener('visibilitychange', () => { last = performance.now(); n = sum = work = 0; rest = 1; }, on);
    function cast(g) { g.traverse(o => { if (o.isMesh) { if (o.userData.cast === undefined) o.userData.cast = o.castShadow; o.castShadow = o.userData.cast && LEVEL[level].every > 0; } }); }
    function setLevel(l) {
        level = l; const L = LEVEL[l]; sun.shadow.mapSize.set(L.map, L.map); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        renderer.shadowMap.autoUpdate = L.every === 1; renderer.shadowMap.needsUpdate = true;
        [crew, staff, van].forEach(cast);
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

    let last = performance.now(), clock = 0; const dir = new T.Vector3(), tmp = new T.Vector3();
    function frame(ms) {
        if (stopped) return; requestAnimationFrame(frame);
        measure((ms - last) / 1000); if (stopped) return;
        const begin = performance.now(), every = LEVEL[level].every; if (every > 1 && ++tick % every === 0) renderer.shadowMap.needsUpdate = true;
        const dt = Math.min(0.05, (ms - last) / 1000); last = ms; if (!calm) clock += dt;
        const k = calm ? 1 : 1 - Math.exp(-dt * 5);
        now.p.lerp(goal.p, k); now.zoom += (goal.zoom - now.zoom) * k; now.shift += (goal.shift - now.shift) * k; yaw += (yawGoal - yaw) * k;
        const a = 0.66 + yaw, pitch = 0.53, d = base * now.zoom;
        dir.set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch));
        camera.position.copy(now.p).addScaledVector(dir, d); camera.lookAt(now.p);
        camera.setViewOffset(W, H, now.shift, -34, W, H); camera.updateMatrixWorld();

        const bp = baker.root.position;
        if (floor === 2) office(clock); else {
        const st = walk(clock, dt), A = baker.arms, w = Math.sin(clock * 5);
        if (st.act === 'mix') { A[0].sh.rotation.x = -0.9; A[1].sh.rotation.x = -0.9 + w * 0.12; A[0].el.rotation.x = A[1].el.rotation.x = -0.6; baker.head.rotation.x = 0.2; }
        else if (st.act) { A[0].sh.rotation.x = -0.7 + w * 0.08; A[1].sh.rotation.x = -0.7 - w * 0.08; A[0].el.rotation.x = A[1].el.rotation.x = -0.7; baker.head.rotation.set(0.15, Math.sin(clock) * 0.25, 0); }
        bakerBox.setFromCenterAndSize(tmp.set(bp.x, 1.15, bp.z), dir.set(0.8, 2, 0.8));
        }
        van.position.set(calm ? -2.2 : vanX(clock), 0, 7.3);

        pins.forEach(p => {
            if (p.b.hidden) return;
            if (p.k === 'brand') p.v.set(bp.x, 2.25, bp.z);
            tmp.copy(p.v).project(camera);
            const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H;
            p.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; p.b.style.visibility = y < 128 || y > H || x < 30 || x > Math.min(W, edge) - 30 ? 'hidden' : '';
        });
        renderer.render(scene, camera); if (ask.has('stats')) window.cafeStats = renderer.info.render; work += (performance.now() - begin) / 1000;
    }
    window.CafeScene.dark(document.documentElement.dataset.theme === 'dark');
    requestAnimationFrame(frame);
}
const fonts = Promise.all(['900 40px "CD Sans TC"', '700 40px "CD Sans TC"', '500 40px "CD Sans TC"'].map(f => document.fonts.load(f, '公告磅蛋糕三種口味原巧克力檸')).concat(document.fonts.load('700 40px "League Spartan"')));
Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start);
})();
