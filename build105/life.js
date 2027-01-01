/* 108 園區動態：公車、生豆貨車、廚餘車、客人的車、走進走出的人、鳥群，還有風和河水的時間。
   用法：const life = Life105(T, 園區 kit); scene.add(life.root); 每格呼叫 life.update(dt, {hour, now, open, night, wind, rain, crowd, show})。
   座標：店中心為原點，+z 是店前，單位公尺。環道圓心在原點，角度 0 在店正前方、90 在右邊隧道。車輛一律靠右。
   哪些是有依據的、哪些是估的：
   - 公車班距：擁有者 2026-12-31 要「常常經過」，每個方向 4～6 分鐘一班、錯開半班，等於兩三分鐘就有一台（真的公車約 7～20 分）。
   - 鳥：家燕每秒約 11 公尺、雁鴨約 17、麻雀約 9；日出離巢、日落回巢，白天在樹和河邊覓食；晚上、大雨、強風不飛。
   - 風：照蒲福風級，每秒 1.6 公尺以下幾乎不動，3.4 起小枝搖，8 以上整棵小樹擺。
   - 生豆實際大約一週一次、廚餘一天一次，照實排的話幾乎看不到，所以班次縮短成十幾分鐘一趟；客人停車時間也縮短。 */
window.Life105 = function (T, k) {
    const D = Math.PI/180, TAU = Math.PI*2, R = Math.random;
    const root = new T.Group(); root.name = '園區動態';
    const pick = a => a[Math.floor(R()*a.length)], span = (a, b) => a + (b - a)*R();
    const O = new T.Object3D(), zero = new T.Matrix4().makeScale(0, 0, 0), tint = new T.Color();

    /* ---------- 輪子另外一批，開多遠就滾多少（擁有者 2026-12-31：「車子移動輪胎要滾動」） ---------- */
    const W1 = new T.Matrix4(), W2 = new T.Matrix4(), WE = new T.Euler(0, 0, 0, 'YXZ');
    function rolling({xs, zs, r, parts}, cap, to) {
        const front = Math.max(...zs), list = parts.map(([g, m]) => { const o = new T.InstancedMesh(g, m, cap*xs.length*zs.length); o.name = '輪子'; o.frustumCulled = false; o.castShadow = false; o.count = 0; to.add(o); return o; }), each = xs.length*zs.length;
        return {
            list,
            put(n, body, odo, steer) { let i = n*each; for (const x of xs) for (const z of zs) { WE.set((odo/r) % TAU, z === front ? steer : 0, 0); W1.makeRotationFromEuler(WE).setPosition(x, r, z); W2.multiplyMatrices(body, W1); for (const o of list) o.setMatrixAt(i, W2); i++; } },
            end(n) { for (const o of list) { o.count = n*each; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = true; } }
        };
    }
    /* ---------- 模型：同一種車共用一份 ---------- */
    function pool(label, cap, draw, extra) {
        const b = k.builder(label); let roll = null;
        b.many(label, c => { draw(c); roll = c.roll; }, Array.from({length:cap}, () => [0, -99, 0, 0, .0001]));
        const meshes = b.group.children.slice(); if (extra) meshes.push(...extra(cap));
        for (const m of meshes) { m.frustumCulled = false; m.castShadow = false; m.count = 0; root.add(m); }
        const spin = roll && rolling(roll, cap, root);
        let n = 0;
        return {
            meshes, start() { n = 0; },
            put(x, y, z, yaw, s = 1, pitch = 0, roll = 0, odo = 0, steer = 0) {
                if (n >= cap) return -1;
                O.position.set(x, y, z); O.rotation.set(pitch, yaw, roll, 'YXZ'); O.scale.setScalar(s); O.updateMatrix();
                for (const m of meshes) m.setMatrixAt(n, O.matrix);
                if (spin) spin.put(n, O.matrix, odo, steer);
                return n++;
            },
            end() { for (const m of meshes) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } if (spin) spin.end(n); }
        };
    }
    const paint = ['#f4f4f2', '#c6c9cd', '#25272b', '#f4f4f2', '#8b9096', '#25272b'];
    // 遠看的輪子：黑胎、銀色輪圈、五個深色孔，轉起來看得出在滾
    const wheels = (c, xs, zs, r = .33) => {
        const b = k.builder('輪'); b.geo('black', new T.CylinderGeometry(r, r, .22, 20).rotateZ(Math.PI/2)); b.geo('steel', new T.CylinderGeometry(r*.64, r*.64, .25, 16).rotateZ(Math.PI/2));
        for (let i = 0; i < 5; i++) b.geo('dark', new T.BoxGeometry(.262, r*.26, r*.2).translate(0, r*.4, 0).rotateX(i*TAU/5));
        c.roll = {xs, zs, r, parts:b.done().children.map(m => [m.geometry, m.material])};
    };
    const carSide = (width, glass = false) => {
        const s = new T.Shape();
        if (glass) {
            s.moveTo(-1.55, .79); s.lineTo(-1.10, 1.08); s.quadraticCurveTo(-.92, 1.29, -.60, 1.29);
            s.lineTo(.58, 1.29); s.quadraticCurveTo(.88, 1.28, 1.10, 1.08); s.lineTo(1.55, .79); s.closePath();
        } else {
            s.moveTo(-2.22, .24); s.lineTo(-1.85, .24); s.lineTo(-1.85, .34); s.absarc(-1.42, .34, .43, Math.PI, 0, true);
            s.lineTo(.97, .34); s.absarc(1.40, .34, .43, Math.PI, 0, true);
            s.lineTo(2.22, .26); s.lineTo(2.08, .62); s.lineTo(1.55, .79); s.lineTo(-1.55, .79); s.lineTo(-2.10, .60); s.closePath();
        }
        const g = new T.ExtrudeGeometry(s, {depth:width, bevelEnabled:false, curveSegments:5});
        g.translate(0, 0, -width/2); g.rotateY(Math.PI/2); return g;
    };
    const bodyPaint = k.mat.white.clone(); bodyPaint.name = 'carPaint'; bodyPaint.color.set('#ffffff');
    const carPool = pool('園區轎車', 24, c => {
        c.box('footShade', 0, .012, 0, 2.05, .004, 4.75);
        c.box('black', 0, .24, 0, 1.46, .18, 3.10);
        c.geo('black', carSide(1.62, true));
        c.box('white', 0, 1.31, -.03, 1.68, .06, 1.18);
        for (const x of [-.80, .80]) for (const z of [-1.15, 1.12]) c.geo('black', new T.BoxGeometry(.028, .42, .035).rotateX(-Math.sign(z)*.18).translate(x, .99, z));
        c.box('light', 0, .46, 2.24, 1.42, .06, .018); c.box('red', 0, .59, -2.211, 1.22, .045, .018);
        wheels(c, [-.78, .78], [-1.42, 1.40], .30);
    }, cap => {                                             // 車身單獨一批，每台自己的顏色
        const b = k.builder('車身'); b.geo('white', carSide(1.84));
        const m = new T.InstancedMesh(b.done().children[0].geometry, bodyPaint, cap); m.name = '園區轎車'; m.receiveShadow = true;
        for (let i = 0; i < cap; i++) m.setColorAt(i, tint.set(paint[0]));
        return [m];
    });
    const carBody = carPool.meshes[carPool.meshes.length - 1];
    const busPool = pool('低地板電動公車', 5, c => {
        c.box('footShade', 0, .012, 0, 2.7, .004, 9.9);
        c.round('white', 0, .28, 0, 2.46, 2.72, 9.5, .28);
        c.round('black', 0, 1.18, 0, 2.485, 1.12, 9.52, .285);       // 整圈深色玻璃
        c.round('grey', 0, 3.0, -.4, 1.9, .2, 6.2, .3);              // 車頂電池
        c.box('light', 0, 2.44, 4.755, 1.5, .24, .02);               // 路線燈
        for (const x of [-.86, .86]) { c.box('light', x, .62, 4.755, .42, .1, .02); c.box('red', x, .66, -4.755, .4, .12, .02); }
        for (const z of [2.9, -.5]) { c.box('dark', -1.236, .36, z, .02, 2.05, 1.25); c.box('steel', -1.247, .36, z, .012, 2.05, .035); }   // 右側前後兩道門（車頭朝 +z，右手邊是 -x）
        wheels(c, [-1.12, 1.12], [-3.0, 3.1], .46);
    });
    // 每種收運車只會同時出現一台。未派車前不建模型，離場就整組隱藏。
    let truckDark = 0, truckStep = 0;
    function freightPool(kind, label) {
        let model, opening = 0, speed = 0, pitch = 0, sink = 0;
        return {
            start() { if (model) model.group.visible = false; },
            put(v) {
                if (!model) {
                    model = design.freight(kind, k.mat.steel);
                    model.group.name = label;
                    root.add(model.group);
                }
                const g = model.group, dt = truckStep;
                g.visible = true;
                g.position.set(v.x, 0, v.z);
                g.rotation.y = v.yaw;
                // 司機走到車尾中央後才展開，最後一次空手回來先關好再繞回座位。
                const h = haul?.v === v ? haul : null;
                const working = h && (h.step === 'cab' || h.step === 'tail') && h.t > 0;
                const unloading = h && h.step !== 'seat' && (h.step !== 'cab' || working)
                    && !(h.step === 'tail' && !h.left && h.t > 4);
                opening += Math.max(-dt, Math.min(dt, (unloading ? 1 : 0) - opening));
                const reverse = v.legs[v.i].back && !h && v.v > .01;
                const accel = (v.v - speed)/Math.max(dt, .001);
                const blend = 1 - Math.exp(-dt*7);
                pitch += (Math.max(-.007, Math.min(.007, accel*(reverse ? .003 : -.003))) - pitch)*blend;
                sink += ((working ? .012*(1 - Math.cos(h.t*3)) : 0) - sink)*blend;
                model.pose(v.odo, v.steer, opening*opening*(3 - 2*opening), truckDark,
                    v.v < .05 || accel < -.15, !!reverse, pitch, sink);
                speed = v.v;
            },
            end() { if (model && !model.group.visible) opening = speed = pitch = sink = 0; }
        };
    }
    const beanPool = freightPool('goods', '生豆貨車'), wastePool = freightPool('food', '廚餘收運車'), trashPool = freightPool('trash', '垃圾回收車');
    const coldPool = pool('冷藏箱', 1, c => { c.round('white', 0, 0, 0, .52, .34, .38, .05); c.box('steel', 0, .30, 0, .53, .02, .39); });
    // 三樓倉庫的貨用推車送，造型跟店裡同一份
    const truck = window.Stores105 ? Object.fromEntries(Object.entries(window.Stores105(k)).map(([n, f]) => [n, pool('送貨-' + n, n === 'truck' ? 1 : 4, f)])) : {};
    const sackPool = pool('生豆麻袋與廚餘桶', 8, c => c.round('kraft', 0, 0, 0, .62, .26, .42, .12));
    const binPool = pool('園區廚餘桶', 4, c => { c.round('dark', 0, .06, 0, .5, .82, .5, .08); c.round('green', 0, .88, 0, .53, .06, .53, .08); });
    const armPool = pool('後場柵欄', 2, c => { for (let i = 0; i < 7; i++) c.box(i%2 ? 'white' : 'red', 0, -.05, .54 + i*1.08, .12, .1, 1.08); });

    /* ---------- 地下室的車（擁有者 2026-12-31：兩台一樣的箱型車、大型休旅車、跑車、小型掀背車）：
       造型在 cars.js，自己畫的、沒有品牌。跑車、休旅車、小車是員工開來的，箱型車是公司的，固定停著 ---------- */
    const staffRoot = new T.Group(); staffRoot.name = '員工的車';
    const still = new T.Group(); still.name = '固定停放'; staffRoot.add(still);
    const design = window.Cars105(T), look0 = {paint:'black', silver:'steel', slate:'dark'}, dressed = [];
    const own = (name, d, spots) => {
        const cap = spots ? spots.length : 1, to = spots ? still : staffRoot, meshes = [], shade = k.builder(name); shade.box('footShade', 0, .012, 0, 2*d.wheel.xs[1] + .42, .004, 2*Math.max(...d.wheel.zs) + 1.9);
        const mesh = (g, m, key) => { const o = new T.InstancedMesh(g, m, cap); o.name = name; o.frustumCulled = false; o.receiveShadow = key !== 'glass'; if (key === 'glass') o.renderOrder = 1; o.count = 0; to.add(o); meshes.push(o); if (key) dressed.push([o, key]); };
        { const s = shade.done().children[0]; mesh(s.geometry, s.material); }
        for (const key in d.parts) mesh(d.parts[key], k.mat[look0[key] || key], key);
        const keys = Object.keys(d.wheel.parts), spin = rolling({...d.wheel, parts:keys.map(key => [d.wheel.parts[key], k.mat[key]])}, cap, to); keys.forEach((key, i) => dressed.push([spin.list[i], key]));
        let n = 0; const pool = {
            start() { n = 0; },
            put(x, y, z, yaw, s = 1, pitch = 0, roll = 0, odo = 0, steer = 0) { O.position.set(x, y, z); O.rotation.set(pitch, yaw, roll, 'YXZ'); O.scale.setScalar(s); O.updateMatrix(); for (const m of meshes) m.setMatrixAt(n, O.matrix); spin.put(n, O.matrix, odo, steer); return n++; },
            end() { for (const m of meshes) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } spin.end(n); }
        };
        if (spots) { pool.start(); for (const [x, z, yaw] of spots) pool.put(x, -3.8 + .015, z, yaw); pool.end(); }
        return pool;
    };
    // 車位由左到右（擁有者 2027-01-01）：大型休旅車、跑車、小型掀背車、箱型車 1、箱型車 2。改這裡要一起改 crew.js 的 BAY
    const fleet = [
        { name:'跑車', bay:4.17, side:12.9, pool:own('跑車', design.sport) },
        { name:'大型休旅車', bay:1.67, side:11, pool:own('大型休旅車', design.suv) },
        { name:'小型掀背車', bay:8, side:14.2, pool:own('小型掀背車', design.mini) }
    ];
    own('箱型車', design.van, [[11.83 - 8, 9.75, Math.PI], [14.33 - 8, 9.75, Math.PI]]);
    // 地下室的細緻材質載好後換上；dry＝只列出要先準備的 [幾何, 材質]
    const dressCars = (mats, dry) => { const list = []; for (const [o, key] of dressed) if (mats[key]) { if (dry) list.push([o.geometry, mats[key]]); else o.material = mats[key]; } return list; };
    // 坡道高度：頭尾 4 公尺較緩，跟 shell.js 的坡面同一組數字
    const DROP = 3.8, RAMP = [[0, 0], [4, DROP/12], [24, DROP*11/12], [28, DROP]];
    const depth = z => { const s = -8 - z; if (s <= 0) return -DROP; for (let i = 1; i < 4; i++) if (s < RAMP[i][0]) { const [a, h] = RAMP[i - 1], [b, u] = RAMP[i]; return h + (u - h)*(s - a)/(b - a) - DROP; } return 0; };

    /* ---------- 路線 ---------- */
    const ring = (r, a, b, step = 3) => { const n = Math.max(1, Math.ceil(Math.abs(b - a)/step)); return Array.from({length:n + 1}, (_, i) => { const d = (a + (b - a)*i/n)*D; return [r*Math.sin(d), r*Math.cos(d)]; }); };
    const arc = (cx, cz, r, a, b, step = 9) => ring(r, a, b, step).map(([x, z]) => [cx + x, cz + z]);
    // 折線的轉角修成圓弧；第三個數字是轉角半徑
    function route(pts) {
        const P = [];
        pts.forEach((p, i) => {
            const a = pts[i - 1], c = pts[i + 1];
            if (!a || !c || !p[2]) { P.push([p[0], p[1]]); return; }
            const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lc = Math.hypot(c[0] - p[0], c[1] - p[1]), d = Math.min(p[2], la*.98, lc*.98);
            const s = [p[0] + (a[0] - p[0])*d/la, p[1] + (a[1] - p[1])*d/la], e = [p[0] + (c[0] - p[0])*d/lc, p[1] + (c[1] - p[1])*d/lc];
            for (let j = 0; j <= 8; j++) { const t = j/8, u = 1 - t; P.push([u*u*s[0] + 2*u*t*p[0] + t*t*e[0], u*u*s[1] + 2*u*t*p[1] + t*t*e[1]]); }
        });
        const Q = [P[0]], L = [0];
        for (const p of P.slice(1)) { const q = Q[Q.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > .05) { Q.push(p); L.push(L[L.length - 1] + d); } }
        return {Q, L, len:L[L.length - 1]};
    }
    function at(r, s, out) {
        const {Q, L} = r; let lo = 0, hi = L.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; }
        const t = (s - L[lo])/(L[hi] - L[lo]);               // 兩端允許往外延伸
        out[0] = Q[lo][0] + (Q[hi][0] - Q[lo][0])*t; out[1] = Q[lo][1] + (Q[hi][1] - Q[lo][1])*t; return out;
    }
    const IN_R = [[122, -1.75], [74.5, -1.75, 7]], IN_L = [[-122, 1.75], [-80, 1.75, 8]];
    const OUT_L = [[-74.5, -1.75, 7], [-122, -1.75]], OUT_R = [[80, 1.75, 8], [122, 1.75]];
    const OUTER = 77.75, INNER = 74.25;
    const BUS = [
        // 左邊隧道進來 → 外側車道 → 外圈左站 → 右邊隧道出去
        { stop:[...IN_L, ...ring(OUTER, -80, -42), ...ring(80.9, -34.5, -26.5)], go:[...ring(80.9, -26.5, -22), ...ring(OUTER, -14, 80), ...OUT_R], at:[80.9, -28], platform:83.3, side:-1 },
        // 右邊隧道進來 → 內側車道 → 內圈右站 → 左邊隧道出去
        { stop:[...IN_R, ...ring(INNER, 84, 42), ...ring(71.1, 34.5, 26.5)], go:[...ring(71.1, 26.5, 22), ...ring(INNER, 14, -84), ...OUT_L], at:[71.1, 28], platform:68, side:1 }
    ].map(b => ({...b, stop:route(b.stop), go:route(b.go)}));
    // 店後雙線道（park.js 第 6 節）：靠右走，進場 x=0.6、出場 x=3.65
    const IN = .6, OUT = 3.65;
    const rear = [[122, -1.75], [82, -1.75, 8], ...ring(OUTER, 99, 174), [IN, -77.4, 6], [IN, -64]];
    const away = [[OUT, -69.5], [OUT, -77.2, 6], ...ring(OUTER, 186, 260), [-82, -1.75, 8], [-122, -1.75]];
    // 送貨車停右邊倒車道（靠貨梯門），收運車停左邊（靠廚餘門）：往前繞一圈單行道，車頭就朝外，再直線倒車約 11.5 公尺到門前。
    // walk：下車 → 車尾；haul：車尾 → 門口
    const loop = (x, s) => { const cx = x + s*7.6; return [
        [...rear, [IN, -47, 9], ...arc(cx, -39.4, 7.6, s*180, s*90, 6), ...arc(cx, -27, 7.6, s*90, -s*90, 6), [x, -28.8]],
        [[x, -28.8], [x, -17.3]], [[x, -17.3], [x, -43, 6], [OUT, -53, 6], [OUT, -69.5]], away]; };
    const JOBS = {
        goods: { cab:[[8.75, -19], [8.7, -13.3, .5], [10.2, -12.9]], haul:[[10.2, -12.9], [10.2, -9.3, 1], [6.5, -9.3, .6], [6.5, -8.4]],
            legs:loop(10.2, 1) },
        waste: { cab:[[-6.45, -19], [-6.5, -13.3, .5], [-5, -12.9]], haul:[[-5, -12.9], [-5, -9.3, 1], [2.25, -9.3, .6], [2.25, -8.4]],
            legs:loop(-5, -1) }
    };
    // 時刻表（台北時間，days 0 是星期日）。slip 是每天前後差幾分鐘，同一天固定；inside 是司機每趟在門裡幾秒（乾貨、生豆要上三樓）。
    // 收運趁員工還在、廚房收完時來，才有人交接（GPT 建議，Claude 採用）
    // stock：看三樓倉庫剩多少才來（擁有者 2026-12-31），一趟送一種，白天九點到晚上九點前收貨
    const PLAN = [
        { name:'冷藏：鮮奶、雞蛋、水果', job:'goods', pool:beanPool, hold:'cold', trips:3, inside:40, slip:10, at:9.5, days:[1,2,3,4,5,6] },
        { name:'三樓倉庫補貨：麵粉、生豆、包材', job:'goods', pool:beanPool, hold:'truck', trips:3, inside:20, slip:0, at:9, days:[], stock:true },
        { name:'廚餘', job:'waste', pool:wastePool, hold:'bin', trips:2, inside:14, slip:5, at:21 + 40/60, days:[0,1,2,3,4,5,6] },
        { name:'垃圾和回收', job:'waste', pool:trashPool, hold:'bin', trips:2, inside:14, slip:5, at:21 + 55/60, days:[1,2,4,5,6] }
    ];
    for (const j of Object.values(JOBS)) { j.legs = j.legs.map(route); j.back = [...j.haul].reverse(); }
    for (const f of fleet) {                                // 車頭朝車道停；進來時先開過頭再倒車入格
        const x = f.bay - 8, sx = f.side - 8;
        f.out = [[[x, 9.75], [x, 3.6, 2.5], [OUT, -1.2, 2.5], [OUT, -4.2]], [[OUT, -4.2], [OUT, -69.5]], away].map(route);
        f.come = [[...rear.slice(0, -1), [IN, -13]], [[IN, -13], [IN, 2, 3.8], [sx, 2]], [[sx, 2], [x, 2, 3.8], [x, 9.75]]].map(route);
        f.state = 'home';
    }
    let doorUp = 0;

    // 停車格：左右各九格，車頭朝車道；倒車入庫、往前開出去
    const slots = [1, -1].flatMap(s => [...[16.75, 19.25, 21.75, 29.25].map(z => [45.1, z]), ...[27.75, 30.25, 32.75].map(z => [33.6, z])].map(([x, z]) => {
        const X = s*x, inLane = s > 0 ? 32.4 : 35.9, outLane = s > 0 ? 35.9 : 32.4, lx = X + (x > 40 ? -s*7.55 : s*7.7);       // 靠車道遠側走，車身擺正了才進格
        const enter = s > 0 ? [...IN_R, ...ring(INNER, 84, 68), [66.8, inLane, 5]] : [...IN_L, ...ring(OUTER, -80, -68), [-69, inLane, 5]], hold = s*56, tight = s < 0 && z > 26 ? 1 : 0, px = x > 40 ? lx - .75*tight : lx - s*.15 + .6*tight;     // 左邊靠出口的幾格，轉彎空間比較小
        const exit = s > 0 ? [[65, outLane, 5], ...ring(INNER, 57, -84), ...OUT_L] : [[-66.8, outLane, 5], ...ring(INNER, -68, -84), ...OUT_L];
        return { s, x:X, z, yaw:x > 40 ? -s*Math.PI/2 : s*Math.PI/2, car:null,
            near:route([...enter, [hold, inLane]]), come:route([[hold, inLane], [lx, inLane, 4], [lx, z - 6.2]]), back:route([[lx, z - 6.2], [lx, z, 3.7], [X, z]]),
            pull:route(x < 40 && s < 0 && z > 30 ? [[X, z], [X - 7.3, z, 2.5], [X - 11.5, outLane, 2.5], [-57, outLane]] : [[X, z], [px, z, x > 40 ? 3.7 - .5*tight : 2.4], [px, outLane, 3.6], [s*57, outLane]]), off:route([[s*57, outLane], ...exit]) };
    }));

    /* ---------- 車輛 ---------- */
    const cars = [], _a = [0, 0], _b = [0, 0], _c = [0, 0], _d = [0, 0];
    function vehicle(kind, legs, o) { const v = Object.assign({kind, legs, i:0, s:0, v:0, half:kind === 'car' ? 2.35 : kind === 'bus' ? 4.8 : 3.2, axle:kind === 'bus' ? 3 : 1.5, hold:0, pass:0, x:0, z:0, yaw:0, odo:0, steer:0, parked:false}, o);
        // 隧道口已經有車就排在後面，不會疊在一起出現
        const p = legs[0].r.Q[0]; if (Math.abs(p[0]) > 110) for (const c of cars) if (!c.parked && Math.abs(c.z - p[1]) < 2 && c.x*p[0] > 0 && Math.abs(c.x) > 96) v.s = Math.min(v.s, Math.abs(p[0]) - Math.abs(c.x) - c.half - v.half - 4);
        place(v); cars.push(v); return v; }
    function place(v) {
        const g = v.legs[v.i]; at(g.r, v.s - v.axle, _a); at(g.r, v.s + v.axle, _b);
        v.x = (_a[0] + _b[0])/2; v.z = (_a[1] + _b[1])/2;
        v.yaw = Math.atan2(_b[0] - _a[0], _b[1] - _a[1]) + (g.back ? Math.PI : 0);
        // 前輪朝著路彎的方向轉
        { const s = v.s + (g.back ? -v.axle : v.axle); at(g.r, s - .5, _c); at(g.r, s + .5, _d); const w = Math.atan2(_d[0] - _c[0], _d[1] - _c[1]) + (g.back ? Math.PI : 0) - v.yaw; v.steer = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(w), Math.cos(w)))); }
        if (v.kind === 'staff') { const p = depth(_a[1]), q = depth(_b[1]); v.y = (p + q)/2; v.pitch = -Math.atan2(q - p, 2*v.axle)*(g.back ? -1 : 1); }
    }
    // 中間那段路口一次只讓一邊過：貨車轉進、轉出單行道時員工車在外面等，員工車經過時貨車等（GPT 複查抓到會擦撞）
    function junction(v) {
        const g = v.legs[v.i]; let stop = 99;
        if (v.kind === 'van' || v.kind === 'staff') {
            const van = v.kind === 'van', out = van ? v.i === 2 : v.fleet.state === 'out', go = van ? v.i === (out ? 2 : 0) : v.i === (out ? 1 : 0);
            const e = !go ? 99 : out ? v.z + (van ? 36 : 35) - v.half : Math.abs(v.x - IN) < 1.2 ? -58 - v.z - v.half : 99;       // 還有幾公尺進卸貨坪
            if (v.yard && (out ? v.z < -62 : van ? v.z > -56 && Math.abs(v.x - 2.1) > 11 : v.z > -35)) { v.yard = false; v.passed = v.i; }
            else if (!v.yard && v.passed !== v.i && e < 14 && e > -20) {
                if (cars.some(o => o.yard && o.kind !== v.kind && !o.gone)) stop = Math.max(0, e); else if (e < 5) v.yard = true;
            }
        }
        return stop;
    }
    // 前面有車或有人就慢下來。回傳還有幾公尺可以走
    function room(v) {
        const g = v.legs[v.i], dir = v.yaw + (g.back ? Math.PI : 0), sx = Math.sin(dir), cz = Math.cos(dir); let free = 99, must = 99; if (!root.visible) return junction(v);
        const deep = o => o.kind === 'staff' && o.z > -38, low = deep(v);     // 在坡道、地下室裡的，跟地面上的互不相干     // must：前車和行人，等再久也不能硬過
        for (const o of cars) {
            if (o === v || o.parked || deep(o) !== low || g.crossing && Math.cos(o.yaw - v.yaw) < .3) continue;       // 已經開始左轉就一次轉完，不停在路中間
            const dx = o.x - v.x, dz = o.z - v.z, f = dx*sx + dz*cz, l = Math.abs(dx*cz - dz*sx);
            if (f > 0 && f < 22 && l < 1.9 + (f > 12 ? -.5 : 0)) { const d = f - v.half - o.half - 1.6; if (Math.cos(o.yaw - v.yaw) > .7 && !g.back) must = Math.min(must, d); else free = Math.min(free, d); }
        }
        // 西側進場車左轉前會橫越內環。距停等點 14 公尺開始減速，讓內環直行車先通過。
        // 留 8 秒穿越空檔；一旦前進越過停等點，繼續駛離路口，不在兩線之間反覆停車。
        if (v.lot === -1 && v.i === 0 && !g.gate && !g.crossing && v.x < -56) {
            const toLine = g.r.len - v.s - 23.5;      // 停在外側車道裡等，車頭不伸進內側車道
            if (toLine < 14) {
                if (cars.some(o => o !== v && !o.parked && !o.gone && o.lot === -1 && o.legs[o.i].out && o.z < 60) ||       // 正從停車場開出來的車先走
                    cars.some(o => o !== v && !o.parked && !o.gone && o.x < -8 && o.x > -72 &&
                    o.z > 25 && o.z < 68 && Math.cos(o.yaw) < 0 && Math.abs(Math.hypot(o.x,o.z)-INNER)<1.5))
                    must = Math.min(must, toLine);
                else if (toLine < .5) g.crossing = true;
                else must = Math.min(must, toLine + 3);      // 沒車也先慢下來，突然有直行車才煞得住
            }
        }
        must = Math.min(must, junction(v));
        // 要從同一個出口離開的車：照離出口的距離排隊，匯流時後面的讓前面的
        const rem = g.r.len - v.s, end = g.r.Q[g.r.Q.length - 1];
        if (Math.abs(end[0]) > 110 && !low) for (const o of cars) {
            if (o === v || o.parked || o.gone) continue; const q = o.legs[o.i], e = q.r.Q[q.r.Q.length - 1], d = rem - (q.r.len - o.s);
            if (e[0] === end[0] && e[1] === end[1] && Math.hypot(o.x - v.x, o.z - v.z) < 24 && (d > 0 || (d === 0 && cars.indexOf(o) < cars.indexOf(v)))) must = Math.min(must, d - v.half - o.half - 1.6);
        }
        { const z = toZebra(v) - v.half - 3.4; if (z > -1.2 && z < 30 && walkers.some(w => w.fade > .2 && onZebra(w.x - 8, w.y - 8))) must = Math.min(must, Math.max(0, z)); }
        if (!v.inLot && !low) for (const w of walkers) {
            const dx = w.x - 8 - v.x, dz = w.y - 8 - v.z, f = dx*sx + dz*cz, l = Math.abs(dx*cz - dz*sx);
            if (f > 0 && f < 16 && l < (f < 6 ? 2.3 : 1.7) && !w.wait) must = Math.min(must, f - v.half - 1.8);
        }
        return v.pass > 0 ? must : Math.min(free, must);
    }
    // 停車場車道一次只給一台車，或給走路的人：有人在車道上車先不動；車在移動時人在外面等
    const inAisle = (x, z, side) => x*side > 33 && x*side < 43.3 && z > 16.5 && z < 35.5;
    const waited = side => walkers.some(w => w.kerb > 10 && (w.x - 8)*side > 0);      // 有人在車道邊等超過十秒，下一台車先讓他
    const lotFree = v => { v.asking = true; return !waited(v.lot) && !cars.some(o => o !== v && !o.parked && o.inLot === v.lot) && !walkers.some(w => inAisle(w.x - 8, w.y - 8, v.lot)); };
    const lotShut = (side, w) => cars.some(o => !o.parked && (o.inLot === side || (o.asking && o.lot === side && !(w.kerb > 10))));
    // 匯入環道：後面來車離 60 公尺以上才出去；正要轉進停車場的也先讓
    const clearRing = (x, z, d) => !cars.some(o => { if (o.parked || o.kind === 'staff' && o.z > -38) return false; const r = Math.hypot(o.x, o.z), l = Math.hypot(o.x - x, o.z - z), to = (x - o.x)*Math.sin(o.yaw) + (z - o.z)*Math.cos(o.yaw) > 0;
        return r > 71 && (o.v > .5 ? l < (to ? 60 : d) : l < 14 && to) || o.i === 0 && o.lot && o.x*x > 0 && Math.abs(o.x) > 58 && r > 66 && l < 26; });
    // 店前斑馬線：有人在上面，車停在線前；車離得夠遠，人才踏出去
    const onZebra = (x, z) => z > 72.3 && z < 79.7 && Math.abs(x) < 4;
    const toZebra = v => { const r = Math.hypot(v.x, v.z); return v.z > 40 && r > 70 && r < 83 ? -v.x*Math.sign(Math.sin(v.yaw)) : 999; };      // 還有幾公尺到斑馬線，過了是負的
    function drive(v, dt) {
        const g = v.legs[v.i];
        if (g.ask) { if (!lotFree(v)) { v.v = 0; return; } g.ask = false; v.asking = false; v.inLot = v.lot; }
        if (g.door) { if (doorUp < .97) { v.v = 0; return; } g.door = false; }
        if (v.rest > 0) { if (v.board) boarding(v, dt); v.rest -= dt; v.v = 0; if (v.rest > 0) return; if (g.done) g.done(v); next(v); return; }
        if (g.gate && root.visible && v.s > g.r.len - .05 && !clearRing(...g.gate)) { v.v = 0; return; }
        // 彎道、停車場裡開慢；快到終點先煞車
        at(g.r, v.s, _a); at(g.r, v.s + 2, _b); const h0 = Math.atan2(_b[0] - _a[0], _b[1] - _a[1]);
        at(g.r, Math.min(g.r.len, v.s + 7), _a); at(g.r, Math.min(g.r.len, v.s + 7) + 2, _b); const h1 = Math.atan2(_b[0] - _a[0], _b[1] - _a[1]);
        const bend = Math.abs(((h1 - h0 + Math.PI*3) % TAU) - Math.PI);
        let want = g.back ? (v.kind === 'van' ? 2.2 : 1.3) : Math.hypot(v.x, v.z) < 66 ? 3.4 : bend > .35 ? 4 : 8.3;     // 環道時速 30、停車場 12
        const rest = g.through ? 99 : g.r.len - v.s;
        want = Math.min(want, Math.sqrt(2*1.5*Math.max(0, rest)) + .15);
        const free = room(v);
        if (free < 14) want = Math.min(want, Math.max(0, free*.55));
        if (want < .1 && rest > .3) { if ((v.hold += dt) > 9) { v.hold = 0; v.pass = 3; } } else v.hold = 0;       // 互相讓太久就慢慢過
        if (v.pass > 0) { v.pass -= dt; want = Math.min(want, 1.2); }
        v.v += Math.max(-3.2*dt, Math.min(1.5*dt, want - v.v)); v.v = Math.max(0, v.v);
        v.s += v.v*dt; v.odo += (g.back ? -1 : 1)*v.v*dt;
        if (v.s >= g.r.len - .06) { v.s = g.r.len; place(v); if (g.gate && root.visible && !clearRing(...g.gate)) return; if (g.rest) { v.rest = g.rest; if (g.arrive) g.arrive(v); } else { if (g.done) g.done(v); next(v); } return; }
        place(v);
    }
    function next(v) { if (++v.i >= v.legs.length) { v.gone = true; return; } v.s = 0; if (v.legs[v.i].out) v.inLot = 0; if (!v.legs[v.i].smooth) v.v = Math.min(v.v, 3); place(v); }

    /* ---------- 走路的人：由 crew.js 畫，座標用平面圖（店中心 +8） ---------- */
    const walkers = []; let wetNow = false, pour = false;      // 有下雨、下大雨（雨量是 0～1）
    let look = () => ({size:1, speed:1.1, hair:1, shirt:'white', pants:'black', shoes:'black'});
    function walk(pts, o = {}) {
        const w = Object.assign({floor:1, park:1, id:200 + Math.floor(R()*9999), x:pts[0][0] + 8, y:pts[0][1] + 8, dh:0, yaw:0, fade:0, walk:0, beat:R()*6, sit:0, work:0, carry:'', picks:[], seatIdx:-1, wait:false, off:0}, look(o.child), o, {route:route(pts), s:0});
        walkers.push(w); return w;
    }
    function stroll(w, dt) {
        if (w.later > 0) { w.later -= dt; w.walk = Math.max(0, w.walk - dt*5); w.wait = true; if (w.s === 0 && w.fade < 1 && !w.seen) w.fade = 0; else w.seen = true; return; }
        if (w.s >= w.route.len && w.group) {                 // 在噴水池邊停留：坐下、拍照、看水，由 fountainGoers 決定待多久
            const on = w.group.state === 'stay', p = w.spot, f = p && Math.atan2(p.face[0] - p.at[0], p.face[1] - p.at[1]);
            w.wait = true; w.walk = Math.max(0, w.walk - dt*5); w.fade = Math.min(1, w.fade + dt*2);
            if (!p) return;
            const turn = ((f - w.yaw + Math.PI*3) % TAU) - Math.PI; w.yaw += turn*Math.min(1, dt*5);
            const ready = on && Math.abs(turn) < .25; w.pose = ready ? p.pose : '';
            w.sit = Math.max(0, Math.min(1, w.sit + (ready && p.sit ? dt : -dt)*2.4)); if (p.sit && on) w.carry = '';
            w.act = p.sit ? w.likes : '';
            if (p.sit) { w.x = p.at[0] + (p.sit[0] - p.at[0])*w.sit + 8; w.y = p.at[1] + (p.sit[1] - p.at[1])*w.sit + 8; w.dh = p.up*w.sit; }
            return;
        }
        if (w.s >= w.route.len) {
            if (!w.stay) { w.fade -= dt*1.6; if (w.fade <= 0) { w.gone = true; if (w.done) w.done(); } }
            w.wait = true; w.walk = Math.max(0, w.walk - dt*5); return;
        }
        // 過環道和停車場車道前先看車
        w.fade = Math.min(1, w.fade + dt*2); w.wait = false;
        const x0 = w.x - 8, z0 = w.y - 8;
        if (Math.abs(x0) > 28 && Math.abs(x0) < 46) {
            const side = Math.sign(x0); at(w.route, Math.min(w.route.len, w.s + .7), _a);
            if (!inAisle(x0, z0, side) && inAisle(_a[0], _a[1], side) && lotShut(side, w)) { w.kerb = (w.kerb || 0) + dt; w.wait = true; w.walk = Math.max(0, w.walk - dt*5); return; }
        }
        w.kerb = 0; const zebra = onZebra(x0, z0);
        if (!zebra) { at(w.route, Math.min(w.route.len, w.s + .6), _a);
            if (onZebra(_a[0], _a[1]) && cars.some(c => { if (c.parked) return false; const z = toZebra(c); return z > -c.half - 3 && z < c.half + 3.6 + (c.v > .3 ? 13 : 0) && (c.v > .3 || z < c.half + 3); })) { w.wait = true; w.walk = Math.max(0, w.walk - dt*5); return; } }
        if (!zebra && cars.some(c => { if (c.parked) return false; const d = Math.hypot(c.x - x0, c.z - z0);
            if (c.v < .15) return false; return d < (c.v > 2 ? 9 : 6) && (c.x - x0)*Math.sin(w.yaw) + (c.z - z0)*Math.cos(w.yaw) > -.5; }) && (w.held = (w.held || 0) + dt) < 14) { w.walk = Math.max(0, w.walk - dt*5); return; }
        // 前面有人就讓一下，讓太久就側身過去
        let queue = false;                                    // 前面的人在車道邊等車：排在後面，不擠過去
        if (!zebra && !(w.slip > 0) && walkers.some(o => { if (o === w || o.fade < .3 || o.group && o.group === w.group) return false; const dx = o.x - w.x, dz = o.y - w.y, d = dx*dx + dz*dz;
            const same = Math.cos(o.yaw - w.yaw) > .3, line = o.kerb > 0 || o.behind; if (d < (wetNow && !w.driver ? (line && same ? .9 : .8) : line && same ? .5 : .3) && dx*Math.sin(w.yaw) + dz*Math.cos(w.yaw) > .12 && (o.walk < .3 || same || o.id > w.id)) { if (line && same) queue = true; return true; } return false; })) {
            w.walk = Math.max(0, w.walk - dt*5); w.behind = queue; if (!queue && (w.jam = (w.jam || 0) + dt) > 1.6) { w.jam = 0; w.slip = 2.4; w.dodge = ((w.off || 0) > .2 ? -.62 : .62)*(wetNow ? 1.5 : 1); } return;
        }
        w.slip = Math.max(0, (w.slip || 0) - dt); w.jam = 0; w.behind = false;
        if (w.walk > .5) w.held = 0;
        const pass = w.slip > 0, left = w.route.len - w.s; w.lane = (w.lane || 0) + Math.max(-dt*.8, Math.min(dt*.8, (pass ? w.dodge : 0) - (w.lane || 0)));      // 超過別人時往旁邊讓
        w.s = Math.min(w.route.len, w.s + w.speed*(pass ? 1.3 : 1)*dt); w.walk = Math.min(1, w.walk + dt*5); w.beat += dt*w.speed*6.4;
        at(w.route, w.s, _a); at(w.route, w.s + .6, _b);
        w.yaw = Math.atan2(_b[0] - _a[0], _b[1] - _a[1]);
        const o = ((w.off || 0) + w.lane)*Math.min(1, left/1.3, w.s/1.3);      // 並肩走，起點和終點收回來站準
        w.x = _a[0] + 8 + Math.cos(w.yaw)*o; w.y = _a[1] + 8 - Math.sin(w.yaw)*o;
    }
    const DOOR_IN = [.3, 13.8], DOOR_OUT = [-.7, 13.8];
    const plaza = (side, x) => [[x, 64], [side*1.2, 52.5], ...arc(0, 40, 9.6, side*12, side*168, 13), [side*1.2, 28]];
    // 公車站 ↔ 店門口；外圈站走斑馬線過馬路
    const stopStreet = (b, a = 28) => b.side < 0 ? [...ring(83.3, -a, -4, 4), [-1.2, 81.5, .6], [-1.2, 71]] : [...ring(68, a, 8, 4), [2, 67, 1]];
    const stopWalk = (b, a) => [...stopStreet(b, a), ...plaza(b.side, b.side*1.2)];
    const lotWalk = sl => { const e = sl.s*(Math.abs(sl.x) > 40 ? 42 : 36.9); return [[e, sl.z + 1.25], [e, 25.2, .6], [sl.s*30, 25.4], [sl.s*1.2, 25.4, 1]]; };
    const load = k2 => k2 ? pick(['bag', 'cupBag', 'cup']) : '';

    /* ---------- 公車：照時鐘發車 ---------- */
    let lastBus = [null, null];
    const headway = (h, off) => h < 6 || h >= 23 ? 0 : h >= 20 ? 6 : off ? 5 : (h >= 7 && h < 9) || (h >= 17 && h < 19) ? 4 : 5;
    /* 上下車人數（擁有者 2026-12-31：幫我決定）：跟著店裡的人潮走。白天來的比走的多，傍晚六點後慢慢反過來，打烊前只有人上車 */
    /* 打烊後店裡的人慢慢散：十點整是 1，十點十六分變 0（擁有者 2026-12-31：開車的走去開車，其他人搭公車，最後停車場是空的） */
    const EMPTY = 22.27, ebb = info => info.open ? 1 : info.hour >= 22 && info.hour < EMPTY ? (EMPTY - info.hour)/(EMPTY - 22) : 0;
    const riders = info => {
        const c = info.open ? Math.max(.35, Math.min(1.2, info.crowd)) : ebb(info) ? .6 : 0, late = Math.min(1, Math.max(0, (info.hour - 17)/4)), wet = pour ? .6 : wetNow ? .85 : 1;
        return { off:info.hour >= 21.5 ? 0 : Math.round(span(1.6, 4.6)*c*(1.15 - .75*late)*wet), line:Math.round((2 + 3*late)*c*wet + (c ? 1 : 0)) };
    };
    // 每站前門排隊：第一個離車門最近，後面的往後站。車中間的門下車
    const doorAt = (b, a) => { const r = b.side < 0 ? 82.25 : 69.75; return [r*Math.sin(b.side*a*D), r*Math.cos(b.side*a*D)]; };
    const queueAt = j => 25.1 + j*.62;                       // 度數；公車停好時前門在 24.2 度
    BUS.forEach(b => { b.q = Array(7).fill(null); b.call = 3; });
    function joinQueue(b, from, o = {}) {                    // from：走到馬路邊的路，或 null 表示已經在等
        const j = b.q.findIndex(w => !w); if (j < 0) return null;
        const street = stopStreet(b, queueAt(j)).reverse(), w = walk(from ? [...from, ...street] : [DOOR_OUT, ...stopWalk(b, queueAt(j)).reverse()], {off:span(-.4, .4), stay:true, ...o});
        w.line = b; b.q[j] = w; return w;
    }
    function lines(info, dt) {                               // 要搭車的人陸陸續續從店裡走去站牌
        BUS.forEach(b => {
            for (let j = 0; j < b.q.length; j++) { const w = b.q[j]; if (w && w.s >= w.route.len) w.yaw += (((b.side < 0 ? Math.atan2(-w.x + 8, -w.y + 8) : Math.atan2(w.x - 8, w.y - 8)) - w.yaw + Math.PI*3) % TAU - Math.PI)*Math.min(1, dt*4); }
            if ((b.call -= dt) > 0) return;
            b.call = span(14, 40); if (headway(info.hour) && b.q.filter(Boolean).length < riders(info).line) joinQueue(b, null, {carry:load(R() < .7)});
        });
    }
    // 從現在站的地方回店門口：在站牌路線上就從那一點往回走，在噴水池另一邊就沿步道繞
    function homeFrom(b, w, a) {
        const x = w.x - 8, z = w.y - 8, r = route([...stopWalk(b, a), DOOR_IN]); let best = 0, near = 1e9;
        for (let s = 0; s <= r.len; s += .5) { at(r, s, _a); const d = Math.hypot(_a[0] - x, _a[1] - z); if (d < near) { near = d; best = s; } }
        if (near > 2.5) { const c = Math.atan2(x, z - FZ)/D, side = c < 0 ? -1 : 1; return [[x, z], ...round(c, side*168), [side*1.2, 28], DOOR_IN]; }
        const pts = [[x, z]]; for (let s = best + 1; s < r.len; s += 1) { at(r, s, _a); pts.push([_a[0], _a[1]]); }
        return [...pts, DOOR_IN];
    }
    // 還有人沒走到車門，公車就等；等太久才開走，沒上到車的回去排下一班
    function boarding(v, dt) {
        const late = v.board && v.board.filter(w => !w.gone && w.s < w.route.len); if (!late || !late.length) return;
        if ((v.held = (v.held || 0) + (v.rest < 2 ? dt : 0)) < 25) { v.rest = Math.max(v.rest, 2); return; }
        late.forEach(w => { const b = v.stopAt, j = b.q.findIndex(q => !q); w.later = 0; w.ride = w.fold = false;
            if (j < 0) w.route = route(homeFrom(b, w, 25)); else { w.route = route([[w.x - 8, w.y - 8], stopStreet(b, queueAt(j))[0]]); w.stay = true; w.line = b; b.q[j] = w; } w.s = 0; });
        v.board = null;
    }
    function buses(info, minutes, off) {
        const gap = headway(info.hour, off);
        BUS.forEach((b, i) => {
            if (!gap) {                                      // 末班車過了：還在等的人走回店門口散去
                lastBus[i] = null;
                b.q.forEach((w, j) => { if (!w) return; b.q[j] = null; w.line = null; w.stay = false; w.route = route(homeFrom(b, w, queueAt(j))); w.s = 0; });
                return;
            }
            const slot = Math.floor(minutes/gap + i*.5);
            if (lastBus[i] === null) {                       // 剛打開頁面：先有人在等，外圈那站馬上有車進來
                lastBus[i] = i ? slot : slot - 1;
                for (let n = riders(info).line; n > 0; n--) { const w = joinQueue(b, null, {carry:load(R() < .7)}); if (w) { w.s = w.route.len - .01; w.fade = 1; } }
            }
            if (slot === lastBus[i]) return;
            lastBus[i] = slot;
            vehicle('bus', [{r:b.stop, rest:9, arrive:v => {
                const out = riders(info).off, boarders = [...b.q], on = b.q.map((w, j) => w && w.s >= w.route.len ? j : -1).filter(j => j >= 0);
                for (let j = 0; j < out; j++) {              // 先下後上
                    const side = b.side, a = fountainRoom(info) && R() < .4 ? 'park' : '', w = a ? null : walk([doorAt(b, 26.9), ...stopWalk(b, 26.6), DOOR_IN], {off:j%2 ? .75 : .3, um:0});
                    if (w) { w.s = 0; w.wait = true; w.later = j*1.5; } else goFountain([doorAt(b, 26.9), ...stopStreet(b, 26.6), [side*1.2, 64], [side*1.2, 52.5]], side*12, 1, j*1.5, {um:0});
                }
                on.forEach((j, n) => { const w = b.q[j]; b.q[j] = null; w.line = null; w.stay = false; w.ride = true; w.later = out*1.5 + 1 + n*1.4; w.route = route([[w.x - 8, w.y - 8], ...(n || j ? [doorAt(b, 24.2 + .35).map((c, q) => c + (q ? (b.side < 0 ? .5 : -.5) : 0))] : []), doorAt(b, 24.2)]); w.s = 0; });
                v.board = on.map(j => boarders[j]); v.stopAt = b;
                v.rest = 6 + out*1.5 + on.length*1.4 + (on.length ? 3 : 0) + (on.length > 3 ? 2 : 0);
            }}, {r:b.go}], {});
        });
    }

    /* ---------- 噴水池周圍（擁有者 2026-12-31）：有人坐、有人拍照、有人看水、有人散步 ---------- */
    const FZ = 40, pol = (a, r) => [r*Math.sin(a*D), FZ + r*Math.cos(a*D)], LANE = 9.6;
    const spots = [];                                        // at 站的地方、face 看哪裡、sit 坐下時身體的位置
    for (const s of [1, -1]) {
        for (const a of [22, 45, 68, 91, 114, 137, 158]) spots.push({kind:'sit', two:[0, 5.2].map(d => ({at:pol(s*(a + d), 7.6), sit:pol(s*(a + d), 7.15), up:.0, face:pol(s*(a + d), 14), a:s*(a + d)}))});
        for (const a of [34, 57, 80, 103, 126, 149]) spots.push({kind:'look', two:[0, 4.6].map(d => ({at:pol(s*(a + d), 8.0), face:[0, FZ], a:s*(a + d)}))});
        for (const a of [48, 71, 94, 117]) spots.push({kind:'snap', two:[{at:pol(s*a, 11.3), face:pol(s*a, 5), a:s*a, pose:'snap'}, {at:pol(s*(a - 1.5), 8.25), face:pol(s*a, 12), a:s*(a - 1.5), pose:'wave'}]});
        for (const z of [20.5, 58.5]) spots.push({kind:'bench', z, two:[.42, -.42].map(d => ({at:[s*3.05, z + d], sit:[s*3.47, z + d], up:-.02, face:[0, z + d], a:s*(z < 40 ? 172 : 8), via:[s*1.5, z + d]}))});
    }
    const groups = [];
    // 沿著噴水池外的步道走最近的那一邊
    const round = (a, b) => { const d = ((b - a + 540) % 360 + 360) % 360 - 180, n = Math.max(1, Math.ceil(Math.abs(d)/10)); return Array.from({length:n + 1}, (_, i) => pol(a + d*i/n, LANE)); };
    const fountainGoal = info => { const h = info.hour, day = h >= 9 && h < 18 ? 1 : h < 20.5 ? .75 : h < 22 ? .45 : 0; return h < 9 || !info.open ? 0 : Math.round(24*day*Math.max(.55, Math.min(1.1, info.crowd))*(pour ? .2 : wetNow ? .5 : 1)); };
    const people = () => groups.reduce((n, g) => n + g.m.length, 0), fountainRoom = info => info.open && !pour && people() < fountainGoal(info) + 3;
    function spotFor(n, wet, full) {                       // full：手上拿著東西，不能舉手機
        const free = spots.filter(s => !s.used && !(wet && s.kind !== 'look') && !(full && s.kind === 'snap')), kinds = ['sit', 'sit', 'snap', 'snap', 'look', 'bench'].filter(k2 => free.some(s => s.kind === k2)); if (!kinds.length) return null;
        const kind = pick(kinds), s = pick(free.filter(q => q.kind === kind)); s.used = true; return s;
    }
    const near = (p, from) => p.via ? [from, p.via, p.at] : [from, p.at];
    // a0：從步道哪個角度進來
    function goFountain(from, a0, n, later = 0, o = {}) {
        const loop = R() < (wetNow ? .45 : .22), s = loop ? null : spotFor(n, wetNow), g = {m:[], state:'walk', s, more:R() < .45 ? 1 : 0, t:0, a:a0};
        for (let i = 0; i < n; i++) {
            const p = s && s.two[i]; let pts;
            if (!p) pts = [...from, ...round(a0, a0 + (a0 > 0 ? -1 : 1)*170), ...round(a0 + (a0 > 0 ? -1 : 1)*170, a0 + (a0 > 0 ? -1 : 1)*340)];
            else if (p.via) pts = s.z < 40 === Math.abs(a0) > 90 ? [...from, p.via, p.at] : [...from, ...round(a0, p.a), p.via, p.at];
            else pts = [...from, ...round(a0, p.a), p.at];
            const w = walk(pts, {off:i ? .62 : 0, group:g, spot:p, likes:pick(['phone', 'phone', 'book', '']), ...o, ...(o.looks ? o.looks[i] : {})}); if (p && p.pose === 'snap') w.carry = ''; w.later = later + i*.25; if (i) w.speed = g.m[0].speed; g.m.push(w);
        }
        g.loop = loop || !s; g.a = s ? s.two[0].a : a0 + (a0 > 0 ? -1 : 1)*340; groups.push(g); return g;
    }
    function leaveSpot(g, info) {
        // 打烊了不再進店，都去搭公車；站牌排滿就再坐一下
        const home = !info.open && headway(info.hour) ? BUS.filter(b => b.q.filter(q => !q).length >= g.m.length) : null;
        if (home && !home.length) { g.t = 20; if (!g.loop) g.state = 'stay'; return; }
        const cur = g.m.map(w => w.spot), old = g.s; if (old) old.used = false; g.s = null;
        const angle = i => cur[i] ? cur[i].a : Math.atan2(g.m[i].x - 8, g.m[i].y - 8 - FZ)/D;      // 每個人從自己站的角度出發
        const out = i => { const p = cur[i]; return !p ? [[g.m[i].x - 8, g.m[i].y - 8]] : p.via ? [p.at, p.via] : [p.at, pol(p.a, LANE)]; };
        if (g.more && info.open && !pour) {      // 換個地方再待一下，例如拍完照坐一會
            g.more--; const s = spotFor(g.m.length, wetNow, g.m[0].carry); if (s) { g.loop = false; if (s === old) old.used = true; g.s = s; g.state = 'walk';
                g.m.forEach((w, i) => { const p = s.two[i]; w.spot = p; w.pose = ''; w.dh = 0; w.route = route([...out(i), ...round(angle(i), p.a), ...(p.via ? [p.via, p.at] : [p.at])]); w.s = 0; w.later = i*.25; }); g.a = s.two[0].a; return; }
        }
        // 走掉：多半進店裡，有些去搭公車
        const b = pick(home || BUS), toBus = home || R() < .35 && headway(info.hour);
        g.m.forEach((w, i) => {
            const base = out(i), a = angle(i), side = Math.sin(a*D) < 0 ? -1 : 1; w.group = null; w.spot = null; w.pose = ''; w.act = ''; w.dh = 0; w.s = 0; w.later = i*.9; if (w.off === 0) w.off = span(-.3, .3);
            const j = toBus ? b.q.findIndex(q => !q) : -1;
            if (j >= 0) { w.route = route([...base, ...round(a, b.side*12), [b.side*1.2, 52.5], [b.side*1.2, 64], ...stopStreet(b, queueAt(j)).reverse()]); w.stay = true; w.line = b; b.q[j] = w; }
            else w.route = route([...base, ...round(a, side*168), [side*1.2, 28], DOOR_IN]);
        });
        g.gone = true;
    }
    let guestDue = 0, seeded = false;
    function fountainGoers(info, dt) {
        const goal = fountainGoal(info);
        if (!seeded) {                                       // 剛打開頁面就已經有人在那裡
            seeded = true;
            for (let t = 0; t < 30 && people() < goal*.8; t++) {
                const g = goFountain([[1.2, 28]], 168, R() < .55 ? 2 : 1); g.t = span(5, 110);
                g.m.forEach(w => { w.later = 0; w.s = w.route.len*(g.loop ? R() : 1); w.fade = 1; at(w.route, w.s, _a); w.x = _a[0] + 8; w.y = _a[1] + 8; });
            }
        }
        if ((guestDue -= dt) <= 0) {
            guestDue = span(5, 14);
            if (people() < goal) { const s = R() < .5 ? 1 : -1; goFountain([DOOR_OUT, [s*1.2, 28]], s*168, R() < .55 ? 2 : 1, 0, {carry:R() < .5 ? 'cup' : ''}); }
        }
        for (const g of groups) {
            if (g.state === 'walk') {
                if (g.loop) { if (g.m.some(w => w.s > w.route.len - 1.4)) leaveSpot(g, info); continue; }      // 繞完一圈不停下來，直接接著走
                if (!g.m.every(w => w.s >= w.route.len)) continue;
                g.state = 'stay'; g.t = g.t || (g.s.two[0].sit ? span(50, 200) : g.s.kind === 'snap' ? span(14, 34) : span(20, 60));
            } else if (g.state === 'stay') {
                if (wetNow && g.s.kind !== 'look') g.t = Math.min(g.t, 2); else if (pour || people() > goal + 6) g.t -= dt*3;      // 一下雨就起身撐傘
                if ((g.t -= dt) <= 0) g.state = 'up';
            } else if (g.m.every(w => w.sit <= 0)) { g.t = 0; leaveSpot(g, info); }
        }
        for (let i = groups.length - 1; i >= 0; i--) if (groups[i].gone) groups.splice(i, 1);
    }

    /* ---------- 送貨、收廚餘、收垃圾：照台北時間的時刻表（擁有者 2026-12-31：模擬現實） ---------- */
    const runs = (day, plan) => plan.days.includes(((day % 7) + 11) % 7) && (!plan.fortnight || Math.floor((day + 3)/7) % 2 === 0);      // 1970-01-01 是星期四
    const start = (day, i) => PLAN[i].at*60 + ((day*37 + i*53) % (2*PLAN[i].slip + 1)) - PLAN[i].slip;      // 當天第幾分鐘進園區
    const done = PLAN.map(() => -1), DRIVE = 1.2, trip = p => (p.inside + (p.job === 'goods' ? 26 : 34))/60;
    let haul = null, depot = null;                           // depot：三樓倉庫（crew.js），送貨員進門後在那邊接著走
    function jobs(info, dt) {
        if (haul) driver(dt);
        const day = Math.floor(info.now/864e5), minute = (info.now % 864e5)/60000;
        if (cars.some(c => c.kind === 'van')) return;
        if (depot && depot.wants && info.open && info.hour >= 9 && info.hour < 20.8) { depot.order(); send(PLAN.find(p => p.stock), depot.trips, false); return; }
        for (let i = 0; i < PLAN.length; i++) {
            const plan = PLAN[i], late = minute - start(day, i);
            if (done[i] === day || late < 0 || !runs(day, plan)) continue;
            const gone = late < DRIVE + 1 ? 0 : Math.floor((late - DRIVE)/trip(plan));      // 打開頁面時車已經來一陣子：直接停好，搬剩下的
            done[i] = day;
            if (gone >= plan.trips) continue;
            send(plan, plan.trips - gone, gone || late >= DRIVE + 1);
            return;
        }
    }
    function send(plan, left, parked) {
        const j = JOBS[plan.job], v = vehicle('van', [{r:j.legs[0]}, {r:j.legs[1], back:true, rest:1e6, arrive:() => {
            const w = walk(j.cab, {stay:true, shirt:'dark', pants:'black', shoes:'black', skirt:0, cane:false, age:'adult', old:false, female:false, hair:3, glasses:false, size:1.03, wide:1.04, head:1, speed:1});
            w.driver = true; haul = {v, w, plan, j, left, step:'cab', t:0, hold:false, first:true}; if (plan.stock) depot.arrive();
        }}, {r:j.legs[2], gate:[0, -76, 26]}, {r:j.legs[3]}], {pool:plan.pool, plan:plan.name});
        if (parked) { v.i = 1; v.s = j.legs[1].len - .2; place(v); }
    }
    // 司機：下車 → 車尾 ⇄ 門口 → 上車開走。送貨是搬過去、空手回來；收運是推滿的桶出來倒，再把空桶推回去
    function driver(dt) {
        const h = haul, w = h.w, waste = h.j === JOBS.waste;
        const go = (step, pts, hold) => {
            h.step = step; h.hold = hold; h.t = 0;
            w.route = route(pts); w.s = 0; w.wait = false; w.work = 0;
        };
        // 先在門扇與推車都掃不到的位置停步。回程要等整車離開門口。
        if (!h.approach) {
            const x = waste ? 2.34 : 6.5;
            h.approach = [h.j.haul[0], [h.j.haul[0][0], -10.1, .7], [x, -10.1]];
            h.cross = [[x,-10.1],[x,-7.58],[waste?2.48:x,-6.25]];
            w.door = waste ? 'collect' : 'delivery';
        }
        if (!root.visible) w.opening=undefined;
        if (w.s < w.route.len) return;
        h.t += dt;
        if (h.step === 'door' || h.step === 'return') {
            const entering = h.step === 'door';
            w.yaw = entering ? 0 : Math.PI; w.work = 1; w.fade = 1;
            w.push = h.t >= .4;
            if (h.t >= 1.3 && (w.opening ?? 1) >= .99)
                go(entering ? 'inside' : 'outside', entering ? h.cross : [...h.cross].reverse(), h.hold);
            return;
        }
        if (h.step === 'outside') { w.push = false; go('tail', [...h.approach].reverse(), h.hold); return; }
        if (h.step === 'inside') {
            w.push = false;
            if (h.t < 2 || w.opening > 0) return;
            w.fade = Math.max(0, 1 - (h.t-2)*2);
            if (w.fade) { if (h.plan.stock) h.kind = depot.next; return; }
            h.hold = false;
            if (h.plan.stock) { if (!h.up) { h.up = true; depot.enter(w, h.left === 1); } if (depot.inside) return; h.up = false; if (quiet === false) h.left = 1; }
            else if (h.t < h.plan.inside) return;
            if (!waste) h.left--;
            h.step = 'return'; h.t = 0; h.hold = waste && h.left > 0; return;
        }
        w.work = h.step === 'tail' || h.step === 'cab' ? 1 : 0;
        // 保留原本繞車與進門路線。門扇停穩後，司機才往車廂內靠，關門前先退回。
        if (!waste && w.work) {
            const end = h.step === 'cab' ? 5 : h.left ? 6 : 4;
            const reach = Math.max(0, Math.min(1, (h.t - 1)*1.6, (end - h.t)*1.6));
            w.y = 8 + h.j.haul[0][1] - (h.plan.stock ? .47 : .82)*reach;
        }
        if (h.step === 'cab') { w.yaw = Math.PI; if (h.t > 5) go('door', h.approach, !waste); return; }
        if (h.step === 'tail') {
            w.yaw = Math.PI;
            if (h.t < (waste && h.hold ? 12 : 6)) return;
            if (waste && h.hold) { h.left--; go('door', h.approach, true); }
            else if (h.left > 0) go('door', h.approach, !waste);
            else go('seat', [...h.j.cab].reverse(), false);
            return;
        }
        w.stay = false; w.wait = false;                      // 上車
        if (h.t > 1.5) { w.gone = true; h.v.rest = .1; haul = null; }
    }

    /* ---------- 客人的車 ---------- */
    let carDue = 12, primed = -1, lastCars = false;
    const goal = info => Math.round(slots.length*(info.open ? Math.min(.95, .2 + .8*(info.seats === undefined ? .75 : info.seats)) : .36*ebb(info)));
    // 打烊：還在的車各自挑一個時間走
    const scatter = info => { for (const s of slots) if (s.car && s.car.parked && !s.car.calling) s.car.stay = R()*Math.max(5, (EMPTY - info.hour)*3600); };
    const park = (sl, color) => { const v = {kind:'car', parked:true, x:sl.x, z:sl.z, yaw:sl.yaw, v:0, half:2.35, color, slot:sl, stay:span(.5, 10)*60, party:1 + Math.floor(R()*2.6)}; v.looks = Array.from({length:v.party}, (_, i) => look(i > 1)); sl.car = v; cars.push(v); return v; };
    function prime(info) {                                   // 剛打開頁面：先停好這個時段該有的車
        for (const s of slots) if (s.car && s.car.parked) { cars.splice(cars.indexOf(s.car), 1); s.car = null; }
        const free = slots.filter(s => !s.car);
        for (let n = goal(info) - (slots.length - free.length); n > 0 && free.length; n--) park(free.splice(Math.floor(R()*free.length), 1)[0], pick(paint));
        if (!info.open) scatter(info);
    }
    // 打烊後去看樓層又切回來：這段時間該走的車已經走了
    function thin(info) { const here = slots.filter(s => s.car && s.car.parked); while (here.length > goal(info)) { const s = here.splice(Math.floor(R()*here.length), 1)[0]; cars.splice(cars.indexOf(s.car), 1); s.car = null; } }
    function customers(info, dt) {
        const g = goal(info), used = slots.filter(s => s.car).length;
        if (!info.open || info.hour < 21.8) lastCars = false; else if (!lastCars) { lastCars = true; scatter(info); }      // 最後一批車從這時候開始陸續走
        if ((carDue -= dt) <= 0) {
            carDue = span(22, 60)/Math.max(.4, Math.min(1.4, info.crowd));      // 擁有者 2026-12-31：要一直有客人開車來、開車走
            if (used < g && info.open && info.hour < 21.8) {        // 快打烊了不再有車來
                // 一邊一次只來一台，車道口才不會塞住
                const sl = pick(slots.filter(s => !s.car && !cars.some(o => o.lot === s.s && o.legs.length === 3 && !o.parked && o.i < 2))), color = pick(paint);
                if (!sl) { carDue = 5; return leaving(info, dt, g, used); }
                const v = vehicle('car', [{r:sl.near}, {r:sl.come, ask:true}, {r:sl.back, back:true, done:c => {
                    cars.splice(cars.indexOf(c), 1); const p = park(sl, color); p.stay = span(4, 11)*60;
                    if (p.party < 3 && fountainRoom(info) && R() < .35) { goFountain(lotWalk(sl), sl.s*168, p.party, 0, {looks:p.looks, um:0}); return; }      // 先去噴水池逛逛再進店
                    for (let i = 0; i < p.party; i++) { const w = walk([...lotWalk(sl), DOOR_IN], {...p.looks[i], off:[0, .5, -.5][i], child:i > 1, um:0}); w.later = i*1.2; }
                }}], {color, lot:sl.s, slotAt:sl}); sl.car = v;
            }
        }
        leaving(info, dt, g, used);
    }
    function leaving(info, dt, g, used) {
        for (const sl of slots) {
            const c = sl.car; if (!c || !c.parked) continue;
            c.stay -= dt; if (info.open ? used > g + 1 : !ebb(info)) c.stay -= dt*4;
            if (c.stay > 0 || c.calling) continue;
            c.calling = true; let left = c.party;            // 人先從店裡走回車上，都上車了才開走
            for (let i = 0; i < c.party; i++) {
                const w = walk([DOOR_OUT, ...lotWalk(sl).reverse()], {...c.looks[i], off:[0, .5, -.5][i], child:i > 1, carry:i > 1 ? '' : load(R() < .8), done:() => { if (!--left) go(sl, c); }}); w.later = i*1.2;
            }
        }
    }
    function go(sl, c) {
        if (sl.car !== c || cars.indexOf(c) < 0) return;      // 跳過一段時間後，這台車可能已經不在了
        cars.splice(cars.indexOf(c), 1);
        sl.car = vehicle('car', [{r:sl.pull, ask:true, gate:[sl.s*66, 34, 20], done:() => { sl.car = null; }}, {r:sl.off, out:true}], {color:c.color, lot:sl.s, slotAt:sl});      // 車開出格子才算空位
    }

    /* ---------- 鳥 ---------- */
    const birdBody = pool('鳥身', 60, c => {
        c.geo('matte', new T.SphereGeometry(1, 8, 6).scale(.055, .05, .2)); c.geo('matte', new T.SphereGeometry(.05, 7, 5).translate(0, .03, .19)); c.geo('matte', new T.ConeGeometry(.055, .2, 4).rotateX(-Math.PI/2).scale(1, .3, 1).translate(0, 0, -.26));
    });
    const wingShape = side => { const g = new T.BufferGeometry(), a = [0,0,.09], b = [0,0,-.09], c = [.24,.015,.05], d = [.25,.01,-.05], e = [.52,0,-.09], t = [], add = (...q) => { for (const p of q) t.push(p[0]*side, p[1], p[2]); };
        add(a,c,b, c,d,b, c,e,d, a,b,c, c,b,d, c,d,e); g.setAttribute('position', new T.Float32BufferAttribute(t, 3)); g.computeVertexNormals(); return g; };
    const wingR = pool('鳥翅右', 60, c => c.geo('matte', wingShape(1))), wingL = pool('鳥翅左', 60, c => c.geo('matte', wingShape(-1)));
    const flocks = []; let birdDue = 6;
    // 每種鳥：速度、每秒拍翅、放大倍數（小鳥照實際大小遠看只剩一點，放大兩倍多）
    const KIND = { swallow:{v:11, hz:6.5, s:1.7, glide:.45}, sparrow:{v:8.5, hz:11, s:1.45, glide:.2}, duck:{v:17, hz:4.6, s:2.6, glide:0} };
    function flock(kind, why, n, pts) {
        const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), len = curve.getLength();
        flocks.push({...KIND[kind], kind, why, n, curve, t:0, dur:len/KIND[kind].v, seeds:Array.from({length:n}, () => [R()*TAU, R()*TAU, R()*2 - 1, R()*2 - 1, R()])});
    }
    const treeSpot = () => { const d = (R() < .5 ? 1 : -1)*span(50, 165)*D, r = span(60, 82); return [r*Math.sin(d), span(3.6, 5.4), r*Math.cos(d)]; };
    function birds(info, dt, month) {
        const c = Math.cos((month - 6)/12*TAU), sunrise = 5.8 - .73*c, sunset = 17.97 + .82*c, h = info.hour;      // 台北一年的日出日落
        const fly = info.rain < 2.5 && info.wind < 10.8 && h > sunrise - .4 && h < sunset + .35;
        if (fly && (birdDue -= dt) <= 0 && flocks.length < 3) {
            const summer = month >= 3 && month <= 9, dawn = h < sunrise + 1.4, dusk = h > sunset - 1.3, side = R() < .5 ? 1 : -1, far = [side*span(150, 230), span(55, 80), -span(120, 210)];
            if (dawn) {                                      // 清晨離巢：從山裡飛進谷地找吃的
                flock(summer ? 'swallow' : 'sparrow', '清晨離巢覓食', Math.floor(span(8, 18)), [far, [side*90, 38, -80], [side*20, 24, -30], [-side*45, 14, 40], treeSpot()]); birdDue = span(25, 60);
            } else if (dusk) {                               // 黃昏先在園區上空集合繞一圈，再一起回山裡
                if (!summer && R() < .45) duckLine(side, '黃昏飛回過夜的地方');
                else { const q = treeSpot(); flock(summer ? 'swallow' : 'sparrow', '黃昏集合回巢', Math.floor(span(14, 26)), [q, [side*30, 20, 60], [-side*50, 26, 30], [-side*30, 30, -45], [side*50, 36, -50], [side*110, 50, -110], far]); }
                birdDue = span(20, 50);
            } else if (summer && R() < .5) {                 // 白天貼著河面喝水、抓蟲
                const a = side*span(30, 70), P = d => [88*Math.sin(d*D), 1.4 + R()*1.2, 88*Math.cos(d*D)];
                flock('swallow', '貼著河面喝水抓蟲', Math.floor(span(3, 7)), [[side*60, 22, 20], P(a), P(a + side*22), P(a + side*45), [side*70, 16, -50], [side*20, 26, -90], [-side*60, 30, -120]]); birdDue = span(50, 110);
            } else if (!summer && (month >= 10 || month <= 3) && month !== 12 && month !== 1 && R() < .25) { duckLine(side, month >= 10 ? '南下過冬' : '北返'); birdDue = span(60, 140); }
            else {                                           // 麻雀在樹和草地間換地方找吃的
                const a = treeSpot(), b = treeSpot(); flock('sparrow', '在樹間找食物', Math.floor(span(5, 12)), [a, [(a[0]*.7 + b[0]*.3), span(9, 14), a[2]*.7 + b[2]*.3], [(a[0]*.3 + b[0]*.7), span(9, 14), a[2]*.3 + b[2]*.7], b]); birdDue = span(45, 110);
            }
        }
        birdBody.start(); wingR.start(); wingL.start();
        for (const f of flocks) {
            f.t += dt; const lead = Math.min(1, f.t/f.dur); if (f.t > f.dur + 4) { f.gone = true; continue; }
            for (let i = 0; i < f.n; i++) {
                const [p, q, a, b, late] = f.seeds[i], rank = Math.ceil(i/2), sd = i%2 ? 1 : -1;
                // 雁鴨排人字；燕子鬆散、忽高忽低；麻雀擠成一團、一起一伏
                const u = f.kind === 'duck' ? (f.t - rank*.085)/f.dur : (f.t - late*(f.kind === 'swallow' ? 2.2 : .9))/f.dur;
                if (u <= 0 || u >= 1) continue;
                f.curve.getPoint(u, v1); f.curve.getTangent(u, v2);
                const yaw = Math.atan2(v2.x, v2.z), rx = Math.cos(yaw), rz = -Math.sin(yaw), T0 = f.t; let lat, up;
                if (f.kind === 'duck') { lat = sd*rank*1.5 + .15*Math.sin(T0 + p); up = .2*Math.sin(T0*.8 + p); }
                else if (f.kind === 'swallow') { const low = v1.y < 4 ? .25 : 1; lat = a*4 + 2.4*Math.sin(T0*.9 + p) + 1.1*Math.sin(T0*2.1 + q); up = (b*2.4 + 1.5*Math.sin(T0*1.3 + q))*low; }
                else { const ease = Math.min(1, u*6, (1 - u)*6); lat = a*2 + .5*Math.sin(T0*2 + p); up = (b*.9 + .45*Math.sin(T0*5 + p*.4))*ease; }
                const s = f.s*Math.min(1, u*14, (1 - u)*14), glide = Math.sin(T0*1.1 + q) < f.glide*2 - 1, beat = glide ? .12 : Math.sin(T0*f.hz*TAU*.5 + p)*.85;
                const x = v1.x + rx*lat, y = v1.y + up, z = v1.z + rz*lat, bank = f.kind === 'swallow' ? .5*Math.cos(T0*.9 + p) : 0, pitch = -v2.y*.8;
                birdBody.put(x, y, z, yaw, s, pitch, bank); wingR.put(x, y, z, yaw, s, pitch, bank + beat); wingL.put(x, y, z, yaw, s, pitch, bank - beat);
            }
        }
        birdBody.end(); wingR.end(); wingL.end();
        for (let i = flocks.length - 1; i >= 0; i--) if (flocks[i].gone) flocks.splice(i, 1);
    }
    const v1 = new T.Vector3(), v2 = new T.Vector3();
    function duckLine(side, why) { const y = span(48, 66), z = span(-60, 40); flock('duck', why, Math.floor(span(7, 14)), [[side*240, y, z - 90], [side*80, y + 4, z - 20], [-side*80, y + 3, z + 20], [-side*240, y + 8, z + 70]]); }

    /* ---------- 風與河水：陣風一陣一陣，不是固定搖 ---------- */
    let clock = R()*200;
    function weather(info, dt) {
        clock += dt;
        const gust = .62 + .26*Math.sin(clock*.23) + .2*Math.sin(clock*.61 + 1.3) + .14*Math.sin(clock*1.37 + 4), w = Math.max(0, info.wind)*Math.max(.25, gust);
        const p = Math.min(2.4, Math.pow(Math.max(0, w - .3)/7, 1.25));
        k.wind.power.value += (p - k.wind.power.value)*Math.min(1, dt*1.2);
        k.wind.time.value += dt*(.9 + .5*k.wind.power.value);
        k.river.time.value = (k.river.time.value + dt) % 3600; k.river.rain.value = Math.min(1, info.rain/2.5);
    }

    /* ---------- 後場柵欄：貨車靠近才升起 ---------- */
    const arms = [128, -128].map(deg => ({deg, up:0, x:71.75*Math.sin(deg*D), z:71.75*Math.cos(deg*D)}));
    let quiet = false, lastDay = '';
    function draw() {
        for (const p of [carPool, busPool, beanPool, wastePool, trashPool, armPool, sackPool, binPool, coldPool, ...Object.values(truck)]) p.start();
        for (const c of cars) {
            if (c.kind === 'staff') continue;
            if (c.kind === 'car') { const i = carPool.put(c.x, .015, c.z, c.yaw, 1, 0, 0, c.odo, c.steer); if (i >= 0) carBody.setColorAt(i, tint.set(c.color)); }
            else if (c.kind === 'van') c.pool.put(c);
            else busPool.put(c.x, .015, c.z, c.yaw, 1, 0, 0, c.odo, c.steer);
        }
        if (carBody.instanceColor) carBody.instanceColor.needsUpdate = true;
        for (const a of arms) armPool.put(a.x, .99, a.z, a.deg*D, 1, -a.up*1.35);
        if (haul && haul.plan.stock && truck.truck) {
            const w = haul.w, x = w.x - 8 + Math.sin(w.yaw)*.5, z = w.y - 8 + Math.cos(w.yaw)*.5;
            if (w.fade > .3 && haul.step !== 'seat') { truck.truck.put(x, .015, z, w.yaw); if (haul.hold) for (let i = 0; i < 4; i++) truck[haul.kind || depot.next].put(x, .1 + i*.235, z, w.yaw); }
        } else if (haul && haul.hold && haul.w.fade > .3) {         // 手上的東西跟著司機走：箱子和麻袋抱著，桶子推著
            const w = haul.w, bin = haul.plan.hold === 'bin', d = bin ? .62 : .4;
            ({bin:binPool, sack:sackPool, cold:coldPool, truck:sackPool})[haul.plan.hold].put(w.x - 8 + Math.sin(w.yaw)*d, bin ? .02 : .74, w.y - 8 + Math.cos(w.yaw)*d, w.yaw);
        }
        for (const p of [carPool, busPool, beanPool, wastePool, trashPool, armPool, sackPool, binPool, coldPool, ...Object.values(truck)]) p.end();
    }
    // 員工的車和車庫門：看地下室時外面的車先暫停，這一段照樣走
    const busy = () => cars.some(c => c.kind === 'staff');
    function drawFleet(dt, show, inside) {
        staffRoot.visible = show;
        const want = cars.some(c => c.kind === 'staff' && Math.abs(c.x - 2.125) < 4 && c.z < 1.5 && c.z > -21) ? 1 : 0;
        doorUp += Math.max(-dt/3, Math.min(dt/3, want - doorUp));
        for (const f of fleet) {
            f.pool.start(); const c = f.v;
            if (c) { f.pool.put(c.x, c.y + .015, c.z, c.yaw, 1, c.pitch, 0, c.odo, c.steer); f.odo = c.odo; } else if (f.state === 'home') f.pool.put(f.bay - 8, -DROP + .015, 9.75, Math.PI, 1, 0, 0, f.odo);
            f.pool.end();
        }
        still.visible = inside;
    }
    const garage = {
        set(s) { for (let i = cars.length - 1; i >= 0; i--) if (cars[i].kind === 'staff') cars.splice(i, 1); for (const f of fleet) { f.state = s; f.v = null; } },
        at: i => fleet[i].state, empty: () => fleet.every(f => f.state === 'away' || (f.v && f.v.z < -40)),
        depart(i) {
            const f = fleet[i]; if (f.state !== 'home' || fleet.some(o => o.v && o.v.z > -30)) return;      // 坡道一次一台
            f.state = 'out'; f.v = vehicle('staff', [{r:f.out[0], rest:.1}, {r:f.out[1], door:true, gate:[0, -76, 26]}, {r:f.out[2]}], {fleet:f, s:0});
        },
        arrive(i) {
            const f = fleet[i]; if (f.state !== 'away' || fleet.some(o => o.v && o.v.z < -30)) return;
            f.state = 'in'; f.v = vehicle('staff', [{r:f.come[0], rest:.1}, {r:f.come[1], door:true}, {r:f.come[2], back:true}], {fleet:f, s:root.visible ? 0 : f.come[0].len - 34});
        },
        get door() { return doorUp; }
    };
    function fleetStep(dt) {
        for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (c.kind !== 'staff') continue; drive(c, dt); if (c.gone) { cars.splice(i, 1); c.fleet.v = null; c.fleet.state = c.fleet.state === 'in' ? 'home' : 'away'; } }
    }
    let calendarDay = NaN, calendarMonth = 0, weekend = false;
    function update(dt, info) {
        root.visible = info.show !== false; dt = Math.min(.1, Math.max(0, dt)); depot = info.depot || null;
        if (!info.calm) fleetStep(dt);
        drawFleet(info.calm ? 1 : dt, root.visible || !!info.basement, !!info.basement);
        const unseen = !root.visible;                        // 在看樓層：只有送貨車還在路上或倉庫缺貨時，外面才繼續走
        if (unseen && (info.calm || !(haul && haul.plan.stock) && !cars.some(c => c.kind === 'van') && !(depot && depot.wants))) return;
        const day = Math.floor(info.now / 864e5);
        if (day !== calendarDay) {
            const d = new Date(day * 864e5);
            calendarDay = day; calendarMonth = d.getUTCMonth() + 1; weekend = !(d.getUTCDay()%6);
        }
        const off = weekend, month = calendarMonth, minutes = info.now/60000;
        if (primed < 0 || Math.abs(info.hour - primed) > .4 || info.open !== quiet) { if (primed < 0 || Math.abs(info.hour - primed) > .4) prime(info); else if (!info.open && !(info.hour < 22.1 && lastCars)) scatter(info); quiet = info.open; }
        else if (!info.open && info.hour - primed > .03) thin(info);
        primed = info.hour;
        truckStep = dt;
        // 外景未傳夜色時，沿用鳥群的季節日出、日落估算。
        const season = Math.cos((month - 6)/12*TAU);
        truckDark = info.night ?? Math.min(1, Math.max(0, 6.2 - .73*season - info.hour, info.hour - 17.57 - .82*season));
        if (info.calm) { draw(); return; }
        wetNow = info.rain > .02; pour = info.rain > .6;
        weather(info, dt); buses(info, minutes, off); lines(info, dt); fountainGoers(info, dt); jobs(info, dt); customers(info, dt);
        for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (c && !c.parked && c.kind !== 'staff') drive(c, dt); }
        for (let i = cars.length - 1; i >= 0; i--) if (cars[i].gone && cars[i].kind !== 'staff') cars.splice(i, 1);
        for (const w of walkers) { stroll(w, dt); if (w.done || w.ride) w.fold = !(w.later > 0) && w.route.len - w.s < 1.5; }      // 到車門邊才收傘
        for (let i = walkers.length - 1; i >= 0; i--) if (walkers[i].gone) walkers.splice(i, 1);
        for (const a of arms) { const mx = 76*Math.sin(a.deg*D), mz = 76*Math.cos(a.deg*D), want = cars.some(c => c.kind === 'van' && Math.hypot(c.x - mx, c.z - mz) < 17) ? 1 : 0; a.up += Math.max(-dt*.7, Math.min(dt*.9, want - a.up)); }
        if (unseen) return;
        birds(info, dt, month);
        draw();
    }
    return {root, staffRoot, dressCars, garage, update, walkers, cars, groups, BUS, flocks, slots, plan:PLAN, get haul() { return haul; }, start, runs, useLook(f) { look = f; }, roads:{BUS, JOBS}};
};
