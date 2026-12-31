// node build105/people-test.cjs 亂數 起始小時 [小時數] [雨量]  園區行人：公車上下車、噴水池坐／拍照／看水／散步都要有；不能卡住、疊在一起、走進水池
const fs=require('fs'),path=require('path'),vm=require('vm');
let T;const tf=[path.join(__dirname,'three.local.js')].find(f=>fs.existsSync(f));
const m={exports:{}};new Function('module','exports','self',fs.readFileSync(tf,'utf8')+';if(typeof THREE!=="undefined")module.exports=THREE;').call(globalThis,m,m.exports,globalThis);T=Object.keys(m.exports).length?m.exports:globalThis.THREE;
let sd=+process.argv[2]||1;Math.random=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const [h0,hours]=[+process.argv[3]||11,+process.argv[4]||2];
const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial();
const k={mat:new Proxy({},{get:()=>mat}),builder:()=>{const group=new T.Group();const b={group,many(l,d,a){group.add(new T.InstancedMesh(geo,mat,a.length))},round(){},box(){},geo(){},done(){const g=new T.Group();g.add(new T.Mesh(geo,mat));return g}};return b},wind:{power:{value:0},time:{value:0}},river:{time:{value:0},rain:{value:0}}};
const window={};for(const f of['cars.js','life.js'])new Function('window',fs.readFileSync(path.join(__dirname,f),'utf8'))(window);
const L=window.Life105(T,k),t0=Date.UTC(2026,11,26,Math.floor(h0),(h0%1)*60);
const lw={};new Function('window',fs.readFileSync(path.join(__dirname,'lamp-spots.js'),'utf8'))(lw);const posts=lw.LampSpots105().filter(l=>/road|path|lot|low|plaza/.test(l.kind));
const bad={},note=(k,v)=>{(bad[k]=bad[k]||[]).length<4&&bad[k].push(v);bad[k].n=(bad[k].n||0)+1};
const rain=+process.argv[5]||0,did={},still=new Map(),near=new Map(),lineWas=new Map(),stops=new Set(),seen=new Set();let on=0,off=0,cars=0,park=0,max=0,n=0;
const dt=.1;for(let i=0;i<hours*36000;i++){const now=t0+i*100,d=new Date(now),hour=d.getUTCHours()+d.getUTCMinutes()/60;
L.update(dt,{hour,now,open:hour>=9&&hour<22,night:0,wind:3,rain,crowd:1,seats:.8,show:true});if(i%5)continue;
for(const c of L.cars){if(c.kind==='bus'&&c.rest>0&&!stops.has(c)){stops.add(c)}if(c.kind==='car'&&!c.parked&&!seen.has(c)){seen.add(c);cars++}}
for(const c of L.cars)if(c.kind==='bus'&&c.board&&c.i>0&&c.board.some(w=>!w.gone&&w.s<w.route.len))note('公車丟下乘客',Math.round(i/10));
for(const c of L.cars)for(const l of posts){const dx=l.x-c.x,dz=l.z-c.z,f=Math.abs(dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw)),s=Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw));if(f<(c.half||2.3)&&s<1)note('車撞到燈桿',[c.kind,l.kind,+l.x.toFixed(1),+l.z.toFixed(1)])}
const W=L.walkers;n++;max=Math.max(max,W.length);park+=L.groups.reduce((a,g)=>a+g.m.length,0);
for(const g of L.groups)if(g.state==='stay'&&!g.t0){g.t0=1;did[g.s.kind]=(did[g.s.kind]||0)+1}else if(g.loop&&!g.t0){g.t0=1;did.walk=(did.walk||0)+1}else if(g.state!=='stay'&&g.s)g.t0=0;
for(const w of W){const x=w.x-8,z=w.y-8;if(!isFinite(x+z+w.yaw+w.sit))note('座標壞掉',w.s);
if(w.line)lineWas.set(w,1);else if(lineWas.get(w)&&w.route.len<9){lineWas.delete(w);on++}
if(!w.at0){w.at0=1;if(Math.hypot(x,z)>66)off++}
for(const l of posts)if(w.fade>.3&&Math.hypot(l.x-x,l.z-z)<.27)note('走進燈桿',[l.kind,+l.x.toFixed(1),+l.z.toFixed(1)]);
if(Math.hypot(x,z-40)<6.6)note('走進水池',[+x.toFixed(1),+z.toFixed(1)]);
const p=still.get(w);if(!p||Math.hypot(x-p.x,z-p.z)>.05||w.wait&&(w.line||w.group||w.later>0))still.set(w,{x,z,i});else if(i-p.i===900)note('站著不動九十秒',[+x.toFixed(1),+z.toFixed(1),w.s.toFixed(1)+'/'+w.route.len.toFixed(1)]);
if(w.fade>.5&&!(w.later>0))for(const o of W)if(o.id<w.id&&o.fade>.5&&!(o.later>0)){const k=w.id+'-'+o.id;if((o.x-w.x)**2+(o.y-w.y)**2<.09){const c=(near.get(k)||0)+.5;near.set(k,c);if(c===3)note('疊在一起三秒',[Math.round(i/10),+x.toFixed(1),+z.toFixed(1),w.group?.state||'',o.group?.state||'',!!w.line,!!o.line])}else near.delete(k)}}}
console.log('亂數',process.argv[2],'起',h0,JSON.stringify({公車停靠:stops.size,上車:on,下車:off,客人開車:cars,噴水池平均:+(park/n).toFixed(1),最多行人:max,做了什麼:did}));
if(!rain&&h0>=9&&h0<19)for(const k of ['sit','snap','look','bench','walk'])if(!did[k])note('沒有人',k);if(h0<21&&stops.size<20*hours)note('公車太少',stops.size);if(h0<22&&(!on||h0<20&&!off))note('沒有人上下車',[on,off]);
const touch=bad['疊在一起三秒'];if(touch&&touch.n<=10*hours){console.log('擦身重疊',touch.n,'次（一小時 10 次內算過）');delete bad['疊在一起三秒'];}
for(const k in bad)console.log('  ✗',k,bad[k].n,JSON.stringify(bad[k]));console.log(Object.keys(bad).length?'不通過':'通過');process.exit(Object.keys(bad).length?1:0);
