// node build105/door-test.cjs。每段獨立啟動，使用實際人物、車輛和門的狀態機，省略繪製。
'use strict';
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
if(isMainThread){
    global.window={};
    require('./front.js');
    // 平常沒有排逃生演練、員工也搭車上下班。另走兩個方向，不能拿零次通行算通過。
    const probes=[];
    for(const id of ['west','east','escape','exitB1','delivery','collect','lobby']) for(const dir of [-1,1]){
        const {doors,tick,waitDoor}=window.Door105(),d=doors.find(q=>q.id===id);
        const p={floor:d.f,x:(d.a+d.z)/2,y:d.p-dir*2};
        const live={count:1,people:[{actor:p,staff:true}],lift:{level:1,open:0},staff:{level:1,open:0}};
        let paused=0,cross=0;
        for(let i=0;i<200;i++){
            const old=p.y;
            if(waitDoor(p,[p.x,d.p+dir*3],.05)) paused+=.05;
            else p.y+=dir*.05;
            tick(.05,live,false,true);
            if((old<d.p)!==(p.y<d.p)){
                assert(d.open>=.99,id); cross++;
                probes.push([id,dir,d.open,paused]);
            }
            assert(clearSwing(d,p.x,p.y),id+' 門扇碰人');
        }
        assert(cross===1 && paused>=.4 && !d.open,id);
    }
    const model=window.Door105(),entry=model.doors[0];
    const guest={floor:1,x:8,y:16},live={count:1,people:[guest],lift:{},staff:{}};
    for(let i=0;i<20;i++)model.tick(.1,live,false,true);
    assert.equal(entry.open,0);
    for(let i=0;i<5;i++)model.tick(.1,live,false,false);
    assert.equal(entry.open,1);
    live.count=0;
    for(let i=0;i<9;i++)model.tick(.1,live,false,false);
    assert.equal(entry.open,1);
    live.count=1;model.tick(.1,live,false,false);
    assert.equal(entry.open,1);
    const start=Date.now(),out=path.join(__dirname,'../tmp/open');
    fs.mkdirSync(out,{recursive:true});
    const ranges=[[0,6],[6,8],[8,10],[10,12],[12,14],[14,16],[16,18],[18,20],[20,24]];
    Promise.all(ranges.map(range=>new Promise((ok,no)=>{
        new Worker(__filename,{workerData:range}).on('message',ok).on('error',no);
    }))).then(results=>{
        const rows=results.flatMap(r=>r.rows),errors=results.flatMap(r=>r.errors);
        fs.writeFileSync(path.join(out,'crossings.json'),JSON.stringify(rows));
        fs.writeFileSync(path.join(out,'probes.json'),JSON.stringify(probes));
        const count={};
        for(const r of rows) count[r[2]]=(count[r[2]]||0)+1;
        console.log(count,rows.length,'次，',((Date.now()-start)/1000).toFixed(1),'秒');
        assert.equal(count['B1-lobby@5.1'],10);
        for(const key of ['1-delivery@0.15','1-collect@0.15','1-main@14.45','1-side@8.8','3-store3@3.225'])
            assert(count[key]>0,key+' 沒有通行紀錄');
        if(errors.length){console.error(errors.slice(0,20));process.exitCode=1;}
    });
} else {
    const [from,to]=workerData;
    global.window={};
    const warn=console.warn;
    console.warn=(...args)=>{if(!String(args[0]).startsWith('Scripts "build/three.js"'))warn(...args);};
    const T=require('./three.local.js');
    console.warn=warn;
    let seed=163;
    Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    for(const name of ['front','cars','kitchen','crew']) require('./'+name+'.js');
    const source=fs.readFileSync(path.join(__dirname,'life.js'),'utf8')
        .replace('birds(info, dt, month);','return;');
    new Function('window',source)(window);
    const material=new T.MeshBasicMaterial(),geometry=new T.BufferGeometry();
    const kit={wind:{power:{},time:{}},river:{time:{},rain:{}},mat:new Proxy({},{get:()=>material}),builder(){
        const group=new T.Group(),b={group,many(){},done(){const g=new T.Group();g.add(new T.Mesh(geometry,material));return g;}};
        for(const key of ['round','box','geo','plan','tube','ball','cyl','slab','ring']) b[key]=()=>b;
        return b;
    }};
    let cleaner,bin;
    const life=window.Life105(T,kit),crew=window.Crew105(T,{kit,sample(gs,a,b,r,c,more,w){cleaner=c;bin=w;}}),live=crew.live;
    live.shift.garage=life.garage;
    const {doors,tick}=window.Door105(),planes={},rows=[],errors=[],seen=new WeakMap();
    function wall(f,p,a,z,v=false) {
        (planes[f] ||= []).push({p,a,z,v,doors:doors.filter(d=>d.f===f && !!d.v===v && d.p===p && d.a>=a && d.z<=z)});
    }
    for(const f of [1,2,3]){
        wall(f,.15,0,16); wall(f,3.225,.4,13.4); wall(f,3.2,13.4,16);
        wall(f,5.15,.4,2.7); wall(f,5.375,4.2,15.6);
        wall(f,f===2?13.24:14.45,0,16);
        for(const x of [.2,15.8])wall(f,x,.4,15.6,true);
        for(const x of [6.925,9.375,13.3])wall(f,x,.4,3.1,true);
        wall(f,2.6,3.35,5.3,true);
    }
    wall(1,8.8,11.75,15.6);wall(1,9.375,3.35,5.15,true);
    wall(1,8,-63.3,-.02);wall(1,8,16.02,79.3);
    wall(3,5.45,5.6,14.32,true);wall(3,7.8,5.47,15.6);wall(3,10.35,7.82,14.21,true);
    wall('B1',3.2,13.4,16);wall('B1',5.1,13.4,16);wall('B1',5.6,-4,.4);
    wall(1,11.15,.4,3.1,true); wall(3,11.15,.4,3.1,true);
    wall(2,10.7,.4,3.1,true);wall(2,11.85,.4,3.1,true);wall(2,13.3,3.35,5.15,true);
    wall(2,15.9,.4,15.6);
    const swing=doors.filter(d=>d.swing || d.id==='lobby');
    let t=0,frame=0;
    function track(p,role) {
        let last=seen.get(p);
        if(!last){last={};seen.set(p,last);}
        const x=p.x,y=p.y;
        if(p.driver || p.floor==='B1') for(const d of swing) {
            if(d.f!==p.floor || Math.abs(y-d.p)>1.7 || x<d.a-.3 || x>d.z+.3)continue;
            if(!clearSwing(d,x,y) && errors.length<8) errors.push([t/10,role,d.id,'門扇碰人',x,y,d.open]);
            if(p.driver && p.fade<1 && d.open>0 && errors.length<8) errors.push([t/10,role,'提前消失']);
        }
        if(last.frame===frame-1 && last.f===p.floor && (x!==last.x || y!==last.y)){
            for(const w of planes[p.floor]||[]){
                const a=w.v?last.x:last.y,b=w.v?x:y;
                // 檢查跨過門檻前後幾格，不只檢查中心穿越的那一瞬間。
                const gap=Math.abs(b-w.p);
                if(gap<.185 && w.doors.length){
                    const u=w.v?y:x;
                    for(const d of w.doors){
                        if(!d.n || u<d.a || u>d.z)continue;
                        const clearance=freeWidth(d,u);
                        if(Math.hypot(Math.max(0,clearance),Math.max(0,gap-.025))<.16 && errors.length<8)
                            errors.push([t/10,role,d.id,'擦到門扇',x,y,d.open,clearance]);
                    }
                }
                if((a<w.p)===(b<w.p))continue;
                const k=(w.p-a)/(b-a),u=w.v?last.y+k*(y-last.y):last.x+k*(x-last.x);
                if(u<w.a || u>w.z)continue;
                const d=w.doors.find(q=>q.a<=u && q.z>=u);
                // 秒數、身分、樓層與門、沿牆交點、開度、通行方向
                const row=[t/10,role+(p.id??''),p.floor+'-'+(d?.id||'牆')+'@'+w.p,+u.toFixed(3),d?.open??0,Math.sign(b-a)];
                rows.push(row);
                const safe=d && d.open>=.85 && freeWidth(d,u)>=.16;
                if(!safe && errors.length<8)errors.push([row,last.x,last.y,x,y,p.state||p.phase]);
            }
        }
        last.frame=frame;last.x=x;last.y=y;last.f=p.floor;
    }
    function freeWidth(d,u) {
        let left=d.a,right=d.z;
        if(d.n){
            const travel=((right-left)/d.n-(d.id==='main'?0:.04))*d.open;
            if(d.n===2){const c=(left+right)/2;left=c-travel;right=c+travel;}
            else if(d.dir===1)right=left+travel;else left=right-travel;
        }else left+=.1;
        return Math.min(u-left,right-u);
    }
    const state={floor:'all',wind:0,rain:0,show:true,walkers:life.walkers,depot:live.depot,come:from===6};
    const day=Date.UTC(2026,11,26);
    for(t=from*36000;t<to*36000;t++,frame++){
        state.hour=t/36000;state.now=day+100*t;
        state.open=t>=216000 && t<792000;
        crew.update(.1,state);
        state.crowd=live.crowd.door;state.seats=live.crowd.seats;
        state.open=state.open && live.shift.mode!=='come';
        life.update(.1,state);
        tick(.1,live,false,!live.shift.lit || live.shift.mode==='leave');
        for(let i=0;i<live.count;i++){
            const q=live.people[i],p=q.actor;
            track(p,!q.staff?'客':p===live.robot?'補貨':p===live.courier?'送貨':p===cleaner?'清潔':p===bin?'回收':'員工');
        }
        for(const p of life.walkers)track(p,p.driver?p.door:'園區');
    }
    if(from===6 || to===24)assert.equal(live.shift.mode,to===24?'gone':'work');
    parentPort.postMessage({rows,errors});
}


// 人體中心到有限門扇線段的最短距離，含門厚。兩扇小門分別繞左右鉸鏈。
function clearSwing(d,x,y){
    const lobby=d.id==='lobby',gate=d.swing===2,theta=d.open*(lobby?1.5:Math.PI/2);
    for(const side of gate?[1,-1]:[1]){
        const X=gate?(side===1?d.a:d.z):lobby?13.975:d.a+(d.swing===1?.054:0);
        const Y=gate?8:lobby?5.14:d.swing===1?.096:5.65;
        const dx=side*Math.cos(theta),dy=(d.swing===1?-1:1)*Math.sin(theta);
        const width=gate?.85:lobby?1.04:d.z-d.a-(d.swing===1?.108:0);
        const t=Math.max(0,Math.min(width,(x-X)*dx+(y-Y)*dy));
        if(Math.hypot(x-X-dx*t,y-Y-dy*t)<.21)return false;
    }
    return true;
}
