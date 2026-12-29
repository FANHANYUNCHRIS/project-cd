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
    renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', fail);
    const off = new AbortController(), on = { signal: off.signal };
    const fixed = ask.has("level"); let level = fixed ? Math.max(0, Math.min(3, parseInt(ask.get("level")) || 0)) : 1;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 0.1, 3000);
    const hemi = new T.HemisphereLight('#ffffff', '#e4e6ec', 1.5), sun = new T.DirectionalLight('#fffaf3', 2.0);
    sun.position.set(9, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(LEVEL[level].map, LEVEL[level].map);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 60 });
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

    const kit = Kit105(T), outdoor = Kit105(T), park = Park105(T, outdoor);
    // 在屋頂合批之前分出可動鐵板。
    const shell = Shell105(T, {...kit, builder(name) {
        const b = kit.builder(name);
        if (name === 'R') {
            const slab = b.slab;
            b.slab = (m, ...args) => m === 'steel' && args[1] === -.08 ? b : slab(m, ...args);
        }
        return b;
    }});
    const inside = Inside105(T, kit), house = shell.R;
    // 地下室隱藏時，從井底封住一樓樓梯孔，不蓋住踏步。
    const well = kit.builder('樓梯井底').plan('floor', .37, .37, 5.43, 3.13, -.48, .10).done();
    well.children[0].castShadow = false;
    shell.F1.add(well);
    const lid = kit.builder('鐵板門').box('steel',0,-.08,.675,3.2,.08,1.35).done();
    lid.position.set(-4.2,0,-6.2);
    house.add(lid);
        const emblem = new T.TextureLoader().load('images/unicorn-logo-white.png');
        emblem.colorSpace = T.SRGBColorSpace;
        emblem.anisotropy = 4;
        const crest = new T.Mesh(new T.PlaneGeometry(5.2, 5.2), new T.MeshBasicMaterial({
            map: emblem, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        }));
        crest.rotation.x = -Math.PI / 2;
        crest.position.set(0, .065, 0.3);
        house.add(crest);

    const floors = {B1:shell.B1,1:shell.F1,2:shell.F2,3:shell.F3,R:house};
    scene.add(...Object.values(shell), ...Object.values(inside), park);
    const pools = park.getObjectByName('園區柔光');
    const stock = [];
    inside.F1.traverse(o => { if (/^(蛋糕|出爐麵包|豆袋|禮盒)/.test(o.name)) stock.push(o); });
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
    const fill = new Set();
    for (const g of Object.values(inside)) g.traverse(o => {
        if (o.isMesh && !o.material.emissive.getHex()) fill.add(o.material);
    });
    let world, loading, crew, floor = 0, night, open, hour, month, dark, rain;
    const tint = new T.Color();
    function light() {
        const s = window.cafeSky(), w = window.cafeWeather || { cloud: 0.3, rain: 0, fog: 0, wind: 2 }, d = clamp((s.alt + 6) / 14), gold = Math.exp(-(((s.alt - 3) / 7) ** 2)) * (1 - w.cloud * 0.85), gray = w.cloud * d, wetness = Math.min(1, w.rain * 1.6);
        hemi.intensity = 0.5 + 1 * d + 0.75 * gray - 0.15 * wetness * d; hemi.color.copy(mix('#8fa3c8', '#ffffff', d)).lerp(new T.Color('#ffd9c2'), gold * 0.5);
        const high = Math.max(s.alt, 14) * Math.PI / 180, az = s.az * Math.PI / 180;
        if (s.alt > -4) { sun.position.set(Math.sin(az) * Math.cos(high), Math.sin(high), -Math.cos(az) * Math.cos(high)).multiplyScalar(34); sun.intensity = 0.2 + 2.1 * clamp((s.alt + 4) / 14) * (1 - 0.78 * w.cloud); sun.color.copy(mix('#fffaf3', '#ffab70', gold * 0.8)); }
        else { sun.position.set(14,26,20); sun.intensity=.45*(1-.5*w.cloud); sun.color.set('#9fb4e0'); }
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
        open = cafeOpen(); night = s.dark; dark = 1-d; rain = w.rain;
        tint.copy(mix('#93adb8','#ffffff',d));
        world?.alps.month(month);
        stock.forEach(o => o.visible = open);
        kit.mat.light.emissiveIntensity = open ? 1.6 : .05;
        outdoor.mat.light.emissiveIntensity = 2*dark;
        outdoor.mat.asphalt.roughness = 1-.6*wetness;
        kit.mat.cyan.emissive.copy(kit.mat.cyan.color);
        kit.mat.cyan.emissiveIntensity = dark;
        walls.get(kit.mat.light).emissiveIntensity = kit.mat.light.emissiveIntensity;
        const glass = walls.get(kit.mat.glass);
        glass.emissive.set(0xffffff);
        glass.emissiveIntensity = dark*(open ? .14 : .01);
        for (const m of fill) {
            m.emissive.copy(m.color);
            m.emissiveIntensity = (open ? .52 : .018)*dark;
        }
        outdoor.mat.pool.emissiveIntensity = dark;
        outdoor.mat.pool.opacity = .32*dark;
        pools.visible = dark > .01;
        renderer.shadowMap.needsUpdate = true;
    }
    const names = [null,'F1','F2',null,'B1','F3'], heights = [8,0,5.5,0,-3.8,10.2];
    const target = new T.Vector3(), ray = new T.Raycaster(), hit = new T.Vector3();
    let az, el, distance, base, crossing=false, wanted = 0, frames = 0, elapsed = 0, grace = 2;
    const room = () => names[floor];
    const crewFloors = [0,1,2,0,'B1',3];
    const reset = () => {
        az = floor === 3 ? .52 : 0;
        el = room() ? .92 : floor === 3 ? .34 : .12;
        target.set(0, heights[floor]+(room() ? .6 : 0), floor===4 ? 2 : 0);
        base = Math.max(1,1/camera.aspect);
        distance = floor===3 ? 720 : (floor===4 ? 68 : room() ? 54 : 66)*base;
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
    const walls = new Map();
    for (const key of names.filter(Boolean)) shell[key].traverse(o => {
        if (!o.isMesh) return;
        if (!walls.has(o.material)) {
            const m = o.material.clone();
            m.onBeforeCompile = shader => {
                shader.uniforms.cut105 = {value:cut};
                shader.fragmentShader = 'uniform vec4 cut105;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
                    #include <clipping_planes_fragment>
                    vec3 pos105 = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
                    if(pos105.y > cut105.w && dot(pos105.xz,cut105.xy)>cut105.z) discard;
                `);
            };
            if (['wall','white'].includes(m.name)) {
                const clip = m.onBeforeCompile;
                m.onBeforeCompile = shader => {
                    clip(shader);
                    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
                        float foot = pos105.y - (cut105.w - .75);
                        if (cut105.z < 100.) {
                            if ((vec4(normal,0.) * viewMatrix).y > .9) outgoingLight *= .72;
                            else outgoingLight *= .78 + .22*smoothstep(0.,.24,foot);
                        }
                        #include <opaque_fragment>
                    `);
                };
            }
            if (['wall','white','floor','ceil','grey','dark','matte'].includes(m.name)) fill.add(m);
            walls.set(o.material,m);
        }
        o.material = walls.get(o.material);
    });
    function show(n, wheel) {
        const prev = distance, angle = az, pitch = el, was = room();
        floor = n;
        reset();
        if (crossing && wheel && !was && !room()) { distance=prev; az=angle; el=pitch; }
        crossing=false;
        for (const [key,g] of Object.entries(shell)) {
            g.visible = room() ? key===room() || (key==='surface' && n!==4) : key!=='B1';
            g.traverse(o => { if(o.name==='ceiling') o.visible = key!==room(); });
        }
        for (const [key,g] of Object.entries(inside)) g.visible = key===room() || (n===0 && distance<95*base);
        park.visible = n!==4;
        backing.visible = !!room() && n!==4;
        baseGround.visible = !!room();
        lower.visible = n===2 || n===5;
        lower.position.y = heights[n];
        sun.castShadow = n!==3;
        renderer.shadowMap.needsUpdate = true;
        grace=1; frames=elapsed=0;
        return true;
    }
    // 平面圖的中心、寬深、高度。左櫃放可訂購的磅蛋糕。
    const zones = {
        1:[['beans',8,6,8,.95,1.6],['beans',5,8.37,1.4,.8,1],['cart',6.4,8.37,1.2,.9,1.15],
           ['cart',15.3,8,.7,2.6,1.2],['product',7.85,8.37,1.5,.8,1.2],['sweets',10.1,8.37,3,.8,1.2],
           ['beans',.74,11.72,.65,3.1,2],['gifts',3.12,13.65,5.4,.65,1.1],
           ['bread',14,9.16,1.9,.65,2],['bread',15.26,11.4,.65,3.7,2],['bread',12.88,13.65,5.35,.65,1],['bread',12,11.4,2.4,1.1,1.1]],
        5:[['office',2.7,10,5.4,11,2],['roast',8,10,5.2,11,2.2],['recipe',13.3,10,5.4,11,2.2]],
        0:[['in1',8,8,16,16,5.5],['in2',8,8,16,16,4.7,5.5],['in3',8,8,16,16,4.7,10.2]]
    };
    const boxes = {};
    for (const [n,list] of Object.entries(zones)) boxes[n]=list.map(([key,x,z,w,d,h,y])=>{
        const bottom = y ?? heights[n]*(+n!==0);
        return {key,box:new T.Box3(new T.Vector3(x-8-w/2,bottom,z-8-d/2),new T.Vector3(x-8+w/2,bottom+h,z-8+d/2))};
    });
    function pick(e) {
        ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
        if (!room() && camera.position.y>14.9 && ray.intersectObject(lid,true).length) return 'lid';
        let near=Infinity, key;
        for(const item of boxes[floor] || []) if(ray.ray.intersectBox(item.box,hit)){
            const d=hit.distanceTo(camera.position);
            if(d<near){near=d;key=item.key;}
        }
        return key;
    }
    function turn(x,y=0){ az+=x; el=T.MathUtils.clamp(el+y,room() ? .22 : .04,1.54); }
    function magnify(f){
        distance=T.MathUtils.clamp(distance*f,3,780);
        if(room() && distance>82*base) cafeGo(0);
        else if(!floor && distance<43*base) cafeGo(-1);
        else if(!floor && distance>145*base) { crossing=true; cafeGo(3); }
        else if(floor===3 && distance<145*base) { crossing=true; cafeGo(0); }
    }
    function pan(dx,dy){
        const s=distance*.39/innerHeight;
        target.x-=s*(Math.cos(az)*dx+Math.sin(az)*dy);
        target.z-=s*(-Math.sin(az)*dx+Math.cos(az)*dy);
    }
    const pointers=new Map();
    let tap=-Infinity;
    stage.addEventListener('contextmenu',e=>e.preventDefault(),on);
    stage.addEventListener('wheel',e=>{ e.preventDefault();magnify(Math.exp(e.deltaY*.001)); },{...on,passive:false});
    stage.addEventListener('pointerdown',e=>{
        stage.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button,moved:false});
        if(e.button===1)e.preventDefault();
    },on);
    stage.addEventListener('pointermove',e=>{
        const p=pointers.get(e.pointerId);
        if(!p){stage.style.cursor=pick(e)?'pointer':'';return;}
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        if(!p.moved && Math.hypot(dx,dy)<4)return;
        p.moved=true;
        if(pointers.size===2){
            const other=[...pointers.values()].find(q=>q!==p);
            other.moved=true;
            magnify(Math.hypot(other.x-p.x,other.y-p.y)/Math.max(1,Math.hypot(other.x-e.clientX,other.y-e.clientY)));
            pan(dx/2,dy/2);
        }else if(p.button===1)pan(dx,dy);
        else if(p.button===2 || e.pointerType==='touch')turn(-dx*.005,dy*.005);
        p.x=e.clientX;p.y=e.clientY;
    },on);
    stage.addEventListener('pointercancel',e=>pointers.delete(e.pointerId),on);
    stage.addEventListener('pointerup',e=>{
        const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
        if(!p || p.moved || p.button!==0)return;
        const key=pick(e);
        if(e.timeStamp-tap<350 && key!=='lid') { openPanel(null); reset(); }
        else if(key==='lid') wanted=wanted?0:-1.45;
        else openPanel(key);
        tap=key?-Infinity:e.timeStamp;
    },on);
    function size(){
        renderer.setPixelRatio(Math.min(devicePixelRatio,LEVEL[level].dpr));
        renderer.setSize(innerWidth,innerHeight);
        camera.aspect=innerWidth/innerHeight;
        camera.updateProjectionMatrix();
    }
    function quality(){
        document.body.dataset.level=level;
        renderer.shadowMap.autoUpdate=false;
        renderer.shadowMap.needsUpdate=true;
        sun.shadow.map?.dispose(); sun.shadow.map=null;
        sun.shadow.mapSize.setScalar(LEVEL[level].map);
        size();
    }
    release=()=>{off.abort();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});renderer.dispose();};
    addEventListener('resize',()=>{size();reset();},on);
    quality();show(0);light();
    let focused=false;
    function focus(k){
        if(!k){
            if(focused)reset();
            focused=false;
            return;
        }
        focused=true;
        const item=boxes[floor]?.find(i=>i.key===(k==='goods'?'product':k));
        if(item){item.box.getCenter(target);distance=(floor===5?27:16)*base;el=.8;}
    }
    window.CafeScene={floor:show,at:()=>floor,turn,magnify,front:reset,home:()=>{cafeGo(0);reset();},light,focus,
        menu(m){window.cafeMenu=m;},flavor(i,zoom){if(zoom)focus('product');}};
    function attach(){
        if(!window.Crew105 || stopped || crew)return;
        crew=Crew105(T,{floors,kit,calm});
        if(crew.root && !crew.root.parent)scene.add(crew.root);
    }
    // 人物檔由整合時載入，沒有該全域函式也可獨立預覽。
    attach();
    if (!crew) document.addEventListener('load',e=>{
        if (e.target.tagName==='SCRIPT' && window.Crew105) attach();
    },{capture:true,signal:off.signal});
    const state={}, drops=new T.BufferGeometry(), xyz=new Float32Array(900*3);
    for(let i=0;i<xyz.length;i++)xyz[i]=(Math.random()-.5)*40;
    drops.setAttribute('position',new T.BufferAttribute(xyz,3));
    const shower=new T.Points(drops,new T.PointsMaterial({color:0xdceaff,size:.045,transparent:true,opacity:.65}));
    scene.add(shower);
    let last=performance.now();
    const eye = new T.Vector3(), aim = new T.Vector3();
    let first = true;
    function draw(t){
        if(stopped)return;
        const dt=Math.min(.25,(t-last)/1000);last=t;
        if (!floor) {
            inside.F1.visible = inside.F2.visible = inside.F3.visible = distance<95*base;
        }
        // 室內向下看時，視錐通常只到園區。平視或平移到外圍才需要山。
        const wide = !room() && (distance>90 || el<.4 || Math.hypot(target.x,target.z)>50);
        if(wide && !loading)loading=World105(T,scene,Kit105(T),true,calm).then(w=>{
            // 山景裁切時雲尚未定位，初始矩陣全在園區內。恢復舊版唯一的動態雲批次。
            w.root.traverse(o => {
                if (o.isInstancedMesh && Array.isArray(o.userData.at))
                    o.count = Math.min(o.userData.at.length, o.instanceMatrix.count);
            });
            world=w;w.alps.month(month);grace=2;
        }).catch(e=>{console.error(e);fail();});
        if(world){
            world.root.visible=wide;
            if(wide)world.alps.run(calm?0:t*.001,night,tint,dark,0);
        }
        if(crew){
            state.hour=hour; state.open=open; state.night=night;
            state.floor=crewFloors[floor];
            crew.update(dt,state);
        }
        const x=Math.sin(az),z=Math.cos(az);
        const smooth = first || calm ? 1 : 1-Math.exp(-12*dt);
        first = false;
        eye.set(x*Math.cos(el),Math.sin(el),z*Math.cos(el)).multiplyScalar(distance).add(target);
        camera.position.lerp(eye,smooth);
        aim.lerp(target,smooth);
        camera.lookAt(aim);skyDome.position.copy(camera.position);
        const angle = Math.atan2(camera.position.x-aim.x,camera.position.z-aim.z);
        cut.set(Math.sin(angle),Math.cos(angle),room()?1:1e4,heights[floor]+.75);
        scene.fog.near=distance*(1-.5*mist);
        scene.fog.far=distance+(wide?550:90)*(1-.87*mist);
        if(lid.rotation.x!==wanted){
            lid.rotation.x=T.MathUtils.damp(lid.rotation.x,wanted,9,dt);
            if(Math.abs(lid.rotation.x-wanted)<.01 || calm){lid.rotation.x=wanted;renderer.shadowMap.needsUpdate=true;}
        }
        shower.visible=rain>0 && !room() && floor!==3;
        if(shower.visible){
            shower.position.copy(camera.position);
            drops.setDrawRange(0,Math.ceil(900*rain));
            for(let i=1;i<xyz.length;i+=3)xyz[i]=xyz[i]<-20?20:xyz[i]-dt*18;
            drops.attributes.position.needsUpdate=true;
        }
        renderer.render(scene,camera);
        if(!document.body.classList.contains('ready')){
            document.body.classList.remove('no-3d');
            document.body.classList.add('ready');
        }
        if(!fixed && !document.hidden && (grace-=dt)<0){
            elapsed+=dt; frames++;
            if(frames>=60 || elapsed>4){
                const avg=elapsed/frames;frames=elapsed=0;
                if(avg>.028 && level<3){level++;quality();grace=1;}
                else if(avg>.09 && level===3)return fail();
            }
        }
        requestAnimationFrame(draw);
    }
    cafeReady();requestAnimationFrame(draw);
}
try {start();} catch(e){console.error(e);fail();}
})();
