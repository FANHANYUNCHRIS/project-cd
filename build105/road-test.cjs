// 直接載入 park.js 的鋪面與樹木座標，不需要瀏覽器或額外套件。
const fs = require('fs');
const vm = require('vm');
const { execFileSync } = require('child_process');
const source = fs.readFileSync(require('path').join(__dirname, 'park.js'), 'utf8');
// 以正式 kit 建出全園幾何，逐個 mesh 檢查 position，避免 NaN 進入 WebGL。
const threeModule = { exports: {} };
const threePath = require('path').join(__dirname, 'three.local.js');
new Function('module', 'exports', 'self', fs.readFileSync(threePath, 'utf8') + ';if(typeof THREE!=="undefined")module.exports=THREE;')
  .call(globalThis, threeModule, threeModule.exports, globalThis);
const THREE = Object.keys(threeModule.exports).length ? threeModule.exports : globalThis.THREE;
const geometryWindow = {}, geometryContext = { window: geometryWindow, THREE, console, Math };
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname, 'kit.js'), 'utf8'), geometryContext);
vm.runInNewContext(source, geometryContext);
const parkGeometry = geometryWindow.Park105(THREE, geometryWindow.Kit105(THREE));
let geometryCount = 0;
const invalidGeometry = [];
parkGeometry.traverse(o => {
  if (!o.isMesh) return;
  geometryCount++;
  const position = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
  if (!position) return;
  for (let i = 0; i < position.array.length; i++) if (!Number.isFinite(position.array[i])) {
    invalidGeometry.push(`${o.name || '(未命名)'}[${i}]=${position.array[i]}`);
    break;
  }
});
if (invalidGeometry.length) throw new Error(`全園幾何 position 含 NaN/Infinity：${invalidGeometry.slice(0, 12).join('；')}（共 ${invalidGeometry.length} 個 mesh）`);
const roads = [], trees = [];
const roadMats = new Set(['asphalt', 'parking', 'paving', 'deck', 'curb', 'tactile']);
const fakeBuilder = name => {
  const b = { mat: { river: {} }, box(m,x,y,z,w,h,d,ry=0) { if (roadMats.has(m)) { const c=Math.cos(ry),s=Math.sin(ry),pts=[]; for(const [a,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]) pts.push([x+a*w*c/2+q*d*s/2,z-a*w*s/2+q*d*c/2]); roads.push({m,pts,top:y+h}); } return b; },
    round(m,x,y,z,w,h,d,r,ry=0) { return b.box(m,x,y,z,w,h,d,ry); },
    cyl(m,x,y,z,r,h,r2) { if(roadMats.has(m)) roads.push({m,circle:[x,z,Math.max(r,r2||r)],top:y+h}); return b; },
    slab(m,pts,y=0,h=0) { if(roadMats.has(m)) roads.push({m,pts,top:y+h}); return b; },
    arc(m,cx,cz,r0,r1,a0,a1,y=0,h=0) { const n=Math.max(6,Math.ceil(Math.abs(a1-a0)*r1)),pts=[]; for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;pts.push([cx+r1*Math.cos(a),cz+r1*Math.sin(a)]);} for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;pts.push([cx+r0*Math.cos(a),cz+r0*Math.sin(a)]);} return b.slab(m,pts,y,h); },
    tube(){return b;}, ball(){return b;}, ring(){return b;}, geo(){return b;}, plan(){return b;}, done(){return {userData:{},children:[],add(){}};},
    many(label,draw,spots){ if(/^tree-trunk$/.test(label)) trees.push(...spots.map(p=>[p[0],p[2],p[4]||1])); draw(fakeBuilder(label)); return b; }
  }; return b;
};
class Attr { constructor(array,itemSize){this.array=array;this.itemSize=itemSize;} }
class Geo { setAttribute(){return this;} setIndex(){return this;} computeVertexNormals(){return this;} }
class Mesh { constructor(){this.name='';} }
const T={BufferGeometry:Geo,Float32BufferAttribute:Attr,Mesh};
const context={window:{},Math,Array,console}; vm.runInNewContext(source,context);
context.window.Park105(T,{builder:fakeBuilder,mat:{river:{}}});
function insidePoly(x,z,p){let yes=false; for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j],dx=xj-xi,dz=zj-zi,l2=dx*dx+dz*dz,t=l2?Math.max(0,Math.min(1,((x-xi)*dx+(z-zi)*dz)/l2)):0; if(Math.hypot(x-(xi+t*dx),z-(zi+t*dz))<.01)return true; if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)yes=!yes;} return yes;}
function interiorAt(x,z,r){if(r.circle)return Math.hypot(x-r.circle[0],z-r.circle[1])<r.circle[2]-.01;let yes=false;for(let i=0,j=r.pts.length-1;i<r.pts.length;j=i++){const [xi,zi]=r.pts[i],[xj,zj]=r.pts[j],dx=xj-xi,dz=zj-zi,l2=dx*dx+dz*dz,t=l2?Math.max(0,Math.min(1,((x-xi)*dx+(z-zi)*dz)/l2)):0;if(Math.hypot(x-(xi+t*dx),z-(zi+t*dz))<.01)return false;if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)yes=!yes;}return yes;}
function surfacesAt(x,z){return roads.filter(r=>r.circle?Math.hypot(x-r.circle[0],z-r.circle[1])<=r.circle[2]:insidePoly(x,z,r.pts));}
function covered(x,z){return surfacesAt(x,z).length>0;}
const collisions=trees.filter(([x,z,s])=>covered(x,z));
if(collisions.length) throw new Error(`樹幹中心落在鋪面內：${collisions.slice(0,8).map(p=>p.slice(0,2).join(',')).join('；')}（共 ${collisions.length} 棵）`);
// 每 0.5 公尺走完整段路口、停車場出入口與步道交界，取樣線兩側及中心。
const paths=[
  ['中央步道／廣場',[-3,64.5],[3,64.5]],['中央步道／環道',[-3,72.2],[3,72.2]],
  ['環道南側斑馬線',[-3,76.0],[3,76.0]],
  ['停車場西側斑馬線',[36.5,24.0],[36.5,26.0]],['停車場東側斑馬線',[42.5,24.0],[42.5,26.0]],
  ['停車場斑馬線中心',[36.5,25.1],[42.5,25.1]],['停車場北步道',[42.5,15.5],[47.5,15.5]],
  ['北側環道／引道',[-3.1,-72.5],[3.5,-72.5]],['店後步道／引道',[-1.1,-57.7],[3.3,-57.7]],
  ['停車引道／環形車道',[-1.1,-36.0],[3.3,-36.0]]
];
let sampled=0, gaps=0, sameLevel=0; const gapExamples=[], overlapExamples=[];
for(const [label,a,b] of paths){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/.5);
  for(let i=0;i<=n;i++){
    const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t; sampled++;
    for(const [ox,oz] of [[0,0]]){
      const at=surfacesAt(x+ox,z+oz); if(!at.length){gaps++;if(gapExamples.length<12)gapExamples.push(`${label}(${(x+ox).toFixed(2)},${(z+oz).toFixed(2)})`);continue;}
      const top=at.reduce((v,r)=>Math.max(v,r.top),-Infinity),ties=at.filter(r=>Math.abs(r.top-top)<.005);
      if(ties.filter(r=>interiorAt(x,z,r)).length>1){sameLevel++;if(overlapExamples.length<8)overlapExamples.push(`${label}(${x.toFixed(2)},${z.toFixed(2)}):${ties.map(r=>r.m).join('/')}`);}
    }
  }
}
// 沿整段半圓車道中心線，弧長每 0.5 公尺檢查一次。
for(let d=0;d<=180;d+=.5/76*180/Math.PI){const a=d*Math.PI/180;if(!covered(76*Math.sin(a),76*Math.cos(a)))gaps++;sampled++;}
if(gaps)throw new Error(`${paths.length} 條道路交界線每 0.5 公尺取樣有 ${gaps} 個未覆蓋點：${gapExamples.join('；')}`);
if(sameLevel)throw new Error(`道路交界處有 ${sameLevel} 個同高度重疊取樣點：${overlapExamples.join('；')}`);
// 將所有路面、多邊形、圓弧和停車場逐格投到全園區 0.5m 網格，列出最高表面。
const step=.5, cellMap=new Map(), bounds={x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity};
for(const r of roads){
  let x0,x1,z0,z1;if(r.circle){const [x,z,rad]=r.circle;x0=x-rad;x1=x+rad;z0=z-rad;z1=z+rad;}else{x0=Math.min(...r.pts.map(p=>p[0]));x1=Math.max(...r.pts.map(p=>p[0]));z0=Math.min(...r.pts.map(p=>p[1]));z1=Math.max(...r.pts.map(p=>p[1]));}
  bounds.x0=Math.min(bounds.x0,x0);bounds.x1=Math.max(bounds.x1,x1);bounds.z0=Math.min(bounds.z0,z0);bounds.z1=Math.max(bounds.z1,z1);
  for(let x=Math.floor(x0/step)*step+step/2;x<=x1;x+=step)for(let z=Math.floor(z0/step)*step+step/2;z<=z1;z+=step){
    if(r.circle?Math.hypot(x-r.circle[0],z-r.circle[1])<=r.circle[2]:insidePoly(x,z,r.pts)){const key=`${Math.floor(x/step)},${Math.floor(z/step)}`;if(!cellMap.has(key))cellMap.set(key,[]);cellMap.get(key).push(r);}
  }
}
const topKinds={}, gridWidth=Math.ceil((bounds.x1-bounds.x0)/step),gridDepth=Math.ceil((bounds.z1-bounds.z0)/step);
let topOverlaps=0, narrowGrassGaps=0;const gridOverlapExamples=[],grassGapExamples=[];
for(const [key,list] of cellMap){const top=Math.max(...list.map(r=>r.top)),tops=list.filter(r=>Math.abs(r.top-top)<.005),[ix,iz]=key.split(',').map(Number);topKinds[tops.map(r=>r.m).sort()[0]]=(topKinds[tops.map(r=>r.m).sort()[0]]||0)+1;if(tops.filter(r=>interiorAt(ix*step+step/2,iz*step+step/2,r)).length>1){topOverlaps++;if(gridOverlapExamples.length<8)gridOverlapExamples.push(`${ix*step+step/2},${iz*step+step/2}:${tops.map(r=>r.m).join('/')}`);}}
for(let ix=-Math.ceil(120/step);ix<Math.ceil(120/step);ix++)for(let iz=-Math.ceil(120/step);iz<Math.ceil(120/step);iz++){
  const k=`${ix},${iz}`;if(cellMap.has(k))continue;
  if((cellMap.has(`${ix-1},${iz}`)&&cellMap.has(`${ix+1},${iz}`))||(cellMap.has(`${ix},${iz-1}`)&&cellMap.has(`${ix},${iz+1}`))){narrowGrassGaps++;if(grassGapExamples.length<8)grassGapExamples.push(`${ix*step+step/2},${iz*step+step/2}`);}
}
if(topOverlaps||narrowGrassGaps)console.warn(`全園區網格初篩候選（需判讀是否實際接縫）：同高度重疊 ${topOverlaps} 格，窄草縫 ${narrowGrassGaps} 格；重疊例 ${gridOverlapExamples.join(';')}；草縫例 ${grassGapExamples.join(';')}`);
function measure(kitText, parkText) {
  const T=require('./three.local.js'), ctx={window:{},THREE:T,console,Math};
  vm.runInNewContext(kitText,ctx); vm.runInNewContext(parkText,ctx);
  const group=ctx.window.Park105(T,ctx.window.Kit105(T)); let tris=0,calls=0,parts={};
  group.traverse(o=>{if(!o.isMesh)return;calls++;const g=o.geometry,n=g.index?g.index.count:g.attributes.position.count,q=n/3*(o.isInstancedMesh?o.count:1);tris+=q;parts[o.name]=(parts[o.name]||0)+q;});
  return {tris,calls,parts};
}
const root=require('path').join(__dirname,'..');
const before=measure(execFileSync('git',['show','HEAD:build105/kit.js'],{cwd:root,encoding:'utf8'}),execFileSync('git',['show','HEAD:build105/park.js'],{cwd:root,encoding:'utf8'}));
const after=measure(fs.readFileSync(require('path').join(__dirname,'kit.js'),'utf8'),source);
if(after.tris>before.tris*1.15||after.calls>before.calls*1.15)throw new Error(`效能超過 15%：三角形 ${before.tris}→${after.tris}；繪圖批次 ${before.calls}→${after.calls}\n${JSON.stringify(after.parts)}`);
console.log(`全園區 0.5m 網格 ${gridWidth}×${gridDepth}，${cellMap.size} 格路面／步道最高表面已盤點；${sampled} 個選定接縫與環道樣點通過；${trees.length} 個樹幹中心未落在鋪面；三角形 ${before.tris}→${after.tris}（+${((after.tris/before.tris-1)*100).toFixed(2)}%）、繪圖批次 ${before.calls}→${after.calls}（+${((after.calls/before.calls-1)*100).toFixed(2)}%）。`);
if (after.calls !== before.calls) console.log(`批次名稱（新增）：${Object.keys(after.parts).filter(k=>!Object.hasOwn(before.parts,k)).join('、') || '同名 mesh 數量增加'}`);
