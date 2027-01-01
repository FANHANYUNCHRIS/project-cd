/* 105 新店、新園區共用工具。單位公尺，店中心在原點，+x 右、+z 店前面、+y 上，1 樓地面 y=0。
   const k = Kit105(THREE); const b = k.builder('名字'); b.box(...); const group = b.done();
   同材質的零件會自動合成一個，重複的東西用 b.many，畫面才會順。不要自己 new Mesh，也不要自己做材質。 */
window.Kit105 = function (T) {
    const M = (c, r, m, x) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m || 0 }, x));
    const lit = (c, i) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .5 });
    const mat = {
        white: M(0xf4f5f6, .55), umWhite: M(0xd8dadc, .6), wall: M(0xffffff, .8), floor: M(0xf7f8f9, .35), ceil: M(0xffffff, .9), black: M(0x17181b, .45, .2), matte: M(0x202226, .8), grey: M(0xc4c8ce, .6), dark: M(0x5b6068, .7), steel: M(0xc9ccd1, .3, .8), mirror: M(0xe8ecef, .05, 1),
        glass: M(0xcfe8ee, .05, 0, { transparent: true, opacity: .2, depthWrite: false, side: 2 }), frost: M(0xeaf2f4, .6, 0, { transparent: true, opacity: .72 }), screen: lit(0x1b2a30, .5), light: lit(0xffffff, 1.6), lightCyan: lit(0x3CCFD3, 1), lightWarm: lit(0xffd9a8, 1.6), green: M(0x22915a, .6), red: M(0xd8343a, .5),
        cyan: M(0x3CCFD3, .5), pink: M(0xF5B8C9, .5), kraft: M(0xc79a63, .75), bread: M(0xc98a45, .8), cream: M(0xf6ead2, .7), coffee: M(0x4a2f20, .7),
        asphalt: M(0x55585e, .95), parking: M(0x55575a, .98), paving: M(0xe9e6df, .9), curb: M(0xcfd1d3, .9), tactile: M(0xe3b341, .8), turf: M(0x74ad55, 1), lineW: M(0xffffff, .8), lineY: M(0xe8b92d, .8), stone: M(0x9da1a3, .95), grass: M(0x7fbf5a, 1), grass2: M(0x68ab4d, 1), hedge: M(0x3d7f43, 1), leaf: M(0x4f9a4c, 1), leaf2: M(0x7bb553, 1), leaf3: M(0x2f7049, 1), trunk: M(0x7a6250, 1), soil: M(0x6b5140, 1), flowerP: M(0xf2a9c0, .9), flowerW: M(0xffffff, .9), orange: M(0xf0902f, .8), water: M(0xffffff, .29, 0), deck: M(0xdfe1e4, .85), blue: M(0x2b66c9, .7)
    };
    mat.footShade = new T.MeshBasicMaterial({color:0x151820, transparent:true, opacity:.14, depthWrite:false});
    // 人物共用材質副本，以每個實例的覆蓋率淡出，保留原尺寸與深度遮擋。
    const fading = new Map();
    function fadeInstances(mesh, cap) {
        const source = mesh.material;
        if (!fading.has(source)) {
            const m = source.clone();
            m.onBeforeCompile = shader => {
                shader.vertexShader = 'attribute float visibility105; varying float alpha105;\n' +
                    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nalpha105 = visibility105;');
                shader.fragmentShader = 'varying float alpha105;\n' +
                    shader.fragmentShader.replace('#include <opaque_fragment>', `
                        if (alpha105 < 1. && fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) >= alpha105) discard;
                        #include <opaque_fragment>`);
            };
            fading.set(source, m);
        }
        mesh.material = fading.get(source);
        mesh.geometry.setAttribute('visibility105', new T.InstancedBufferAttribute(new Float32Array(cap), 1));
    }
    mat.pool = lit(0xfff3dc, 1);
    Object.assign(mat.pool, {opacity:0, transparent:true, depthWrite:false, blending:T.AdditiveBlending});
    mat.pool.onBeforeCompile = s => {
        s.vertexShader = 'varying vec2 poolUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\npoolUV = position.xz;');
        s.fragmentShader = 'varying vec2 poolUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
            'diffuseColor.a *= pow(max(0.,1.-length(poolUV)),2.);\n#include <opaque_fragment>');
    };
    /* 風：樹和綠籬照風力擺，越高擺越多，整片林子像波浪一樣傳過去。power 0～2.4 由 life.js 照即時風速給，time 是累計的擺動進度 */
    const wind = {time:{value:0}, power:{value:0}}, river = {time:{value:0}, rain:{value:0}, night:{value:0}, sky:{value:new T.Color('#a9d8ee')}};
    ['leaf','leaf2','leaf3','hedge','trunk'].forEach(key => {
        const m = mat[key], was = m.onBeforeCompile;
        m.customProgramCacheKey = () => 'wind105';
        m.onBeforeCompile = (s, r) => {
            was.call(m, s, r); s.uniforms.windT = wind.time; s.uniforms.windP = wind.power;
            s.vertexShader = 'uniform float windT, windP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
                {
                    vec3 dir = vec3(.86,0.,.5), at = transformed;
                    #ifdef USE_INSTANCING
                        at = instanceMatrix[3].xyz; dir = dir*mat3(instanceMatrix)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
                        float tall = max(0., transformed.y*length(instanceMatrix[1].xyz) + at.y - .8);
                    #else
                        float tall = max(0., transformed.y - .3);
                    #endif
                    float ph = windT*1.5 - dot(at.xz,vec2(.11,.065));
                    float sway = .55 + .6*sin(ph) + .25*sin(ph*2.3 + at.x*.7);
                    transformed += dir*(sway*windP*min(.62, tall*tall*.0078));
                    transformed += normal*(.018*min(1.4,windP*1.6)*sin(windT*6. + dot(transformed,vec3(3.1,2.3,2.7)) + at.x));      // 葉子細細抖
                }`);
        };
    });
    ['asphalt','parking','paving','deck','curb','stone','tactile','grass','grass2','turf'].forEach(key => {
        const m = mat[key];
        m.customProgramCacheKey = () => 'surface105-' + key;
        m.onBeforeCompile = s => {
            s.vertexShader = 'varying vec3 vSurface105;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
                vec4 surfWorld105 = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                surfWorld105 = instanceMatrix * surfWorld105;
                #endif
                vSurface105 = (modelMatrix * surfWorld105).xyz;`);
            s.fragmentShader = `varying vec3 vSurface105;
                float hash105(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
                ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
                vec2 p = vSurface105.xz; float dist = length(cameraPosition.xz - p); float fade = 1.0 - smoothstep(65.0, 190.0, dist); float aa = max(fwidth(p.x), fwidth(p.y));
                float grain = (hash105(floor(p * 7.0))-.5) * (1.0-smoothstep(.08,.24,aa));
                float fine = (hash105(floor(p * 23.0))-.5) * (1.0-smoothstep(.025,.07,aa));
                ${key === 'asphalt' ? `
                    float grit = grain * .060 + fine * .035;
                    float rFront = length(p), rBack = length(p-vec2(.20,-46.5));
                    float ringR = rFront > 68.0 && rFront < 84.0 ? rFront : rBack;
                    float ringMask = smoothstep(66.0,70.0,ringR)*(1.0-smoothstep(82.0,86.0,ringR));
                    float wheel = exp(-pow((ringR-73.55)*2.15,2.0)) + exp(-pow((ringR-78.45)*2.15,2.0));
                    float straightWheel = exp(-pow((p.x+13.8)*2.0,2.0)) + exp(-pow((p.x-14.2)*2.0,2.0));
                    float lane = mix(straightWheel, wheel, ringMask)*.018;
                    diffuseColor.rgb *= 1.0 + fade*(grit-lane);` : ''}
                ${key === 'parking' ? `float pore = (hash105(floor(p * 4.5))-.5) * (1.0-smoothstep(.12,.32,aa)); diffuseColor.rgb *= 1.0 + fade*(pore*.10 + fine*.05);` : ''}
                ${key === 'paving' || key === 'deck' ? `
                    vec2 tile = p / vec2(1.2,.6); float row = floor(tile.y);
                    tile.x += mod(row,2.0)*.5;
                    vec2 edge = abs(fract(tile)-.5);
                    float seamDist = min(edge.x*1.2,edge.y*.6);
                    float joint = 1.0-smoothstep(.004+aa*.8,.012+aa,seamDist);
                    diffuseColor.rgb *= 1.0-fade*joint*.045;
                    diffuseColor.rgb *= 1.0+fade*(grain-.5)*.018;
                    float fountainR = length(p-vec2(0.0,40.0));
                    float roundMask = (1.0-smoothstep(12.0,13.2,fountainR));
                    float ringJoint = 1.0-smoothstep(.008+aa,.025+aa,abs(fract(fountainR/.6)-.5)*.6);
                    float spoke = 1.0-smoothstep(.006+aa,.018+aa,abs(sin(atan(p.y-40.0,p.x)*fountainR/.6))*.6);
                    float radial = max(ringJoint,spoke)*roundMask;
                    diffuseColor.rgb *= 1.0-fade*radial*.045;` : ''}
                ${key === 'curb' || key === 'stone' ? `diffuseColor.rgb *= 1.0 + fade*(grain-.5)*.035;` : ''}
                ${key === 'tactile' ? `vec2 bump = abs(fract(p*5.0)-.5); float dotBump = 1.0-smoothstep(.13,.23,length(vec2(.5)-bump)); diffuseColor.rgb *= 1.0 - fade*(.10 - dotBump*.24)*(1.0-smoothstep(.05,.14,aa));` : ''}
                ${key === 'grass' || key === 'grass2' ? `float tuft = sin(p.x*.21+sin(p.y*.17)*1.6)*sin(p.y*.19+sin(p.x*.13)*1.8); diffuseColor.rgb *= vec3(1.0+tuft*.05, 1.0+tuft*.035, 1.0+tuft*.02)*(1.0+fade*(grain*.10+fine*.10));` : ''}
                ${key === 'turf' ? `vec2 cell = abs(fract(p/vec2(.30,.30))-.5); float bar = smoothstep(.30-aa*2.,.36+aa*2.,max(cell.x,cell.y)); diffuseColor.rgb = mix(diffuseColor.rgb*(1.0+fine*.12), vec3(.62,.62,.59)*(1.0+grain*.08), mix(.45,bar,1.0-smoothstep(.10,.30,aa)));` : ''}`);
        };
    });
    /* 環河：從 12 點鐘分兩邊流到 6 點鐘。淺灘看得到河床，中間深，水紋順著流、岸邊碎浪、下雨有雨圈、晚上映燈 */
    mat.river = new T.MeshStandardMaterial({color:0xffffff, roughness:.34, metalness:0});
    // 池塘沿用環河的天色、雨量與時鐘。靜水波速較慢，依當地岸線算深淺。
    mat.water.customProgramCacheKey = () => 'pond150';
    mat.water.onBeforeCompile = s => waterShader(s, true);
    mat.river.onBeforeCompile = s => waterShader(s, false);
    // 12 點鐘的河口：瀑布流進環河的喇叭口，z 這個位置的半寬（公尺）。下面的水、park.js 的岸、world.js 的地形共用
    const inlet = z => { const t = Math.min(1, Math.max(0, (z + 96)/5)), u = Math.min(1, Math.max(0, (z + 101.2)/4)); return 3.4 + 1.8*u*u*(3 - 2*u) + 2.8*t*t*(3 - 2*t); };
    function waterShader(s, pond) {
        Object.assign(s.uniforms, {rvT:river.time, rvRain:river.rain, rvNight:river.night, rvSky:river.sky});
        s.vertexShader = (pond ? '' : 'attribute vec2 flow105; ') + 'varying vec2 vFlow; varying vec3 vSee;\n' + s.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nvFlow = ' + (pond ? 'transformed.xz' : 'flow105') + '; vSee = (modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = `uniform float rvT, rvRain, rvNight; uniform vec3 rvSky; varying vec2 vFlow; varying vec3 vSee;
            float h2(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
            float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
            vec4 flowing(vec2 f, float t){ float wob = vn(vec2(f.x*.16,f.y*.5))-.5, y = f.y+wob*1.2, a = vn(vec2((f.x-t*.95)*.55,y*2.1));
                return vec4(a, vn(vec2((f.x-t*.62)*1.25+7.,y*4.2+a*1.3)), vn(vec2((f.x-t*1.3)*.2,y*1.3+3.)), wob); }
            ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            float glint = 0.; vec3 rimGlow = vec3(0.);
            {
                float tick = rvT * ${pond ? '0.24' : '1.0'};
                float far = clamp(length(vSee-cameraPosition)/260.,0.,1.), e = 1.-abs(vFlow.y)/3.3;             // e：0 岸邊、1 河心
                ${pond ? `
                vec2 p = vec2(abs(vFlow.x),vFlow.y-40.);                                     // 噴水池兩邊的靜水鏡池
                float a0 = clamp(atan(p.y,p.x),-.418879,.418879);
                e = 1.-length(p-17.6*vec2(cos(a0),sin(a0)))/1.3;
                e = clamp(e,0.,1.);
                ` : ''}
                vec4 fl = flowing(vFlow,tick); vec2 stone = vFlow; float foot = 0.;
                ${pond ? '' : `
                // 12 點鐘瀑布的水從山上直直進來，再往左右散開；6 點鐘兩邊合起來流出去。中間不留接縫
                if (abs(vSee.x)<13. && abs(vSee.z)>70.) {
                    float ax = abs(vSee.x), north = step(vSee.z,0.), m = 1.-smoothstep(1.5,12.,ax);
                    vec4 f2 = flowing(vec2(vSee.z+(north*2.-1.)*vSee.x*vSee.x/13.,vSee.x),tick*(1.+.5*north));
                    fl = mix(fl,f2,m); stone = vSee.xz;
                    float rr = length(vSee.xz), wide = 3.4+1.8*smoothstep(-101.2,-97.2,vSee.z)+2.8*smoothstep(-96.,-91.,vSee.z);
                    if (north>.5) { e = clamp(min(rr-84.5,max(91.36-rr,wide-ax))/3.3,0.,1.); foot = 1.-smoothstep(-98.6,-95.,vSee.z+(fl.y-.5)*3.); }
                }`}
                ${pond ? 'fl = mix(vec4(.5,.5,.5,0.),fl,.22);' : ''}
                float a = fl.x, b = fl.y, c = fl.z, wob = fl.w;
                float deep = smoothstep(.02,.62,e+wob*.45), w = a*.5+b*.3+c*.2;
                vec3 bed = mix(vec3(.30,.36,.27),vec3(.52,.54,.42),vn(stone*vec2(3.1,3.7))*(1.-far*.6));          // 河床石子
                vec3 water = mix(vec3(.10,.52,.52),vec3(.010,.25,.38),deep);
                ${pond ? 'bed = vec3(.045,.055,.058)*(.85+.3*vn(stone*6.)); water = mix(vec3(.075,.21,.235),vec3(.022,.105,.135),deep);' : ''}
                vec3 k = mix(mix(bed,water,.42),water,smoothstep(0.,.42,deep));
                k *= .82+.42*w; k += vec3(.10,.17,.17)*smoothstep(.60,.78,w)*(.5+.5*deep)*${pond ? '.08' : '1.'};                       // 順流的亮紋
                vec3 look = normalize(cameraPosition-vSee); float fres = pow(1.-clamp(look.y,0.,1.),2.6);
                k = mix(k,rvSky*(.75+.45*c),clamp(.07+fres*.68,0.,.75)*(.75+.5*(b-.5)));                          // 映天空
                float lap = .10+.07*sin(rvT*1.1+vFlow.x*.35)+.16*(b-.5);
                k = mix(k,vec3(.86,.93,.93),(1.-smoothstep(lap*.4,lap+.035,e))*${pond ? '.0' : '.62'});                             // 岸邊碎浪
                k = mix(k,vec3(.86,.93,.93),smoothstep(.72,.92,b*.6+a*.4)*${pond ? '.0' : '.22'}*smoothstep(.1,.4,e));             // 河心偶爾的白花
                k = mix(k,vec3(.90,.97,.98),foot*(.25+.75*smoothstep(.30,.62,a*.5+b*.5)));                            // 瀑布腳下的水花，往外漸漸散掉
                ${pond ? 'rimGlow = rvNight*(.75+.5*w)*(vec3(.30,.62,.66)*exp(-e*4.2)+vec3(.015,.075,.09));      // 晚上石緣下的水中燈，看得出是水' : ''}
                glint = ${pond ? '.25' : '1.'}*smoothstep(.80,.93,a*.42+b*.58)*(1.-rvNight)*(1.-rvRain)*(1.-far*.5);
                if (rvRain>.01) { vec2 q=vSee.xz*1.7, i=floor(q); float r=h2(i), t=fract(rvT*(.9+r*.5)+r*7.); vec2 o=fract(q)-.5-.22*vec2(h2(i+3.)-.5,h2(i+9.)-.5);
                    k += vec3(.22)*rvRain*step(r,.35+.6*rvRain)*(1.-t)*smoothstep(.05,0.,abs(length(o)-t*.36))*(1.-far); }
                diffuseColor.rgb = k*mix(1.,.55,rvNight);
            }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.,.97,.88)*glint*.55 + rimGlow;');
    };
    for (const n in mat) mat[n].name = n;
    const cache = {}, O = new T.Object3D(), flat = g => g.index ? g.toNonIndexed() : g;
    const unit = (key, make) => cache[key] || (cache[key] = flat(make()));
    function merged(list) {
        let n = 0; for (const [g] of list) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new T.Vector3(), q = new T.Matrix3(); let i = 0;
        for (const [g, m] of list) { const p = g.attributes.position, a = g.attributes.normal; q.getNormalMatrix(m); for (let j = 0; j < p.count; j++, i += 3) { v.fromBufferAttribute(p, j).applyMatrix4(m); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; v.fromBufferAttribute(a, j).applyMatrix3(q).normalize(); N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z; } }
        const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); return G;
    }
    function builder(name) {
        const bins = {}, groundItems = [], group = new T.Group(); group.name = name;
        const put = (m, g, x, y, z, ry, sx, sy, sz, rx, rz) => {
            if (!mat[m]) throw Error(name + '：沒有這個材質 ' + m);
            O.position.set(x, y, z); O.rotation.set(rx || 0, ry || 0, rz || 0); O.scale.set(sx || 1, sy || 1, sz || 1); O.updateMatrix();
            const matrix = O.matrix.clone(); (bins[m] = bins[m] || []).push([g, matrix]);
            // 記錄貼地且有實際面積的底面，交給場景合成每層一個陰影網格。
            g.computeBoundingBox();
            const bb = g.boundingBox, p = new T.Vector3(), corners = [];
            for (const ix of [bb.min.x, bb.max.x]) for (const iz of [bb.min.z, bb.max.z]) {
                p.set(ix, bb.min.y, iz).applyMatrix4(matrix); corners.push([p.x, p.y, p.z]);
            }
            const ys = corners.map(q => q[1]), xs = corners.map(q => q[0]), zs = corners.map(q => q[2]);
            const minY = Math.min(...ys), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
            if (w >= .18 && d >= .18 && w <= 4.5 && d <= 4.5 && [0, 5.5, 10.2].some(h => Math.abs(minY - h) < .025))
                groundItems.push({x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,y:minY,w,d});
            return b;
        };
        const b = {
            mat, group, groundItems,
            /* 方塊：中心 x,z，底部 y（不是中心高度），寬 w(x) 高 h(y) 深 d(z)，ry 轉向 */
            box: (m, x, y, z, w, h, d, ry) => put(m, unit('box', () => new T.BoxGeometry(1, 1, 1)), x, y + h / 2, z, ry, w, h, d),
            /* 平面圖座標的方塊：x0,z0,x1,z1 是平面圖的 0～16（左後角為 0,0），自動換算成店中心座標 */
            plan: (m, x0, y0, x1, y1, base, h) => b.box(m, (x0 + x1) / 2 - 8, base, (y0 + y1) / 2 - 8, Math.abs(x1 - x0), h, Math.abs(y1 - y0)),
            /* 圓角方塊（俯視圓角 r） */
            round: (m, x, y, z, w, h, d, r, ry) => put(m, unit('rnd' + [w, h, d, r], () => { const s = new T.Shape(), a = w / 2 - r, c = d / 2 - r; s.absarc(a, c, r, 0, Math.PI / 2); s.absarc(-a, c, r, Math.PI / 2, Math.PI); s.absarc(-a, -c, r, Math.PI, Math.PI * 1.5); s.absarc(a, -c, r, Math.PI * 1.5, Math.PI * 2); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g; }), x, y, z, ry),
            /* 圓柱：底部 y，上半徑可不同 */
            cyl: (m, x, y, z, r, h, r2, seg) => put(m, unit('cyl' + [r, h, r2, seg], () => new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg || 24)), x, y + h / 2, z),
            /* 平放的圓環或圓盤（地面線、噴水池） */
            ring: (m, x, y, z, r0, r1, a0, a1) => put(m, unit('ring' + [r0, r1, a0, a1], () => { const g = new T.RingGeometry(r0, r1, Math.min(96, Math.max(24, Math.ceil(r1 * 16))), 1, a0 || 0, (a1 === undefined ? Math.PI * 2 : a1) - (a0 || 0)); g.rotateX(-Math.PI / 2); return g; }), x, y, z),
            /* 任意形狀的平板：pts=[[x,z],...]，厚 h，頂面在 y+h */
            slab: (m, pts, y, h, holes) => { const V = pts.map(p => new T.Vector2(p[0], -p[1])); if (T.ShapeUtils.isClockWise(V)) V.reverse(); /* 外框要逆時針，開孔內側面才不會反過來變透明 */ const s = new T.Shape(V); for (const q of holes || []) s.holes.push(new T.Path(q.map(p => new T.Vector2(p[0], -p[1])))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return put(m, flat(g), 0, y, 0); },
            /* 弧形帶子（路、河、步道、籬笆）：圓心 cx,cz，半徑 r0～r1，角度用弧度，0 在 +x、往 +z 轉；厚 h */
            arc: (m, cx, cz, r0, r1, a0, a1, y, h) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r1)), P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r1 * Math.cos(a), cz + r1 * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r0 * Math.cos(a), cz + r0 * Math.sin(a)]); } return b.slab(m, P, y, h); },
            /* 圓管：pts=[[x,y,z],...] */
            geo: (m, g) => put(m, flat(g), 0, 0, 0),                       // 現成的幾何，例如甜甜圈的圓環
            tube: (m, pts, r, straight) => { const V = pts.map(p => new T.Vector3(...p)); if (straight || V.length === 2) { for (let i = 1; i < V.length; i++) { const d = V[i].clone().sub(V[i - 1]), g = new T.CylinderGeometry(r, r, d.length(), 10); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); const c = V[i].clone().add(V[i - 1]).multiplyScalar(.5); put(m, flat(g), c.x, c.y, c.z); } return b; } return put(m, flat(new T.TubeGeometry(new T.CatmullRomCurve3(V), V.length * 8, r, 8)), 0, 0, 0); },
            ball: (m, x, y, z, r, sy) => put(m, unit('ico' + r, () => new T.IcosahedronGeometry(r, 2)), x, y, z, 0, 1, sy || 1, 1),
            /* 重複的東西：draw(b) 在原點畫一個，spots=[[x,y,z,ry,scale],...]。椅子、樹、車一律用這個 */
            many: (label, draw, spots) => { const c = builder(label); draw(c); const g = c.done(); for (const o of g.children.slice()) { const I = new T.InstancedMesh(o.geometry, o.material, spots.length); spots.forEach((s, i) => { O.position.set(s[0], s[1], s[2]); O.rotation.set(0, s[3] || 0, 0); O.scale.setScalar(s[4] || 1); O.updateMatrix(); I.setMatrixAt(i, O.matrix); }); I.name = label; I.castShadow = o.castShadow; I.receiveShadow = true; I.computeBoundingSphere(); group.add(I); }
                if (c.groundItems.length && spots.length) {
                    const x0=Math.min(...c.groundItems.map(v=>v.x-v.w/2)), x1=Math.max(...c.groundItems.map(v=>v.x+v.w/2));
                    const z0=Math.min(...c.groundItems.map(v=>v.z-v.d/2)), z1=Math.max(...c.groundItems.map(v=>v.z+v.d/2));
                    for (const s of spots) { const a=s[3]||0, cs=Math.cos(a), sn=Math.sin(a), cx=s[0]+((x0+x1)/2*cs-(z0+z1)/2*sn)*(s[4]||1), cz=s[2]+((x0+x1)/2*sn+(z0+z1)/2*cs)*(s[4]||1), w=(x1-x0)*(s[4]||1), d=(z1-z0)*(s[4]||1); groundItems.push({x:cx,z:cz,y:s[1],w:Math.abs(w*cs)+Math.abs(d*sn),d:Math.abs(w*sn)+Math.abs(d*cs)}); }
                }
                return b; },
            done: () => { group.userData.groundItems = groundItems; for (const m in bins) { const o = new T.Mesh(merged(bins[m]), mat[m]); o.name = name + '-' + m; o.castShadow = !mat[m].transparent && !/light|line|grass|turf|tactile|asphalt|parking|paving/.test(m); o.receiveShadow = true; group.add(o); } return group; }
        };
        return b;
    }
    window.Kit105.wind = wind;                                       // 遠山的樹也用同一陣風
    // 細緻版的磚和牆板是獨立模型。載入時封掉毫米級實縫，避免露出下層與側面。
    function joinPanels(g, material, base) {
        const p=g.attributes.position.array;
        if(material==='floor') {
            const garage=base<0, depth=garage ? .01 : .002, gap=garage ? .0045 : .0024;
            const ids=[];
            for(let j=0;j<p.length;j+=3) {
                const y=p[j+1]-base;
                if(Math.abs(y)<.0005 || Math.abs(y+depth)<.0005) ids.push(j);
            }
            // 只合相鄰板邊，保留排水溝、樓梯井與電梯井。
            for(const axis of [0,2]) {
                const values=[...new Set(ids.map(j=>p[j+axis]))].sort((a,b)=>a-b), snap=new Map();
                for(let i=0;i<values.length;) {
                    const a=i++;
                    while(i<values.length && values[i]-values[a]<gap) i++;
                    const mid=(values[a]+values[i-1])/2;
                    for(let j=a;j<i;j++) snap.set(values[j],mid);
                }
                for(const j of ids) p[j+axis]=snap.get(p[j+axis]);
            }
        } else if(material==='wall') {
            // 同一平面、同一高度的相鄰飾板才接合。記住每個面距左右接縫的公尺數。
            const idx=g.index.array, edges=new Map(), uv=new Float32Array(g.attributes.position.count*2).fill(1);
            for(let i=0;i<idx.length;i+=3) {
                const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
                const axis=p[a]===p[b]&&p[a]===p[c]?2:p[a+2]===p[b+2]&&p[a+2]===p[c+2]?0:-1;
                if(axis<0) continue;
                const lo=Math.min(p[a+axis],p[b+axis],p[c+axis]), hi=Math.max(p[a+axis],p[b+axis],p[c+axis]);
                const y=Math.min(p[a+1],p[b+1],p[c+1]), top=Math.max(p[a+1],p[b+1],p[c+1]);
                if(hi-lo<.05 || hi-lo>1.21 || top-y<.1) continue;
                const key=[axis,p[a+2-axis],y,top].join('/');
                if(!edges.has(key)) edges.set(key,new Map());
                const row=edges.get(key);
                for(const j of [a,b,c]) {
                    const x=p[j+axis];
                    uv[j/3*2]=x-lo+.002; uv[j/3*2+1]=hi-x+.002;
                    if(!row.has(x)) row.set(x,[]);
                    row.get(x).push({j,lo,hi,axis});
                }
            }
            for(const row of edges.values()) {
                const xs=[...row.keys()].sort((a,b)=>a-b);
                for(let i=1;i<xs.length;i++) {
                    const x=xs[i-1],z=xs[i];
                    if(Math.abs(z-x-.004)>.00045) continue;
                    const left=row.get(x),right=row.get(z);
                    if(left[0].hi!==x || right[0].lo!==z) continue;
                    for(const {j,axis,lo,hi} of [...left,...right]) {
                        p[j+axis]=(x+z)/2;
                        const v=j/3*2;
                        uv[v]=Math.max(0,p[j+axis]-lo+.002); uv[v+1]=Math.max(0,hi-p[j+axis]+.002);
                    }
                }
            }
            g.setAttribute('panel105',new T.BufferAttribute(uv,2));
        }
    }
    return { mat, builder, fadeInstances, fading, wind, river, inlet, joinPanels };
};
