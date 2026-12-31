// node build105/close-test.cjs [亂數]：十點打烊，客人要一個一個走（不能一次消失），走光同事才下班；停車場、噴水池、站牌最後都要空
const fs=require('fs'),path=require('path');const m={exports:{}};new Function('module','exports','self',fs.readFileSync(path.join(__dirname,'three.local.js'),'utf8')+';if(typeof THREE!=="undefined")module.exports=THREE;').call(globalThis,m,m.exports,globalThis);const T=Object.keys(m.exports).length?m.exports:globalThis.THREE;
let sd=+process.argv[2]||1;Math.random=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial();
const mk=()=>({mat:new Proxy({},{get:()=>mat}),builder:()=>{const group=new T.Group();const b={group,many(l,d,a){group.add(new T.InstancedMesh(geo,mat,a.length));return b},done(){const g=new T.Group();g.add(new T.Mesh(geo,mat));return g}};for(const k of['round','box','geo','plan','tube','ball','cyl','slab','ring'])b[k]=()=>b;return b},fadeInstances(){},wind:{power:{value:0},time:{value:0}},river:{time:{value:0},rain:{value:0}}});
function run(name,start,floorAt,end=22.75){
  const window={};globalThis.window=window;for(const f of['cars.js','life.js','kitchen.js','crew.js'])new Function('window','THREE',fs.readFileSync(path.join(__dirname,f),'utf8'))(window,T);
  const life=window.Life105(T,mk()),floors={1:new T.Group(),2:new T.Group(),3:new T.Group()};let P;
  const crew=window.Crew105(T,{kit:mk(),floors,sample(gs,a,b,r,c,more,bin){P={gs,staff:[a,b,...more]}}});crew.live.shift.garage=life.garage;
  const base=Date.UTC(2026,11,25,0,0),dt=1/20,bad=[],log=[];let last=-1,drop=0,empty=0,gone=0,lot=0,rode=0;
  for(let h=start;h<end;h+=dt/3600){
    const open=h>=9&&h<22,floor=floorAt(h),wide=floor==='all'||floor===0,st={open,hour:h,now:base+h*36e5,floor,garage:false};P=null;crew.update(dt,st);
    const live=crew.live;life.update(dt,{hour:h,now:st.now,open:open&&live.shift.mode!=='come',show:wide,wind:2,rain:0,crowd:live.crowd.door,seats:live.crowd.seats});
    const parked=life.cars.filter(c=>c.kind==='car').length;for(const w of life.walkers)if(w.ride&&!w.tick){w.tick=1;rode++}
    if(P){const n=P.gs.filter(g=>g.active).length;if(last>=0&&h>=22&&last-n>drop)drop=last-n;last=n;if(h>=22&&!n&&!empty)empty=h}
    if(live.shift.mode==='gone'&&!gone)gone=h;if(h>=22&&!parked&&!lot)lot=h;if(h>=22&&parked)lot=0;
    if(Math.abs(h*60%2)<dt/61&&Math.floor(h*60)%2===0)log.push(clock(h)+' 客'+last+' 車'+parked+' 池'+life.groups.length+' '+live.shift.mode+(live.shift.closing?'收':''));
  }
  const left=life.walkers.length;
  if(drop>2)bad.push('一次少了 '+drop+' 人');if(!gone||gone>22.7)bad.push('同事沒下班 '+gone);if(gone&&empty&&gone<empty)bad.push('客人還在同事就走了');if(!lot)bad.push('停車場還有車');if(life.groups.length)bad.push('噴水池還有人');if(start<22&&empty&&empty<22.05)bad.push('客人走太快 '+clock(empty));
  console.log(bad.length?'✗':'通過',name,'客人走光',clock(empty),'車走光',clock(lot),'同事下班',clock(gone),'搭公車',rode,'園區剩',left,bad.join('；'));if(bad.length||process.argv[3])console.log(log.join('｜'));return !bad.length}
const clock=h=>h?Math.floor(h)+':'+String(Math.floor(h%1*60)).padStart(2,'0'):'—';
const r=[run('一直看全棟',21.75,()=>'all'),run('一直看二樓',21.75,()=>2),run('看三樓再切回',21.8,h=>h>21.95&&h<22.15?3:'all'),run('十點零六分才打開',22.1,()=>'all'),run('十點十五分才打開',22.25,()=>'all')];
{const window={};globalThis.window=window;for(const f of['cars.js','life.js','kitchen.js','crew.js'])new Function('window','THREE',fs.readFileSync(path.join(__dirname,f),'utf8'))(window,T);const life=window.Life105(T,mk());for(let i=0;i<100;i++)life.update(.05,{hour:22.6,now:Date.UTC(2026,11,25,22,36),open:false,show:true,wind:2,rain:0,crowd:.5,seats:0});const ok=!life.cars.some(c=>c.kind==='car');console.log(ok?'通過':'✗','十點半以後打開沒有車');r.push(ok)}
process.exit(r.every(Boolean)?0:1);
