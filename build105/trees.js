/* 105 園區樹木與草叢：9 種樹形（樟樹、台灣欒樹、楓香、光蠟樹、落羽松、流蘇、柳杉、灌木、芒草叢）。
   共用樹皮、樹葉 2 個標準材質（頂點色分色＋程序式鋸齒葉簇裁切＋同步陣風擺動與投影深度材質）。 */
(function () {
    'use strict';

    const TAU = Math.PI * 2;
    const matBank = new WeakMap();
    const geoBank = new WeakMap();

    // 固定種子的亂數，確保每次載入樹形一致
    function makeRng(seed) {
        let a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // 樹幹、枝葉團、葉片三層風擺（樹幹與樹冠共用同一套頂點位移，底部與分枝絕不脫開）
    const WIND_PARS = `
uniform float windT;
uniform float windP;
attribute vec4 aWind;
`;

    function windBody(withHash) {
        return `
{
    vec3 wDirW = vec3(0.862, 0.0, 0.507);
    vec3 wSideW = vec3(-0.507, 0.0, 0.862);
    vec3 worldBase = modelMatrix[3].xyz;
    vec3 wDir = wDirW;
    vec3 wSide = wSideW;
    #ifdef USE_INSTANCING
        worldBase = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
        float invSc = 1.0 / max(0.001, length(instanceMatrix[0].xyz));
        wDir = (wDirW * mat3(instanceMatrix)) * invSc;
        wSide = (wSideW * mat3(instanceMatrix)) * invSc;
    #endif
    ${withHash ? `
    vInstHash105 = vec2(
        fract(sin(dot(worldBase.xz, vec2(12.9898, 78.233))) * 43758.5453),
        fract(sin(dot(worldBase.xz, vec2(39.3468, 11.135))) * 24634.6345)
    );` : ''}
    float pClamped = clamp(windP, 0.0, 3.0);
    float pSoft = pClamped / (1.0 + 0.38 * pClamped);
    float mainAmp = 0.042 + 0.50 * pSoft;
    float subAmp = 0.024 + 0.24 * pSoft;
    float flutAmp = 0.006 + 0.030 * pSoft;

    float worldPh = dot(worldBase.xz, vec2(0.085, 0.052));
    float gustPh = windT * 1.45 - worldPh;
    float gust = 0.52 + 0.50 * sin(gustPh) + 0.24 * sin(gustPh * 2.15 + worldBase.x * 0.13) + 0.14 * cos(gustPh * 0.63 - worldBase.z * 0.09);
    float crossGust = 0.32 * sin(gustPh * 1.13 + worldBase.z * 0.17 + 1.7);

    float hPos = max(0.0, transformed.y);
    float h2 = min(28.0, hPos * hPos * 0.52);
    vec3 disp = (wDir * (gust * mainAmp) + wSide * (crossGust * mainAmp * 0.45)) * (h2 * 0.032);

    float bw = aWind.x;
    if (bw > 0.001) {
        float bp = windT * 2.35 - worldPh * 0.7 + aWind.y;
        float bMain = sin(bp) * 0.68 + sin(bp * 1.93 + 0.8) * 0.32;
        float bSide = cos(bp * 1.37 + aWind.y) * 0.55;
        disp += (wDir * bMain + wSide * bSide) * (bw * subAmp * (0.35 + 0.45 * gust));
        disp.y -= bw * subAmp * 0.10 * abs(bMain);
    }

    float fw = aWind.z;
    if (fw > 0.001) {
        float fp = windT * 6.2 - worldPh * 1.1 + aWind.w;
        float f1 = sin(fp) + 0.45 * sin(fp * 2.31 + 1.4);
        float f2 = cos(fp * 1.73 + aWind.w * 0.5);
        disp += (wDir * (f1 * 0.55) + wSide * (f2 * 0.75) + vec3(0.0, f1 * 0.65, 0.0)) * (fw * flutAmp * (0.55 + 0.45 * gust));
    }

    float horiz2 = disp.x * disp.x + disp.z * disp.z;
    disp.y -= 0.45 * horiz2 / max(1.4, hPos + 0.6);
    transformed += disp;
}`;
    }

    // 程序式葉簇輪廓：依樹種畫出闊葉簇、羽狀複葉、五裂掌狀葉、細羽葉、針葉簇、芒草葉與芒穗，完全留在菱形卡片內不露方邊
    const LEAF_MASK_GLSL = `
float oneLeaf105(vec2 p, vec2 b, vec2 dir, float len, float wid, float tooth, float freq, float pwr, inout float rel) {
    vec2 d = p - b;
    float u = dot(d, dir) / len;
    if (u <= 0.0 || u >= 1.0) return 0.0;
    float v = abs(dot(d, vec2(-dir.y, dir.x)));
    float w = wid * pow(max(0.0, sin(3.14159265 * u)), pwr) * (1.0 - 0.26 * u);
    w += wid * tooth * sin(u * freq) * smoothstep(0.06, 0.22, u) * smoothstep(0.98, 0.72, u);
    if (v > w) return 0.0;
    rel = max(rel, 0.88 + 0.17 * (v / max(0.0001, w)) + 0.05 * u);
    return 1.0;
}

float treeLeafMask105(vec4 lf, out float rel) {
    float s = lf.x;
    float t = lf.y;
    float kind = lf.z;
    float seed = lf.w;
    rel = 0.84;
    if (t <= 0.015 || t >= 0.985) return 0.0;
    float sLim = t < 0.48 ? (t / 0.48) : ((1.0 - t) / 0.52);
    if (abs(s) >= sLim * 0.97) return 0.0;

    float bend = (seed - 0.5) * 0.06 * t * t;
    vec2 p = vec2(s - bend, t);
    float hit = 0.0;

    if (kind < 0.2) {
        // 樟樹：5 片微波緣卵尖闊葉簇
        if (abs(p.x) < 0.016 && p.y > 0.03 && p.y < 0.56) hit = 1.0;
        float sd = p.x >= 0.0 ? 1.0 : -1.0;
        vec2 q = vec2(abs(p.x), clamp(p.y - sd * 0.018, 0.0, 1.0));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.14), vec2(0.759, 0.651), 0.52, 0.165, 0.06, 20.0, 0.74, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.33), vec2(0.832, 0.555), 0.57, 0.180, 0.06, 22.0, 0.74, rel));
        hit = max(hit, oneLeaf105(p, vec2(0.0, 0.43), vec2(0.0, 1.0), 0.51, 0.195, 0.06, 22.0, 0.75, rel));
    } else if (kind < 0.6) {
        // 流蘇、灌木：7 片細密鋸齒小葉簇
        if (abs(p.x) < 0.014 && p.y > 0.03 && p.y < 0.64) hit = 1.0;
        float sd = p.x >= 0.0 ? 1.0 : -1.0;
        vec2 q = vec2(abs(p.x), clamp(p.y - sd * 0.016, 0.0, 1.0));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.12), vec2(0.743, 0.669), 0.44, 0.135, 0.08, 24.0, 0.76, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.28), vec2(0.839, 0.545), 0.54, 0.150, 0.08, 24.0, 0.76, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.45), vec2(0.682, 0.731), 0.40, 0.130, 0.08, 22.0, 0.76, rel));
        hit = max(hit, oneLeaf105(p, vec2(0.0, 0.53), vec2(0.0, 1.0), 0.41, 0.150, 0.08, 22.0, 0.76, rel));
    } else if (kind < 1.25) {
        // 台灣欒樹、光蠟樹：疏朗鋸齒羽狀複葉
        if (abs(p.x) < 0.013 && p.y > 0.03 && p.y < 0.68) hit = 1.0;
        float sd = p.x >= 0.0 ? 1.0 : -1.0;
        vec2 q = vec2(abs(p.x), clamp(p.y - sd * 0.020, 0.0, 1.0));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.13), vec2(0.766, 0.643), 0.46, 0.118, 0.14, 30.0, 0.92, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.30), vec2(0.848, 0.530), 0.55, 0.128, 0.14, 32.0, 0.92, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.47), vec2(0.707, 0.707), 0.41, 0.112, 0.14, 28.0, 0.92, rel));
        hit = max(hit, oneLeaf105(p, vec2(0.0, 0.55), vec2(0.0, 1.0), 0.40, 0.124, 0.14, 28.0, 0.92, rel));
    } else if (kind < 1.75) {
        // 楓香：五裂掌狀鋸齒星形葉
        if (abs(p.x) < 0.014 && p.y > 0.03 && p.y < 0.40) hit = 1.0;
        vec2 c1 = vec2(0.0, 0.38);
        if (length(p - c1) < 0.115) { hit = 1.0; rel = max(rel, 0.92); }
        vec2 q1 = vec2(abs(p.x), p.y);
        hit = max(hit, oneLeaf105(p, c1, vec2(0.0, 1.0), 0.55, 0.132, 0.12, 28.0, 0.85, rel));
        hit = max(hit, oneLeaf105(q1, c1, vec2(0.719, 0.695), 0.47, 0.122, 0.12, 26.0, 0.85, rel));
        hit = max(hit, oneLeaf105(q1, c1, vec2(0.970, 0.242), 0.52, 0.112, 0.12, 24.0, 0.85, rel));
        vec2 c2 = vec2((seed > 0.5 ? 1.0 : -1.0) * 0.07, 0.24);
        vec2 p2 = p - c2;
        vec2 q2 = vec2(abs(p2.x), p2.y);
        if (length(p2) < 0.075) hit = 1.0;
        hit = max(hit, oneLeaf105(p2, vec2(0.0, 0.0), vec2(0.0, 1.0), 0.33, 0.085, 0.11, 22.0, 0.85, rel));
        hit = max(hit, oneLeaf105(q2, vec2(0.0, 0.0), vec2(0.819, 0.574), 0.30, 0.078, 0.11, 22.0, 0.85, rel));
    } else if (kind < 2.25) {
        // 落羽松：細密二列羽狀葉
        if (abs(p.x) < 0.013 && p.y > 0.03 && p.y < 0.90) hit = 1.0;
        float ax = abs(p.x);
        float fy = p.y - ax * 0.24;
        if (fy > 0.07 && fy < 0.85) {
            float u = (fy - 0.07) / 0.78;
            float env = 0.47 * sin(3.14159265 * u) * (1.0 - 0.20 * u);
            if (ax < env) {
                float cell = fract(fy * 14.0 + (p.x >= 0.0 ? 0.0 : 0.5));
                float prof = 0.37 * sin(3.14159265 * clamp(ax / max(0.01, env), 0.0, 1.0));
                if (abs(cell - 0.5) < prof) {
                    hit = 1.0;
                    rel = max(rel, 0.89 + 0.16 * (ax / max(0.01, env)));
                }
            }
        }
        vec2 q = vec2(abs(p.x), p.y);
        hit = max(hit, oneLeaf105(q, vec2(0.01, 0.22), vec2(0.788, 0.616), 0.46, 0.095, 0.26, 44.0, 0.78, rel));
    } else if (kind < 2.75) {
        // 柳杉：分叉尖刺針葉簇
        vec2 q = vec2(abs(p.x), p.y);
        hit = max(hit, oneLeaf105(p, vec2(0.0, 0.04), vec2(0.0, 1.0), 0.90, 0.155, 0.28, 46.0, 0.66, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.0, 0.14), vec2(0.682, 0.731), 0.59, 0.145, 0.28, 42.0, 0.66, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.0, 0.36), vec2(0.559, 0.829), 0.47, 0.125, 0.28, 38.0, 0.66, rel));
    } else if (kind < 3.25) {
        // 芒草葉片：扇形修長劍葉
        vec2 q = vec2(abs(p.x), p.y);
        hit = max(hit, oneLeaf105(p, vec2(0.0, 0.02), vec2(0.015, 0.9999), 0.93, 0.072, 0.0, 1.0, 0.78, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.008, 0.03), vec2(0.242, 0.970), 0.83, 0.068, 0.0, 1.0, 0.78, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.014, 0.05), vec2(0.500, 0.866), 0.67, 0.064, 0.0, 1.0, 0.78, rel));
    } else {
        // 芒草花穗：絲羽狀分枝芒穗
        vec2 q = vec2(abs(p.x), p.y);
        hit = max(hit, oneLeaf105(p, vec2(0.0, 0.03), vec2(0.01, 0.9999), 0.91, 0.095, 0.30, 54.0, 0.72, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.006, 0.04), vec2(0.259, 0.966), 0.79, 0.088, 0.30, 50.0, 0.72, rel));
        hit = max(hit, oneLeaf105(q, vec2(0.012, 0.06), vec2(0.515, 0.857), 0.63, 0.082, 0.30, 46.0, 0.72, rel));
    }
    return hit;
}
`;

    // 取得共用材質（全部樹種最多共用 1 個樹皮材質＋1 個樹葉材質，外加對應投影深度材質）
    function getMaterials(T, wind) {
        let pack = matBank.get(wind);
        if (pack) return pack;

        const barkMat = new T.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.93,
            metalness: 0.0,
            vertexColors: true
        });
        barkMat.name = 'trees105-bark';
        barkMat.customProgramCacheKey = function () { return 'trees105-bark'; };
        barkMat.onBeforeCompile = function (s) {
            s.uniforms.windT = wind.time;
            s.uniforms.windP = wind.power;
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\n' + WIND_PARS + 'varying vec2 vInstHash105;\n')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + windBody(true));
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec2 vInstHash105;\n')
                .replace('#include <color_fragment>', `#include <color_fragment>
                {
                    float bVal = 0.90 + 0.20 * vInstHash105.x;
                    vec3 bWarm = mix(vec3(0.96, 0.98, 1.03), vec3(1.04, 1.00, 0.95), vInstHash105.y);
                    diffuseColor.rgb *= bVal * bWarm;
                }`);
        };

        const barkDepthMat = new T.MeshDepthMaterial({
            depthPacking: T.RGBADepthPacking
        });
        barkDepthMat.name = 'trees105-bark-depth';
        barkDepthMat.customProgramCacheKey = function () { return 'trees105-bark-depth'; };
        barkDepthMat.onBeforeCompile = function (s) {
            s.uniforms.windT = wind.time;
            s.uniforms.windP = wind.power;
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\n' + WIND_PARS)
                .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + windBody(false));
        };

        const leafMat = new T.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.86,
            metalness: 0.0,
            vertexColors: true,
            side: T.DoubleSide,
            transparent: false,
            alphaTest: 0.5
        });
        leafMat.name = 'trees105-leaf';
        leafMat.customProgramCacheKey = function () { return 'trees105-leaf'; };
        leafMat.onBeforeCompile = function (s) {
            s.uniforms.windT = wind.time;
            s.uniforms.windP = wind.power;
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\n' + WIND_PARS + 'attribute vec4 aLeaf;\nvarying vec4 vLeaf105;\nvarying vec2 vInstHash105;\n')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf105 = aLeaf;\n' + windBody(true));
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec4 vLeaf105;\nvarying vec2 vInstHash105;\n' + LEAF_MASK_GLSL)
                .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
                float leafRel105 = 1.0;
                if (treeLeafMask105(vLeaf105, leafRel105) < 0.5) discard;`)
                .replace('#include <color_fragment>', `#include <color_fragment>
                {
                    float lVal = 0.89 + 0.22 * vInstHash105.x;
                    float hShift = vInstHash105.y - 0.5;
                    vec3 hueMul = vec3(1.0 + hShift * 0.15, 1.0 + hShift * 0.05, 1.0 - hShift * 0.13);
                    diffuseColor.rgb *= lVal * hueMul * leafRel105;
                }`)
                .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
        };

        const leafDepthMat = new T.MeshDepthMaterial({
            depthPacking: T.RGBADepthPacking,
            side: T.DoubleSide,
            alphaTest: 0.5
        });
        leafDepthMat.name = 'trees105-leaf-depth';
        leafDepthMat.customProgramCacheKey = function () { return 'trees105-leaf-depth'; };
        leafDepthMat.onBeforeCompile = function (s) {
            s.uniforms.windT = wind.time;
            s.uniforms.windP = wind.power;
            s.vertexShader = s.vertexShader
                .replace('#include <common>', '#include <common>\n' + WIND_PARS + 'attribute vec4 aLeaf;\nvarying vec4 vLeaf105;\n')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf105 = aLeaf;\n' + windBody(false));
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec4 vLeaf105;\n' + LEAF_MASK_GLSL)
                .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
                float leafRel105 = 1.0;
                if (treeLeafMask105(vLeaf105, leafRel105) < 0.5) discard;`);
        };

        pack = { barkMat, barkDepthMat, leafMat, leafDepthMat };
        matBank.set(wind, pack);
        return pack;
    }

    // 樹幹與分枝幾何建構器（6～8 邊微彎漸細圓管）
    function createBarkCollector(T) {
        const pos = [], nor = [], col = [], wnd = [], idx = [];
        const cTmp = new T.Color(), cBase = new T.Color(), cTop = new T.Color();
        const tVec = new T.Vector3(), nVec = new T.Vector3(), bVec = new T.Vector3();
        const segA = new T.Vector3(), segB = new T.Vector3(), tmp = new T.Vector3();

        function addTube(pts, rads, sides, opt) {
            const o = opt || {};
            cBase.setHex(o.color || 0x6e5a4b);
            cTop.setHex(o.topColor || o.color || 0x6e5a4b);
            const bw0 = o.bw0 || 0;
            const bw1 = o.bw1 || 0;
            const bPhase = o.phase || 0;
            const flute = o.flute || 0;
            const fluteFreq = o.fluteFreq || 4;
            const last = pts.length - 1;
            const tipCap = rads[last] <= 0.001;
            const ringEnd = tipCap ? last - 1 : last;
            const ringStarts = [];

            for (let i = 0; i <= ringEnd; i++) {
                if (i === 0) {
                    tVec.set(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]).normalize();
                    tmp.set(Math.abs(tVec.y) < 0.92 ? 0 : 1, Math.abs(tVec.y) < 0.92 ? 1 : 0, 0);
                    nVec.crossVectors(tmp, tVec).normalize();
                    bVec.crossVectors(tVec, nVec).normalize();
                } else {
                    segA.set(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]).normalize();
                    if (i < last) {
                        segB.set(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]).normalize();
                        tVec.addVectors(segA, segB).normalize();
                    } else {
                        tVec.copy(segA);
                    }
                    nVec.addScaledVector(tVec, -nVec.dot(tVec));
                    if (nVec.lengthSq() < 1e-5) nVec.crossVectors(tmp.set(0, 1, 0), tVec);
                    nVec.normalize();
                    bVec.crossVectors(tVec, nVec).normalize();
                }

                const u = i / last;
                const bw = bw0 + (bw1 - bw0) * (u * u);
                const shade = (i === 0 && pts[0][1] <= 0.05 ? 0.78 : 0.92) + 0.10 * Math.sin(u * 2.4);
                cTmp.copy(cBase).lerp(cTop, u).multiplyScalar(shade);

                const startIdx = pos.length / 3;
                ringStarts.push(startIdx);
                const fl = i === 0 ? flute : (i === 1 ? flute * 0.42 : 0);

                for (let j = 0; j < sides; j++) {
                    const ang = (j / sides) * TAU;
                    const cs = Math.cos(ang), sn = Math.sin(ang);
                    const r = rads[i] * (1 + fl * Math.cos(ang * fluteFreq + bPhase));
                    const nx = nVec.x * cs + bVec.x * sn;
                    const ny = nVec.y * cs + bVec.y * sn;
                    const nz = nVec.z * cs + bVec.z * sn;
                    pos.push(pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r);
                    nor.push(nx, ny, nz);
                    const sideTint = 0.95 + 0.08 * cs;
                    col.push(cTmp.r * sideTint, cTmp.g * sideTint, cTmp.b * sideTint);
                    wnd.push(bw, bPhase, 0, 0);
                }
            }

            for (let i = 0; i < ringStarts.length - 1; i++) {
                const a0 = ringStarts[i], b0 = ringStarts[i + 1];
                for (let j = 0; j < sides; j++) {
                    const j1 = (j + 1) % sides;
                    idx.push(a0 + j, a0 + j1, b0 + j1, a0 + j, b0 + j1, b0 + j);
                }
            }

            if (tipCap) {
                const tipIdx = pos.length / 3;
                const pTip = pts[last];
                segA.set(pTip[0] - pts[last - 1][0], pTip[1] - pts[last - 1][1], pTip[2] - pts[last - 1][2]).normalize();
                cTmp.copy(cTop).multiplyScalar(0.86);
                pos.push(pTip[0], pTip[1], pTip[2]);
                nor.push(segA.x, segA.y, segA.z);
                col.push(cTmp.r, cTmp.g, cTmp.b);
                wnd.push(bw1, bPhase, 0, 0);
                const rLast = ringStarts[ringStarts.length - 1];
                for (let j = 0; j < sides; j++) {
                    idx.push(rLast + j, rLast + ((j + 1) % sides), tipIdx);
                }
            }
        }

        function build() {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
            g.setAttribute('aWind', new T.Float32BufferAttribute(wnd, 4));
            g.setIndex(idx);
            g.computeBoundingBox();
            g.computeBoundingSphere();
            return g;
        }

        return { addTube, build };
    }

    // 樹冠葉簇卡片建構器（彎折四邊形，法線朝葉團外側平滑，內暗外亮頂端偏黃綠）
    function createCrownCollector(T) {
        const pos = [], nor = [], col = [], wnd = [], lf = [], idx = [];
        const cIn = new T.Color(), cMid = new T.Color(), cOut = new T.Color(), cTop = new T.Color(), cAut = new T.Color();
        const cBaseCard = new T.Color(), cTipCard = new T.Color(), cV = new T.Color();
        const vOut = new T.Vector3(), vFwd = new T.Vector3(), vCrown = new T.Vector3(), vN = new T.Vector3(), pBase = new T.Vector3();
        const cFwd = new T.Vector3(), cRight = new T.Vector3(), cUp = new T.Vector3(), cNorm = new T.Vector3();
        const p0 = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3(), p3 = new T.Vector3();

        function addCard(base, fwd, upHint, w, len, fold, droop, normBase, colors, windInfo, leafInfo) {
            cFwd.copy(fwd).normalize();
            cUp.copy(upHint);
            if (Math.abs(cFwd.dot(cUp)) > 0.95) cUp.set(0.35, 0.9, -0.25).normalize();
            cRight.crossVectors(cUp, cFwd).normalize();
            cUp.crossVectors(cFwd, cRight).normalize();

            p0.copy(base);
            p1.copy(base).addScaledVector(cFwd, len).addScaledVector(cUp, -droop);
            p2.copy(base).addScaledVector(cFwd, len * 0.48).addScaledVector(cRight, -w * 0.5).addScaledVector(cUp, -fold);
            p3.copy(base).addScaledVector(cFwd, len * 0.48).addScaledVector(cRight, w * 0.5).addScaledVector(cUp, -fold);

            const start = pos.length / 3;
            const pts = [p0, p1, p2, p3];
            const uvs = [[0, 0], [0, 1], [-1, 0.48], [1, 0.48]];
            const flut = [0.0, 1.0, 0.82, 0.82];
            const cB = colors[0], cT = colors[1];

            for (let i = 0; i < 4; i++) {
                const pt = pts[i];
                pos.push(pt.x, pt.y, pt.z);
                cNorm.copy(normBase);
                if (i === 2) cNorm.addScaledVector(cRight, -0.14);
                else if (i === 3) cNorm.addScaledVector(cRight, 0.14);
                else if (i === 1) cNorm.addScaledVector(cFwd, 0.12);
                cNorm.normalize();
                nor.push(cNorm.x, cNorm.y, cNorm.z);

                const tipMix = i === 0 ? 0 : (i === 1 ? 1 : 0.55);
                cV.copy(cB).lerp(cT, tipMix);
                col.push(cV.r, cV.g, cV.b);
                wnd.push(windInfo.bw, windInfo.bp, flut[i] * windInfo.fw, windInfo.lp);
                lf.push(uvs[i][0], uvs[i][1], leafInfo.shape, leafInfo.seed);
            }
            idx.push(start, start + 1, start + 3, start, start + 2, start + 1);
        }

        function addCluster(cfg, pal, rng) {
            const cx = cfg.x, cy = cfg.y, cz = cfg.z;
            const rx = cfg.rx, ry = cfg.ry, rz = cfg.rz;
            const n = cfg.n;
            const shape = cfg.shape;
            const bw = cfg.bw === undefined ? 0.85 : cfg.bw;
            const bp = cfg.bp || 0;
            const fw = cfg.fw === undefined ? 1.0 : cfg.fw;
            const droopK = cfg.droop === undefined ? 0.14 : cfg.droop;
            const sizeK = cfg.cardScale || 1.0;
            const crownY0 = pal.y0, crownSpan = Math.max(0.5, pal.y1 - pal.y0);
            const crownCenterY = (pal.y0 + pal.y1) * 0.5;

            cIn.setHex(pal.inner);
            cMid.setHex(pal.mid);
            cOut.setHex(pal.outer);
            cTop.setHex(pal.top);
            if (pal.autumn) cAut.setHex(pal.autumn);

            const avgR = (rx + ry + rz) / 3;
            const seed0 = rng() * TAU;

            for (let i = 0; i < n; i++) {
                // 黃金角分布在葉團外層與中上層，底部略疏讓樹枝自然露出
                const frac = (i + 0.5) / n;
                const u = -0.44 + 1.40 * Math.pow(frac, 0.86) + (rng() - 0.5) * 0.14;
                const uClamped = Math.max(-0.68, Math.min(0.98, u));
                const phi = i * 2.39996323 + seed0 + (rng() - 0.5) * 0.32;
                const ringR = Math.sqrt(Math.max(0.02, 1 - uClamped * uClamped));
                const dx = ringR * Math.cos(phi);
                const dz = ringR * Math.sin(phi);
                const dy = uClamped;

                const lump = 1 + 0.13 * Math.sin(phi * 3 + seed0) * ringR + 0.09 * Math.cos(phi * 2 - dy * 2.5);
                const shell = (0.50 + 0.46 * Math.pow(rng(), 0.55)) * lump;

                const px = cx + dx * rx * shell * 0.72;
                const py = cy + dy * ry * shell * 0.72;
                const pz = cz + dz * rz * shell * 0.72;

                vOut.set(dx / Math.max(0.2, rx), dy / Math.max(0.2, ry) + 0.24, dz / Math.max(0.2, rz)).normalize();
                vCrown.set(px, (py - crownCenterY) * 0.85, pz);
                if (vCrown.lengthSq() < 0.001) vCrown.set(0, 1, 0); else vCrown.normalize();

                // 卡片方向：朝葉團外側斜伸並略微下垂，打破圓球輪廓同時保持正面飽滿度
                vFwd.set(
                    dx * 0.78 + (rng() - 0.5) * 0.58 - Math.sin(phi) * 0.32,
                    dy * 0.46 - droopK + (rng() - 0.5) * 0.36,
                    dz * 0.78 + (rng() - 0.5) * 0.58 + Math.cos(phi) * 0.32
                ).normalize();

                const cardW = avgR * (0.94 + 0.28 * rng()) * sizeK;
                const cardL = avgR * (1.02 + 0.30 * rng()) * sizeK;
                const fold = cardW * (0.17 + 0.08 * rng());
                const droop = cardL * (droopK * 0.65 + 0.06 * rng());

                // 法線朝葉團外側平滑並帶向上天光偏置，營造柔和立體體積光影
                vN.copy(vOut).multiplyScalar(0.78).addScaledVector(vCrown, 0.22);
                vN.y += 0.16;
                vN.normalize();

                const hNorm = Math.max(0, Math.min(1, (py + cardL * 0.35 - crownY0) / crownSpan));
                const shell01 = Math.max(0, Math.min(1, (shell - 0.42) / 0.65));
                const jitter = 0.94 + 0.12 * rng();

                cBaseCard.copy(cIn).lerp(cMid, 0.35 + 0.55 * shell01);
                cTipCard.copy(cMid).lerp(cOut, 0.45 + 0.55 * shell01).lerp(cTop, Math.pow(hNorm, 1.35) * (0.42 + 0.45 * shell01));

                if (pal.autumn && hNorm > (pal.autumnY || 0.70) && shell01 > 0.35 && rng() < (pal.autumnRate || 0.38)) {
                    const autMix = 0.52 + 0.40 * rng();
                    cBaseCard.lerp(cAut, autMix * 0.55);
                    cTipCard.lerp(cAut, autMix);
                }

                const aoBase = (0.60 + 0.36 * shell01 + 0.10 * hNorm) * jitter;
                const aoTip = (0.82 + 0.24 * shell01 + 0.10 * hNorm) * jitter;
                cBaseCard.multiplyScalar(aoBase);
                cTipCard.multiplyScalar(aoTip);

                pBase.set(px, py, pz);
                addCard(
                    pBase, vFwd, vN, cardW, cardL, fold, droop, vN,
                    [cBaseCard, cTipCard],
                    { bw: bw * (0.78 + 0.24 * shell01), bp: bp + (rng() - 0.5) * 0.35, fw, lp: rng() * TAU },
                    { shape, seed: rng() }
                );
            }
        }

        function build() {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
            g.setAttribute('aWind', new T.Float32BufferAttribute(wnd, 4));
            g.setAttribute('aLeaf', new T.Float32BufferAttribute(lf, 4));
            g.setIndex(idx);
            g.computeBoundingBox();
            g.computeBoundingSphere();
            return g;
        }

        return { addCard, addCluster, build };
    }

    // 九種樹木與草叢的植物學比例、分枝與葉團定義（單棵平均約 305 三角形，全數 < 350）
    const SPECIES = {
        // 1. 樟樹：寬圓傘形、深綠、開展扭曲主枝（高約 6.3m）
        camphor(bark, crown, rng) {
            const bCol = 0x675446, bTop = 0x58483c;
            bark.addTube([[0, -0.06, 0], [0.05, 0.95, 0.03], [0.08, 2.05, 0.04], [0.03, 3.25, -0.03], [-0.04, 4.45, 0.02]], [0.28, 0.22, 0.18, 0.11, 0], 7, { color: bCol, topColor: bTop, flute: 0.09, bw1: 0.18, phase: 0.4 });
            const limbs = [
                { p: [[0.07, 1.90, 0.03], [0.85, 2.65, 0.55], [1.68, 3.45, 1.05]], r: [0.13, 0.08, 0], ph: 0.5 },
                { p: [[0.07, 1.95, 0.04], [-0.82, 2.70, 0.62], [-1.62, 3.55, 1.12]], r: [0.13, 0.08, 0], ph: 1.8 },
                { p: [[0.08, 2.05, 0.03], [0.52, 2.82, -0.88], [1.08, 3.65, -1.62]], r: [0.12, 0.075, 0], ph: 3.1 },
                { p: [[0.06, 2.15, 0.02], [-0.72, 2.95, -0.70], [-1.42, 3.78, -1.32]], r: [0.12, 0.07, 0], ph: 4.3 },
                { p: [[0.04, 2.85, -0.01], [0.42, 3.95, 0.36], [0.78, 4.95, 0.62]], r: [0.095, 0.055, 0], ph: 5.5 }
            ];
            for (const l of limbs) bark.addTube(l.p, l.r, 6, { color: bCol, topColor: bTop, bw0: 0, bw1: 0.85, phase: l.ph });
            const pal = { inner: 0x235737, mid: 0x3d8443, outer: 0x529c4b, top: 0x72ad50, y0: 2.3, y1: 6.3 };
            const pads = [
                { x: 1.65, y: 3.55, z: 1.02, rx: 1.25, ry: 0.92, rz: 1.20, n: 14, bp: 0.5 },
                { x: -1.58, y: 3.65, z: 1.08, rx: 1.22, ry: 0.90, rz: 1.18, n: 14, bp: 1.8 },
                { x: 1.05, y: 3.72, z: -1.55, rx: 1.24, ry: 0.92, rz: 1.18, n: 13, bp: 3.1 },
                { x: -1.38, y: 3.85, z: -1.26, rx: 1.20, ry: 0.88, rz: 1.15, n: 13, bp: 4.3 },
                { x: 1.72, y: 4.05, z: -0.32, rx: 1.08, ry: 0.82, rz: 1.05, n: 11, bp: 1.2 },
                { x: 0.76, y: 4.95, z: 0.58, rx: 1.22, ry: 0.92, rz: 1.18, n: 14, bp: 5.5 },
                { x: -0.82, y: 4.88, z: -0.22, rx: 1.18, ry: 0.90, rz: 1.15, n: 12, bp: 2.6 },
                { x: -0.05, y: 5.42, z: -0.12, rx: 1.26, ry: 0.88, rz: 1.22, n: 13, bp: 3.9 }
            ];
            for (const c of pads) { c.shape = 0.0; c.cardScale = 1.04; crown.addCluster(c, pal, rng); }
        },

        // 2. 台灣欒樹：開張傘冠、明亮黃綠、秋天頂端帶淡紅褐蒴果色（高約 5.9m）
        koelreuteria(bark, crown, rng) {
            const bCol = 0x776556, bTop = 0x645548;
            bark.addTube([[0, -0.06, 0], [-0.06, 0.90, 0.04], [-0.09, 1.95, 0.06], [0.02, 3.05, -0.04], [0.08, 4.10, -0.08]], [0.23, 0.18, 0.15, 0.09, 0], 7, { color: bCol, topColor: bTop, flute: 0.06, bw1: 0.20, phase: 1.1 });
            const limbs = [
                { p: [[-0.08, 1.85, 0.05], [0.92, 2.58, 0.65], [1.85, 3.45, 1.18]], r: [0.11, 0.068, 0], ph: 0.7 },
                { p: [[-0.08, 1.92, 0.05], [-0.95, 2.65, 0.58], [-1.82, 3.52, 1.05]], r: [0.11, 0.068, 0], ph: 2.0 },
                { p: [[-0.06, 2.02, 0.04], [0.75, 2.82, -0.82], [1.52, 3.68, -1.55]], r: [0.105, 0.065, 0], ph: 3.3 },
                { p: [[-0.04, 2.10, 0.02], [-0.82, 2.90, -0.78], [-1.58, 3.78, -1.42]], r: [0.105, 0.062, 0], ph: 4.5 },
                { p: [[0.01, 2.85, -0.03], [0.25, 3.92, 0.22], [0.45, 4.88, 0.38]], r: [0.085, 0.050, 0], ph: 5.7 }
            ];
            for (const l of limbs) bark.addTube(l.p, l.r, 6, { color: bCol, topColor: bTop, bw0: 0, bw1: 0.90, phase: l.ph });
            const pal = { inner: 0x37723f, mid: 0x61a24a, outer: 0x7bb451, top: 0x8fc356, autumn: 0xa26945, autumnY: 0.68, autumnRate: 0.44, y0: 2.4, y1: 5.9 };
            const pads = [
                { x: 1.78, y: 3.55, z: 1.12, rx: 1.18, ry: 0.80, rz: 1.12, n: 15, bp: 0.7 },
                { x: -1.75, y: 3.62, z: 1.02, rx: 1.16, ry: 0.80, rz: 1.12, n: 15, bp: 2.0 },
                { x: 1.45, y: 3.75, z: -1.48, rx: 1.16, ry: 0.82, rz: 1.10, n: 14, bp: 3.3 },
                { x: -1.50, y: 3.85, z: -1.36, rx: 1.15, ry: 0.80, rz: 1.10, n: 14, bp: 4.5 },
                { x: 0.62, y: 4.85, z: 0.48, rx: 1.22, ry: 0.82, rz: 1.16, n: 15, bp: 5.7 },
                { x: -0.78, y: 4.78, z: 0.25, rx: 1.15, ry: 0.78, rz: 1.10, n: 14, bp: 1.4 },
                { x: 0.05, y: 5.05, z: -0.68, rx: 1.18, ry: 0.80, rz: 1.14, n: 15, bp: 3.9 }
            ];
            for (const c of pads) { c.shape = 0.8; c.cardScale = 1.06; crown.addCluster(c, pal, rng); }
        },

        // 3. 楓香：高瘦卵形、通直微彎主幹、五裂星形掌狀葉（高約 7.4m）
        liquidambar(bark, crown, rng) {
            const bCol = 0x5d4d41, bTop = 0x4f4137;
            bark.addTube([[0, -0.06, 0], [0.03, 1.55, -0.02], [-0.04, 3.35, 0.03], [0.02, 5.10, 0.01], [0, 6.65, 0]], [0.24, 0.18, 0.13, 0.075, 0], 7, { color: bCol, topColor: bTop, flute: 0.08, bw1: 0.28, phase: 0.9 });
            const limbs = [
                { p: [[0.02, 2.05, -0.01], [0.58, 2.65, 0.42], [1.08, 3.18, 0.78]], r: [0.095, 0.055, 0], ph: 0.6 },
                { p: [[-0.01, 2.55, 0.01], [-0.62, 3.22, 0.35], [-1.15, 3.82, 0.62]], r: [0.092, 0.055, 0], ph: 1.9 },
                { p: [[-0.03, 3.15, 0.02], [0.48, 3.85, -0.58], [0.92, 4.48, -1.08]], r: [0.085, 0.050, 0], ph: 3.2 },
                { p: [[-0.02, 3.85, 0.02], [-0.52, 4.55, -0.48], [-0.95, 5.15, -0.88]], r: [0.078, 0.045, 0], ph: 4.5 },
                { p: [[0.01, 4.65, 0.01], [0.38, 5.38, 0.32], [0.68, 6.02, 0.56]], r: [0.068, 0.038, 0], ph: 5.6 }
            ];
            for (const l of limbs) bark.addTube(l.p, l.r, 6, { color: bCol, topColor: bTop, bw0: 0.05, bw1: 0.88, phase: l.ph });
            const pal = { inner: 0x2a663f, mid: 0x4c9449, outer: 0x67a84e, top: 0x8cb850, autumn: 0x9aa648, autumnY: 0.74, autumnRate: 0.30, y0: 2.3, y1: 7.4 };
            const pads = [
                { x: 0.98, y: 3.20, z: 0.72, rx: 0.98, ry: 0.85, rz: 0.95, n: 14, bp: 0.6 },
                { x: -1.05, y: 3.82, z: 0.56, rx: 1.05, ry: 0.92, rz: 1.02, n: 15, bp: 1.9 },
                { x: 0.85, y: 4.45, z: -0.98, rx: 1.05, ry: 0.92, rz: 1.02, n: 15, bp: 3.2 },
                { x: -0.85, y: 5.12, z: -0.78, rx: 0.96, ry: 0.88, rz: 0.94, n: 14, bp: 4.5 },
                { x: 0.62, y: 5.55, z: 0.48, rx: 0.92, ry: 0.86, rz: 0.90, n: 14, bp: 5.6 },
                { x: -0.35, y: 6.15, z: 0.25, rx: 0.82, ry: 0.84, rz: 0.80, n: 14, bp: 2.5 },
                { x: 0.04, y: 6.72, z: -0.06, rx: 0.68, ry: 0.78, rz: 0.68, n: 14, bp: 1.2 }
            ];
            for (const c of pads) { c.shape = 1.5; c.cardScale = 1.05; crown.addCluster(c, pal, rng); }
        },

        // 4. 光蠟樹：輕盈疏葉、淺灰白樹幹、修長高分枝（高約 6.2m）
        ash(bark, crown, rng) {
            const bCol = 0xa79e8f, bTop = 0x91887a;
            bark.addTube([[0, -0.06, 0], [0.04, 1.25, -0.03], [0.09, 2.45, -0.05], [0.02, 3.65, 0.03], [-0.05, 4.85, 0.08]], [0.20, 0.16, 0.125, 0.075, 0], 7, { color: bCol, topColor: bTop, flute: 0.05, bw1: 0.24, phase: 1.5 });
            const limbs = [
                { p: [[0.08, 2.15, -0.04], [0.62, 2.95, 0.45], [1.15, 3.65, 0.85], [1.48, 4.18, 1.10]], r: [0.095, 0.065, 0.038, 0], ph: 0.8 },
                { p: [[0.08, 2.35, -0.04], [-0.68, 3.22, 0.52], [-1.28, 4.05, 0.96]], r: [0.092, 0.055, 0], ph: 2.3 },
                { p: [[0.06, 2.65, -0.02], [0.58, 3.55, -0.68], [1.12, 4.38, -1.25]], r: [0.085, 0.050, 0], ph: 3.8 },
                { p: [[0.02, 3.15, 0.01], [-0.55, 4.08, -0.62], [-1.02, 4.92, -1.08]], r: [0.078, 0.045, 0], ph: 5.1 }
            ];
            for (const l of limbs) bark.addTube(l.p, l.r, 6, { color: bCol, topColor: bTop, bw0: 0.04, bw1: 0.92, phase: l.ph });
            const pal = { inner: 0x397847, mid: 0x5aa152, outer: 0x75b457, top: 0x90c65f, y0: 2.8, y1: 6.2 };
            const pads = [
                { x: 1.42, y: 4.12, z: 1.04, rx: 0.98, ry: 0.74, rz: 0.94, n: 14, bp: 0.8 },
                { x: -1.25, y: 4.08, z: 0.92, rx: 0.96, ry: 0.74, rz: 0.92, n: 14, bp: 2.3 },
                { x: 1.08, y: 4.42, z: -1.18, rx: 0.95, ry: 0.72, rz: 0.92, n: 13, bp: 3.8 },
                { x: -0.98, y: 4.92, z: -1.02, rx: 0.92, ry: 0.72, rz: 0.90, n: 13, bp: 5.1 },
                { x: 0.35, y: 5.25, z: 0.22, rx: 0.94, ry: 0.72, rz: 0.90, n: 14, bp: 1.6 },
                { x: -0.18, y: 5.58, z: -0.12, rx: 0.88, ry: 0.68, rz: 0.86, n: 14, bp: 4.4 }
            ];
            for (const c of pads) { c.shape = 1.0; c.cardScale = 0.98; crown.addCluster(c, pal, rng); }
        },

        // 5. 落羽松：窄錐形、細羽葉、基部明顯膨大板根（高約 7.7m）
        bald(bark, crown, rng) {
            const bCol = 0x6e4f3e, bTop = 0x593f31;
            bark.addTube([[0, -0.06, 0], [0, 0.44, 0], [0.01, 1.25, 0], [-0.01, 4.20, 0.01], [0, 7.15, 0]], [0.38, 0.24, 0.16, 0.095, 0], 8, { color: bCol, topColor: bTop, flute: 0.19, fluteFreq: 4, bw1: 0.30, phase: 0.3 });
            const limbs = [
                { p: [[0, 1.85, 0], [0.58, 2.02, 0.38], [1.12, 2.12, 0.72]], r: [0.075, 0.042, 0], ph: 0.5 },
                { p: [[0, 2.65, 0], [-0.56, 2.82, 0.42], [-1.05, 2.95, 0.76]], r: [0.070, 0.040, 0], ph: 1.8 },
                { p: [[0, 3.45, 0], [0.42, 3.65, -0.52], [0.82, 3.78, -0.96]], r: [0.065, 0.036, 0], ph: 3.0 },
                { p: [[0, 4.35, 0], [-0.45, 4.55, -0.40], [-0.82, 4.68, -0.72]], r: [0.058, 0.032, 0], ph: 4.3 },
                { p: [[0, 5.25, 0], [0.32, 5.48, 0.28], [0.58, 5.62, 0.48]], r: [0.048, 0.026, 0], ph: 5.5 }
            ];
            for (const l of limbs) bark.addTube(l.p, l.r, 6, { color: bCol, topColor: bTop, bw0: 0.05, bw1: 0.88, phase: l.ph });
            const pal = { inner: 0x31693f, mid: 0x589c4d, outer: 0x74ad51, top: 0x8fb955, autumn: 0x9c864a, autumnY: 0.62, autumnRate: 0.22, y0: 1.6, y1: 7.7 };
            const pads = [
                { x: 0.68, y: 2.15, z: 0.45, rx: 0.92, ry: 0.62, rz: 0.90, n: 13, bp: 0.5 },
                { x: -0.65, y: 2.55, z: -0.35, rx: 0.90, ry: 0.62, rz: 0.88, n: 13, bp: 1.4 },
                { x: -0.58, y: 3.05, z: 0.52, rx: 0.86, ry: 0.62, rz: 0.84, n: 13, bp: 1.8 },
                { x: 0.48, y: 3.78, z: -0.58, rx: 0.82, ry: 0.62, rz: 0.80, n: 13, bp: 3.0 },
                { x: -0.45, y: 4.62, z: -0.42, rx: 0.74, ry: 0.60, rz: 0.72, n: 12, bp: 4.3 },
                { x: 0.35, y: 5.42, z: 0.32, rx: 0.66, ry: 0.58, rz: 0.64, n: 12, bp: 5.5 },
                { x: -0.18, y: 6.22, z: 0.14, rx: 0.54, ry: 0.58, rz: 0.52, n: 12, bp: 2.4 },
                { x: 0.0, y: 7.05, z: 0.0, rx: 0.40, ry: 0.68, rz: 0.40, n: 12, bp: 0.9 }
            ];
            for (const c of pads) { c.shape = 2.0; c.droop = 0.22; c.cardScale = 1.08; crown.addCluster(c, pal, rng); }
        },

        // 6. 流蘇：矮多幹、細密傘頂、頂端嫩黃綠帶淺米綠新梢感（高約 4.3m）
        fringe(bark, crown, rng) {
            const bCol = 0x847667, bTop = 0x6f6255;
            const stems = [
                { p: [[0.06, -0.06, 0.04], [0.35, 0.82, 0.28], [0.85, 1.82, 0.62], [1.28, 2.68, 0.92]], r: [0.14, 0.105, 0.072, 0], ph: 0.4 },
                { p: [[-0.06, -0.06, 0.05], [-0.38, 0.85, 0.32], [-0.90, 1.88, 0.68], [-1.32, 2.75, 0.96]], r: [0.135, 0.10, 0.068, 0], ph: 1.9 },
                { p: [[0.04, -0.06, -0.06], [0.32, 0.88, -0.36], [0.76, 1.95, -0.82], [1.12, 2.85, -1.18]], r: [0.13, 0.098, 0.065, 0], ph: 3.4 },
                { p: [[-0.05, -0.06, -0.05], [-0.30, 0.92, -0.32], [-0.72, 2.02, -0.74], [-1.05, 2.92, -1.06]], r: [0.13, 0.095, 0.065, 0], ph: 4.9 }
            ];
            for (const s of stems) bark.addTube(s.p, s.r, 6, { color: bCol, topColor: bTop, bw0: 0, bw1: 0.78, phase: s.ph });
            const pal = { inner: 0x296841, mid: 0x49934b, outer: 0x67ab54, top: 0x90c46a, y0: 1.7, y1: 4.3 };
            const pads = [
                { x: 1.25, y: 2.72, z: 0.88, rx: 1.02, ry: 0.72, rz: 0.98, n: 16, bp: 0.4 },
                { x: -1.28, y: 2.78, z: 0.92, rx: 1.00, ry: 0.72, rz: 0.96, n: 16, bp: 1.9 },
                { x: 1.08, y: 2.88, z: -1.12, rx: 0.98, ry: 0.72, rz: 0.95, n: 15, bp: 3.4 },
                { x: -1.02, y: 2.94, z: -1.02, rx: 0.98, ry: 0.72, rz: 0.94, n: 15, bp: 4.9 },
                { x: 0.58, y: 3.48, z: 0.08, rx: 1.05, ry: 0.74, rz: 1.00, n: 16, bp: 1.1 },
                { x: -0.58, y: 3.52, z: -0.05, rx: 1.04, ry: 0.74, rz: 0.98, n: 16, bp: 2.7 },
                { x: 0.0, y: 3.72, z: 0.02, rx: 1.08, ry: 0.68, rz: 1.04, n: 16, bp: 4.1 }
            ];
            for (const c of pads) { c.shape = 0.35; c.cardScale = 1.02; crown.addCluster(c, pal, rng); }
        },

        // 7. 柳杉：深綠層狀尖錐、筆直紅褐樹幹、水平微垂輪生枝（高約 7.9m）
        cedar(bark, crown, rng) {
            const bCol = 0x614537, bTop = 0x4f382c;
            bark.addTube([[0, -0.06, 0], [0.01, 2.20, 0], [-0.01, 4.90, 0], [0, 7.55, 0]], [0.25, 0.165, 0.092, 0], 7, { color: bCol, topColor: bTop, flute: 0.10, bw1: 0.28, phase: 0.2 });
            const limbs = [
                { p: [[0, 1.95, 0], [0.68, 1.82, 0.45], [1.28, 1.92, 0.85]], r: [0.078, 0.045, 0], ph: 0.4 },
                { p: [[0, 2.15, 0], [-0.65, 2.02, 0.48], [-1.22, 2.10, 0.88]], r: [0.076, 0.044, 0], ph: 1.5 },
                { p: [[0, 3.25, 0], [0.48, 3.14, -0.58], [0.96, 3.22, -1.08]], r: [0.068, 0.038, 0], ph: 2.6 },
                { p: [[0, 3.55, 0], [-0.55, 3.44, -0.45], [-1.02, 3.52, -0.82]], r: [0.065, 0.036, 0], ph: 3.7 },
                { p: [[0, 4.75, 0], [0.45, 4.66, 0.35], [0.82, 4.74, 0.62]], r: [0.055, 0.030, 0], ph: 4.8 },
                { p: [[0, 5.85, 0], [-0.34, 5.78, 0.26], [-0.60, 5.86, 0.45]], r: [0.045, 0.024, 0], ph: 5.8 }
            ];
            for (const l of limbs) bark.addTube(l.p, l.r, 6, { color: bCol, topColor: bTop, bw0: 0.05, bw1: 0.86, phase: l.ph });
            const pal = { inner: 0x1a4730, mid: 0x2c6b45, outer: 0x3e8349, top: 0x569a4f, y0: 1.5, y1: 7.9 };
            // 壓扁各層葉團高度，形成柳杉鮮明的深綠水平層狀輪廓與尖錐頂
            const pads = [
                { x: 0.72, y: 2.02, z: 0.48, rx: 1.05, ry: 0.48, rz: 1.02, n: 14, bp: 0.4 },
                { x: -0.68, y: 2.15, z: 0.50, rx: 1.02, ry: 0.48, rz: 1.00, n: 13, bp: 1.5 },
                { x: 0.08, y: 2.10, z: -0.78, rx: 1.02, ry: 0.48, rz: 1.00, n: 13, bp: 2.1 },
                { x: 0.52, y: 3.32, z: -0.58, rx: 0.96, ry: 0.46, rz: 0.94, n: 13, bp: 2.6 },
                { x: -0.55, y: 3.55, z: -0.35, rx: 0.94, ry: 0.46, rz: 0.92, n: 13, bp: 3.7 },
                { x: 0.36, y: 4.78, z: 0.28, rx: 0.84, ry: 0.46, rz: 0.82, n: 12, bp: 4.8 },
                { x: -0.22, y: 5.88, z: 0.16, rx: 0.66, ry: 0.48, rz: 0.64, n: 12, bp: 5.8 },
                { x: 0.0, y: 7.05, z: 0.0, rx: 0.42, ry: 0.82, rz: 0.42, n: 12, bp: 1.0 }
            ];
            for (const c of pads) { c.shape = 2.5; c.droop = 0.24; c.cardScale = 1.06; crown.addCluster(c, pal, rng); }
        },

        // 8. 灌木：自然高低錯落的多團矮灌叢（高約 1.05m，非圓球）
        shrub(bark, crown, rng) {
            const bCol = 0x6d5a4a, bTop = 0x5c4b3d;
            const twigs = [
                { p: [[0.03, -0.04, 0.02], [0.22, 0.22, 0.15], [0.44, 0.48, 0.28]], r: [0.046, 0.028, 0], ph: 0.6 },
                { p: [[-0.03, -0.04, 0.03], [-0.24, 0.24, 0.16], [-0.46, 0.52, 0.30]], r: [0.044, 0.026, 0], ph: 2.1 },
                { p: [[0.02, -0.04, -0.03], [0.18, 0.25, -0.22], [0.36, 0.54, -0.42]], r: [0.042, 0.025, 0], ph: 3.6 },
                { p: [[-0.02, -0.04, -0.02], [-0.20, 0.22, -0.18], [-0.38, 0.46, -0.35]], r: [0.042, 0.025, 0], ph: 5.0 }
            ];
            for (const t of twigs) bark.addTube(t.p, t.r, 6, { color: bCol, topColor: bTop, bw0: 0, bw1: 0.55, phase: t.ph });
            const pal = { inner: 0x245a37, mid: 0x3f8444, outer: 0x589e4d, top: 0x76b453, y0: 0.08, y1: 1.05 };
            const pads = [
                { x: 0.38, y: 0.48, z: 0.24, rx: 0.44, ry: 0.34, rz: 0.42, n: 13, bp: 0.6, bw: 0.55 },
                { x: -0.40, y: 0.52, z: 0.26, rx: 0.45, ry: 0.36, rz: 0.42, n: 13, bp: 2.1, bw: 0.55 },
                { x: 0.30, y: 0.55, z: -0.34, rx: 0.42, ry: 0.35, rz: 0.40, n: 13, bp: 3.6, bw: 0.55 },
                { x: -0.32, y: 0.46, z: -0.28, rx: 0.42, ry: 0.32, rz: 0.40, n: 13, bp: 5.0, bw: 0.55 },
                { x: -0.02, y: 0.68, z: 0.02, rx: 0.46, ry: 0.36, rz: 0.44, n: 14, bp: 1.3, bw: 0.65 }
            ];
            for (const c of pads) { c.shape = 0.35; c.cardScale = 1.08; crown.addCluster(c, pal, rng); }
        },

        // 9. 芒草叢：外拱翠綠草葉叢＋細長花穗莖稈與柔和米褐羽狀芒穗（高約 1.55m）
        grass(bark, crown, rng, T) {
            const cStem = 0x8d8765, cStemTop = 0xb5ab88;
            const vFwd = new T.Vector3(), vUp = new T.Vector3(), pBase = new T.Vector3();
            const cA = new T.Color(), cB = new T.Color();

            // 5 支微拱花穗莖稈，頂端直接銜接同相位的 3 片羽狀芒穗卡片
            for (let k = 0; k < 5; k++) {
                const ang = (k / 5) * TAU + 0.35 + (rng() - 0.5) * 0.35;
                const cs = Math.cos(ang), sn = Math.sin(ang);
                const arch = 0.18 + 0.12 * rng();
                const topH = 1.16 + 0.24 * rng();
                const ph = k * 1.25 + 0.4;
                const tipX = cs * arch, tipZ = sn * arch;
                bark.addTube(
                    [[cs * 0.04, -0.03, sn * 0.04], [cs * arch * 0.48, topH * 0.52, sn * arch * 0.48], [tipX, topH, tipZ]],
                    [0.018, 0.010, 0],
                    6,
                    { color: cStem, topColor: cStemTop, bw0: 0, bw1: 1.25, phase: ph }
                );
                for (let m = 0; m < 3; m++) {
                    const pAng = ang + (m - 1) * 0.95 + (rng() - 0.5) * 0.25;
                    pBase.set(tipX, topH - 0.01, tipZ);
                    vFwd.set(Math.cos(pAng) * 0.34, 0.94, Math.sin(pAng) * 0.34).normalize();
                    vUp.set(Math.cos(pAng) * 0.55, 0.72, Math.sin(pAng) * 0.55).normalize();
                    cA.setHex(0xb8ac8e).multiplyScalar(0.92 + 0.12 * rng());
                    cB.setHex(0xdad1ba).multiplyScalar(0.94 + 0.10 * rng());
                    crown.addCard(
                        pBase, vFwd, vUp, 0.30 + 0.06 * rng(), 0.44 + 0.10 * rng(), 0.05, 0.08, vUp,
                        [cA, cB],
                        { bw: 1.25, bp: ph, fw: 0.75, lp: rng() * TAU },
                        { shape: 3.5, seed: rng() }
                    );
                }
            }

            // 49 片三層噴泉狀外拱修長芒草葉
            for (let i = 0; i < 49; i++) {
                const ring = i < 13 ? 0 : (i < 30 ? 1 : 2);
                const ang = i * 2.39996323 + (rng() - 0.5) * 0.22;
                const cs = Math.cos(ang), sn = Math.sin(ang);
                const r0 = (0.04 + ring * 0.085) * (0.85 + 0.35 * rng());
                const tilt = ring === 0 ? 0.36 : (ring === 1 ? 0.68 : 0.98);
                pBase.set(cs * r0, 0.01 + ring * 0.015, sn * r0);
                vFwd.set(cs * tilt, 1.0 - ring * 0.16, sn * tilt).normalize();
                vUp.set(cs * 0.52, 0.85, sn * 0.52).normalize();

                const shade = 0.88 + 0.20 * rng();
                cA.setHex(ring === 2 ? 0x356e3b : 0x3e7c42).multiplyScalar(shade * 0.82);
                cB.setHex(ring === 0 ? 0x88c25a : 0x76b554).multiplyScalar(shade);

                const w = 0.42 + 0.12 * rng();
                const len = (ring === 0 ? 0.96 : (ring === 1 ? 0.88 : 0.78)) * (0.90 + 0.22 * rng());
                const ph = (ang % TAU);
                crown.addCard(
                    pBase, vFwd, vUp, w, len, w * 0.16, len * (0.16 + ring * 0.11), vUp,
                    [cA, cB],
                    { bw: 0.75 + ring * 0.18, bp: ph, fw: 0.95, lp: rng() * TAU },
                    { shape: 3.0, seed: rng() }
                );
            }
        }
    };

    const ORDER = ['camphor', 'koelreuteria', 'liquidambar', 'ash', 'bald', 'fringe', 'cedar', 'shrub', 'grass'];
    const SEEDS = {
        camphor: 10501, koelreuteria: 10502, liquidambar: 10503,
        ash: 10504, bald: 10505, fringe: 10506,
        cedar: 10507, shrub: 10508, grass: 10509
    };

    function getSpeciesGeos(T, keys) {
        let map = geoBank.get(T);
        if (!map) { map = {}; geoBank.set(T, map); }
        for (const key of keys) {
            if (map[key]) continue;
            const bark = createBarkCollector(T);
            const crown = createCrownCollector(T);
            SPECIES[key](bark, crown, makeRng(SEEDS[key]), T);
            map[key] = { trunk: bark.build(), crown: crown.build() };
        }
        return map;
    }

    window.Trees105 = function (T, k, spots, opt) {
        const THREE_REF = T || window.THREE;
        const o = opt || {};
        const group = new THREE_REF.Group();
        group.name = o.name || '園區樹木';
        if (!spots) return group;

        const wind = (k && k.wind) || (window.Kit105 && window.Kit105.wind) || { time: { value: 0 }, power: { value: 0 } };
        const mats = getMaterials(THREE_REF, wind);
        const keys = ORDER.filter(key => Array.isArray(spots[key]) && spots[key].length);
        const geos = getSpeciesGeos(THREE_REF, keys);
        const dummy = new THREE_REF.Object3D();
        const cast = o.castShadow !== false;
        const receive = o.receiveShadow !== false;
        let totalTrees = 0, totalTris = 0;

        for (let i = 0; i < ORDER.length; i++) {
            const key = ORDER[i];
            const list = spots[key];
            if (!Array.isArray(list) || list.length === 0) continue;

            const n = list.length;
            const pair = geos[key];
            const trunkMesh = new THREE_REF.InstancedMesh(pair.trunk, mats.barkMat, n);
            const crownMesh = new THREE_REF.InstancedMesh(pair.crown, mats.leafMat, n);

            trunkMesh.name = 'tree-trunk-' + key;
            crownMesh.name = 'tree-crown-' + key;
            trunkMesh.castShadow = cast;
            trunkMesh.receiveShadow = receive;
            trunkMesh.customDepthMaterial = mats.barkDepthMat;
            crownMesh.castShadow = cast;
            crownMesh.receiveShadow = receive;
            crownMesh.customDepthMaterial = mats.leafDepthMat;

            for (let j = 0; j < n; j++) {
                const s = list[j];
                dummy.position.set(s[0] || 0, s[1] || 0, s[2] || 0);
                dummy.rotation.set(0, s[3] || 0, 0);
                dummy.scale.setScalar(s[4] === undefined ? 1 : s[4]);
                dummy.updateMatrix();
                trunkMesh.setMatrixAt(j, dummy.matrix);
                crownMesh.setMatrixAt(j, dummy.matrix);
            }

            trunkMesh.instanceMatrix.needsUpdate = true;
            crownMesh.instanceMatrix.needsUpdate = true;
            trunkMesh.computeBoundingBox();
            trunkMesh.computeBoundingSphere();
            crownMesh.computeBoundingBox();
            crownMesh.computeBoundingSphere();
            if (trunkMesh.boundingSphere) trunkMesh.boundingSphere.radius += 1.5;
            if (crownMesh.boundingSphere) crownMesh.boundingSphere.radius += 1.5;

            group.add(trunkMesh, crownMesh);
            totalTrees += n;
            totalTris += n * ((pair.trunk.index.count + pair.crown.index.count) / 3);
        }

        group.userData.treeCount = totalTrees;
        group.userData.triangles = totalTris;
        return group;
    };
})();
