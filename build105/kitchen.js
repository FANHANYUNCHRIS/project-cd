/* 三樓：烘豆、麵包蛋糕、員工休息／上廁所／去倉庫、機器人取貨。
   每一步都要員工走到那台設備前才會開始；架上的貨是真的數量，機器人拿走就變少。
   流程接線由 GPT 起頭，Claude 重寫並補完動作與畫面（2026-12-30）。座標是平面圖公尺，0,0 在左後角。 */
window.Kitchen105 = function (opt) {
    'use strict';
    const Q = Math.PI/2, PI = Math.PI, pace = opt?.pace || 1, rnd = opt?.rnd || Math.random;
    const CAP = {beans:56, bread:72, cakes:36, gifts:16, raw:8, flour:4};
    const START = {beans:40, bread:54, cakes:28, gifts:12, raw:5, flour:2};
    /* 後面倉庫的存貨：麵粉、生豆、包材放倉庫，冷凍的材料放冷凍室。同事拿走才會變少，有一樣剩 LOW 以下就叫貨。
       dock 是送貨員上樓和辦公室同事交接的狀態，送貨員在 crew.js（擁有者 2026-12-31） */
    const STORE = 20, LOW = 5, store = {flour:9, raw:10, box:8, cold:12}, dock = {on:false, ordered:false, kind:'', given:false, late:false};      // late：晚上八點後做得少、也提早叫貨，收貨時間過了才不會見底
    const useStore = (key, n) => { store[key] = Math.max(0, store[key] - (dock.late ? 1 : n)); };
    const fillStore = () => { if (dock.kind) store[dock.kind] = STORE; dock.kind = ''; dock.given = false; };
    const stock = {}, made = {beans:0, bread:0, cakes:0, gifts:0}, taken = {beans:0, bread:0, cakes:0, gifts:0}, trace = [], traceStats = Object.create(null);
    const m = {};                                               // 設備現在的樣子，畫面照這個畫
    const clean = () => Object.assign(m, {sort:0, hopper:0, roast:0, roasting:0, warm:0, sample:0, cool:0, chaff:0, sinkR:0, bags:0, weigh:0, mix:0, dough:0, proof:0, proofLight:0, turn:0, frosting:0, handWash:0, steam:0, coffee:0, oven:'', bake:0, cart:0, cartBread:0, cartCake:0, cartKind:'bread', boxes:0, kind:'bread'});
    const B = {bread:{stage:'none',timer:0},cake:{stage:'none',timer:0,cool:0},idleIndex:0,idleTimer:0,rackReady:false,proof1Logged:false};

    /* ---- 走道：節點和連線都避開家具，任何地方都找得到路去電梯 ---- */
    const N = {
        H1:[12.6,7.25], H4:[12,7.25], H3:[8.65,7.25], H2:[6.9,7.25], OF:[5.2,6.9], HX:[13.6,6.9], SD:[14.15,5.9], C0:[14.15,4.6], C1:[14.15,4.1], C2:[12.22,4],
        W3:[8.25,3.72],        O1:[4.5,8.2], O0:[3.4,7.6], D:[2.5,8.05], O2:[4.5,10.3], O3:[2.3,10.4], O4:[2.3,12.08], S1:[3.35,12.08], S2:[4.05,12.08], OW:[3.45,6.4], W1:[3.45,4], W2:[10.25,4],
        R1:[6.8,8.42], R2:[6.8,9.5], R3:[6.8,10.2], R4:[6.8,11.83], R5:[6.8,13.25], E1:[9.05,8.28], E2:[9.05,9.45],
        B1:[12.6,8.42], B2:[11.78,8.42], B3:[13.9,8.42], B4:[13.9,9.275], B5:[13.9,10.15], B6:[13.9,12.1], B7:[11.78,12.1]
    };
    const links = {}, link = (...chain) => { for (let i = 1; i < chain.length; i++) { const [a, b] = [chain[i-1], chain[i]]; (links[a] ||= []).push(b); (links[b] ||= []).push(a); } };
    link('OF','H2','H3','H4','H1','HX','SD','C0','C1','C2'); link('OF','O1','O2','O3','O4','S1','S2'); link('OF','OW','W1','W3','W2','C2'); link('O1','O0','D'); link('O0','OW');
    link('H2','R1','R2','R3','R4','R5'); link('R1','E1','E2'); link('H1','B1','B2','B7','B6','B5','B4','B3','B1');
    // 後走道中間那段平常不穿，交接時才讓辦公室同事走近路，免得三個人都擠進來
    const gap = (a, b, near) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) + (!dock.on && !near && /^(C2W2|W2C2)$/.test(a + b) ? 30 : 0);
    function route(from, to, near) {
        const far = {[from]:0}, back = {}, open = new Set([from]);
        while (open.size) {
            let at = null; for (const n of open) if (at === null || far[n] < far[at]) at = n;
            if (at === to) break; open.delete(at);
            for (const n of links[at]) { const d = far[at] + gap(at, n, near); if (far[n] === undefined || d < far[n]) { far[n] = d; back[n] = at; open.add(n); } }
        }
        const list = [to]; while (back[list[0]] && list[0] !== from) list.unshift(back[list[0]]);
        return list.map(n => ({x:N[n][0], y:N[n][1], n}));
    }
    const BLOCKS = [[7,4.68,9.3,5.12],[9.6,4.68,10.9,5.12],[5.4,5.6,5.5,6.35],[5.4,7.35,5.5,14.4],[5.5,7.75,6.4,7.85],[7.6,7.75,11.9,7.85],[13.3,7.75,15.6,7.85],[10.3,7.85,10.4,14.4],[5.6,5.63,10.6,6.12],[10.7,5.63,12.85,6.22],[.45,7.4,1.05,9.9],[2.5,8.68,4.1,9.42],[3.05,12.3,3.95,13.2],[5.55,7.95,6.25,10.9],[7.3,8.7,8.5,10.3],[7.2,11.4,8.5,12.9],[5.6,13.35,6.5,14.2],[9.6,7.95,10.25,12.3],[14.65,7.95,15.55,11.4],[14.5,11.6,15.55,13.3],[12.4,9,13.3,11.4],[10.45,7.95,11.15,13.5],[11.9,13.75,13.9,14.2],[7.1,.45,8.12,1.5],[8.4,.4,8.9,1.05],[8.68,1.9,9.15,2.36],[9.63,.43,11.03,.87],[11.3,.45,11.65,2.9],[11.7,.43,13.16,.87],[12.8,.95,13.16,2.75],[10.64,.95,11.04,2.5],...[5.05,8,10.95].map(x=>[x-.5,9.4,x+.5,12.2]),...[1.45,14.55].flatMap(x=>[8.05,9.4,10.75,12.1].map(y=>[x-.32,y-.32,x+.32,y+.32])),...[5.97,7.2].flatMap(y=>Array.from({length:4},(_,j)=>[5.23+j*1.2,y-.18,5.53+j*1.2,y+.18]))];
    function clearLine(x,y,n) { const [tx,ty]=N[n]; for(const [a,b,c,d] of BLOCKS){ const dx=tx-x,dy=ty-y,steps=Math.ceil(Math.hypot(dx,dy)/.05); for(let i=1;i<steps;i++){const u=i/steps,px=x+dx*u,py=y+dy*u;if(px>a&&px<c&&py>b&&py<d)return false;} } return true; }
    function routeFrom(p,node,to) { const prev=p.chef.lastSpot, off=Math.hypot(p.x-N[node][0],p.y-N[node][1]); let start=node;
        if(off>.3 && (!prev || Math.hypot(p.x-prev.x,p.y-prev.y)>.3)){ let best=Infinity; for(const n in N){const d=Math.hypot(p.x-N[n][0],p.y-N[n][1]);if(d<best&&clearLine(p.x,p.y,n)){best=d;start=n;}} }
        return [...(Math.hypot(p.x-N[start][0],p.y-N[start][1])>.02?[{x:N[start][0],y:N[start][1],n:start}]:[]),...route(start,to,p.chef.kind==='office').slice(start===to?1:1)];
    }
    const spot = (n, x, y, yaw) => ({n, x, y, yaw});
    const SPOT = {
        raw:spot('R1',6.5,8.7,-Q), sort:spot('R3',6.5,10.2,-Q), hopper:spot('R4',6.95,11.83,Q), drum:spot('R5',7.85,13.2,PI), pack:spot('R2',6.98,9.5,Q), shelf:spot('H2',7.115,6.55,PI), chaff:spot('R5',6.72,13.775,-Q), sinkR:spot('E1',9.2,8.28,Q), proof:spot('B6',14.25,11.025,Q), wash:spot('B7',11.4,10.3,-Q), sink3:spot('B7',11.4,11.61,-Q), decor:spot('B7',12.1,10.4,Q),
        flour:spot('B3',14.35,8.42,Q), scale:spot('B4',14.35,9.275,Q), mixer:spot('B5',14.3,10.15,Q), island:spot('B5',13.6,10.2,-Q), oven:spot('B6',14.2,12.3,Q),
        cart:spot('B7',11.45,13.3,-Q), wrap:spot('B2',11.45,8.975,-Q), hall:spot('H3',8.42,6.55,PI), fridge:spot('H4',12,6.6,PI),
        desk:spot('O0',3.3,8.33,0), tea:spot('D',1.45,8.2,-Q), sofa1:spot('S1',3.35,11.55,0), sofa2:spot('S2',4.05,11.55,0), wc:spot('W3',8.25,2.6,PI), closet:spot('W2',10.3,1.4,PI), store:spot('C2',12.3,1.45,PI), meet:spot('C2',12.22,3.98,Q)
    };

    /* ---- 一次只能一個人（或一台機器人）用的地方 ---- */
    const locks = {hall:null, roast:null, back:null, wc3:null, sofa:null};
    const grab = (list, who) => { if (list.some(l => locks[l] && locks[l] !== who)) return false; for (const l of list) locks[l] = who; return true; };
    const free = (who, keep) => { for (const l in locks) if (locks[l] === who && !(keep && keep.includes(l))) locks[l] = null; };
    const part = (u, n) => Math.min(n, Math.floor(u*n + 1e-6));
    // 一個一個放上架：u 是這一步做到幾成
    function put(c, u, add) { for (const key in add) { const want = part(u, add[key]), n = Math.min(want - (c.put[key] || 0), CAP[key] - stock[key]); c.put[key] = want; if (n > 0) { stock[key] += n; made[key] += n; } } }

    /* at 站哪、t 幾秒、carry 走過去時手上拿什麼、hold 做的時候要占住、run(做到幾成) */
    const ROAST = [
        {at:'drum', t:6, skip:c => (c.roastBatches || 0) > 0, run:u => { m.warm = u; }, done:() => { m.warm = 1; }},
        {at:'raw', t:4, out:1, done:() => { stock.raw--; m.roast=0; }},
        {at:'sort', t:12, carry:'k_beans', run:u => { m.sort = u; }, done:() => { m.sort = 0; }},
        {at:'hopper', t:4, carry:'k_beans', run:u => { m.hopper = u; }},
        {at:'drum', t:9, run:u => { m.hopper = Math.max(0, 1 - u*8); m.roast = u; m.roasting=1; }},
        {at:'drum', t:8, carry:'k_pick', run:u => { m.sample = u; }, done:() => { m.sample = 0; }},
        {at:'drum', t:6, run:u => { m.roast = .72 + .28*u; }, done:() => { m.roast = 1; }},
        {at:'drum', t:11, run:u => { m.cool = Math.min(1, u); }, done:() => { m.cool = 0; m.roasting=0; }},
        {at:'chaff', t:6, skip:c => (c.roastBatches || 0) % 2 === 0, carry:'k_bucket', run:u => { m.chaff = u; }, done:() => { m.chaff = 0; }},
        {at:'sinkR', t:4, skip:c => (c.roastBatches || 0) % 2 === 0, run:u => { m.sinkR = u; }, done:() => { m.sinkR = 0; }},
        {at:'pack', t:12, carry:'k_brown', run:u => { m.bags = part(u, 12); }, done:() => { m.bags = 0; }},
        {at:'shelf', t:6, carry:'k_bags', hold:['hall'], run:(u, c) => put(c, u, {beans:12}), done:c => { c.roastBatches = (c.roastBatches || 0) + 1; }}
    ];
    const bakeItem = (at,t,extra={}) => ({at,t,...extra});
    const bakePlan = (c, items) => { c.bakePlan=items; c.bakeIndex=0; };
    function nextBake(c) {
        if (c.bakePlan && c.bakeIndex<c.bakePlan.length) return c.bakePlan[c.bakeIndex];          // 做完才往下一步，中途被打斷會重來
        c.bakePlan=null; c.bakeIndex=0;
        const bread=B.bread, cake=B.cake;
        if(m.oven && m.bake>=1) return bakeItem('oven',3,{wait:()=>m.bake>=1,done:()=>{m.cartKind=m.oven;if(m.oven==='bread')m.cartBread+=24;else m.cartCake+=24;m.cart=m.cartBread+m.cartCake;m.oven='';m.bake=0;B.rackReady=true;}});
        if(B.rackReady) return bakeItem('cart',4,{carry:m.cartCake?'k_cakes':'k_bread',done:()=>{B.rackReady=false;if(m.cartKind==='cakes'){B.cake.stage='cooling';B.cake.cool=0;trace.push({worker:'bake',station:'cooling-start',product:'cakes',time:simTime});}if(m.cartKind==='bread'){B.bread.stage='cooling';B.bread.timer=0;}}});
        if(!m.oven && bread.stage==='proof2' && bread.timer>=30){bakePlan(c,[bakeItem('proof',3,{carry:'k_raw',done:()=>{m.proof=0;m.proofLight=0;}}),bakeItem('oven',3,{load:'bread',carry:'k_raw',done:()=>{bread.stage='baking';m.oven='bread';m.bake=0;}})]);return nextBake(c);}
        if(!m.oven && cake.stage==='molded'){bakePlan(c,[bakeItem('island',2,{carry:'k_raw'}),bakeItem('oven',3,{carry:'k_raw',done:()=>{cake.stage='baking';m.oven='cakes';m.bake=0;}})]);return nextBake(c);}
        if(bread.stage==='proof1' && bread.timer>=40){bakePlan(c,[bakeItem('proof',3,{carry:'k_dough',done:()=>{m.proof=0;m.proofLight=0;}}),bakeItem('island',13,{carry:'k_dough',run:u=>m.dough=u,done:()=>{m.dough=0;bread.stage='proof2-load';m.proofLight=0;m.proof=0;}}),bakeItem('proof',3,{carry:'k_dough',done:()=>{bread.stage='proof2';bread.timer=0;m.proofLight=1;m.proof=0;trace.push({worker:'bake',station:'proof2-start',product:'bread',time:simTime});}})]);return nextBake(c);}
        if(cake.stage==='cooling' && cake.cool>=30 && m.cartCake>0){bakePlan(c,[bakeItem('cart',3,{carry:'k_cakes'}),bakeItem('decor',16,{carry:'k_cakes',run:u=>{m.frosting=u;m.turn=u;},done:()=>{m.frosting=0;m.turn=0;}}),bakeItem('fridge',6,{carry:'k_cakes',run:(u,x)=>put(x,u,{cakes:28,gifts:8}),done:()=>{cake.stage='none';cake.cool=0;m.cartCake=0;m.cart=m.cartBread;}})]);return nextBake(c);}
        if(m.cartBread>0 && (bread.stage==='cooling' || bread.stage==='none')){bakePlan(c,[bakeItem('cart',3,{carry:'k_bread'}),bakeItem('wrap',9,{carry:'k_bread',run:u=>m.boxes=part(u,6),done:()=>m.boxes=0}),bakeItem('hall',6,{carry:'k_bread',hold:['hall'],run:(u,x)=>put(x,u,{bread:30,gifts:7}),done:()=>{bread.stage='none';m.cartBread=0;m.cart=m.cartCake;}})]);return nextBake(c);}
        if(bread.stage==='none' && (stock.bread<CAP.bread-14 || stock.cakes<8) && stock.flour>0){bakePlan(c,[bakeItem('wash',4,{run:u=>m.handWash=u,done:()=>m.handWash=0}),bakeItem('flour',4,{done:()=>{stock.flour--;m.kind='bread';}}),bakeItem('scale',7,{carry:'k_sack',run:u=>m.weigh=u,done:()=>m.weigh=0}),bakeItem('mixer',10,{carry:'k_bowl',run:u=>m.mix=u,done:()=>m.mix=0}),bakeItem('proof',3,{carry:'k_dough',run:u=>{m.proof=u;m.proofLight=1;},done:()=>{bread.stage='proof1';bread.timer=0;m.proof=0;m.proofLight=1;B.proof1Logged=false;trace.push({worker:'bake',station:'proof1-start',product:'bread',time:simTime});}})]);return nextBake(c);}
        if(cake.stage==='none' && stock.cakes<22 && /^proof/.test(bread.stage) && stock.flour>0){bakePlan(c,[bakeItem('sink3',5,{run:u=>m.handWash=u,done:()=>m.handWash=0}),bakeItem('flour',3,{done:()=>{stock.flour--;m.kind='cakes';}}),bakeItem('scale',6,{carry:'k_sack',run:u=>m.weigh=u,done:()=>m.weigh=0}),bakeItem('mixer',9,{carry:'k_bowl',run:u=>m.mix=u,done:()=>m.mix=0}),bakeItem('island',7,{carry:'k_dough',run:u=>m.dough=u,done:()=>{m.dough=0;cake.stage='molded';}})]);return nextBake(c);}
        // Use otherwise idle proofing/baking time to box pastries at the wrapping bench.
        if(bread.stage!=='proof1' && stock.gifts<=CAP.gifts-4 && !locks.hall){
            const count=4;
            bakePlan(c,[
                bakeItem('wrap',count*1.5,{product:'gifts',carry:'k_bread',run:u=>m.boxes=part(u,count),done:()=>m.boxes=0}),
                bakeItem('hall',4,{product:'gifts',carry:'k_box',hold:['hall'],run:(u,x)=>put(x,u,{gifts:count})})
            ]);
            return nextBake(c);
        }
        const at=['sink3','island','flour'][B.idleIndex++%3];return bakeItem(at,5,{run:u=>{B.idleTimer=u;if(at==='sink3')m.handWash=u;if(at==='island')m.dough=u;},done:()=>{B.idleTimer=0;m.handWash=0;m.dough=0;}});
    }
    const OFFICE = [{at:'desk', t:40, sit:1}, {at:'tea', t:6}];
    const LIST = {roast:ROAST, bake:[], office:OFFICE};
    const inSofa = n => n[0] === 'S' && n !== 'SD';
    const inRoast = n => n[0] === 'R' || n[0] === 'E';
    const chefs = [];
    function hire(p, kind) {
        const c = p.chef = {kind, i:0, step:null, path:[], node:'', t:0, put:{}, held:0, going:false, wcIn:{roast:55, bake:120, office:25}[kind], restIn:{roast:260, bake:170, office:1e9}[kind], bagIn:{roast:1e9, bake:210, office:95}[kind]};
        chefs.push(p); return c;
    }
    const home = kind => kind === 'bake' ? SPOT.proof : SPOT[value(LIST[kind][0].at)];
    function value(v, c) { return typeof v === 'function' ? v(c) : v; }
    function sit(p, node) { const c = p.chef; free(p); Object.assign(c, {i:0, step:null, path:[], node, t:0, put:{}, had:undefined, held:0, going:false, arrived:false, after:null}); p.hidden = false; p.carry = ''; }
    /* 架上擺滿就不用再做：烘豆師、麵包師傅走去左邊辦公室沙發休息，架上空出一批的位置再回來做（擁有者 2026-12-31） */
    const idleOven = () => B.bread.stage === 'none' && B.cake.stage === 'none' && !m.oven && !m.cart && !B.rackReady;
    function resting(kind) {
        if (kind === 'roast') B.restR = stock.beans > (B.restR ? 40 : CAP.beans - 12);
        else if (kind === 'bake') B.rest = idleOven() && stock.bread >= CAP.bread - 14 && stock.cakes >= 22 && stock.gifts > CAP.gifts - 4;
        return kind === 'roast' ? B.restR : kind === 'bake' && B.rest;
    }
    const full = kind => kind === 'roast' ? stock.beans > CAP.beans - 12 : kind === 'bake' ? stock.bread > CAP.bread - 20 && stock.cakes > CAP.cakes - 14 && !m.cart : false;

    // 下一步做什麼：一批做完才去廁所、休息；料用完先去倉庫
    function choose(p, quick) {
        const c = p.chef, list = LIST[c.kind];
        if (c.after) { const s = c.after; c.after = null; return s; }
        if (c.i >= list.length) c.i = 0;
        const busy = c.kind === 'bake' && (c.bakePlan && c.bakeIndex < c.bakePlan.length || B.rackReady || m.oven && m.bake >= 1);      // 手上的事做完、烤箱沒在等，才離開
        // 有人送貨來：放下電腦去後面交接，一趟一趟放上架
        if (!quick && c.kind === 'office' && dock.on) {
            if (c.node[0] !== 'C' && locks.back && locks.back.chef) return {at:'desk', t:3, sit:1, errand:1};      // 還有同事在倉庫裡，等他出來
            if (!dock.given || !dock.kind) return {at:'meet', t:2.5, hold:['wc3'], wait:() => dock.given || !dock.on, errand:1};
            const kind = dock.kind, had = store[kind];
            return {at:kind === 'cold' ? 'closet' : 'store', t:8, carry:kind === 'cold' || kind === 'box' ? 'k_box' : 'k_sack', errand:1, run:u => { store[kind] = Math.max(store[kind], Math.round(had + (STORE - had)*u)); }, done:fillStore};
        }
        if (!quick && c.kind === 'office' && c.node[0] === 'C') return {at:'desk', t:20, sit:1, hold:['wc3'], errand:1};
        if (!quick && !busy && (!c.i || c.kind === 'office')) {
            if (c.wcIn < 0 && !locks.wc3) { c.wcIn = 330 + rnd()*260; return {at:'wc', t:15 + rnd()*8, hold:['wc3'], hide:1, errand:1}; }
            if (resting(c.kind)) return {at:c.kind === 'bake' ? 'sofa1' : 'sofa2', t:8, sit:1, errand:1};
            const key = c.kind === 'roast' ? 'raw' : 'flour';
            if (c.kind !== 'office' && stock[key] < 1) {
                if (locks.back || locks.hall || dock.on) return {at:c.kind === 'bake' ? 'island' : 'drum', t:4, errand:1};
                c.after = {at:key, t:5, carry:'k_sack', done:() => { stock[key] = CAP[key]; }}; return {at:'store', t:6, hold:['back','hall'], keepWhileWorking:1, errand:1, done:() => useStore(key, 5)};
            }
            if (c.wcIn < 0 && !locks.wc3) { c.wcIn = 330 + rnd()*260; return {at:'wc', t:15 + rnd()*8, hold:['wc3'], hide:1, errand:1}; }
            if (c.bagIn < 0 && c.kind === 'office' && !locks.back && !locks.wc3) { c.bagIn = 300 + rnd()*200; c.after = {at:'desk', t:25, carry:'k_box', sit:1, hold:['wc3'], errand:1}; return {at:'store', t:6, hold:['back','wc3'], keepWhileWorking:1, errand:1, done:() => useStore('box', 3)}; }
            // 麵包師傅去冷凍室拿奶油、莓果、冷凍麵糰
            if (c.bagIn < 0 && c.kind === 'bake' && !locks.wc3) { c.bagIn = 900 + rnd()*400; c.after = {at:'island', t:5, carry:'k_box', errand:1}; return {at:'closet', t:6, hold:['wc3'], stay:1, errand:1, done:() => useStore('cold', 3)}; }
            if (c.restIn < 0 && c.kind !== 'office') { c.restIn = 260 + rnd()*200; return {at:c.kind === 'bake' ? 'sofa1' : 'sofa2', t:35, sit:1, errand:1}; }
        }
        if (quick && c.kind !== 'office' && !c.i) { const key = c.kind === 'roast' ? 'raw' : 'flour'; if (stock[key] < 1) { stock[key] = CAP[key]; useStore(key, 5); } }
        if (quick && !busy && !c.i && resting(c.kind)) return {at:c.kind === 'bake' ? 'sofa1' : 'sofa2', t:8, sit:1, errand:1};
        if (c.kind === 'bake') return nextBake(c);
        if (!c.i && full(c.kind)) return {at:list[0].at, t:4, errand:1};
        for (let n = 0; n < list.length; n++) { const s = list[c.i]; if (!s.skip || !s.skip(c)) return s; c.i = (c.i + 1) % list.length; }
        return list[c.i = 0];
    }
    function begin(p, quick) {
        const c = p.chef; let s = choose(p, quick);
        if(c.kind==='bake' && !quick && s.hold?.includes('hall') && locks.hall && locks.hall!==p){c.after=s;s={at:'island',t:4,errand:1,run:u=>m.dough=u,done:()=>m.dough=0};}
        c.step = s; c.t = 0; c.put = {}; c.held = 0;
        c.spot = SPOT[value(s.at, c)]; c.carry = value(s.carry, c) || '';
        c.need = [...(s.hold || [])];
        // 進出烘豆室、去右邊豆架時，跟機器人錯開
        if (c.kind === 'roast' && (inRoast(c.node) !== inRoast(c.spot.n) || c.node[0] === 'E' && c.spot.n[0] !== 'E')) c.need.push('roast');
        if (inSofa(c.node) !== inSofa(c.spot.n)) c.need.push('sofa');      // 沙發那條道一次走一個人，坐下就放行
        c.going = false;
    }
    // 做這一步；回傳 true 表示做完
    function work(p, dt) {
        const c = p.chef, s = c.step; c.carry = '';
        if (s.wait && !s.wait()) return false;
        if (dock.on && c.kind === 'office' && !s.errand) c.t = 1e6;               // 送貨的到了，手邊的先放著
        c.t += dt; const u = Math.min(1, c.t/(s.t/pace)); s.run?.(u, c);
        if (u < 1) return false;
        const station=value(s.at,c), event = {worker:c.kind, product:c.kind==='bake'?s.product||(['decor','fridge','wrap','hall'].includes(station)?m.cartKind:station==='oven'?(m.oven||m.kind):station==='proof'&&(B.bread.stage==='proof1'||B.bread.stage==='proof2'||B.bread.stage==='proof2-load')?'bread':m.kind):'', station, t:c.t};
        event.time=simTime; event.load=s.load; trace.push(event); if (!opt?.traceAll) while (trace.length > 50) trace.shift(); const key = [event.worker,event.station,event.product].join(':'); traceStats[key] = (traceStats[key] || 0) + 1; c.lastSpot=c.spot;
        s.done?.(c); if (!s.hide && !s.stay && (s.keepWhileWorking || s.hold)) free(p); if (c.kind === 'bake') { if (c.bakePlan?.[c.bakeIndex] === s) c.bakeIndex++; } else if (!s.errand && LIST[c.kind][c.i] === s) c.i++;
        c.step = null; return true;
    }
    // 有在看三樓：真的走過去。move 是 crew.js 的走路、站定函式
    function live(p, dt, move, others) {
        const c = p.chef; c.wcIn -= dt*pace; c.restIn -= dt*pace; c.bagIn -= dt*pace;
        if (open === false && !c.path.length && (!move.coming() || c.arrived && c.step)) { free(p); if (p.hidden) { p.hidden = false; p.fade = 1; } p.carry = ''; move.idle(p, dt, undefined, 0); return; }      // 打烊了，等著一起下班
        if (!c.step) begin(p, open === false);
        if (!c.going) {
            if (!grab(c.need, p)) { move.idle(p, dt, undefined, 0); return; }
            c.going = true; c.path = c.node === c.spot.n && Math.hypot(p.x - c.spot.x, p.y - c.spot.y) < .02 ? [] : [...routeFrom(p, c.node, c.spot.n), c.spot];
            p.carry = c.carry; p.hidden = false; c.arrived = false;
        }
        if (c.path.length) {
            const q = c.path[0], d = Math.hypot(q.x - p.x, q.y - p.y) || 1, x = p.x + (q.x - p.x)/d*.12, y = p.y + (q.y - p.y)/d*.12;
            // 走廊會車：編號小的先走；已經貼著站定的人就一口氣走過去，不在旁邊停；同方向的排在後面跟
            let hold = false, passing = false; const limit = p.id === 7 ? 2.6 : p.id === 6 ? 1.6 : .6;
            for (const o of others) {
                if (o === p || o.hidden || o.away || o.floor !== 3 || o.inLift) continue;
                const near = Math.hypot(o.x - x, o.y - y), now = Math.hypot(o.x - p.x, o.y - p.y), same = o.walk > .3 && Math.cos(o.yaw - p.yaw) > .3;
                if (now > .42) hold ||= near < .62 && near < now && c.held < (same ? 6 : limit);
                else if (same) hold ||= o.id < p.id && c.held < 6;
                else passing = true;
            }
            if (hold && !passing) { c.held += dt; move.idle(p, dt, undefined, 0); return; }
            if (!move.walk(p, [q.x, q.y], dt)) return;
            // 後走道一次一個人：回到辦公區轉角，或走到倉庫那一側，才讓下一位進去；要去廁所、冷凍室的一路占到離開。
            if (locks.wc3===p && (c.spot.n[0]==='W' ? false : c.spot.n==='C2' ? q.n==='C2' : /^(H2|O0|O1)$/.test(q.n))) locks.wc3=null;
            if (locks.sofa===p && !inSofa(c.spot.n) && q.n==='O1') locks.sofa=null;
            c.path.shift(); if (q.n) c.node = q.n; c.held = 0;
            if (c.path.length) return;
        }
        if (open === false) { c.arrived = true; free(p); return; }
        if (!c.arrived) { c.arrived = true; free(p, c.step.keepWhileWorking ? undefined : c.step.hold); }
        const s = c.step;
        if (s.hide) { if (!p.hidden && (p.fade -= dt*3) <= 0) { p.fade = 1; p.hidden = true; } if (!p.hidden) { move.idle(p, dt, c.spot.yaw, 0); return; } }
        else { move.idle(p, dt, c.spot.yaw, s.sit || s.wait && !s.wait() ? 0 : 1); if (s.sit && p.walk === 0) p.sit = 1; }
        p.carry = '';
        if (work(p, dt) && s.hide) p.hidden = false;
    }
    // 沒在看三樓：不走路，流程照樣往前，每步加上走路的時間
    function away(p, dt) {
        const c = p.chef; if (c.step?.errand || c.after) { c.step = c.after = null; }
        if (c.kind === 'office') { if (dock.given) fillStore(); if ((c.bagIn -= dt*pace) < 0) { c.bagIn = 300 + rnd()*200; useStore('box', 3); } }
        if (c.kind === 'bake' && (c.bagIn -= dt*pace) < 0) { c.bagIn = 900 + rnd()*400; useStore('cold', 3); }
        if (!c.step) { begin(p, true); c.t = -4; if (c.spot) c.node = c.spot.n; }
        if (c.t < 0) { c.t = Math.min(0, c.t + dt); return; }
        work(p, dt);
    }
    // 切到三樓看的時候，每個人直接站在正在用的設備前
    function snap(p) {
        const c = p.chef; free(p); p.hidden = false; p.fade = 1; p.carry = ''; p.walk = p.sit = 0; if (c.kind === 'office' && dock.given) fillStore();
        if (!c.step || c.step.errand) { c.step = null; c.after = null; begin(p, true); }
        c.t = Math.max(0, c.t); c.node = c.spot.n; c.path = []; c.going = true; c.arrived = true; c.held = 0; p.x = c.spot.x; p.y = c.spot.y; p.yaw = c.spot.yaw;
        if (c.step.hold && !grab(c.step.hold, p)) { c.step = null; c.i = 0; c.going = false; }
    }
    // 下班：從現在的位置走回走廊
    function exit(p) {
        const c = p.chef, path = routeFrom(p, c.node, 'C0').map(q => [q.x, q.y]); sit(p, 'H1'); p.fade = 1; return path;
    }
    const enter = () => ['C0','SD','HX','H1'].map(n => [...N[n]]);

    let open = null;
    let simTime=0;
    function tick(dt, isOpen) {
        if (open !== isOpen) {
            open = isOpen; const beans = stock.beans; clean();
            if (isOpen) { Object.assign(stock, START); stock.beans = Math.max(START.beans, beans || 0); m.cartBread=24; m.cartCake=0; m.cart=24; for (const p of chefs) { free(p); Object.assign(p.chef, {i:0, step:null, after:null, put:{}, had:undefined, going:false, bakePlan:null, bakeIndex:0}); if(p.chef.kind==='roast')p.chef.roastBatches=0; } Object.assign(B,{bread:{stage:'proof1',timer:12},cake:{stage:'none',timer:0,cool:0},idleIndex:0,idleTimer:0,rackReady:false,proof1Logged:false,rest:false,restR:false}); }
            else Object.assign(stock, {bread:0, cakes:0, gifts:0});              // 麵包蛋糕收走，封好的豆子留在架上
        }
        if (m.oven) m.bake = Math.min(1, m.bake + dt*pace/20);
        simTime+=dt;
        if(B.bread.stage==='proof1'||B.bread.stage==='proof2') { B.bread.timer+=dt*pace; m.proof=Math.min(1,B.bread.timer/(B.bread.stage==='proof1'?40:30)); m.proofLight=1; if(B.bread.stage==='proof1'&&B.bread.timer>=40&&!B.proof1Logged){B.proof1Logged=true;trace.push({worker:'bake',station:'proof1-done',product:'bread',time:simTime});} }
        if(B.cake.stage==='cooling') B.cake.cool+=dt*pace;
        if(B.bread.stage==='cooling') B.bread.timer+=dt*pace;
    }
    clean(); Object.assign(stock, START);
    const take = (key, n) => { n = Math.min(n, stock[key]); stock[key] -= n; taken[key] += n; return n; };
    return {store, dock, STORE, fillStore, wants:() => open === true && !dock.ordered && Object.values(store).some(n => n <= (dock.late ? LOW*2 : LOW)), short:() => ['flour','raw','box','cold'].filter(n => store[n] < STORE - 6).sort((a, b) => store[a] - store[b]),
        stock, made, taken, trace, traceStats, m, B, CAP, locks, grab, free, take, hire, home, live, away, snap, exit, enter, tick, sit, SPOT, N, links, busy:() => !!locks.wc3 && !!chefs.find(p => p.hidden || locks.wc3 === p && p.y < 3.6)};
};

/* 三樓會變的東西。架上的貨用固定的位置、只改要畫幾個；會動的零件只在看三樓時更新。 */
window.Kitchen105View = function (T, k, K) {
    'use strict';
    const Y = 10.2, goods = window.Goods105(k), b = k.builder('三樓存貨'), root = new T.Group(); root.name = '三樓製程'; b.group.name = '三樓存貨'; root.add(b.group);
    const seq = (n, f) => Array.from({length:n}, (_, i) => f(i)), sets = [];
    function row(id, spots, scale = 1) {
        const from = b.group.children.length; b.many(id, goods[id], spots.map(([x, y, z, a = 0]) => [x - 8, Y + y, z - 8, a, scale]));
        const list = b.group.children.slice(from), s = {list, n:-1, set(n) { n = Math.max(0, Math.min(spots.length, n)); if (n !== s.n) { s.n = n; for (const o of list) { o.count = n; o.visible = n > 0; } } }};
        for (const o of list) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; } sets.push(s); return s;
    }
    // 兩款以上輪流擺：第 i 個用第 i%款數 種
    function mix(ids, spots, scale) { const s = ids.map((id, v) => row(id, spots.filter((q, i) => i % ids.length === v), scale)); return n => s.forEach((o, v) => o.set(Math.ceil((n - v)/ids.length))); }
    const Q = Math.PI/2, S = K.stock, m = K.m;
    /* 走廊四種櫃子（擁有者 2026-12-31）：咖啡豆、麵包、禮盒各一個，加上右邊的蛋糕冷藏櫃 */
    const beanRow = mix(['豆袋0','豆袋1'], seq(40, i => { const q = i % 10; return [7.115 + (q % 5 - 2)*.156, [1.6,1.16,.72,.28][i/10 | 0], q < 5 ? 6.0 : 5.8]; })), beans = n => beanRow(Math.ceil(n*40/56));
    const resting = mix(['豆袋0','豆袋1'], seq(28, i => [9.78, [1.12,.7][i/14 | 0], (i % 14 < 7 ? 8.79 : 10.69 - 7*.22) + (i % 14)*.22, -Q]));      // 烘豆室裡：剛烘好、還在放的豆子
    const bread = mix(['麵包-可頌','麵包-紅豆','麵包-貝果'], seq(75, i => { const l = i/15 | 0, q = i % 15; return [7.985 + (q % 5 - 2)*.15, [1.72,1.36,1,.64,.28][l] + .012, 6.03 - (q/5 | 0)*.15]; }), .8);
    const gifts = mix(['禮盒0','禮盒1'], seq(16, i => [8.855 + (i % 2 ? .19 : -.19), [1.52,1.1,.68,.26][i/4 | 0] + (i % 4 > 1 ? .138 : 0), 5.93]), .88);
    const cakes = mix(['蛋糕0','蛋糕10','蛋糕5'], seq(36, i => [11.0 + (i % 6)*.32, [1.42,.98,.54][i/12 | 0], i % 12 < 6 ? 6.07 : 5.82]), .95);
    const bags = mix(['豆袋0','豆袋1'], seq(12, i => [7.62 + (i % 4)*.19, .9, 9.98 + (i/4 | 0)*.12, 0]));
    const cartBread = mix(['麵包-可頌','麵包-紅豆'], seq(20, i => [10.66 + (i % 2)*.28, .167 + (9 - (i/4 | 0))*.165, 13.175 + (i % 4 < 2 ? -.12 : .12)]), .8);
    const cartCake = mix(['蛋糕10','蛋糕5'], seq(20, i => [10.66 + (i % 2)*.28, .167 + (4 - (i/4 | 0))*.165, 13.175 + (i % 4 < 2 ? -.12 : .12)]), .8);
    // 倉庫和儲藏間的架子：每種二十格，從上面開始拿
    const depot = window.Stores105(k), shelf = (id, spots, size) => { const n = '倉庫-' + id; goods[n] = depot[id]; return row(n, spots, size); }, wide = x => seq(20, i => [x + (i % 4)*.34, .2 + (i/4 | 0)*.38, .66]);
    const hoard = {raw:shelf('raw', seq(20, i => [11.475, [.2,.65,1.1,1.55][i/5 | 0], .76 + (i % 5)*.46, Q])), flour:shelf('flour', wide(11.92), .86), box:shelf('box', seq(20, i => [12.97, [1.72,1.34,.96,.58,.2][i/4 | 0], 1.2 + (i % 4)*.42, -Q]), .86)};
    /* 冷凍室（原本的儲藏間）：成品在上、生的在下，都離地、不貼滿牆。上到下：蛋糕胚、莓果和果泥、奶油、冷凍麵糰（Gemini 查的擺法） */
    const lid = (c, m, w = .3, h = .13, d = .3) => { c.round('white',0,0,0,w,h*.35,d,.03); c.round(m,0,h*.35,0,w - .02,h*.5,d - .02,.03); c.round('glass',0,h*.35,0,w,h*.65,d,.03); };
    Object.assign(goods, {
        '冷凍-蛋糕胚': c => { c.round('white',0,0,0,.31,.02,.31,.03); for (const y of [0,1,2]) { c.cyl('bread',0,.02 + y*.045,0,.13,.036,.13,20); c.cyl('cream',0,.056 + y*.045,0,.128,.009,.128,20); } },
        '冷凍-莓果': c => lid(c,'red'), '冷凍-果泥': c => lid(c,'pink'),
        '冷凍-奶油': c => { for (const x of [-.08,.08]) for (const y of [0,.075]) { c.box('cream',x,y,0,.145,.065,.25); c.box('white',x,y,0,.147,.066,.12); } },
        '冷凍-麵糰': c => { c.box('steel',0,0,0,.33,.015,.33); for (const x of [-.1,0,.1]) for (const z of [-.1,0,.1]) c.geo('cream', new T.SphereGeometry(.044, 10, 7).scale(1,.8,1).translate(x,.045,z)); }
    });
    const FROZEN = ['冷凍-蛋糕胚','冷凍-莓果','冷凍-果泥','冷凍-奶油','冷凍-麵糰'], FY = [1.72,1.34,.96,.58,.2];
    // 後面那排照庫存畫，拿走就少；側邊那排是固定的
    const frozen = FROZEN.map((id, l) => row(id, seq(4, i => [9.82 + i*.34, FY[l], .66]), .92));
    hoard.cold = {set:n => frozen.forEach((s, l) => s.set(Math.max(0, Math.min(4, Math.ceil((n - l)/5)))))};
    FROZEN.forEach((id, l) => row(id, seq(4, i => [10.84, FY[l], 1.16 + i*.37, Q]), .92).set(4));
    // 下班後的收納箱：一般的放倉庫中間、要冰的放冷凍室，三個疊一落，靠架子排整齊、門口留通道
    Object.assign(goods, {
        '收納箱': c => { c.round('white',0,.0,0,.42,.27,.36,.035); c.round('dark',0,.27,0,.44,.03,.38,.035); c.box('grey',0,.10,.181,.14,.09,.004); for (const s of [-1,1]) c.box('dark',s*.212,.19,0,.006,.03,.12); },
        '保冷箱': c => { c.round('white',0,.0,0,.38,.27,.34,.05); c.round('lightCyan',0,.258,0,.386,.012,.346,.05); c.round('white',0,.27,0,.4,.05,.36,.05); }
    });
    const stack = (xs, z, h) => xs.flatMap(x => z.flatMap(q => seq(3, l => [x, l*h, q]))).sort((a, b) => a[1] - b[1]);
    const crates = row('收納箱', stack([12.0,12.48], [1.22,1.62], .302)), icebox = row('保冷箱', stack([9.92,10.36], [1.3], .322));
    // 新加的架子、冷氣、溫度牌
    { const f = k.builder('三樓新架子'), X = x => x - 8, box = (m,x,z,w,d,h,y) => f.box(m,X(x),Y + y,X(z),w,h,d);
        for (const [x, z, w, d, ys] of [[12.98,1.85,.34,1.76,FY],[10.84,1.72,.36,1.52,FY]]) { for (const i of [-1,1]) for (const j of [-1,1]) box('steel',x + i*(w/2 - .02),z + j*(d/2 - .02),.034,.034,2,0); for (const y of ys) box('white',x,z,w,d,.035,y - .035); }
        box('white',10.33,.68,1.1,.42,.34,2.42); box('dark',10.33,.9,1.0,.012,.26,2.46); for (let i = 0; i < 6; i++) box('steel',10.33,.912,1.0,.012,.012,2.48 + i*.044);
        box('lightCyan',10.33,.897,1.1,.012,.012,2.405);
        const W = .83, D = .49, Z = 5.875;
        // 咖啡豆：黑框架，四層
        for (const i of [-1,1]) for (const j of [-1,1]) box('black',7.115 + i*(W/2 - .02),Z + j*(D/2 - .02),.035,.035,2.0,0);
        for (const y of [.28,.72,1.16,1.6]) { box('dark',7.115,Z,W,D,.035,y - .035); box('steel',7.115,Z + D/2 - .012,W - .07,.012,.03,y + .03); }
        // 麵包：白框、兩側和背後透明，五層細網盤
        for (const i of [-1,1]) { for (const j of [-1,1]) box('white',7.985 + i*(W/2 - .02),Z + j*(D/2 - .02),.035,.035,2.0,0); box('glass',7.985 + i*(W/2 - .02),Z,.01,D - .07,1.72,.22); }
        for (const y of [.28,.64,1,1.36,1.72]) { box('steel',7.985,Z,W - .04,D,.016,y - .016); box('white',7.985,Z + D/2 - .01,W - .04,.02,.045,y - .02); }
        // 禮盒：白色整座櫃，上下四格、中間一道隔板，下面是抽屜底座
        for (const i of [-1,0,1]) box('white',8.855 + i*(W/2 - .015),Z,.03,D,1.76,.22);
        box('white',8.855,Z - D/2 + .01,W,.02,1.78,.2); box('white',8.855,Z,W,D,.14,.08); box('dark',8.855,Z,W - .06,D - .06,.08,0); box('white',8.855,Z,W,D,.035,1.965); for (const y of [.26,.68,1.1,1.52]) box('white',8.855,Z,W,D,.03,y - .03);
        // 每個櫃子頂上一塊名牌底板
        for (const x of [7.115,7.985,8.855]) box('black',x,Z + D/2 - .03,W,.03,.15,2.0);
        f.group.traverse(o => { o.castShadow = false; }); root.add(f.done()); }
    if (typeof document !== 'undefined') for (const [t, x, y, z] of [['咖啡豆',7.115,2.075,6.107],['麵包',7.985,2.075,6.107],['禮盒',8.855,2.075,6.107],['蛋糕',11.77,1.985,6.24]]) {
        const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); g.fillStyle = '#111416'; g.fillRect(0,0,384,72); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 50px "LINE Seed TW","Noto Sans TC",sans-serif'; g.fillText(t,192,38);
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const o = new T.Mesh(new T.PlaneGeometry(.72,.135), new T.MeshBasicMaterial({map})); o.name = '櫃子名牌'; o.position.set(x - 8, Y + y, z - 8); root.add(o); }
    // 冷凍室門牌：跟旁邊廁所的門牌同一個高度、同一個大小、同一種黑底，貼在門的正上方（擁有者 2026-12-31：「這牌子在這邊是不是怪怪的」）
    if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = 784; c.height = 208; const g = c.getContext('2d'); g.fillStyle = '#111316'; g.fillRect(0,0,784,208); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round';
        for (let i = 0; i < 6; i++) { g.save(); g.translate(104,104); g.rotate(i*Math.PI/3); g.beginPath(); g.moveTo(0,0); g.lineTo(0,-66); g.moveTo(-18,-60); g.lineTo(0,-42); g.lineTo(18,-60); g.stroke(); g.restore(); }
        g.textBaseline = 'middle'; g.font = '700 88px "LINE Seed TW","Noto Sans TC",sans-serif'; g.fillText('冷凍室',212,108); g.font = '600 76px "League Spartan","LINE Seed TW",sans-serif'; g.fillText('−18°C',520,112);
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const o = new T.Mesh(new T.BoxGeometry(.98,.26,.025), [1,1,1,1,0,1].map(i => i ? k.mat.black : new T.MeshBasicMaterial({map}))); o.name = '冷凍室門牌'; o.position.set(10.25 - 8, Y + 2.49, 3.365 - 8); root.add(o); }
    const boxes = mix(['禮盒0','禮盒1'], seq(6, i => [10.72 + (i % 2)*.02, .9, 8.16 + i*.3, Q]));

    /* ---- 會動的零件 ---- */
    const M = (name, color, more) => { const q = new T.MeshStandardMaterial({color, roughness:.7, ...more}); q.name = name; return q; };
    const mesh = (g, mat, x, y, z) => { const o = new T.Mesh(g, mat); o.position.set(x - 8, Y + y, z - 8); root.add(o); return o; };
    const RAW = new T.Color(0xa7ad83), BROWN = new T.Color(0x4a2f20);
    const rawMat = M('生豆', RAW), hot = M('爐裡的豆子', RAW), brown = M('熟豆', BROWN), dough = M('麵糰', 0xf3e3c0), flour = M('麵粉', 0xfbf7ee), glow = M('爐火', 0x20130c, {emissive:0xff7a1c, emissiveIntensity:0}), sight = M('烘豆窗', 0x1a1512, {emissive:0xff6a1a, emissiveIntensity:0});
    const smoke = M('煙', 0xffffff, {transparent:true, opacity:.26, depthWrite:false, emissive:0xffffff, emissiveIntensity:.12});
    const disc = r => new T.CylinderGeometry(r, r, .02, 24), bean = new T.IcosahedronGeometry(1, 0), O = new T.Object3D();
    const many = (mat, n, g = bean) => { const o = new T.InstancedMesh(g, mat, n); o.frustumCulled = false; o.count = 0; root.add(o); return o; };
    const place = (o, i, x, y, z, a, sx, sy, sz) => { O.position.set(x - 8, Y + y, z - 8); O.rotation.set(a, a*1.7, a*.6); O.scale.set(sx, sy ?? sx, sz ?? sx); O.updateMatrix(); o.setMatrixAt(i, O.matrix); };
    const rand = seq(260, i => { const v = Math.sin(i*127.1 + 3)*43758.5453; return v - Math.floor(v); });
    const tubs = [8.32, 9.03].map(z => mesh(disc(.285), rawMat, 5.9, .8, z));
    const sorter = many(rawMat, 72), bad = many(brown, 9), drum = many(hot, 54);
    const window1 = mesh(new T.CircleGeometry(.165, 28), sight, 7.6, 1.05, 12.226), hop = mesh(disc(.33), hot, 7.85, 1.87, 11.83);
    const rim = mesh(new T.TorusGeometry(.172, .017, 8, 28), k.mat.steel, 7.6, 1.05, 12.23); rim.name = '烘豆窗框';
    // 散熱盤整盤一起轉，不必每顆重算
    const tray = new T.Group(); tray.position.set(-.15, Y + .755, 4.45); root.add(tray);
    const bed = new T.Mesh(disc(.375), brown), loose = new T.InstancedMesh(bean, brown, 90); tray.add(bed, loose);
    for (let i = 0; i < 90; i++) { const a = i*2.4, r = .36*Math.sqrt((i + .5)/90); O.position.set(r*Math.cos(a), .014, r*Math.sin(a)); O.rotation.set(rand[i]*3, rand[i + 90]*6, 0); O.scale.set(.021, .014, .014); O.updateMatrix(); loose.setMatrixAt(i, O.matrix); }
    const arm = mesh(new T.BoxGeometry(.7, .035, .035), k.mat.steel, 7.85, .80, 12.45); arm.name = '攪拌臂';
    const puffs = many(smoke, 26, new T.IcosahedronGeometry(1, 2));
    const pile = mesh(new T.ConeGeometry(.13, .11, 20), flour, 15.1, 1.08, 9.275);
    const hook = new T.Group(); hook.position.set(14.99 - 8, Y + .72, 10.15 - 8); root.add(hook);
    const spiral = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(seq(15, i => new T.Vector3(.10*Math.cos(i*.9)*(i > 11 ? .3 : 1), .02 + i*.034, .10*Math.sin(i*.9)*(i > 11 ? .3 : 1)))), 42, .017, 7), k.mat.steel); hook.add(spiral);
    const lump = new T.Mesh(new T.SphereGeometry(.2, 18, 12), dough); lump.position.set(.02, .06, 0); lump.scale.y = .5; hook.add(lump);
    const slab = mesh(new T.SphereGeometry(.2, 20, 12), dough, 12.85, .93, 9.62), balls = many(dough, 12, new T.SphereGeometry(.075, 12, 8));
    const flame = seq(4, i => mesh(new T.BoxGeometry(.012, .2, 1.13), glow, 14.474, .23 + .41*i + .155, 12.55)), risen = many(k.mat.bread, 8, new T.SphereGeometry(.062, 10, 7));
    // New kitchen effects share three instanced draw batches.
    const proofBalls = many(dough, 12, new T.SphereGeometry(.075, 10, 8));
    const turntable = many(k.mat.steel, 2, new T.CylinderGeometry(.28, .28, .025, 20));
    const turnCake = many(dough, 1, new T.CylinderGeometry(.16, .16, .11, 18));
    const fluids = many(M('水流', 0xd6e8ee, {transparent:true, opacity:.7}), 12, new T.SphereGeometry(.02, 8, 6));
    const counter = new T.Group(); counter.name='一樓咖啡流與蒸氣';
    // 一樓義式機：左右兩道咖啡流（杯子上方）和右側蒸氣管，只在做飲料時畫
    const wet = (name, color, opacity, n, r) => { const o = new T.InstancedMesh(new T.SphereGeometry(r, 8, 6), M(name, color, {transparent:true, opacity, depthWrite:false}), n); o.frustumCulled = false; o.count = 0; counter.add(o); return o; };
    const stream = wet('咖啡流', 0x4a2a18, .95, 12, .006), vapour = wet('蒸氣', 0xffffff, .3, 8, .05);
    const put1 = (o, i, x, y, z, s, tall = 1) => { O.position.set(x - 8, y, z - 8); O.rotation.set(0, 0, 0); O.scale.set(s, s*tall, s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); };
    /* 一樓後檯的用品，順序照 inside.js 的 k.backbar（擁有者 2027-01-01 同意的設計圖）；咖啡豆和茶葉的透明管在 menu.js */
    { const f = k.builder('一樓後櫃用品'), H = .9;
        const cyl = (m, x, y, z, r, h, r2) => f.cyl(m, x - 8, y, z - 8, r, h, r2, 18), box = (m, x, y, z, w, h, d) => f.box(m, x - 8, y, z - 8, w, h, d), round = (m, x, y, z, w, h, d, r) => f.round(m, x - 8, y, z - 8, w, h, d, r);
        const tube = (m, pts, r) => f.tube(m, pts.map(([x, y, z]) => [x - 8, y, z - 8]), r, true);
        // 1 成品交接：黑托盤上三杯做好的外帶杯
        round('black', 4.65, H, 6.03, .46, .014, .3, .03); for (const x of [4.52,4.65,4.78]) { cyl('white', x, H + .014, 6.03, .031, .115, .043); cyl('black', x, H + .129, 6.03, .046, .012, .043); }
        // 2 封杯加蓋：杯蓋在後面，封口機在前
        round('steel', 5.275, H, 5.95, .34, .04, .42, .03); box('steel', 5.275, H + .04, 5.8, .3, .42, .1); round('steel', 5.275, H + .33, 5.95, .34, .15, .42, .03); box('lightCyan', 5.275, H + .43, 6.163, .16, .012, .006); cyl('black', 5.275, H + .04, 6.03, .07, .03); cyl('black', 5.275, H + .29, 6.03, .055, .04); cyl('white', 5.275, H + .07, 6.03, .031, .115, .043);
        // 3 義式機頂上溫杯：一層白杯，不疊
        for (let i = 0; i < 5; i++) for (const z of [5.88,6.0]) cyl('white', 5.805 + i*.11, 1.468, z, .026, .055, .04);
        // 4 磨豆旁的壓粉墊、壓粉器和敲渣盒
        round('black', 6.93, H, 6.1, .17, .014, .22, .012); cyl('steel', 6.93, H + .014, 6.1, .029, .024); cyl('black', 6.93, H + .038, 6.1, .013, .05, .02); round('black', 6.93, H, 5.82, .17, .1, .17, .02); box('dark', 6.93, H + .1, 5.82, .14, .003, .14);
        // 5 沖杯槽旁兩個拉花鋼杯
        for (const [x, z, s] of [[7.115,6.05,1],[7.115,5.9,.85]]) { cyl('steel', x, H, z, .044*s, .11*s, .036*s); cyl('dark', x, H + .11*s, z, .032*s, .001, .032*s); }
        // 6 冰槽：碎冰和冰鏟
        for (let i = 0; i < 48; i++) { const u = (i*.618) % 1, v = (i*.377) % 1; f.box('frost', 7.765 + u*.42 - 8, H - .075 + (i % 3)*.02, 5.82 + v*.32 - 8, .042, .036, .042, i*1.7); }
        box('steel', 7.975, H - .03, 5.99, .09, .012, .12); tube('steel', [[7.975, H - .02, 6.04],[8.0, H + .05, 6.14]], .009);
        // 7 調茶：糖漿五瓶、量杯、雪克杯
        round('black', 8.55, H, 5.88, .44, .012, .13, .02); ['coffee','bread','cream','red','green'].forEach((m, i) => { const x = 8.382 + i*.084; cyl(m, x, H + .012, 5.88, .032, .18, .032); cyl('white', x, H + .192, 5.88, .032, .03, .013); cyl('black', x, H + .222, 5.88, .011, .045, .011); box('black', x, H + .262, 5.897, .018, .011, .055); });
        cyl('glass', 8.9, H, 5.9, .04, .12, .046); cyl('steel', 8.9, H, 6.08, .036, .17, .044); cyl('steel', 8.9, H + .17, 6.08, .044, .035, .026);
        round('black', 8.55, H, 6.15, .34, .01, .16, .02); for (const x of [8.47,8.62]) { cyl('glass', x, H + .01, 6.15, .032, .13, .042); }
        // 8 泡茶機：出茶口下方一壺茶；旁邊兩桶熱水在細緻模型裡
        round('steel', 9.245, H, 5.93, .28, .5, .36, .03); box('black', 9.245, H + .37, 6.112, .2, .08, .006); box('dark', 9.245, H + .03, 6.112, .2, .28, .006); cyl('black', 9.245, H + .28, 6.15, .02, .05); round('black', 9.245, H, 6.19, .22, .02, .16, .02); cyl('glass', 9.245, H + .02, 6.19, .062, .15, .05); cyl('red', 9.245, H + .024, 6.19, .057, .09, .052); cyl('black', 9.245, H + .17, 6.19, .053, .014, .05);
        // 9 清洗槽旁的瀝水墊；10 洗手乳和擦手紙；11 髒杯回收
        for (let i = 0; i < 5; i++) box('dark', 9.99, H + .001, 5.86 + i*.07, .1, .004, .012);
        cyl('white', 11.17, H, 5.74, .03, .11, .028); cyl('black', 11.17, H + .11, 5.74, .012, .03, .008); box('black', 11.17, H + .14, 5.752, .016, .01, .04);
        round('white', 10.8, H, 5.74, .09, .1, .16, .015); box('cream', 10.8, H + .1, 5.74, .008, .035, .11);
        round('black', 11.425, H, 6.0, .28, .02, .3, .03); round('dark', 11.425, H + .02, 6.0, .2, .002, .22, .02);
        const g = f.done(); g.name = '一樓後櫃用品'; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); counter.add(g); }
    const fx = root.children.filter(o => o !== b.group), show = (o, on) => { if (o.visible !== on) o.visible = on; };
    let clock = 0;
    function counts() {
        // 下班：一櫃一櫃收，收到的東西變成倉庫的收納箱；存貨數字不變，開店再擺回來
        const p = K.packed || 0, left = (n, i) => Math.ceil(n*(1 - Math.max(0, Math.min(1, p*5 - i))));
        resting(left(28, 0)); beans(left(S.beans, 1)); bread(left(S.bread, 2)); gifts(left(S.gifts, 3)); cakes(left(S.cakes, 4));
        bags(left(m.bags, 0)); boxes(left(m.boxes, 3)); cartBread(left(m.cartBread, 2)); cartCake(left(m.cartCake, 4));
        crates.set(Math.floor(p*12.001)); icebox.set(Math.floor(Math.max(0, p*5 - 4)*6.001));
        for (const key in hoard) hoard[key].set(K.store[key]);
        tubs.forEach((o, i) => { const u = Math.max(0, Math.min(1, S.raw/4*(1 - Math.min(1, p*5)) - i)); show(o, u > 0); o.position.y = Y + .36 + .44*u; });
    }
    function update(dt, floor) {
        root.visible = floor === 3;
        stream.count = m.coffee > 0 ? 12 : 0; vapour.count = m.steam > 0 ? 8 : 0;
        if (stream.count) { for (let i = 0; i < 12; i++) put1(stream, i, 6.025 + (i % 2 ? .18 : -.18), 1.18 - ((i >> 1)/6 + clock*1.2) % 1*.10, 6.115, 1, 2.2); stream.instanceMatrix.needsUpdate = true; }
        if (vapour.count) { for (let i = 0; i < 8; i++) { const u = (i/8 + clock*.7) % 1; put1(vapour, i, 6.415 + .03*Math.sin(clock*3 + i), 1.12 + .4*u, 6.2, .4 + u); } vapour.instanceMatrix.needsUpdate = true; }
        if (!root.visible) {clock+=dt;return;}
        clock += dt; counts();
        // 挑豆機：豆子排隊往前滾，壞豆被吹到旁邊
        const on = m.sort > 0 && m.sort < 1; sorter.count = on ? 72 : 0; bad.count = on ? 9 : 0;
        if (on) {
            for (let i = 0; i < 72; i++) { const u = (i/72 + clock*.16) % 1; place(sorter, i, 5.72 + rand[i]*.36, 1.066 + .012*Math.abs(Math.sin(clock*9 + i)), 9.72 + u*1.0, clock*3 + i, .024, .016, .016); }
            for (let i = 0; i < 9; i++) { const u = (i/9 + clock*.16) % 1, v = Math.max(0, u - .55)*2.2; place(bad, i, 5.8 + rand[i + 80]*.2 + v*.35, 1.07 + Math.sin(Math.min(1, v)*Math.PI)*.12, 9.72 + Math.min(u, .62)*1.0, clock*4 + i, .024, .017, .017); }
            sorter.instanceMatrix.needsUpdate = bad.instanceMatrix.needsUpdate = true;
        }
        // 烘豆機：入料斗變少、窗裡的豆子翻滾，顏色由綠轉棕，爐火亮
        show(hop, m.hopper > .02); hop.position.y = Y + 1.56 + .31*m.hopper; const s = .52 + .48*m.hopper; hop.scale.set(s, 1, s);
        const roasting = m.roasting > 0; if (m.hopper > 0 || m.roast > 0 || m.cool > 0) hot.color.copy(RAW).lerp(BROWN, Math.min(1, Math.max(m.roast,m.cool)*1.25));
        sight.emissiveIntensity = roasting || m.warm ? .28 + .07*Math.sin(clock*7) : 0; drum.count = roasting ? 54 : 0;
        if (roasting) {
            for (let i = 0; i < 54; i++) { const r = .15*Math.sqrt(rand[i]), a = clock*(2.6 + rand[i + 60]) + i*2.4, x = r*Math.cos(a), y = r*Math.sin(a); place(drum, i, 7.6 + x, 1.05 + (y > .03 ? .03 - (y - .03)*.5 : y) + x*.35*(y < 0 ? 1 : .3), 12.236, a, .021, .015, .010); }
            drum.instanceMatrix.needsUpdate = true;
        }
        show(tray, m.cool > 0); if (m.cool > 0) { tray.rotation.y = clock*1.1; arm.rotation.y = -clock*1.1; }
        // 煙：烘豆時從煙管頂冒出來；散熱時豆子冒熱氣
        let n = 0; const strong = roasting ? Math.min(1, m.roast*4) : 0;
        if (strong) for (let i = 0; i < 16; i++, n++) { const u = (i/16 + clock*.17) % 1, z = (.09 + .30*u)*strong*Math.min(1, (1 - u)*3.2); place(puffs, n, 5.85 + .10*Math.sin(i*2.1 + clock*.7)*u + .5*u*u, 4.36 + 1.9*u, 13.775 + .14*Math.cos(i*1.7 + clock*.6)*u, i, z, z*.86, z); }
        if (m.cool > 0) for (let i = 0; i < 10; i++, n++) { const u = (i/10 + clock*.3) % 1, z = (.03 + .07*u)*(1 - u)*2*(1 - m.cool*.7); place(puffs, n, 7.85 + (rand[i] - .5)*.5, .8 + .75*u, 12.45 + (rand[i + 30] - .5)*.5, i, z); }
        puffs.count = n; if (n) puffs.instanceMatrix.needsUpdate = true;
        // 秤粉、攪拌、分割、烤箱
        show(pile, m.weigh > 0); const w = Math.max(.05, m.weigh); pile.scale.set(.5 + .5*w, w, .5 + .5*w); pile.position.y = Y + 1.026 + .055*w;
        show(lump, m.mix > 0); if (m.mix > 0) { hook.rotation.y = clock*7; const q = .7 + .4*m.mix + .05*Math.sin(clock*9); lump.scale.set(q, q*.5, q*.92); }
        show(slab, m.dough > 0 && m.dough < 1); const cut = 1 - m.dough; slab.scale.set(.25 + .9*cut, .12 + .3*cut, .3 + .9*cut);
        balls.count = m.dough > 0 ? Math.min(12, Math.floor(m.dough*12.01)) : 0;
        for (let i = 0; i < balls.count; i++) place(balls, i, 12.69 + (i % 2)*.32, .945, 9.98 + (i/2 | 0)*.15, 0, 1, .72, 1); if (balls.count) balls.instanceMatrix.needsUpdate = true;
        const fire = m.oven ? 1 : 0; glow.emissiveIntensity += (fire*(.55 + .06*Math.sin(clock*3)) - glow.emissiveIntensity)*Math.min(1, dt*3); for (const f of flame) show(f, glow.emissiveIntensity > .02);
        risen.count = fire*8; if (fire) { const z = .62 + .45*m.bake; for (let i = 0; i < 8; i++) place(risen, i, 14.462, .23 + .41*(1 + (i/4 | 0)) + .10, 12.2 + (i % 4)*.23, 0, .18, z, z); risen.instanceMatrix.needsUpdate = true; }
        proofBalls.count = m.proofLight ? 12 : 0; if (proofBalls.count) { const g=.5+.45*m.proof; for(let i=0;i<12;i++) place(proofBalls,i,14.619,.43+(i/3|0)*.22+.075*.75*g,11.025+(i%3-1)*.135,0,.12,.75*g,.85*g); proofBalls.instanceMatrix.needsUpdate=true; }
        turntable.count = m.frosting ? 2 : 0; turnCake.count=m.frosting?1:0; if(turntable.count){ place(turntable,0,12.85,.93,11.02,clock*1.7,1,1,1); place(turntable,1,12.85,1.02,11.02,clock*1.7,.58,.75,.58); turntable.instanceMatrix.needsUpdate=true; place(turnCake,0,12.85,1.10,11.02,clock*1.7,1,1,1);turnCake.instanceMatrix.needsUpdate=true; }
        fluids.count = m.sinkR || m.handWash ? 12 : 0; if(fluids.count){ for(let i=0;i<12;i++){ const hand=i<6&&m.handWash, u=(i%6)/6, x=hand?10.8:9.925, z=hand?10.3:8.225, yy=hand?1.17-.24*u:.98-.2*u; place(fluids,i,x+.025*Math.sin(clock*7+i),yy,z+.018*Math.cos(i),0,.5,.55,.5); } fluids.instanceMatrix.needsUpdate=true; }
    }
    counts(); for (const o of fx) o.castShadow = false;
    return {root, counter, update};
};
