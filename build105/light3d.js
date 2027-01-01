/* THREE r160, WebGL2. Call patch once for each shared standard material. */
window.Light3D = function Light3D(T) {
    const cache = new Map(), pending = new Map(), patched = new WeakSet();
    const u = {
        cdVolume: {value:null}, cdFloor: {value:null},
        cdBounds: {value:new T.Vector2()}, cdWeights: {value:new T.Vector2(1,0)},
        cdOrigin:{value:new T.Vector2()}, cdSpan:{value:new T.Vector2()}, cdFade:{value:.05},
        cdAmount: {value:0}
    };
    let selected = null, day = 1, lamp = 0, strength = 1;
    function show(key) {
        selected = key;
        const entry = key == null ? null : cache.get(key);
        u.cdVolume.value = entry?.volume || null;
        u.cdFloor.value = entry?.floor || null;
        if (entry) {
            u.cdBounds.value.set(entry.base,entry.height);
            u.cdOrigin.value.set(entry.x0,entry.z0);
            u.cdSpan.value.set(entry.width,entry.depth);
            u.cdFade.value=entry.fade;
        }
        u.cdAmount.value = entry && day+lamp>0 ? strength : 0;
    }
    function set(options={}) {
        const valid = (v,last) => Number.isFinite(v) ? Math.max(0,v) : last;
        day = valid(options.day,day);
        lamp = valid(options.lamp,lamp);
        strength = Math.min(1,valid(options.strength,strength));
        const sum = day+lamp || 1;
        u.cdWeights.value.set(day/sum,lamp/sum);
        show(selected);
    }
    async function load(key,url) {
        const token = {};
        pending.set(key,token);
        try {
            const response = await fetch(url);
            if (!response.ok) return false;
            // Some servers already remove Content-Encoding: gzip.
            let bytes = await response.arrayBuffer();
            if (new DataView(bytes).getUint16(0)===0x1f8b) {
                const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
                bytes = await new Response(stream).arrayBuffer();
            }
            const start = 4 + new DataView(bytes).getUint32(0,true);
            const h = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,start-4)));
            const [x,z,y] = h.size;
            if (h.version!==1 || ![x,z].every(n=>Number.isInteger(n) && n>=96 && n<=128) || !Number.isInteger(y) || y<1 || y>36 ||
                h.floorOffset!==start+x*z*y*4 || bytes.byteLength!==h.floorOffset+2097152 ||
                !Number.isFinite(h.base) || !(h.height>0 && h.height<=4.6) ||
                pending.get(key)!==token) return false;
            const [x0,,z0]=h.worldOrigin || [-8,h.base,-8];
            const {width=16,depth=16,fade=.05}=h;
            if (![x0,z0,width,depth,fade].every(Number.isFinite) || Math.min(width,depth,fade)<=0) return false;
            const volume = new T.Data3DTexture(new Uint8Array(bytes,start,x*z*y*4),x,z,y);
            const floor = new T.DataTexture(new Uint8Array(bytes,h.floorOffset),1024,1024,T.RGFormat);
            for (const t of [volume,floor]) {
                t.minFilter=t.magFilter=T.LinearFilter;
                t.generateMipmaps=false;
                t.needsUpdate=true;
            }
            const old=cache.get(key);
            cache.set(key,{x0,z0,width,depth,fade,volume,floor,base:h.base,height:h.height});
            if (selected===key) show(key);
            old?.floor.dispose();
            old?.volume.dispose();
            return true;
        } catch (_) {
            return false;
        } finally {
            if (pending.get(key)===token) pending.delete(key);
        }
    }
    function patch(m) {
        if (!m?.isMeshStandardMaterial || patched.has(m)) return m;
        patched.add(m);
        const compile=m.onBeforeCompile, previousKey=m.customProgramCacheKey;
        const skip = () => !!m.emissiveMap || /light|screen|menu|燈牌/i.test(m.name);
        // THREE's default key reads this.onBeforeCompile.toString().
        const originalSource=compile.toString();
        m.onBeforeCompile=function(shader,renderer) {
            compile.call(this,shader,renderer);
            Object.assign(shader.uniforms,u);
            shader.vertexShader='varying vec3 cdWorld;\n'+shader.vertexShader.replace(
                '#include <project_vertex>',`#include <project_vertex>
                vec4 cdP = vec4(transformed,1.);
                #ifdef USE_INSTANCING
                    cdP = instanceMatrix * cdP;
                #endif
                cdWorld = (modelMatrix * cdP).xyz;`);
            shader.fragmentShader=`
                varying vec3 cdWorld;
                uniform highp sampler3D cdVolume;
                uniform sampler2D cdFloor;
                uniform vec2 cdBounds, cdWeights, cdOrigin, cdSpan;
                uniform float cdFade;
                uniform float cdAmount;
            `+shader.fragmentShader.replace('#include <lights_fragment_end>',`
                #include <lights_fragment_end>
                vec3 cdLocal = cdWorld.xzy - vec3(cdOrigin,cdBounds.x);
                vec3 cdEdge = min(cdLocal,vec3(cdSpan,cdBounds.y+1.2)-cdLocal);
                // 二樓、地下等非零樓高：容許半毫米量化與插值誤差，整片地面一致取光。
                if (cdAmount>0. && min(cdEdge.x,cdEdge.y)>0. && cdEdge.z>=-.0005) {
                    vec3 cdN = inverseTransformDirection(normal,viewMatrix);
                    vec3 cdUV = min(cdLocal+.10*cdN.xzy,vec3(cdSpan,cdBounds.y-.35))/vec3(cdSpan,cdBounds.y);   // 牆頂超過天花板的部分沿用最高一格，不出現亮帶
                    vec4 cdTex = texture(cdVolume,cdUV);
                    vec2 cdField = mix(cdTex.ga,cdTex.rb,max(0.,cdN.y))*(1.+.25*min(cdN.y,0.));
                    float cdTop = smoothstep(.85,.99,cdN.y);
                    if (cdLocal.z<.05 && cdTop>0.) {
                        vec2 cdFine = texture2D(cdFloor,cdLocal.xy/cdSpan).rg;
                        cdField = mix(cdField,cdFine,cdTop*(1.-smoothstep(.02,.05,cdLocal.z)));
                    }
                    // Upward floor faces must remain lit right at local height zero.
                    float cdBorder = min(min(cdEdge.x,cdEdge.y),cdLocal.z+cdFade*cdTop);
                    float cdFactor = mix(1.,min(1.18,pow(dot(cdField,cdWeights)*1.25,1.7)),cdAmount*smoothstep(0.,cdFade,cdBorder));
                    reflectedLight.indirectDiffuse *= cdFactor;
                    reflectedLight.indirectSpecular *= mix(.6,1.,cdFactor);
                    ${skip()?'':'totalEmissiveRadiance *= cdFactor;'}
                }
            `).replace('#include <opaque_fragment>',`
                // 太亮的白收一點，保留白牆白地板上的深淺
                if (cdAmount>0.) { vec3 cdC = max(outgoingLight-.72,0.); outgoingLight = mix(outgoingLight, min(outgoingLight,.72)+.28*(1.-exp(-cdC/.28)), cdAmount); }
                #include <opaque_fragment>`);
        };
        m.customProgramCacheKey=function() {
            return previousKey.call(this)+'|cd3d:v1|'+originalSource+'|'+Number(skip());
        };
        m.needsUpdate=true;
        return m;
    }
    return {patch,load,show,set};
};

