const path=require('path'),fs=require('fs'),http=require('http');const{pw,gpu}=require('../srv.cjs');
const root=path.join(__dirname,'../ro'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml'};
const s=http.createServer((q,a)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(q.url.split('?')[0]==='/')f=path.join(root,'index.html');fs.readFile(f,(e,b)=>{if(e){a.writeHead(404);return a.end()}if(f.endsWith('scene105.js'))b=Buffer.from(b.toString().replace('window.CafeScene={','window.__S=scene;window.__R=renderer;window.CafeScene={'));a.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(b)})}).listen(0,'127.0.0.1',async()=>{
const u='http://127.0.0.1:'+s.address().port+'/',b=await pw.chromium.launch(gpu),p=await b.newPage({viewport:{width:1200,height:800}});
p.on('pageerror',e=>console.log('err',e.message));
await p.route('**/*',r=>{const x=r.request().url();if(x.startsWith(u))return r.continue();if(/three/.test(x))return r.fulfill({path:path.join(root,'build105/three.local.js'),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});return r.abort()});
await p.goto(u+'?cafe=1&at=12&demo=1&wx=clear&open=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.body.classList.contains('ready')&&window.__S,null,{timeout:30000});
await p.evaluate(()=>CafeScene.floor(1));await p.waitForTimeout(2500);
const r=await p.evaluate(()=>{const S=__S,T=THREE,out=[],lights=[];S.updateMatrixWorld(true);
S.traverse(o=>{if(o.isLight)lights.push({t:o.type,c:o.color.getHexString(),g:o.groundColor?.getHexString(),i:o.intensity,p:o.getWorldPosition(new T.Vector3()).toArray()})});
const vis=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};const v=[0,1,2].map(()=>new T.Vector3()),n=new T.Vector3(),M=new T.Matrix4(),I=new T.Matrix4();
S.traverse(o=>{if(!o.isMesh||!vis(o)||Array.isArray(o.material)||!o.material.isMeshStandardMaterial&&!o.material.isMeshBasicMaterial)return;
let an=[];for(let q=o;q;q=q.parent)an.push(q.name);if(/人|crew|客/.test(an.join('/')))return;
const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,ix=g.index,c=ix?ix.count:P.count,pos=[],nor=[],uv=[];
for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){M.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(k,I);M.multiply(I)}const nm=new T.Matrix3().getNormalMatrix(M);
for(let i=0;i<c;i+=3){const id=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);id.forEach((d,j)=>v[j].fromBufferAttribute(P,d).applyMatrix4(M));
const x=[0,1,2].map(j=>v[j].x+8),z=[0,1,2].map(j=>v[j].z+8),y=[0,1,2].map(j=>v[j].y);const cx=(x[0]+x[1]+x[2])/3,cz=(z[0]+z[1]+z[2])/3,cy=(y[0]+y[1]+y[2])/3;
if(cx<3.9||cx>12.6||cz<5.55||cz>11.2||cy<-.3||cy>4.6)continue;
for(let j=0;j<3;j++){pos.push(+v[j].x.toFixed(4),+v[j].y.toFixed(4),+v[j].z.toFixed(4));if(N){n.fromBufferAttribute(N,id[j]).applyMatrix3(nm).normalize();nor.push(+n.x.toFixed(3),+n.y.toFixed(3),+n.z.toFixed(3))}else nor.push(0,1,0);uv.push(U?+U.getX(id[j]).toFixed(4):0,U?+U.getY(id[j]).toFixed(4):0)}}}
if(pos.length){const m=o.material;let b=[9,9,9,-9,-9,-9];for(let i=0;i<pos.length;i++){const a=i%3;b[a]=Math.min(b[a],pos[i]);b[a+3]=Math.max(b[a+3],pos[i])}
out.push({name:an.join('/').slice(0,80),mat:m.name,type:m.type,color:m.color.getHexString(),r:m.roughness,m:m.metalness,e:m.emissive?.getHexString(),ei:m.emissiveIntensity,op:m.transparent?m.opacity:1,env:m.envMapIntensity,map:!!m.map,vc:!!m.vertexColors,cast:o.castShadow,rec:o.receiveShadow,side:m.side,b:b.map((q,i)=>+(q+(i%3==1?0:8)).toFixed(2)),pos,nor,uv})}});
return{out,lights,tm:__R.toneMapping,ex:__R.toneMappingExposure}});
fs.writeFileSync(__dirname+'/now/now.json',JSON.stringify(r));console.log(r.lights,r.tm,r.ex);for(const o of r.out)console.log(o.pos.length/9|0,o.name,o.mat,o.color,o.r,o.m,o.op,o.env,o.map?'圖':'',o.b.join(','));process.exit()});
