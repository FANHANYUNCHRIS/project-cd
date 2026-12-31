// node build105/walk-test.cjs。沿用實際狀態機，省略幾何與矩陣運算。
'use strict';
global.window = {};
require('./kitchen.js');
const fs=require('fs'), crewSource=fs.readFileSync(require.resolve('./crew.js'),'utf8').replace('let seed = 10509;', 'let seed = '+(Number(process.env.CREW_SEED)||10509)+';');
new Function('window',crewSource)(global.window);
const kit = {builder:()=>({group:{children:[]},many(){},done(){return {};}})};
class Stub { traverse(){} }
const T = {Vector3:Stub, Quaternion:Stub, Euler:Stub, Matrix4:Stub};

// floor1x、2e、3g 的平面實體範圍，牆分段留門。floor1x 的 dy=.7 已扣除。
const obstacles = [[], [
    [4.25,5.62,11.75,6.37],[4.35,7.9,11.75,8.85],[4.31,6.4,4.39,7.98],[10.75,4.69,12.19,5.13],
    [13.4,5.62,15,6.3],[13.1,8.05,14.6,8.7],[15.05,5.9,15.75,8.6],
    [11.75,8.75,11.95,8.85],[12.95,8.75,15.6,8.85],
    [14.0,8.88,15.5,9.45],[14.98,9.5,15.55,13.25],[10.2,13.35,15.55,13.95],
    [10.95,10.88,13.2,11.93],[10.3,11.13,10.85,11.68],[.45,10.2,1.02,13.25],
    [.45,13.35,5.8,13.95],[9.8,15.15,10.9,15.45],[9.15,4.45,9.6,5.15],
    [11.28,.44,12.55,.92],[12.58,.44,13.18,1.3],[9.63,.95,10.1,2.75]
], [
    [.41,5.95,.835,7.45],[4.25,5.63,4.29,6.92],[10.11,5.63,10.15,7.77],[4.3,6.87,9.3,6.97],[10.75,5.63,12.7,6.2],
    [9.9,4.65,12.7,5.12],[13.2,3.35,13.4,5.15],[.55,13.35,2.95,13.85],
    [13.05,13.35,15.45,13.85],[7.5,13.35,8.5,14.6],[.4,15.85,15.6,15.95]
], [
    [7,4.68,9.3,5.12],[9.6,4.68,10.9,5.12],
    [11.35,4.62,13.35,5.12],[5.4,5.6,5.5,6.35],[5.4,7.35,5.5,14.4],
    [5.5,7.75,6.4,7.85],[7.6,7.75,11.9,7.85],[13.3,7.75,15.6,7.85],
    [10.3,7.85,10.4,14.4],[5.6,5.63,10.6,6.12],[10.7,5.63,12.85,6.22],
    [.45,7.4,1.05,9.9],[2.5,8.68,4.1,9.42],[3.05,12.3,3.95,13.2],
    [5.55,7.95,6.25,10.9],[7.3,8.7,8.5,10.3],[7.2,11.4,8.5,12.9],
    [5.6,13.35,6.5,14.2],[9.6,7.95,10.25,12.3],[14.65,7.95,15.55,11.4],
    [14.5,11.6,15.55,13.3],[12.4,9,13.3,11.4],[10.45,7.95,11.15,13.5],
    [11.9,13.75,13.9,14.2],[7.1,.45,8.12,1.5],[8.4,.4,8.9,1.05],[8.68,1.9,9.15,2.36],[9.65,.43,10.61,.81],[10.68,.45,11.03,2.9],[11.3,.45,11.65,2.9],[12.8,.45,13.15,2.9]
]];
for (const f of [1,2,3]) {
    const a = obstacles[f], door = f===1 ? 12.25 : 13.65;
    a.push([0,0,16,.4],[0,0,.4,16],[15.6,0,16,16],[.4,3.1,5.7,3.35],
        [6.7,3.1,7.3,3.35],[13.4,3.1,13.95,3.35],[15.05,3.1,15.6,3.35],
        [6.8,.4,7.05,3.35],[9.15,.4,9.6,3.35],[13.2,.4,13.4,3.35],
        [2.5,3.3,2.7,5.3],[.4,5.3,.9,5.6],[2,5.3,2.7,5.6],[4.2,5.15,door,5.6],
        [f===1?13.35:14.65,5.15,15.6,5.6]);
    if(f===1) a.push([8.3,3.1,10.13,3.35],[11,3.1,12.25,3.35],[13.1,3.1,13.4,3.35],[11.05,.4,11.25,3.1]);
    if(f===3) a.push([7.3,3.1,7.75,3.35],[8.75,3.1,9.8,3.35],[10.7,3.1,11.75,3.35],[12.7,3.1,13.4,3.35],[11.05,.4,11.25,3.1]);
    if(f===2) a.push([.4,13.1,3.08,13.3],[4.62,13.1,11.38,13.3],[12.92,13.1,15.6,13.3]);
    else a.push([.4,14.36,6.75,14.56],[9.25,14.36,15.6,14.56]);
    for(const x of [5.65,10.35]) a.push([x-.23,14.21,x+.23,14.67]);
}
for(const x of [5.05,8,10.95]) obstacles[2].push([x-.5,9.4,x+.5,12.2]);
for(const x of [1.45,14.55]) for(const y of [8.05,9.4,10.75,12.1])
    obstacles[2].push([x-.32,y-.32,x+.32,y+.32]);
for(const y of [5.97,7.2]) for(let j=0;j<4;j++)
    obstacles[2].push([5.23+j*1.2,y-.18,5.53+j*1.2,y+.18]);

const start=performance.now();
function run(mode, hz) {
    let people, shelf, mate, sold=0, filled=0, riders=0; const prevOut={};
    const floors={1:{visible:mode!==2},2:{visible:mode!==1},3:{visible:!mode||mode==='close'}};
    const crew=window.Crew105(T,{kit,floors,pace:3,sample(gs,a,b,r,c,more,bin,stock){
        shelf=stock; mate=more[0];
        people ??= [...gs,a,b,Object.assign(r,{id:3}),...more,bin];
    }});
    const still=new Map(), near=new Map(), lift=new Map(), seated=new Set(), info={floor:mode==='close'?null:mode||null,open:true};
    const was={},wasState={},jobs={};
    let selfServeMax=0;
    let min=99,max=0,arrivals=0,entered=0,doorway=0;
    const show=p=>[p.id,p.floor,p.x.toFixed(2),p.y.toFixed(2),p.state||p.phase,p.stage,p.idx,p.route?.[p.idx]?.[0],p.chef?.node,p.chef?.step?.at,p.path?.[p.wp]].join('/');
    for(let tick=1;tick<=1200*hz;tick++){
        if(mode==='switch') {
            info.floor = Math.floor((tick-1)/(hz*300))%2+1;
            floors[1].visible=info.floor===1;
            floors[2].visible=info.floor===2;
        }
        if(mode==='close') info.open = tick%(hz*397) < hz*377;       // 反覆打烊再開，打在不同時間點
        crew.update(1/hz,info);
        const fail=msg=>{throw Error(mode+'F '+tick/hz+'s '+msg+' '+people.filter(p=>p.active).map(show).join(' '));};
        let n=0;
        for(const k in shelf){ const z=shelf[k], d=z.out-(prevOut[k]??z.out); if(d>0)sold+=d; else filled-=d; prevOut[k]=z.out; if(z.out<0||z.out>z.n)fail('庫存錯誤 '+k); }
        riders=Math.max(riders,people.filter(p=>p.carSlot>=0&&p.active).length);
        for(const p of people) if(p.phase && p.phase!==was[p.id]) { was[p.id]=p.phase; jobs[p.phase]=(jobs[p.phase]||0)+1; }
        for(const p of people) if(p.active && p.state!==wasState[p.id]) { wasState[p.id]=p.state; if(p.state==='inWC') jobs['wc'+(p.floor===1?1:'')]=(jobs['wc'+(p.floor===1?1:'')]||0)+1; if(p.state==='takeTray') jobs.tray=(jobs.tray||0)+1; if(p.state==='selfServe2F') jobs.selfServe=(jobs.selfServe||0)+1; }
        const selfServing=people.filter(p=>p.active && p.state==='selfServe2F');
        selfServeMax=Math.max(selfServeMax,selfServing.length);
        if(selfServing.length>1) throw Error(mode+'F '+tick/hz+'s 同時兩人使用二樓自助檯 '+selfServing.map(show).join(' '));
        for(const p of people){
            if(p.active && p.floor===2 && !p.inLift) n++;
            if(p.active && p.inLift && !p.away) {
                lift.set(p,(lift.get(p)||0)+1);
                if(lift.get(p)>90*hz) fail('電梯停滯 '+show(p));
            } else lift.delete(p);
            if(tick===1 && p.state==='seated2F') seated.add(p);
            if(p.state!=='seated2F') seated.delete(p);
            if(p.active===false || p.inLift || (p.id<10 && !floors[p.floor].visible)){
                still.delete(p);continue;
            }
            const {x,y,floor:f}=p;
            // 兩座電梯的門沒全開、車廂不在這層，任何人都不能在門洞裡
            for(const [e,l,z,a,b] of [[crew.live.lift,.7,2.2,4.95,5.75],[crew.live.staff,13.8,15.2,2.65,3.45]])
                if(x>l && x<z && y>a && y<b){ doorway++; if(e.open<.8 || e.level!==f) fail('穿過關著的電梯門 '+show(p)); }
            if(!Number.isFinite(x+y) || x<0 || x>16 || y<0 || y>(f===1?22:16)) fail(show(p));
            const r=p.id===3 ? .27 : p.id===8 ? .235 : .16;
            for(const body of p.kid ? [p,p.kid] : [p])
                for(const [a,b,c,d] of obstacles[f])
                    if(body.x>a-r && body.x<c+r && body.y>b-r && body.y<d+r) fail(show(body)+' 撞 '+[a,b,c,d]);
            const prev=still.get(p);
            if(!prev || prev.f!==f || p.route && p.sit || Math.hypot(x-prev.x,y-prev.y)>.025 || p.state==='seated2F' || p.phase==='docked2F' || p.phase==='charging3F'){
                if(!prev && p.active && tick>1) f===2?arrivals++:entered++;
                still.set(p,{x,y,f,tick});
            } else if(tick-prev.tick>(p.id===3 && f===1?300:90)*hz) fail("停滯 "+show(p)+" ## "+JSON.stringify([...people.values?people.values():people].filter(q=>q.chef||q.phase).map(q=>[q.id,q.floor,+q.x.toFixed(2),+q.y.toFixed(2),q.hidden,q.phase,q.chef&&q.chef.step?.at,q.chef&&q.chef.node,q.chef&&q.chef.path.map(z=>z.n||"."),q.chef&&q.chef.held]))+JSON.stringify(Object.entries(crew.live.kitchen.locks).map(([k,v])=>[k,v&&(v.id||v.phase)]))+JSON.stringify(crew.live.kitchen.dock)+crew.live.courier.phase);
            for(const o of people){
                if(o.id>=p.id || o.active===false || o.inLift || o.floor!==f) continue;
                const key=p.id*100+o.id;
                if((x-o.x)**2+(y-o.y)**2<.35**2){
                    const t=near.get(key);
                    const count=t?.tick===tick-1?t.count+1:1;
                    near.set(key,{tick,count});
                    if(count>hz) fail('重疊 '+show(p)+' '+show(o));
                }
            }
        }
        if(mode!=='switch' || info.floor===2) {
            min=Math.min(min,n);max=Math.max(max,n);
        }
    }
    if(mode==='close') { if(!(jobs.meet1F>1)) throw Error('重新開門後沒有補貨'); console.log({mode,賣出:sold,補回:filled,補貨:jobs.meet1F}); return; }
    if(mode!==1 && mode!=='switch' && !jobs.selfServe) throw Error(mode+' 二樓觀察期間沒有人使用自助檯');
    if(selfServeMax>1) throw Error(mode+' 二樓自助檯同時使用人數超過一人');
    if(mode!==1 && seated.size>20) throw Error('開場客人未輪替');
    if(mode!==1 && !jobs.wc) throw Error('二樓沒有人去廁所');
    if(mode!==2 && !jobs.tray) throw Error('沒有人拿餐盤');
    console.log({mode,hz,min,max,arrivals,entered,doorway,自助檯:jobs.selfServe||0,自助檯同時最多:selfServeMax,前台補貨:jobs.front1F||0,倒廚餘:jobs.emptying1F||0,二樓廁所:jobs.wc||0,一樓廁所:jobs.wc1||0,拿餐盤:jobs.tray||0,賣出:sold,補回:filled,同車最多:riders,剩:Object.values(shelf).map(z=>z.key+Math.round(100-z.out/z.n*100)).join(' ')});
    if(sold<20 || filled<20) throw Error('沒有賣或沒有補');
    if(!(jobs.meet1F>2)) throw Error('機器人沒有去補貨');
    if(mode!==1 && !jobs.emptying1F) throw Error('回收機器人沒有去倒');
    if(!doorway && mode!==1) throw Error('沒有人搭電梯');
    if(mode!==1 && (!arrivals || min<20 || max>32)) throw Error('二樓補客異常');
    if(mode!==2 && !entered) throw Error('一樓沒有進客');
}
// 可加參數分批平行跑：node walk-test.cjs 10　20　30　60　switch；不加就全部跑
const pick=process.argv[2], envMode=process.env.WALK_MODE;
if(envMode) run(envMode==='normal'?0:envMode,Number(process.env.WALK_HZ)||20);
else {
    for(const hz of [10,20,30,60]) if(!pick || +pick===hz) for(const mode of [0,1,2]) if(!process.argv[3] || +process.argv[3]===mode) run(mode,hz);
    if(!pick || pick==='switch') run('switch',20);
    if(!pick || pick==='close') run('close',20);
}
console.log('通過，耗時 '+((performance.now()-start)/1000).toFixed(2)+' 秒');
