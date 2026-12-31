/* 園區地面一整片：所有步道、廣場、車道的邊界事先算成一張「離邊界多遠」的圖（ground-data.js），再用一片地面照圖鋪石材。
   接縫自動補滿、內轉角倒圓、每條邊都有連續的收邊石，零件之間不會露草、不會重疊閃爍。改了 park.js 的路要跑 node build105/ground-bake.cjs */
window.Ground105 = function (T, k, all) {
    const D = window.GroundData105, Y = .010, X0 = D.x, Z0 = D.z, W = D.w, H = D.h, STEP = D.step;
    // 原本一塊一塊的貼地鋪面拿掉，立起來的（座階、平台側面）留著
    const old = all.children.find(o => o.name === 'park-paving'), P = old.geometry.attributes.position.array, N = old.geometry.attributes.normal.array, keepP = [], keepN = [];
    for (let i = 0; i < P.length; i += 9) { const hi = Math.max(P[i + 1], P[i + 4], P[i + 7]), lo = Math.min(P[i + 1], P[i + 4], P[i + 7]); if (hi > .026 || hi < -.001 || lo < -.13) for (let j = i; j < i + 9; j++) { keepP.push(P[j]); keepN.push(N[j]); } }
    const rest = new T.BufferGeometry(); rest.setAttribute('position', new T.Float32BufferAttribute(keepP, 3)); rest.setAttribute('normal', new T.Float32BufferAttribute(keepN, 3)); old.geometry.dispose(); old.geometry = rest;
    const map = new T.TextureLoader().load(D.png); map.flipY = false; map.generateMipmaps = false; map.minFilter = map.magFilter = T.LinearFilter;
    const pos = [];
    for (let i = 0; i < D.cells.length; i += 3) { const x0 = X0 + D.cells[i]*D.cell, x1 = X0 + D.cells[i + 1]*D.cell, z0 = Z0 + D.cells[i + 2]*D.cell, z1 = z0 + D.cell; pos.push(x0, Y, z0, x0, Y, z1, x1, Y, z1, x0, Y, z0, x1, Y, z1, x1, Y, z0); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const base = k.mat.paving, mat = base.clone(); mat.name = 'paving'; mat.side = T.DoubleSide;
    mat.customProgramCacheKey = () => 'ground105-field';
    mat.onBeforeCompile = (s, r) => {
        base.onBeforeCompile.call(mat, s, r); s.uniforms.field105 = {value:map};
        s.fragmentShader = 'uniform sampler2D field105;\n' + s.fragmentShader.replace('#include <color_fragment>', `
            vec2 near105 = (texture2D(field105, (vSurface105.xz - vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(W*STEP).toFixed(1)},${(H*STEP).toFixed(1)})).rg*255. - 128.)/100.;
            float path105 = near105.x, road105 = -near105.y, soft105 = max(fwidth(path105), .004), softR105 = max(fwidth(road105), .004);
            bool rim105 = road105 < .30 && near105.y > -1.26 && !(abs(vSurface105.x - 2.125) < 3.2 && vSurface105.z > -36.6 && vSurface105.z < -34.);      // 坡道口跟車道接平，不畫路緣石
            if (road105 < -.04 || (path105 < 0. && !rim105)) discard;
            #include <color_fragment>
            {
                float edge = 1. - smoothstep(.16 - soft105, .16 + soft105, path105);                         // 步道兩側 16 公分收邊石
                float side = 1. - smoothstep(.30 - softR105, .30 + softR105, road105);                       // 車道旁 30 公分路緣石
                float gap = max((1. - smoothstep(.006, .012 + soft105, abs(path105 - .16)))*(1. - side), 1. - smoothstep(.006, .012 + softR105, abs(road105 - .30)));
                diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.80,.81,.83), max(edge, side));
                diffuseColor.rgb *= 1. - .22*gap*(1. - smoothstep(.02, .12, max(soft105, softR105)));
            }`);
    };
    const mesh = new T.Mesh(geo, mat); mesh.name = 'park-ground'; mesh.receiveShadow = true; mesh.castShadow = false;
    mesh.onBeforeRender = () => { mat.color.copy(base.color); mat.roughness = base.roughness; };       // 下雨變深色時跟著變
    all.add(mesh);
    return mesh;
};
