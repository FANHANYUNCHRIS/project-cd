// node build105/shop-test.cjs [亂數]：看一樓、二樓各半小時。每種買法都要出現、機器人自己補貨、同事不離開櫃檯、二樓座位一直換人
'use strict'; global.window={}; require('./kitchen.js'); const fs=require('fs');
new Function('window',fs.readFileSync(require.resolve('./crew.js'),'utf8'))(window);
const kit={mat:new Proxy({},{get:()=>({clone:()=>({color:{setHex(){}}})})}),builder:()=>({group:{children:[]},many(){},done(){return {};}})}; class S{} const T={Vector3:S,Quaternion:S,Euler:S,Matrix4:S}, seed=+process.argv[2]||1;
function run(floor){
    const floors={1:{visible:floor===1},2:{visible:floor===2},3:{visible:false}}, plans={}, out={}, sat={}, phase={}; let P, far=0, left=0, was=new Map(), start=new Set(), hold={}, busy=0;
    const crew=window.Crew105(T,{kit,floors,seed,sample(gs,a,b,r,c,more){P={gs,barista:more[0],cashier:more[1],r};}});
    const N=36000; for(let i=0;i<N;i++){ crew.update(.05,{floor,open:true,hour:14}); const L=crew.live;
        if(P.barista.x>11.7||P.cashier.x>11.7||P.barista.y>8||P.cashier.y>8)far++;
        if(L.robot.phase==='shelf1F')phase[L.robot.job.zone]=(phase[L.robot.job.zone]||0)+.05;
        let walking=0;
        for(const g of P.gs){ const o=was.get(g)||{}; if(g.active&&g.floor===2&&!g.inLift&&g.state!=='seated2F')walking=1;
            if(g.active&&g.floor===1&&g.nextState==='despawn'&&o.next!=='despawn'&&g.plan&&/bag|box/i.test(g.carry)){plans[g.plan]=(plans[g.plan]||0)+1;out[g.carry]=(out[g.carry]||0)+1;}
            if(g.extra)hold[g.id]=1;
            if(g.active&&g.state==='seated2F'&&o.state!=='seated2F'){ if(!i)start.add(g.seatIdx); sat[g.seatIdx]=(sat[g.seatIdx]||0)+1; } if(!g.active&&o.active&&floor===2)left++; was.set(g,{state:g.state,next:g.nextState,active:g.active}); }
        busy+=walking; }
    return {floor,plans,out,補貨秒:phase,同事離開櫃檯:far,放上架:crew.live.delivered,坐過的座位:Object.keys(sat).length,二樓離開:left,'二樓有人走動%':Math.round(busy/N*100),start:[...start].sort().join(),結帳:crew.live.checkoutStats.visits};
}
const a=run(1), b=run(2); console.log(JSON.stringify(a)); console.log(JSON.stringify(b));
for(const k of ['bread','both','gift','cake','dine'])if(!a.plans[k])throw Error('沒有人這樣買：'+k);
if(a.同事離開櫃檯)throw Error('同事離開櫃檯'); if(!(a.放上架>20))throw Error('機器人沒有補貨'); if(b.坐過的座位<40)throw Error('二樓座位沒有輪流坐'); if(b.二樓離開<20)throw Error('二樓太少人走'); console.log('通過');
