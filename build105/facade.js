/* 外皮只改原材質的出光。世界座標以店中心為原點，尺寸單位是公尺。 */
window.Facade105 = function(T, {kit, walls, paving, sun={value:new T.Vector3(0,1,0)}, skin={value:new T.Color(0xffffff)}}) {
    const group=new T.Group(), active={value:0}, spill={value:0}, day={value:1}, direct={value:1};
    group.name='近景門窗'; group.visible=false;

    // 只保留屋頂字的日間投影。
    function signs() {
        if(!window.SIGN105 || typeof document==='undefined') return null;
        const canvas=document.createElement('canvas'), n=512;
        canvas.width=canvas.height=n;
        const ctx=canvas.getContext('2d'), data=new Uint8Array(n*n*4);
        ctx.filter='blur(2.3px)';
        ctx.beginPath();
        for(const rings of window.SIGN105.word.s) for(const ring of rings) {
            for(const [i,[x,y]] of ring.entries())
                ctx[i?'lineTo':'moveTo'](n*(.5+x*.86/5.6),n*(.25+(y-.5)*.86/5.6));
            ctx.closePath();
        }
        ctx.fill('evenodd');
        const a=ctx.getImageData(0,0,n,n).data;
        for(let j=0;j<a.length;j+=4)data[j]=a[j+3];
        const tex=new T.DataTexture(data,n,n);
        tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipmapLinearFilter;
        tex.generateMipmaps=true; tex.needsUpdate=true;
        return tex;
    }
    const atlas=signs();
    walls.get(kit.mat.wall)?.addEventListener('dispose',()=>atlas?.dispose());
    const coating={value:new T.Color()};
    const uniforms={faNear:active,faLamp:spill,faDay:day,faDirect:direct,faSun:sun,faSkin:coating};
    const common=`
        uniform float faNear,faLamp,faDay,faDirect;
        uniform vec3 faSun,faSkin;
        float faGrain(vec3 q){
            vec3 cell=fract(floor(q*180.)*vec3(.1031,.1030,.0973));
            cell+=dot(cell,cell.yzx+33.33);
            return (fract((cell.x+cell.y)*cell.z)-.5)*(1.-smoothstep(.002,.008,length(fwidth(q))));
        }
        vec3 faStone(vec3 q,vec2 uv){
            vec2 px=max(fwidth(uv),vec2(.0001));
            vec2 edge=abs(fract(uv/1.6+.5)-.5)*1.6;
            vec2 joint=(1.-smoothstep(vec2(0.),px+.002,edge))*min(.003/px,vec2(1.));
            return faSkin*vec3(.68,.70,.72)*(1.+.13*faGrain(q)-.09*max(joint.x,joint.y));
        }
        vec3 faSilver(vec3 n){
            return vec3(.54,.58,.62)*(.76+.15*n.y+.09*n.z)*(.13+.82*faDay+.28*faLamp);
        }
    `;
    function patch(m,tag,code,header='') {
        if(!m)return;
        const before=m.onBeforeCompile, key=m.customProgramCacheKey();
        m.customProgramCacheKey=()=>key+'|facade-'+tag;
        m.onBeforeCompile=function(s,gl) {
            before.call(this,s,gl);
            Object.assign(s.uniforms,uniforms);
            if(tag==='glass') {
                s.vertexShader='varying float faLocalX;\n'+s.vertexShader.replace('#include <begin_vertex>','$&\nfaLocalX=position.x;');
                s.fragmentShader='varying float faLocalX;\n'+s.fragmentShader;
            }
            if(tag==='wall')s.uniforms.faSigns={value:atlas};
            s.fragmentShader=common+header+s.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
        };
    }
    const wall=walls.get(kit.mat.wall);
    const exterior=`
        if(cut105.z>100. && pos105.y>=-.35) {
            vec3 q=pos105, n=normalize((vec4(normal,0.)*viewMatrix).xyz);
            float y=max(q.y,0.), x=abs(q.x), z=q.z;
            bool postF=z>4.74 && abs(x-2.35)<.20 && abs(n.y)<.1;
            bool soffit=z>5.18 && n.y<-.9 && y>2.9;
            if(x>7.72 || z< -7.72 || z>7.90 || y>=14.899 || (x>7.44 && z>6.43) || postF || soffit || (z>6.41 && y<.39)) {
                bool rearDoor=z< -7.8 && y<2.3 && (
                    (q.x> -2.5 && q.x< -1.3) || (q.x>1.75 && q.x<2.75) || (q.x>5.95 && q.x<7.05));
                float beam=dot(n,faSun);
                float diffuse=.79+.21*smoothstep(-.5,.75,beam);
                float shade=mix(.87+.065*n.y,diffuse,faDirect);
                shade*=1.-.24*max(0.,-n.y);
                float recess=smoothstep(0.,1.65,8.-z)*smoothstep(4.7,5.2,z)*(1.-smoothstep(7.6,7.93,x));
                vec3 paint=faSkin*shade*(1.-.045*recess);
                if(rearDoor)paint*=vec3(.78,.80,.82);
                float edge=min(abs(x-7.55),min(abs(y-5.15),min(abs(y-9.85),abs(y-14.55))));
                paint+=faLamp*vec3(1.,.84,.66)*(.055*exp(-.29*y)+recess*(.09+.14*exp(-edge*2.)));
                if(y<.151 && !rearDoor && max(x,abs(z))<7.91)
                    paint=faSkin*.18+faLamp*vec3(.055,.041,.028);
                if(n.z>.99 && x<2.78 && y>14.55 && z>7.99) {
                    vec2 uv=vec2(.5+q.x/5.6,.25+(y-15.35)/5.6);
                    float shadow=texture2D(faSigns,uv+vec2(faSun.x*.008,.009)).r;
                    paint*=1.-.33*shadow*faDay;
                }
                outgoingLight=paint;
            }
        }`;
    // 直接在原有平台上換石材，門檻、通道和地坪高度完全不動。
    const platform=`
        if(faNear>0. && abs(q.y)<.04 && abs(q.x)<7.97 && q.z>6.47 && q.z<11.2) {
            // 玻璃整面透光，中央稍亮，跨過平台邊界仍用同一組世界座標。
            float d=q.z-6.47;
            float light=exp(-.12*d*d)*(.29+.10*exp(-.24*q.x*q.x));
            vec3 stone=faStone(q,q.xz)*(.94-.16*exp(-2.*d));
            stone+=vec3(1.,.91,.80)*faLamp*(.29+light);
            float edge=smoothstep(6.4,7.97,abs(q.x))*smoothstep(7.6,9.7,q.z);
            outgoingLight=mix(outgoingLight,stone,faNear*(1.-edge)*(1.-smoothstep(8.,11.2,q.z)));
        }`;
    // 樓板最前方 32 mm 採牆材，水平面也要延續入口石材。
    const ledge='if(cut105.z>100. && abs((vec4(normal,0.)*viewMatrix).y)>.9){vec3 q=pos105;'+platform+'}';
    // 一樓細緻模型頂端的 22 mm 收邊是 white，需與牆面共用同一方向。
    for(const m of [wall,walls.get(kit.mat.white)])patch(m,'wall',exterior+(m===wall?ledge:''),'uniform sampler2D faSigns;\n');
    patch(walls.get(kit.mat.floor),'floor','vec3 q=pos105;'+platform+`
        // 板緣只有 32 mm，門楣上方另露出 28 mm 的樓板底面。
        // 牆腳內縮後露出的樓板頂面，避開正門平台和三個後門。
        if(cut105.z>100. && abs(q.y)<.001 && (abs(q.x)>7.87 || (q.z< -7.87 &&
            !(q.x> -2.5 && q.x< -1.3 || q.x>1.75 && q.x<2.75 || q.x>5.95 && q.x<7.05))))
            outgoingLight=faSkin*.18+faLamp*vec3(.055,.041,.028);
        if(faNear>0. && q.z>7. && abs(q.x)<7.97 && abs(q.y-5.15)<.01)
            outgoingLight=mix(outgoingLight,faSkin*mix(.87,.79+.21*smoothstep(-.5,.75,faSun.z),faDirect)
                +faLamp*vec3(1.,.97,.93)*.082,faNear);`);
    patch(paving,'paving','vec3 q=vSurface105;'+platform);
    // 只處理前窗外側的陽台底和簷下。室內天花板、剖面仍走原本的照明。
    patch(walls.get(kit.mat.ceil),'overhang',`
        float setback=pos105.y>5.2 && pos105.y<10.?5.23:6.48;
        if(faNear>0. && pos105.z>setback && pos105.y>4.9) {
            float depth=smoothstep(0.,1.6,7.95-pos105.z);
            vec3 underside=faSkin*(.69-.24*depth)+faLamp*vec3(.24,.18,.12)*depth;
            outgoingLight=mix(outgoingLight,underside,faNear*smoothstep(0.,.12,pos105.z-setback));
        }`);
    const outside=`
        vec3 faPos=pos105;
        float faZ=faPos.z, faX=abs(faPos.x);
        bool storefront=abs(faZ-6.45)<.085 || (abs(faZ-5.22)<.07 && faPos.y>5.49 && faPos.y<9.86);
    `;
    patch(walls.get(kit.mat.steel),'frames',outside+`
        if(faNear>0. && (storefront || faZ< -7.88 || faX>7.70))
            outgoingLight=mix(outgoingLight,faSilver((vec4(normal,0.)*viewMatrix).xyz)*(storefront?.46:1.),faNear);`);
    // 側窗與背窗玻璃退入 25 公分。用洞口四邊的距離近似內縮鋁框投在玻璃上的柔影。
    const reveal=`
        float baseY=faPos.y<5.49?0.:(faPos.y<10.19?5.5:10.2);
        float localY=faPos.y-baseY;
        vec2 span=vec2(baseY==0.?5.15:4.35,0.);
        float sideGap;
        if(faZ< -7.70) {
            if(baseY==0.) span.y=.3;
            sideGap=min(faPos.x+7.2,-2.7-faPos.x);
            if(faPos.x>-.56) {
                sideGap=min(faPos.x+.55,5.-faPos.x);
                float sill=baseY==0.?3.4:2.7;
                span=vec2(sill+.8,sill);
            }
        } else if(faX>7.70) {
            sideGap=min(faZ+4.5,-3.15-faZ);
            span.y=baseY==0.?.3:0.;
            if(faZ> -2.01) {
                sideGap=min(faZ+2.,5.05-faZ);
                span=vec2(3.8,baseY>10. && faPos.x>0.?2.8:.9);
            }
        } else {
            sideGap=7.6-faX;
        }
        float lintel=max(0.,span.x-localY);
        float gap=max(0.,min(sideGap,localY-span.y));
        float occlusion=.28*exp(-lintel*9.)+.16*exp(-gap*14.);
        outgoingLight*=1.-faNear*occlusion;
        diffuseColor.a+=faNear*occlusion*(1.-diffuseColor.a)*.52;
    `;
    patch(walls.get(kit.mat.frost),'frost',outside+`
        if(faNear>0. && faZ< -7.70){
            // 霧面只透漫射光，避免隔間與人物剪影穿出。
            outgoingLight=vec3(.69,.79,.84)*(.10+.76*faDay+.54*faLamp);
            diffuseColor.a=1.;
            ${reveal}
        }`);
    // 原玻璃只加視角反光，遠方樹冠用反射方向和高度近似，不再疊透明面。
    patch(walls.get(kit.mat.glass),'glass',outside+`
        if(faNear>0. && (storefront || faX>7.70 || faZ< -7.70 || faZ>7.87)) {
            vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
            vec3 V=normalize(cameraPosition-faPos), R=reflect(-V,N);
            float a=dot(R.xz,vec2(19.,27.))+dot(faPos.xz,vec2(.72,.86));
            float horizon=R.y+faPos.y*.035-.19-.045*sin(a)-.024*sin(3.7*a)-.012*sin(8.1*a);
            vec3 env=mix(vec3(.11,.22,.16),vec3(.57,.77,.94),smoothstep(-.035,.045,horizon));
            float edge=pow(1.-clamp(abs(dot(V,N)),0.,1.),3.);
            float weight=faNear*(.045+.955*faDay);
            outgoingLight=mix(outgoingLight,env,weight*(.20+.48*edge));
            diffuseColor.a=mix(diffuseColor.a,.125+weight*(.022+.18*edge),faNear);
            if(storefront) outgoingLight+=vec3(.76,.42,.16)*faLamp;
            if(faZ<7.87){${reveal}}
            // 上亮玻璃局部霧化作為標誌背襯，讓黑字和室內菜單分開，不疊第二張透明面。
            if(abs(faZ-6.4)<.018 && abs(faPos.y-4.05)<.84 && faX<1.) {
                vec2 p=vec2(faX,abs(faPos.y-4.05));
                float backing=1.-smoothstep(.0,.10,max(p.x-.86,p.y-.73));
                outgoingLight=mix(outgoingLight,faSkin*.88+faLamp*vec3(.38,.29,.21),backing);
                diffuseColor.a=mix(diffuseColor.a,.70,backing);
            }
            // 點帶跟著活動扇的局部座標走，開門時不留在原地。
            #ifdef USE_INSTANCING
                if(storefront && faPos.y<2.68) {
                    vec2 v=vec2(faLocalX*1.238,abs(faPos.y-1.225)-.175);
                    v.x=mod(v.x+.065,.13)-.065;
                    float dotMask=1.-smoothstep(.009,.009+max(fwidth(v.y),.002),length(v));
                    outgoingLight=mix(outgoingLight,vec3(.94),dotMask*.65);
                    diffuseColor.a+=.16*dotMask;
                }
            #endif
        }`);
    // 每個面以沿牆位置、高度、向內深度描述。頂點另存遮蔽與室內反光權重。
    const paint=[], metal=[];
    let point;
    function quad(bin,a,b,c,d,first=1,last=first,light=0,jamb=false) {
        for(const i of [0,1,2,0,2,3]) {
            const [u,y,z]=[a,b,c,d][i];
            const inside=jamb ? i===1 || i===2 : i>=2;
            const shade=(i<2?first:last)*(jamb && inside ? .83 : 1);
            bin.push(...point(u,y,z),shade,inside?light:0);
        }
    }
    // 四面共用型材。深度從外牆向室內量，正面則以玻璃中心為零。
    function bar(l,r,b,t,z,q,tone=1,ends=true,caps=true) {
        quad(metal,[l,b,z],[r,b,z],[r,t,z],[l,t,z],tone);
        if(ends) for(const x of [l,r]) quad(metal,[x,b,z],[x,t,z],[x,t,q],[x,b,q],tone*.78);
        if(caps) for(const y of [b,t]) quad(metal,[l,y,z],[r,y,z],[r,y,q],[l,y,q],tone*.87);
    }
    // 門框不封住貼地和接合面，橫框只留底面。
    function surround(l,r,b,t,w,z,q,tone) {
        bar(l,l+w,b,t,z,q,tone,true,false);
        bar(r-w,r,b,t,z,q,tone,true,false);
        bar(l+w,r-w,t-w,t,z,q,tone,false,false);
        quad(metal,[l+w,t-w,z],[r-w,t-w,z],[r-w,t-w,q],[l+w,t-w,q],tone*.87);
    }
    // 藏框窗洞的 24 mm 斜邊，四角以對角線收口。
    function windowFrame(l,r,b,t,entry=false) {
        const w=.024;
        const ring=(a,d)=>[[l+a,b+a,d],[r-a,b+a,d],[r-a,t-a,d],[l+a,t-a,d]];
        const outer=ring(0,-.001), inner=ring(w,w);
        for(let i=0;i<4;i++) {
            const j=(i+1)%4;
            if(entry && !i) {
                for(const [a,c] of [[l,5.9],[10.1,r]])
                    quad(paint,[a,b,-.001],[c,b,-.001],[c,b+w,w],[a,b+w,w],.96,1.12,.025);
                continue;
            }
            quad(paint,outer[i],outer[j],inner[j],inner[i],.96,1.12,.025);
        }
    }
    const handles=[];
    function fireDoor(l,r) {
        surround(l,r,0,2.3,.026,-.006,0,1.09);
        for(const y of [.24,1.12,1.94])bar(l+.037,l+.071,y,y+.135,-.018,.001,.68);
        const start=metal.length/5;
        const a=l===5.5?l+.18:r-.32, c=r-.15;
        for(const x of [a,c])bar(x-.024,x+.024,.98,1.056,-.064,0,.58);
        bar(a-.025,c+.025,.995,1.043,-.096,-.062,1.16);
        handles.push({l,start,end:metal.length/5,last:0});
    }
    for(const [i,y,h] of [[1,0,5.15],[2,5.5,4.35],[3,10.2,4.35]]) {
        point=(u,v,d)=>[u-8,v,d-8];
        windowFrame(.8,5.3,y+(i===1?.3:0),y+h);
        const sill=y+(i===1?3.4:2.7);
        windowFrame(7.45,13,sill,sill+.8);
        if(i===1) for(const [l,r] of [[5.5,6.7],[9.75,10.75],[13.95,15.05]])fireDoor(l,r);
        for(const sign of [-1,1]) {
            point=(u,v,d)=>[sign*(8-d),v,u-8];
            windowFrame(3.5,4.85,y+(i===1?.3:0),y+h);
            if(i>1) {
                const high=i===3&&sign===1;
                windowFrame(6,13.05,y+(high?2.8:.9),y+3.8);
            }
        }
        const z=i===2?5.2:6.45;
        point=(u,v,d)=>[u-8,v,8-d];
        windowFrame(.45,15.55,y+(i===1?.38:0),y+h+(i===3?0:.10),i===1);
        point=(u,v,d)=>[u-8,v,z-d];
        for(const l of i===1?[6.75]:i===2?[3.08,11.38]:[]) {
            const r=l+(i===1?2.5:1.54);
            surround(l-.046,r+.046,y,y+2.7,.046,-.106,-.025,.93);
            // 一樓機箱背板收到門楣底，從街上不露出室內出口燈的背面。
            if(i===1)bar(l-.055,r+.055,2.82,2.95,-.085,.018,.89,true,false);
            bar(l-.055,r+.055,y+2.68,y+2.82,-.149,-.021,1.16);
            bar(l-.04,r+.04,y+2.68,y+2.701,-.153,-.149,.52);
        }
    }
    const white=new T.MeshBasicMaterial({side:T.DoubleSide});
    white.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{faSkin:coating,faLamp:spill});
        s.vertexShader='attribute vec2 shade; varying vec2 faShade;\n'+s.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nfaShade=shade;');
        s.fragmentShader='uniform vec3 faSkin; uniform float faLamp; varying vec2 faShade;\n'+s.fragmentShader.replace(
            '#include <opaque_fragment>',`outgoingLight=faSkin*faShade.x*.84+vec3(1.,.86,.68)*faLamp*faShade.y;
            #include <opaque_fragment>`);
    };
    const alloy=new T.MeshBasicMaterial({side:T.DoubleSide});
    patch(alloy,'silver',`
        vec3 n=normalize(cross(dFdx(faPoint),dFdy(faPoint)));
        outgoingLight=faSilver(n)*faTone;`,'varying float faTone; varying vec3 faPoint;\n');
    const finish=alloy.onBeforeCompile;
    alloy.onBeforeCompile=function(s,gl){
        finish.call(this,s,gl);
        s.vertexShader='attribute vec2 shade; varying float faTone; varying vec3 faPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','$&\nfaPoint=position;faTone=shade.x;');
    };
    for(const [data,material] of [[paint,white],[metal,alloy]]) {
        const g=new T.BufferGeometry(), xyz=[], shade=[];
        for(let i=0;i<data.length;i+=5) {
            xyz.push(data[i],data[i+1],data[i+2]); shade.push(data[i+3],data[i+4]);
        }
        g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        g.setAttribute('shade',new T.Float32BufferAttribute(shade,2));
        g.computeVertexNormals();
        group.add(new T.Mesh(g,material));
    }
    // 只改橫把的頂點，門框、門檻與鉸鏈保持原位。用原始位置回算，避免累積誤差。
    const pos=group.children[1].geometry.attributes.position;
    function moveHandles() {
        for(const h of handles) {
            const open=h.d?.open || 0;
            if(open===h.last) continue;
            h.last=open;
            const a=open*Math.PI/2,c=Math.cos(a),s=Math.sin(a),x=h.l+.054-8,z=-.014-8;
            for(let i=h.start;i<h.end;i++) {
                const u=metal[i*5]-x,v=metal[i*5+2]-z;
                pos.setX(i,x+c*u+s*v); pos.setZ(i,z-s*u+c*v);
            }
            pos.needsUpdate=true;
        }
    }
    for(const h of handles) h.d=kit.rearDoors?.find(d=>d.a===h.l);
    let start=true;
    return {group,update({distance,night=0,open,floor,cloud=0,dt=1}) {
        moveHandles();
        const k=start || dt>=1?1:1-Math.exp(-10*dt);
        start=false;
        day.value=1-night;
        direct.value=(1-cloud)*day.value;
        spill.value+=((open?night:0)-spill.value)*k;
        // 遠近共用中性牆色，僅細部五金依距離淡出。
        coating.value.copy(skin.value).addScalar(.143*spill.value);
        coating.value.r+=night*.060;
        coating.value.g+=night*.051;
        coating.value.b+=night*.031;
        // 滾輪可能在鏡頭抵達全景前先換樓層，讓光影跟著鏡頭淡出。
        const goal=floor===0?1-T.MathUtils.smoothstep(distance,100,145):0;
        active.value=floor===3?active.value*(1-k):goal;
        if(active.value<.002)active.value=0;
        group.visible=active.value>0;
    }};
};
