// node build105/shift-test.cjs：上下班從頭跑一遍，量各步驟秒數；有人撞牆、機器人沒歸位、車沒開走都算失敗
const fs=require('fs'),path=require('path');const m={exports:{}};new Function('module','exports','self',fs.readFileSync(path.join(__dirname,'three.local.js'),'utf8')+';if(typeof THREE!=="undefined")module.exports=THREE;').call(globalThis,m,m.exports,globalThis);const T=Object.keys(m.exports).length?m.exports:globalThis.THREE;
const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial();
const mk=()=>({mat:new Proxy({},{get:()=>mat}),builder:()=>{const group=new T.Group();const b={group,many(l,d,a){group.add(new T.InstancedMesh(geo,mat,a.length));return b},done(){const g=new T.Group();g.add(new T.Mesh(geo,mat));return g}};for(const k of['round','box','geo','plan','tube','ball','cyl','slab','ring'])b[k]=()=>b;return b},fadeInstances(){},wind:{power:{value:0},time:{value:0}},river:{time:{value:0},rain:{value:0}}});
const run=(show,floor)=>{const window={};globalThis.window=window;for(const f of['cars.js','life.js','kitchen.js','crew.js'])new Function('window','THREE',fs.readFileSync(path.join(__dirname,f),'utf8'))(window,T);
const life=window.Life105(T,mk()),floors={1:new T.Group(),2:new T.Group(),3:new T.Group()};let P;
const crew=window.Crew105(T,{kit:mk(),floors,sample(gs,a,b,r,c,more,bin){P={gs,staff:[a,b,...more],r,c,bin}}});crew.live.shift.garage=life.garage;
const base=Date.UTC(2026,11,26,13,58);let t=0,mode='',log=[];const dt=1/20;
const step=(open,hour)=>{const st={open,hour,now:base+t*1000,floor,garage:false};crew.update(dt,st);if(process.argv[2]&&Math.round(t*20)%800===0)console.log(t.toFixed(0),crew.live.shift.mode,crew.live.shift.t.toFixed(0),crew.live.shift.turn,crew.live.shift.trip?.phase,P.r.phase,P.bin.phase,P.staff.map(p=>[p.id,p.floor,p.x.toFixed(1),p.y.toFixed(1),p.away?"X":""].join("/")).join(" "),[0,1,2].map(i=>life.garage.at(i)).join(),life.garage.door);life.update(dt,{hour,now:st.now,open,show,basement:!show,wind:2,rain:0,crowd:.5,seats:.5});t+=dt;if(crew.live.shift.mode!==mode){mode=crew.live.shift.mode;log.push(mode+' '+t.toFixed(0))}};
for(let i=0;i<20*(30+(show?0:7)*9);i++)step(true,21);
const c0=t;const stop=new Map();let stuck=0;while(t-c0<430&&!(mode==='gone')){step(false,23);for(const p of P.staff)if(p.floor==='B1'&&!p.away&&!p.inLift&&p.y>3.6&&p.fade>=1){const o=stop.get(p);if(o&&Math.hypot(o[0]-p.x,o[1]-p.y)<.004)stuck=Math.max(stuck,t-o[2]);else stop.set(p,[p.x,p.y,t]);}}const packed=crew.live.shift.packed===1;const leave=t-c0;
const dock=P.r.phase==='charging3F'&&P.bin.phase==='docked2F'&&P.c.phase==='charging',gone=P.staff.every(p=>p.away);for(let i=0;i<20*60;i++)step(false,23);
const away=[0,1,2].map(i=>life.garage.at(i)).join();const c1=t;while(t-c1<430&&mode!=='work')step(true,9);
const ok=packed&&stuck<3&&crew.live.shift.packed===0&&leave<400&&dock&&gone&&away==='away,away,away'&&t-c1<400&&P.staff.every(p=>!p.away);
console.log(ok?'通過':'不通過','樓',floor,'地下室最久停',stuck.toFixed(1),'收完',packed,'下班秒',leave.toFixed(0),'機器人歸位',dock,'人走光',gone,'車',away,'上班秒',(t-c1).toFixed(0),log.join('｜'));return ok};
const r=[run(true,'all'),run(true,1),run(false,2),run(false,3),run(false,'B1')];process.exit(r.every(Boolean)?0:1);
