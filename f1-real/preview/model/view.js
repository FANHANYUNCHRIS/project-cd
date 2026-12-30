{
const T=THREE,$=q=>document.querySelector(q),el=$('#c');
const R=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const S=new T.Scene();S.background=new T.Color('#eef0f2');S.add(new T.HemisphereLight('#ffffff','#a4a8b0',1.35));
const sun=new T.DirectionalLight('#ffffff',2.1);sun.position.set(-7,17,15);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:50});sun.shadow.bias=-.0003;sun.shadow.normalBias=.02;S.add(sun);
const fill=new T.DirectionalLight('#ffffff',.7);fill.position.set(12,6,6);S.add(fill);
// 位置：x、y 高、z（公尺）、距離、左右角、上下角
const VIEW={整層:[8,.9,7.9,23,0,50],結帳與咖啡:[6.3,1,7.2,4.2,-12,24],蛋糕櫃:[9.4,.8,8.3,3.6,8,18],麵包架:[14.6,1,11,4,-35,20],中島:[12,.8,11.9,4,-8,30],咖啡豆架:[1.2,1,11.5,3.6,40,18],自助檯:[13.8,.9,6.6,3.4,-10,24],廁所:[8.3,.6,1.5,9,0,80],大門:[8,1.8,14.6,9,0,12]};
const cam=new T.PerspectiveCamera(35,1,.05,80),now={},goal={},set=(o,v)=>{[o.x,o.y,o.z,o.d,o.a,o.e]=v};set(now,VIEW.整層);set(goal,VIEW.整層);
let dirty=5,porch=null;const V3=new T.Vector3();
const draw=()=>{const w=el.clientWidth,h=el.clientHeight,r=Math.max(1,Math.min(1.9,1.35/(w/h))),a=now.a*Math.PI/180,e=now.e*Math.PI/180,d=now.d*r;if(el.w!==w||el.h!==h){R.setSize(w,h,false);el.w=w;el.h=h}cam.aspect=w/h;cam.updateProjectionMatrix();
  V3.set(now.x-8,now.y,now.z-8);cam.position.set(V3.x+Math.sin(a)*Math.cos(e)*d,V3.y+Math.sin(e)*d,V3.z+Math.cos(a)*Math.cos(e)*d);cam.lookAt(V3);R.render(S,cam)};
const loop=()=>{let k=0;for(const p in goal){const q=goal[p]-now[p];now[p]+=q*.16;k+=Math.abs(q)}if(k>.002)dirty=2;if(dirty>0){dirty--;draw()}requestAnimationFrame(loop)};
const bs=Object.keys(VIEW).map(n=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',n==='整層');b.onclick=()=>{bs.forEach(q=>q.setAttribute('aria-pressed',q===b));goal.a=now.a;set(goal,VIEW[n]);if(porch)porch.visible=n==='大門';dirty=3;now.a-=Math.round((now.a-goal.a)/360)*360};$('#v').append(b);return b});
const pt=new Map();let gap=0,mid=null;const zoom=k=>{goal.d=Math.max(.8,Math.min(34,goal.d*k))};
const pan=(dx,dy)=>{const a=now.a*Math.PI/180,k=now.d/el.clientHeight*.75;goal.x-=(Math.cos(a)*dx+Math.sin(a)*dy)*k;goal.z-=(-Math.sin(a)*dx+Math.cos(a)*dy)*k;goal.x=Math.max(0,Math.min(16,goal.x));goal.z=Math.max(0,Math.min(16,goal.z))};
el.oncontextmenu=e=>e.preventDefault();
el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);pt.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});gap=0;mid=null};el.onpointerup=el.onpointercancel=e=>{pt.delete(e.pointerId);gap=0;mid=null};
el.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pt.size===1){if(p.b===1)pan(dx,dy);else{goal.a-=dx*.25;goal.e=Math.max(3,Math.min(88,goal.e+dy*.2))}}else{const[a,b]=[...pt.values()],g=Math.hypot(a.x-b.x,a.y-b.y),m=[(a.x+b.x)/2,(a.y+b.y)/2];if(gap)zoom(gap/g);if(mid)pan(m[0]-mid[0],m[1]-mid[1]);gap=g;mid=m}};
el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});new ResizeObserver(()=>dirty=3).observe(el);
(async()=>{const J=await(await fetch('model/f1.json')).json(),r=await fetch('model/f1.bin'),rd=r.body.getReader(),total=Math.max(...J.map(p=>p.i+p.ni*4)),all=new Uint8Array(total);let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;all.set(value,n);n+=value.length;$('#w').textContent='正在載入模型 '+Math.round(n/total*100)+'%'}
  const M={solid:new T.MeshLambertMaterial({color:'#e3e5e8'}),mirror:new T.MeshLambertMaterial({color:'#aeb6be'}),porch:0,glass:new T.MeshLambertMaterial({color:'#9fc4cc',transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide})};
  M.porch=M.wall=M.solid;for(const p of J){const g=new T.BufferGeometry(),q=new Uint16Array(all.buffer,p.p,p.nv*3);g.setAttribute('position',new T.BufferAttribute(q,3,true));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(all.buffer,p.n,p.nv*3),3,true));g.setIndex(new T.BufferAttribute(new Uint32Array(all.buffer,p.i,p.ni),1));
    // 位置是壓縮過的 0～1；法線先乘回比例，放大後方向才正確
    const N=new Float32Array(p.nv*3),src=g.attributes.normal.array;for(let i=0;i<N.length;i++)N[i]=src[i]/120*p.s[i%3];g.setAttribute('normal',new T.BufferAttribute(N,3));
    const k=new T.Mesh(g,M[p.name]);k.scale.set(...p.s);k.position.set(p.lo[0]-8,p.lo[1],p.lo[2]-8);k.receiveShadow=p.name!=='glass';k.castShadow=p.name==='solid';k.frustumCulled=false;if(p.name==='porch'){porch=k;k.castShadow=false;k.visible=false}if(p.name==='glass')k.renderOrder=2;S.add(k)}
  R.shadowMap.needsUpdate=true;$('#w').remove();dirty=5;window.READY=1;
})().catch(e=>{console.error(e);$('#w').textContent='載入失敗，請重新整理'});loop();window.PV={goal,now,set,VIEW,draw,R};
}
