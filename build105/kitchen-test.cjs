// node build105/kitchen-test.cjs [flow|close|hide|sell]。用真的 crew.js 跑三樓：有站到設備前才做、不穿牆、貨量對得起來、隨時能下班
'use strict';
const fs=require('fs'),path=require('path'); global.window={}; require('./kitchen.js'); require('./crew.js');
const src=fs.readFileSync(path.join(__dirname,'walk-test.cjs'),'utf8').replace(/\r\n/g,'\n'), from=src.indexOf('const obstacles'), to=src.indexOf('const start=');
const walls=new Function(src.slice(from,to)+';return obstacles')()[3];
const kit={mat:new Proxy({},{get:()=>({clone:()=>({color:{setHex(){}}})})}),builder:()=>({group:{children:[]},many(){},done(){return {};}})}; class S{} const T={Vector3:S,Quaternion:S,Euler:S,Matrix4:S};
const pick=process.argv[2], hz=20, t0=Date.now();
function make(floor){ let P,G; const floors={1:{visible:floor===1},2:{visible:false},3:{visible:floor===3}};
    const crew=window.Crew105(T,{kit,floors,pace:1,sample(gs,a,b,r,c,more,bin,goods){P={baker:b,roaster:more[2],office:more[3],robot:r};G=goods;}});
    const o={crew,k:crew.live.kitchen,floors,get P(){return P;},get G(){return G;},t:0,see:floor,step(open){this.t+=1/hz;crew.update(1/hz,{open,floor:this.see,hour:open?12:23});}}; o.step(true); return o; }
function check(o,seen){ const list=Object.entries(o.P).filter(([n,p])=>p.floor===3&&!p.away&&!p.hidden&&!p.inLift);
    for(const [n,p] of list){ const r=n==='robot'?.27:.155; for(const [a,b,c,d] of walls) if(p.x>a-r&&p.x<c+r&&p.y>b-r&&p.y<d+r&&!p.sit) throw Error(`${o.t.toFixed(1)}秒 ${n} ${p.x.toFixed(2)},${p.y.toFixed(2)} 撞 ${[a,b,c,d]}`);
        for(const [q,w] of list) if(q>n){ const key=n+q, near=Math.hypot(p.x-w.x,p.y-w.y)<.35; seen[key]=near?(seen[key]||0)+1:0; if(seen[key]>hz) throw Error(`${o.t.toFixed(1)}秒 ${n}${q} 重疊 ${p.x.toFixed(2)},${p.y.toFixed(2)}`); } }
     const was=seen.still||={}; for(const [n,p] of Object.entries(o.P)){ const key=[p.x.toFixed(2),p.y.toFixed(2)].join(); if(was[n]?.key!==key) was[n]={key,t:o.t}; else if(!(p.sit&&p.y>11.4&&p.x<5)&&o.t-was[n].t>(n==='robot'?420:130)&&!(n==='robot'&&p.floor===1)&&p.phase!=='charging3F') throw Error(`${o.t.toFixed(1)}秒 ${n} 卡住 ${key} ${p.phase||JSON.stringify(p.chef.step?.at)} step=${JSON.stringify(p.chef.step)} arrived=${p.chef.arrived} going=${p.chef.going} sit=${p.sit} 鎖 ${Object.entries(o.k.locks).filter(e=>e[1]).map(([l,w])=>l+':'+Object.keys(o.P).find(z=>o.P[z]===w))}`); } }
const START={beans:40,bread:54,cakes:28,gifts:12};
function spotFacing(){const skip=new Set(['desk','tea','sofa1','sofa2','wc','store','closet','meet']);for(const [name,s] of Object.entries(make(3).k.SPOT)){if(skip.has(name))continue;const dx=Math.sin(s.yaw),dy=Math.cos(s.yaw);let hit=false;for(let t=.03;t<=1;t+=.03){const x=s.x+dx*t,y=s.y+dy*t;if(walls.some(([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d)){hit=true;break;}}if(!hit)throw Error(name+' yaw 前方 1 公尺未對到家具');}}
const even=o=>{ for(const key in START) if(o.k.stock[key]!==START[key]+o.k.made[key]-o.k.taken[key]) throw Error(key+' 數量對不起來'); };
spotFacing();
if(!pick||pick==='flow'){ const o=make(3),seen={},did={},trip={}; let wc=0;
    for(let i=0;i<hz*3600;i++){ o.step(true); check(o,seen); even(o); for(const [n,p] of Object.entries(o.P)) if(p.chef?.step&&p.chef.t>0){ const s=p.chef.step, q=p.chef.spot; did[n+':'+Object.keys(o.k.SPOT).find(z=>o.k.SPOT[z]===q)]=1; if(!p.hidden&&Math.hypot(p.x-q.x,p.y-q.y)>.02) throw Error(n+' 沒站在設備前'); }
        if(o.crew.live.wc3) wc++; if([...Object.values(o.P)].filter(p=>p.hidden).length>1) throw Error('兩人同時在廁所'); trip[o.P.robot.phase]=1; }
    console.log('流程一小時：站過',Object.keys(did).length,'處',Object.keys(did).join(' ')); console.log('做了',o.k.made,'機器人拿走',o.k.taken,'放到樓下',o.crew.live.delivered,'廁所使用',(wc/hz).toFixed(0),'秒','剩',o.k.stock);
    for(const need of ['roaster:shelf','baker:hall','baker:fridge','baker:wc','roaster:wc','office:wc','roaster:store','baker:store','office:store','baker:closet','roaster:sofa2','baker:sofa1']) if(!did[need]) throw Error('沒做到 '+need);
    if(o.crew.live.loaded-o.crew.live.delivered>85||o.crew.live.delivered>o.crew.live.loaded) throw Error('貨量不對'); }
if(!pick||pick==='close') { let max=0; for(let n=0;n<24;n++){ const o=make(3),seen={}, when=20+n*37.3+(+process.argv[3]||0); while(o.t<when){o.step(true);check(o,seen);} const c=o.t; while(o.crew.live.shift.mode!=='gone'){ o.step(false); check(o,seen); if(o.t-c>400) throw Error('下班太久 '+when); } max=Math.max(max,o.t-c); if(o.crew.live.shift.t>419) throw Error('下班卡住 '+when);
        if(o.k.stock.bread||o.k.stock.cakes||o.k.m.cart||o.k.m.oven) throw Error('沒有收乾淨'); if(n%6===0){ const d=o.t; while(o.crew.live.shift.mode!=='work'){o.step(true);check(o,seen);if(o.t-d>400)throw Error('上班卡住');} for(let i=0;i<hz*120;i++){o.step(true);check(o,seen);} } }
    console.log('24 個時間點都下得了班，最久',max.toFixed(0),'秒'); }
if(!pick||pick==='hide'){ const o=make(3),seen={}; for(let i=0;i<hz*2400;i++){ if(i%(hz*47)===0){ o.see=o.see===3?1:3; for(const f of [1,3]) o.floors[f].visible=f===o.see; } o.step(true); if(o.see===3) check(o,seen); else seen.still={}; even(o); } console.log('來回切樓層正常'); }
if(!pick||pick==='sell') for(const floor of [1,3]){ const o=make(floor); let low=9; const min={}; for(let i=0;i<hz*7200;i++){ o.step(true); for(const z of Object.values(o.G)){ const v=1-z.out/z.n; if(!(min[z.key]<v)) min[z.key]=v; } } console.log('看',floor,'樓兩小時，樓下各架最低剩',Object.entries(min).map(([a,b])=>a+Math.round(b*100)).join(' '),'三樓剩',JSON.stringify(o.k.stock)); }
console.log('通過',((Date.now()-t0)/1000).toFixed(1)+'秒');
