/* 平面座標沿用 shell。保留原有 24/30 mm 玻璃、霧玻璃及活動門，避免重疊透明面。 */
window.Facade105 = function(T, {kit, glassEnv, walls, skin={value:new T.Color(0xffffff)}}) {
    const group=new T.Group(), active={value:0}, spill={value:0};
    group.name='近景門窗'; group.visible=false;
    // 在原本連續的外皮上算塗料與接地影，樓板、柱、牆共用世界座標。
    const wall=walls?.get(kit.mat.wall);
    if(wall) {
        const before=wall.onBeforeCompile, key=wall.customProgramCacheKey;
        wall.customProgramCacheKey=function(){return key.call(this)+'|facade105';};
        wall.onBeforeCompile=function(s,gl) {
            before.call(this,s,gl);
            s.uniforms.faNear=active;
            s.fragmentShader='uniform float faNear;\n'+s.fragmentShader.replace(
                'if (face || rim || post) outgoingLight = skin105;',`
                bool entry = pos105.z>6.45 && pos105.z<7.95 && p.x<2.65 && pos105.y<5.15;
                if (face || rim || post || (entry && faNear>0.)) {
                    outgoingLight=skin105;
                    if(faNear>0.) {
                        float y=max(pos105.y,0.);
                        float ao=.21*exp(-y*5.)+.065*exp(-abs(y-15.94)*11.);
                        if(entry && y<2.96)
                            ao+=.29*smoothstep(0.,1.5,7.95-pos105.z)*(.45+.55*smoothstep(1.,2.95,y));
                        vec3 cell=fract(floor(pos105*380.)*vec3(.1031,.1030,.0973));
                        cell+=dot(cell,cell.yzx+33.33);
                        float grain=fract((cell.x+cell.y)*cell.z)-.5;
                        float closeUp=1.-smoothstep(2.,12.,length(vViewPosition));
                        outgoingLight*=1.+faNear*(grain*.038*closeUp-ao);
                    }
                }`);
        };
    }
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
    function opening(l,r,b,t,door=false,depth=.225,front=0) {
        const w=.026, f=front-.004, end=front+depth;
        // 洞口上端加密，讓過梁的陰影在 18 公分內淡出。
        for(const x of [l+.004,r-.004]) {
            for(const [y,h,a,c] of [[b,t-.18,.97,.94],[t-.18,t-.045,.94,.84],[t-.045,t,.84,.69]]) {
                quad(paint,[x,y,f],[x,y,end],[x,h,end],[x,h,f],a,c,.11,true);
            }
        }
        const flat=(bin,y,h,z,q,a,c,k)=>quad(bin,[l,y,z],[r,y,z],[r,h,q],[l,h,q],a,c,k);
        flat(paint,t-.005,t-.005,f,end,.82,.53,.055);
        if(depth>.05) flat(metal,t-.007,t-.007,f+.029,f+.035);
        if(!door) flat(paint,b+.004,b+.015,f,end,.99,.79,.19);
        // 折邊金屬型材，正面 26 mm，回折 32 mm。
        const frame=(x,u,y,h)=>{
            const z=end-.032;
            quad(metal,[x,y,z],[u,y,z],[u,h,z],[x,h,z]);
            for(const v of [x,u]) quad(metal,[v,y,z],[v,h,z],[v,h,end],[v,y,end]);
            for(const v of [y,h]) quad(metal,[x,v,z],[u,v,z],[u,v,end],[x,v,end]);
        };
        frame(l,l+w,b,t); frame(r-w,r,b,t);
        frame(l+w,r-w,t-w,t);
        if(!door) frame(l+w,r-w,b,b+w);
    }
    for(const [i,y,h] of [[1,0,5.15],[2,5.5,4.35],[3,10.2,4.35]]) {
        point=(u,v,d)=>[u-8,v,d-8];
        opening(.8,5.3,y,y+h);
        const sill=y+(i===1?3.4:2.7);
        opening(7.45,13,sill,sill+.8,false,.15);
        // 後門原有實心門片齊牆，框留在外緣，避免埋入門板。
        if(i===1) for(const [l,r] of [[5.5,6.7],[9.75,10.75],[13.95,15.05]])
            opening(l,r,0,2.3,true,.04,-.014);
        for(const sign of [-1,1]) {
            point=(u,v,d)=>[sign*(8-d),v,u-8];
            opening(3.5,4.85,y+(i===1?.3:0),y+h);
            if(i>1) opening(6,13.05,y+(i===3&&sign===1?2.8:.9),y+3.8);
        }
        const z=i===2?5.2:6.45;
        point=(u,v,d)=>[u-8,v,z-d];
        opening(.4,15.6,y,y+h,true,.225,-.25);
        if(i===1) opening(6.75,9.25,0,2.7,true,.225,-.27);
        if(i===2) for(const l of [3.08,11.38]) opening(l,l+1.54,y,y+2.7,true,.225,-.27);
    }
    const white=new T.MeshBasicMaterial({side:T.DoubleSide});
    white.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{faSkin:skin,faLamp:spill});
        s.vertexShader='attribute vec2 shade; varying vec2 faShade;\n'+s.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nfaShade=shade;');
        s.fragmentShader='uniform vec3 faSkin; uniform float faLamp; varying vec2 faShade;\n'+s.fragmentShader.replace(
            '#include <opaque_fragment>',`outgoingLight=faSkin*faShade.x+vec3(1.,.86,.68)*faLamp*faShade.y;
            #include <opaque_fragment>`);
    };
    const alloy=new T.MeshStandardMaterial({color:0x42474c,metalness:.74,roughness:.32,
        side:T.DoubleSide,envMap:glassEnv||null,envMapIntensity:.55});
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
    return {group,update({distance,night=0,open,floor}) {
        group.visible=floor===0 && distance<95;
        active.value=group.visible?1:0;
        spill.value=open?Number(night):0;
    }};
};
