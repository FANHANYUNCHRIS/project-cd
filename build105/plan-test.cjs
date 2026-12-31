// 在專案根目錄執行 node build105/plan-test.cjs 亂數 起始小時 小時數 12月幾日 [員工幾點開車下班]：送貨和收運時刻表，撞車、撞人、卡住都算失敗
const fs=require('fs'),path=require('path'),vm=require('vm');
let T;const tf=[path.join(require('path').join(process.cwd(),'build105'),'three.local.js')].find(f=>fs.existsSync(f));
const m={exports:{}};new Function('module','exports','self',fs.readFileSync(tf,'utf8')+';if(typeof THREE!=="undefined")module.exports=THREE;').call(globalThis,m,m.exports,globalThis);T=Object.keys(m.exports).length?m.exports:globalThis.THREE;
let sd=+process.argv[2]||1;Math.random=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const [h0,hours]=[+process.argv[3]||11,+process.argv[4]||2];
const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial();
const k={mat:new Proxy({},{get:()=>mat}),builder:()=>{const group=new T.Group();const b={group,many(l,d,a){group.add(new T.InstancedMesh(geo,mat,a.length))},round(){},box(){},geo(){},done(){const g=new T.Group();g.add(new T.Mesh(geo,mat));return g}};return b},wind:{power:{value:0},time:{value:0}},river:{time:{value:0},rain:{value:0}}};
const window={};new Function('window',fs.readFileSync(path.join(require('path').join(process.cwd(),'build105'),'life.js'),'utf8'))(window);
const L=window.Life105(T,k),t0=Date.UTC(2026,11,+process.argv[5]||26,Math.floor(h0),(h0%1)*60);
// 假的三樓倉庫：每 40 分鐘缺一次貨，每趟在樓裡 60 秒；第三次缺貨時在看樓層（外面不畫）
let clk=0,need=600,inTill=0,visits=0,called=0;const depot={get wants(){return clk>need},trips:3,next:'flour',get inside(){return clk<inTill},order(){need=clk+2400;called++},arrive(){},enter(){inTill=clk+60;visits++}};
const bad={},note=(k,v)=>{(bad[k]=bad[k]||[]).length<4&&bad[k].push(v);bad[k].n=(bad[k].n||0)+1};
const seen={bus:0,van:0,car:0,staff:0},ids=new Set(),slow=new Map();let maxC=0,maxW=0,birds=0,fl=new Set(),hits=0,overlap=0;
const box=(c,r=0)=>{const w=(c.kind==='bus'?1.23:c.kind==='van'?1.16:.92)-.05+r,l=(c.kind==='bus'?4.75:c.kind==='van'?3.2:2.26)-.05+r,s=Math.sin(c.yaw),o=Math.cos(c.yaw);return{x:c.x,z:c.z,w,l,s,o}};
const inside=(b,x,z)=>{const dx=x-b.x,dz=z-b.z;return Math.abs(dx*b.s+dz*b.o)<b.l&&Math.abs(dx*b.o-dz*b.s)<b.w};
const pts=b=>[-1,-.5,0,.5,1].flatMap(i=>[-1,1].map(j=>[b.x+b.s*b.l*i+b.o*b.w*j,b.z+b.o*b.l*i-b.s*b.w*j]));
const dt=.1;for(let i=0;i<hours*36000;i++){const now=t0+i*100,d=new Date(now),hour=d.getUTCHours()+d.getUTCMinutes()/60;
if(process.argv[6]&&hour>=+process.argv[6])for(const q of [0,1,2])if(L.garage.at(q)==='home')L.garage.depart(q);
clk+=dt;L.update(dt,{depot,hour,now,open:hour>=9&&hour<22,night:0,wind:3,rain:0,crowd:1,seats:.8,show:!(called===3)});
for(const f of L.flocks)if(!fl.has(f)){fl.add(f);birds+=f.n}
maxC=Math.max(maxC,L.cars.length);maxW=Math.max(maxW,L.walkers.length);
for(const c of L.cars)if(c.kind==='van'&&!c.log){c.log=1;console.log('  來',d.toISOString().slice(8,16),c.plan)}
for(const c of (globalThis.vv||[]))if(c.gone&&!c.end){c.end=1;console.log('  走',d.toISOString().slice(8,16),c.plan)}globalThis.vv=[...new Set([...(globalThis.vv||[]),...L.cars.filter(c=>c.kind==='van')])];
if(called===3){slow.clear();continue}   // 這段時間使用者在看樓層，外面沒顯示，車子不互讓
if(i%5)continue;
for(const c of L.cars){if(!ids.has(c)){ids.add(c);if(!c.parked)seen[c.kind]++}
if(!isFinite(c.x+c.z+c.yaw))note('座標壞掉',c.kind);
if(c.parked||c.rest>0||c.gone){slow.delete(c);continue}
if(c.v<.15){const s=(slow.get(c)||0)+.5;slow.set(c,s);if(s===(c.legs[c.i].ask?150:60))note('卡住一分鐘',[c.kind,+c.x.toFixed(1),+c.z.toFixed(1),'段'+c.i])}else slow.set(c,0);
if(c.kind==='staff'&&c.z>-38)continue;   // 在坡道和地下室裡，地面上的人車在它上方
if(Math.abs(c.x)<8.5&&Math.abs(c.z)<8.5)note('開進店裡',c.kind);
const b=box(c);for(const o of L.cars)if(o!==c&&Math.hypot(o.x-c.x,o.z-c.z)<9){const q=box(o);if(pts(b).some(p=>inside(q,...p))||pts(q).some(p=>inside(b,...p)))note('車碰車',[Math.round(i/10),c.kind,o.kind+(o.parked?'停':''),+c.x.toFixed(1),+c.z.toFixed(1),'段'+c.i])}
if(c.v>.3)for(const w of L.walkers)if(w.fade>.5&&inside(b,w.x-8,w.y-8))note('車碰人',[Math.round(i/10),c.kind,+c.x.toFixed(1),+c.z.toFixed(1),'段'+c.i,+c.v.toFixed(1)])}}
const wl=L.walkers.filter(w=>w.stay&&w.wait).length;
console.log('缺貨叫車',called,'次，上樓',visits,'趟');if(called>1&&visits<called*3-3)note('送貨沒走完',[called,visits]);console.log('亂數',process.argv[2],'起',h0,JSON.stringify({車次:seen,最多車:maxC,最多行人:maxW,鳥群:fl.size,鳥:birds,等車中:wl}));for(const k in bad)console.log('  ✗',k,bad[k].n,JSON.stringify(bad[k]));
console.log(Object.keys(bad).length?'不通過':'通過');process.exit(Object.keys(bad).length?1:0);
