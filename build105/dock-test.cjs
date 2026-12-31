// node build105/dock-test.cjs [3|0|x]：倉庫變少 → 叫貨 → 送貨員上三樓 → 同事交接補滿。看三樓、看外觀、看別層各跑一小時
'use strict';
const fs=require('fs'),path=require('path'); global.window={}; require('./kitchen.js'); require('./crew.js');
const src=fs.readFileSync(path.join(__dirname,'walk-test.cjs'),'utf8').replace(/\r\n/g,'\n');
const walls=new Function(src.slice(src.indexOf('const obstacles'),src.indexOf('const start='))+';return obstacles')()[3];
const kit={mat:new Proxy({},{get:()=>({clone:()=>({color:{setHex(){}}})})}),builder:()=>({group:{children:[]},many(){},done(){return {};}})}; class S{} const T={Vector3:S,Quaternion:S,Euler:S,Matrix4:S};
const see=process.argv[2]||'3', hz=20, floors={1:{visible:see==='1'||see==='all'},2:{visible:see==='all'},3:{visible:see==='3'||see==='all'}}; let P;
const crew=window.Crew105(T,{kit,floors,pace:1,seed:+process.argv[4]||10509,sample(gs,a,b,r,c,more,bin){P=Object.assign(P||{},{baker:b,roaster:more[2],office:more[3],robot:r});}}), k=crew.live.kitchen, d=crew.live.depot;
let t=0,vans=0,left=0,drive=0,busy=0,worst=0,low=20,why={},bad=null; const seen={},step=open=>{ t+=1/hz; crew.update(1/hz,{open,floor:+see||see,hour:open?12:22}); };
step(true); P.courier=crew.live.courier; const hours=+process.argv[3]||1;
for(let i=0;i<hz*3600*hours;i++){
    step(true); low=Math.min(low,...Object.values(k.store));
    if(!left&&d.wants){ d.order(); vans++; left=d.trips; drive=50; d.arriveAt=t+50; console.log(t.toFixed(0)+'秒 叫貨',JSON.stringify(k.store),'趟數',left); }
    if(left&&!d.inside){ if((drive-=1/hz)<=0){ if(d.up){ d.up=0; left--; drive=70; if(!left) console.log(t.toFixed(0)+'秒 送完',JSON.stringify(k.store)); } else { d.arrive(); d.enter({},left===1); d.up=1; busy=t; } } }
    if(d.inside){ worst=Math.max(worst,t-busy); if(t-busy>400) throw Error('送貨員卡住 '+[P.courier.phase,P.courier.x,P.courier.y,k.locks.back?.id,JSON.stringify(k.dock),P.office.chef.step?.at,P.office.x,P.office.y]); }
    if(see==='3'||see==='all'){ const list=Object.entries(P).filter(([n,p])=>p.floor===3&&!p.away&&!p.hidden&&!p.inLift);
        for(const [n,p] of list){ for(const [a,b,c,e] of walls) if(p.x>a-.155&&p.x<c+.155&&p.y>b-.155&&p.y<e+.155&&!p.sit) throw Error(`${t.toFixed(1)}秒 ${n} ${p.x.toFixed(2)},${p.y.toFixed(2)} 撞 ${[a,b,c,e]}`);
            for(const [q,w] of list) if(q>n){ const key=n+q; seen[key]=Math.hypot(p.x-w.x,p.y-w.y)<.35?(seen[key]||0)+1:0; if(seen[key]>hz) throw Error(`${t.toFixed(1)}秒 ${n}${q} 重疊`); } } }
}
console.log('看',see,'一小時送貨',vans,'次；每趟在樓裡最久',worst.toFixed(0),'秒；庫存最低',low,'現在',JSON.stringify(k.store));
if(!vans) throw Error('沒有人來送貨'); if(low<0) throw Error('庫存負的');
// 送到一半打烊也要能全部下班
while(d.inside||k.dock.on) step(true); k.store.box=3; step(true); d.order(); d.arrive(); d.enter({},false); for(let i=0;i<hz*14;i++) step(true); const c=t; while(crew.live.shift.mode!=='gone'){ step(false); if(t-c>420) throw Error('打烊卡住'); } console.log('送到一半打烊，',(t-c).toFixed(0),'秒全部下班；送貨員離開',!d.inside); if(d.inside) throw Error('送貨員還在');
console.log('通過');
