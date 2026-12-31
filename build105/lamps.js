/* 園區晚上的燈（擁有者 2026-12-31：按照法規需要多亮）。
   每一盞燈照離地高度、距離和配光算出地面照度（勒克斯），加總成一張俯視的照度圖；
   地面、樹、車子、人都讀同一張圖，所以真的會被路燈照亮，不是在地上畫光圈。整個園區只多讀一張小圖，不增加燈光計算。
   目標（平均照度）：市區道路 10、路旁人行道 10（市區道路及附屬工程設計規範 表 19.2.2、19.2.4 商業區）、
   廣場 20、步道 5、階梯 7（臺北市公園開發都市設計準則 第 11 條）。檢查：node build105/lamps-test.cjs */
window.Lamps105 = function (T, spots, gl2 = true) {
    const HALF = 120, N = 600, CELL = 2*HALF/N, TOP = 60, lux = new Float32Array(N*N);
    // h 燈高、cd 正下方光強、wide 光強最多放大幾倍（燈具把光往旁邊推，中間才不會特別亮）、edge 截光角的 cos
    const KIND = window.Lamps105.KIND;
    const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
    for (const s of spots) {
        const k = KIND[s.kind], h = k.h*(s.scale || 1), reach = Math.min(30, h*Math.sqrt(1/(k.edge*k.edge) - 1)), line = k.line || 0, n = line ? 5 : 1;
        for (let q = 0; q < n; q++) {
            const along = n > 1 ? line*(q/(n - 1) - .5) : 0, x0 = s.x + along*Math.cos(s.ry || 0), z0 = s.z - along*Math.sin(s.ry || 0);
            const i0 = Math.max(0, Math.floor((x0 - reach + HALF)/CELL)), i1 = Math.min(N - 1, Math.ceil((x0 + reach + HALF)/CELL)), j0 = Math.max(0, Math.floor((z0 - reach + HALF)/CELL)), j1 = Math.min(N - 1, Math.ceil((z0 + reach + HALF)/CELL));
            for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
                const dx = (i + .5)*CELL - HALF - x0, dz = (j + .5)*CELL - HALF - z0, d2 = dx*dx + dz*dz + h*h, c = h/Math.sqrt(d2);
                if (c < k.edge) continue;
                lux[j*N + i] += k.cd*(s.power || 1)*Math.min(k.wide, 1/(c*c*c))*step(k.edge, k.edge*1.5, c)*c/d2/n;
            }
        }
    }
    const at = (x, z) => { const i = Math.floor((x + HALF)/CELL), j = Math.floor((z + HALF)/CELL); return i < 0 || j < 0 || i >= N || j >= N ? 0 : lux[j*N + i]; };
    if (!T.DataTexture) return {lux:at};
    // 眼睛看亮度不是等比例，存開根號：暗處留得住層次，也只要一個位元組
    const data = new Uint8Array(N*N), map = new T.DataTexture(data, N, N, gl2 ? T.RedFormat : T.LuminanceFormat);
    for (let i = 0; i < data.length; i++) data[i] = Math.round(255*Math.sqrt(Math.min(1, lux[i]/TOP)));
    map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
    const u = {lampMap105:{value:map}, lampPark105:{value:new T.Color(0)}, lampRoom105:{value:new T.Color(0)}}, patched = new WeakSet();
    // people：人在店裡吃室內燈，在外面吃路燈
    function patch(m, people) {
        if (!m || !m.isMeshStandardMaterial || patched.has(m)) return;
        patched.add(m);
        const compile = m.onBeforeCompile, key = m.customProgramCacheKey, source = compile.toString();
        m.onBeforeCompile = function (s, r) {
            compile.call(this, s, r);
            if (s.uniforms.lampMap105) return;
            Object.assign(s.uniforms, u);
            s.vertexShader = 'varying vec3 lampAt105;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
                vec4 lampP105 = vec4(transformed,1.);
                #ifdef USE_INSTANCING
                lampP105 = instanceMatrix*lampP105;
                #endif
                lampAt105 = (modelMatrix*lampP105).xyz;`);
            s.fragmentShader = 'varying vec3 lampAt105; uniform sampler2D lampMap105; uniform vec3 lampPark105, lampRoom105;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
                {
                    float up105 = inverseTransformDirection(normal,viewMatrix).y;
                    vec2 uv105 = lampAt105.xz/${(2*HALF).toFixed(1)} + .5;
                    vec3 lamp105 = vec3(0.);
                    if (lampPark105.r > 0. && uv105.x > 0. && uv105.x < 1. && uv105.y > 0. && uv105.y < 1.)
                        lamp105 = lampPark105*texture2D(lampMap105,uv105).r*(1.-.85*smoothstep(3.2,7.5,lampAt105.y))*(.62+.38*up105);
                    ${people ? 'if (max(abs(lampAt105.x),abs(lampAt105.z)) < 8.1) lamp105 = lampAt105.y > -.6 ? lampRoom105*(.74+.26*up105) : vec3(0.);' : ''}
                    reflectedLight.indirectDiffuse += lamp105*(diffuseColor.rgb${people ? ' + .02*max(0.,up105)' : ''})*RECIPROCAL_PI;
                }`);
        };
        m.customProgramCacheKey = function () { return key.call(this) + '|lamp105' + (people ? 'p' : '') + '|' + source; };
        m.needsUpdate = true;
    }
    // 燈頭的光暈：一批畫完
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, 1], [.12, .75], [.35, .2], [.7, .04], [1, 0]].forEach(([k, a]) => r.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const seen = spots.filter(s => KIND[s.kind].halo), P = new T.BufferGeometry();
    P.setAttribute('position', new T.Float32BufferAttribute(seen.flatMap(s => { const k = KIND[s.kind]; return [s.x, k.h*(s.scale || 1) - .06, s.z]; }), 3));
    const halo = new T.Points(P, new T.PointsMaterial({map:new T.CanvasTexture(c), size:7.5, color:0xffdcae, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending}));
    halo.name = '路燈光暈'; halo.frustumCulled = false; halo.renderOrder = 3;
    return {lux:at, patch, halo, u, dispose() { map.dispose(); },
        // dark：0 白天～1 全黑；room：店裡的燈有多亮
        set(dark, room) { u.lampPark105.value.setRGB(1, .80, .56).multiplyScalar(3.3*dark); u.lampRoom105.value.setRGB(1, .94, .86).multiplyScalar(room); halo.material.opacity = .85*dark; halo.visible = dark > .02; }};
};
window.Lamps105.KIND = {
    road:   {h:4.5, cd:125, wide:5, edge:.24, halo:true},                // 車道和人行道旁的路燈
    path:   {h:4.5, cd:70, wide:4, edge:.26, halo:true},                // 園內步道燈
    lot:    {h:4.5, cd:130, wide:5, edge:.24, halo:true},                // 停車場
    low:    {h:.86, cd:2.4, wide:30, edge:.16, halo:false},               // 矮柱燈
    plaza:  {h:.86, cd:9,  wide:60, edge:.11, halo:false},              // 廣場矮柱燈
    rim:    {h:.45, cd:2.4, wide:60, edge:.09, halo:false},              // 噴水池邊緣的池燈
    door:   {h:2.9, cd:130, wide:5,  edge:.24, halo:false},              // 門口簷燈
    shelter:{h:2.7, cd:260, wide:2, edge:.34, line:5.8, halo:false}      // 公車候車亭燈條
};
