/* 105 現代深灰石材溢流噴水池：外圈平緣坐台、360 度薄水溢流、漣漪與水深著色器水面、拋物線水滴粒子與夜間池底柔白光。 */
(function () {
    'use strict';

    const SEG = 72;       // 圓周分段（兼顧圓順與低面數）
    const N_ARC = 16;     // 外圈往內拋物線噴泉支數

    function lathe(T, pts, seg) {
        const v = pts.map(p => new T.Vector2(p[0], p[1]));
        const g = new T.LatheGeometry(v, seg);
        g.computeVertexNormals();
        return g;
    }

    // 確定性雜訊種子（固定粒子分布，不閃動）
    function makeRng(seed0) {
        let s = seed0 >>> 0;
        return function () {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    window.Fountain105 = function (T, out, opt) {
        const cfg = opt || {};
        const cx = cfg.x !== undefined ? cfg.x : 0;
        const cz = cfg.z !== undefined ? cfg.z : 40;
        const dy = cfg.y !== undefined ? cfg.y : 0;

        const group = new T.Group();
        group.name = cfg.name || '現代噴水池';
        group.position.set(cx, dy, cz);

        /* ---------- 1. 深灰石材池體（外徑維持 7.26m，外圈寬平緣可坐，內圈溢流收水溝與深淺池底） ---------- */
        const sb = out.builder('噴水池石材');

        // 外圈乾式深灰花崗石坐台（頂面 Y=0.46、寬 76cm 可坐，底部內退形成懸挑陰影腳位）
        sb.geo('dark', lathe(T, [
            [7.04, 0.140],
            [7.24, 0.146],
            [7.26, 0.166],
            [7.26, 0.306],
            [7.24, 0.460],
            [6.48, 0.460],
            [6.46, 0.442],
            [6.46, 0.282]
        ], SEG));

        // 濕式深炭黑石材：貼地退縮底座（起於 Y=0.022 避開 Y=0.02 廣場鋪面）、收水溝、溢流堰牆、淺灘與中央深池底
        sb.geo('matte', lathe(T, [
            [7.04, 0.022],
            [7.04, 0.142],
            [6.465, 0.282],
            [6.082, 0.280],
            [6.080, 0.428],
            [6.065, 0.436],
            [6.020, 0.436],
            [5.900, 0.372],
            [4.520, 0.365],
            [4.120, 0.345],
            [3.620, 0.175],
            [1.460, 0.170],
            [1.260, 0.315],
            [0.500, 0.320],
            [0.430, 0.395],
            [0.000, 0.395]
        ], SEG));

        // 沉水極簡不鏽鋼平齊噴頭（無外露高管，全部低於水面 Y=0.442）
        sb.geo('steel', lathe(T, [
            [0.36, 0.395],
            [0.36, 0.414],
            [0.14, 0.418],
            [0.00, 0.418]
        ], 24));
        for (let i = 0; i < N_ARC; i++) {
            const a = (i / N_ARC) * Math.PI * 2;
            sb.cyl('steel', 4.30 * Math.cos(a), 0.354, 4.30 * Math.sin(a), 0.048, 0.056, 0.036, 10);
        }

        const stoneGroup = sb.done();
        group.add(stoneGroup);

        /* ---------- 2. 共用 Uniform（update 僅更新這些數值，零物件配置） ---------- */
        const initSky = (out && out.river && out.river.sky && out.river.sky.value)
            ? out.river.sky.value.clone()
            : new T.Color(0xb9ddf0);
        const uniforms = {
            uTime: { value: 0 },
            uNight: { value: 0 },
            uSky: { value: initSky },
            uScale: { value: 450 }
        };

        /* ---------- 3. 水面與 360 度邊緣薄水溢流（單一 ShaderMaterial 網格） ---------- */
        const waterProfile = [
            [6.448, 0.308],
            [6.260, 0.308],
            [6.102, 0.308], // 收水溝水面
            [6.098, 0.365],
            [6.096, 0.422], // 薄水垂直溢流幕（距石堰牆 r=6.08 外 1.6cm，絕不閃爍）
            [6.088, 0.438],
            [6.060, 0.442]  // 圓弧溢流堰唇
        ];
        // 主水面分成 10 圈同心環，讓頂點微浪與落水起伏平滑自然
        const rings = [5.65, 5.05, 4.35, 3.65, 2.95, 2.25, 1.60, 1.05, 0.52, 0.0];
        for (let i = 0; i < rings.length; i++) waterProfile.push([rings[i], 0.442]);

        const waterGeo = lathe(T, waterProfile, SEG);
        const waterMat = new T.ShaderMaterial({
            uniforms: uniforms,
            transparent: true,
            depthWrite: true,
            side: T.FrontSide,
            vertexShader: `
                uniform float uTime;
                varying vec3 vLocal;
                varying vec3 vWorld;

                void main() {
                    vec3 p = position;
                    float r = length(p.xz);
                    // 主水面（不含邊緣溢流唇與收水溝）做細微起伏
                    if (p.y > 0.435 && r < 5.95) {
                        float edgeFade = smoothstep(5.95, 5.10, r);
                        float pulseA = 0.86 + 0.10 * sin(uTime * 0.41 - 0.6) + 0.04 * sin(uTime * 0.89 + 2.1);
                        float rLand = 4.30 - 2.72 * (0.88 + 0.12 * pulseA);
                        float w0 = sin(r * 11.0 - uTime * 6.2) * exp(-r * 0.35) * 0.008;
                        float w1 = sin(abs(r - rLand) * 14.0 - uTime * 7.5) * exp(-abs(r - rLand) * 0.9) * 0.005;
                        float swell = sin(p.x * 1.9 + uTime * 1.7) * cos(p.z * 2.1 - uTime * 1.4) * 0.003;
                        float boil = exp(-r * r * 5.5) * (0.014 + 0.005 * sin(uTime * 9.0));
                        p.y += (w0 + w1 + swell + boil) * edgeFade;
                    }
                    vLocal = p;
                    vec4 wp = modelMatrix * vec4(p, 1.0);
                    vWorld = wp.xyz;
                    gl_Position = projectionMatrix * viewMatrix * wp;
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform float uNight;
                uniform vec3 uSky;
                varying vec3 vLocal;
                varying vec3 vWorld;

                float hash2(vec2 p) {
                    p = fract(p * vec2(0.1031, 0.11369));
                    p += dot(p, p.yx + 33.33);
                    return fract((p.x + p.y) * p.x);
                }
                float vnoise(vec2 p) {
                    vec2 i = floor(p), f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(
                        mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
                        mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
                        f.y
                    );
                }

                void main() {
                    vec2 xz = vLocal.xz;
                    float r = length(xz);
                    float ang = atan(xz.y, xz.x);
                    vec3 V = normalize(cameraPosition - vWorld);

                    // 垂直溢流薄水幕（Y 介於 0.312～0.437 且位於堰口外緣）
                    if (r > 6.084 && vLocal.y > 0.312 && vLocal.y < 0.437) {
                        float fall = (0.438 - vLocal.y) / 0.128;
                        float s1 = vnoise(vec2(ang * 26.0, vLocal.y * 20.0 + uTime * 7.5));
                        float s2 = vnoise(vec2(ang * 58.0 + 4.1, vLocal.y * 34.0 + uTime * 11.0));
                        float streak = s1 * 0.6 + s2 * 0.4;
                        vec2 rDir = xz / max(r, 0.001);
                        vec3 Nw = normalize(vec3(rDir.x, 0.18 + 0.15 * (streak - 0.5), rDir.y));
                        float fresW = 0.12 + 0.78 * pow(1.0 - clamp(dot(Nw, V), 0.0, 1.0), 3.0);
                        vec3 skyCol = mix(uSky * 0.96, vec3(0.09, 0.13, 0.19), uNight * 0.85);
                        vec3 film = mix(vec3(0.11, 0.16, 0.19), skyCol, fresW);
                        // 水幕細白絲紋與底部撞擊泡沫漸層
                        float foamW = smoothstep(0.58, 0.92, streak) * 0.32 + smoothstep(0.62, 1.0, fall) * 0.38;
                        film = mix(film, vec3(0.88, 0.93, 0.96), foamW);
                        film *= mix(1.0, 0.56, uNight);
                        film += vec3(0.45, 0.50, 0.56) * uNight * 0.14 * (1.0 - fall);
                        float alphaW = clamp(0.42 + 0.24 * streak + 0.18 * fall, 0.36, 0.78);
                        gl_FragColor = vec4(film, alphaW);
                        return;
                    }

                    // 外圈溢流收水溝水面（r > 6.095，底部有溢流落水細白沫）
                    if (r > 6.095 && vLocal.y <= 0.313) {
                        float dWeir = r - 6.102;
                        float nT = vnoise(xz * 5.5 + vec2(uTime * 1.4, -uTime * 1.1));
                        float ripT = sin(dWeir * 46.0 - uTime * 9.5 + nT * 2.5) * exp(-dWeir * 5.5);
                        vec3 Nt = normalize(vec3(xz.x / r * ripT * 0.18, 1.0, xz.y / r * ripT * 0.18));
                        float fresT = 0.05 + 0.80 * pow(1.0 - clamp(dot(Nt, V), 0.0, 1.0), 4.0);
                        vec3 skyT = mix(uSky * 0.92, vec3(0.08, 0.12, 0.17), uNight * 0.85);
                        vec3 colT = mix(vec3(0.045, 0.075, 0.095), skyT, fresT * 0.65);
                        float lace = exp(-dWeir * 13.0) * (0.52 + 0.42 * nT) + smoothstep(6.41, 6.448, r) * 0.18;
                        colT = mix(colT, vec3(0.88, 0.93, 0.95) * mix(1.0, 0.55, uNight), clamp(lace, 0.0, 0.82));
                        gl_FragColor = vec4(colT, 0.86);
                        return;
                    }

                    // 主水盤：同步外圈 16 道拋物線落水點與中央水柱落水點，向外擴散真實同心漣漪
                    float pulseA = 0.86 + 0.10 * sin(uTime * 0.41 - 0.6) + 0.04 * sin(uTime * 0.89 + 2.1);
                    float rLand = 4.30 - 2.72 * (0.88 + 0.12 * pulseA);

                    vec2 grad = vec2(0.0);
                    float splashFoam = 0.0;

                    // 中央高水柱落水漣漪
                    {
                        float d0 = r + 0.001;
                        vec2 dir0 = xz / d0;
                        float env0 = exp(-d0 * 0.36) / sqrt(d0 + 0.28);
                        float dw0 = (cos(d0 * 14.0 - uTime * 6.8) * 14.0 + 0.5 * cos(d0 * 26.0 - uTime * 11.2) * 13.0) * env0;
                        grad += dir0 * dw0 * 0.011;
                        splashFoam += exp(-d0 * d0 * 3.4) * 0.72;
                    }

                    // 16 個外圈弧線落水點各自向外擴散同心波紋（解析梯度一次算完）
                    for (int i = 0; i < 16; i++) {
                        float a = float(i) * 0.39269908;
                        vec2 pHit = rLand * vec2(cos(a), sin(a));
                        vec2 df = xz - pHit;
                        float d = length(df) + 0.001;
                        float env = exp(-d * 1.42) / sqrt(d + 0.12);
                        float ph = d * 24.0 - uTime * 9.6 + float(i) * 0.7;
                        grad += (df / d) * (cos(ph) * 24.0 * env * 0.0036);
                        splashFoam += exp(-d * d * 26.0) * (0.52 + 0.25 * sin(uTime * 12.0 + float(i) * 1.9));
                    }

                    // 自然微風細波紋（雙層方向波）
                    vec2 q1 = xz * 2.15 + vec2(uTime * 0.42, -uTime * 0.31);
                    vec2 q2 = xz * 4.60 + vec2(-uTime * 0.58, uTime * 0.49);
                    float n1 = vnoise(q1), n2 = vnoise(q2);
                    float eps = 0.09;
                    vec2 windGrad = vec2(
                        (vnoise(q1 + vec2(eps, 0.0)) - n1) * 0.9 + (vnoise(q2 + vec2(eps, 0.0)) - n2) * 0.5,
                        (vnoise(q1 + vec2(0.0, eps)) - n1) * 0.9 + (vnoise(q2 + vec2(0.0, eps)) - n2) * 0.5
                    ) * 0.36;
                    grad += windGrad;

                    vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));

                    // 水深分佈：中段深池（r=1.45～4.1）明顯較深較暗，外圈溢流淺灘與中央基座較淺
                    float deepInner = smoothstep(1.15, 1.75, r);
                    float deepOuter = 1.0 - smoothstep(3.75, 4.65, r);
                    float depthFactor = clamp(0.18 + 0.82 * deepInner * deepOuter, 0.0, 1.0);

                    vec3 shallowCol = vec3(0.20, 0.33, 0.37);
                    vec3 deepCol = vec3(0.055, 0.155, 0.20);
                    vec3 baseWater = mix(shallowCol, deepCol, depthFactor);

                    // 淺水處細微池底水波折光紋
                    float caustic = smoothstep(0.45, 0.88, n1 * 0.55 + n2 * 0.45);
                    baseWater += vec3(0.035, 0.055, 0.062) * caustic * (1.0 - depthFactor * 0.65) * (1.0 - uNight * 0.7);
                    baseWater *= mix(1.0, 0.42, uNight);

                    // 夜間池底隱藏淡白光（中央基座外緣與深池外環兩道沉水柔白洗牆光，照亮池底水波）
                    float glowInner = exp(-pow((r - 1.28) / 1.35, 2.0)) * 0.85 + exp(-r * r * 0.32) * 0.35;
                    float glowOuter = exp(-pow((r - 4.08) / 1.45, 2.0)) * 0.62;
                    float poolGlow = (glowInner + glowOuter) * (0.86 + 0.24 * caustic);
                    baseWater += vec3(0.74, 0.80, 0.86) * poolGlow * uNight * 0.95;

                    // 菲涅爾反射天空色與陽光細碎亮點
                    float fres = 0.04 + 0.86 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.2);
                    vec3 daySky = mix(uSky, vec3(0.88, 0.93, 0.97), 0.28);
                    vec3 nightSky = vec3(0.075, 0.11, 0.165);
                    vec3 reflSky = mix(daySky, nightSky, uNight);
                    vec3 col = mix(baseWater, reflSky, clamp(fres, 0.0, 0.84));

                    vec3 sunDir = normalize(vec3(0.46, 0.73, 0.50));
                    vec3 H = normalize(sunDir + V);
                    float spec = pow(max(dot(N, H), 0.0), 96.0) * (1.0 - uNight * 0.88);
                    col += vec3(0.95, 0.94, 0.90) * spec * 0.48;

                    // 邊緣白沫與落水氣泡白花（中央水柱、16 處落水點、外緣溢流堰口）
                    float foamNoise = 0.55 + 0.45 * vnoise(xz * 6.5 + vec2(uTime * 0.9, -uTime * 0.7));
                    float rimFoam = smoothstep(5.94, 6.085, r) * (0.36 + 0.28 * n2);
                    float totalFoam = clamp(splashFoam * foamNoise + rimFoam, 0.0, 0.88);
                    vec3 foamCol = vec3(0.90, 0.95, 0.97) * mix(1.0, 0.58 + 0.25 * poolGlow, uNight);
                    col = mix(col, foamCol, totalFoam);

                    float alpha = clamp(mix(0.76, 0.93, depthFactor) + fres * 0.15 + totalFoam * 0.2, 0.74, 0.97);
                    gl_FragColor = vec4(col, alpha);
                }
            `
        });

        const waterMesh = new T.Mesh(waterGeo, waterMat);
        waterMesh.name = '噴水池水面';
        waterMesh.renderOrder = 1;
        group.add(waterMesh);

        /* ---------- 4. 拋物線水滴與水霧（單一 THREE.Points 在頂點著色器內走拋物線，0 三角形、1 次繪製） ---------- */
        const rnd = makeRng(10540);
        // aJet: x=類型(0 中央主柱, 1 中央副冠, 2 外圈往內弧線, 3 落水濺珠), y=方位角, z=相位 0..1, w=高度個體係數
        // aRand: x=徑向散開種子(-1..1), y=切向散開種子(-1..1), z=水滴粒徑係數(0..1)
        const N_C_MAIN = 720, N_C_CROWN = 340, N_ARC_EACH = 112, N_SPLASH = 280;
        const TOTAL = N_C_MAIN + N_C_CROWN + N_ARC * N_ARC_EACH + N_SPLASH;

        const posArr = new Float32Array(TOTAL * 3); // 固定包圍盒基準座標，實際位置於頂點著色器計算
        const jetArr = new Float32Array(TOTAL * 4);
        const rndArr = new Float32Array(TOTAL * 3);
        let ptr = 0;

        const pushDrop = (kind, angle, phase, hMul, rx, ry, sz) => {
            const i3 = ptr * 3, i4 = ptr * 4;
            posArr[i3] = Math.cos(angle) * (kind >= 2 ? 2.8 : 0.3);
            posArr[i3 + 1] = 1.5;
            posArr[i3 + 2] = Math.sin(angle) * (kind >= 2 ? 2.8 : 0.3);
            jetArr[i4] = kind;
            jetArr[i4 + 1] = angle;
            jetArr[i4 + 2] = phase;
            jetArr[i4 + 3] = hMul;
            rndArr[i3] = rx;
            rndArr[i3 + 1] = ry;
            rndArr[i3 + 2] = sz;
            ptr++;
        };

        // (A) 中央高水柱（往上細緊實、過頂點往下散開成水珠與水霧）
        for (let i = 0; i < N_C_MAIN; i++) {
            pushDrop(
                0,
                rnd() * Math.PI * 2,
                (i + rnd() * 0.85) / N_C_MAIN,
                0.86 + 0.24 * rnd(),
                Math.pow(rnd(), 0.65),
                (rnd() - 0.5) * 2,
                rnd()
            );
        }
        // (B) 中央中低層白沫水冠（讓中央水柱根部飽滿真實）
        for (let i = 0; i < N_C_CROWN; i++) {
            pushDrop(
                1,
                rnd() * Math.PI * 2,
                (i + rnd() * 0.85) / N_C_CROWN,
                0.78 + 0.34 * rnd(),
                0.15 + 0.85 * Math.pow(rnd(), 0.7),
                (rnd() - 0.5) * 2,
                rnd()
            );
        }
        // (C) 外圈 16 道往內對稱拋物線弧線（絕非透明塑膠管，由細密水束過頂點碎裂散開為水滴）
        for (let j = 0; j < N_ARC; j++) {
            const baseAng = j * (Math.PI * 2 / N_ARC);
            for (let i = 0; i < N_ARC_EACH; i++) {
                pushDrop(
                    2,
                    baseAng,
                    (i + rnd() * 0.75) / N_ARC_EACH,
                    0.965 + 0.07 * rnd(),
                    (rnd() - 0.5) * 2,
                    (rnd() - 0.5) * 2,
                    rnd()
                );
            }
        }
        // (D) 落水點與中央水柱底部的微濺水珠
        for (let i = 0; i < N_SPLASH; i++) {
            const isCenter = i < 72;
            const j = i % N_ARC;
            const ang = isCenter ? rnd() * Math.PI * 2 : j * (Math.PI * 2 / N_ARC);
            pushDrop(
                isCenter ? 3.0 : 3.5,
                ang,
                rnd(),
                0.55 + 0.75 * rnd(),
                (rnd() - 0.5) * 2,
                (rnd() - 0.5) * 2,
                rnd()
            );
        }

        const dropGeo = new T.BufferGeometry();
        dropGeo.setAttribute('position', new T.BufferAttribute(posArr, 3));
        dropGeo.setAttribute('aJet', new T.BufferAttribute(jetArr, 4));
        dropGeo.setAttribute('aRand', new T.BufferAttribute(rndArr, 3));
        dropGeo.boundingSphere = new T.Sphere(new T.Vector3(0, 1.8, 0), 7.5);

        const dropMat = new T.ShaderMaterial({
            uniforms: uniforms,
            transparent: true,
            depthWrite: false,
            depthTest: true,
            blending: T.NormalBlending,
            vertexShader: `
                uniform float uTime;
                uniform float uScale;
                attribute vec4 aJet;
                attribute vec3 aRand;

                varying float vAlpha;
                varying float vHeight;
                varying float vSeed;
                varying vec2 vDir2D;
                varying float vStretch;

                void main() {
                    float kind = aJet.x;
                    float ang = aJet.y;
                    float ph = aJet.z;
                    float hMul = aJet.w;
                    vec2 dir = vec2(cos(ang), sin(ang));
                    vec2 tang = vec2(-dir.y, dir.x);

                    // 隨時間緩慢呼吸的高度變化（與水面落水漣漪完全同步）
                    float pulseC = 0.84 + 0.11 * sin(uTime * 0.33) + 0.05 * sin(uTime * 0.79 + 1.3);
                    float pulseA = 0.86 + 0.10 * sin(uTime * 0.41 - 0.6) + 0.04 * sin(uTime * 0.89 + 2.1);

                    vec3 pos = vec3(0.0, 0.445, 0.0);
                    vec3 vel = vec3(0.0, 1.0, 0.0);
                    float dropDiam = 0.045;
                    float alpha = 0.35;

                    if (kind < 1.5) {
                        // 中央一柱高（kind=0 主高柱，kind=1 底層水冠）：往上細、過頂點往下散開
                        bool crown = kind > 0.5;
                        float rate = crown ? 0.92 : 0.64;
                        float tau = fract(uTime * rate * (0.94 + 0.12 * aRand.z) + ph);
                        float H = (crown ? 1.08 : 2.48) * pulseC * hMul;
                        float y = 0.442 + 4.0 * tau * (1.0 - tau) * H;
                        // 上升段極細緊實，下降段（tau>0.5）向外散開如水珠雨幕
                        float fan = crown
                            ? (0.045 + 0.12 * tau + 0.36 * pow(tau, 1.9))
                            : (0.018 + 0.055 * tau + 0.46 * pow(tau, 2.25));
                        float rr = fan * aRand.x;
                        pos = vec3(dir.x * rr, y, dir.y * rr);
                        float dr = (crown ? 0.65 : 0.95) * pow(max(tau, 0.05), 1.1) * aRand.x;
                        float dy = 4.0 * (1.0 - 2.0 * tau) * H;
                        vel = vec3(dir.x * dr, dy, dir.y * dr);

                        float sizeMix = mix(0.032, 0.095, aRand.z);
                        dropDiam = sizeMix * (0.78 + 0.65 * smoothstep(0.30, 0.95, tau));
                        float flowPulse = 0.80 + 0.20 * sin(tau * 24.0 - uTime * 15.0 + ph * 6.283);
                        float ends = smoothstep(0.0, 0.05, tau) * smoothstep(1.0, 0.90, tau);
                        alpha = (crown ? 0.30 : 0.34) * ends * flowPulse * mix(1.0, 0.62, smoothstep(0.45, 1.0, tau));
                    } else if (kind < 2.5) {
                        // 外圈 16 道往內拋物線弧線：出水口極細，過拋物線頂點碎裂散開成水滴
                        float rate = 0.84 * (0.97 + 0.06 * aRand.z);
                        float tau = fract(uTime * rate + ph);
                        float rLand = 4.30 - 2.72 * (0.88 + 0.12 * pulseA);
                        float H = 1.38 * pulseA * hMul;
                        // 細小水霧受空氣阻力略微偏下偏內
                        float drag = (1.0 - aRand.z) * 0.12 * pow(tau, 2.2);
                        float rNow = mix(4.30, rLand + drag, tau);
                        float y = 0.442 + 4.0 * tau * (1.0 - tau) * H - drag * 0.35;

                        // 往上細（出水端半徑僅 8mm）、往下散開（落水端散開約 16cm）
                        float spread = 0.008 + 0.018 * tau + 0.155 * pow(tau, 2.35);
                        pos = vec3(
                            dir.x * (rNow + aRand.x * spread) + tang.x * (aRand.y * spread * 0.82),
                            y + aRand.y * spread * 0.28 * tau,
                            dir.y * (rNow + aRand.x * spread) + tang.y * (aRand.y * spread * 0.82)
                        );
                        float dr = rLand - 4.30;
                        float dy = 4.0 * (1.0 - 2.0 * tau) * H;
                        vel = vec3(dir.x * dr, dy, dir.y * dr);

                        // 水滴有大有小：細水珠清晰、氣泡水霧柔和
                        dropDiam = mix(0.022, 0.068, aRand.z * aRand.z) * (0.82 + 0.50 * tau);
                        float bead = 0.76 + 0.24 * sin(tau * 34.0 - uTime * 18.0 + aRand.x * 5.0);
                        float ends = smoothstep(0.0, 0.04, tau) * smoothstep(1.0, 0.92, tau);
                        alpha = 0.38 * ends * bead * mix(1.0, 0.68, smoothstep(0.45, 1.0, tau));
                    } else {
                        // 落水點濺起的小水珠（短拋物線彈跳）
                        bool cSplash = kind < 3.25;
                        float tau = fract(uTime * (1.65 + 0.6 * aRand.z) + ph);
                        float rLand = 4.30 - 2.72 * (0.88 + 0.12 * pulseA);
                        vec2 baseXZ = cSplash ? vec2(0.0) : dir * rLand;
                        float outR = (cSplash ? 0.42 : 0.24) * tau * (0.4 + 0.6 * abs(aRand.x));
                        float bAng = aRand.y * 3.14159 + ang;
                        vec2 bDir = vec2(cos(bAng), sin(bAng));
                        float H = (cSplash ? 0.34 : 0.22) * hMul;
                        pos = vec3(
                            baseXZ.x + bDir.x * outR,
                            0.445 + 4.0 * tau * (1.0 - tau) * H,
                            baseXZ.y + bDir.y * outR
                        );
                        vel = vec3(bDir.x * 0.3, 4.0 * (1.0 - 2.0 * tau) * H, bDir.y * 0.3);
                        dropDiam = mix(0.018, 0.044, aRand.z);
                        alpha = 0.34 * (1.0 - tau) * smoothstep(0.0, 0.08, tau);
                    }

                    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mv;

                    // 將三維瞬時速度投影至螢幕平面，使高速水滴自然順著拋物線切線拉長，頂點減速變圓珠
                    vec4 clipVel = projectionMatrix * modelViewMatrix * vec4(vel, 0.0);
                    vec2 sVel = vec2(clipVel.x, -clipVel.y);
                    float sLen = length(sVel);
                    vDir2D = sLen > 0.0001 ? (sVel / sLen) : vec2(0.0, -1.0);
                    float spd = length(vel);
                    vStretch = clamp(1.0 + spd * 0.24 * (1.0 - 0.45 * aRand.z), 1.0, 2.35);

                    float dist = max(0.6, -mv.z);
                    float px = dropDiam * vStretch * projectionMatrix[1][1] * uScale / dist;
                    gl_PointSize = clamp(px, 1.4, 38.0);
                    // 極遠處微收透明度避免最小像素點閃爍
                    float farAtten = clamp(px / 1.4, 0.45, 1.0);

                    vAlpha = alpha * farAtten;
                    vHeight = pos.y - 0.442;
                    vSeed = aRand.z;
                }
            `,
            fragmentShader: `
                uniform float uNight;
                uniform vec3 uSky;
                varying float vAlpha;
                varying float vHeight;
                varying float vSeed;
                varying vec2 vDir2D;
                varying float vStretch;

                void main() {
                    // 依螢幕速度方向塑造順流橢圓水滴，消除方塊感與塑膠管感
                    vec2 p = gl_PointCoord * 2.0 - 1.0;
                    vec2 perp = vec2(-vDir2D.y, vDir2D.x);
                    float along = dot(p, vDir2D);
                    float across = dot(p, perp) * vStretch;
                    float r2 = along * along + across * across;
                    if (r2 > 1.0) discard;

                    float soft = pow(1.0 - r2, 1.45);
                    // 水珠高光與半透明水色核心
                    float rim = smoothstep(0.15, 0.78, r2) * (1.0 - r2);
                    float spec = pow(max(0.0, 1.0 - length(vec2(across, along) - vec2(-0.22, -0.28))), 3.0);

                    vec3 dayTint = mix(uSky * 0.78 + vec3(0.24), vec3(0.96, 0.98, 1.0), 0.62 + 0.25 * spec + 0.15 * rim);
                    // 夜間水柱受池底淡白光由下往上柔和照亮
                    float underLit = exp(-max(0.0, vHeight) * 0.85);
                    vec3 nightTint = mix(vec3(0.26, 0.32, 0.38), vec3(0.84, 0.89, 0.94), underLit * 0.78 + spec * 0.22);
                    vec3 col = mix(dayTint, nightTint, uNight);

                    float a = vAlpha * soft * mix(1.0, 0.72, vSeed * 0.5);
                    if (a < 0.008) discard;
                    gl_FragColor = vec4(col, a);
                }
            `
        });

        const droplets = new T.Points(dropGeo, dropMat);
        droplets.name = '噴水池水滴';
        droplets.renderOrder = 2;
        droplets.onBeforeRender = function (renderer) {
            if (renderer && renderer.domElement) {
                uniforms.uScale.value = renderer.domElement.height * 0.5;
            }
        };
        group.add(droplets);

        /* ---------- 5. 每格更新（僅修改 uniform 數值，不新增物件或改幾何） ---------- */
        let clock = 0;
        let first = true;
        function update(dt, t, night) {
            const step = (dt > 0 && dt < 1) ? dt : 0.016;
            if (typeof t === 'number' && isFinite(t) && t >= 0 && t < 1e6) {
                clock = t;
            } else {
                clock += step;
            }
            uniforms.uTime.value = clock % 7200;

            const wantNight = typeof night === 'boolean'
                ? (night ? 1 : 0)
                : (typeof night === 'number' && isFinite(night))
                    ? Math.max(0, Math.min(1, night))
                    : (out && out.river && out.river.night ? out.river.night.value : 0);

            if (first || dt === 0) {
                uniforms.uNight.value = wantNight;
                first = false;
            } else {
                uniforms.uNight.value += (wantNight - uniforms.uNight.value) * Math.min(1, step * 4);
            }

            if (out && out.river && out.river.sky && out.river.sky.value) {
                uniforms.uSky.value.copy(out.river.sky.value);
            }
        }

        return { group: group, update: update };
    };
})();
