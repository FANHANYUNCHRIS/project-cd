/* 三樓：烘豆、麵包蛋糕、員工休息／上廁所／去倉庫、機器人取貨。
   每一步都要員工走到那台設備前才會開始；架上的貨是真的數量，機器人拿走就變少。
   流程接線由 GPT 起頭，Claude 重寫並補完動作與畫面（2026-12-30）。座標是平面圖公尺，0,0 在左後角。 */
window.Kitchen105 = function (opt) {
    'use strict';
    const Q = Math.PI/2, PI = Math.PI, pace = opt?.pace || 1, rnd = opt?.rnd || Math.random;
    const CAP = {beans:56, bread:72, cakes:36, gifts:16, raw:8, flour:4};
    const START = {beans:40, bread:54, cakes:28, gifts:12, raw:5, flour:2};
    const stock = {}, made = {beans:0, bread:0, cakes:0, gifts:0}, taken = {beans:0, bread:0, cakes:0, gifts:0}, trace = [], traceStats = Object.create(null);
    const m = {};                                               // 設備現在的樣子，畫面照這個畫
    const clean = () => Object.assign(m, {sort:0, hopper:0, roast:0, warm:0, sample:0, cool:0, chaff:0, sinkR:0, bags:0, weigh:0, mix:0, dough:0, proof:0, proofLight:0, turn:0, frosting:0, handWash:0, steam:0, coffee:0, oven:'', bake:0, cart:0, cartKind:'bread', boxes:0, kind:'bread'});

    /* ---- 走道：節點和連線都避開家具，任何地方都找得到路去電梯 ---- */
    const N = {
        H1:[12.6,7.25], H4:[12,7.25], H3:[8.65,7.25], H2:[6.9,7.25], OF:[5.2,6.9], HX:[13.6,6.9], SD:[14.15,5.9], C0:[14.15,4.6], C1:[14.15,4.1], C2:[12.22,4],
        O1:[4.5,8.2], O0:[3.4,7.6], D:[2.5,8.05], O2:[4.5,10.3], O3:[2.3,10.4], O4:[2.3,12.08], S1:[3.35,12.08], S2:[4.05,12.08], OW:[3.45,6.4], W1:[3.45,4], W2:[10.25,4],
        R1:[6.8,8.42], R2:[6.8,9.5], R3:[6.8,10.2], R4:[6.8,11.83], R5:[6.8,13.25], E1:[9.05,8.28], E2:[9.05,9.45],
        B1:[12.6,8.42], B2:[11.78,8.42], B3:[13.9,8.42], B4:[13.9,9.275], B5:[13.9,10.15], B6:[13.9,12.1], B7:[11.78,12.1]
    };
    const links = {}, link = (...chain) => { for (let i = 1; i < chain.length; i++) { const [a, b] = [chain[i-1], chain[i]]; (links[a] ||= []).push(b); (links[b] ||= []).push(a); } };
    link('OF','H2','H3','H4','H1','HX','SD','C0','C1','C2'); link('OF','O1','O2','O3','O4','S1','S2'); link('OF','OW','W1','W2'); link('O1','O0','D'); link('O0','OW');
    link('H2','R1','R2','R3','R4','R5'); link('R1','E1','E2'); link('H1','B1','B2','B7','B6','B5','B4','B3','B1');
    const gap = (a, b) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]);
    function route(from, to) {
        const far = {[from]:0}, back = {}, open = new Set([from]);
        while (open.size) {
            let at = null; for (const n of open) if (at === null || far[n] < far[at]) at = n;
            if (at === to) break; open.delete(at);
            for (const n of links[at]) { const d = far[at] + gap(at, n); if (far[n] === undefined || d < far[n]) { far[n] = d; back[n] = at; open.add(n); } }
        }
        const list = [to]; while (back[list[0]] && list[0] !== from) list.unshift(back[list[0]]);
        return list.map(n => ({x:N[n][0], y:N[n][1], n}));
    }
    const spot = (n, x, y, yaw) => ({n, x, y, yaw});
    const SPOT = {
        raw:spot('R1',6.5,8.7,-Q), sort:spot('R3',6.5,10.2,-Q), hopper:spot('R4',6.95,11.83,Q), drum:spot('R5',7.85,13.2,PI), pack:spot('R2',6.98,9.5,Q), shelf:spot('E2',9.3,9.45,Q), chaff:spot('R5',6.72,13.775,-Q), sinkR:spot('E1',9.2,8.28,Q), proof:spot('B6',14.25,11.025,Q), wash:spot('B7',11.4,10.3,-Q), sink3:spot('B7',11.4,11.61,-Q), decor:spot('B7',12.1,10.4,Q),
        flour:spot('B3',14.35,8.42,Q), scale:spot('B4',14.35,9.275,Q), mixer:spot('B5',14.3,10.15,Q), island:spot('B5',13.6,10.2,-Q), oven:spot('B6',14.2,12.3,Q),
        cart:spot('B7',11.45,13.3,-Q), wrap:spot('B2',11.45,8.975,-Q), hall:spot('H3',8.65,6.55,PI), fridge:spot('H4',12,6.6,PI),
        desk:spot('O0',3.3,8.33,0), tea:spot('D',1.45,8.2,-Q), sofa1:spot('S1',3.35,11.55,0), sofa2:spot('S2',4.05,11.55,0), wc:spot('W2',10.25,2.75,PI), store:spot('C2',12.22,2,PI)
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
        {at:'raw', t:4, out:1, done:() => { stock.raw--; }},
        {at:'sort', t:12, carry:'k_beans', run:u => { m.sort = u; }, done:() => { m.sort = 0; }},
        {at:'hopper', t:4, carry:'k_beans', run:u => { m.hopper = u; }},
        {at:'drum', t:9, run:u => { m.hopper = Math.max(0, 1 - u*8); m.roast = u; }},
        {at:'drum', t:8, carry:'k_pick', run:u => { m.sample = u; }, done:() => { m.sample = 0; }},
        {at:'drum', t:6, run:u => { m.roast = .72 + .28*u; }, done:() => { m.roast = 0; }},
        {at:'drum', t:11, run:u => { m.cool = Math.max(.01, u); }, done:() => { m.cool = 0; m.roast = 0; }},
        {at:'chaff', t:6, skip:c => (c.roastBatches || 0) % 2 === 0, carry:'k_bucket', run:u => { m.chaff = u; }, done:() => { m.chaff = 0; }},
        {at:'sinkR', t:4, skip:c => (c.roastBatches || 0) % 2 === 0, run:u => { m.sinkR = u; }, done:() => { m.sinkR = 0; }},
        {at:'pack', t:12, carry:'k_brown', run:u => { m.bags = part(u, 12); }, done:() => { m.bags = 0; }},
        {at:'shelf', t:6, carry:'k_bags', hold:['roast'], run:(u, c) => put(c, u, {beans:12}), done:c => { c.roastBatches = (c.roastBatches || 0) + 1; }}
    ];
    const BAKE = [
        {at:'wash', t:4, run:u=>{m.handWash=u;}, done:()=>{m.handWash=0;}},
        {at:'flour', t:4, done:() => { stock.flour--; m.kind = stock.bread/CAP.bread <= stock.cakes/CAP.cakes + .08 ? 'bread' : 'cakes'; }},
        {at:'scale', t:8, carry:'k_sack', run:u => { m.weigh = u; }, done:() => { m.weigh = 0; }},
        {at:'mixer', t:12, carry:'k_bowl', run:u => { m.mix = Math.max(.01, u); }, done:() => { m.mix = 0; }},
        {at:'proof', t:4, skip:() => m.kind !== 'bread', carry:'k_dough', run:u => { m.proof = u; m.proofLight = 1; }, done:() => { m.proof = 0; m.proofLight = 0; }},
        {at:'sink3', t:5, skip:() => m.kind !== 'cakes', run:u => { m.handWash=u; }, done:() => { m.handWash=0; }},
        {at:'scale', t:6, skip:() => m.kind !== 'cakes', carry:'k_sack', run:u=>{m.weigh=u;}, done:()=>{m.weigh=0;}},
        {at:'mixer', t:9, skip:() => m.kind !== 'cakes', carry:'k_bowl', run:u=>{m.mix=u;}, done:()=>{m.mix=0;}},
        {at:'island', t:13, carry:'k_dough', run:u => { m.dough = Math.max(.01, u); }, done:() => { m.dough = 0; }},
        {at:'proof', t:4, skip:() => m.kind !== 'bread', carry:'k_dough', run:u => { m.proof = u; m.proofLight = 1; }, done:() => { m.proof = 0; m.proofLight = 0; }},
        {at:'oven', t:3, carry:'k_raw', done:() => { m.oven = m.kind; m.bake = 0; }},
        {at:'cart', t:3, skip:() => !m.cart, run:(u, c) => { c.had ??= m.cart; m.cart = c.had - part(u, c.had); }},
        {at:'wrap', t:9, carry:() => m.cartKind === 'cakes' ? 'k_cakes' : 'k_bread', skip:c => !c.had || m.cartKind === 'cakes', run:u => { m.boxes = part(u, 6); }, done:() => { m.boxes = 0; }},
        {at:'decor', t:16, carry:'k_cakes', skip:c => !c.had || m.cartKind !== 'cakes', run:u => { m.frosting = u; m.turn = u; }, done:() => { m.frosting = 0; m.turn = 0; }},
        {at:() => m.cartKind === 'cakes' ? 'fridge' : 'hall', t:6, carry:() => m.cartKind === 'cakes' ? 'k_cakes' : 'k_bread', hold:['hall'], skip:c => !c.had,
            run:(u, c) => put(c, u, m.cartKind === 'cakes' ? {cakes:20, gifts:5} : {bread:30, gifts:7}), done:c => { c.had = undefined; }},
        {at:'oven', t:3, wait:() => m.bake >= 1, done:() => { m.cartKind = m.oven || 'bread'; m.oven = ''; }},
        {at:'cart', t:4, carry:() => m.cartKind === 'cakes' ? 'k_cakes' : 'k_bread', run:u => { m.cart = part(u, 24); }}
    ];
    const OFFICE = [{at:'desk', t:40, sit:1}, {at:'tea', t:6}];
    const LIST = {roast:ROAST, bake:BAKE, office:OFFICE};
    const inRoast = n => n[0] === 'R' || n[0] === 'E';
    const chefs = [];
    function hire(p, kind) {
        const c = p.chef = {kind, i:0, step:null, path:[], node:'', t:0, put:{}, held:0, going:false, wcIn:{roast:55, bake:120, office:25}[kind], restIn:{roast:260, bake:170, office:1e9}[kind], bagIn:{roast:1e9, bake:1e9, office:95}[kind]};
        chefs.push(p); return c;
    }
    const home = kind => SPOT[value(LIST[kind][0].at)];
    function value(v, c) { return typeof v === 'function' ? v(c) : v; }
    function sit(p, node) { const c = p.chef; free(p); Object.assign(c, {i:0, step:null, path:[], node, t:0, put:{}, had:undefined, held:0, going:false, arrived:false, after:null}); p.hidden = false; p.carry = ''; }
    const full = kind => kind === 'roast' ? stock.beans > CAP.beans - 12 : kind === 'bake' ? stock.bread > CAP.bread - 20 && stock.cakes > CAP.cakes - 14 && !m.cart : false;

    // 下一步做什麼：一批做完才去廁所、休息；料用完先去倉庫
    function choose(p, quick) {
        const c = p.chef, list = LIST[c.kind];
        if (c.after) { const s = c.after; c.after = null; return s; }
        if (c.i >= list.length) c.i = 0;
        if (!quick && (!c.i || c.kind === 'office')) {
            const key = c.kind === 'roast' ? 'raw' : 'flour';
            if (c.kind !== 'office' && stock[key] < 1) {
                if (locks.back || locks.hall) return {at:'scale', t:4, errand:1};
                c.after = {at:key, t:5, carry:'k_sack', done:() => { stock[key] = CAP[key]; }}; return {at:'store', t:6, hold:['back','hall'], keepWhileWorking:1, errand:1};
            }
            if (c.wcIn < 0 && !locks.wc3) { c.wcIn = 330 + rnd()*260; return {at:'wc', t:15 + rnd()*8, hold:['wc3'], hide:1, errand:1}; }
            if (c.bagIn < 0 && !locks.back) { c.bagIn = 300 + rnd()*200; c.after = {at:'desk', t:25, carry:'k_box', sit:1}; return {at:'store', t:6, hold:['back'], errand:1}; }
            if ((c.restIn < 0 || full(c.kind)) && c.kind !== 'office' && !locks.sofa) { c.restIn = 260 + rnd()*200; return {at:c.kind === 'bake' ? 'sofa1' : 'sofa2', t:35, sit:1, hold:['sofa'], errand:1}; }
        }
        if (quick && c.kind !== 'office' && !c.i) { const key = c.kind === 'roast' ? 'raw' : 'flour'; if (stock[key] < 1) stock[key] = CAP[key]; }
        if (!c.i && full(c.kind)) return {at:list[0].at, t:4, errand:1};
        for (let n = 0; n < list.length; n++) { const s = list[c.i]; if (!s.skip || !s.skip(c)) return s; c.i = (c.i + 1) % list.length; }
        return list[c.i = 0];
    }
    function begin(p, quick) {
        const c = p.chef, s = choose(p, quick); c.step = s; c.t = 0; c.put = {}; c.held = 0;
        c.spot = SPOT[value(s.at, c)]; c.carry = value(s.carry, c) || '';
        c.need = [...(s.hold || [])];
        // 進出烘豆室、去右邊豆架時，跟機器人錯開
        if (c.kind === 'roast' && (inRoast(c.node) !== inRoast(c.spot.n) || c.node[0] === 'E' && c.spot.n[0] !== 'E')) c.need.push('roast');
        c.going = false;
    }
    // 做這一步；回傳 true 表示做完
    function work(p, dt) {
        const c = p.chef, s = c.step; c.carry = '';
        if (s.wait && !s.wait()) return false;
        c.t += dt; const u = Math.min(1, c.t/(s.t/pace)); s.run?.(u, c);
        if (u < 1) return false;
        const event = {worker:c.kind, product:c.kind==='bake'?(['decor','fridge','wrap','hall'].includes(value(s.at,c))?m.cartKind:value(s.at,c)==='oven'?(m.oven||m.kind):m.kind):'', station:value(s.at,c), t:c.t};
        trace.push(event); if (!opt?.traceAll && trace.length > 50) trace.shift(); const key = [event.worker,event.station,event.product].join(':'); traceStats[key] = (traceStats[key] || 0) + 1;
        s.done?.(c); if (s.keepWhileWorking) free(p); if (!s.errand && LIST[c.kind][c.i] === s) c.i++;
        c.step = null; return true;
    }
    // 有在看三樓：真的走過去。move 是 crew.js 的走路、站定函式
    function live(p, dt, move, others) {
        const c = p.chef; c.wcIn -= dt*pace; c.restIn -= dt*pace; c.bagIn -= dt*pace;
        if (open === false && !c.path.length && (!move.coming() || c.arrived && c.step)) { free(p); if (p.hidden) { p.hidden = false; p.fade = 1; } p.carry = ''; move.idle(p, dt, undefined, 0); return; }      // 打烊了，等著一起下班
        if (!c.step) begin(p, open === false);
        if (!c.going) {
            if (!grab(c.need, p)) { move.idle(p, dt, undefined, 0); return; }
            c.going = true; c.path = c.node === c.spot.n && Math.hypot(p.x - c.spot.x, p.y - c.spot.y) < .02 ? [] : [...route(c.node, c.spot.n), c.spot];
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
            c.path.shift(); if (q.n) c.node = q.n; c.held = 0;
            if (c.path.length) return;
        }
        if (open === false) { c.arrived = true; free(p); return; }
        if (!c.arrived) { c.arrived = true; free(p, c.step.keepWhileWorking ? undefined : c.step.hold); }
        const s = c.step;
        if (s.hide) { if (!p.hidden && (p.fade -= dt*3) <= 0) { p.fade = 1; p.hidden = true; } if (!p.hidden) { move.idle(p, dt, c.spot.yaw, 0); return; } }
        else { move.idle(p, dt, c.spot.yaw, s.sit || s.wait && !s.wait() ? 0 : 1); if (s.sit && p.walk === 0) p.sit = 1; }
        p.carry = '';
        if (work(p, dt) && s.hide) { p.hidden = false; free(p); }
    }
    // 沒在看三樓：不走路，流程照樣往前，每步加上走路的時間
    function away(p, dt) {
        const c = p.chef; if (c.step?.errand || c.after) { c.step = c.after = null; }
        if (!c.step) { begin(p, true); c.t = -4; if (c.spot) c.node = c.spot.n; }
        if (c.t < 0) { c.t = Math.min(0, c.t + dt); return; }
        work(p, dt);
    }
    // 切到三樓看的時候，每個人直接站在正在用的設備前
    function snap(p) {
        const c = p.chef; free(p); p.hidden = false; p.fade = 1; p.carry = ''; p.walk = p.sit = 0;
        if (!c.step || c.step.errand) { c.step = null; c.after = null; begin(p, true); }
        c.t = Math.max(0, c.t); c.node = c.spot.n; c.path = []; c.going = true; c.arrived = true; c.held = 0; p.x = c.spot.x; p.y = c.spot.y; p.yaw = c.spot.yaw;
        if (c.step.hold && !grab(c.step.hold, p)) { c.step = null; c.i = 0; c.going = false; }
    }
    // 下班：從現在的位置走回走廊
    function exit(p) {
        const c = p.chef; let from = c.node, best = Infinity;
        // Close may interrupt a walk between two graph nodes. Start the exit from the
        // nearest real node to the worker's current position, never from the next target.
        for (const n in N) { const d = Math.hypot(N[n][0] - p.x, N[n][1] - p.y); if (d < best) { best = d; from = n; } }
        const list = route(from, 'C0').map(q => [q.x, q.y]); sit(p, 'H1'); p.fade = 1; return list;
    }
    const enter = () => ['C0','SD','HX','H1'].map(n => [...N[n]]);

    let open = null;
    function tick(dt, isOpen) {
        if (open !== isOpen) {
            open = isOpen; const beans = stock.beans; clean();
            if (isOpen) { Object.assign(stock, START); stock.beans = Math.max(START.beans, beans || 0); m.cart = 24; for (const p of chefs) { free(p); Object.assign(p.chef, {i:0, step:null, after:null, put:{}, had:undefined, going:false}); } }
            else Object.assign(stock, {bread:0, cakes:0, gifts:0});              // 麵包蛋糕收走，封好的豆子留在架上
        }
        if (m.oven) m.bake = Math.min(1, m.bake + dt*pace/20);
    }
    clean(); Object.assign(stock, START);
    const take = (key, n) => { n = Math.min(n, stock[key]); stock[key] -= n; taken[key] += n; return n; };
    return {stock, made, taken, trace, traceStats, m, CAP, locks, grab, free, take, hire, home, live, away, snap, exit, enter, tick, sit, SPOT, N, links, busy:() => !!locks.wc3 && !!chefs.find(p => p.hidden || locks.wc3 === p && p.y < 3.6)};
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
    const beans = mix(['豆袋0','豆袋1'], seq(56, i => { const r = i/28 | 0, q = i % 28; return [9.78, [1.54,1.12,.7,.28][q/7 | 0], (r ? 10.69 : 8.79) + (q % 7)*.22, -Q]; }));
    const bread = mix(['麵包-可頌','麵包-紅豆','麵包-貝果'], seq(72, i => { const l = i/24 | 0, q = i % 24; return [8.13 + (q % 8)*.149, [1.16,.72,.28][l], 6.04 - (q/8 | 0)*.155]; }), .82);
    const gifts = mix(['禮盒0','禮盒1'], seq(16, i => [8.2 + (i % 4)*.3, 1.6 + (i/8 | 0)*.138, i % 8 < 4 ? 5.99 : 5.75]), .88);
    const cakes = mix(['蛋糕0','蛋糕1'], seq(36, i => [11.0 + (i % 6)*.32, [1.42,.98,.54][i/12 | 0], i % 12 < 6 ? 6.07 : 5.82]), .95);
    const bags = mix(['豆袋0','豆袋1'], seq(12, i => [7.62 + (i % 4)*.19, .9, 9.98 + (i/4 | 0)*.12, 0]));
    const cartBread = mix(['麵包-可頌','麵包-紅豆'], seq(24, i => [10.66 + (i % 2)*.28, .167 + (9 - (i/4 | 0))*.165, 13.175 + (i % 4 < 2 ? -.12 : .12)]), .8);
    const cartCake = mix(['蛋糕0','蛋糕1'], seq(24, i => [10.66 + (i % 2)*.28, .167 + (9 - (i/4 | 0))*.165, 13.175 + (i % 4 < 2 ? -.12 : .12)]), .8);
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
    const fluids = many(M('kitchen-flow', 0x8b5b3c, {transparent:true, opacity:.7}), 24, new T.SphereGeometry(.035, 8, 6));
    const fx = root.children.filter(o => o !== b.group), show = (o, on) => { if (o.visible !== on) o.visible = on; };
    let clock = 0;
    function counts() {
        beans(S.beans); bread(S.bread); gifts(S.gifts); cakes(S.cakes); bags(m.bags); boxes(m.boxes); cartBread(m.cartKind === 'cakes' ? 0 : m.cart); cartCake(m.cartKind === 'cakes' ? m.cart : 0);
        tubs.forEach((o, i) => { const u = Math.max(0, Math.min(1, S.raw/4 - i)); show(o, u > 0); o.position.y = Y + .36 + .44*u; });
    }
    function update(dt, floor) {
        root.visible = floor === 3; if (!root.visible) return;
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
        const roasting = m.roast > 0; if (m.hopper > 0 || roasting || m.cool > 0) hot.color.copy(RAW).lerp(BROWN, Math.min(1, Math.max(m.roast,m.cool)*1.25));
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
        proofBalls.count = m.proofLight ? 12 : 0; if (proofBalls.count) { const size=.55+.5*m.proof; for(let i=0;i<12;i++) place(proofBalls,i,15.08+(i%3-.95)*.13,.67+Math.floor(i/3)*.13*size,11.025+(Math.floor(i/3)-1.5)*.11,0,.55*size,.5*size,.55*size); proofBalls.instanceMatrix.needsUpdate=true; }
        turntable.count = m.frosting ? 2 : 0; if(turntable.count){ place(turntable,0,11.65,.93,11.45,clock*1.7,1,1,1); place(turntable,1,11.65,1.02,11.45,clock*1.7,.58,.75,.58); turntable.instanceMatrix.needsUpdate=true; }
        fluids.count = m.sinkR || m.handWash || m.steam || m.coffee ? 24 : 0; if(fluids.count){ for(let i=0;i<24;i++){ const coffee=i<6&&m.coffee, steam=i>=6&&i<12&&m.steam, hand=i>=12&&i<18&&m.handWash, water=i>=18&&m.sinkR; const u=(i%6)/6, x=coffee?6.55:steam?6.55:hand?10.8:9.925, z=coffee?6.86:steam?6.86:hand?10.3:8.225; const yy=coffee?1.25-.2*u:steam?1.18+.36*u:hand?1.17-.24*u:.98-.2*u; place(fluids,i,x+.025*Math.sin(clock*7+i),yy,z+.018*Math.cos(i),0,coffee?.55:steam?.55:.5,coffee?.55:steam?.7:.55,coffee?.55:steam?.55:.5); } fluids.instanceMatrix.needsUpdate=true; }
    }
    counts(); for (const o of fx) o.castShadow = false;
    return {root, update};
};
