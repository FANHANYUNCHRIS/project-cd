// 靜態店內材質。先接原有磚縫、髮絲紋或商品頂點色，再加細節。
window.Surface105 = function (T) {
    const strength = {value:1}, patched = new WeakMap();
    const common = `
varying vec3 sfWorld;
uniform float sfStrength;
float sfHash(vec2 p) {
    vec3 a = fract(p.xyx * vec3(.1031,.103,.0973));
    a += dot(a, a.yzx + 33.33);
    return fract((a.x+a.y)*a.z);
}
float sfFade(vec2 p) {
    vec2 w = fwidth(p);
    return 1. - smoothstep(.18,.5,max(w.x,w.y));
}`;
    // 投影基底也用於把斜率轉回視角座標。
    const project = `
vec3 sfN = inverseTransformDirection(normal,viewMatrix);
vec3 sfA = abs(sfN);
bool sfY = sfA.y >= max(sfA.x,sfA.z);
bool sfX = !sfY && sfA.x >= sfA.z;
vec3 sfU = sfX ? vec3(0,0,1) : vec3(1,0,0);
vec3 sfV = sfY ? vec3(0,0,1) : vec3(0,1,0);
vec2 sfP = vec2(dot(sfWorld,sfU),dot(sfWorld,sfV));
vec2 sfSlope = vec2(0.);
float sfS = sfStrength;`;
    const bump = `
normal = normalize(normal + mat3(viewMatrix)*(sfU*sfSlope.x + sfV*sfSlope.y));`;
    const rim = `
float sfRim = pow(1. - min(1.,abs(dot(normal,normalize(vViewPosition)))),4.); `;
    function grain(size,amount,rough,tint) {
        return `
vec2 sfCell = sfP / ${size};
float sfF = sfFade(sfCell)*sfS;
vec2 sfId = floor(sfCell);
float sfRand = sfHash(sfId);
vec2 sfD = fract(sfCell)-.5 + .34*(vec2(sfRand,sfHash(sfId+23.))-.5);
float sfDot = max(0.,1.-5.*dot(sfD,sfD));
float sfG = sfF*sfDot*(sfRand-.5);
sfSlope = sfD * sfG * ${amount};
roughnessFactor += sfG * ${rough};
diffuseColor.rgb *= 1. + sfG * ${tint};`;
    }
    const effects = {
        tile:`
vec2 sfTile = sfP/1.2;
vec2 sfDist = (fract(sfTile+.5)-.5)*1.2;
vec2 sfPx = max(fwidth(sfP),vec2(.00001));
vec2 sfEdge = 1.-smoothstep(vec2(.002),vec2(.006)+.5*sfPx,abs(sfDist));
sfSlope = -sign(sfDist)*sfEdge*.065*sfS*(1.-smoothstep(vec2(.00216),vec2(.006),sfPx));
roughnessFactor += (sfHash(floor(sfTile))-.5)*.032*sfS*sfFade(sfTile)*sfFade(sfP/.20);`,
        paint:grain('.0018','.32','.10','.018'),
        stone:`
sfS *= smoothstep(.92,.99,sfN.y) * step(.79,sfHash(floor(sfP/.003)+7.));` + grain('.003','.24','.15','.052'),
        powder:rim + `
roughnessFactor -= sfRim*.13*sfS;` + grain('.0013','.38','.12','.016'),
        steel:`
vec2 sfRank = vec2(dot(sfRanks,sfU),dot(sfRanks,sfV));
vec2 sfAcross = sfRank.x >= sfRank.y ? vec2(0,1) : vec2(1,0);
float sfLine = dot(sfAcross,sfP)*500.;
float sfBrush = (sfHash(vec2(floor(sfLine),3.))-.5)*sfFade(vec2(sfLine))*sfS;
sfSlope = sfAcross*.045*sfBrush;
roughnessFactor += .16*sfBrush;`,
        fabric:rim + `
vec2 sfWeave = sfP/.0015;
float sfF = sfFade(sfWeave)*sfS;
vec2 sfWave = sfWeave*6.2831853;
float sfOver = .5+.5*sin(.5*sfWave.x)*sin(.5*sfWave.y);
vec2 sfWeight = vec2(sfOver,1.-sfOver);
sfSlope = sfF*.11*sin(sfWave)*sfWeight;
float sfThread = dot(cos(sfWave),sfWeight)*sfF;
roughnessFactor += .055*sfThread;
diffuseColor.rgb *= 1.+.018*sfThread;`,
        ceramic:`roughnessFactor = mix(roughnessFactor,.17,sfStrength);`,
        glass:rim + `
diffuseColor.a = mix(diffuseColor.a,.055+.68*sfRim,sfStrength);
roughnessFactor = mix(roughnessFactor,.035,sfStrength);`,
        bread:`
#ifdef USE_COLOR
vec3 sfC = vColor.rgb;
float sfCrust = smoothstep(.045,.17,sfC.r-sfC.g)*smoothstep(.025,.105,sfC.g-sfC.b);
float sfCream = smoothstep(.48,.76,sfC.g)*smoothstep(.38,.65,sfC.b);
roughnessFactor = mix(roughnessFactor,.37,sfCream*sfS);
sfS *= sfCrust;
roughnessFactor = mix(roughnessFactor,.51,sfS);
` + grain('.0026','.55','.18','.048') + `
#endif`
    };
    function inject(s,kind,tinted) {
        const effect=tinted ? rim + `
diffuseColor.a = mix(diffuseColor.a,.94,sfRim*sfStrength);` : effects[kind];
        const steel = kind === 'steel', detail = kind !== 'glass' && kind !== 'ceramic';
        const vars = steel ? '\nvarying vec3 sfRanks;' : '';
        s.uniforms.sfStrength = strength;
        s.vertexShader = s.vertexShader.replace('#include <common>', '$&\nvarying vec3 sfWorld;' + vars +
            (steel ? '\nattribute vec3 grain105;' : ''))
            .replace('#include <worldpos_vertex>', `$&
vec4 sfPos = vec4(transformed,1.);
#ifdef USE_INSTANCING
sfPos = instanceMatrix*sfPos;
#endif
sfWorld = (modelMatrix*sfPos).xyz;
${steel ? 'sfRanks = grain105;' : ''}`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '$&\n'+common+vars)
            .replace('#include <normal_fragment_maps>', '$&\n'+(detail ? project : '')+effect+(detail ? bump : ''));

        if (kind === 'fabric' || kind === 'glass') {
            const light = kind === 'fabric' ? 'diffuseColor.rgb*.024' : 'totalSpecular*.85';
            s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
                'outgoingLight += '+light+'*sfRim*sfStrength;\n$&');
        }
    }
    function patch(m,kind) {
        if (!m || !Object.prototype.hasOwnProperty.call(effects,kind)) return m;
        let state = patched.get(m);
        if (!state) {
            const compile = m.onBeforeCompile, key = m.customProgramCacheKey;
            // three 預設 key 讀 this.onBeforeCompile，先保留原始函式的指紋。
            state = {source:String(compile)};
            patched.set(m,state);
            m.onBeforeCompile = function(s,...args) {
                compile.call(this,s,...args);
                inject(s,state.kind,m.name==='carGlass');
            };
            m.customProgramCacheKey = function(...args) {
                return key.apply(this,args)+'|surface105-v1|'+state.kind+'|'+state.source+(m.name==='carGlass'?'|tinted':'');
            };
        }
        if (state.kind !== kind) {
            state.kind = kind;
            if (kind === 'steel') m.defaultAttributeValues = Object.assign({},m.defaultAttributeValues,{grain105:[0,0,0]});
            m.needsUpdate = true;
        }
        return m;
    }
    function extra(kitMat) {
        const make = (name,base,r) => {
            const m = new T.MeshStandardMaterial({color:kitMat[base].color,roughness:r});
            m.name = name;
            return patch(m,name === 'ceramic' ? name : 'fabric');
        };
        return {fabric:make('fabric','grey',.86),fabricDark:make('fabricDark','matte',.86),ceramic:make('ceramic','white',.55)};
    }
    // 切面材質完成複製後才掛上。分身沿用原型上的貼圖與共用 uniform。
    function reflections(studio,materials) {
        const active={value:0}, maps=new Map();
        const {width,height}=studio.texture.image;
        const finishes={
            floor:['.20','.03+.42*sfGlance*sfGlance'],
            white:['.18','.055+.15*sfEdgeLight'],
            grey:['.26','.038+.10*sfEdgeLight'],
            ceramic:['.125','.095+.24*sfEdgeLight'],
            black:['.28','.04+.20*sfEdgeLight'],
            screen:['.095','.045+.13*sfEdgeLight'],
            steel:['.34','.50+.24*sfEdgeLight']
        };
        for (const m of new Set(materials)) {
            if (m.envMap) maps.set(m,m.envMap);
            const kind=m.name, finish=finishes[kind];
            if (!finish) continue;
            const compile=m.onBeforeCompile, key=m.customProgramCacheKey;
            m.customProgramCacheKey=function(){return key.call(this)+'|studio105|'+kind;};
            m.onBeforeCompile=function(s,gl) {
                compile.call(this,s,gl);
                Object.assign(s.uniforms,{sfActive:active,sfPower:studio.intensity,sfGain:strength,sfRoom:{value:studio.texture}});
                // 無 envMap 的白材質只借用 r160 的 PMREM 解碼，不另加漫射環境光。
                s.fragmentShader=s.fragmentShader.replace('#include <cube_uv_reflection_fragment>',`
uniform sampler2D sfRoom;
uniform float sfActive, sfPower, sfGain;
#ifndef ENVMAP_TYPE_CUBE_UV
    #define SF_LOCAL_UV
    #define ENVMAP_TYPE_CUBE_UV
    #define CUBEUV_TEXEL_WIDTH ${1/width}
    #define CUBEUV_TEXEL_HEIGHT ${1/height}
    #define CUBEUV_MAX_MIP ${Math.log2(height/4).toFixed(1)}
#endif
#include <cube_uv_reflection_fragment>
#ifdef SF_LOCAL_UV
    #undef ENVMAP_TYPE_CUBE_UV
#endif`).replace('#include <opaque_fragment>',`
if (sfActive > 0.) {
    vec3 sfEye = normalize(vViewPosition);
    float sfGlance = 1.-clamp(abs(dot(normal,sfEye)),0.,1.);
    float sfEdgeLight = pow(sfGlance,3.);
    vec3 sfRay = inverseTransformDirection(reflect(-sfEye,normal),viewMatrix);
    ${kind==='steel' ? `
    // 壓縮沿髮絲方向的角度變化，讓亮帶沿長軸延伸。
    vec3 sfAxis = sfAcross.y*sfU + sfAcross.x*sfV;
    sfRay = normalize(sfRay-.62*sfAxis*dot(sfAxis,sfRay));` : ''}
    vec3 sfLight = textureCubeUV(sfRoom,sfRay,${finish[0]}).rgb;
    float sfWeight = (${finish[1]})*sfGain;
    ${kind==='steel' ? `
    vec3 sfMetal = (.18*diffuseColor.rgb+.78*sfLight+.10*sfEdgeLight)*sfPower;
    outgoingLight = mix(outgoingLight,min(sfMetal,vec3(1.)),sfWeight);` : `
    vec3 sfBase = min(outgoingLight,vec3(1.));
    vec3 sfShine = min(vec3(1.),.56*sfBase+sfLight*sfPower);
    outgoingLight += sfWeight*(sfShine-sfBase);`}
}
#include <opaque_fragment>`);
            };
            m.needsUpdate=true;
        }
        return enabled=>{
            active.value=enabled?1:0;
            for (const [m,original] of maps) m.envMap=enabled?studio.texture:original;
        };
    }
    // Shared only by the detailed garage and its fleet. Clone before installing shader hooks.
    function garageFinish(mat,studio,outside,glow) {
        const cars={}, equipment={}, reflective=[];
        function make(base,name,color,roughness,metalness,kind,power=0) {
            const m=mat[base].clone();
            m.name=name;
            m.color.set(color);
            m.roughness=roughness;
            m.metalness=metalness;
            m.emissiveIntensity=0;       // 店裡的材質晚上會自己補亮，複製過來要關掉
            if (power) {
                m.envMapIntensity=power;
                reflective.push(m);
            }
            patch(m,kind);
            return glow ? glow.patch(m) : m;
        }
        cars.white=make('white','carPaintWhite',0xe7e9ec,.145,.24,'ceramic',.85);
        cars.paint=make('black','carPaintBlack',0x111418,.13,.36,'ceramic',1.25);
        cars.silver=make('grey','carPaintSilver',0xa7acb3,.2,.55,'ceramic',1.1);
        cars.slate=make('dark','carPaintSlate',0x353c44,.16,.32,'ceramic',1.1);
        cars.black=make('black','carRubber',0x191a1c,.93,0,'stone');
        cars.black.envMap=null;
        cars.glass=make('glass','carGlass',0x202830,.06,.12,'glass',.78);
        cars.glass.opacity=.74;
        cars.glass.forceSinglePass=true;
        cars.steel=make('steel','carRim',0xd3d6db,.23,.84,'steel',.95);
        cars.grey=make('grey','carTrim',0x858990,.29,.64,'steel',.7);
        cars.dark=make('dark','carInterior',0x35373b,.83,0,'fabric');
        cars.matte=make('matte','carSeat',0x282a2e,.89,0,'fabric');
        equipment.white=make('white','garageEnamel',0xe8eaed,.29,.09,'powder',.32);
        equipment.black=cars.black;
        equipment.steel=make('steel','garageSteel',0xbec2c8,.34,.76,'steel',.82);
        equipment.dark=make('dark','garagePowder',0x46494e,.57,.13,'powder');
        equipment.grey=make('grey','garageGrey',0xabaeb3,.44,.2,'powder');
        for (const key of ['light','screen','mirror']) {
            const m=mat[key].clone();
            if (key==='mirror') { m.emissiveIntensity=0; reflective.push(m); }
            else m.emissiveIntensity=key==='light'?1.6:.5;
            cars[key]=equipment[key]=glow ? glow.patch(m) : m;
        }
        const epoxy=make('stone','garageEpoxy',0xa4a7aa,.32,.04,'stone',.24);
        return {cars,equipment,epoxy,select(inside){
            for (const m of reflective) m.envMap=inside && studio ? studio.texture : outside;
        }};
    }
    return {garageFinish,patch,extra,reflections,set(value){if (Number.isFinite(value)) strength.value = Math.min(1,Math.max(0,value));}};
};
