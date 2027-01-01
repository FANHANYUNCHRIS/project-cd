/* 外皮只改原材質的出光。世界座標以店中心為原點，尺寸單位是公尺。 */
window.Facade105 = function(T, {kit, walls, paving, sun={value:new T.Vector3(0,1,0)}, skin={value:new T.Color(0xffffff)}}) {
    const group=new T.Group(), active={value:0}, spill={value:0}, day={value:1}, direct={value:1};
    group.name='近景門窗'; group.visible=false;

    // 同一批字形烘出兩種半徑，紅色存日影，綠色存背光。上下半張各覆蓋 5.6 × 2.8 m。
    function signs() {
        if(!window.SIGN105 || typeof document==='undefined') return null;
        const canvas=document.createElement('canvas'), n=512;
        canvas.width=canvas.height=n;
        const ctx=canvas.getContext('2d'), data=new Uint8Array(n*n*4);
        for(const [ch,blur] of [2.3,8].entries()) {
            ctx.clearRect(0,0,n,n);
            ctx.filter='blur('+blur+'px)';
            for(const [kind,h,cy] of [['word',.86,.25],['mark',1.3,.75]]) {
                ctx.beginPath();
                for(const rings of window.SIGN105[kind].s) for(const ring of rings) {
                    for(const [i,[x,y]] of ring.entries())
                        ctx[i?'lineTo':'moveTo'](n*(.5+x*h/5.6),n*(cy+(y-.5)*h/5.6));
                    ctx.closePath();
                }
                ctx.fill('evenodd');
            }
            const a=ctx.getImageData(0,0,n,n).data;
            for(let j=0;j<a.length;j+=4)data[j+ch]=a[j+3];
        }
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
        if(cut105.z>100. && faNear>0. && pos105.y>=-.35) {
            vec3 q=pos105, n=normalize((vec4(normal,0.)*viewMatrix).xyz);
            float y=max(q.y,0.), x=abs(q.x), z=q.z;
            bool entry=z>6.23 && z<7.96 && x<2.65 && y<5.16 && (x>=2.079 || y>=2.949);
            bool postF=z>6.18 && abs(x-2.35)<.27 && abs(n.y)<.1;
            bool soffit=z>5.18 && n.y<-.9 && y>2.9;
            if(x>7.93 || abs(z)>7.90 || y>=14.899 || (x>7.44 && z>6.43) || entry || postF || soffit || (z< -7.8 && y<2.3)) {
                // 入口側牆的正面修正不可套到女兒牆頂面。
                if(y<15.99 && z>7.75 && x>7.44 && x<7.65)n=vec3(0.,0.,1.);
                else if(x>7.985 && x>=abs(z) && y<15.99)n=vec3(sign(q.x),0.,0.);
                else if(abs(z)>7.985 && y<15.99)n=vec3(0.,0.,sign(z));
                // 底面不到一個像素時，內插座標會超出原本的三角形，z 的範圍要放寬。
                bool lip=z>7. && x<7.97 && abs(y-5.15)<.03;
                if(lip || (entry && z>7.6 && y>3. && x<2.3))n=vec3(0.,0.,1.);
                bool rearDoor=z< -7.8 && y<2.3 && (
                    (q.x> -2.5 && q.x< -1.3) || (q.x>1.75 && q.x<2.75) || (q.x>5.95 && q.x<7.05));
                float beam=dot(n,faSun);
                float diffuse=.79+.21*smoothstep(-.5,.75,beam);
                float shade=mix(.87+.065*n.y,diffuse,faDirect);
                shade*=1.-.24*max(0.,-n.y);
                float ao=.10*exp(-y*5.);
                float recess=lip?0.:smoothstep(0.,1.65,8.-z)*smoothstep(4.7,5.2,z)*(1.-smoothstep(7.6,7.93,x));
                float head=min(abs(5.15-y),min(abs(9.85-y),abs(14.55-y)));
                // 白牆的陰影只留一點點，太重或出現橫帶會像髒污（擁有者 2027-01-01）。
                ao+=recess*(.04+.08*exp(-head*3.));
                if(entry && x<2.09)ao+=.08*recess*exp(-abs(y-2.95)*3.);
                float grain=faGrain(q);
                vec3 paint=faSkin*shade*(1.-ao+.082*grain);
                float foot=1.-smoothstep(.175-fwidth(y)*.5,.175+max(.0001,fwidth(y)*.5),y);
                if(rearDoor)paint*=vec3(.78,.80,.82);
                else if(abs(n.y)<.5 && foot>0.)
                    paint=mix(paint,faStone(q,vec2(x+abs(z),y))*(1.-ao),foot);
                // 一樓向上衰減，入口兩側與門楣底面承接室內漫射光。
                float wash=.365*exp(-.29*y);
                float porch=smoothstep(5.9,6.6,z)*(1.-smoothstep(2.55,4.2,x));
                wash+=.055*porch*exp(-.22*y*y);
                paint+=faLamp*vec3(1.,.97,.93)*wash*(1.-ao);
                if(n.z>.99 && x<2.78 && ((y>14.55 && z>7.99) || (entry && z>7.93 && y>=2.95))) {
                    vec2 uv=vec2(.5+q.x/5.6,y>14.55?.25+(y-15.35)/5.6:.75+(y-4.05)/5.6);
                    float shadow=texture2D(faSigns,uv+vec2(faSun.x*.008,.009)).r;
                    float halo=texture2D(faSigns,uv).g;
                    paint=paint*(1.-.33*shadow*faDay)+vec3(1.,.98,.94)*halo*1.4*faLamp;
                }
                outgoingLight=mix(outgoingLight,paint,faNear);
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
        if(faNear>0. && q.z>7. && abs(q.x)<7.97 && abs(q.y-5.15)<.01)
            outgoingLight=mix(outgoingLight,faSkin*mix(.87,.79+.21*smoothstep(-.5,.75,faSun.z),faDirect)
                +faLamp*vec3(1.,.97,.93)*.082,faNear);`);
    patch(paving,'paving','vec3 q=vSurface105;'+platform);
    // 原開口三邊的燈條在外觀模式併入抹面。
    patch(walls.get(kit.mat.light),'trim',`
        if(faNear>0. && pos105.z>7.65 && pos105.y>=0.) {
            // 牆內側原有兩條直燈槽，建築視角不讓它們穿過石材與抹面。
            if(abs(pos105.x)>7.54 && pos105.z<7.91 && cut105.z>100.)discard;
            float shade=mix(.87,.79+.21*smoothstep(-.5,.75,faSun.z),faDirect);
            vec3 trim=faSkin*shade+vec3(1.,.97,.93)*faLamp*.365*exp(-.29*pos105.y);
            outgoingLight=mix(outgoingLight,trim,faNear);
        }`);
    // 只處理前窗外側的陽台底和簷下。室內天花板、剖面仍走原本的照明。
    patch(walls.get(kit.mat.ceil),'overhang',`
        float setback=pos105.y>5.2 && pos105.y<10.?5.23:6.48;
        if(faNear>0. && pos105.z>setback && pos105.y>4.9) {
            float depth=smoothstep(0.,1.6,7.95-pos105.z);
            vec3 underside=faSkin*(.69-.24*depth)+faLamp*vec3(.15,.13,.11)*depth;
            outgoingLight=mix(outgoingLight,underside,faNear*smoothstep(0.,.12,pos105.z-setback));
        }`);
    const outside=`
        vec3 faPos=pos105;
        float faZ=faPos.z, faX=abs(faPos.x);
        bool storefront=abs(faZ-6.45)<.085 || (abs(faZ-5.22)<.07 && faPos.y>5.49 && faPos.y<9.86);
    `;
    patch(walls.get(kit.mat.steel),'frames',outside+`
        if(faNear>0. && (storefront || faZ< -7.88 || faX>7.79))
            outgoingLight=mix(outgoingLight,faSilver((vec4(normal,0.)*viewMatrix).xyz),faNear);`);
    // 側窗與背窗玻璃退入 16 公分。用洞口四邊的距離近似內縮鋁框投在玻璃上的柔影。
    const reveal=`
        float baseY=faPos.y<5.49?0.:(faPos.y<10.19?5.5:10.2);
        float localY=faPos.y-baseY;
        vec2 span=vec2(baseY==0.?5.15:4.35,0.);
        float sideGap;
        if(faZ< -7.79) {
            sideGap=min(faPos.x+7.2,-2.7-faPos.x);
            if(faPos.x>-.56) {
                sideGap=min(faPos.x+.55,5.-faPos.x);
                float sill=baseY==0.?3.4:2.7;
                span=vec2(sill+.8,sill);
            }
        } else if(faX>7.79) {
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
        float occlusion=.58*exp(-lintel*9.)+.32*exp(-gap*14.);
        outgoingLight*=1.-faNear*occlusion;
        diffuseColor.a+=faNear*occlusion*(1.-diffuseColor.a)*.52;
    `;
    patch(walls.get(kit.mat.frost),'frost',outside+`
        if(faNear>0. && faZ< -7.79){
            // 霧面只透漫射光，避免隔間與人物剪影穿出。
            outgoingLight=vec3(.69,.79,.84)*(.10+.76*faDay+.54*faLamp);
            diffuseColor.a=1.;
            ${reveal}
        }`);
    // 原玻璃只加視角反光，遠方樹冠用反射方向和高度近似，不再疊透明面。
    patch(walls.get(kit.mat.glass),'glass',outside+`
        if(faNear>0. && (storefront || faX>7.79 || faZ< -7.79 || faZ>7.87)) {
            vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
            vec3 V=normalize(cameraPosition-faPos), R=reflect(-V,N);
            float a=dot(R.xz,vec2(19.,27.))+dot(faPos.xz,vec2(.72,.86));
            float horizon=R.y+faPos.y*.035-.19-.045*sin(a)-.024*sin(3.7*a)-.012*sin(8.1*a);
            vec3 env=mix(vec3(.11,.22,.16),vec3(.57,.77,.94),smoothstep(-.035,.045,horizon));
            float edge=pow(1.-clamp(abs(dot(V,N)),0.,1.),3.);
            float weight=faNear*(.045+.955*faDay);
            outgoingLight=mix(outgoingLight,env,weight*(.20+.48*edge));
            diffuseColor.a=mix(diffuseColor.a,.125+weight*(.022+.18*edge),faNear);
            if(faZ<7.87){${reveal}}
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
    function bar(l,r,b,t,z,q,tone=1) {
        quad(metal,[l,b,z],[r,b,z],[r,t,z],[l,t,z],tone);
        for(const x of [l,r]) quad(metal,[x,b,z],[x,t,z],[x,t,q],[x,b,q],tone*.78);
        for(const y of [b,t]) quad(metal,[l,y,z],[r,y,z],[r,y,q],[l,y,q],tone*.87);
    }
    function surround(l,r,b,t,w,z,q,tone,bottom=true) {
        bar(l,l+w,b,t,z,q,tone);
        bar(r-w,r,b,t,z,q,tone);
        bar(l+w,r-w,t-w,t,z,q,tone);
        if(bottom)bar(l+w,r-w,b,b+w,z,q,tone);
    }
    function revealSides(l,r,b,t,end) {
        for(const x of [l+.004,r-.004]) {
            for(const [y,h,a,c] of [[b,t-.18,.87,.79],[t-.18,t-.045,.79,.67],[t-.045,t,.67,.55]])
                quad(paint,[x,y,0],[x,y,end],[x,h,end],[x,h,0],a,c,.11,true);
        }
        quad(paint,[l,t-.005,0],[r,t-.005,0],[r,t-.005,end],[l,t-.005,end],.67,.39,.055);
    }
    function windowFrame(l,r,b,t,cols,split,lever=false) {
        revealSides(l,r,b,t,.16);
        // 披水板向外下降 16 mm，外緣折下並回勾，滴水離牆 35 mm。
        quad(metal,[l,b+.024,-.045],[r,b+.024,-.045],[r,b+.04,.16],[l,b+.04,.16],1.18,.84);
        bar(l,r,b+.002,b+.024,-.045,-.035,.91);
        surround(l,r,b+.04,t,.055,.092,.18,1.08);
        const xs=Array.from({length:cols+1},(_,j)=>l+(r-l)*j/cols);
        const ys=split?[b+.095,split,t-.055]:[b+.095,t-.055];
        for(const x of xs.slice(1,-1))bar(x-.032,x+.032,b+.095,t-.055,.102,.18,1.04);
        for(let i=0;i<cols;i++) {
            const a=xs[i]+(i?.032:.055), c=xs[i+1]-(i===cols-1?.055:.032);
            if(split)bar(a,c,split-.03,split+.03,.105,.18,1.04);
            for(let j=1;j<ys.length;j++) {
                const y=ys[j-1]+(j>1?.03:0), h=ys[j]-(j<ys.length-1?.03:0);
                surround(a,c,y,h,.027,.132,.17,.69);
                if(lever && !i && j===1) {
                    const mid=(a+c)/2;
                    bar(mid-.024,mid+.024,y+.004,y+.038,.082,.132,.65);
                    bar(mid-.018,mid+.132,y+.012,y+.033,.067,.085,1.22);
                }
            }
        }
    }
    const handles=[];
    function fireDoor(l,r) {
        revealSides(l,r,0,2.3,.11);
        surround(l,r,0,2.3,.052,.026,.11,1.09,false);
        surround(l+.052,r-.052,.006,2.248,.011,.096,.11,.34,false);
        // 齊平壓條、三節鉸鏈與離門面的橫把。
        bar(l+.052,r-.052,.001,.004,-.012,.11,.85);
        for(const y of [.24,1.12,1.94])bar(l+.037,l+.071,y,y+.135,.012,.097,.68);
        const start=metal.length/5;
        const a=l===5.5?l+.18:r-.32, c=r-.15;
        for(const x of [a,c])bar(x-.024,x+.024,.98,1.056,.046,.11,.58);
        bar(a-.025,c+.025,.995,1.043,.014,.048,1.16);
        handles.push({l,start,end:metal.length/5,last:0});
    }
    for(const [i,y,h] of [[1,0,5.15],[2,5.5,4.35],[3,10.2,4.35]]) {
        point=(u,v,d)=>[u-8,v,d-8];
        windowFrame(.8,5.3,y,y+h,3,y+2.7);
        const sill=y+(i===1?3.4:2.7);
        windowFrame(7.45,13,sill,sill+.8,4,null,true);
        if(i===1) for(const [l,r] of [[5.5,6.7],[9.75,10.75],[13.95,15.05]])fireDoor(l,r);
        for(const sign of [-1,1]) {
            point=(u,v,d)=>[sign*(8-d),v,u-8];
            windowFrame(3.5,4.85,y+(i===1?.3:0),y+h,1,y+2.7);
            if(i>1) {
                const high=i===3&&sign===1;
                windowFrame(6,13.05,y+(high?2.8:.9),y+3.8,3,high?null:y+2.7);
            }
        }
        const z=i===2?5.2:6.45;
        point=(u,v,d)=>[u-8,v,z-d];
        const glassDepth=i===1?.035:-.015;
        surround(.4,15.6,y,y+h,.055,-.096,glassDepth+.02,1.04,false);
        surround(.455,15.545,y,y+h-.055,.026,-.038,glassDepth+.01,.71,false);
        // 固定片下槽收住玻璃與室內地坪的交界，避開圓柱與所有滑門淨寬。
        const bays=i===2?[[.481,3.034],[4.666,11.334],[12.966,15.519]]:
            [[.481,5.4],[5.9,6.704],[9.296,10.1],[10.6,15.519]];
        for(const [a,b] of bays)bar(a,b,y+.001,y+.046,-.041,glassDepth+.016,.96);
        if(i===3)bar(6.704,9.296,y+.001,y+.046,-.041,glassDepth+.016,.96);
        for(const x of [2.08,3.85,6.75,9.25,12.15,13.92]) {
            const low=(i===2 && (x===3.85 || x===12.15)) || (i===1 && (x===6.75 || x===9.25));
            bar(x-.025,x+.025,y+(low?2.82:.046),y+h-.081,-.068,glassDepth,.95);
        }
        for(const l of i===1?[6.75]:i===2?[3.08,11.38]:[]) {
            const r=l+(i===1?2.5:1.54);
            surround(l-.046,r+.046,y,y+2.7,.046,-.106,-.025,.93,false);
            // 一樓機箱背板收到門楣底，從街上不露出室內出口燈的背面。
            if(i===1)bar(l-.055,r+.055,2.82,2.95,-.085,.018,.89);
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
            const a=open*Math.PI/2,c=Math.cos(a),s=Math.sin(a),x=h.l+.054-8,z=.096-8;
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
        // 近景夜色轉為中性灰，保持原全景和日照。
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
