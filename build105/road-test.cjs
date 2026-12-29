// 直接載入 park.js 的鋪面與樹木座標，不需要瀏覽器或額外套件。
const fs = require('fs');
const vm = require('vm');
const { execFileSync } = require('child_process');
const source = fs.readFileSync(require('path').join(__dirname, 'park.js'), 'utf8');
const roads = [], trees = [];
const roadMats = new Set(['asphalt', 'parking', 'paving', 'deck', 'curb', 'tactile']);
const fakeBuilder = name => {
  const b = { mat: { river: {} }, box(m,x,y,z,w,h,d,ry=0) { if (roadMats.has(m)) { const c=Math.cos(ry),s=Math.sin(ry),pts=[]; for(const [a,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]) pts.push([x+a*w*c/2+q*d*s/2,z-a*w*s/2+q*d*c/2]); roads.push({m,pts}); } return b; },
    round(m,x,y,z,w,h,d,r,ry=0) { return b.box(m,x,y,z,w,h,d,ry); },
    cyl(m,x,y,z,r,h,r2) { if(roadMats.has(m)) roads.push({m,circle:[x,z,Math.max(r,r2||r)]}); return b; },
    slab(m,pts) { if(roadMats.has(m)) roads.push({m,pts}); return b; },
    arc(m,cx,cz,r0,r1,a0,a1) { const pts=[]; for(let i=0;i<=Math.ceil(Math.abs(a1-a0)*r1/1.2);i++){const a=a0+(a1-a0)*i/Math.ceil(Math.abs(a1-a0)*r1/1.2);pts.push([cx+r1*Math.cos(a),cz+r1*Math.sin(a)]);} for(let i=Math.ceil(Math.abs(a1-a0)*r1/1.2);i>=0;i--){const a=a0+(a1-a0)*i/Math.ceil(Math.abs(a1-a0)*r1/1.2);pts.push([cx+r0*Math.cos(a),cz+r0*Math.sin(a)]);} return b.slab(m,pts); },
    tube(){return b;}, ball(){return b;}, ring(){return b;}, geo(){return b;}, plan(){return b;}, done(){return {userData:{},children:[],add(){}};},
    many(label,draw,spots){ if(/^tree-trunk$/.test(label)) trees.push(...spots.map(p=>[p[0],p[2],p[4]||1])); draw(fakeBuilder(label)); return b; }
  }; return b;
};
class Attr { constructor(array,itemSize){this.array=array;this.itemSize=itemSize;} }
class Geo { setAttribute(){return this;} computeVertexNormals(){return this;} }
class Mesh { constructor(){this.name='';} }
const T={BufferGeometry:Geo,Float32BufferAttribute:Attr,Mesh};
const context={window:{},Math,Array,console}; vm.runInNewContext(source,context);
context.window.Park105(T,{builder:fakeBuilder,mat:{river:{}}});
function insidePoly(x,z,p){let yes=false; for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j]; if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)yes=!yes;} return yes;}
function covered(x,z){return roads.some(r=>r.circle?Math.hypot(x-r.circle[0],z-r.circle[1])<=r.circle[2]:insidePoly(x,z,r.pts));}
const collisions=trees.filter(([x,z,s])=>covered(x,z));
if(collisions.length) throw new Error(`樹幹中心落在鋪面內：${collisions.slice(0,8).map(p=>p.slice(0,2).join(',')).join('；')}（共 ${collisions.length} 棵）`);
// 檢查主要車行與步行接點兩側各 2 公分，避免邊界有肉眼可見細縫。
const seams=[[0,14],[0,28],[0,52],[14.21,11],[36.49,13.99],[42.45,30.55],[48,37.6],[0.2,-62.44]];
for(const [x,z] of seams){if(!covered(x,z))throw new Error(`接點沒有鋪面覆蓋：(${x}, ${z})`);}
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
console.log(`通過：樹幹 ${trees.length} 個未落在鋪面；${seams.length} 個主要接點覆蓋；三角形 ${before.tris}→${after.tris}、繪圖批次 ${before.calls}→${after.calls}。`);
