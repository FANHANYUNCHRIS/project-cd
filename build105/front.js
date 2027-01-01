// 測試和畫面共用同一份門洞、感應與關門器。
window.Door105 = function () {
    const doors = [
        {id:'main',  f:1, a:6.75, z:9.25,  p:14.45, h:2.68, n:2, m:'glass', reach:1.7},
        {id:'side',  f:1, a:11.95,z:12.95, p:8.8,   h:2.3,  n:1, m:'glass', reach:1.1},
        {id:'staff1',f:1, a:12.25,z:13.35, p:5.375, h:2.3,  n:1, m:'white', reach:1.2},
        {id:'waste', f:1, a:10.13,z:11,    p:3.225, h:2.3,  n:1, m:'white', reach:1.2},
        // 廁所拉門收進牆裡，dir 是往哪邊收
        {id:'wc1',   f:1, a:7.3,  z:8.3,   p:3.225, h:2.3,  n:1, m:'white', reach:.95, dir:1},
        {id:'wc2a',  f:2, a:7.3,  z:8.3,   p:3.225, h:2.3,  n:1, m:'white', reach:.95, dir:1},
        {id:'wc2b',  f:2, a:9.72, z:10.52, p:3.225, h:2.3,  n:1, m:'white', reach:.95},
        {id:'wc2c',  f:2, a:12.1, z:12.95, p:3.225, h:2.3,  n:1, m:'white', reach:.95, dir:1},
        {id:'wc3',   f:3, a:7.75, z:8.75,  p:3.225, h:2.3,  n:1, m:'white', reach:.95},          // 三樓浴廁
        {id:'closet3',f:3, a:9.8, z:10.7,  p:3.225, h:2.3,  n:1, m:'glass', reach:.95},          // 三樓儲藏間
        {id:'store3',f:3, a:11.75,z:12.7,  p:3.225, h:2.3,  n:1, m:'glass', reach:.95},          // 三樓倉庫
        {id:'staff2',f:2, a:13.65,z:14.65, p:5.375, h:2.3,  n:1, m:'white', reach:1.2},
        {id:'staff3',f:3, a:13.65,z:14.65, p:5.375, h:2.3,  n:1, m:'white', reach:1.2},
        {id:'lounge',f:3, a:6.35, z:7.35,  p:5.45,  h:2.3,  n:1, m:'glass', reach:1.1, v:1},
        {id:'roast', f:3, a:6.4,  z:7.6,   p:7.8,   h:2.3,  n:2, m:'glass', reach:1.1},
        {id:'bake',  f:3, a:11.9, z:13.3,  p:7.8,   h:2.3,  n:2, m:'glass', reach:1.1},
        ...[1,2,3].map(f => ({id:'lift', f, a:.9, z:2, p:5.15, h:2.3, n:2, m:'glass', lift:'lift'})),
        ...[1,2,3].map(f => ({id:'cargo', f, a:13.95, z:15.05, p:3.2, h:2.3, n:2, m:'steel', lift:'staff'})),
        {id:'cargo', f:'B1', lv:0, a:13.95, z:15.05, p:3.2, h:2.3, n:2, m:'steel', lift:'staff'},
        {id:'lobby', f:'B1', a:13.95, z:15.05, p:5.1, h:2.3, n:0, reach:1.35},          // 梯廳防火門，下面另外畫
        ...[3.08,11.38].map(a=>({id:'terrace',f:2,a,z:a+1.54,p:13.24,h:2.7,n:2,m:'glass',reach:1.25})),
        ...[['escape',5.5,6.7],['collect',9.75,10.75],['delivery',13.95,15.05]].map(([id,a,z])=>({id,a,z,f:1,p:.15,n:0,swing:1})),
        ...[-1,1].map(side=>({id:side<0?'west':'east',a:8+side*15.6-.86,z:8+side*15.6+.86,f:1,p:8,n:0,swing:2})),
        {id:'exitB1',a:-3,z:-2,f:'B1',p:5.6,n:0,swing:-1}
    ];

    const floors = {};
    for (const d of doors) {
        d.open = d.hold = 0;
        (floors[d.f] ||= []).push(d);
    }
    // 平開門外側先讓出整個旋轉半徑。前一位已打開就接著走。
    const manual=doors.filter(d=>d.swing || d.id==='lobby');
    function waitDoor(p,target,dt) {
        for (const d of manual) {
            if (d.f!==p.floor || p.x<d.a-.1 || p.x>d.z+.1) continue;
            const gap=p.y-d.p, toward=target[1]-p.y;
            if (gap*toward>=0 || (target[1]-d.p)*gap>0) continue;
            const outside=gap*(d.swing===1?-1:1)>0;
            if (Math.abs(gap)>(outside?1.65:.85)) continue;
            if (d.open>=.99) { p.reachTime=0; return false; }
            p.reachTime=(p.reachTime||0)+dt;
            if (p.reachTime>=.4) d.request=true;
            return true;
        }
        return false;
    }
    // 路線節點可能剛好落在門檻內。走近才等，往外離開時不要回頭等門。
    function waitSlide(p,x,y) {
        for (const d of floors[p.floor] || []) {
            if (!d.n || d.lift || d.open>=.99) continue;
            const u=d.v?p.y:p.x, gap=(d.v?p.x:p.y)-d.p;
            if (u<d.a-.15 || u>d.z+.15 || Math.abs(gap)>.5) continue;
            if (gap*((d.v?x:y)-d.p)<=0 && gap!==0) return true;
        }
        return false;
    }
    function sense(p,staff,locked) {
        for (const d of floors[p.floor] || []) {
            if (d.lift || locked && !staff) continue;
            if (p.door===d.id) { p.opening=d.open; if (p.push) d.want=true; continue; }
            if (d.want) continue;
            const u=d.v?p.y:p.x, gap=(d.v?p.x:p.y)-d.p;
            if (d.swing || d.id==='lobby') {
                if (p.driver || !d.open && !p.push) continue;
                if (!staff || u<d.a || u>d.z || Math.abs(gap)>1.6) continue;
            } else {
                const reach=d.m==='glass' ? Math.max(1.25,d.reach) : d.reach;
                if (u<d.a-.35 || u>d.z+.35 || Math.abs(gap)>reach) continue;
                // 離開安全區就開始計時，不必再走完整段感應距離。
                if (Math.abs(gap)>.32 && p.walk>0 && gap*(d.v?Math.sin(p.yaw):Math.cos(p.yaw))>.15) continue;
            }
            d.want=true;
        }
    }
    function tick(dt,live,still,locked) {
        for (const d of doors) { d.want=!!d.request; d.request=false; }
        if (live) {
            live.waitSlide=waitSlide; live.waitDoor=waitDoor;
            for (let i=0;i<live.count;i++) {
                const q=live.people[i];
                sense(q.actor || q,q.staff,locked);
            }
            for (const p of live.walkers || []) if (p.driver || p.staff) sense(p,true,locked);
        }
        let moved=false;
        for (const d of doors) {
            const prev=d.open;
            if (live && d.lift) {
                const e=live[d.lift];
                d.open=Math.abs(e.level-(d.lv??d.f))<.02?e.open:0;
            } else {
                d.hold=d.want?(d.swing ? .25 : 1):Math.max(0,d.hold-dt);
                const opening=d.hold>0;
                d.open=still?+opening:opening?Math.min(1,prev+dt/(d.swing ? .8 : .4)):Math.max(0,prev-dt/(d.swing ? 1.6 : .8));
            }
            if (prev!==d.open) moved=true;
        }
        return moved;
    }
    return {doors,tick,waitDoor};
};

/* 107 店門口與會動的部分：入口門框、店招、自動門、兩座電梯、叫車鈕、獨立雨棚。
   用法：const f = Front105(T, 店內 kit, 園區 kit, shell, park); 每格呼叫 f.update(dt, crew.live, 目前看的樓層, 靜止)。
   座標：門用平面圖公尺（左後角 0,0），其他用店中心座標。 */
window.Front105 = function (T, k, out, shell, park) {
    const BASE = {1:0, 2:5.5, 3:10.2, R:14.9};
    const group = f => typeof f === 'string' ? shell[f] : shell['F'+f];
    const seq = (n, fn) => Array.from({length:n}, (_, i) => fn(i));
    // 霧黑字共用原輪廓，背面離牆 3 公分。光暈直接算在承接的牆面。
    const ink = new T.MeshStandardMaterial({color:0x202125, roughness:.88, metalness:.04});
    ink.name='signInk';
    /* ---------- 店招：立體字與標誌 ---------- */
    function sign(kind, height, depth=.05) {
        const src = window.SIGN105[kind], shapes = src.s.map(rings => {
            const pts = r => r.map(([x,y]) => new T.Vector2(x*height, y*height));
            const s = new T.Shape(pts(rings[0]));
            rings.slice(1).forEach(r => s.holes.push(new T.Path(pts(r))));
            return s;
        });
        const mesh = new T.Mesh(new T.ExtrudeGeometry(shapes, {depth, bevelEnabled:false, curveSegments:1}), ink);
        mesh.name = '店招'; mesh.userData.w = src.w*height;
        return mesh;
    }
    function entrance() {
        const b = k.builder('入口門框');
        // 兩側門柱包住一樓黑柱，門楣往外推，入口自然退縮、不淋雨。
        for (const x of [-2.36, 2.36]) {
            b.box('wall', x, 0, 7.09, .56, 5.15, 1.7);
        }
        b.box('wall', 0, 2.95, 7.2, 4.16, 2.2, 1.48);
        const g = b.done();
        g.traverse(o => { o.castShadow = false; });
        shell.F1.add(g);
        const mark = sign('mark', 1.3);
        mark.position.set(0, 3.4, 7.97);
        shell.F1.add(mark);
        const top = sign('word', .86, .06);
        top.position.set(0, .02, 8.03);
        shell.R.add(top);
    }

    /* ---------- 自動門 ----------
       f 樓層，a–z 門洞，p 門的位置，v 直向牆，h 門高，n 片數，m 材質，去向：往兩側滑 */
    const {doors,tick} = window.Door105();
    k.rearDoors=doors.filter(d=>d.p===.15);
    const M = new T.Matrix4(), box = new T.BoxGeometry(1, 1, 1), batches = [], laterDoors = [];
    // 門板、防撞板沿用樓層門的實例。園區四片門共用白、鋼、紅三批。
    const metal=[];
    for (const d of doors.filter(d=>d.swing)) {
        const part=(m,x,y,z,w,h,t,pivot=d.a+.054,sign=1,axis=.096)=>metal.push({d,m,x,y,z,w,h,t,pivot,sign,axis});
        if (d.swing===2) for (const side of [-1,1]) {
            const mid=(d.a+d.z)/2, pivot=mid+side*.86;
            const add=(m,u,y,z,w,h,t)=>part(m,mid+side*u,y,z,w,h,t,pivot,side,8);
            add('white',.435,.05,8,.85,2.05,.07);
            add('steel',.09,1,8.05,.04,.32,.05);
            add('red',.44,1.42,8.045,.30,.30,.02);
            add('white',.44,1.54,8.06,.22,.06,.02);
        } else if (d.f==='B1') {
            const add=(m,x,y,z,w,h,t)=>part(m,x,y,z,w,h,t,-3,-1,5.65);
            add('white',-2.5,.01,5.615,1,2.29,.07);
            add('steel',-2.5,1,5.71,.8,.05,.04);
            for (const x of [-2.86,-2.14]) add('steel',x,1.01,5.67,.04,.03,.06);
        } else {
            const x=(d.a+d.z)/2,w=d.z-d.a;
            part('white',x,0,.15,w-.108,2.248,.08);
            part('steel',x,.038,.1065,w-.15,.247,.007);
        }
    }
    for (const f of [1, 2, 3, 'B1','park']) for (const m of f==='park'?['white','steel','red']:['glass','white','steel']) {
        const parts = [];
        for (const d of doors.filter(d => d.f === f)) for (let i = 0; i < d.n; i++) {
            const w = (d.z - d.a)/d.n, c = d.a + w*(i + .5), dir = d.n === 2 ? (i ? 1 : -1) : d.dir || -1;
            const add = (u, y, pw, ph, t) => parts.push({d, c:c + u, y, w:pw, h:ph, t, slide:dir*(w - (d.id==='main'?0:.04))});
            if (d.m === m) add(0, .02, w - .012, d.h - .02, d.m === 'glass' ? .024 : .05);
            if (m === 'steel' && d.m !== 'steel') {
                add(0, .02, w - .012, .07, .04);                        // 下緣
                add(0, d.h - .06, w - .012, .06, .04);                  // 上緣
                if (d.id === 'main' || d.id === 'terrace') add(dir*(w/2 - .022), .09, .032, d.h - .15, .04);
                if (d.m === 'glass') add(-dir*(w/2 - .02), .09, .025, d.h - .15, .04);   // 對開邊
            }
        }
        parts.push(...metal.filter(q=>q.m===m && (q.d.swing===2?'park':q.d.f)===f));
        if (!parts.length) continue;
        const mesh = new T.InstancedMesh(box, (f==='park'?out:k).mat[m], parts.length);
        mesh.name = '自動門'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
        if (f==='park') park.add(mesh); else laterDoors.push([f, mesh]);
        batches.push({mesh, parts, f});
    }
    /* 地下室梯廳的防火門：往車庫推開，人走過去就由上面的關門器自己關上；開一扇小的防火玻璃窗，先看到對面有沒有人車（擁有者 2027-01-01 同意） */
    const leaf = new T.Group(); leaf.name = '梯廳防火門'; leaf.position.set(5.975, 0, -2.86);
    { const c = k.builder('梯廳防火門'), W = 1.04, a = .66, z = .88, lo = 1.2, hi = 1.85;
        for (const [m,x0,x1,y0,y1,t] of [['white',0,W,.02,lo,.05],['white',0,W,hi,2.27,.05],['white',0,a,lo,hi,.05],['white',z,W,lo,hi,.05],
            ['black',a-.02,z+.02,lo-.02,lo,.058],['black',a-.02,z+.02,hi,hi+.02,.058],['black',a-.02,a,lo,hi,.058],['black',z,z+.02,lo,hi,.058],['glass',a,z,lo,hi,.012],['steel',.06,W-.04,.04,.24,.054]]) c.box(m,(x0+x1)/2,y0,0,x1-x0,y1-y0,t);
        for (const s of [-1,1]) { c.box('steel',W-.09,.98,s*.03,.05,.2,.01); c.box('steel',W-.14,1.06,s*.065,.14,.02,.02); c.box('steel',W-.08,1.06,s*.045,.02,.02,.04); }
        c.box('steel',.24,2.13,.055,.26,.06,.06);                                             // 關門器
        leaf.add(c.done()); leaf.traverse(o => { if (o.isMesh) o.castShadow = false; }); laterDoors.push(['B1', leaf]); }
    const lobby = doors.find(d => d.id === 'lobby');
    function place() {
        leaf.rotation.y = -1.5*lobby.open;
        for (const {mesh, parts} of batches) {
            parts.forEach((q, i) => {
                if (q.pivot!==undefined) {
                    const angle=q.sign*q.d.open*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
                    const dx=q.x-q.pivot,dz=q.z-q.axis;
                    M.set(c*q.w,0,s*q.t,q.pivot-8+c*dx+s*dz, 0,q.h,0,q.y+q.h/2,
                        -s*q.w,0,c*q.t,q.axis-8-s*dx+c*dz, 0,0,0,1);
                    mesh.setMatrixAt(i,M); return;
                }
                const u = q.c + q.slide*q.d.open - 8, p = q.d.p - 8;
                M.makeScale(q.d.v ? q.t : q.w, q.h, q.d.v ? q.w : q.t);
                M.setPosition(q.d.v ? p : u, q.y + q.h/2, q.d.v ? u : p);
                // 樓層外殼 group 自己有高度，這裡只放相對高度
                mesh.setMatrixAt(i, M);
            });
            mesh.instanceMatrix.needsUpdate = true;
        }
    }


    /* ---------- 窗簾：打烊從上面捲下來，開店前升起（擁有者 2026-12-25：正面和側邊，一樓二樓都要） ---------- */
    const blinds = [];
    for (const [f, list] of [
        [1, [[.45, 5.4, 14.33, .02, 4.9], [5.9, 6.7, 14.33, .02, 4.9], [6.74, 9.26, 14.27, .02, 2.72], [9.3, 10.1, 14.33, .02, 4.9], [10.6, 15.55, 14.33, .02, 4.9], [6.55, 9.35, 15.56, .7, 2.65, 1]]],
        [2, [[.45, 3.05, 13.08, .02, 4.2], [3.08, 4.62, 13.08, .02, 4.2], [4.65, 8, 13.08, .02, 4.2], [8.03, 11.35, 13.08, .02, 4.2], [11.38, 12.92, 13.08, .02, 4.2], [12.95, 15.55, 13.08, .02, 4.2], [5.95, 13, .44, .85, 3.85, 1], [5.95, 13, 15.56, .85, 3.85, 1]]],
        [3, [[.45, 5.4, 14.33, .02, 4.2], [5.9, 10.1, 14.33, .02, 4.2], [10.6, 15.55, 14.33, .02, 4.2], [5.95, 13.1, .44, .85, 3.85, 1], [5.95, 13.1, 15.56, 2.75, 3.85, 1]]]
    ]) for (const [m, bar] of [['white', 0], ['steel', 1]]) {
        const mesh = new T.InstancedMesh(box, k.mat[m], list.length);
        mesh.name = '窗簾'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.visible = false;
        blinds.push({mesh, list, bar}); laterDoors.push([f, mesh]);
    }
    let shut = -1;
    function blind(v) {
        if (v === shut) return; shut = v;
        for (const {mesh, list, bar} of blinds) {
            list.forEach(([a, z, p, lo, hi, side], i) => {
                const y = hi - (hi - lo)*Math.max(.002, v), w = z - a - .02, t = bar ? .035 : .012, h = bar ? .04 : hi - y;
                M.makeScale(side ? t : w, h, side ? w : t); M.setPosition((side ? p : (a + z)/2) - 8, y + h/2, (side ? (a + z)/2 : p) - 8);
                mesh.setMatrixAt(i, M);
            });
            mesh.instanceMatrix.needsUpdate = true; mesh.visible = v > 0;
        }
    }

    /* ---------- 客梯車廂與叫車鈕 ---------- */
    const car = new T.Group(); car.name = '客梯車廂';
    {
        const b = k.builder('客梯車廂');
        b.plan('steel', .55, 3.5, 2.35, 5.08, -.07, .08);
        b.plan('steel', .55, 3.5, 2.35, 5.08, 2.48, .08);
        b.plan('light', .8, 3.75, 2.1, 4.8, 2.455, .02);
        b.plan('glass', .55, 3.5, .58, 5.08, .01, 2.47);
        b.plan('steel', 2.32, 3.5, 2.35, 5.08, .01, 2.47);
        b.plan('glass', .58, 3.5, 2.32, 3.53, .01, 2.47);
        b.plan('steel', 2.27, 4.55, 2.31, 4.8, .95, .46);
        b.tube('steel', [[-7.4, .9, -4.4], [-5.72, .9, -4.4]], .018);
        car.add(b.done());
        const m = new T.InstancedMesh(box, k.mat.glass, 2);
        m.name = '車廂門'; m.frustumCulled = false; car.add(m); car.userData.doors = m;
    }
    shell.car = car;
    const lamps = [], later = [];
    {
        const tri = new T.Shape([new T.Vector2(-.05, -.035), new T.Vector2(.05, -.035), new T.Vector2(0, .05)]);
        const arrow = new T.ExtrudeGeometry(tri, {depth:.012, bevelEnabled:false});
        for (const f of [1, 2, 3]) {
            const b = k.builder('叫車鈕');
            b.box('steel', -5.72, .92, -2.385, .2, .44, .03);          // 客梯：門右邊
            b.box('black', -6.55, 2.4, -2.385, .62, .2, .03);          // 門上樓層燈
            b.box('steel', 7.32, .92, -4.635, .2, .44, .03);           // 員工梯
            group(f).add(b.done());
            const ways = f === 1 ? ['up'] : f === 2 ? ['up', 'down'] : ['down'];
            for (const [x, z, set] of [[-5.72, -2.37, 'lift'], [7.32, -4.62, 'staff']]) ways.forEach((way, i) => {
                const y = ways.length === 1 ? 1.14 : i ? 1.03 : 1.25;
                for (const on of [0, 1]) {
                    if (on && set !== 'lift') continue;
                    const a = new T.Mesh(arrow, k.mat[on ? 'lightCyan' : 'dark']);
                    a.position.set(x, y, z + on*.004); a.rotation.z = way === 'down' ? Math.PI : 0;
                    a.scale.setScalar(1.35); a.name = '叫車鈕'; a.visible = !on;
                    if (on) { later.push([f, a]); lamps.push({mesh:a, f, way, set}); }
                    else group(f).add(a);
                }
            });
            for (const way of ['up', 'down']) {
                const a = new T.Mesh(arrow, k.mat.lightCyan);
                a.position.set(-6.55, 2.5, -2.366); a.rotation.z = way === 'down' ? Math.PI : 0;
                a.scale.setScalar(1.3); a.visible = false; a.name = '叫車鈕'; later.push([f, a]);
                lamps.push({mesh:a, f, way, set:'move'});
            }
        }
    }

    /* ---------- 獨立雨棚：單邊細柱，跟大樓分開 ---------- */
    const shelters = new T.Group();
    // 黑色金屬雨棚在 canopy.js（Antigravity 做的）
    const shelter = (name, x0, x1, z0, z1, post, h=2.86) => shelters.add(window.Canopy105(T, out, {name, x0, x1, z0, z1, post, h}));

    // 靜態零件跟樓層外殼併成同一批，會動的和不投影子的才另外放。
    for (const f of [1, 2, 3, 'R']) window.Shell105.batch(T, group(f));
    for (const [f, m] of [...laterDoors, ...later]) group(f).add(m);
    /* 廁所燈牌和逃生燈：圖案全部畫在同一張圖，每層樓合成一片，狀態改變時只換那一塊的圖案位置 */
    const toiletSigns = [], artBoxes = {}, ART = 512;
    const artMap = (() => {
        const c = document.createElement('canvas'); c.width = c.height = ART; const x = c.getContext('2d');
        x.fillStyle = '#111316'; x.fillRect(0, 0, ART, ART);
        const cell = (name, u, v, w, h, draw) => { artBoxes[name] = [u/ART, 1 - (v + h)/ART, (u + w)/ART, 1 - v/ART]; x.save(); x.translate(u, v); x.beginPath(); x.rect(0, 0, w, h); x.clip(); draw(w, h); x.restore(); };
        for (const [name, v, color, word] of [['free', 0, '#32b56d', '可使用'], ['busy', 64, '#e23b43', '使用中']]) cell(name, 0, v, 256, 64, () => {
            x.fillStyle = color; x.beginPath(); x.arc(31, 32, 13, 0, 7); x.fill();
            x.fillStyle = '#fff'; x.font = 'bold 29px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(word, 58, 32);
        });
        cell('wc', 256, 0, 128, 128, () => {
            x.fillStyle = '#fff';
            for (const [m, skirt] of [[38, 0], [90, 1]]) {
                x.beginPath(); x.arc(m, 28, 11, 0, 7); x.fill(); x.beginPath();
                if (skirt) { x.moveTo(m - 7, 44); x.lineTo(m + 7, 44); x.lineTo(m + 20, 84); x.lineTo(m - 20, 84); } else x.rect(m - 14, 44, 28, 40);
                x.fill(); x.fillRect(m - 9, 82, 7, 30); x.fillRect(m + 2, 82, 7, 30);
            }
            x.fillRect(63, 16, 2, 96);
        });
        // 綠底、白色跑動的人和門；left 是帶左箭頭的指路用
        const run = (o, X) => {
            x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
            const line = (w, ...q) => { x.lineWidth = w; x.beginPath(); q.forEach(([u, v], n) => x[n ? 'lineTo' : 'moveTo'](o + X(u), v)); x.stroke(); };
            line(7, [118, 112], [118, 18], [172, 18], [172, 112]); x.beginPath(); x.arc(o + X(92), 27, 11, 0, 7); x.fill();
            line(15, [82, 46], [70, 74]); line(9, [84, 46], [102, 60], [114, 52]); line(9, [80, 46], [58, 50], [48, 66]);
            line(10, [71, 76], [92, 88], [88, 110]); line(10, [69, 76], [56, 96], [34, 98]);
        };
        cell('exit', 0, 144, 192, 128, (w, h) => { x.fillStyle = '#0f8f4c'; x.fillRect(0, 0, w, h); run(0, u => u); });
        cell('left', 0, 288, 320, 128, (w, h) => {
            x.fillStyle = '#0f8f4c'; x.fillRect(0, 0, w, h); run(128, u => 192 - u);
            x.lineWidth = 13; x.beginPath(); x.moveTo(108, 64); x.lineTo(24, 64); x.moveTo(54, 34); x.lineTo(24, 64); x.lineTo(54, 94); x.stroke();
        });
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    })();
    const artMat = new T.MeshStandardMaterial({color:0, emissive:0xffffff, emissiveMap:artMap, roughness:1}); artMat.name = '燈牌';
    k.mat.green.emissive.set(0x22915a); k.mat.green.emissiveIntensity = 1.5;
    const wcDoors = doors.filter(v => v.id.startsWith('wc'));
    for (const f of [1, 2, 3, 'B1']) {
        const b = k.builder('燈牌底'), P = [], N = [], U = [], signs = [], geo = new T.BufferGeometry();
        const uvs = name => { const [a, c, d, e] = artBoxes[name]; return [a, c, d, c, d, e, a, c, d, e, a, e]; };
        // 一塊牌面：中心 x,y、牆面 z、寬高、face 1 朝前 -1 朝後
        const art = (name, x, y, z, w, h, face = 1) => {
            const l = x - face*w/2, r = x + face*w/2, d = y - h/2, t = y + h/2, at = U.length;
            P.push(l, d, z, r, d, z, r, t, z, l, d, z, r, t, z, l, t, z); for (let i = 0; i < 6; i++) N.push(0, 0, face); U.push(...uvs(name)); return at;
        };
        // 每間門楣只有一塊牌，圖示與狀態共用底板。
        for (const d of wcDoors.filter(d => d.f === f)) {
            const x = (d.a + d.z)/2 - 8, y = d.h + .19, z = 3.365 - 8;
            b.box('black', x, y - .13, z, .98, .26, .025);
            art('wc', x - .36, y, z + .0135, .21, .21);
            signs.push([d, art('free', x + .115, y, z + .0135, .72, .18)]);
        }
        // 只留門上的出口燈，不在櫃檯牆面重複指示。
        const exits = f === 'B1' ? [[6.25, 2.5, 3.365, 0, 1], [-2.5, 2.5, 5.615, 0, 1]] : [[6.25, 2.5, 3.4, 0, 1], ...(f === 1 ? [[8, 2.85, 14.36, 0, -1], [6.1, 2.51, -.045, 0, -1]] : [])];
        for (const [px, py, pz, arrow, face] of exits) {
            const h = arrow ? .38 : .3, w = h*(arrow ? 2.5 : 1.5), z = pz - 8;
            b.box('green', px - 8, py - .02, z, w + .04, h + .04, .025); art(arrow ? 'left' : 'exit', px - 8, py + h/2, z + face*.0145, w, h, face);
        }
        geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
        const face = new T.Mesh(geo, artMat), back = b.done(); face.name = '燈牌面'; back.name = '燈牌底'; back.traverse(o => { o.castShadow = false; });
        group(f).add(back, face);
        for (const [d, at] of signs) toiletSigns.push({d, used:false, set(used) { geo.attributes.uv.array.set(uvs(used ? 'busy' : 'free'), at); geo.attributes.uv.needsUpdate = true; }});
    }
    entrance();
    shelter('後門雨棚', 5.6, 7.9, -12.7, -8.45, 7.75);
    window.Shell105.batch(T, shelters);
    park.add(shelters);

    /* ---------- 每格更新 ---------- */
    let first = true, last = -1, lastOpen = -1;
    const height = lv => lv <= 1 ? 0 : lv <= 2 ? (lv - 1)*5.5 : 5.5 + (lv - 2)*4.7;
    function update(dt, live, room, still, close) {
        let moved = first;
        const curtain = close ? 1 : 0;
        if (shut !== curtain) { blind(first || still ? curtain : shut < curtain ? Math.min(1, shut + dt/4.5) : Math.max(0, shut - dt/4.5)); moved = true; }
        if (tick(dt,live,still,close)) moved=true;
        for (const s of toiletSigns) {
            const used = !!(live && live[s.d.id]);
            if (used !== s.used) {
                s.set(used); s.used = used;
            }
        }
        if (moved) place();
        const lv = live ? live.lift.level : 1, open = live ? live.lift.open : 0;
        const Y = height(lv);
        car.visible = room !== 'B1' && room !== 'park' && !(room > 0 && Math.abs(Y - BASE[room]) > 3.2);
        if (first || lv !== last || open !== lastOpen) {
            car.position.y = Y;
            const m = car.userData.doors;
            for (const i of [0, 1]) {
                M.makeScale(.86, 2.44, .024); M.setPosition(-6.55 + (i ? 1 : -1)*(.435 + .55*open) - .0, 1.24, -2.95 - i*.0);
                m.setMatrixAt(i, M);
            }
            m.instanceMatrix.needsUpdate = true;
        }
        for (const l of lamps) l.mesh.visible = !!live && (l.set === 'move' ?
            (l.way === 'up' ? lv > last : lv < last) && last >= 0 : l.set === 'lift' && !!live.lift[l.way][l.f]);
        last = lv; lastOpen = open; first = false;
        return moved;
    }
    return {update, car, doors};
};
