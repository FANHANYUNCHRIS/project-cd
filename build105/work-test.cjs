// node build105/work-test.cjs ? one-hour bakery, roaster and counter integration check
'use strict';
const fs=require('fs'),path=require('path'); global.window={}; require('./kitchen.js'); const seed=Number(process.argv[2]==='3f'?10509:process.argv[2]??10509);
if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Expected uint32 seed');
const source=fs.readFileSync(path.join(__dirname,'crew.js'),'utf8');
if(!source.includes('let seed = 10509;'))throw Error('Missing seed initializer');
new Function('window',source.replace('let seed = 10509;', 'let seed = '+seed+';'))(window);
const src=fs.readFileSync(path.join(__dirname,'walk-test.cjs'),'utf8').replace(/\r\n/g,'\n'), from=src.indexOf('const obstacles'), to=src.indexOf('const start=');
const walls=new Function(src.slice(from,to)+';return obstacles')()[3];
const kit={mat:new Proxy({},{get:()=>({clone:()=>({color:{setHex(){}}})})}),builder:()=>({group:{children:[]},many(){},done(){return {};}})}; class S{} const T={Vector3:S,Quaternion:S,Euler:S,Matrix4:S};
function make(floor){let P,G;const checks={cakeTrips:0,overlap:0,overlapMax:0,atCheckout:0};const floors={1:{visible:floor===1},2:{visible:false},3:{visible:floor===3}};const crew=window.Crew105(T,{kit,floors,pace:1,traceAll:true,sample(gs,a,b,r,c,more,bin,goods){P={baker:b,roaster:more[2],office:more[3],robot:r,cashier:more[1],barista:more[0]};G=goods; if(floor===1){const c=more[1],d=Math.hypot(c.x-more[0].x,c.y-more[0].y);if(c.cashierMode==='grab')checks.cakeTrips++;checks.overlap=d<.35?checks.overlap+.05:0;if(d<.35)checks.last={cx:c.x,cy:c.y,bx:more[0].x,by:more[0].y,mode:c.cashierMode,act:more[0].act,job:more[0].job,path:more[0].drinkPath,wp:more[0].drinkWp};checks.overlapMax=Math.max(checks.overlapMax,checks.overlap);if(c.x===5.15&&c.y===7.52)fail('cashier stood at barista pickup position 5.15');}}});return {crew,k:crew.live.kitchen,floors,P:()=>P,G:()=>G,checks,t:0,step(open){this.t+=.05;crew.update(.05,{open,floor, hour:open?12:22});}}}
const fail=m=>{throw Error(m)};
const only3f=process.argv[2]==='3f';
const shop=make(3); /* 走道有機器人經過時要等它，最多 10 秒 */ let giftSum=0,giftMin=Infinity,breadMin=Infinity,idle=0,last={x:NaN,y:NaN,t:NaN};for(let i=0;i<72000;i++){shop.step(true);giftSum+=shop.k.stock.gifts;breadMin=Math.min(breadMin,shop.k.stock.bread);const shelf=shop.G().gifts;giftMin=Math.min(giftMin,shelf.n-shelf.out);const baker=shop.P().baker,bc=baker.chef;if(!baker.hidden&&!baker.away&&!bc.step?.sit&&Math.hypot(baker.x-last.x,baker.y-last.y)<.001&&Math.abs(bc.t-last.t)<1e-8)idle+=.05;else idle=0;if(idle>10.001)fail(`${shop.t.toFixed(1)}s baker idle ${baker.x.toFixed(2)},${baker.y.toFixed(2)} at ${bc.step?.at} arrived=${bc.arrived} path=${bc.path.length} need=${JSON.stringify(bc.need)} t=${bc.t}/${last.t} step=${JSON.stringify(bc.step)} sit=${baker.sit} walk=${baker.walk} going=${bc.going} hidden=${baker.hidden} hallOwner=${JSON.stringify(shop.k.locks.hall)} self=${shop.k.locks.hall===baker}`);last={x:baker.x,y:baker.y,t:bc.t};for(const p of Object.values(shop.P()))if(p.floor===3&&!p.hidden&&!p.inLift){for(const [a,b,c,d] of walls)if(p.x>a-.155&&p.x<c+.155&&p.y>b-.155&&p.y<d+.155&&!p.sit)fail(`${shop.t.toFixed(1)}s ${p.id} hit ${a},${b},${c},${d}`)}}
const k=shop.k, trace=k.trace.filter(e=>e.worker==='bake');
console.log('Seed',seed,'made',k.made,'taken',k.taken);
const breadProof=k.traceStats['bake:proof:bread']||0;
// 每批進烤箱前：放入、取出、放回、取出，剛好四次（開店第一批已在箱內，少一次放入）
{let n=0,loads=0;for(const e of k.trace.filter(e=>e.worker==='bake'&&['proof','oven','island','cart','scale','mixer','decor','wrap'].includes(e.station))){if(e.station==='proof')n++;if(e.load==='bread'){loads++;if(n!==(loads===1?3:4))fail('第 '+loads+' 批麵包進出發酵箱 '+n+' 次');n=0;}}if(loads<5)fail('一小時麵包只有 '+loads+' 批');}
if(trace.some(e=>e.station==='proof'&&e.product==='cakes'))fail('cake entered proof box');
const cooledCake=trace.findIndex(e=>e.station==='oven'&&e.product==='cakes'), decoratedCake=trace.findIndex(e=>e.station==='decor'&&e.product==='cakes');
if(decoratedCake<0||cooledCake<0||decoratedCake<cooledCake)fail('cake frosting happened before cooling');
const proofStart=trace.find(e=>e.station==='proof1-start'),proofDone=trace.find(e=>e.time>proofStart?.time&&e.station==='proof1-done');
if(!proofStart||!proofDone||proofDone.time-proofStart.time<39.95)fail('bread proof1 did not run for 40 seconds');
// 蛋糕備料（秤、打、入模）要排在麵包發酵或烘烤、師傅空出手的時候
{let on=false,n=0,hit=0;for(const e of trace){if(e.station==='proof1-start'||e.station==='proof2-start')on=true;if(e.product==='bread'&&['scale','island','cart','wrap'].includes(e.station))on=false;if(e.product==='cakes'&&e.station==='mixer'){n++;if(on)hit++;}}console.log('蛋糕 '+n+' 批，其中 '+hit+' 批趁麵包發酵或烘烤時做');if(!n||hit<n*.6)fail('cake prep not interleaved '+hit+'/'+n);}
const coolingStart=trace.find(e=>e.station==='cooling-start'&&e.product==='cakes'),decorEvent=trace.find(e=>e.station==='decor'&&e.product==='cakes');
if(!coolingStart||!decorEvent||decorEvent.time-coolingStart.time<29.95)fail('cake cooling was shorter than 30 seconds');
if(!(k.traceStats['roast:chaff:']||0)||!(k.traceStats['roast:sinkR:']||0))fail('roaster cleaning stages missing');
for(const key of ['beans','bread','cakes','gifts'])if(k.stock[key]!==({beans:40,bread:54,cakes:28,gifts:12}[key])+k.made[key]-k.taken[key])fail(key+' stock does not reconcile');
const giftAvg=giftSum/72000;
console.log('Gift shelf minimum',giftMin,'average upstairs',giftAvg.toFixed(2),'capacity',k.CAP.gifts);
for(const [key,baseline] of Object.entries({bread:324,cakes:88,gifts:104}))if(k.made[key]<Math.ceil(baseline*.8) && !(key==='bread' && breadMin>=24 /* 架上夠賣，師傅去休息就少做 */) && !(key==='gifts' && giftMin>0 && giftAvg>=.7*k.CAP.gifts))fail(`${key} output ${k.made[key]} below 80% of baseline ${baseline}（架上最低 ${breadMin}）`);
console.log('One-hour bakery and roaster passed: bread proof stages='+breadProof+', cake proof stages=0, proof1 '+(proofDone.time-proofStart.time).toFixed(1)+'s, cake cooling '+(decorEvent.time-coolingStart.time).toFixed(1)+'s, cake preparation overlapped proof1.');
if(!only3f){
const counter=make(1);for(let i=0;i<72000;i++)counter.step(true);
const orders=counter.crew.live.drinkOrders, made=counter.crew.live.drinksMade;
if(!orders.length||!made)fail('no drinks ordered or made');
const drinkShare=counter.crew.live.checkoutStats.visits?counter.crew.live.checkoutStats.orders/counter.crew.live.checkoutStats.visits:0;
if(Math.abs(drinkShare-.50)>.10)fail('drink order share outside expected range: '+drinkShare.toFixed(3)+' visits='+counter.crew.live.checkoutStats.visits+' orders='+counter.crew.live.checkoutStats.orders);
if(counter.crew.live.checkoutStats.maxIdle>20)fail('cashier inactive over 20s: '+counter.crew.live.checkoutStats.maxIdle.toFixed(1));
const cakeTrips=counter.checks.cakeTrips, overlapMax=counter.checks.overlapMax;
if(!cakeTrips)fail('cashier never grabbed cake');
if(overlapMax>1.0001)fail('cashier/barista overlap exceeded 1 second: '+overlapMax.toFixed(2)+' '+JSON.stringify(counter.checks.last));
if(counter.G().island.n-counter.G().island.out<counter.G().island.n*.25)fail('island stock fell below 25%');
if(counter.G().cake.n-counter.G().cake.out<counter.G().cake.n*.25)fail('cake stock fell below 25%');
if(orders.filter(o=>o.status==='served').length>made)fail('served tickets exceed drinks completed');
const stats=counter.crew.live.drinkStats, avgWait=stats.ready?stats.waitSum/stats.ready:0;
if(orders.some(o=>(o.wait||0)>45.05&&o.status!=='expired'))fail('drink ticket exceeded 45 seconds without expiring');
console.log('Drink share='+drinkShare.toFixed(3)+' retained='+orders.length+' served='+orders.filter(o=>o.status==='served').length+' expired='+orders.filter(o=>o.status==='expired').length+' all-hour average='+avgWait.toFixed(1));
if(avgWait>30)fail('average drink wait exceeded 30 seconds: '+avgWait.toFixed(1));
if(stats.expired/stats.total>.03)fail('more than 3% of all-hour drink tickets expired: '+stats.expired+'/'+stats.total);
console.log('Cashier checks='+counter.crew.live.checkoutStats.count+', maximum inactive='+counter.crew.live.checkoutStats.maxIdle.toFixed(1)+'s, cake grabs='+cakeTrips+', cashier/barista overlap='+overlapMax.toFixed(2)+'s.');
console.log('Island and cake stock floors passed: island='+((1-counter.G().island.out/counter.G().island.n)*100).toFixed(1)+'%, cake='+((1-counter.G().cake.out/counter.G().cake.n)*100).toFixed(1)+'%.');
console.log('Drink tickets='+stats.total+', drinks completed='+made+', expired='+stats.expired+', average wait='+avgWait.toFixed(1)+'s; stock reconciles.');
}
