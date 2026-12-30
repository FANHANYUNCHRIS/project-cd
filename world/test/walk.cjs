const path=require('path');const SP='C:/Users/范漢雲/AppData/Local/Temp/claude/a70f3f46e70e3f03/f23bdd37-08b7-40f8-865b-c29f91922779/scratchpad';
process.env.ROOT=path.resolve(__dirname,'../..');const{pw,gpu,serve}=require(SP+'/srv.cjs');
(async()=>{const u=(await serve()).replace(/index.html$/,'').replace(/\/?$/,'/')+'world/index.html?',b=await pw.chromium.launch(gpu);
const ready=p=>p.waitForFunction(()=>window.CDWORLD&&CDWORLD.s.S&&!CDWORLD.s.busy,null,{timeout:20000});
const mk=async(vp,q,o={})=>{const c=await b.newContext({viewport:vp,...o}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(u+q);await ready(p);return p};
const spot=(p,id)=>p.evaluate(id=>{const s=CDWORLD.s,t=s.S.spots.find(x=>x.id===id);CDWORLD.go(t)},id);
// 每個點都走得到、會開對的東西
const tour=async(q,ids)=>{const p=await mk({width:1280,height:720},q);for(const id of ids){await spot(p,id);const ok=await p.waitForSelector('#talk:not([hidden])',{timeout:12000}).then(()=>1,()=>0);console.log(q,id,ok?'ok':'走不到');if(ok){await p.keyboard.press('Escape');await p.waitForTimeout(80)}}};
const trip=async()=>{const p=await mk({width:1280,height:720},'s=out'),to=async(id,k)=>{await spot(p,id);await p.waitForFunction(k=>CDWORLD.s.key===k&&!CDWORLD.s.busy,k,{timeout:20000});console.log('換場',id,k)};await to('door','f1');await spot(p,'lift');await p.waitForFunction(()=>CDWORLD.s.busy,null,{timeout:15000});await p.waitForTimeout(550);await p.screenshot({path:__dirname+'/s_lift.png'});await p.waitForFunction(()=>CDWORLD.s.key==='f2'&&!CDWORLD.s.busy,null,{timeout:20000});await to('lift','f1');await to('exit','out')};
// 真的用滑鼠點、按住拖、鍵盤
const hand=async()=>{const p=await mk({width:390,height:664},'s=f1',{hasTouch:true,isMobile:true,deviceScaleFactor:2});const h=()=>p.evaluate(()=>[CDWORLD.s.hero.x|0,CDWORLD.s.hero.y|0]);const a=await h();await p.touchscreen.tap(250,330);await p.waitForTimeout(1500);console.log('點地板',a,await h());await p.keyboard.down('ArrowLeft');await p.waitForTimeout(500);await p.keyboard.up('ArrowLeft');console.log('方向鍵',await h());
 for(const s of ['店外','一樓','二樓'].slice(2)){await p.tap('text='+s);await p.waitForFunction(()=>CDWORLD.s.key==='f2'&&!CDWORLD.s.busy)}console.log('選單到二樓');await p.tap('#open-shop');await p.tap('text=檸檬');console.log(await p.textContent('#shop-name'));await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/s_mshop.png'});await p.tap('#shop-close');console.log('左右溢出',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))};
// 路人不會走進禁區、不會卡死；量張數
const npc=async q=>{const p=await mk({width:1920,height:1080},q);const r=await p.evaluate(()=>new Promise(d=>{let n=0,bad=0,over=0,t0=performance.now(),last=t0,worst=0,far={};(function f(t){n++;worst=Math.max(worst,t-last);last=t;const P=CDWORLD.s.people;P.forEach((a,i)=>{if(a.staff)return;far[a.name]=(far[a.name]||new Set()).add((a.x>>4)+','+(a.y>>4));if(!CDWORLD.free(a.x,a.y))bad++;P.forEach((c,j)=>{if(j>i&&!c.staff&&Math.hypot(a.x-c.x,a.y-c.y)<14)over++})});t-t0<25000?requestAnimationFrame(f):d({fps:Math.round(n/25),worst:Math.round(worst),bad,over,moved:Object.entries(far).map(([k,v])=>k+v.size).join(' ')})})(t0)}));console.log(q,JSON.stringify(r))};
const shot=async(n,vp,q)=>{const p=await mk(vp,q);await p.waitForTimeout(1200);await p.screenshot({path:__dirname+'/s_'+n+'.png'})};
await Promise.all([tour('s=out',['fountain','seat']),tour('s=f1',['counter','cake','bread','rack','beans']),tour('s=f2',['water','wall','steps','window']),trip(),hand()].map(x=>x.catch(e=>console.log('失敗',e.message.slice(0,200)))));
await Promise.all([shot('wide',{width:3840,height:1000},'s=out&at=16'),shot('wide2',{width:3840,height:1000},'s=f1'),shot('nite',{width:1440,height:810},'s=out&at=20'),shot('f2',{width:1440,height:810},'s=f2')]);
for(const c of b.contexts())await c.close();
await npc('s=f1');
console.log('done');process.exit()})().catch(e=>{console.log(e);process.exit(1)})
