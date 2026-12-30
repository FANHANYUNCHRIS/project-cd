{
const T=THREE,$=q=>document.querySelector(q),Q=new URLSearchParams(location.search);
const tex=(u,o={})=>new Promise((ok,no)=>new T.TextureLoader().load(u,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;Object.assign(t,o);ok(t)},0,no));
const make=el=>{const r=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,2));return r};
const VIEW={整座:[7.7,.8,7.6,6.4,-22,24],結帳區:[6.3,.95,7.9,3.1,-14,20],蛋糕櫃:[8.3,.78,8.4,2.1,-14,10],咖啡機:[6.4,1.14,5.95,1.45,16,13]};
const cam=new T.PerspectiveCamera(35,1,.05,60),now={},goal={};
const set=(o,v)=>{[o.x,o.y,o.z,o.d,o.a,o.e]=v};set(now,VIEW.整座);set(goal,VIEW.整座);
const sides={};

/* ───── 現在：和官網相同的燈光、材質、影子 */
async function before(){
  const R=make($('#A canvas')),S=new T.Scene();S.background=new T.Color('#fff');R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  S.add(new T.HemisphereLight('#ffffff','#e4e6ec',1.5375));const sun=new T.DirectionalLight('#fffaf3',2.2181);
  sun.position.set(-1.96-0+0,83.29,93.19).setLength(34).add(new T.Vector3(-.3,0,0));sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-17,right:17,top:15,bottom:-15,near:1,far:260});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;S.add(sun);
  const pm=new T.PMREMGenerator(R),E=new T.Scene();
  E.add(new T.Mesh(new T.SphereGeometry(32,32,16),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',fragmentShader:'varying float vY; void main(){ vec3 top = vec3(.90,.92,.96), hor = vec3(.56,.65,.75), bot = vec3(.19,.20,.23); gl_FragColor = vec4(vY >= 0. ? mix(hor, top, smoothstep(0., .65, vY)) : mix(hor, bot, smoothstep(0., .45, -vY)), 1.); }'})));
  for(const[x,y,z,w,h]of[[9,10,11,12,1.8],[-11,7.5,8,10,1.5],[3,12,-10,13,1.8]]){const p=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:new T.Color(2.6,2.65,2.75),side:T.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);p.scale.set(w,h,1);E.add(p)}
  const env=pm.fromScene(E,0,.1,64).texture;
  const[L,buf,menu]=await Promise.all([fetch('now.json').then(r=>r.json()),fetch('now.bin').then(r=>r.arrayBuffer()),tex('menu.webp',{colorSpace:T.SRGBColorSpace})]);menu.wrapS=menu.wrapT=T.ClampToEdgeWrapping;
  for(const o of L){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,o.o[0],o.n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,o.o[1],o.n*3),3,true));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,o.o[2],o.n*2),2));
    const sign=o.mat==='品項螢幕',m=new T.MeshStandardMaterial({color:'#'+o.color,roughness:o.r??1,metalness:o.m??0,transparent:o.op<1,opacity:o.op,depthWrite:o.op===1,side:o.side});
    if(sign){m.emissiveMap=menu;m.emissive.set('#fff');m.emissiveIntensity=o.ei}else if(o.e)m.emissive.set('#'+o.e),m.emissiveIntensity=o.ei;
    if(['steel','black','screen','glass'].includes(o.mat)){m.envMap=env;m.envMapIntensity=o.env}
    const k=new T.Mesh(g,m);k.castShadow=o.cast;k.receiveShadow=o.rec;if(o.mat==='floor'){k.geometry=new T.PlaneGeometry(7.75,5.6).rotateX(-Math.PI/2);k.position.set(-.175,0,.4);m.map=tile()}
    if(o.mat==='wall'){k.geometry=new T.PlaneGeometry(7.75,4.75);k.position.set(-.175,2.375,-2.4)}S.add(k)}
  R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;sides.A={R,S,el:$('#A')};
}
function tile(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,512);g.strokeStyle='#efefef';g.lineWidth=3;g.strokeRect(0,0,512,512);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7.75/1.2,5.6/1.2);t.anisotropy=8;return t}

/* ───── 擬真版：光影事先算好存在 light.webp，不用即時燈光與影子 */
async function after(){
  const R=make($('#B canvas')),S=new T.Scene();S.background=new T.Color('#fff');
  // 亮部平順收斂，白色仍是白色
  T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 c ){ c*=toneMappingExposure; float k=.78; vec3 h=k+(1.-k)*(1.-exp(-(c-k)/(1.-k))); return mix(c,h,step(vec3(k),c)); }`);
  R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=+Q.get('ex')||.99;
  const[J,buf,lm,envI,menu,bn,br,sn,sr,pn,pc,cn,fr]=await Promise.all([fetch('new.json').then(r=>r.json()),fetch('new.bin').then(r=>r.arrayBuffer()),tex('light.webp',{colorSpace:T.SRGBColorSpace}),tex('env.webp'),tex('menu.webp',{colorSpace:T.SRGBColorSpace}),...['brush_n','brush_r','solid_n','solid_r','sponge_n','sponge_c','cream_n','floor_r'].map(n=>tex(n+'.webp'))]);
  pc.colorSpace=T.SRGBColorSpace;lm.wrapS=lm.wrapT=menu.wrapS=menu.wrapT=T.ClampToEdgeWrapping;lm.channel=1;
  // 環境反射
  const c=document.createElement('canvas');c.width=envI.image.width;c.height=envI.image.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(envI.image,0,0);const px=x.getImageData(0,0,c.width,c.height).data,f=new Float32Array(px.length),W=c.width;
  for(let y=0;y<c.height;y++)for(let i=0;i<W;i++){const s=(y*W+i)*4,d=((c.height-1-y)*W+i)*4;for(let k=0;k<3;k++){const v=px[s+k]/255;f[d+k]=(v<.04045?v/12.92:((v+.055)/1.055)**2.4)*J.env}f[d+3]=1}
  const eq=new T.DataTexture(f,W,c.height,T.RGBAFormat,T.FloatType);eq.mapping=T.EquirectangularReflectionMapping;eq.minFilter=eq.magFilter=T.LinearFilter;eq.needsUpdate=true;const env=new T.PMREMGenerator(R).fromEquirectangular(eq).texture;eq.dispose();
  const rep=(t,m)=>{t=t.clone();t.repeat.set(1/m,1/m);t.needsUpdate=true;return t};
  const K={floor:{color:'#f0f0f1',roughness:.42,roughnessMap:rep(fr,2.4),map:null},wall:{color:'#f3f3f3',roughness:.85,normalMap:rep(sn,.12),ns:.18},
    solid:{vertexColors:true,normalMap:rep(sn,.12),roughnessMap:rep(sr,.5),ns:.08},steel:{color:'#c6c8ca',metalness:1,roughness:.36,normalMap:rep(bn,.32),roughnessMap:rep(br,.32),ns:.3},
    plain:{vertexColors:true},蛋糕體:{vertexColors:true,map:rep(pc,.09),normalMap:rep(pn,.09),ns:1.1},抹面:{vertexColors:true,normalMap:rep(cn,.11),ns:.5}};
  const patch=(m,kind)=>{m.onBeforeCompile=s=>{
    if(m.vertexColors){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 rm;varying vec2 vRM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=rm;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=vRM.x;')}
    // 漫射光只用算好的；反射在暗處跟著變暗
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/,'').replace(/irradiance \+= lightMapIrradiance;/,`irradiance += lightMapIrradiance;
      occ105=clamp(dot(lightMapIrradiance,vec3(.333))/PI*${kind==='steel'?'1.5':'1.7'}+${kind==='steel'?'.12':'.03'},0.,1.);`)+'\nradiance*=occ105;').replace('void main() {','float occ105=1.;\nvoid main() {');
    if(kind==='floor')s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wp105;').replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=wp105.xz/1.2,ed=abs(fract(q+.5)-.5);float aa=max(fwidth(q.x),fwidth(q.y));diffuseColor.rgb*=1.-(1.-smoothstep(.0022-aa,.0022+aa,min(ed.x,ed.y)))*.22*(1.-smoothstep(.012,.06,aa));`),
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp105;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp105=(modelMatrix*vec4(position,1.)).xyz;');
  };m.customProgramCacheKey=()=>'t'+kind};
  const M={};for(const[n,o]of Object.entries(K)){const{ns,...p}=o;for(const k in p)if(p[k]===null)delete p[k];const m=M[n]=new T.MeshStandardMaterial({roughness:1,...p,lightMap:lm,lightMapIntensity:Math.PI*J.lm,envMap:env,envMapIntensity:{steel:1.05,plain:.36,蛋糕體:.2,抹面:.25}[n]??.9});if(ns)m.normalScale.set(ns,ns);patch(m,n)}
  M.emit=new T.MeshBasicMaterial({vertexColors:true});M.menu=new T.MeshStandardMaterial({color:'#000',roughness:.22,emissive:'#fff',emissiveMap:menu,emissiveIntensity:1,envMap:env,envMapIntensity:.18});
  M.glass=new T.MeshStandardMaterial({color:'#cfe3e0',roughness:.03,metalness:0,transparent:true,opacity:.07,depthWrite:false,envMap:env,envMapIntensity:1,side:T.DoubleSide});
  // 玻璃：正面看透，斜看才有反光
  M.glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);vec3 sp=totalSpecular;outgoingLight=totalDiffuse+sp*2.2;diffuseColor.a=clamp(.05+fr*.42+max(max(sp.r,sp.g),sp.b)*.55,0.,.7);\n#include <opaque_fragment>')};
  for(const p of J.parts){const g=new T.BufferGeometry(),n=p.nv,o=p.o,P=new Uint16Array(buf,o.p,n*3),q=new Float32Array(n*3),a=new Uint16Array(buf,o.a,n*2),u=new Float32Array(n*2);
    for(let i=0;i<n*3;i++)q[i]=P[i]/65535*p.s[i%3]+p.lo[i%3];for(let i=0;i<n*2;i++)u[i]=a[i]/65535*p.u0[2+i%2]+p.u0[i%2];
    g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,o.n,n*3),3,true));g.setAttribute('uv1',new T.BufferAttribute(new Uint16Array(buf,o.b,n*2),2,true));
    const cs=new Float32Array(n*3),cb=new Uint8Array(buf,o.c,n*3);for(let i=0;i<n*3;i++){const v=cb[i]/255;cs[i]=v<.04045?v/12.92:((v+.055)/1.055)**2.4}g.setAttribute('color',new T.BufferAttribute(cs,3));g.setAttribute('rm',new T.BufferAttribute(new Uint8Array(buf,o.r,n*2),2,true));
    g.setIndex(new T.BufferAttribute(p.i4?new Uint32Array(buf,o.i,p.ni):new Uint16Array(buf,o.i,p.ni),1));
    let k;if(p.name==='cake'){k=new T.InstancedMesh(g,M[p.part],p.at.length);const mt=new T.Matrix4(),e=new T.Euler();p.at.forEach(([x,y,z],i)=>{e.set(0,((Math.round(x*100)*7+Math.round(y*100)*3+Math.round(z*100))%5-2)*.16,0);mt.makeRotationFromEuler(e).setPosition(x-8,y,z-8);k.setMatrixAt(i,mt)});k.computeBoundingSphere()}
    else{k=new T.Mesh(g,M[p.name]);k.position.set(-8,0,-8)}
    if(p.name==='glass')k.renderOrder=5;S.add(k)}
  $('#w').remove();sides.B={R,S,el:$('#B')};
}

/* ───── 兩邊共用同一個鏡頭 */
let dirty=9,mode='並排',pose=o=>{const a=o.a*Math.PI/180,e=o.e*Math.PI/180;cam.position.set(o.x-8+Math.sin(a)*Math.cos(e)*o.d,o.y+Math.sin(e)*o.d,o.z-8+Math.cos(a)*Math.cos(e)*o.d);cam.lookAt(o.x-8,o.y,o.z-8)};
const draw=()=>{pose(now);for(const s of Object.values(sides)){if(s.el.hidden)continue;const w=s.el.clientWidth,h=s.el.clientHeight;if(s.w!==w||s.h!==h){s.R.setSize(w,h,false);s.w=w;s.h=h}cam.aspect=w/h;cam.fov=w<h?46:35;cam.updateProjectionMatrix();s.R.render(s.S,cam)}};
const loop=()=>{let k=0;for(const p in goal){const d=goal[p]-now[p];now[p]+=d*.16;k+=Math.abs(d)}if(k>.002)dirty=3;if(dirty>0){dirty--;draw()}requestAnimationFrame(loop)};
const seg=(id,L,f,first)=>{const b=L.map(n=>{const e=document.createElement('button');e.textContent=n;e.setAttribute('aria-pressed',n===first);e.onclick=()=>{b.forEach(q=>q.setAttribute('aria-pressed',q===e));f(n);dirty=5};$(id).append(e);return e})};
seg('#v',Object.keys(VIEW),n=>set(goal,VIEW[n]),'整座');seg('#s',['並排','現在','擬真版'],n=>{$('#A').hidden=n==='擬真版';$('#B').hidden=n==='現在'},'並排');
const pt=new Map();let gap=0;const el=$('main');
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};el.onpointerup=el.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
const zoom=k=>{goal.d=Math.max(.7,Math.min(9,goal.d*k))};
el.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
  if(pt.size===1){goal.a=Math.max(-75,Math.min(75,goal.a-dx*.25));goal.e=Math.max(3,Math.min(70,goal.e+dy*.2))}else{const[a,b]=[...pt.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(gap/g);gap=g}};
el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});new ResizeObserver(()=>dirty=5).observe(el);
window.TEST={sides,VIEW,now,goal,set,pose,cam,draw};
Promise.all([before(),after()]).then(()=>{dirty=20;window.READY=1},e=>{console.error(e);$('#w')&&($('#w').textContent='載入失敗，請重新整理')});loop();
}
