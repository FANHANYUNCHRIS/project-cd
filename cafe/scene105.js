/* 105 首頁預覽，沿用舊天空與停機坪圖案。 */
(() => {
const stage = document.getElementById('stage'), pinsEl = document.getElementById('pins');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ask = new URLSearchParams(location.search);
let stopped = false;
let release = () => {};
const fail = () => { if (stopped) return; stopped = true; document.body.classList.remove('ready'); document.body.classList.add('no-3d'); stage.replaceChildren(); pinsEl.replaceChildren(); window.CafeScene = null; release(); };
// 畫質由高到低：dpr 解析度、map 影子細緻度，只在切樓或光線改變時重算
const LEVEL = [{ dpr: 2, map: 4096 }, { dpr: 1, map: 2048 }, { dpr: 0.8, map: 1024 }, { dpr: 0.6, map: 1024 }];

function start() {
    if (!window.THREE || ask.has('still')) return fail();
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); } catch (e) { return fail(); }
    const off = new AbortController(), on = { signal: off.signal };
    const scene = new T.Scene();
    function dispose(root) {
        const resources = new Set();
        root.traverse(o => {
            if (o.isInstancedMesh) resources.add(o);
            if (o.geometry) resources.add(o.geometry);
            if (o.shadow) resources.add(o.shadow);
            for (const m of [o.material].flat()) if (m) {
                resources.add(m);
                for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
            }
        });
        resources.forEach(r => r.dispose());
        root.removeFromParent();
    }
    const pmrem = new T.PMREMGenerator(renderer);
    const envScene = new T.Scene();
    envScene.add(new T.Mesh(
        new T.SphereGeometry(32, 32, 16),
        new T.ShaderMaterial({
            side: T.BackSide,
            vertexShader: 'varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'varying float vY; void main(){ vec3 top = vec3(.90,.92,.96), hor = vec3(.56,.65,.75), bot = vec3(.19,.20,.23); gl_FragColor = vec4(vY >= 0. ? mix(hor, top, smoothstep(0., .65, vY)) : mix(hor, bot, smoothstep(0., .45, -vY)), 1.); }'
        })
    ));
    const stripGeo = new T.PlaneGeometry(1, 1);
    const stripMat = new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.65, 2.75), side: T.DoubleSide });
    for (const [x, y, z, w, h] of [[9, 10, 11, 12, 1.8], [-11, 7.5, 8, 10, 1.5], [3, 12, -10, 13, 1.8]]) {
        const p = new T.Mesh(stripGeo, stripMat);
        p.position.set(x, y, z); p.lookAt(0, 0, 0); p.scale.set(w, h, 1);
        envScene.add(p);
    }
    const envRT = pmrem.fromScene(envScene, 0, .1, 64);
    pmrem.dispose();
    dispose(envScene);
    const studio = window.Studio105 ? window.Studio105(T,renderer) : null;
    release = () => { off.abort(); dispose(scene); studio?.dispose(); envRT.dispose(); renderer.dispose(); };
    renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', fail, on);
    const fixed = ask.has("level"); let level = fixed ? Math.max(0, Math.min(3, parseInt(ask.get("level")) || 0)) : (matchMedia('(pointer:coarse)').matches ? 1 : 0);
    const camera = new T.PerspectiveCamera(22, 1, .2, 4000);
    const hemi = new T.HemisphereLight('#ffffff', '#e4e6ec', 1.5), sun = new T.DirectionalLight('#fffaf3', 2.0);
    sun.position.set(9, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(LEVEL[level].map, LEVEL[level].map);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 260 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(hemi, sun);
    const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k), clamp = v => Math.max(0, Math.min(1, v)); scene.fog = new T.Fog('#ffffff', 60, 120); scene.background = new T.Color(); let mist = 0, daylightHaze = 0;
    // 日系動畫感天空漸層穹頂（1 個 Draw Call，頭頂深湛藍→中段天青／黃昏紫紅→地平柔亮光暈＋太陽微光，陰雨自動融合）
    const skyU = { top: { value: new T.Color('#1e6fd9') }, mid: { value: new T.Color('#5ebbf8') }, bot: { value: new T.Color('#d6f0ff') }, sun: { value: new T.Vector3(0.4, 0.5, -0.6) }, glow: { value: new T.Color('#fff5dc') }, glare: { value: 0.45 } };
    const skyDome = new T.Mesh(new T.SphereGeometry(2250, 24, 14), new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 top, mid, bot, sun, glow; uniform float glare; varying vec3 vDir; void main(){ float h = clamp(vDir.y, 0.0, 1.0); vec3 c = mix(bot, mid, smoothstep(0.0, 0.24, h)); c = mix(c, top, smoothstep(0.18, 0.78, h)); float s = max(0.0, dot(normalize(vDir), normalize(sun))); c += glow * (pow(s, 7.0) * 0.28 + pow(s, 64.0) * 0.55) * glare; gl_FragColor = vec4(c, 1.0); }'
    })); skyDome.frustumCulled = false; skyDome.renderOrder = -10; scene.add(skyDome);

    const ENV_BASE = { steel: .42, mirror: .9, glass: .5, water: .5, black: .35, screen: .35 };
    const kit = Kit105(T), outdoor = Kit105(T);
    // 世界座標鋪磚，線寬用導數抗鋸齒並在遠處淡出，避免閃爍與摩爾紋。
    function addSurfacePattern(material, kind) {
        material.onBeforeCompile = shader => {
            shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 surfaceWorld105;')
                .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 surfacePos105=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nsurfacePos105=instanceMatrix*surfacePos105;\n#endif\nsurfaceWorld105=(modelMatrix*surfacePos105).xyz;');
            shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 surfaceWorld105;')
                .replace('#include <color_fragment>', `
                    #include <color_fragment>
                    vec2 surfaceGrid105 = surfaceWorld105.xz;
                    float surfaceMod105 = 0.;
                    if (${kind === 'tile' ? 'true' : 'false'}) {
                        vec2 tile105 = surfaceGrid105 / 1.2;
                        vec2 edge105 = abs(fract(tile105 + .5) - .5);
                        vec2 px105 = max(fwidth(tile105),vec2(.00001));
                        vec2 width105 = .00666 / px105;
                        vec2 half105 = .5*max(vec2(.00666),px105);
                        vec2 seam105 = 1.-smoothstep(half105-.5*px105,half105+.5*px105,edge105);
                        seam105 *= min(width105,vec2(1.))*smoothstep(vec2(.12),vec2(.45),width105);
                        surfaceMod105 = max(seam105.x,seam105.y)*.06;
                    } else {
                        float grain105 = surfaceWorld105.x + surfaceWorld105.z * .013;
                        float aa105 = fwidth(grain105) * 170.;
                        float edge105 = abs(fract(grain105 * 170. + .5) - .5);
                        float hair105 = 1. - smoothstep(.12 - aa105, .12 + aa105, edge105);
                        surfaceMod105 = hair105 * (1. - smoothstep(.25, 1.4, aa105)) * .025;
                    }
                    diffuseColor.rgb *= 1. - surfaceMod105;
                `);
        };
        material.customProgramCacheKey = () => 'surface-pattern-105-' + kind;
        material.needsUpdate = true;
    }
    addSurfacePattern(kit.mat.floor, 'tile'); addSurfacePattern(outdoor.mat.floor, 'tile');
    addSurfacePattern(kit.mat.steel, 'hairline'); addSurfacePattern(outdoor.mat.steel, 'hairline');
    // 店裡的材質（surface.js）和每層樓先算好的光線地圖（light3d.js）；沒載入這兩支時和原本一樣
    const surface = window.Surface105 && Surface105(T), glow = window.Light3D && Light3D(T), glowAsked = new Set();
    if (surface) {
        Object.assign(kit.mat, surface.extra(kit.mat));
        for (const [k, kind] of Object.entries({floor:'tile', wall:'paint', grey:'stone', cream:'stone', steel:'steel', black:'powder', matte:'powder', dark:'powder', glass:'glass'})) surface.patch(kit.mat[k], kind);
    }
    for (const [k, v] of Object.entries(ENV_BASE)) {
        kit.mat[k].envMap = outdoor.mat[k].envMap = envRT.texture;
        kit.mat[k].envMapIntensity = outdoor.mat[k].envMapIntensity = v;
    }
    const park = Park105(T, outdoor);
    // 園區的燈：照度照法規算好，地面、樹、車、人都讀同一張圖
    const lamps = window.Lamps105 && window.LampSpots105 && Lamps105(T, LampSpots105(), renderer.capabilities.isWebGL2);
    if (lamps) {
        const skip = new Set(['light','lightWarm','lightCyan','pool','screen','river','water','glass']);
        for (const [k, m] of Object.entries(outdoor.mat)) if (!skip.has(k)) lamps.patch(m);
        park.traverse(o => { if (o.isMesh && !skip.has(o.material.name)) lamps.patch(o.material); });
        park.add(lamps.halo); off.signal.addEventListener('abort', lamps.dispose);
    }
    const shell = Shell105(T, kit);
    const front = Front105(T, kit, outdoor, shell, park);
    const inside = Inside105(T, kit), house = shell.R;
    // 每層只建立一個 InstancedMesh；所有家具底面共用圓角柔邊著色器。
    for (const [key, baseY] of [['F1',0], ['F2',5.5], ['F3',10.2]]) {
        const source = inside[key]?.userData?.groundItems || [];
        const items = source.filter(v => Math.abs(v.y-baseY)<.03 && v.w>.08 && v.d>.08);
        if (!items.length) continue;
        const geo = new T.PlaneGeometry(1,1), material = new T.ShaderMaterial({
            transparent:true, depthWrite:false, depthTest:true, side:T.DoubleSide,
            uniforms:{opacity105:{value:.22}},
            vertexShader:'varying vec2 uv105; void main(){ uv105=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
            fragmentShader:'uniform float opacity105; varying vec2 uv105; void main(){ vec2 p=abs(uv105-.5)-vec2(.37); float sd=length(max(p,0.))+min(max(p.x,p.y),0.)-.13; float a=1.-smoothstep(-.02,.10,sd); float core=1.-smoothstep(.10,.48,length((uv105-.5)*1.35)); gl_FragColor=vec4(.035,.039,.047,opacity105*a*(.48+.52*core)); }'
        });
        const mesh = new T.InstancedMesh(geo, material, items.length), dummy = new T.Object3D();
        for (let i=0;i<items.length;i++) {
            const v=items[i], w=Math.min(5,v.w+.12), d=Math.min(5,v.d+.12);
            dummy.position.set(Math.max(-7.88+w/2,Math.min(7.88-w/2,v.x)),baseY+.006,Math.max(-7.88+d/2,Math.min(7.88-d/2,v.z)));
            dummy.rotation.set(-Math.PI/2,0,0); dummy.scale.set(w,d,1); dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix);
        }
        mesh.name='家具柔和接地陰影-'+key; mesh.castShadow=false; mesh.receiveShadow=false; mesh.renderOrder=1; mesh.instanceMatrix.needsUpdate=true;
        inside[key].add(mesh);
    }
    // 地下室隱藏時，從井底封住一樓樓梯孔，不蓋住踏步。
    const well = kit.builder('樓梯井底').plan('floor', .37, .37, 5.43, 3.13, -.46, .13).done();
    well.children[0].castShadow = false;
    shell.F1.add(well);
    // 筒燈和吊燈照在地上的光：每層一批，只有晚上亮
    const lightPools = [];
    for (const [key, y, list] of [
        ['F1', .012, [[5.75,9.5,3.4],[9.35,9.5,4.6],[8,11.6,3.6],[3,12.4,3.6],[1.9,11.2,2.6],[12.1,12.6,3.6],[14.3,11,2.6],[8,6.9,5]]],
        ['F2', 5.512, [[5.05,10.8,4],[8,10.8,4],[10.95,10.8,4],...[1.45,14.55].flatMap(x=>[8.05,9.4,10.75,12.1].map(z=>[x,z,1.7])),[6.7,8.2,4.4],[11.8,6.7,3],[8,14.3,3.6]]],
        ['F3', 10.212, [[3,9,6],[2.6,12.4,6],[7.4,11,6],[12.8,11.2,7],[9.7,6.8,6]]]]) {
        const m = new T.ShaderMaterial({transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{power:{value:0}},
            vertexShader:'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
            fragmentShader:'uniform float power; varying vec2 u; void main(){ float a=max(0.,1.-length(u-.5)*2.); gl_FragColor=vec4(vec3(1.,.80,.55)*a*a*power,1.); }'});
        const mesh = new T.InstancedMesh(new T.PlaneGeometry(1,1), m, list.length), o = new T.Object3D();
        list.forEach(([x,z,w],i)=>{ o.position.set(x-8,y,z-8); o.rotation.x=-Math.PI/2; o.scale.set(w,w,1); o.updateMatrix(); mesh.setMatrixAt(i,o.matrix); });
        mesh.name='地面燈光-'+key; mesh.frustumCulled=false; mesh.renderOrder=2;
        inside[key].add(mesh); lightPools.push(mesh);
    }
    const floors = {B1:shell.B1,1:shell.F1,2:shell.F2,3:shell.F3,R:house};
    scene.add(...Object.values(shell), ...Object.values(inside), park);
    const pools = park.getObjectByName('園區柔光');
    const stock = [];
    inside.F1.traverse(o => { if (/^商品/.test(o.name)) stock.push(o); });
    // 收起地下室時補回店前地坪，井底延伸到低角度也不露空。
    const backing = outdoor.builder('剖面地坪')
        .box('paving',0,-.19,5,24,.14,17)
        .box('dark',0,-4.15,-11,100,.2,130).done();
    const lower = outdoor.builder('下層').box('dark',0,-.55,0,16,.1,16).done();
    const baseGround = outdoor.builder('剖面底色').box('dark',0,-4.5,0,1800,.1,1800).done();
    baseGround.children[0].castShadow = false;
    scene.add(baseGround);
    scene.add(backing,lower);
    // 按原材質顏色補光，保留商品色彩，避免點光源在櫃面反射。
    const fill = new Set(), roofLights = new Map();
    house.traverse(o => {
        if (!o.isMesh || !['light','cyan','lightCyan','lightWarm'].includes(o.material.name)) return;
        const m=o.material;
        if (!roofLights.has(m)) roofLights.set(m,m.clone());
        o.material=roofLights.get(m);
        o.material.emissive.copy(m.color);
    });
    const wet = ['asphalt','paving','grass','grass2','stone','deck'].map(k=>[outdoor.mat[k],outdoor.mat[k].color.clone()]);
    let wind=0, dirty=true, ready=false, interacted=performance.now();
    const used=()=>{
        interacted=performance.now();
        if (!document.body.classList.contains('knows')) {
            document.body.classList.add('knows');
            try { localStorage.setItem('cafe-knows','1'); } catch {}
        }
    };
    for (const g of Object.values(inside)) g.traverse(o => {
        if (o.isMesh && o.material!==kit.mat.cyan && o.material.emissive && !o.material.emissive.getHex()) fill.add(o.material);
    });
    if (surface) for (const k of ['fabric','fabricDark','ceramic']) fill.add(kit.mat[k]);
    let goodsShade = 0, fine = null, more = null, world, loading, crew, floor = 0, night, open, real, hour, month, dark, rain;
    const skin105 = {value:new T.Color()};
    const tint = new T.Color();
    const desktopGarage=!matchMedia('(pointer:coarse)').matches;
    const inGarage=()=>desktopGarage && floor===4;
    let finishB1;
    function light() {
        const s = window.cafeSky(), w = window.cafeWeather || { cloud: 0.3, rain: 0, fog: 0, wind: 2 }, d = clamp((s.alt + 6) / 14), gold = Math.exp(-(((s.alt - 3) / 7) ** 2)) * (1 - w.cloud * 0.85), gray = w.cloud * d, wetness = Math.min(1, w.rain * 1.6);
        skin105.value.setRGB(.043,.054,.078).lerp(tint.setRGB(.928,.935,.945),d).multiplyScalar(1-.17*gray-.08*wetness);
        hemi.intensity = 0.5 + 1 * d + 0.75 * gray - 0.15 * wetness * d; hemi.color.copy(mix('#8fa3c8', '#ffffff', d)).lerp(new T.Color('#ffd9c2'), gold * 0.5);
        const high = Math.max(s.alt, 14) * Math.PI / 180, az = s.az * Math.PI / 180;
        if (s.alt > -4) { sun.position.set(Math.sin(az) * Math.cos(high), Math.sin(high), -Math.cos(az) * Math.cos(high)).multiplyScalar(34); sun.intensity = 0.2 + 2.1 * clamp((s.alt + 4) / 14) * (1 - 0.78 * w.cloud); sun.color.copy(mix('#fffaf3', '#ffab70', gold * 0.8)); }
        else { sun.position.set(14,26,20); sun.intensity=.45*(1-.5*w.cloud); sun.color.set('#9fb4e0'); }
        if (inGarage()) {
            sun.intensity=0;
            hemi.color.set(0xf8fbff);
            hemi.intensity=2.74;
        }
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

        const time = new Date(s.now + 288e5);
        hour = time.getUTCHours() + time.getUTCMinutes()/60;
        month = time.getUTCMonth();
        real = cafeOpen(); open = crew?.live.shift.booted ? crew.live.shift.lit : real; night = s.dark; dark = 1-d; rain = w.rain;
        tint.copy(mix('#93adb8','#ffffff',d));
        world?.alps.month(month);
        stock.forEach(o => o.visible = open && !(fine && room()==='F1' && !o.userData.fine));
        kit.mat.light.emissiveIntensity = open ? 1.6 : .05;
        kit.mat.lightWarm.emissiveIntensity = open ? 1.3 : .05;
        outdoor.mat.light.emissiveIntensity = 2*dark;
        outdoor.mat.asphalt.roughness = 1-.6*wetness;
        wind=w.wind || 0;
        dirty=true;
        sun.position.setLength(125);
        if(calm) world?.alps.run(0,night,tint,dark,0,real);
        for (const [m,c] of wet) m.color.copy(c).multiplyScalar(1-.28*wetness);
        for (const m of roofLights.values()) m.emissiveIntensity=1.6*dark;
        kit.mat.screen.emissiveIntensity=open ? .5 : .02;
        if (kit.mat.menu) kit.mat.menu.emissiveIntensity=open ? .95 : 0;
        if (kit.mat.till) kit.mat.till.emissiveIntensity=open ? .9 : 0;
        if (walls.has(kit.mat.screen)) walls.get(kit.mat.screen).emissiveIntensity=kit.mat.screen.emissiveIntensity;
        for (const m of [kit.mat.light, kit.mat.lightWarm]) walls.get(m).emissiveIntensity = m.emissiveIntensity;
        const glass = walls.get(kit.mat.glass);
        glass.emissive.set(0xffffff);
        glass.emissiveIntensity = dark*(open ? .05 : .01);
        const lamp = mix('#ffffff', '#fff3e4', open ? dark : 0);           // 晚上室內是暖白光
        walls.get(kit.mat.wall).emissive.copy(kit.mat.wall.color).multiply(mix('#ffffff', '#fff4e6', dark));
        for (const o of lightPools) o.visible = (o.material.uniforms.power.value = open ? (o.name.endsWith('F3') ? .2 : .34)*dark : 0) > .004;
        for (const m of fill) {
            m.emissive.copy(m.color).multiply(lamp);
            m.emissiveIntensity = (open ? .80 : .018)*dark;
        }
        walls.get(kit.mat.wall).emissiveIntensity = .08+(open ? .5 : 0)*dark; // 營業時牆面跟著室內燈亮
        const inEnv = 1 - (open ? .4 : .88) * dark, outEnv = 1 - .8 * dark, b1Env = inGarage() ? 1 : 1 - .4 * dark;
        for (const [k, v] of Object.entries(ENV_BASE)) {
            kit.mat[k].envMapIntensity = v * inEnv;
            outdoor.mat[k].envMapIntensity = v * outEnv;
        }
        for (const m of walls.values()) if (ENV_BASE[m.name]) m.envMapIntensity = ENV_BASE[m.name] * inEnv;
        for (const m of garage.values()) if (ENV_BASE[m.name]) m.envMapIntensity = ENV_BASE[m.name] * b1Env;
        outdoor.mat.pool.emissiveIntensity = dark;
        outdoor.mat.pool.opacity = .32*dark;
        pools.visible = dark > .01;
        lamps?.set(dark, open ? 2.3*dark : .25*dark);          // 人物用自己的材質，室內燈要另外照到他們身上
        studio?.set(inGarage() ? {day:1,lamp:1} : {day:1-dark,lamp:open ? 1 : 0});       // 地下室不分日夜
        glow?.set({day:Math.max(.04, 1-dark), lamp:open ? .2+.8*dark : 0});
        renderer.shadowMap.needsUpdate = !inGarage();
    }
    const names = [null,'F1','F2',null,'B1','F3'], heights = [8,0,5.5,0,-3.8,10.2];
    let lift = 0;                                            // 按住滾輪上下移動的高度，回正時歸零
    const target = new T.Vector3(), ray = new T.Raycaster(), hit = new T.Vector3();
    let az, el, distance, base, wheelGoal=null, frames = 0, elapsed = 0, grace = 2, locked=0;
    const room = () => names[floor];
    const crewFloors = [0,1,2,0,'B1',3];
    let floorFit = 0;
    const reset = () => {
        focused=null; wheelGoal=null; dirty=true;
        camera.clearViewOffset();
        az = 0;
        el = room() ? (floor===4 ? .63 : .35) : floor === 3 ? .62 : .12;
        lift=0;
        target.set(0, heights[floor]+(room() ? 1.1 : 0), floor===4 ? 2.6 : floor===3 ? 200 : 0);        // 全景：遠處正面，店在正中間，看得到整條山路（擁有者 2026-12-31）
        base = Math.max(1,1/camera.aspect);
        distance = floor===3 ? 900*Math.min(1.35,Math.max(1,1.66/camera.aspect)) : 66*base;
        if (!floor && camera.aspect<1) distance=Math.min(distance,110);
        if (room()) {
            // 以最靠近鏡頭的前緣計算透視寬度。地下室含兩側車位與前方坡道。
            const garage = floor===4, halfWidth = garage ? 12 : 8, depth = garage ? 10.6 : 8;
            const halfTan = Math.tan(11*Math.PI/180);
            floorFit = distance = Math.max(garage ? 46 : 28, halfWidth/(.92*halfTan*camera.aspect) + depth*Math.cos(el));
        }
        if (!floor && camera.aspect>=1) {
            // 同舊版正面外觀，以 22 度視角對齊屋頂。
            const span = 2*Math.tan(11*Math.PI/180);
            distance = 1.95*Math.max(10.9*innerHeight/Math.max(innerHeight-76,200),20.9/camera.aspect)/span;
            el = Math.min(.16,Math.asin(8/distance));
            target.set(0,8.1,-.6);
        }
    };
    // 只切朝向鏡頭的外殼，室內設備不受影響。
    const cut = new T.Vector4();
    const walls = new Map(), garage = new Map();
    function cutMaterial(key,o) {
        // 地下室的照明獨立於店內營業時間。
        const materials=key==='B1'?garage:walls;
        if (!materials.has(o.material)) {
            const m = o.material.clone(), pattern = o.material.onBeforeCompile;
            m.customProgramCacheKey = () => 'cut-105-' + m.name; // 磚縫、髮絲紋和切面共用同一材質
            m.onBeforeCompile = (shader, gl) => {
                pattern.call(m, shader, gl);
                shader.uniforms.cut105 = {value:cut};
                shader.fragmentShader = 'uniform vec4 cut105;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
                    #include <clipping_planes_fragment>
                    vec3 pos105 = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
                    if(pos105.y > cut105.w && dot(pos105.xz,cut105.xy)>cut105.z) discard;
                `);
            };
            if (m.name==='wall') {
                const clip=m.onBeforeCompile;
                m.defaultAttributeValues={panel105:[1,1]};
                m.onBeforeCompile=(s,gl)=>{
                    clip(s,gl);
                    s.vertexShader='attribute vec2 panel105; varying vec2 joint105;\n'+s.vertexShader.replace('#include <begin_vertex>', '$&\njoint105=panel105;');
                    s.fragmentShader='varying vec2 joint105;\n'+s.fragmentShader.replace('#include <color_fragment>', `
                        #include <color_fragment>
                        float px=max(fwidth(joint105.x),.00001);
                        float w=.004/px, halfLine=.5*max(.004,px);
                        float line=1.-smoothstep(halfLine-.5*px,halfLine+.5*px,min(joint105.x,joint105.y));
                        diffuseColor.rgb*=1.-.14*line*min(1.,w)*smoothstep(.12,.45,w);
                    `);
                };
            }
            if (['wall','white'].includes(m.name)) {
                const clip = m.onBeforeCompile;
                m.onBeforeCompile = (shader, gl) => {
                    clip(shader, gl);
                    shader.uniforms.skin105 = skin105;
                    shader.fragmentShader = 'uniform vec3 skin105;\n'+shader.fragmentShader;
                    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
                        float foot = pos105.y - (cut105.w - .75);
                        if (cut105.z < 100.) {
                            if ((vec4(normal,0.) * viewMatrix).y > .9) outgoingLight *= .72;
                            else outgoingLight *= .78 + .22*smoothstep(0.,.24,foot);
                        }
                        else if (pos105.y >= -.35) {
                            float up = (vec4(normal,0.) * viewMatrix).y;
                            vec2 p = abs(pos105.xz);
                            bool face = p.x > 7.93 || p.y > 7.90;       // 含板縫和窗洞邊，外皮看不到線
                            bool rim = pos105.y > 15.99 && max(p.x,p.y) >= 7.59 && up > .9;
                            bool post = pos105.z > 6.18 && abs(p.x-2.35)<.27 && abs(up)<.1;
                            if (face || rim || post) outgoingLight = skin105;
                        }
                        #include <opaque_fragment>
                    `);
                };
            }
            if (key!=='B1' && ['floor','ceil'].includes(m.name)) fill.add(m);
            if (['wall','white'].includes(m.name)) {
                m.emissive.copy(m.color);
                m.emissiveIntensity=.08;
            }
            materials.set(o.material,m);
        }
        o.material = materials.get(o.material);
    }
    for (const key of [...names.filter(Boolean),'car','R']) shell[key].traverse(o => {
        if (o.isMesh && (key!=='R' || o.material.name==='wall')) cutMaterial(key,o);
    });
    // 細緻模型才有客梯螢幕。剖面切走電梯牆時，螢幕背面也要一起切掉。
    if(!walls.has(kit.mat.screen)) cutMaterial('F1',{material:kit.mat.screen});
    for (const m of [...walls.values(), ...garage.values()]) if (ENV_BASE[m.name]) {
        m.envMap = envRT.texture;
        m.envMapIntensity = ENV_BASE[m.name];
    }
    if (desktopGarage) for (const m of garage.values()) {
        glow?.patch(m);
        if (m.name==='light') m.emissiveIntensity=1.6;
    }
    const reflectInside = studio && surface ? surface.reflections(studio,[...Object.values(kit.mat),...walls.values()]) : null;
    if (glow) for (const m of [...Object.values(kit.mat), ...walls.values()]) glow.patch(m);
    // 近看建築時的門窗框、窗台、塗料顆粒和日夜光影（GPT 做的 facade.js）；看剖面和全景時停用
    const facade=window.Facade105(T,{kit,walls,skin:skin105,sun:skyU.sun,paving:outdoor.mat.paving}); scene.add(facade.group);
    function show(n, byZoom=false) {
        // 從建築拉遠時沿用鏡頭和滾輪剩餘距離，不跳到全景按鈕的預設遠景。
        const widening = byZoom && floor===0 && n===3;
        const previous = wheelGoal ?? distance;
        const wasGarage=inGarage();
        floor = n;
        if (wasGarage!==inGarage()) {
            finishB1?.select(inGarage());
            light();
        }
        reflectInside?.(!!room() && n!==4);
        if (!widening) {
            reset();
            if (byZoom && n===0) distance=Math.max(distance,previous);
        }
        for (const [key,g] of Object.entries(shell)) {
            if (key==='car') continue;
            g.visible = room() ? key===room() || key==='surface' : key!=='B1';
            g.traverse(o => { if(o.name==='ceiling') o.visible = key!==room() && !(key==='surface' && n===4); });
        }
        more?.show(room());
        if (glow) { const k = floor === 4 && !desktopGarage ? null : room();
            if (k && !glowAsked.has(k)) { glowAsked.add(k); glow.load(k, 'build105/real/'+k.toLowerCase()+'.light.gz?v=10').then(() => { dirty = true; }); }
            glow.show(k); }
        if (fine) { fine.swap(room()==='F1'); stock.forEach(o => o.visible = open && !(room()==='F1' && !o.userData.fine)); }
        for (const [key,g] of Object.entries(inside)) g.visible = key===room() || (n===0 && distance<95*base);
        park.visible = n!==4;
        backing.visible = !!room() && n!==4;
        baseGround.visible = !!room();
        lower.visible = n===2 || n===5;
        lower.position.y = heights[n];
        const span=room()?20:98;
        Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
        sun.shadow.camera.updateProjectionMatrix();
        renderer.shadowMap.enabled=sun.castShadow=level<3;       // 地下室只把太陽亮度歸零，不關陰影開關，免得所有材質重編
        pinsEl.replaceChildren(...(boxes[n]||[]).map(i=>i.button));
        renderer.shadowMap.needsUpdate = !inGarage();
        grace=1; frames=elapsed=locked=0;
        return true;
    }
    // 平面圖的中心、寬深、高度。左櫃放可訂購的磅蛋糕。
    const zones = {
        1:[['beans',8,6,8,.95,1.6],['beans',5,8.37,1.4,.8,1],['cart',6.4,8.37,1.2,.9,1.15],
           ['cart',15.3,8,.7,2.6,1.2],...[7.35,7.85,8.35].map((x,i)=>['product',x,8.37,.5,.8,1.2,0,i]),['sweets',10.1,8.37,3,.8,1.2],
           ['gifts',13.85,8.375,1.5,.65,.36,.9],
           ['beans',.74,11.72,.65,3.1,2],['gifts',3.88,13.65,3.9,.65,1.1],
           ['bread',14.01,9.165,1.82,.57,1.84],['bread',15.26,11.8,.65,2.95,2],['bread',12.13,13.65,3.85,.65,1],['bread',12,11.4,2.4,1.1,1.1]],
        5:[['blind',3.1,9.2,2.1,2.2,1.1],['service',.75,8.65,.8,2.5,1.4],['ship',10.8,8.975,.82,2.05,1.3],
           ['office',2.7,12.65,5.4,3.7,1.5],['roast',7.85,12,5.2,3.2,2.2],['recipe',13.55,10,4.65,11,2.2]],
        0:[['in1',8,8,16,16,5.5],['in2',8,8,16,16,4.7,5.5],['in3',8,8,16,16,4.7,10.2]]
    };
    let selected=0, focused=null, picked=null;
    const boxes = {}, point = new T.Vector3();
    const labels={in1:'一樓',in2:'二樓',in3:'三樓',cart:'購物車',product:'磅蛋糕',sweets:'展示甜點',beans:'咖啡',bread:'麵包',gifts:'禮盒',office:'休息中心',blind:'盲測',ship:'出貨',service:'客服',recipe:'配方',roast:'烘豆'};
    function activate(item,from) {
        picked=item;
        if(item?.index!=null) window.cafePick(item.index);
        openPanel(item?.key,from);
        picked=null;
    }
    function projectPins(){
        if(!pinsEl.contains(document.activeElement))return; // 只有用鍵盤選到時才需要排位置，平常轉鏡頭不重排
        camera.updateMatrixWorld();
        for(const {button,box} of boxes[floor]||[]){
            box.getCenter(point).project(camera);
            const x=T.MathUtils.clamp((1+point.x)*innerWidth/2,72,innerWidth-72);
            const y=T.MathUtils.clamp((1-point.y)*innerHeight/2,100,innerHeight-100);
            button.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
        }
    }
    for (const [n,list] of Object.entries(zones)) boxes[n]=list.map(([key,x,z,w,d,h,y,index])=>{
        const bottom = y ?? heights[n]*(+n!==0);
        const button=document.createElement('button');
        button.type='button'; button.className='pin';
        button.textContent=labels[key]+(index==null?'':' '+(index+1));
        const item={key,index,button,box:new T.Box3(new T.Vector3(x-8-w/2,bottom,z-8-d/2),new T.Vector3(x-8+w/2,bottom+h,z-8+d/2))};
        button.addEventListener('click',()=>activate(item,button),on);
        return item;
    });
    pinsEl.addEventListener('focusin',projectPins,on);
    function pick(e) {
        ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
        let near=Infinity, key;
        for(const item of boxes[floor] || []) if(ray.ray.intersectBox(item.box,hit)){
            const d=hit.distanceTo(camera.position);
            // 禮盒檯緊鄰較高的麵包架，重疊時優先取檯面上的禮盒。
            if(item.key==='gifts' && item.box.min.y>0)return item;
            if(d<near){near=d;key=item;}
        }
        return key;
    }
    function turn(x,y=0){ used(); dirty=true; az+=x; el=T.MathUtils.clamp(el+y,0,1.54); }
    // 只有拉遠才切換場景。放大永遠留在目前樓層或全景。
    function magnify(f, wheel=false){
        used(); dirty=true;
        const next=T.MathUtils.clamp((wheel ? wheelGoal ?? distance : distance)*f,3,floor===3?1500:780);
        if(wheel && !calm) wheelGoal=next;
        else { wheelGoal=null; distance=next; }
        if (f>1) {
            if (room() && next>=floorFit*1.45) cafeGo(0);
            else if (floor===0 && next>=145*base) cafeGo(3);
        }
    }
    function pan(dx,dy){
        used(); dirty=true;
        const s=distance*.39/innerHeight;
        // 沿著畫面的上下左右移動，不往前也不往後（擁有者 2027-01-02）。平視時上下就是升高、降低。
        const y=target.y, h=heights[floor]*(room()?1:0), rise=s*Math.cos(el)*dy;
        const [down,up]=room()?[6,7]:floor===3?[150,260]:[20,32];
        const low=Math.min(h,Math.max(h-down,h+1.5-distance*Math.sin(el)));   // 鏡頭不鑽到地面下
        target.y=T.MathUtils.clamp(y+rise,Math.min(low,y),Math.max(h+up,y));
        // 到頂或到底時前後也跟著停；越接近俯視，越只剩平面上的移動。
        const part=Math.abs(rise)>1e-6?(target.y-y)/rise:1, sin=Math.sin(el);
        const flat=sin*dy*(part+(1-part)*sin*sin);
        target.x-=s*(Math.cos(az)*dx+Math.sin(az)*flat);
        target.z-=s*(-Math.sin(az)*dx+Math.cos(az)*flat);
        lift+=target.y-y;
        const r=Math.hypot(target.x,target.z), limit=room()?11:floor===3?450:85;
        if(r>limit){target.x*=limit/r;target.z*=limit/r;}
    }
    const pointers=new Map();
    let tap=-Infinity, middle=-Infinity, pinching=false;
    function clearPointer(e){
        pointers.delete(e.pointerId);
        if(!pointers.size) pinching=false;
    }
    const editing=e=>e.target.closest?.('input,textarea,select,[contenteditable]');
    function bind(doc){
        const listen=(type,fn)=>doc.addEventListener(type,fn,{...on,capture:true,passive:false});
        listen('contextmenu',e=>{if(!editing(e))e.preventDefault();});
        for(const type of ['mousedown','auxclick']) listen(type,e=>{
            if(e.button===1 && !editing(e))e.preventDefault();
        });
        listen('wheel',e=>{
            if(editing(e) || e.ctrlKey)return;
            for(let a=e.target;a && a!==doc.body;a=a.parentElement)
                if(a.scrollHeight>a.clientHeight && /auto|scroll/.test(doc.defaultView.getComputedStyle(a).overflowY))return;
            e.preventDefault();
            if(e.buttons&4)return;
            const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
            magnify(Math.exp(T.MathUtils.clamp(delta,-160,160)*.0005),true);
        });
        listen('pointerdown',e=>{
            const button=e.ctrlKey && e.button===0?2:e.button;
            if(editing(e) || button>2 || (!button && !stage.contains(e.target)))return;
            if(button)e.preventDefault();
            e.target.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,button,moved:false});
            if(pointers.size>1)pinching=true;
            used();
        });
        listen('pointermove',e=>{
            const p=pointers.get(e.pointerId);
            if(!p){if(stage.contains(e.target))stage.style.cursor=pick(e)?'pointer':'';return;}
            if(e.pointerType==='mouse' && !e.buttons)return clearPointer(e);
            const dx=e.clientX-p.x,dy=e.clientY-p.y;
            if(!p.moved && Math.hypot(dx,dy)<4)return;
            p.moved=true;
            if(pointers.size===2){
                const other=[...pointers.values()].find(q=>q!==p);
                magnify(Math.hypot(other.x-p.x,other.y-p.y)/Math.max(1,Math.hypot(other.x-e.clientX,other.y-e.clientY)));
                pan(dx/2,dy/2);
            }else if(!pinching){
                if(p.button===1)pan(dx,dy);
                else if(p.button===2 || e.pointerType==='touch')turn(-dx*.005,dy*.005);
            }
            p.x=e.clientX;p.y=e.clientY;
        });
        listen('pointercancel',clearPointer);
        listen('lostpointercapture',clearPointer);
        listen('pointerup',e=>{
            const p=pointers.get(e.pointerId), multi=pinching, t=performance.now();
            clearPointer(e);
            if(!p || multi || p.moved){tap=middle=-Infinity;return;}
            if(p.button===1){
                tap=-Infinity;
                if(t-middle<700){reset();middle=-Infinity;}else middle=t;
                return;
            }
            middle=-Infinity;
            if(p.button!==0)return;
            const item=pick(e);
            if(!item && t-tap<350){openPanel(null);reset();}
            else activate(item);
            tap=item?-Infinity:t;
        });
    }
    bind(document);
    const frame=document.getElementById('site');
    let boundDoc;
    const bindFrame=()=>{
        if(frame.contentDocument && frame.contentDocument!==boundDoc)bind(boundDoc=frame.contentDocument);
    };
    frame.addEventListener('load',bindFrame,on);
    bindFrame();
    addEventListener('blur',()=>{pointers.clear();pinching=false;},on);
    function offset(){
        camera.clearViewOffset();
        if(!focused)return;
        const panel=document.querySelector('.panel:not([hidden]):not(.off)');
        if(!panel)return;
        const bottom=panel.getBoundingClientRect().bottom;
        camera.setViewOffset(innerWidth,innerHeight,0,-Math.min(innerHeight*.45,bottom/2),innerWidth,innerHeight);
    }
    function size(){
        renderer.setPixelRatio(Math.min(devicePixelRatio,LEVEL[level].dpr));
        renderer.setSize(innerWidth,innerHeight);
        camera.aspect=innerWidth/innerHeight;
        base=Math.max(1,1/camera.aspect);
        dirty=true;
        offset();
        camera.updateProjectionMatrix();
    }
    function quality(){
        document.body.dataset.level=level;
        renderer.shadowMap.enabled=sun.castShadow=level<3;       // 地下室只把太陽亮度歸零，不關陰影開關，免得所有材質重編
        renderer.shadowMap.autoUpdate=false;
        renderer.shadowMap.needsUpdate=!inGarage();
        sun.shadow.map?.dispose(); sun.shadow.map=null;
        sun.shadow.mapSize.setScalar(LEVEL[level].map);
        size();
    }
    addEventListener('resize',size,on);
    quality();show(0);light();
    function focus(k){
        const key=k==='goods'?'product':k;
        const item=picked && picked.key===key ? picked :
            boxes[floor]?.find(i=>i.key===key && (key!=='product'||i.index===selected));
        if(!item){if(focused)reset();return;}
        focused=item;
        lift=0; item.box.getCenter(target);
        wheelGoal=null; distance=(floor===5?27:16)*base;
        el=.8; dirty=true; offset();
    }
    window.CafeScene={aim(x,y,z,d,a,e){lift=0;target.set(x,y,z);wheelGoal=null;distance=d;az=a;el=e;dirty=true;},floor:show,at:()=>floor,turn,magnify,front:reset,home:()=>{cafeGo(0);reset();},light,focus,
        menu(m){window.cafeMenu=m;for(const i of boxes[1])if(i.index!=null)i.button.textContent=m.flavors[i.index].name+'磅蛋糕';},flavor(i,zoom){selected=i;if(zoom)focus('product');}};
    let beat=0;
    const state={}, lively={}, life=window.Life105 ? Life105(T,outdoor) : null;
    if(life){scene.add(life.root,life.staffRoot);}
    // 同一個材質輪流給「單件」和「整批」模型用時，引擎每張畫面都要重新比對一次。
    // 整批的改用一份「影子材質」：讀到的全是原本那份，改色、開燈照樣同步，只是分開記帳。
    const shadows=new Map();
    function splitMaterials(){
        const owner=new Map(); shadows.done=true;
        scene.traverse(o=>{
            const m=o.material;
            if(!m || Array.isArray(m) || !o.isMesh || m.userData.shadowOf)return;
            if(m.transparent && m.side===T.DoubleSide)m.forceSinglePass=true;      // 玻璃是平板，一次畫完就好，不必正反各畫一遍
            const kind=(o.isInstancedMesh?1:0)+(o.instanceColor?2:0);
            if(!owner.has(m))owner.set(m,kind);
            if(owner.get(m)===kind)return;
            const key=m.uuid+kind;
            if(!shadows.has(key)){
                const c=Object.create(m);
                Object.defineProperty(c,'id',{value:1e6+shadows.size});
                c.uuid=T.MathUtils.generateUUID(); c.userData={...m.userData,shadowOf:m};
                shadows.set(key,c);
            }
            o.material=shadows.get(key);
        });
    }
    if (window.Real105) Real105(T,{kit,shell,inside,walls,changed(v){ fine=v; surface?.patch(v.goodsMat,'bread'); glow?.patch(v.goodsMat); v.goods.userData.fine=true; stock.push(v.goods); fill.add(v.goodsMat); if(shadows.done)splitMaterials(); show(floor); light(); document.body.dataset.fine='1'; }}).catch(e=>console.error('細緻模型沒載到，維持原本的',e));
    function finishGarage(){
        if (!desktopGarage || !surface) return null;
        finishB1=surface.garageFinish(kit.mat,studio,envRT.texture,glow);
        finishB1.select(inGarage());
        return finishB1;
    }
    async function prepareGarage(near,fleet){
        // Warm only the downloaded meshes, before replacing the visible low-detail model.
        const group=new T.Group();
        group.add(near);
        const seen=new Set();
        for (const [g,m] of fleet) if (!seen.has(m)) {
            seen.add(m);
            group.add(new T.InstancedMesh(g,m,1));
        }
        try { await renderer.compileAsync(group,camera,scene); }
        catch (e) { console.warn('B1 compileAsync',e); }
        finally { group.remove(near); for (const o of group.children) o.dispose(); }
    }
    if (window.Real23) { const q=new URLSearchParams(location.search), k=q.get('f23')==='new', use=f=>k||(q.get(f)||(matchMedia('(pointer:coarse)').matches?'old':'new'))==='new'; more=Real23(T,{kit,shell,inside,walls,garage,finishGarage,prepareGarage,cars:(m,dry)=>life?.dressCars(m,dry) || [],on:{F2:use('f2'),F3:use('f3'),B1:desktopGarage && use('b1')},changed(key){ if(shadows.done)splitMaterials(); show(floor); light(); document.body.dataset.fine23=(document.body.dataset.fine23||'')+key; }}); }
    let kitchenView=null;
    function attach(){
        if(!window.Crew105 || stopped || crew)return;
        crew=Crew105(T,{floors,kit,calm,shop:inside.F1,seed:Math.random()*4294967296});
        if(crew.root && !crew.root.parent)scene.add(crew.root);
        if(lamps)for(const m of kit.fading.values())lamps.patch(m,true);
        if(window.Kitchen105View){kitchenView=Kitchen105View(T,kit,crew.live.kitchen);scene.add(kitchenView.root);inside.F1.add(kitchenView.counter);}
        if(life){life.useLook(crew.newLook);crew.live.shift.garage=life.garage;}
        if(shadows.done)splitMaterials();
    }
    // 人物檔由整合時載入，沒有該全域函式也可獨立預覽。
    attach();
    if (!crew) document.addEventListener('load',e=>{
        if (e.target.tagName==='SCRIPT' && window.Crew105) attach();
    },{capture:true,signal:off.signal});
    // 雨絲與水花：各一次繪製，位置在顯示卡上算。範圍跟著鏡頭距離縮放，外觀、室內、全景都看得到；店內與遮雨棚下不下雨。
    const RAIN=4200, RING=420, rainU={fall:{value:new T.Vector3()},mid:{value:new T.Vector3()},span:{value:32},tilt:{value:0},px:{value:.001},
        clock:{value:0},lid:{value:15},color:{value:new T.Color()},alpha:{value:.5}};
    const DRY=`
        bool dry(vec3 p){
            // 室內剖開看的時候，鏡頭和店之間不畫雨，免得像店裡在下雨
            return (lid>100. && dot(p.xz,cameraPosition.xz)>0.) ||
                (abs(p.x)<8.15 && abs(p.z)<8.15 && p.y<lid) ||
                (p.x>8. && p.x<11. && p.z>-2.6 && p.z<8.4 && p.y<2.95) ||
                (p.x>5.3 && p.x<7.8 && p.z>-17.35 && p.z<-8.4 && p.y<2.95);
        }`;
    const wetMesh=(count,quad,vertexShader,fragmentShader)=>{
        const g=new T.InstancedBufferGeometry(), seed=new Float32Array(count*4);
        g.setAttribute('position',new T.BufferAttribute(new Float32Array(quad),3)); g.setIndex([0,1,2,0,2,3]);
        for(let i=0;i<seed.length;i++)seed[i]=Math.random();
        g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));
        const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:rainU,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide}));
        m.frustumCulled=false; m.visible=false; m.renderOrder=5; scene.add(m); return m;
    };
    const shower=wetMesh(RAIN,[-1,0,0, 1,0,0, 1,1,0, -1,1,0],`
        attribute vec4 seed; uniform vec3 fall,mid; uniform float span,tilt,px,lid; varying float edge,fadeR;
        ${DRY}
        void main(){
            vec3 p=(fract(seed.xyz+fall*vec3(1.,.8+.4*seed.w,1.)-mid/span)-.5)*span+mid;
            vec3 dir=normalize(vec3(tilt,-1.,0.));
            float len=span*(.016+.014*seed.w);
            vec3 q=p-dir*len*position.y, look=q-cameraPosition;
            float far=length(look);
            q+=normalize(cross(dir,look))*position.x*max(.004,far*px);
            edge=position.y; fadeR=smoothstep(.08*span,.3*span,far);
            gl_Position=(dry(p)||p.y<0.)?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q,1.);
        }`,`
        uniform vec3 color; uniform float alpha; varying float edge,fadeR;
        void main(){ gl_FragColor=vec4(color,alpha*fadeR*(1.-.75*edge)); }`);
    const splash=wetMesh(RING,[-1,0,-1, 1,0,-1, 1,0,1, -1,0,1],`
        attribute vec4 seed; uniform vec3 mid; uniform float clock,lid; varying vec2 uv2; varying float life;
        ${DRY}
        void main(){
            float t=clock*(1.1+.5*seed.w)+seed.z, turn=floor(t); life=fract(t);
            vec2 at=fract(seed.xy+vec2(.37,.61)*turn);
            bool roof=seed.w<.3;
            vec3 p=roof?vec3((at.x-.5)*15.,14.96,(at.y-.5)*15.):vec3((at.x-.5)*44.,.06,(at.y-.5)*44.);
            uv2=position.xz; float r=.05+.17*life;
            gl_Position=(!roof&&dry(p))?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p+position*r,1.);
        }`,`
        uniform vec3 color; uniform float alpha; varying vec2 uv2; varying float life;
        void main(){ float d=length(uv2), ring=smoothstep(.62,.82,d)*(1.-smoothstep(.86,1.,d));
            if(ring<.02)discard; gl_FragColor=vec4(color,alpha*1.3*ring*(1.-life)); }`);
    function updateRain(dt){
        shower.visible=rain>0;
        splash.visible=rain>0 && !room() && floor!==3;
        if(!shower.visible)return;
        const far=camera.position.distanceTo(aim), want=Math.log2(Math.max(20,far*1.5));
        // 範圍用固定級距，縮放鏡頭時雨不會跟著滑動。
        if(Math.abs(want-Math.log2(rainU.span.value))>.65)rainU.span.value=2**Math.round(want);
        const span=rainU.span.value, speed=span*(.26+.1*rain);
        rainU.tilt.value=Math.min(.45,.04+wind*.018);
        if(!calm){
            const f=rainU.fall.value;
            // 垂直方向乘上每滴不同的速度，累計值要夠大才回頭，回頭時才看不出跳動。
            f.y-=dt*speed/span; f.x+=dt*speed/span*rainU.tilt.value;
            if(f.y<-500)f.set(0,0,0);
            rainU.clock.value=(rainU.clock.value+dt)%600;
        }
        rainU.mid.value.copy(aim); rainU.lid.value=room()?1e4:15;
        rainU.px.value=1.5*Math.tan(camera.fov*Math.PI/360)/Math.max(1,renderer.domElement.clientHeight||900);
        rainU.color.value.set('#6f8296').lerp(tint2.set('#c4d2e6'),dark);
        rainU.alpha.value=.55+.15*rain;
        shower.geometry.instanceCount=Math.ceil(RAIN*Math.min(1,.45+.55*rain));
        splash.geometry.instanceCount=Math.ceil(RING*Math.min(1,.35+.65*rain));
    }
    const tint2=new T.Color();
    let last=performance.now();
    const eye = new T.Vector3(), aim = new T.Vector3();
    const ground=v=>!world || Math.hypot(v.x,v.z)<93?0:world.alps.land(v.x,v.z-world.root.position.z);
    const viewCenter = new T.Vector3();
    // 低視角留在該樓外緣，俯視高於樓頂後才可移到平面內。補間途中也檢查。
    function protectCamera(v, center) {
        const basement=floor===4, outdoor=!room();
        const bottom=outdoor?0:heights[floor];
        const top=bottom+(outdoor?19:basement?3.8:floor===1?5.5:4.7);
        const margin=Math.max(.65,camera.near*1.4);
        const w=(basement?12:8.5)+margin, z0=basement?2.6:0, d=(basement?10.6:outdoor?11:9)+margin;
        if(v.y<top+margin && Math.abs(v.x)<w && Math.abs(v.z-z0)<d){
            const dx=v.x-center.x, dz=v.z-center.z;
            const len=Math.hypot(dx,dz);
            if(Math.abs(center.x)>w || Math.abs(center.z-z0)>d){
                // 觀察點已移到店外，沿原路退到同側外牆，避免跳到對面。
                const fx=Math.abs(center.x)>w?(center.x-Math.sign(center.x)*w)/(-dx):0;
                const fz=Math.abs(center.z-z0)>d?(center.z-z0-Math.sign(center.z-z0)*d)/(-dz):0;
                const t=Math.max(0,Math.max(fx,fz)-.001);
                v.x=center.x+dx*t; v.z=center.z+dz*t;
            }
            else if(len<.01 || v.y-center.y>len*1.6 || v.y>top) v.y=top+margin;
            else {
                const ux=dx/len, uz=dz/len;
                const tx=Math.abs(ux)<1e-6?Infinity:(Math.sign(ux)*w-center.x)/ux;
                const tz=Math.abs(uz)<1e-6?Infinity:(Math.sign(uz)*d+z0-center.z)/uz;
                const exit=Math.min(tx,tz)+.001;
                v.x=center.x+ux*exit; v.z=center.z+uz*exit;
            }
        }
        const surface=outdoor?ground(v):bottom;
        v.y=Math.max(v.y,surface+Math.max(1.55,margin*.5)+(v.z<-150?22:0));   // 後面是高山：鏡頭要高過樹頂
    }
    let first=true, settled=false, prepared=false, siteReady=false, warm=0;
    document.addEventListener('visibilitychange',()=>{
        last=performance.now();grace=2;frames=elapsed=locked=0;
    },on);
    function draw(t){
        if(stopped)return;
        if(t-interacted>3000 && t-last<14){requestAnimationFrame(draw);return;}
        const dt=Math.min(.25,(t-last)/1000);last=t;
        if(wheelGoal!==null){
            distance += (wheelGoal-distance)*(1-Math.exp(-18*Math.max(0,dt)));
            if(Math.abs(wheelGoal-distance)<.001){ distance=wheelGoal; wheelGoal=null; }
            dirty=true;
        }
        if (!floor && dirty) {
            inside.F1.visible = inside.F2.visible = inside.F3.visible = distance<95*base;
        }
        const wide=!room();
        if(!loading){
            // 遠山先在獨立群組準備，失敗仍保留店面。
            const pending=new T.Group();
            loading=World105(T,pending,outdoor,true,calm).then(w=>{
                if(stopped){dispose(w.root);return;}
                world=w;scene.add(w.root);w.alps.month(month);
                if(calm)w.alps.run(0,night,tint,dark,0,real);
                dirty=true;
            }).catch(e=>{console.warn('遠山載入失敗',e);dispose(pending);})
              .finally(()=>{splitMaterials();prepared=true;grace=2;});
        }
        if(world){
            world.root.visible=wide;
            if(wide && !calm)world.alps.run(t*.001,night,tint,dark,0,real);
        }
        // 人、車、鳥每秒更新六十到七十幾次就夠順；高更新率螢幕多出來的張數只轉鏡頭
        beat+=dt; const live=beat>=.0115 || !ready, step=Math.min(.25,beat); if(live)beat=0;
        const skyNow=live && (crew || life) ? (cafeSky().now||Date.now())+288e5 : 0;
        if(crew && live){
            state.now=skyNow; state.rain=window.cafeWeather?.rain||0; state.hour=hour; state.open=real; state.night=night;
            if(state.leave===undefined){ const q=new URLSearchParams(location.search); state.leave=q.has('leave'); state.come=real && (q.has('come') || (!q.has('open') && !!window.cafeFresh?.())); }
            state.garage=!floor && !!life && life.garage.door>.02;
            // 外觀近景讓人物依三層外殼的可見狀態繪製，遠景才傳 0。
            state.walkers=life && wide ? life.walkers : null;       // 建築和全景都要看得到園區的人
            state.floor=!floor && inside.F1.visible ? 'all' : crewFloors[floor];
            crew.update(step,state); kitchenView?.update(calm?0:step,floor===5?3:0);
            // 架上的商品有增減，影子跟著重畫，最多一秒一次
            if(floor===1 && crew.live.moved && (goodsShade=(goodsShade||0)+dt)>1){goodsShade=0;crew.live.moved=false;renderer.shadowMap.needsUpdate=true;}
            if(crew.live.shift.lit!==open)light();
            if(!floor)shell.B1.visible=state.garage;       // 車庫門開著才看得到裡面
        }
        if(life && live){
            Object.assign(lively,{depot:crew?.live.depot,hour,open:real && crew?.live.shift.mode!=='come',calm,show:wide,basement:floor===4,now:skyNow,wind:wind||0,rain:window.cafeWeather?.rain||0,
                crowd:crew?.live.crowd.door??.8,seats:crew?.live.crowd.seats??.75});
            life.update(step,lively);
            const gate=shell.surface.userData.door, up=life.garage.door;       // 車庫門往上捲
            if(gate && gate.userData.up!==up){gate.userData.up=up;gate.scale.y=Math.max(.02,1-up);gate.position.y=3.07*(1-gate.scale.y);renderer.shadowMap.needsUpdate=!inGarage();}
            park.userData.fountain?.update(calm?0:step,undefined,dark);
            outdoor.river.night.value=dark; outdoor.river.sky.value.copy(tint);
        }
        front.update(dt,crew?.live,floor===0?0:crewFloors[floor],calm,crew?.live.shift.booted ? !crew.live.shift.lit || crew.live.shift.mode==='leave' : !real);
        if(dirty || !settled){
            if(dirty){
                camera.near=Math.max(.2,Math.min(16,distance*.04,1.8+14.2*T.MathUtils.smoothstep(el,0,.12)));
                camera.fov=floor===3?T.MathUtils.lerp(22,36,clamp((distance-145*base)/400)):22;
                // 直向外觀保持原本的取景寬度，鏡頭停在前景樹木之前。
                if (!floor && 66*base>110) camera.fov=360/Math.PI*Math.atan(Math.tan(11*Math.PI/180)*66*base/110);
                camera.updateProjectionMatrix();
                const x=Math.sin(az),z=Math.cos(az);
                viewCenter.copy(target);
                const level=1-T.MathUtils.smoothstep(el,0,.12);
                const baseY=wide?ground(target):heights[floor];
                viewCenter.y=T.MathUtils.lerp(target.y,Math.max(baseY+.4,baseY+1.55+lift),level);
                eye.set(x*Math.cos(el),Math.sin(el),z*Math.cos(el)).multiplyScalar(distance).add(viewCenter);
                protectCamera(eye,viewCenter);
                if(level>0) viewCenter.y+=level*(eye.y-viewCenter.y-distance*Math.sin(el));
                scene.fog.near=distance*(1-.5*mist);
                scene.fog.far=distance+(wide?1000:90)*(1-.87*mist);
                dirty=false;
            }
            const smooth=first || calm?1:1-Math.exp(-12*dt);
            first=false;
            camera.position.lerp(eye,smooth);
            aim.lerp(viewCenter,smooth);
            protectCamera(camera.position,aim);
            settled=camera.position.distanceToSquared(eye)+aim.distanceToSquared(viewCenter)<1e-6;
            if(settled){camera.position.copy(eye);aim.copy(viewCenter);}
            camera.lookAt(aim);skyDome.position.copy(camera.position);
            const angle=Math.atan2(camera.position.x-aim.x,camera.position.z-aim.z);
            cut.set(Math.sin(angle),Math.cos(angle),room()?1:1e4,heights[floor]+.75);
            projectPins();
        }
        facade.update({distance:camera.position.distanceTo(aim)/base,night:dark,open,floor,cloud:window.cafeWeather?.cloud,dt});
        updateRain(dt);
        // 開場前先讓顯示卡在背景把材質備好，畫面不會整個卡住；太久就直接畫
        if(!ready && prepared && !warm){
            warm=1; const go=()=>{ warm=2; };
            try{renderer.compileAsync(scene,camera).then(go,go);}catch(e){go();}
            setTimeout(go,15000);
        }
        if(ready || warm===2)renderer.render(scene,camera);
        if(!ready && warm===2){
            ready=true;
            document.body.classList.remove('no-3d');
            document.body.classList.add('ready');
        }
        if(!siteReady)siteReady=document.body.matches('.open-now,.no-site');
        if(!fixed && ready && siteReady && !document.hidden && (grace-=dt)<0){
            if(Math.abs(dt-1/30)<.003)locked++;
            elapsed+=dt; frames++;
            if(frames>=60 || elapsed>4){
                const avg=elapsed/frames, saver=locked>frames*.8;
                frames=elapsed=locked=0;
                if(!saver && avg>.028 && level<3){level++;quality();grace=1;}
                else if(avg>.09 && level===3)return fail();
            }
        }
        requestAnimationFrame(draw);
    }
    if(window.cafeMenu)window.CafeScene.menu(window.cafeMenu);
    cafeReady();requestAnimationFrame(draw);
}
try {start();} catch(e){console.error(e);fail();}
})();
